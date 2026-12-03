"""Vendor real 5K/6K sources and derive sharp phone crops; requires Pillow."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json,subprocess,re
from pathlib import Path
from PIL import Image,ImageOps
R=Path(__file__).resolve().parents[1]
catalog=R/'extension/wallpapers.js'
items=json.loads(catalog.read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
classic=[('Blue Dalmation','Blue-Dalmation'),('Blueberry Oxygen','Blueberry-Oxygen'),('Blueberry Union','Blueberry-Union'),('Bottles','Bottles-1'),('Flower Power','Flower-Power'),('Golden Poppy','Golden-Poppy'),('Grape Gravity','Grape-Gravity'),('Grape Mission','Grape-Mission'),('Lime Horizon','Lime-Horizon'),('Lime Sharp','Lime-Sharp'),('Mac OS Background','Mac-OS-Background'),('Quantum Foam','Quantum-Foam'),('Shutters','Shutters'),('Strawberry Parabola','Strawberry-Parabola'),('Strawberry Baby','Strawbery-Baby'),('Tangerine Fusion','Tangerine-Fusion'),('Tangerine Melt','Tangerine-Melt'),('Tub','Tub'),('UFO 1','UFO-1'),('UFO 2','UFO-2')]
for name,file in classic:
 id='mac9-'+re.sub('[^a-z0-9]+','-',name.lower()).strip('-')
 if not any(i['id']==id for i in items):items.append({'id':id,'name':name,'dim':10,'collection':'classic','source':'https://media.512pixels.net/wp-content/uploads/2020/11/'+file+'.jpg'})
folder=R/'extension/assets/macos';folder.mkdir(parents=True,exist_ok=True)
def get(url):
 return subprocess.run(['curl.exe','-fsSL','--retry','1','--max-time','55',url],capture_output=True,check=True).stdout
def process(item):
 if item.get('collection') not in ('mac','classic'):return
 id=item['id'];full=folder/(id+'-full.webp');phone=folder/(id+'-phone.webp');thumb=folder/(id+'-thumb.webp')
 if not full.exists():
  source=item['source']
  url='https://i0.wp.com/'+source.removeprefix('https://')+'?w=6016&quality=95&strip=all'
  picture=Image.open(BytesIO(get(url))).convert('RGB')
  if max(picture.size)<3840:raise ValueError(f'{id}: source too small: {picture.size}')
  picture.save(full,'WEBP',quality=92,method=6)
 else:picture=Image.open(full).convert('RGB')
 width,height=picture.size
 # Portrait cover is rendered from source pixels, never enlarged from a thumbnail.
 portrait_h=min(3200,height);portrait_w=round(portrait_h*9/19.5)
 if not phone.exists():ImageOps.fit(picture,(portrait_w,portrait_h),method=Image.Resampling.LANCZOS).save(phone,'WEBP',quality=94,method=6)
 ImageOps.fit(picture,(600,375),method=Image.Resampling.LANCZOS).save(thumb,'WEBP',quality=88)
 old=item.get('fallback') or item.get('image')
 if old and old!=('assets/macos/'+full.name):item['fallback']=old
 item.update(image='assets/macos/'+full.name,portrait='assets/macos/'+phone.name,thumb='assets/macos/'+thumb.name,width=width,height=height,portraitWidth=portrait_w,portraitHeight=portrait_h)
 print(id,f'{width}x{height}',round(full.stat().st_size/1024),'KB',flush=True)
with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(process,items))
catalog.write_text('const WALLPAPERS = '+json.dumps(items,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print('Catalog updated:',len(items),'wallpapers',flush=True)
