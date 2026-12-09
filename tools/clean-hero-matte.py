"""Remove a white or smoky matte from an RGBA character atlas before packing."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


def clean_cell(cell, matte):
    rgb = cell[..., :3].astype(np.float32)
    alpha = cell[..., 3].astype(np.float32)
    if matte == 'white':
        # Neutral near-white smoke has little chroma, even at full opacity.
        # Dark fabrics and saturated embroidery remain reliable interior seeds.
        light = np.min(rgb, axis=2)
        chroma = np.ptp(rgb, axis=2)
        confidence = np.maximum((210 - light) / 62, (chroma - 9) / 24)
        confidence = np.minimum(confidence, (alpha - 128) / 92)
    else:
        confidence = (alpha - 98) / 100

    seed = confidence >= .85
    # Keep subpixel antialiasing near artwork while rejecting isolated haze.
    components, count = ndimage.label(seed)
    sizes = np.bincount(components.ravel(), minlength=count + 1)
    keep = sizes >= 10
    keep[0] = False
    support = ndimage.binary_dilation(keep[components], iterations=3)
    opacity = np.clip(confidence, 0, 1) * support
    result = cell.copy()
    result[..., 3] = np.rint(alpha * opacity).astype(np.uint8)
    result[result[..., 3] == 0] = 0
    return result


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source', type=Path)
    cli.add_argument('destination', type=Path)
    cli.add_argument('--matte', choices=['white', 'smoke'], required=True)
    cli.add_argument('--columns', type=int, default=5)
    cli.add_argument('--rows', type=int, default=5)
    args = cli.parse_args()
    if args.source.resolve() == args.destination.resolve():
        cli.error('Choose a separate destination for the cleaned atlas.')
    original = np.asarray(Image.open(args.source).convert('RGBA'))
    h, w = original.shape[:2]
    if not (0 < args.rows <= h and 0 < args.columns <= w):
        cli.error('Grid must fit the source dimensions.')
    result = original.copy()
    for row in range(args.rows):
        for col in range(args.columns):
            region = np.s_[row*h//args.rows:(row+1)*h//args.rows,
                           col*w//args.columns:(col+1)*w//args.columns]
            result[region] = clean_cell(original[region], args.matte)
    Image.fromarray(result).save(args.destination)


if __name__ == '__main__':
    main()
