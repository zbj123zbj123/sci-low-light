"""Independent evaluation of SCI CVPR 2022 public checkpoints on LOL-v1 eval15."""
import argparse
import csv
from io import BytesIO
import json
import math
from pathlib import Path
import platform
from zipfile import ZipFile

import cv2
import numpy as np
import PIL
from PIL import Image
import torch

from sci import REVISION, ROOT, WEIGHTS, load_model, predict, verified_file

DATASET = 'https://huggingface.co/datasets/okita-souji/LOLv1/resolve/443818c380a4159db7f344cd9319b75e85ee5cbf/test.zip'
DIGEST = 'd425ccb38436d2fd4b26783b0ff97b6fc14a34524c1924a7dc62e9c0d9c9f080'
IDS = [1, 22, 23, 55, 79, 111, 146, 179, 493, 547, 665, 669, 748, 778, 780]


def load_rgb(source):
    with Image.open(source) as im:
        if im.size != (600, 400):
            raise ValueError(f"Expected an unmodified 600x400 PNG, got {im.size}")
        return np.array(im.convert("RGB"))


def pairs(data):
    """Allow either the original eval15 directory or the pinned zip mirror."""
    if data:
        for i in IDS:
            yield i, load_rgb(data / "low" / f"{i}.png"), load_rgb(data / "high" / f"{i}.png")
        return
    archive = verified_file(ROOT / "refs" / "test.zip", DATASET, DIGEST)
    with ZipFile(archive) as z:
        for i in IDS:
            low = z.read(f"test/low/{i}.png")
            high = z.read(f"test/high/{i}.png")
            yield i, load_rgb(BytesIO(low)), load_rgb(BytesIO(high))


def metrics(image, reference):
    """RGB PSNR and per-channel SSIM (11x11 Gaussian, sigma=1.5, valid window)."""
    a, b = image.astype(np.float64), reference.astype(np.float64)
    mse = ((a - b) ** 2).mean()
    psnr = 10 * math.log10(255 ** 2 / mse) if mse else math.inf

    def smooth(x):
        return cv2.GaussianBlur(x, (11, 11), 1.5)[5:-5, 5:-5]

    ma, mb = smooth(a), smooth(b)
    va = smooth(a * a) - ma ** 2
    vb = smooth(b * b) - mb ** 2
    cov = smooth(a * b) - ma * mb
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    luma = (2 * ma * mb + c1) / (ma ** 2 + mb ** 2 + c1)
    structure = (2 * cov + c2) / (va + vb + c2)
    return {'psnr_db': psnr, 'ssim': float((luma * structure).mean())}


def run(args):
    torch.set_num_threads(2)
    cv2.setNumThreads(1)
    models = {name: load_model(name, args.device) for name in WEIGHTS}
    levels = ['input', *models]
    args.out.mkdir(parents=True, exist_ok=True)
    rows = []
    for i, low, high in pairs(args.data):
        images = {'input': low, **{name: predict(model, low) for name, model in models.items()}}
        if args.save_images:
            for name, image in {**images, 'reference': high}.items():
                folder = args.out / name
                folder.mkdir(exist_ok=True)
                Image.fromarray(image).save(folder / f"{i}.png")
        for name, image in images.items():
            rows.append({'image_id': i, 'model': name, **metrics(image, high)})
        print(f"Evaluated {i}.png")
    means = {name: {metric: float(np.mean([row[metric] for row in rows if row['model'] == name]))
                    for metric in ['psnr_db', 'ssim']} for name in levels}
    result = {
        'dataset': 'LOL-v1 eval15', 'count': len(IDS), 'size': [600, 400],
        'source': 'local eval15' if args.data else DATASET,
        'checkpoint_source': f'https://github.com/vis-opt-group/SCI/tree/{REVISION}/CVPR/weights',
        'checkpoint_sha256': WEIGHTS,
        'environment': {'python': platform.python_version(), 'torch': torch.__version__,
                        'numpy': np.__version__, 'opencv': cv2.__version__, 'pillow': PIL.__version__,
                        'device': args.device, 'torch_threads': torch.get_num_threads()},
        'protocol': ('Unmodified RGB, 8-bit truncation following CVPR/test.py. PSNR on full RGB. '
                     'SSIM per channel with 11x11 Gaussian sigma 1.5, population covariance, '
                     'valid window. Equal-weight mean of 15 image scores. No exposure matching.'),
        'mean': means, 'samples': rows
    }
    with (args.out / 'metrics.csv').open('w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['image_id', 'model', 'psnr_db', 'ssim'])
        writer.writeheader()
        writer.writerows(rows)
    (args.out / 'metrics.json').write_text(json.dumps(result, indent=2) + "\n", encoding='utf-8')
    print(json.dumps(means, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data', type=Path, help='Original eval15/ containing low/ and high/ PNGs')
    parser.add_argument('--out', type=Path, default=ROOT / 'results')
    parser.add_argument('--device', default='cpu', choices=['cpu', 'cuda'])
    parser.add_argument('--save-images', action='store_true', help='Also save per-method PNGs for local study')
    run(parser.parse_args())
