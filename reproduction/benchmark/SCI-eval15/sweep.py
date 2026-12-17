"""Measure the effect of scaling 8-bit RGB inputs on LOL-v1 eval15 scores."""
import argparse
import csv
import json
from pathlib import Path

import cv2
import numpy as np
import torch

from evaluate import IDS, load_rgb, metrics, pairs
from sci import WEIGHTS, load_model, predict

FACTORS = (0.25, 0.5, 0.75, 1.0, 1.5, 2.0)
MODELS = ('input', 'gamma', *WEIGHTS)
METRICS = ('psnr_db', 'ssim')


def rgb8(values):
    """Round halves up, clip, and store as 8-bit RGB."""
    return np.clip(np.floor(values + 0.5), 0, 255).astype(np.uint8)


def source_images(args):
    if args.images is None:
        yield from pairs(args.data)
        return
    for i in IDS:
        low = load_rgb(args.images / 'input' / f'{i}.png')
        high = load_rgb(args.images / 'reference' / f'{i}.png')
        yield i, low, high


def summarize(rows):
    expected = {(i, f, m) for i in IDS for f in FACTORS for m in MODELS}
    keys = [(row['image_id'], row['factor'], row['model']) for row in rows]
    if len(keys) != len(expected) or set(keys) != expected:
        raise ValueError('Expected one score per image, factor and model')
    summary = {'count': len(IDS), 'factors': FACTORS, 'models': MODELS}
    winners = {}
    for metric in METRICS:
        means = {
            name: [
                float(np.mean([row[metric] for row in rows
                               if row['factor'] == f and row['model'] == name]))
                for f in FACTORS
            ] for name in MODELS
        }
        winners[metric] = [
            max(MODELS, key=lambda model: means[model][idx]) for idx in range(len(FACTORS))
        ]
        summary[metric] = {key: [round(x, 8) for x in scores] for key, scores in means.items()}
    summary['winners'] = winners
    return summary


def run(args):
    torch.set_num_threads(2)
    cv2.setNumThreads(1)
    models = {name: load_model(name, args.device) for name in WEIGHTS}
    # The gamma baseline and all checkpoints receive the same quantized input.
    codes = np.arange(256, dtype=np.float64)
    scales = {f: rgb8(codes * f) for f in FACTORS}
    gamma = rgb8(255.0 * np.sqrt(codes / 255.0))
    rows = []
    for i, low, high in source_images(args):
        for f in FACTORS:
            x = scales[f][low]
            outputs = {'input': x, 'gamma': gamma[x]}
            outputs.update({name: predict(model, x) for name, model in models.items()})
            for name, image in outputs.items():
                rows.append({'image_id': i, 'factor': f, 'model': name, **metrics(image, high)})
        print(f'Completed {i}.png', flush=True)

    summary = summarize(rows)
    args.out.mkdir(parents=True, exist_ok=True)
    with (args.out / 'sweep.csv').open('w', newline='', encoding='utf-8') as file:
        writer = csv.DictWriter(file, fieldnames=['image_id', 'factor', 'model', *METRICS])
        writer.writeheader()
        writer.writerows(rows)
    compact = json.dumps(summary, separators=(',', ':'), allow_nan=False)
    (args.out / 'sweep.js').write_text('window.SCI_SWEEP = ' + compact + ';\n', encoding='utf-8')
    print(compact)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    sources = parser.add_mutually_exclusive_group()
    sources.add_argument('--data', type=Path, help='Local eval15/ with low/ and high/')
    sources.add_argument('--images', type=Path, help='Saved evaluate.py output with input/ and reference/')
    parser.add_argument('--out', type=Path, default=Path(__file__).resolve().parent / 'results')
    parser.add_argument('--device', default='cpu', choices=['cpu', 'cuda'])
    run(parser.parse_args())
