# SCI · Self-Calibrated Illumination

[Interactive project page](https://zbj123zbj123.github.io/sci-low-light/) · [CVPR 2022 paper](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html) · [Authors' repository](https://github.com/vis-opt-group/SCI/tree/main/CVPR)

This independent study reproduces inference for *Toward Fast, Flexible, and Robust Low-Light Image Enhancement* by Long Ma, Tengyu Ma, Risheng Liu, Xin Fan and Zhongxuan Luo. We ran the authors’ three public SCI models, ported the estimator to a browser worker, and evaluated the models on LOL-v1. The paper used different weights for its published tables. We did not retrain the network.

![The SCI project page showing an interactive night scene](preview.jpg)

## View the project

Open `dist/index.html` directly, or serve the static files from the project root.

```sh
python -m http.server 8000 --directory dist
```

Open [the local page](http://localhost:8000/). Drag the divider on the cover to compare the input with SCI Easy. Use the lower-right button for an unobstructed view. The local demo runs in a Web Worker. Photos stay on the device and are scaled to a maximum long side of 1,600 pixels.

The cover and synchronized crops use full-resolution PyTorch predictions saved as WebP images. The browser demo runs fresh inference on smaller sample images. Resizing and encoding can introduce small pixel differences. None of the six showcase images enter the LOL-v1 evaluation.

## Framework and implementation

The [method section](https://zbj123zbj123.github.io/sci-low-light/#method) includes [Figure 2](dist/assets/sci-framework.png) from Ma et al. (CVPR 2022, p. 5639), distributed by the [authors](https://github.com/vis-opt-group/SCI/blob/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/Figs/Flowchart.png) under the [SCI license](dist/assets/SCI-LICENSE.txt).

Our [layer diagram](dist/assets/sci-architecture.svg) follows the [released CVPR model](https://github.com/vis-opt-group/SCI/blob/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/model.py). It shows the 258-parameter estimator, the 5,619-parameter training calibrator and their skip connections. The displayed input, illumination and output are the Easy example. Regenerate this vector figure with Node.js 18 or later after running the showcase script.

## Findings

| Method | Mean PSNR (dB) | Mean SSIM |
| --- | ---: | ---: |
| Input | 7.7733 | 0.195212 |
| Gamma 0.5 | 12.3288 | 0.562602 |
| SCI Easy | 9.5802 | 0.369170 |
| SCI Medium | 14.7840 | 0.521964 |
| SCI Difficult | 13.8063 | 0.526078 |

At the original brightness, Medium achieved the highest mean PSNR. A simple square-root curve achieved the highest mean SSIM. The 15 test pairs come from LOL-v1. The authors trained Medium partly on LOL, and the results may differ on other data.

- [Evaluation protocol](reproduction/benchmark/SCI-eval15/README.md) and [per-image scores](dist/assets/metrics.csv) cover the three SCI models and the original inputs.
- [Brightness experiment](reproduction/benchmark/SCI-eval15/SWEEP.md) and [450 measurements](dist/assets/sweep.csv) compare five methods on the same 15 pairs at six digital brightness levels. The unscaled condition repeats the main test with the gamma baseline added.
- [Browser validation](reproduction/worker/README.md) describes weight export and agreement with PyTorch. The 15 implementation checks are separate from the 15 LOL evaluation pairs.

## Reproduce the experiments

Download the [self-contained scripts and model weights](dist/assets/SCI-eval15.zip), or run the following commands from the repository root. Python 3.11 is recommended. The scripts fetch the test images separately and check their SHA-256 hash. See the evaluation protocol for offline options.

```sh
cd reproduction/benchmark/SCI-eval15
python -m pip install -r requirements.txt
python evaluate.py --out rerun --save-images
python sweep.py --out rerun
```

To reproduce the visual comparisons, run these commands from the repository root in the same environment. The last command requires Node.js 18 or later and FFmpeg with drawtext and libx264 support.

```sh
python reproduction/showcase.py
node reproduction/architecture.mjs
python reproduction/gallery.py
python reproduction/check_highlights.py
node reproduction/film/create-film.mjs --assets dist/assets --out dist/assets/showcase.mp4
```

The highlight diagnostic measures the fraction of pixels with all three channels at least 245 in fixed crops of three photographs. The measurements use model outputs before WebP encoding. Near-white pixels can also occur in the original scene.

## Sources and credits

- [SCI code and model license](dist/assets/SCI-LICENSE.txt) © 2022 Tengyu Ma.
- [Deep Retinex Decomposition for Low-Light Enhancement](https://arxiv.org/abs/1808.04560), Wei et al., BMVC 2018. The repository excludes the LOL test photographs.
- [Image Quality Assessment: From Error Visibility to Structural Similarity](https://www.ece.uwaterloo.ca/~z70wang/publications/ssim.html), Wang et al., IEEE Transactions on Image Processing, 2004.
- [Five photographs](reproduction/originals/sources.txt) by Marek Okon, Alexandros Giannakakis, Ari Dinar, mana5280 and Fabio Sasso under the [Unsplash License](https://unsplash.com/license).
- [Mount Fuji illustration](reproduction/originals/fuji.png) created with OpenAI’s image generator. The [generation prompt](reproduction/originals/fuji-prompt.txt) is included for transparency.
- [Manrope font license](dist/assets/OFL.txt). The visual narrative takes inspiration from [LoopViM](https://rover-xingyu.github.io/LoopViM/), with original implementation and experiments.

The main branch contains the source, imagery, and experiments. The root of the `gh-pages` branch serves the contents of `dist/`.
