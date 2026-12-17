// Run as a dedicated classic worker. All network weights are supplied at startup.
function sciWorker(networks) {
  'use strict';

  // RGB layout with a zero frame of one pixel. The three rows of a 3x3
  // neighborhood each occupy nine adjacent floats, even at image borders.
  function convolve(src, dest, layer, width, height, stage) {
    const stride = (width + 2) * 3;
    for (let c = 0; c < 3; c++) {
      const w = layer.kernels[c];
      const bias = layer.bias[c];
      // Keep BatchNorm separate to avoid rounding a nearly cancelled bias.
      const scale = stage === 2 ? layer.scale[c] : 1;
      const shift = stage === 2 ? layer.shift[c] : 0;
      for (let y = 0; y < height; y++) {
        const start = stride * y;
        const end = start + 3 * width;
        for (let top = start; top < end; top += 3) {
          const mid = top + stride, low = mid + stride;
          const value =
            src[top]     * w[0]  + src[top + 1] * w[1]  + src[top + 2] * w[2]  +
            src[top + 3] * w[3]  + src[top + 4] * w[4]  + src[top + 5] * w[5]  +
            src[top + 6] * w[6]  + src[top + 7] * w[7]  + src[top + 8] * w[8]  +
            src[mid]     * w[9]  + src[mid + 1] * w[10] + src[mid + 2] * w[11] +
            src[mid + 3] * w[12] + src[mid + 4] * w[13] + src[mid + 5] * w[14] +
            src[mid + 6] * w[15] + src[mid + 7] * w[16] + src[mid + 8] * w[17] +
            src[low]     * w[18] + src[low + 1] * w[19] + src[low + 2] * w[20] +
            src[low + 3] * w[21] + src[low + 4] * w[22] + src[low + 5] * w[23] +
            src[low + 6] * w[24] + src[low + 7] * w[25] + src[low + 8] * w[26] +
            bias;
          const i = mid + 3 + c;
          if (stage === 1) dest[i] = Math.max(value, 0);
          else if (stage === 2) {
            const normalized = Math.fround(value) * scale + shift;
            dest[i] = src[i] + Math.max(normalized, 0);
          } else dest[i] = 1 / (1 + Math.exp(-value));
        }
      }
    }
  }

  function infer({ width, height, rgba, model }) {
    if (model !== 'easy' && model !== 'medium' && model !== 'difficult') {
      throw new Error('Expected SCI model easy, medium or difficult.');
    }
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
        width < 1 || height < 1 || !(rgba instanceof Uint8ClampedArray) ||
        rgba.length !== width * height * 4) {
      throw new Error('Invalid dimensions or RGBA buffer.');
    }
    const stride = (width + 2) * 3;
    const a = new Float32Array(stride * (height + 2));
    const b = new Float32Array(a.length);
    for (let y = 0, p = 0; y < height; y++) {
      let i = (y + 1) * stride + 3;
      for (let x = 0; x < width; x++, p += 4, i += 3) {
        a[i] = rgba[p] / 255;
        a[i + 1] = rgba[p + 1] / 255;
        a[i + 2] = rgba[p + 2] / 255;
      }
    }
    const layers = networks[model];
    convolve(a, b, layers[0], width, height, 1);
    convolve(b, a, layers[1], width, height, 2);
    convolve(a, b, layers[2], width, height, 3);

    const light = new Uint8ClampedArray(rgba.length);
    for (let y = 0, p = 0; y < height; y++) {
      let i = (y + 1) * stride + 3;
      for (let x = 0; x < width; x++, p += 4, i += 3) {
        for (let c = 0; c < 3; c++) {
          const input = Math.fround(rgba[p + c] / 255);
          const illum = Math.max(0.0001, Math.min(1, Math.fround(input + b[i + c])));
          const result = Math.min(1, Math.fround(input / illum));
          // CVPR/test.py truncates instead of rounding when converting to bytes.
          light[p + c] = Math.trunc(Math.fround(255 * illum));
          rgba[p + c] = Math.trunc(Math.fround(255 * result));
        }
        light[p + 3] = rgba[p + 3];
      }
    }
    return { width, height, rgba, light };
  }

  globalThis.onmessage = event => {
    try {
      const result = infer(event.data);
      globalThis.postMessage(result, [result.rgba.buffer, result.light.buffer]);
    } catch (e) {
      globalThis.postMessage({ error: e.message || 'SCI inference failed.' });
    }
  };
}
