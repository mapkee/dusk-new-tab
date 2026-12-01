"""Refresh the bundled macOS gallery from its attributed source. Requires Pillow."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
import time
import subprocess
from urllib.request import Request, urlopen
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
catalog = ROOT / 'extension/wallpapers.js'
items = json.loads(catalog.read_text(encoding='utf-8').split('=', 1)[1].strip().rstrip(';'))
folder = ROOT / 'extension/assets/macos'
folder.mkdir(parents=True, exist_ok=True)

def download(item):
    if item.get('collection') != 'mac':
        return
    source = item.get('source', item['image'])
    destination = folder / (item['id'] + '.webp')
    thumb = folder / (item['id'] + '-thumb.webp')
    if not destination.exists():
        for attempt in range(3):
            try:
                # WordPress's image CDN resizes the archive before transmission.
                original = source if attempt < 2 else item['thumb']
                resized = 'https://i0.wp.com/' + original.removeprefix('https://') + '?w=2560'
                result = subprocess.run(['curl.exe', '-fL', '--max-time', '35', '-sS', resized], capture_output=True, check=True)
                picture = Image.open(BytesIO(result.stdout)).convert('RGB')
                if picture.width < 1600:
                    raise ValueError(f'Background resolution is too low: {source}')
                picture.thumbnail((3840, 2400), Image.Resampling.LANCZOS)
                picture.save(destination, 'WEBP', quality=88, method=6)
                break
            except Exception:
                if attempt == 2:
                    raise
                time.sleep(1)
    with Image.open(destination) as picture:
        ImageOps.fit(picture, (360, 225), method=Image.Resampling.LANCZOS).save(thumb, 'WEBP', quality=80)
    item.update(source=source, image='assets/macos/' + destination.name, thumb='assets/macos/' + thumb.name)
    print(item['name'], flush=True)

with ThreadPoolExecutor(max_workers=6) as pool:
    list(pool.map(download, items))
catalog.write_text('const WALLPAPERS = ' + json.dumps(items, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
print('All 42 wallpapers cached.')
