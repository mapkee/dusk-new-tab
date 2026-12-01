"""Vendor open-source variable fonts and their licenses from Google Fonts."""
from concurrent.futures import ThreadPoolExecutor
import json, subprocess
from pathlib import Path
R=Path(__file__).resolve().parents[1]
families=[('inter','Inter'),('manrope','Manrope'),('nunito','Nunito'),('montserrat','Montserrat'),('comfortaa','Comfortaa'),('rubik','Rubik'),('oswald','Oswald'),('bitter','Bitter'),('playfairdisplay','Playfair Display'),('jetbrainsmono','JetBrains Mono'),('lora','Lora'),('sourcesans3','Source Sans 3')]
folder=R/'extension/assets/fonts';folder.mkdir(parents=True,exist_ok=True)
def get(url):
 return subprocess.run(['curl.exe','-fsSL','--retry','2','--max-time','45',url],capture_output=True,check=True).stdout
def download(item):
 id,name=item; destination=folder/(id+'.ttf')
 if not destination.exists():
  listing=json.loads(get('https://api.github.com/repos/google/fonts/contents/ofl/'+id))
  candidates=[entry for entry in listing if entry['name'].endswith('.ttf') and 'Italic' not in entry['name']]
  candidates.sort(key=lambda entry:'[' not in entry['name'])
  destination.write_bytes(get(candidates[0]['download_url']))
 (folder/(id+'-OFL.txt')).write_bytes(get('https://raw.githubusercontent.com/google/fonts/main/ofl/'+id+'/OFL.txt'))
 print(name,destination.stat().st_size,flush=True)
 return {'id':id,'name':name,'family':'Dusk '+name}
with ThreadPoolExecutor(max_workers=4) as pool: catalog=list(pool.map(download,families))
(R/'extension/fonts.js').write_text('const FONT_CATALOG = '+json.dumps(catalog,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
(R/'extension/fonts.css').write_text('\n'.join('@font-face { font-family: "'+item['family']+'"; src:url("assets/fonts/'+item['id']+'.ttf") format("truetype"); font-weight:100 900; font-style:normal; font-display:swap; }' for item in catalog)+'\n',encoding='utf-8')

