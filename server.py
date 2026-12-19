import json
import os
from urllib.parse import urlparse, parse_qs
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
OVERRIDES = os.path.join(ROOT, 'src', 'data', 'levels', 'overrides.json')
BASE_LEVELS = os.path.join(ROOT, 'src', 'data', 'levels', 'base.json')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _send_json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == '/api/assets':
            prefix = (parse_qs(parsed.query).get('prefix') or [''])[0]
            if not prefix.endswith('/'):
                prefix += '/'
            root_abs = os.path.abspath(ROOT)
            target = os.path.abspath(os.path.join(ROOT, prefix))
            out = []
            if (target + os.sep).startswith(root_abs + os.sep) and os.path.isdir(target):
                exts = ('.png', '.jpg', '.jpeg', '.webp', '.gif')
                for base, dirs, files in os.walk(target):
                    for fn in files:
                        if fn.lower().endswith(exts):
                            out.append(os.path.relpath(os.path.join(base, fn), ROOT).replace(os.sep, '/'))
            out.sort()
            self._send_json(out)
            return
        if self.path.split('?')[0] == '/api/levels':
            try:
                with open(OVERRIDES, 'r', encoding='utf-8') as f:
                    obj = json.load(f)
            except Exception:
                obj = {}
            self._send_json(obj)
            return
        super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        if path == '/api/levels':
            target_file = OVERRIDES
        elif path == '/api/levels/base':
            target_file = BASE_LEVELS
        else:
            self.send_error(404)
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length <= 0 or length > 5_000_000:
                raise ValueError('bad length')
            raw = self.rfile.read(length)
            obj = json.loads(raw.decode('utf-8'))
            if not isinstance(obj, dict):
                raise ValueError('bad json')
            os.makedirs(os.path.dirname(target_file), exist_ok=True)
            tmp = target_file + '.%d.tmp' % threading.get_ident()
            if os.path.exists(target_file):
                try:
                    with open(target_file, 'r', encoding='utf-8') as f:
                        old_json = json.load(f)
                    with open(target_file + '.bak', 'w', encoding='utf-8') as f:
                        json.dump(old_json, f, ensure_ascii=False, indent=2)
                except Exception:
                    pass
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(obj, f, ensure_ascii=False, indent=2)
            os.replace(tmp, target_file)
            self._send_json({'ok': True})
        except Exception as e:
            print('POST /api/levels error:', e, file=sys.stderr, flush=True)
            self._send_json({'ok': False, 'error': str(e)}, 400)


if __name__ == '__main__':
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print('Sherwood server: http://127.0.0.1:%d' % PORT)
    srv.serve_forever()
