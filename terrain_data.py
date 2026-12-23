from PIL import Image
import json
im=Image.open('elevation.png')
assert im.size==(256,256)
heights=[round(r*256+g+b/256-32768) for r,g,b in im.convert('RGB').getdata()]
open('ooty.js','w').write('const dem='+json.dumps(heights,separators=(',',':'))+';')
