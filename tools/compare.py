#!/usr/bin/env python3
"""Compara una captura de referencia con la del clon usando pixelmatch.

Uso:
  python3 tools/compare.py refs/ref-1.jpg shots/home.png shots/home-diff.png 196 0.12

- `crop_top`: píxeles a recortar de la referencia (barra de estado + temporizador).
  Las capturas originales son 724x1568; el área de app empieza en y=196.
- La captura del clon se genera a 362x686 @2x = 724x1372, que coincide con
  el área de app de la referencia.
"""
import sys
from PIL import Image
from pixelmatch.contrib.PIL import pixelmatch


def main():
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    ref_path, shot_path, out_path = sys.argv[1:4]
    crop_top = int(sys.argv[4]) if len(sys.argv) > 4 else 196
    threshold = float(sys.argv[5]) if len(sys.argv) > 5 else 0.12

    ref = Image.open(ref_path).convert('RGB')
    ref = ref.crop((0, crop_top, ref.width, ref.height))
    shot = Image.open(shot_path).convert('RGB')
    if shot.size != ref.size:
        shot = shot.resize(ref.size, Image.LANCZOS)

    diff = Image.new('RGBA', ref.size, (0, 0, 0, 255))
    mismatch = pixelmatch(ref, shot, diff, threshold=threshold, includeAA=False, alpha=0.12)
    total = ref.width * ref.height
    pct = 100 * mismatch / total

    sheet = Image.new('RGB', (ref.width * 3 + 20, ref.height), (0, 0, 0))
    sheet.paste(ref, (0, 0))
    sheet.paste(shot, (ref.width + 10, 0))
    sheet.paste(diff.convert('RGB'), (ref.width * 2 + 20, 0))
    sheet.save(out_path)

    print(f'{shot_path}: {mismatch}/{total} px distintos ({pct:.2f}%) -> {out_path}')


if __name__ == '__main__':
    main()
