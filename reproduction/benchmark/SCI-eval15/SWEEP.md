# How input brightness affects SCI

This supplementary experiment compares three public SCI checkpoints with the scaled input and a fixed square-root correction. It uses the same 15 low-light photographs and paired normal-exposure references as the main LOL-v1 evaluation.

## Reproduce the sweep

Keep `sweep.py` beside `sci.py` and `evaluate.py`. Use the same Python 3.11 environment as the main evaluation. Run the following commands from that directory.

```sh
python -m pip install -r requirements.txt
python sweep.py --out rerun
```

The default run uses the CPU and the same verified checkpoints and test archive as `evaluate.py`. To use local data, add either `--data /path/to/eval15` for the original `low/` and `high/` folders or `--images /path/to/results` for the `input/` and `reference/` folders saved by `evaluate.py --save-images`.

## What changes

We multiply each stored RGB value by 0.25, 0.5, 0.75, 1, 1.5 or 2, round halves up and clip to the 8-bit range. The 1× condition preserves every original pixel. This operation changes digital brightness. It cannot reproduce changes in a camera’s exposure time, sensor noise or motion blur. The same scenes appear at every factor, giving 15 paired observations per condition.

All methods receive the same scaled RGB image. The input baseline keeps those pixels unchanged. The gamma baseline applies `255 × sqrt(x / 255)` to each scaled channel value and uses the same round-half-up rule. SCI receives the scaled image directly and retains the authors’ output truncation. We leave the normal-exposure reference unchanged and use it only for scoring.

For every image, `evaluate.metrics` computes PSNR over all RGB values and averages SSIM over channels using complete 11 × 11 Gaussian windows with σ = 1.5. The tables give each image equal weight. Higher scores indicate closer agreement with the reference under that metric.

## Mean PSNR in dB

| RGB scale | Input | Gamma 0.5 | SCI Easy | SCI Medium | SCI Difficult |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0.25× | 6.715 | **8.903** | 7.085 | 8.214 | 8.134 |
| 0.5× | 7.065 | 10.230 | 7.877 | **10.454** | 10.151 |
| 0.75× | 7.412 | 11.319 | 8.694 | **12.856** | 12.169 |
| 1× | 7.773 | 12.329 | 9.580 | **14.784** | 13.806 |
| 1.5× | 8.590 | 14.250 | 11.686 | **17.823** | 16.918 |
| 2× | 9.448 | 15.889 | 13.606 | 16.999 | **18.083** |

## Mean SSIM

| RGB scale | Input | Gamma 0.5 | SCI Easy | SCI Medium | SCI Difficult |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0.25× | 0.06133 | **0.34055** | 0.10877 | 0.24335 | 0.23566 |
| 0.5× | 0.10782 | **0.46147** | 0.20987 | 0.42062 | 0.41165 |
| 0.75× | 0.15166 | **0.52187** | 0.29626 | 0.49515 | 0.49253 |
| 1× | 0.19521 | **0.56260** | 0.36917 | 0.52196 | 0.52608 |
| 1.5× | 0.28407 | **0.60728** | 0.47509 | 0.52078 | 0.53328 |
| 2× | 0.35363 | **0.62252** | 0.51925 | 0.50068 | 0.50928 |

Bold values mark the highest mean at each scale. At the original brightness, SCI Medium led the gamma baseline by 2.46 dB in PSNR. Gamma had the highest mean SSIM at every scale. At 0.25× it also achieved the highest mean PSNR. SCI Medium led on PSNR from 0.5× through 1.5×, and SCI Difficult led at 2×. These comparisons describe the 15 test pairs and the specific checkpoints used here.

## Files and provenance

- `sweep.csv` contains 450 records covering 15 images, six scales and five methods. Each row contains the image ID, scale factor, method, PSNR in dB and SSIM.
- `sweep.js` assigns the summary to `window.SCI_SWEEP`. The mean arrays for each method and the winning method names follow the order of `factors`. Winners are selected before rounding. The summary rounds scores to eight decimal places.
- The 1× input and SCI scores match all 60 corresponding records from the original evaluation. The paired images came from [LOL-v1](https://daooshee.github.io/BMVC2018website/), distributed via the same [test split mirror](https://huggingface.co/datasets/okita-souji/LOLv1/tree/443818c380a4159db7f344cd9319b75e85ee5cbf) used by the main evaluator.
- The [authors’ public SCI checkpoints](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR#introduce-the-trained-model) differ from the checkpoints used in the [CVPR 2022 paper](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html). This sweep is an additional experiment, with no retraining or per-image tuning.
