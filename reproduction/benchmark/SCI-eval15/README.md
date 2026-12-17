# SCI 低光图像增强推理复现与补充实验

这里复现了 [Ma 等，CVPR 2022](https://openaccess.thecvf.com/content/CVPR2022/html/Ma_Toward_Fast_Flexible_and_Robust_Low-Light_Image_Enhancement_CVPR_2022_paper.html) 的单阶段推理，在 LOL-v1 测试集的 15 对真实照片上比较了三份公开权重。每张图都与对应的正常曝光参考图比较。

[作者说明](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR#introduce-the-trained-model)中描述了公开权重和论文实验权重的区别。本实验没有重新训练模型，以下均为本次补充测试的实测值。三种模型使用了不同的训练数据，不代表同一模型的亮度档位。Medium 的训练来源包含 LOL，因此这里的结论仅限这 15 对图像。

## 复现实验

在本目录下用 Python 3.11 运行以下命令，建议使用独立虚拟环境。

~~~shell
python -m pip install -r requirements.txt
python evaluate.py --out rerun --save-images
~~~

默认在 CPU 上推理，自动读取压缩包中的三份权重并下载 LOL-v1 测试集。权重及下载的压缩包均进行 SHA-256 校验。根据需要可用以下命令直接读取已有的 eval15 文件夹，里面应有 low 和 high 两个子文件夹。

~~~shell
python evaluate.py --data /path/to/eval15 --out rerun --save-images
~~~

省略 --save-images 即可只生成指标文件。如需在自己的照片上运行推理，可以使用以下命令，权重可选 easy、medium、difficult。

~~~shell
python sci.py input.png output.png --level medium
~~~

## 如何阅读结果

results/metrics.csv 包含 60 行逐图记录。results/metrics.json 另含环境、来源、指标均值及计算口径。重新运行后可将 rerun 下的结果与它们比对。

| 输入或权重 | 主要训练数据 | PSNR (dB) | SSIM | PSNR 最高的照片数 | SSIM 最高的照片数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 原始低光图 | — | 7.7733 | 0.195212 | 0 | 0 |
| Easy | MIT | 9.5802 | 0.369170 | 0 | 1 |
| Medium | LOL、LSRW | 14.7840 | 0.521964 | 14 | 5 |
| Difficult | DARKFACE | 13.8063 | 0.526078 | 1 | 9 |

Medium 在 14 张照片上取得最高 PSNR。对于 179.png，Difficult 的 PSNR 最高，Easy 的 SSIM 最高。55.png 在三种模型下的 PSNR 都低于 8 dB，说明增强后仍会与参考图存在明显差异。

## 推理与指标

- 所有图片均为 600 × 400 的 RGB PNG，保持原尺寸，不裁剪、不对齐曝光，不使用测试时增强。参考图仅参与评分。
- 单次推理只使用光照估计模块。网络有三层 3 × 3 卷积和一个带批归一化的残差块，共有 258 个可训练参数。图像归一化至 [0,1] 后，先将网络残差加回输入，把光照图限制在 [0.0001,1]。输入逐通道逐像素除以光照图，裁剪至 [0,1]。参照官方 test.py，将输出乘以 255 后截断为 8 位整数。
- PSNR 使用整幅图的 RGB 均方误差，峰值取 255。SSIM 逐通道计算后平均，使用 11 × 11 高斯核，标准差 1.5，按总体计算方差和协方差，K1 = 0.01，K2 = 0.03。仅在窗口完全落在图像内的位置取均值。
- 先对每张图单独评分，再对 15 张图等权平均。浮点运算库及硬件的差异可能使少数像素在截断时相差一个灰度级。
- 实测环境为 Python 3.11.13、PyTorch 2.7.0+cu128、NumPy 1.26.0、OpenCV 4.11.0、Pillow 11.2.1，使用两线程 CPU 推理。另用 scikit-image 0.16.2 对全部 60 组 PSNR 与 SSIM 独立校验，绝对差均小于 1e-8。

## 来源与许可

- SCI 推理代码改写自 [官方 CVPR/model.py](https://github.com/vis-opt-group/SCI/blob/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/model.py)，使用同一提交下的 [三份原始权重](https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/weights)。随附原仓库 MIT 许可 LICENSE-SCI.txt，版权所有 © 2022 Tengyu Ma。
- 数据来自 Wei 等人的 [Deep Retinex Decomposition for Low-Light Enhancement，BMVC 2018](https://daooshee.github.io/BMVC2018website/)。默认使用 [LOL-v1 测试集镜像](https://huggingface.co/datasets/okita-souji/LOLv1/tree/443818c380a4159db7f344cd9319b75e85ee5cbf)。本压缩包不含数据集照片，图片的相关权利归原权利人所有。
