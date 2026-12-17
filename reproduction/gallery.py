"""Render the two additional SCI columns at native size for each gallery photograph.

Place beside showcase.py and run "python gallery.py". For the input and Easy columns
use showcase.py, which reads the same original JPEGs. WebP files are display copies.
"""
import argparse
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
PHOTOS = ("boat", "shinjuku", "aurora", "canals", "dusk")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--benchmark", type=Path, default=ROOT / "benchmark" / "SCI-eval15")
    cli.add_argument("--originals", type=Path, default=ROOT / "originals")
    cli.add_argument("--out", type=Path, default=ROOT.parent / "dist" / "assets")
    args = cli.parse_args()
    sys.path.insert(0, str(args.benchmark.resolve()))
    from sci import load_model, predict, torch

    torch.set_num_threads(3)
    args.out.mkdir(parents=True, exist_ok=True)
    nets = {level: load_model(level) for level in ("medium", "difficult")}
    for name in PHOTOS:
        with Image.open(args.originals / f"{name}.jpg") as raw:
            rgb = raw.convert("RGB")
        for level, net in nets.items():
            prediction = Image.fromarray(predict(net, rgb))
            path = args.out / f"{name}-{level}.webp"
            prediction.save(path, "WEBP", quality=89, method=5)
            with Image.open(path) as encoded:
                encoded.load()
                if encoded.size != rgb.size:
                    raise ValueError(f"Size mismatch in {path}")
            print(path.name, rgb.size, path.stat().st_size, flush=True)


if __name__ == "__main__":
    main()
