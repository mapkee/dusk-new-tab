from pathlib import Path
import json,xml.etree.ElementTree as ET
from PIL import Image
R=Path(__file__).resolve().parents[1]
items=json.loads((R/'extension/wallpapers.js').read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
assert len(items)>=78
photo=vector=0
for item in items:
 if not item.get('image'):continue
 path=R/'extension'/item['image'];assert path.is_file(),path
 if item.get('vector'):
  ET.parse(path);vector+=1
 else:
  with Image.open(path) as im:
   assert im.size==(item['width'],item['height'])
   if not item.get('original'):assert max(im.size)>=3840,(item['id'],im.size)
   im.verify()
  photo+=1
 if item.get('portrait'):
  with Image.open(R/'extension'/item['portrait']) as im:
   assert im.size==(item['portraitWidth'],item['portraitHeight'])
   assert im.height==min(3200,item['height'])
 if item.get('thumb'):
  with Image.open(R/'extension'/item['thumb']) as im:assert im.size==(600,375),(item['id'],im.size)
print(f'Validated {photo} source photos and {vector} vector wallpapers; all photos except owner original at least 4K, all thumbnails 600x375')
