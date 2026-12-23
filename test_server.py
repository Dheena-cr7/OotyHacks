from fastapi.testclient import TestClient
from server import app,assets
c=TestClient(app)
def test_web():
 for name in assets:assert c.get('/'+name).status_code==200,name
 assert c.get('/server.py').status_code==404
def test_geo():
 assert c.get('/api/elevation?lon=76.695&lat=11.41').json()['properties']['elevation_m']==2241
 assert c.get('/api/elevation?lon=1&lat=1').status_code==404
 assert c.get('/api/detections?west=80&east=70').status_code==422
 assert len(c.get('/api/detections?west=-180&east=180&south=-90&north=90').json()['features'])==1361
