# SCI · Self-Calibrated Illumination

[打开交互网页](https://zbj123zbj123.github.io/sci-low-light/)　[原论文](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html)　[作者实现](https://github.com/vis-opt-group/SCI/tree/main/CVPR)

本项目独立复现 Long Ma 等人在 CVPR 2022 发表的 *Toward Fast, Flexible, and Robust Low-Light Image Enhancement* 的推理过程。六个场景用于交互演示，另用 LOL-v1 的 15 对实拍照片评测三个公开模型。作者说明论文表格使用了不同的权重。这里没有重新训练模型。

![SCI 页面预览](preview.jpg)

## 打开网页

解压后双击 `dist/index.html`。网页、字体、演示视频和推理权重已保存在本地。也可用 Python 启动本地服务器。

```shell
python -m http.server 8000 --directory dist
```

浏览器打开 [本地网页](http://localhost:8000/)。拖动首屏分界线比较输入与 SCI Easy 的输出，右下角可隐藏标题。点击“在线体验”切换模型、打开自己的照片、查看估计光照或保存 PNG。所有照片均在浏览器的 Web Worker 中处理，不上传服务器。最长边超过 1600 像素的上传图会等比例缩小。

首页对比来自用 PyTorch 对原始文件做的推理，以 WebP 提供。在线体验使用较小的演示图重新推理，可能因缩放和编码而与首页有少量差异。展示照片与评测数据完全分开。

## 复现结果

| 方法 | 平均 PSNR（dB） | 平均 SSIM |
| --- | ---: | ---: |
| 低光原图 | 7.7733 | 0.195212 |
| Easy | 9.5802 | 0.369170 |
| Medium | 14.7840 | 0.521964 |
| Difficult | 13.8063 | 0.526078 |

Medium 在 14 张照片上取得最高 PSNR。Difficult 在 9 张上取得最高 SSIM。三组权重来自不同的训练数据，Medium 的训练集包含 LOL。结论只适用于此次测试。

- [完整实验说明](reproduction/benchmark/SCI-eval15/README.md) 记录 600 × 400 RGB 测试协议、依赖、权重与数据的校验方式。
- [逐图数据](dist/assets/metrics.csv) 包含 60 组测量值。[浏览器端推理说明](reproduction/worker/README.md) 介绍权重导出和数值验证。
- [复现实验压缩包](dist/assets/SCI-eval15.zip) 可单独运行。评测脚本自动下载并校验公开测试集，也允许使用已有的 eval15 目录。仓库未分发该数据集。
- 安装评测依赖后，从仓库根目录运行 `python reproduction/showcase.py` 生成网页演示图。制作视频需 Node.js 18 以上版本及支持 drawtext 和 libx264 的 FFmpeg，运行 `node reproduction/film/create-film.mjs --assets dist/assets --out dist/assets/showcase.mp4` 即可。

## 网页文件

`dist/` 是可直接托管的静态网站。主分支包含网站与复现资料，GitHub Pages 使用 `gh-pages` 分支的根目录。更新时将 `dist/` 的内容同步到该分支。

## 素材与署名

- [作者 SCI 代码与权重许可](dist/assets/SCI-LICENSE.txt) © 2022 Tengyu Ma。
- [五张 Unsplash 摄影作品与原始链接](reproduction/originals/sources.txt) 分别来自 Marek Okon、Alexandros Giannakakis、Ari Dinar、mana5280 和 Fabio Sasso，按 [Unsplash License](https://unsplash.com/license) 使用。
- [富士山场景](reproduction/originals/fuji.png) 使用 OpenAI 内置图像生成工具创作。[完整生成提示词](reproduction/originals/fuji-prompt.txt)。增强结果由 SCI 模型生成。
- [Manrope 字体许可](dist/assets/OFL.txt)。页面代码和交互图示为本次复现项目制作。
- 网页结构参考 [LoopViM](https://rover-xingyu.github.io/LoopViM/) 的交互展示方式。论文的作者、出处及 BibTeX 可在页面底部查看。
