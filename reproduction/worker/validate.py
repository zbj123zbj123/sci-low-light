"""Compare browser-equivalent worker output with PyTorch CPU inference, including edge padding."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
from urllib.request import urlopen
from io import BytesIO

import numpy as np
import torch
from torch.nn import functional as F

from export_worker import BASE, HERE, SHA256, load_weights


@torch.inference_mode()
def reference(input_rgba, state):
    # Inference equations from CVPR/model.py (Finetunemodel.eval()).
    x = torch.tensor(input_rgba[:, :, :3], dtype=torch.float32).permute(2, 0, 1)[None] / 255

    def conv(x, layer):
        key = "enhance." + layer + ".0."
        return F.conv2d(x, state[key + "weight"], state[key + "bias"], padding=1)

    bn = "enhance.blocks.0.1."
    f = F.relu(conv(x, "in_conv"))
    h = conv(f, "blocks.0")
    h = F.batch_norm(h, state[bn + "running_mean"], state[bn + "running_var"],
                     state[bn + "weight"], state[bn + "bias"], training=False, eps=1e-5)
    h = f + F.relu(h)
    light = (x + conv(h, "out_conv").sigmoid()).clamp(0.0001, 1)
    output = (x / light).clamp(0, 1)

    def to_bytes(tensor):
        result = input_rgba.copy()
        result[:, :, :3] = (tensor[0].permute(1, 2, 0).numpy() * 255).astype(np.uint8)
        return result

    return to_bytes(output), to_bytes(light)


def cases(model, include_samples):
    rng = np.random.default_rng(42)
    yield "edge", np.array([[[0, 3, 255, 128]]], dtype=np.uint8)
    yield "column", rng.integers(256, size=(31, 1, 4), dtype=np.uint8)
    yield "mixed", rng.integers(256, size=(193, 257, 4), dtype=np.uint8)
    yield "low", rng.integers(48, size=(540, 960, 4), dtype=np.uint8)
    if include_samples:
        from PIL import Image
        sample = {"easy": "0016.png", "medium": "00051.png", "difficult": "1482.png"}[model]
        with urlopen(f"{BASE}/data/{model}/{sample}", timeout=30) as reply:
            with Image.open(BytesIO(reply.read())) as image:
                yield sample, np.array(image.convert("RGBA"))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", action="store_true", help="Also test one official photo per model.")
    args = parser.parse_args()
    torch.set_num_threads(2)
    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        root = Path(tmp)
        tests = []
        for model in SHA256:
            state = load_weights(model)
            for label, rgba in cases(model, args.samples):
                name = model + "-" + label
                result, light = reference(rgba, state)
                rgba.tofile(root / (name + ".input"))
                light.tofile(root / (name + ".light"))
                result.tofile(root / (name + ".rgba"))
                tests.append(dict(model=model, width=rgba.shape[1], height=rgba.shape[0], name=name))
        (root / "cases.json").write_text(json.dumps(tests), encoding="utf-8")
        subprocess.run(["node", str(HERE / "test_worker.mjs"), tmp], check=True, cwd=HERE)


if __name__ == "__main__":
    main()
