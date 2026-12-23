import requests,concurrent.futures,json,pathlib
def tile(t):
 x,y=t
 u=json.load(open('tiles.json'))['tiles'][0].format(z=14,x=x,y=y)
 try:
  r=requests.get(u,timeout=25);r.raise_for_status()
  pathlib.Path(f'vectors/{x}-{y}.pbf').write_bytes(r.content)
  print(x,y,len(r.content))
 except Exception as e: print(str(e)[:120])
with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(tile,[(x,y) for x in range(11680,11684) for y in range(7668,7672)]))
