"""Use the same SCI inference as eval15 to build the interactive presentation gallery."""
import base64
import json
import sys
from io import BytesIO
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "benchmark" / "SCI-eval15"))
from sci import load_model, predict, torch

torch.set_num_threads(3)
out = ROOT.parent / "dist" / "assets"
out.mkdir(exist_ok=True, parents=True)
net = load_model("easy")
demos = {}
for name in ("fuji", "shinjuku", "aurora", "canals", "dusk", "boat"):
    source = ROOT / "originals" / (name + (".png" if name == "fuji" else ".jpg"))
    photo = Image.open(source).convert("RGB")
    output, light = predict(net, photo, True)
    print(name, photo.size)
    for key, data in zip(("low", "sci"), (photo, Image.fromarray(output))):
        data.save(out / f"{name}-{key}.webp", "WEBP", quality=93, method=5)
    if name == 'fuji':
        Image.fromarray(light).save(out / "fuji-light.webp", "WEBP", quality=91)
    # Embed compact input bitmaps so that the Web Worker lab also works via file://.
    photo.thumbnail((1152, 768), Image.Resampling.LANCZOS)
    stream = BytesIO()
    photo.save(stream, "WEBP", quality=88)
    demos[name] = "data:image/webp;base64," + base64.b64encode(stream.getvalue()).decode("ascii")
    photo.thumbnail((260, 175), Image.Resampling.LANCZOS)
    photo.save(out / f"{name}-sm.webp", "WEBP", quality=84)
(out.parent / "scenes.js").write_text("window.SCENES = " + json.dumps(demos) + ";", encoding="utf8")
