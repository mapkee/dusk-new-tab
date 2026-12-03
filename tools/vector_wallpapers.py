"""Rebuild Dusk waves as native vector paths and add a small retro/studio set."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parents[1]
folder=R/'extension/assets/dusk';folder.mkdir(parents=True,exist_ok=True)
palette=['graphite','amber','lunar','moss','iris','sand']
base=np.asarray(Image.open(R/'tools/source-waves/graphite.webp').convert('RGB')).astype(float)
d=np.diff(base.mean(2),axis=0);xs=np.arange(0,1920,12)
traces=[]
for initial in [133,294,460,630]:
 y=initial;line=[]
 for x in xs:
  lo=max(1,y-14);hi=min(1078,y+15);y=lo+int(np.argmax(d[lo:hi,x]));line.append(y+1)
 line=np.convolve(np.pad(line,(2,2),mode='edge'),np.array([1,2,3,2,1])/9,mode='valid').tolist()
 line.append(line[-1]+(line[-1]-line[-2]));traces.append(line)
xs=np.append(xs,1920);traces=np.array(traces)
extended=[]
for i in [-4,-3,-2,-1]:
 extended.append(traces[0]+i*(traces[1]-traces[0]))
extended.extend(traces)
for i in [4,5,6,7,8]:extended.append(traces[-1]+(i-3)*(traces[-1]-traces[-2]))
def curve(ys,reverse=False):
 points=list(zip(xs,ys));points=points[::-1] if reverse else points
 out=f'L{points[0][0]:.1f},{points[0][1]:.1f}'
 for i in range(len(points)-1):
  p0=points[max(0,i-1)];p1=points[i];p2=points[i+1];p3=points[min(len(points)-1,i+2)]
  out+=f'C{p1[0]+(p2[0]-p0[0])/6:.1f},{p1[1]+(p2[1]-p0[1])/6:.1f} {p2[0]-(p3[0]-p1[0])/6:.1f},{p2[1]-(p3[1]-p1[1])/6:.1f} {p2[0]:.1f},{p2[1]:.1f}'
 return out
def svg(content):return '<svg xmlns="http://www.w3.org/2000/svg" width="7680" height="4320" viewBox="0 0 1920 1080">'+content+'</svg>'
def rgb(v):return '#'+''.join(f'{max(0,min(255,round(c))):02x}' for c in v)
for id in palette:
 picture=np.asarray(Image.open(R/f'tools/source-waves/{id}.webp').convert('RGB')).astype(float)
 light=np.median([picture[int(min(1079,round(y+3))),x] for x,y in zip(xs[:-1],traces[0,:-1]) if y<1076],axis=0)
 dark=np.median([picture[int(max(0,round(y-3))),x] for x,y in zip(xs[:-1],traces[1,:-1]) if 3<y<1080],axis=0)
 paths='<defs><linearGradient id="wave" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+rgb(light)+'"/><stop offset="1" stop-color="'+rgb(dark)+'"/></linearGradient></defs><rect width="1920" height="1080" fill="'+rgb(dark)+'"/>'
 for top,bottom in zip(extended,extended[1:]):paths+='<path d="M0,'+f'{top[0]:.1f}'+curve(top)+curve(bottom,True)+'Z" fill="url(#wave)"/>'
 (folder/(id+'.svg')).write_text(svg(paths),encoding='utf-8')

def checkers(a,b):return f'<defs><pattern id="checks" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="{a}"/><path d="M0 0h8v8H0zM8 8h8v8H8z" fill="{b}"/></pattern></defs><rect width="1920" height="1080" fill="url(#checks)"/>'
new=[]
for id,name,a,b in [('retro-checker','Macintosh · Клетка','#babac0','#a4a4ab'),('retro-checker-dark','Macintosh · Тёмная клетка','#26272b','#202125')]:
 (folder/(id+'.svg')).write_text(svg(checkers(a,b)),encoding='utf-8');new.append((id,name,'retro',22))
for id,name,light in [('macpaint-light','MacPaint · Светлый',True),('macpaint-dark','MacPaint · Тёмный',False)]:
 paper,ink=('#d6d6d2','#29292c') if light else ('#25262a','#8e8f91')
 content=checkers('#b9b9ba' if light else '#202125','#aaaab0' if light else '#24252a')
 content+=f'<rect x="30" y="30" width="1860" height="1020" rx="6" fill="{paper}" stroke="{ink}" stroke-width="3"/><path d="M30 74h1860M110 74v976" stroke="{ink}" stroke-width="3"/><text x="960" y="60" text-anchor="middle" font-family="monospace" font-size="22" fill="{ink}">MacPaint</text><rect x="128" y="92" width="1740" height="936" fill="url(#checks)"/>'
 for n in range(14):
  x=42+(n%2)*30;y=100+(n//2)*48
  content+=f'<rect x="{x}" y="{y}" width="22" height="27" fill="none" stroke="{ink}" stroke-width="2"/><path d="M{x+4} {y+20}l13-14M{x+4} {y+7}h12" stroke="{ink}" stroke-width="3"/>'
 (folder/(id+'.svg')).write_text(svg(content),encoding='utf-8');new.append((id,name,'retro',28 if light else 8))
studio={
 'aurora':('Аврора','<defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#263b4e"/><stop offset=".5" stop-color="#486e68"/><stop offset="1" stop-color="#6c507e"/></linearGradient></defs><rect width="1920" height="1080" fill="#11191f"/>'+''.join(f'<path d="M-100 {500+i*90}C400 {200+i*50} 850 {1100-i*65} 2020 {300+i*100}V1200H-100Z" fill="url(#a)" opacity="{.15+i*.13}"/>' for i in range(5))),
 'silver':('Серебряный поток','<defs><linearGradient id="s"><stop stop-color="#15171c"/><stop offset=".52" stop-color="#747a85"/><stop offset="1" stop-color="#252832"/></linearGradient></defs><rect width="1920" height="1080" fill="#181b22"/>'+''.join(f'<path d="M{280+i*210} -200C{1100+i*40} 300 {200+i*60} 550 {800+i*200} 1280H2200V-200Z" fill="url(#s)"/>' for i in range(6))),
 'eclipse':('Затмение','<defs><radialGradient id="e"><stop stop-color="#c6a37e"/><stop offset=".55" stop-color="#57463c"/><stop offset="1" stop-color="#14151a"/></radialGradient></defs><rect width="1920" height="1080" fill="#14151a"/><circle cx="1460" cy="320" r="580" fill="url(#e)"/><circle cx="1475" cy="300" r="280" fill="#16171c"/>'),
 'night-grid':('Ночная сетка','<defs><pattern id="g" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M72 0H0V72" fill="none" stroke="#343842" stroke-width="1"/></pattern><radialGradient id="v"><stop stop-color="#14171c" stop-opacity="0"/><stop offset="1" stop-color="#14171c"/></radialGradient></defs><rect width="1920" height="1080" fill="#16191f"/><rect width="1920" height="1080" fill="url(#g)"/><rect width="1920" height="1080" fill="url(#v)"/>')}
for id,(name,content) in studio.items():
 (folder/(id+'.svg')).write_text(svg(content),encoding='utf-8');new.append((id,name,'local',8))
catalog=R/'extension/wallpapers.js';items=json.loads(catalog.read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';'))
for item in items:
 if item['id'] in palette:item.update(image='assets/dusk/'+item['id']+'.svg',thumb='assets/dusk/'+item['id']+'-thumb.webp',collection='local',vector=True,width=7680,height=4320)
for id,name,collection,dim in new:
 if not any(i['id']==id for i in items):items.append({'id':id,'name':name,'dim':dim,'collection':collection,'image':'assets/dusk/'+id+'.svg','thumb':'assets/dusk/'+id+'-thumb.webp','vector':True,'width':7680,'height':4320})
order={id:n for n,id in enumerate(palette)}
items.sort(key=lambda i:(0 if i['id'] in order else 1 if i.get('collection') in ('local','retro') else 2 if i.get('collection')=='mac' else 3 if i.get('collection')=='classic' else 4,order.get(i['id'],0)))
catalog.write_text('const WALLPAPERS = '+json.dumps(items,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
print('Vector waves restored; catalog contains',len(items),'wallpapers')
