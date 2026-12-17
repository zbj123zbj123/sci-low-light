"""Portable CVPR 2022 SCI inference using the authors' published checkpoints.

Adapted from vis-opt-group/SCI, CVPR/model.py, at revision REVISION.
Copyright (c) 2022 Tengyu Ma. See LICENSE-SCI.txt.
"""
import argparse
import hashlib
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
import torch
from torch import nn

ROOT = Path(__file__).resolve().parent
REVISION = "f6f88fd73cd614dbeee17d61a0dbde3678b7e183"
WEIGHTS = {
    "easy": "b17326a26a93bf187ecbab217f9d3c57467a8b56020d4d9ff600ba257bbffb36",
    "medium": "4ff1e7e66e8f18114f790e5085ca4c936f0858e329e7ad1cb65b8aa09a9c6916",
    "difficult": "657fa1f280cae1035df0d5cbe628e91f2d0f28660df608a3fa3f7e9a71da5a13",
}


def verified_file(path, url, digest):
    """Check pinned files before reading. Never overwrite a mismatched file."""
    path = Path(path)
    if path.exists():
        contents = path.read_bytes()
    else:
        with urlopen(url, timeout=90) as source:
            contents = source.read()
    if hashlib.sha256(contents).hexdigest() != digest:
        raise ValueError(f"SHA-256 mismatch for {path.name}, expected {digest}")
    if not path.exists():
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(contents)
    return path


class SCI(nn.Module):
    """Single illumination-estimation stage, as used by Finetunemodel at test time."""
    def __init__(self):
        super().__init__()
        self.in_conv = nn.Sequential(nn.Conv2d(3, 3, 3, padding=1), nn.ReLU())
        self.conv = nn.Sequential(nn.Conv2d(3, 3, 3, padding=1), nn.BatchNorm2d(3), nn.ReLU())
        self.out_conv = nn.Sequential(nn.Conv2d(3, 3, 3, padding=1), nn.Sigmoid())

    def forward(self, x):
        features = self.in_conv(x)
        residual = self.out_conv(features + self.conv(features))
        illumination = (x + residual).clamp(0.0001, 1)
        return illumination, (x / illumination).clamp(0, 1)


def load_model(level='medium', device='cpu', weights_dir=ROOT / 'weights'):
    """Load the requested original checkpoint with strict validation."""
    url = f"https://raw.githubusercontent.com/vis-opt-group/SCI/{REVISION}/CVPR/weights/{level}.pt"
    path = verified_file(Path(weights_dir) / f"{level}.pt", url, WEIGHTS[level])
    original = torch.load(path, map_location='cpu', weights_only=True)
    # Original EnhanceNetwork registers the same residual block under two names.
    model = SCI()
    state = {}
    for name in model.state_dict():
        tensor = original['enhance.' + name]
        if name.startswith('conv.'):
            alias = 'enhance.blocks.0.' + name[len('conv.'):]
            if not torch.equal(tensor, original[alias]):
                raise ValueError(f"Unexpected checkpoint alias {alias}")
        state[name] = tensor
    model.load_state_dict(state, strict=True)
    return model.eval().to(device)


@torch.inference_mode()
def predict(model, rgb, return_illumination=False):
    """RGB PIL image or HWC uint8 NumPy array in, HWC uint8 RGB array out.

    With return_illumination=True, returns (enhanced, illumination), both uint8.
    Float-to-uint8 truncation follows the reference CVPR/test.py.
    """
    if isinstance(rgb, Image.Image):
        rgb = rgb.convert('RGB')
    array = np.asarray(rgb)
    if array.ndim != 3 or array.shape[-1] != 3 or array.dtype != np.uint8:
        raise ValueError("Expected H x W x 3 uint8 RGB")
    x = torch.from_numpy(array.copy()).permute(2, 0, 1).unsqueeze(0).contiguous()
    x = x.to(device=next(model.parameters()).device, dtype=torch.float32) / 255.0
    illumination, enhanced = model(x)

    def quantize(tensor):
        data = tensor[0].permute(1, 2, 0).cpu().numpy()
        return np.clip(data * 255.0, 0, 255).astype(np.uint8)

    if return_illumination:
        return quantize(enhanced), quantize(illumination)
    return quantize(enhanced)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Enhance an RGB image with SCI')
    parser.add_argument('source', type=Path)
    parser.add_argument('target', type=Path, help='Output PNG path')
    parser.add_argument('--level', choices=list(WEIGHTS), default='medium')
    parser.add_argument('--device', default='cpu', choices=['cpu', 'cuda'])
    args = parser.parse_args()
    with Image.open(args.source) as img:
        output = predict(load_model(args.level, args.device), img)
    args.target.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(output).save(args.target, format='PNG')
