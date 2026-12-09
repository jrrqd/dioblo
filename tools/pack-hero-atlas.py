"""Produce a runtime sprite atlas from an exported RGBA master (no pose edits)."""
from argparse import ArgumentParser
from pathlib import Path
from PIL import Image

def pack(source, output):
    image = Image.open(source).convert('RGBA')
    image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    alpha = image.getchannel('A')
    # Invisible export noise takes up more space than the flat field and can
    # leave a faint rectangular edge when a sprite is enlarged in the HUD.
    image.putalpha(alpha.point([0 if n < 10 else 255 if n > 246 else n for n in range(256)]))
    image.save(output, 'WEBP', quality=84, method=5, alpha_quality=92)

if __name__=='__main__':
    ap=ArgumentParser(description=__doc__)
    ap.add_argument('source', type=Path)
    ap.add_argument('output', type=Path)
    args=ap.parse_args()
    pack(args.source,args.output)
