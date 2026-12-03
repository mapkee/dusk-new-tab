"""Compose promotional boards from real QA captures; requires Pillow."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont, ImageOps
R=Path(__file__).resolve().parents[1]
def font(size,bold=False):
    return ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf' if bold else 'C:/Windows/Fonts/segoeui.ttf',size)
def board(title,subtitle,size=(1920,1200)):
    im=Image.new('RGB',size)
    d=ImageDraw.Draw(im)
    for y in range(size[1]):
        t=y/size[1]
        d.line((0,y,size[0],y),fill=(int(30-15*t),int(29-14*t),int(38-17*t)))
    logo=Image.open(R/'extension/assets/icon-128.png').convert('RGBA').resize((56,56),Image.Resampling.LANCZOS)
    im.paste(logo,(80,44),logo)
    d.text((154,45),'Dusk',font=font(37,True),fill='#f4ece6')
    d.text((80,122),title,font=font(58,True),fill='#f1efef')
    d.text((83,201),subtitle,font=font(24),fill='#aaa6b5')
    return im
def frame(im,path,box,phone=False):
    pic=Image.open(path).convert('RGB')
    w,h=box[2],box[3]
    pic=ImageOps.fit(pic,(w,h),method=Image.Resampling.LANCZOS)
    radius=34 if phone else 18
    d=ImageDraw.Draw(im)
    x,y=box[:2]
    d.rounded_rectangle((x-8,y-8,x+w+8,y+h+8),radius=radius+6,fill='#0a0a0f',outline='#5a5362',width=2)
    mask=Image.new('L',(w,h)); ImageDraw.Draw(mask).rounded_rectangle((0,0,w,h),radius=radius,fill=255)
    im.paste(pic,(x,y),mask)

hero=board('Твоя вкладка. Твой ритм.','Крупные часы · любимые сайты · обои, которые хочется рассматривать')
frame(hero,R/'dist/qa/brave-start.png',(80,300,1200,800))
frame(hero,R/'dist/qa/webkit-mobile-start.png',(1430,295,351,760),True)
ImageDraw.Draw(hero).text((1430,1085),'Dusk на iPhone',font=font(23),fill='#c4bbc9')
hero.save(R/'store/hero.png',optimize=True)
settings=board('Каждая деталь — по-твоему.','78 фонов по разделам. 4K–6K, векторные волны и оригинальный MacPaint.')
frame(settings,R/'dist/qa/brave-gallery.png',(80,300,1200,800))
frame(settings,R/'dist/qa/webkit-mobile-gallery.png',(1430,295,351,760),True)
settings.save(R/'store/settings.png',optimize=True)
ImageOps.fit(Image.open(R/'dist/qa/brave-start.png'),(1280,800),method=Image.Resampling.LANCZOS).save(R/'store/start.png',optimize=True)
wide=Image.new('RGB',(1400,560),'#1d1b25')
d=ImageDraw.Draw(wide)
logo=Image.open(R/'extension/assets/icon-128.png').convert('RGBA').resize((64,64),Image.Resampling.LANCZOS)
wide.paste(logo,(50,50),logo)
d.text((132,53),'Dusk',font=font(46,True),fill='#f1edee')
d.multiline_text((50,187),'Твоя вкладка.\nТвой ритм.',font=font(43,True),fill='#f1edee',spacing=8)
d.text((50,338),'Часы, сайты и обои — по-твоему.',font=font(19),fill='#aaa2b5')
crop=Image.open(R/'dist/qa/brave-start.png').crop((260,100,1180,800))
crop.save(R/'dist/qa/promo-crop.png')
frame(wide,R/'dist/qa/promo-crop.png',(550,30,800,500))
wide.save(R/'store/promo-wide.png',optimize=True)
small=Image.new('RGB',(440,280),'#1d1b25');d=ImageDraw.Draw(small)
small.paste(logo.resize((80,80)),(180,35),logo.resize((80,80)))
d.text((164,128),'Dusk',font=font(44,True),fill='#f1edee')
caption='Твоя вкладка. Твой ритм.'
width=d.textlength(caption,font=font(19))
d.text(((440-width)/2,207),caption,font=font(19),fill='#b9b1c2')
small.save(R/'store/promo-small.png',optimize=True)
items=json.loads((R/'extension/wallpapers.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
sections=[('local','Dusk · Волны и абстракции'),('retro','Ретро · Macintosh и MacPaint'),('mac','macOS · 4K–6K'),('classic','Mac OS 9 · 5K')]
rows=sum((len([i for i in items if i.get('image') and (i.get('collection') or 'local')==key])+6)//7 for key,_ in sections)
height=350+rows*204+len(sections)*66+70
gallery=board('78 фонов. Чёткие детали.','macOS 4K–6K · Mac OS 9 в 5K · векторные Dusk · оригинальный MacPaint',(1920,height))
d=ImageDraw.Draw(gallery); y=285
for key,title in sections:
 group=[i for i in items if (i.get('collection') or 'local')==key]
 d.text((80,y),title,font=font(27,True),fill='#e2dce8'); y+=50
 for n,item in enumerate(group):
  x=80+(n%7)*254; tile_y=y+(n//7)*204
  pic=ImageOps.fit(Image.open(R/'extension'/item['thumb']),(236,148),method=Image.Resampling.LANCZOS) if item.get('thumb') else Image.new('RGB',(236,148),'#19191b')
  mask=Image.new('L',pic.size);ImageDraw.Draw(mask).rounded_rectangle((0,0,236,148),radius=12,fill=255)
  gallery.paste(pic,(x,tile_y),mask)
  label=item['name'].replace('Tahoe Beach - ','Tahoe · ').replace('Big Sur Colorful ','Big Sur · ')
  d.text((x,tile_y+158),label,font=font(16),fill='#d1cbd9')
 y+=((len(group)+6)//7)*204+16
d.text((80,height-62),'Изображения macOS — Apple / архив 512 Pixels · исходные файлы доступны в приложении',font=font(18),fill='#98909f')
gallery.save(R/'store/wallpapers.png',optimize=True)
print('Created hero.png, settings.png, wallpapers.png')
