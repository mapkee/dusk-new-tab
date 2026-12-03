"""Build both store archives using only the Python standard library."""
from pathlib import Path
import json
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent

def build(source, destination):
    destination.mkdir(parents=True, exist_ok=True)
    for browser in ('Chromium', 'Firefox'):
        config = json.loads((source / 'manifest.json').read_text(encoding='utf-8'))
        if browser == 'Firefox':
            config.pop('minimum_chrome_version', None)
            config['browser_specific_settings'] = {'gecko': {
                'id': 'sumrak-new-tab@local.invalid',
                'strict_min_version': '142.0',
                'data_collection_permissions': {'required': ['none']}
            }}
        with ZipFile(destination / f'Dusk-{browser}.zip', 'w', ZIP_DEFLATED) as archive:
            archive.writestr('manifest.json', json.dumps(config, ensure_ascii=False, indent=2))
            for path in sorted(source.rglob('*')):
                if path.is_file() and path.name != 'manifest.json':
                    archive.write(path, path.relative_to(source))


def build_mobile():
    import hashlib
    import shutil
    from tempfile import TemporaryDirectory
    source = ROOT / 'extension'
    mobile = ROOT / 'mobile'
    output = ROOT / 'dist' / 'mobile'
    with TemporaryDirectory(dir=ROOT / 'dist') as temp:
        site = Path(temp)
        shutil.copytree(source / 'assets', site / 'assets')
        for name in ('app.js', 'styles.css', 'wallpapers.js', 'fonts.js', 'fonts.css'):
            shutil.copy(source / name, site / name)
        for path in mobile.iterdir():
            if path.name != 'sw.template.js':
                shutil.copy(path, site / path.name)
        head = """  <link rel="manifest" href="site.webmanifest">
  <link rel="apple-touch-icon" href="icon-180.png">
  <meta name="theme-color" content="#19191b">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Dusk">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <script defer src="boot.js"></script>
"""
        page = (source / 'index.html').read_text(encoding='utf-8')
        (site / 'index.html').write_text(page.replace('</head>', head + '</head>'), encoding='utf-8')
        paths = sorted(p for p in site.rglob('*') if p.is_file())
        template = (mobile / 'sw.template.js').read_text(encoding='utf-8')
        digest = hashlib.sha256(template.encode())
        urls = []
        for path in paths:
            url = './' + path.relative_to(site).as_posix()
            urls.append(url)
            digest.update(url.encode())
            digest.update(path.read_bytes())
        catalog = json.loads((source / 'wallpapers.js').read_text(encoding='utf-8-sig').split('=', 1)[1].strip().rstrip(';'))
        photos = []
        for item in catalog:
            if not item.get('image') or item.get('vector'):
                continue
            photo = {'image': './' + item['image'], 'bytes': (site / item['image']).stat().st_size}
            for key in ('portrait', 'fallback'):
                if item.get(key): photo[key] = './' + item[key]
            if item.get('portrait'): photo['portraitBytes'] = (site / item['portrait']).stat().st_size
            photos.append(photo)
        worker = template.replace('__FILES__', json.dumps(urls)).replace('__HASH__', digest.hexdigest()[:16]).replace('__WALLPAPERS__', json.dumps(photos))
        (site / 'sw.js').write_text(worker, encoding='utf-8')
        if output.exists():
            shutil.rmtree(output)
        shutil.copytree(site, output)
    shutil.make_archive(str(ROOT / 'dist' / 'Dusk-iPhone-Web'), 'zip', output)

if __name__ == '__main__':
    build(ROOT / 'extension', ROOT / 'dist')
    build_mobile()
