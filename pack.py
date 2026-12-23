from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json,hashlib
files=set(Path('assets.txt').read_text().split())
files.update('''FRONTEND-LICENSES.txt THREE-LICENSE.txt api-requirements.txt server.py test_server.py Dockerfile .dockerignore compose.yaml init.sql
math.ts math.test.ts platform.tsx tsconfig.json package.json package-lock.json vite.config.mjs playwright.config.cjs fireline.spec.cjs
vehicle.cjs vehicle.gltf regional.py decode.mjs tiles.json map-vectors.json fetchtiles.py terrain_data.py elevation.png coast.geojson weather-ooty.json weather-replay.json
requirements.txt pipeline.py verify.js paired.js pack.py'''.split())
for folder in ['data','vectors']:
 files.update(p.as_posix() for p in Path(folder).rglob('*') if p.is_file())
files.update(p.name for p in Path('.').glob('v4-*.png'))
with ZipFile('AgniVanam-4.zip','w',compression=ZIP_DEFLATED,compresslevel=7) as z:
 for f in sorted(files):z.write(f)
 z.writestr('SHA256SUMS.txt',''.join(hashlib.sha256(Path(f).read_bytes()).hexdigest()+'  '+f+'\n' for f in sorted(files)))
with ZipFile('AgniVanam-4.zip') as z:
 assert z.testzip() is None
 assert len(z.read('predictions.csv').splitlines())==40961
 for f in z.read('assets.txt').decode().split():assert f in z.namelist()
 print('Verified',len(z.namelist()),'files',Path('AgniVanam-4.zip').stat().st_size,'bytes')
