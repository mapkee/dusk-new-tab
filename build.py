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
                'strict_min_version': '140.0',
                'data_collection_permissions': {'required': ['none']}
            }}
        with ZipFile(destination / f'Dusk-{browser}.zip', 'w', ZIP_DEFLATED) as archive:
            archive.writestr('manifest.json', json.dumps(config, ensure_ascii=False, indent=2))
            for path in sorted(source.rglob('*')):
                if path.is_file() and path.name != 'manifest.json':
                    archive.write(path, path.relative_to(source))

if __name__ == '__main__':
    build(ROOT / 'extension', ROOT / 'dist')
