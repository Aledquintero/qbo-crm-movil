#!/usr/bin/env python3
"""Lanza el túnel quick de Cloudflare y guarda la URL pública en PUBLIC_URL.txt."""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL_FILE = os.path.join(ROOT, 'PUBLIC_URL.txt')
LOG_FILE = '/tmp/opencode/cloudflared.log'
CLOUDFLARED = os.path.expanduser('~/.local/bin/cloudflared')
PAT = re.compile(r'https://[a-z0-9-]+\.trycloudflare\.com')


def main():
    os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
    proc = subprocess.Popen(
        [CLOUDFLARED, 'tunnel', '--url', 'http://localhost:8080', '--no-autoupdate'],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    with open(LOG_FILE, 'a', encoding='utf-8') as log:
        for line in proc.stdout:
            sys.stdout.write(line)
            sys.stdout.flush()
            log.write(line)
            log.flush()
            m = PAT.search(line)
            if m and 'trycloudflare' in line:
                with open(URL_FILE, 'w', encoding='utf-8') as f:
                    f.write(m.group(0) + '\n')
    return proc.wait()


if __name__ == '__main__':
    raise SystemExit(main())
