import os
os.environ["OMP_NUM_THREADS"]="2"
import pandas as pd,numpy as np,json
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score,average_precision_score,brier_score_loss
audit={}
def read(name):
    d=pd.read_csv("data/"+name+".csv")
    audit[name]=[len(d),int(d.duplicated().sum()),int(d.isna().sum().sum())]
    return d.drop_duplicates().replace(-999,np.nan).copy()
core="core_reference/"
t=read(core+"terrain").sort_values("cell_id")
t.elevation*=np.where(t.elevation_unit=="ft",.3048,1)
for k in ["fuel_density","fuel_moisture","elevation"]:
    t[k]=t[k].fillna(t.groupby("land_cover")[k].transform("median"))
x,y,z,f,m=t[["x_m","y_m","elevation","fuel_density","fuel_moisture"]].values.T
ok=(t.land_cover!="rock").values
assert len(t)==4096 and np.all(x+64*y==100*np.arange(4096))
h=read(core+"historical_transitions").dropna()
X=h.iloc[:,1:-1].values
Y=h.ignited_next_step.values
def score(a,b):
    return np.round([roc_auc_score(a,b),average_precision_score(a,b),brier_score_loss(a,b)],5).tolist()
test=h.scenario_id>=96
lr=LogisticRegression(max_iter=2000).fit(X[~test],Y[~test])
metrics={"ignition":score(Y[test],lr.predict_proba(X[test])[:,1])}
lr.fit(X,Y)
def wind(d):
    s=d.wind_speed/np.where(d.speed_unit=="km/h",3.6,1)
    a=np.deg2rad(d.wind_from_deg)
    good=s.between(0,35)&d.wind_from_deg.between(0,360)
    d["u"]=(-s*np.sin(a)).where(good)
    d["v"]=(s*np.cos(a)).where(good)
    d["T"]=d.temp_c.where(d.temp_c.between(-20,55))
    d["H"]=d.humidity_pct.where(d.humidity_pct.between(0,100))
    return d
cols=["u","v","T","H"]
w=wind(read(core+"weather"))
stations=w.groupby("station_id")[["x_m","y_m"]].first()
nearest=cKDTree(stations.values).query(np.c_[x,y])[1]
weather=[g.groupby("station_id")[cols].mean().reindex(stations.index).fillna(g[cols].median()).round(3).values.tolist() for _,g in w.groupby("hour")]
thermal=read("thermal_packets")
thermal=thermal[thermal.source_id.isin(read("sensor_sources").source_id)].copy()
thermal["heat"]=thermal.thermal_value/np.where(thermal.thermal_unit=="pct",100,1)
thermal=thermal[thermal.heat.between(0,1)]
wp=wind(read("weather_packets"))
truth=read("calibration_truth").sort_values(["cutoff_step","cell_id"])
targets=list(truth.columns[3:7])
catalog=read("scenario_catalog")
out=dict(terrain=np.c_[z,f,m,ok,nearest].round(4).tolist(),weather=weather,units=read(core+"resources").values.tolist(),coef=[*lr.coef_[0],lr.intercept_[0]],frames={},metrics=metrics,audit=audit,start=int(catalog.initial_ignition_cell.iloc[0][1:]))
def blur(v,r):
    return gaussian_filter(v.reshape(64,64),r).ravel()
keep=np.random.default_rng(888).random(4096)
out["keep"]=keep.tolist()
def features(s,c,outage=False):
    def arrived(d):
        return d[(d.scenario_id==s)&(d.available_step<=c)&(d.event_step<=c)].drop_duplicates("packet_id")
    a=arrived(thermal)
    if outage:
        ids=a.cell_id.str[1:].astype(int).values
        a=a[(a.event_step<=c-5)|(keep[ids]<.25)]
    b=arrived(wp)
    recent=b[b.event_step>c-6].groupby("station_id")[cols].median()
    field=recent.reindex(stations.index).fillna(recent.median()).fillna(b[cols].median()).fillna(0).values
    u,v,temp,rh=field[nearest].T
    groups=a.groupby(["cell_id","event_step"]).heat.agg(["min","max"])
    conflicts=int(((groups["max"]-groups["min"])>.4).sum())
    i=a.cell_id.str[1:].astype(int).values
    age=c-a.event_step.values
    heat=a.heat.values
    q=a.quality_hint.fillna(.5).clip(.05,1).values
    def count(vals):
        return np.bincount(i,weights=vals,minlength=4096)
    dx=x-3100
    dy=y-3100
    F=[f,m,z,ok,np.hypot(dx,dy),u,v,temp,rh,dx*u+dy*v]
    for low,high in [(0,5),(5,11),(11,21),(0,100)]:
        weight=q*(age>=low)*(age<high)
        den=count(weight)
        num=count(weight*heat)
        F.extend([den,num/(den+.001)])
        for r in [1.2,3,6]:
            D=blur(den,r)
            avg=blur(num,r)/(D+.001)
            gy,gx=np.gradient(avg.reshape(64,64))
            F.extend([avg,D,blur(count(weight*(heat>.55)),r)/(D+.001),gx.ravel()*u+gy.ravel()*v])
    if outage:return np.column_stack(F)
    out["frames"][s+"-"+str(c)]=dict(w=field.round(3).tolist(),conflicts=conflicts,packets=len(a),stations=len(recent),coverage=len(set(i[age<5])))
    visible=count(q*(age<5))
    signal=count(q*heat*(age<5))/np.maximum(visible,.00001)
    evidence=out["frames"][s+"-"+str(c)]
    evidence["signal"]=np.where(visible>0,signal.round(3),-1).tolist()
    evidence["conflict"]=sorted({int(cell[1:]) for (cell,event),g in groups.iterrows() if event>c-5 and g["max"]-g["min"]>.4})
    if s=="CAL01":
        evidence["truth"]=truth[truth.cutoff_step==c].burning_now.astype(int).tolist()
    return np.column_stack(F)
