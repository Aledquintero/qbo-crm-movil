#!/usr/bin/env python3
"""Captura Inicio y Chats a 362x686 @2x (724x1372), el área de app de las capturas."""
import os
from playwright.sync_api import sync_playwright

OUT = '/tmp/opencode/shots'
os.makedirs(OUT, exist_ok=True)

SHOTS = [
    ('home', 'http://127.0.0.1:8080/?screen=home'),
    ('projects', 'http://127.0.0.1:8080/?screen=projects'),
    ('contacts', 'http://127.0.0.1:8080/?screen=contacts'),
    ('chats', 'http://127.0.0.1:8080/?screen=chats&apps=1'),
    ('home-apps', 'http://127.0.0.1:8080/?screen=home&apps=1'),
]

with sync_playwright() as p:
    browser = p.chromium.launch()
    for name, url in SHOTS:
        page = browser.new_page(viewport={'width': 362, 'height': 686}, device_scale_factor=2)
        errors, bad = [], []
        page.on('console', lambda m, e=errors: e.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda exc, e=errors: e.append(str(exc)))
        page.on('response', lambda r, b=bad: b.append((r.status, r.url)) if r.status >= 400 else None)
        page.goto(url, wait_until='networkidle')
        page.wait_for_timeout(900)
        page.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important}')
        page.wait_for_timeout(120)
        page.screenshot(path=f'{OUT}/{name}.png')
        print(f'{name}: errors={errors[:4]} bad={bad[:4]}')
        page.close()
    browser.close()
