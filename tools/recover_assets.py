#!/usr/bin/env python3
"""Reconstruye web/assets (iconos, fuentes, ilustraciones, iconos PWA) desde el APK de ClickUp.

Uso:
    python3 tools/recover_assets.py /ruta/ClickUp.apk
    python3 tools/recover_assets.py /ruta/ClickUp.xapk   # bundle de APKPure/APKMirror

Extrae:
  web/assets/icons/pop_icon_XXXX.png     atlas monocromo (sheet_144.icons)
  web/assets/icons/custom_icon_XXXX.png  atlas de iconos de apps
  web/assets/fonts/                      Inter, SF Pro, Google Sans, Plus Jakarta, Roboto Serif…
  web/assets/svg/                        ilustraciones/wordmark
  web/assets/pwa/                        iconos 180/192/512 + maskable
"""
import io
import os
import sys
import zipfile

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web')
ASSETS = os.path.join(WEB, 'assets')

FLUTTER = 'assets/flutter_assets/'
UI4 = FLUTTER + 'packages/clickup_ui4/'
FONTS = ['InterVariable.ttf', 'SanFranciscoPro.ttf', 'GoogleSans.ttf',
         'PlusJakartaSans.ttf', 'RobotoSerif.ttf']


def open_apk(path):
    """Devuelve (zip, prefijo) para un .apk o el APK base dentro de un .xapk/.apkm."""
    outer = zipfile.ZipFile(path)
    if path.endswith(('.xapk', '.apkm', '.zip')):
        base = [n for n in outer.namelist()
                if n.endswith('.apk') and 'config.' not in os.path.basename(n)]
        if not base:
            base = [n for n in outer.namelist() if n.endswith('.apk')]
        if not base:
            raise SystemExit('No encontré el APK base dentro del bundle')
        base = sorted(base, key=lambda n: outer.getinfo(n).file_size)[-1]
        print(f'APK base: {base}')
        return zipfile.ZipFile(io.BytesIO(outer.read(base))), zipfile.ZipFile(path)
    return outer, None


def slice_icons(apk, sheet):
    out = os.path.join(ASSETS, 'icons')
    os.makedirs(out, exist_ok=True)
    p = f'{UI4}assets/{sheet}/sheet_144.icons'
    try:
        data = apk.read(p)
    except KeyError:
        print(f'  ! falta {p}')
        return 0
    sig = b'\x89PNG\r\n\x1a\n'
    offs, i = [], 0
    while True:
        j = data.find(sig, i)
        if j < 0:
            break
        offs.append(j)
        i = j + 1
    offs.append(len(data))
    n = 0
    for k in range(len(offs) - 1):
        chunk = data[offs[k]:offs[k + 1]]
        try:
            im = Image.open(io.BytesIO(chunk))
            im.load()
        except Exception:
            continue
        im.save(os.path.join(out, f'{sheet}_{n:04d}.png'))
        n += 1
    print(f'  {sheet}: {n} iconos')
    return n


def copy_fonts(apk):
    out = os.path.join(ASSETS, 'fonts')
    os.makedirs(out, exist_ok=True)
    copied = 0
    for name in FONTS:
        p = f'{UI4}fonts/{name}'
        try:
            data = apk.read(p)
        except KeyError:
            print(f'  ! falta {name}')
            continue
        open(os.path.join(out, name), 'wb').write(data)
        copied += 1
    # fuentes sueltas en flutter_assets/fonts
    for name in apk.namelist():
        if name.startswith(FLUTTER + 'fonts/') and name.endswith(('.ttf', '.otf')):
            dest = os.path.join(out, os.path.basename(name))
            if not os.path.exists(dest):
                open(dest, 'wb').write(apk.read(name))
                copied += 1
    print(f'  fuentes: {copied}')


def copy_svgs(apk):
    out = os.path.join(ASSETS, 'svg')
    os.makedirs(out, exist_ok=True)
    n = 0
    for name in apk.namelist():
        if name.startswith(UI4 + 'assets/illustration/') and name.endswith('.svg'):
            open(os.path.join(out, os.path.basename(name)), 'wb').write(apk.read(name))
            n += 1
    print(f'  ilustraciones: {n} SVG')


def pwa_icons():
    out = os.path.join(ASSETS, 'pwa')
    os.makedirs(out, exist_ok=True)
    W = 512
    base = Image.new('RGBA', (W, W))
    px = base.load()
    c1, c2 = (137, 48, 253), (73, 204, 249)
    for y in range(W):
        for x in range(W):
            t = (x + y) / (2 * W - 2)
            px[x, y] = (int(c1[0] + (c2[0] - c1[0]) * t),
                        int(c1[1] + (c2[1] - c1[1]) * t),
                        int(c1[2] + (c2[2] - c1[2]) * t), 255)
    glyph = os.path.join(ASSETS, 'icons', 'pop_icon_0421.png')
    if os.path.exists(glyph):
        g = Image.open(glyph).convert('RGBA')
        white = Image.new('RGBA', g.size, (255, 255, 255, 0))
        white.putalpha(g.split()[3])
        gs = int(W * 0.56)
        white = white.resize((gs, gs), Image.LANCZOS)
        base.alpha_composite(white, ((W - gs) // 2, (W - gs) // 2))
    mask = Image.new('L', (W, W), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, W - 1], radius=int(W * 0.22), fill=255)
    icon = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    icon.paste(base, (0, 0), mask)
    icon.save(os.path.join(out, 'icon-512.png'))
    for s in (192, 180):
        icon.resize((s, s), Image.LANCZOS).save(os.path.join(out, f'icon-{s}.png'))
    base.save(os.path.join(out, 'icon-maskable-512.png'))
    print('  iconos PWA: 4')


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    apk, outer = open_apk(sys.argv[1])
    print('Extrayendo assets…')
    total = slice_icons(apk, 'pop_icon') + slice_icons(apk, 'custom_icon')
    copy_fonts(apk)
    copy_svgs(apk)
    pwa_icons()
    print(f'Listo: {total} iconos en {os.path.join(ASSETS, "icons")}')
    if outer is not None:
        outer.close()


if __name__ == '__main__':
    main()
