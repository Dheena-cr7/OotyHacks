import json,csv
from pathlib import Path
from PIL import Image,ImageDraw
def read(name):return json.loads(Path(name).read_text())
def write(file,name,value):Path(file).write_text('const '+name+'='+json.dumps(value,separators=(',',':'),allow_nan=False)+';')
vectors=read('map-vectors.json')
cover=Image.new('L',(256,256),0)
roads=[]
buildings=[]
for typ in ['landuse','landcover','water','building','transportation']:
 for name,kind,paths,x,y in vectors:
    if name!=typ:continue
    if name=='transportation':
        if kind not in ['track','rail','path','railway','pier']:roads.extend(paths)
        continue
    val={'water':4,'building':5,'landcover':{'wood':1,'grass':2,'sand':6}.get(kind,2),'landuse':2 if kind=='farmland' else 3}[name]
    temp=Image.new('1',(64,64))
    draw=ImageDraw.Draw(temp)
    for path in paths:
        if len(path)<3:continue
        if name=='building':buildings.append(path)
        coords=[(int(a-64*x),int(b-64*y)) for a,b in path]
        signed=sum(a*d-b*c for (a,b),(c,d) in zip(path,path[1:]))
        draw.polygon(coords,fill=int(signed>0))
    cover.paste(val,(64*x,64*y,64*x+64,64*y+64),temp)
print(cover.getcolors())
write('region.js','region',dict(cover=list(cover.getdata()),roads=roads,buildings=buildings,weather=read('weather-ooty.json')['hourly']))
rows=[]
for r in csv.DictReader(open('thermal-region.csv')):
    rows.append([r['acq_date']+'T'+r['acq_time'][:2]+':'+r['acq_time'][2:]+'Z',float(r['longitude']),float(r['latitude']),int(r['confidence']),float(r['frp'])])
rows.sort()
print(len(rows),rows[0],rows[-1])
land=[f['geometry']['coordinates'][0] for f in read('coast.geojson')['features']]
write('replay.js','archiveData',dict(points=rows,land=land,weather=read('weather-replay.json')['hourly']))
