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
settings=board('Каждая деталь — по-твоему.','42 фона macOS в комплекте. Мгновенный предпросмотр. Точные значения настроек.')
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
items=[i for i in items if i.get('collection')=='mac']
gallery=board('Вся история macOS. В одной галерее.','Все 42 фона включены в Dusk вместе с миниатюрами.',(1920,1610))
d=ImageDraw.Draw(gallery)
for n,item in enumerate(items):
    x=80+(n%7)*254; y=290+(n//7)*204
    pic=ImageOps.fit(Image.open(R/'extension'/item['image']),(236,148),method=Image.Resampling.LANCZOS)
    mask=Image.new('L',pic.size); ImageDraw.Draw(mask).rounded_rectangle((0,0,236,148),radius=12,fill=255)
    gallery.paste(pic,(x,y),mask)
    label=item['name'].replace('Tahoe Beach - ','Tahoe · ').replace('Big Sur Colorful ','Big Sur · ')
    d.text((x,y+158),label,font=font(17),fill='#d1cbd9')
d.text((80,1545),'Изображения macOS — Apple · архив 512 Pixels · превью реальных файлов Dusk',font=font(20),fill='#98909f')
gallery.save(R/'store/wallpapers.png',optimize=True)
print('Created hero.png, settings.png, wallpapers.png')
