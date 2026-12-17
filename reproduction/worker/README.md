# SCI 浏览器端推理

`sci-worker.js` 是网页运行时唯一需要的文件，包含三组预训练参数和 MIT 许可声明。导出脚本只保留作者在推理时使用的光照估计网络。全程在设备本地处理图像。

## 使用

在页面加载 `<script src="./sci-worker.js"></script>` 后，以 Canvas 的 ImageData 为输入。将像素缓冲区的副本传给 worker，这样可以保留原图作交互对照。

```js
const url = URL.createObjectURL(new Blob([SCI_WORKER_SOURCE], {type: 'text/javascript'}));
const worker = new Worker(url);
URL.revokeObjectURL(url);
worker.onmessage = ({data}) => {
  if (data.error) throw new Error(data.error);
  const enhanced = new ImageData(data.rgba, data.width, data.height);
  const illumination = new ImageData(data.light, data.width, data.height);
  // 将 enhanced 和 illumination 分别绘制到对应的 Canvas。
};
const rgba = inputImageData.data.slice();
worker.postMessage({width: inputImageData.width, height: inputImageData.height,
                    rgba, model: 'medium'}, [rgba.buffer]);
```

输入支持 `easy`、`medium` 和 `difficult`。为控制内存开销，网页可先按比例缩小大图。保持输入 alpha，计算仅使用 RGB。页面结束或工具销毁时可调用 `worker.terminate()` 释放资源。

## 重新导出与检验

经 Python、PyTorch 2.7.0、NumPy 1.26.0 和 Node.js 24.24.0 验证。下载公开样例的测试另需 Pillow。切换到本目录后运行以下命令。

```sh
python export_worker.py
python validate.py
python validate.py --samples
```

`export_worker.py` 将 `kernel.js` 和 PyTorch 权重写入自包含脚本。若 `weights/` 缺少权重，脚本会从固定的官方版本下载并检查 SHA-256，使用 `weights_only=True` 读取。

`validate.py` 用 PyTorch CPU 独立计算，随后由 `test_worker.mjs` 启动 Node Worker，对照增强图和光照图。默认覆盖极小图、单列图、全范围随机图及暗部随机图。`--samples` 另外加载作者发布的 easy/0016.png、medium/00051.png、difficult/1482.png，合计 15 例。n 表示不相同的通道值数量，max 和 MAE 使用 0 到 255 的 RGB 标度。不同浮点计算顺序会在转为整数时产生少量 1 级差异。

## 方法及来源

RGB 归一化到 [0, 1]。三层 3×3 卷积采用零填充。第一层经过 ReLU 得到特征 f，第二层经过批归一化和 ReLU 后加回 f，最后一层经过 sigmoid 产生光照残差。残差与输入相加后截断到 [0.0001, 1]，得到每个通道的光照 I，增强结果为截断到 [0, 1] 的输入除以 I。按原测试脚本，乘 255 后向下取整。

- [Ma 等，CVPR 2022 原论文](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html)
- [作者代码、权重与示例图，固定版本](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR)
- [MIT 许可](./SCI-LICENSE.txt)

作者说明，三组公开权重按场景难度分别训练，论文基准表使用了另一组模型。上述检验只表明 JS 结果接近相同权重下的 PyTorch 推理结果。