keys=[(r.scenario_id,r.cutoff_step) for r in read("checkpoints").itertuples()]
A=np.vstack([features(*k) for k in keys])
assert keys[:5]==[("CAL01",c) for c in [18,30,42,54,66]]
P=np.zeros((len(A),4))
B=np.vstack([features(*k,True) for k in keys])
Q=np.zeros_like(P)
n=len(truth)
import xgboost as xgb
from sklearn.metrics import precision_recall_curve,confusion_matrix
diagnostics={}
for j,k in enumerate(targets):
    model=HistGradientBoostingClassifier(max_iter=85,max_leaf_nodes=15,l2_regularization=2,random_state=42,early_stopping=False)
    for end,stop in [(n-4096,n),(n,len(A))]:
        model.fit(A[:end],truth[k].values[:end])
        if stop==n:
            valid=A[end:stop]
            labels=truth[k].values[end:stop]
            groups={'Terrain':[0,1,2,3,4],'Weather':[5,6,7,8,9],'0–40 min':range(10,24),'50–100 min':range(24,38),'110–200 min':range(38,52),'All history':range(52,66)}
            diagnostics[k]={'importance':{}}
            ref=brier_score_loss(labels,model.predict_proba(valid)[:,1])
            for name,columns in groups.items():
                shuffled=valid.copy()
                shuffled[:,columns]=valid[np.random.default_rng(42).permutation(len(valid))][:,columns]
                diagnostics[k]['importance'][name]=round(float(brier_score_loss(labels,model.predict_proba(shuffled)[:,1])-ref),6)
            xt=xgb.XGBClassifier(n_estimators=75,max_depth=4,n_jobs=2,random_state=42)
            xt.fit(A[:end],truth[k].values[:end])
            diagnostics[k]['xgb']=score(labels,xt.predict_proba(valid)[:,1])
        Q[end:stop,j]=model.predict_proba(B[end:stop])[:,1]
        P[end:stop,j]=model.predict_proba(A[end:stop])[:,1]
    P[:n-4096,j]=model.predict_proba(A[:n-4096])[:,1]
    Q[:n-4096,j]=model.predict_proba(B[:n-4096])[:,1]
Q*=np.tile(ok,len(keys))[:,None]
Q[:,0]=np.minimum(Q[:,0],Q[:,1])
Q[:,3]=np.minimum(Q[:,3],1-Q[:,1])
Q[:,2]=np.minimum(Q[:,2],Q[:,3])
for (s,c),values in zip(keys,Q.round(5).reshape(-1,4096,4)):
    out["frames"][s+"-"+str(c)]["outage"]=values.tolist()
P*=np.tile(ok,len(keys))[:,None]
P[:,0]=np.minimum(P[:,0],P[:,1])
P[:,3]=np.minimum(P[:,3],1-P[:,1])
P[:,2]=np.minimum(P[:,2],P[:,3])
P=P.round(5)
for j,k in enumerate(targets):
    metrics[k]=score(truth[k].values[-4096:],P[n-4096:n,j])
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
out["reference"]={}
for k in targets:
    base=make_pipeline(StandardScaler(),LogisticRegression(max_iter=500))
    base.fit(A[:n-4096],truth[k].values[:-4096])
    out["reference"][k]=score(truth[k].values[-4096:],base.predict_proba(A[n-4096:n])[:,1])
for j,k in enumerate(targets):
    actual=truth[k].to_numpy()[-4096:]
    pred=P[n-4096:n,j]
    p,r,_=precision_recall_curve(actual,pred)
    choose=np.linspace(0,len(p)-1,140,dtype=int)
    cal=[]
    for i in range(10):
        mask=np.minimum((pred*10).astype(int),9)==i
        if mask.any():cal.append([float(pred[mask].mean()),float(actual[mask].mean()),int(mask.sum())])
    diagnostics[k].update(curve=np.column_stack((r[choose],p[choose])).round(5).tolist(),cal=cal,confusion=confusion_matrix(actual,pred>=.5).ravel().tolist(),labels=actual.tolist())
open("diagnostics.js","w").write("const validation="+json.dumps(diagnostics,allow_nan=False,separators=(",",":"))+";")
rows=[]
for (s,c),p in zip(keys,P.reshape(-1,4096,4)):
    out["frames"][s+"-"+str(c)]["p"]=p.tolist()
    if s!="CAL01":
        rows.append(pd.DataFrame(dict(scenario_id=s,cutoff_step=c,cell_id=t.cell_id.values,**dict(zip(targets,p.T)))))
pd.concat(rows).to_csv("predictions.csv",index=False)
open("bundle.js","w").write("const D="+json.dumps(out,allow_nan=False,separators=(",",":"))+";")
print(metrics)



