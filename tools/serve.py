"""Local QA server, including a real favicon endpoint for shortcut tests."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse

ROOT = Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/favicon.ico?dusk=1':
            data = (ROOT / 'extension/assets/icon-48.png').read_bytes()
            self.send_response(200)
            self.send_header('Content-Type', 'image/png')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()
    def log_message(self, *args):
        pass

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    print(f'Dusk QA: http://127.0.0.1:{args.port}/dist/mobile/', flush=True)
    ThreadingHTTPServer(('127.0.0.1', args.port), partial(Handler, directory=ROOT)).serve_forever()
