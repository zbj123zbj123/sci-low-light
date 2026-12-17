# SCI inference in the browser

The browser needs only `sci-worker.js`. It bundles the illumination estimator, all three pretrained models and the [MIT license](./SCI-LICENSE.txt). Images stay on the device.

## Run the worker

Load `<script src="./sci-worker.js"></script>` and get `inputImageData` from a canvas. Transfer a copy of its pixel buffer so the original remains available for comparison.

```js
const url = URL.createObjectURL(new Blob([SCI_WORKER_SOURCE], { type: 'text/javascript' }));
const worker = new Worker(url);
URL.revokeObjectURL(url);

worker.onmessage = ({ data }) => {
  if (data.error) throw new Error(data.error);
  const enhanced = new ImageData(data.rgba, data.width, data.height);
  const illumination = new ImageData(data.light, data.width, data.height);
  // Draw the enhanced image and illumination map on separate canvases.
};

const rgba = inputImageData.data.slice();
worker.postMessage({
  width: inputImageData.width,
  height: inputImageData.height,
  rgba,
  model: 'medium'
}, [rgba.buffer]);
```

Choose `easy`, `medium` or `difficult` for the model. The worker processes RGB channels and preserves transparency. To reduce memory use, scale large images down proportionally before sending them. Call `worker.terminate()` when you finish.

## Rebuild and verify

The export and validation scripts were tested with Python, PyTorch 2.7.0, NumPy 1.26.0 and Node.js 24.24.0. The optional photo tests also require Pillow. Run these commands from this directory.

```sh
python export_worker.py
python validate.py
python validate.py --samples
```

The exporter combines `kernel.js` with the inference weights. It downloads any missing checkpoints from a [pinned revision of the authors’ repository](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR), verifies each SHA-256 checksum and loads the files with `weights_only=True`.

The validator runs PyTorch on the CPU, then launches the worker in Node.js via `test_worker.mjs`. It compares both the enhanced image and the illumination map. Each model processes a single pixel, a single column, a random image spanning the full intensity range and a dark random image. The `--samples` flag adds three photos from the authors’ repository (`easy/0016.png`, `medium/00051.png` and `difficult/1482.png`), bringing the total to 15 cases.

The report counts mismatched channel values (`n`) and gives the maximum absolute error (`max`) and mean absolute error (`MAE`) on a 0–255 scale. Floating-point evaluation order can cause occasional one-level differences when converting to integers.

## How it works

The worker normalizes RGB values to [0, 1] and applies three zero-padded 3 × 3 convolutions. The first convolution and ReLU produce a feature map. The second convolution, batch normalization and ReLU produce a residual that is added to that map. The final convolution and sigmoid estimate an illumination residual.

Adding this residual to the input and clipping to [0.0001, 1] gives the illumination map. The worker divides the input by that map channel by channel, clips the result to [0, 1], then multiplies by 255 and truncates to match the authors’ test script.

The authors trained separate checkpoints for different low-light conditions. Their [CVPR 2022 paper](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html) reports results from other checkpoints. These tests measure agreement between JavaScript and PyTorch with the same public weights.
