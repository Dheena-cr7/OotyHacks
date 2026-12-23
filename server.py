from pathlib import Path
import csv,os,json,math
from fastapi import FastAPI,HTTPException,Query
from fastapi.responses import FileResponse
root=Path(__file__).parent
app=FastAPI(title='AgniVanam local data service',version='4.0')
assets=set((root/'assets.txt').read_text().split())
def data(file):
 return json.loads((root/file).read_text().split('=',1)[1].rstrip(';\n '))
dem=data('ooty.js')
cover=data('region.js')['cover']
@app.get('/api/health')
def health():
 return {'status':'ready','cells':len(dem),'database_configured':bool(os.getenv('DATABASE_URL'))}
@app.get('/api/elevation')
def elevation(lon:float=Query(ge=-180,le=180),lat:float=Query(ge=-85,le=85)):
 x=math.floor(((lon+180)/360*4096-2920)*256)
 y=math.floor(((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2048-1917)*256)
 if not (0<=x<256 and 0<=y<256):raise HTTPException(404,'Outside Ooty elevation tile')
 i=y*256+x
 return dict(type='Feature',geometry=dict(type='Point',coordinates=[lon,lat]),properties=dict(elevation_m=dem[i],cover_code=cover[i],source='Mapzen / OpenFreeMap'))
@app.get('/api/detections')
def detections(west:float=Query(53,ge=-180,le=180),south:float=Query(-8,ge=-90,le=90),east:float=Query(113,ge=-180,le=180),north:float=Query(42,ge=-90,le=90)):
 if west>=east or south>=north:raise HTTPException(422,'Invalid bounds')
 uri=os.getenv('DATABASE_URL')
 if uri:
  import psycopg
  with psycopg.connect(uri,connect_timeout=4) as c:
   rows=c.execute('SELECT stamp,ST_X(geom),ST_Y(geom) FROM detections WHERE ST_Intersects(geom,ST_MakeEnvelope(%s,%s,%s,%s,4326)) ORDER BY stamp',(west,south,east,north)).fetchall()
 else:
  rows=[]
  with (root/'thermal-region.csv').open() as f:
   for r in csv.DictReader(f):
    x,y=float(r['longitude']),float(r['latitude'])
    if west<=x<=east and south<=y<=north:rows.append([r['acq_date']+'T'+r['acq_time'][:2]+':'+r['acq_time'][2:]+'Z',x,y])
 return {'type':'FeatureCollection','features':[dict(type='Feature',geometry=dict(type='Point',coordinates=[x,y]),properties=dict(utc=t)) for t,x,y in rows]}
@app.get('/{file:path}')
def static(file:str):
 file=file or 'index.html'
 if file not in assets:raise HTTPException(404)
 return FileResponse(root/file,headers={'X-Content-Type-Options':'nosniff'},media_type='text/javascript' if file.endswith('.js') else None)
