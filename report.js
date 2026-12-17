window.SCI_REPORT = {
  "dataset": "LOL-v1 eval15",
  "count": 15,
  "size": [
    600,
    400
  ],
  "source": "https://huggingface.co/datasets/okita-souji/LOLv1/resolve/443818c380a4159db7f344cd9319b75e85ee5cbf/test.zip",
  "checkpoint_source": "https://github.com/vis-opt-group/SCI/tree/f6f88fd73cd614dbeee17d61a0dbde3678b7e183/CVPR/weights",
  "checkpoint_sha256": {
    "easy": "b17326a26a93bf187ecbab217f9d3c57467a8b56020d4d9ff600ba257bbffb36",
    "medium": "4ff1e7e66e8f18114f790e5085ca4c936f0858e329e7ad1cb65b8aa09a9c6916",
    "difficult": "657fa1f280cae1035df0d5cbe628e91f2d0f28660df608a3fa3f7e9a71da5a13"
  },
  "environment": {
    "python": "3.11.13",
    "torch": "2.7.0+cu128",
    "numpy": "1.26.0",
    "opencv": "4.11.0",
    "pillow": "11.2.1",
    "device": "cpu",
    "torch_threads": 2
  },
  "protocol": "Unmodified RGB, 8-bit truncation following CVPR/test.py. PSNR on full RGB. SSIM per channel with 11x11 Gaussian sigma 1.5, population covariance, valid window. Equal-weight mean of 15 image scores. No exposure matching.",
  "mean": {
    "input": {
      "psnr_db": 7.773328136578075,
      "ssim": 0.1952120199591469
    },
    "easy": {
      "psnr_db": 9.580232301853654,
      "ssim": 0.36917031562401464
    },
    "medium": {
      "psnr_db": 14.783981462890138,
      "ssim": 0.5219638371981078
    },
    "difficult": {
      "psnr_db": 13.806346374858103,
      "ssim": 0.5260775461812511
    }
  },
  "samples": [
    {
      "image_id": 1,
      "model": "input",
      "psnr_db": 7.2193280710565455,
      "ssim": 0.23397725493113702
    },
    {
      "image_id": 1,
      "model": "easy",
      "psnr_db": 10.181102202908079,
      "ssim": 0.46072551453476945
    },
    {
      "image_id": 1,
      "model": "medium",
      "psnr_db": 17.544098051176242,
      "ssim": 0.684631899742917
    },
    {
      "image_id": 1,
      "model": "difficult",
      "psnr_db": 14.625168671272649,
      "ssim": 0.6686804715502536
    },
    {
      "image_id": 22,
      "model": "input",
      "psnr_db": 6.107119911956909,
      "ssim": 0.1885850861819736
    },
    {
      "image_id": 22,
      "model": "easy",
      "psnr_db": 8.01733497625399,
      "ssim": 0.3845373958743367
    },
    {
      "image_id": 22,
      "model": "medium",
      "psnr_db": 14.220531851006976,
      "ssim": 0.5914184471617178
    },
    {
      "image_id": 22,
      "model": "difficult",
      "psnr_db": 12.564673327994743,
      "ssim": 0.5869528196544854
    },
    {
      "image_id": 23,
      "model": "input",
      "psnr_db": 4.64645624240439,
      "ssim": 0.07992677957979867
    },
    {
      "image_id": 23,
      "model": "easy",
      "psnr_db": 5.392746607621786,
      "ssim": 0.16099164074108344
    },
    {
      "image_id": 23,
      "model": "medium",
      "psnr_db": 7.558177935299595,
      "ssim": 0.28486396325071206
    },
    {
      "image_id": 23,
      "model": "difficult",
      "psnr_db": 7.360684704105819,
      "ssim": 0.2894595002705731
    },
    {
      "image_id": 55,
      "model": "input",
      "psnr_db": 4.521206275586152,
      "ssim": 0.07842662267053806
    },
    {
      "image_id": 55,
      "model": "easy",
      "psnr_db": 5.2557052960204285,
      "ssim": 0.15826038000355852
    },
    {
      "image_id": 55,
      "model": "medium",
      "psnr_db": 7.336232424456823,
      "ssim": 0.2747786123301375
    },
    {
      "image_id": 55,
      "model": "difficult",
      "psnr_db": 7.115050357465655,
      "ssim": 0.2784316112047819
    },
    {
      "image_id": 79,
      "model": "input",
      "psnr_db": 5.089885359333137,
      "ssim": 0.19970178625546287
    },
    {
      "image_id": 79,
      "model": "easy",
      "psnr_db": 6.86781277451476,
      "ssim": 0.4158923053959498
    },
    {
      "image_id": 79,
      "model": "medium",
      "psnr_db": 12.67738478004561,
      "ssim": 0.6210284985234878
    },
    {
      "image_id": 79,
      "model": "difficult",
      "psnr_db": 11.237447942196543,
      "ssim": 0.6179063400907276
    },
    {
      "image_id": 111,
      "model": "input",
      "psnr_db": 5.612231218325908,
      "ssim": 0.1913990840897229
    },
    {
      "image_id": 111,
      "model": "easy",
      "psnr_db": 7.2840348993003445,
      "ssim": 0.3863635828765216
    },
    {
      "image_id": 111,
      "model": "medium",
      "psnr_db": 12.594712158066352,
      "ssim": 0.5741478021784615
    },
    {
      "image_id": 111,
      "model": "difficult",
      "psnr_db": 11.536934216111202,
      "ssim": 0.5789142006246395
    },
    {
      "image_id": 146,
      "model": "input",
      "psnr_db": 6.629548083602939,
      "ssim": 0.2621307832821831
    },
    {
      "image_id": 146,
      "model": "easy",
      "psnr_db": 9.071660250028206,
      "ssim": 0.5072032386359743
    },
    {
      "image_id": 146,
      "model": "medium",
      "psnr_db": 18.242808566872633,
      "ssim": 0.6845217432541729
    },
    {
      "image_id": 146,
      "model": "difficult",
      "psnr_db": 15.415211846534937,
      "ssim": 0.6870505194271871
    },
    {
      "image_id": 179,
      "model": "input",
      "psnr_db": 12.377198325539148,
      "ssim": 0.4352048074614775
    },
    {
      "image_id": 179,
      "model": "easy",
      "psnr_db": 16.384894510736835,
      "ssim": 0.7201246658661995
    },
    {
      "image_id": 179,
      "model": "medium",
      "psnr_db": 19.832776942966728,
      "ssim": 0.6582951249171194
    },
    {
      "image_id": 179,
      "model": "difficult",
      "psnr_db": 21.137390222408314,
      "ssim": 0.6812947671880094
    },
    {
      "image_id": 493,
      "model": "input",
      "psnr_db": 10.891508216598096,
      "ssim": 0.20363950324671246
    },
    {
      "image_id": 493,
      "model": "easy",
      "psnr_db": 12.145717901676962,
      "ssim": 0.30878482491835535
    },
    {
      "image_id": 493,
      "model": "medium",
      "psnr_db": 15.960220498699144,
      "ssim": 0.49288940835563255
    },
    {
      "image_id": 493,
      "model": "difficult",
      "psnr_db": 15.56405469317371,
      "ssim": 0.4901859010404229
    },
    {
      "image_id": 547,
      "model": "input",
      "psnr_db": 8.977614295529648,
      "ssim": 0.2168032482535498
    },
    {
      "image_id": 547,
      "model": "easy",
      "psnr_db": 11.035459893571742,
      "ssim": 0.4238939440138829
    },
    {
      "image_id": 547,
      "model": "medium",
      "psnr_db": 19.130022593854715,
      "ssim": 0.5624338821200888
    },
    {
      "image_id": 547,
      "model": "difficult",
      "psnr_db": 17.664858007758617,
      "ssim": 0.5857327602573622
    },
    {
      "image_id": 665,
      "model": "input",
      "psnr_db": 6.816831467070439,
      "ssim": 0.08035054319091665
    },
    {
      "image_id": 665,
      "model": "easy",
      "psnr_db": 7.526638114451512,
      "ssim": 0.16683607158077293
    },
    {
      "image_id": 665,
      "model": "medium",
      "psnr_db": 9.704060010337768,
      "ssim": 0.30917169642537884
    },
    {
      "image_id": 665,
      "model": "difficult",
      "psnr_db": 9.532176222644432,
      "ssim": 0.3110826571799176
    },
    {
      "image_id": 669,
      "model": "input",
      "psnr_db": 6.747429650992014,
      "ssim": 0.18884131055882203
    },
    {
      "image_id": 669,
      "model": "easy",
      "psnr_db": 8.441861339145769,
      "ssim": 0.37460044984718727
    },
    {
      "image_id": 669,
      "model": "medium",
      "psnr_db": 13.966698633256073,
      "ssim": 0.5211030713192629
    },
    {
      "image_id": 669,
      "model": "difficult",
      "psnr_db": 12.963040758187276,
      "ssim": 0.5308521737875299
    },
    {
      "image_id": 748,
      "model": "input",
      "psnr_db": 9.961986144136606,
      "ssim": 0.18952613126859622
    },
    {
      "image_id": 748,
      "model": "easy",
      "psnr_db": 11.714859125456563,
      "ssim": 0.40485831225582136
    },
    {
      "image_id": 748,
      "model": "medium",
      "psnr_db": 18.001258362756374,
      "ssim": 0.6010582518320223
    },
    {
      "image_id": 748,
      "model": "difficult",
      "psnr_db": 17.262795265082676,
      "ssim": 0.6161782797832538
    },
    {
      "image_id": 778,
      "model": "input",
      "psnr_db": 8.877230625138132,
      "ssim": 0.08110859222139297
    },
    {
      "image_id": 778,
      "model": "easy",
      "psnr_db": 9.935643053311233,
      "ssim": 0.18749719309923196
    },
    {
      "image_id": 778,
      "model": "medium",
      "psnr_db": 13.112833291379015,
      "ssim": 0.3995993517293762
    },
    {
      "image_id": 778,
      "model": "difficult",
      "psnr_db": 12.715153896297249,
      "ssim": 0.39044001508429493
    },
    {
      "image_id": 780,
      "model": "input",
      "psnr_db": 12.124348161401077,
      "ssim": 0.2985587661949198
    },
    {
      "image_id": 780,
      "model": "easy",
      "psnr_db": 14.448013582806636,
      "ssim": 0.47698521471657507
    },
    {
      "image_id": 780,
      "model": "medium",
      "psnr_db": 21.877905843178024,
      "ssim": 0.56951580483113
    },
    {
      "image_id": 780,
      "model": "difficult",
      "psnr_db": 20.400555491637732,
      "ssim": 0.5780011755753285
    }
  ]
}
;
