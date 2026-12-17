# SCI low-light enhancement on LOL-v1

This experiment reproduces the single-stage inference method of [Ma et al., CVPR 2022](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html). We evaluated three public checkpoints on all 15 pairs of real photographs in the LOL-v1 test set. Each low-light photograph and its enhanced versions were scored against the corresponding normal-exposure reference.

The [authors’ notes](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR#introduce-the-trained-model) explain that the paper used different checkpoints. We ran this supplementary evaluation without retraining. Each model name identifies a distinct training mix. Medium’s training data included LOL, so the results below apply only to these 15 pairs.

## Reproduce the experiment

Use Python 3.11, preferably in a virtual environment. Run these commands from this directory.

```sh
python -m pip install -r requirements.txt
python evaluate.py --out rerun --save-images
```

By default, the evaluator runs on the CPU, loads the three bundled checkpoints and downloads the test split. It verifies SHA-256 checksums for the checkpoints and the downloaded archive. To use a local `eval15` directory containing `low` and `high` subdirectories, run the following command.

```sh
python evaluate.py --data /path/to/eval15 --out rerun --save-images
```

Omit `--save-images` to save only the scores. To enhance your own photo, choose `easy`, `medium` or `difficult` with `--level`.

```sh
python sci.py input.png output.png --level medium
```

## Results

Compare the files in `rerun/` with the supplied results. [metrics.csv](results/metrics.csv) contains 60 image-level records. [metrics.json](results/metrics.json) also includes averages, data sources, software versions and the scoring protocol.

| Model | Main training data | PSNR (dB) | SSIM | Best PSNR (images) | Best SSIM (images) |
| --- | --- | ---: | ---: | ---: | ---: |
| Low-light input | — | 7.7733 | 0.195212 | 0 | 0 |
| Easy | MIT | 9.5802 | 0.369170 | 0 | 1 |
| Medium | LOL, LSRW | 14.7840 | 0.521964 | 14 | 5 |
| Difficult | DARKFACE | 13.8063 | 0.526078 | 1 | 9 |

Medium achieved the highest PSNR on 14 images. On `179.png`, Difficult led on PSNR and Easy led on SSIM. All three models scored below 8 dB on `55.png`, leaving a substantial gap between the enhanced images and the reference.

## Evaluation protocol

- **Images.** We used the original 600 × 400 RGB PNGs without cropping, exposure matching or test-time augmentation. Reference images were used only for scoring.
- **Inference.** The illumination estimator has three 3 × 3 convolutions, a residual block with batch normalization and 258 trainable parameters. We normalized RGB to [0, 1], added the predicted residual to the input and clipped the illumination map to [0.0001, 1]. We divided the input by this map per pixel and channel, clipped to [0, 1], multiplied by 255 and truncated to 8-bit integers as in the official `test.py`.
- **Scoring.** PSNR uses the full RGB image’s mean squared error and a peak value of 255. SSIM averages channel scores over complete 11 × 11 Gaussian windows with σ = 1.5, population variance and covariance, K1 = 0.01 and K2 = 0.03. Each image has equal weight in the final mean.
- **Verification.** We independently checked all 60 pairs of scores with scikit-image 0.16.2. Absolute differences were below 1e-8. On other hardware or numerical libraries, floating-point differences can change individual channel values by one level after truncation.

We ran inference on two CPU threads with Python 3.11.13, PyTorch 2.7.0+cu128, NumPy 1.26.0, OpenCV 4.11.0 and Pillow 11.2.1.

## Sources and license

The inference code adapts the authors’ [CVPR/model.py](https://github.com/vis-opt-group/SCI/blob/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/model.py) and uses the [three original checkpoints](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/weights) from the same revision. The [MIT license](LICENSE-SCI.txt) is included. Copyright © 2022 Tengyu Ma.

Wei et al. introduced LOL in [Deep Retinex Decomposition for Low-Light Enhancement, BMVC 2018](https://daooshee.github.io/BMVC2018website/). The evaluator uses a [pinned mirror of the LOL-v1 test split](https://huggingface.co/datasets/okita-souji/LOLv1/tree/443818c380a4159db7f344cd9319b75e85ee5cbf). The archive excludes dataset photos. Their respective owners retain the image rights.

## Additional experiment

See [the brightness test](SWEEP.md) to compare all three models with a fixed gamma curve at six input scales. Run the command below from this folder.

~~~sh
python sweep.py --out rerun
~~~
