#!/usr/bin/env python3
"""Servidor estatico con no-store para textos (HTML/CSS/JS): los cambios se ven al instante."""
import os, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
NO_STORE = ('.html', '.css', '.js', '.mjs', '.webmanifest', '.json', '.svg', '.txt')

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path = self.path.split('?')[0].lower()
        if path.endswith(NO_STORE) or path in ('/', ''):
            self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    handler = partial(Handler, directory=os.path.abspath(WEB))
    print(f'Qbo Modular CRM -> http://localhost:{port} (no-store en textos)')
    ThreadingHTTPServer(('', port), handler).serve_forever()
