"""Summarize near-white pixels in fixed crops, before any WebP compression."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'benchmark' / 'SCI-eval15'))
from sci import load_model, predict, torch
torch.set_num_threads(2)
nets = {level: load_model(level) for level in ('easy', 'medium', 'difficult')}
for name, cx, cy in [('aurora', .60, .62), ('canals', .45, .38), ('shinjuku', .72, .33)]:
    rgb = np.asarray(Image.open(ROOT / 'originals' / (name + '.jpg')).convert('RGB'))
    h, w = rgb.shape[:2]
    # One quarter of image width and height, centered on a feature of interest.
    x = slice(round((cx-.125)*w), round((cx+.125)*w))
    y = slice(round((cy-.125)*h), round((cy+.125)*h))
    images = {'input': rgb, **{level: predict(net,rgb) for level,net in nets.items()}}
    for key, pixels in images.items():
        roi = pixels[y,x,:]
        fraction = np.all(roi >= 245, axis=-1).mean()
        print(name, key, 'crop center', cx, cy, 'pixels', roi.shape[:2], 'near-white', f'{fraction:.2%}')
