// Generate a self-contained vector figure. Run after showcase.py with Node 18+.
// Data flow follows the released CVPR 2022 model.py, not the SCI++ variant.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const assets=fileURLToPath(new URL('../dist/assets/',import.meta.url));
const parts=[];
const add=s=>parts.push(s);
const colors={ink:'#1b293b',blue:'#245587',water:'#e1edfc',pale:'#f5f9ff',teal:'#247965',mint:'#d7f4e9',amber:'#b17a2d',gold:'#fff0cc',violet:'#675999',lilac:'#efe9fb'};
const {ink,blue,water,pale,teal,mint,amber,gold,violet,lilac}=colors;
const frame=(x,y,w,h,fill,stroke,r=6,dash='')=>add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="${dash||'none'}"/>`);
const line=(d,arrow=true,stroke=ink)=>add(`<path d="${d}" stroke="${stroke}" fill="none" stroke-width="2.1" stroke-linejoin="round" ${arrow?'marker-end="url(#arrow)"':''}/>`);
const label=(x,y,s,sz=18,weight=400,c=ink,anchor='middle',font='sans')=>add(`<text class="${font}" text-anchor="${anchor}" x="${x}" y="${y}" font-size="${sz}" font-weight="${weight}" fill="${c}">${s}</text>`);
const dot=(x,y)=>add(`<circle cx="${x}" cy="${y}" r="3.8" fill="${ink}"/>`);
const op=(x,y,divide=false)=>{
  add(`<circle cx="${x}" cy="${y}" r="16" stroke="${ink}" stroke-width="2" fill="white"/>`);
  line(divide?`M${x-11} ${y+11}l22 -22`:`M${x-13} ${y}h26M${x} ${y-13}v26`,false);
};
const block=(x,y,w,t,u,c=blue,bg=water)=>{
  frame(x,y-35,w,70,bg,c);
  label(x+w/2,y-5,t,18,700);
  label(x+w/2,y+20,u,16,400);
};
const photo=(key,x,y,caption)=>{
  add(`<use href="#${key}" x="${x}" y="${y-42}"/>`);
  frame(x,y-42,148,84,'none','#506078',0);
  label(x+74,y+70,caption,18,600);
};
const variable=(x,y,t)=>label(x,y,t,24,400,ink,'middle','math');
add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1480 700" width="1480" height="700" role="img" aria-labelledby="title desc">
<title id="title">SCI network architecture for inference and training</title>
<desc id="desc">At inference a three-layer estimator predicts illumination using two additions. Divide the original low-light image by the illumination estimate. Training adds a recurrent self-calibrator that supplies a correction for the next estimate.</desc>
<defs>
<style>.sans{font-family:Arial,Helvetica,sans-serif}.math{font-family:"Times New Roman",serif;font-style:italic}</style>
<marker id="arrow" viewBox="0 0 9 8" refX="8.3" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path fill="${ink}" d="M0 0 L9 4 L0 8Z"/></marker>`);
for(const tag of ['low','light','sci']){
  const data=readFileSync(join(assets,'fuji-'+tag+'.webp')).toString('base64');
  add(`<image id="${tag}" width="148" height="84" preserveAspectRatio="none" href="data:image/webp;base64,${data}"/>`);
}
add('</defs><rect width="1480" height="700" fill="white"/>');
label(25,34,'(a)   Single-stage inference',25,700,ink,'start');
label(1455,34,'258 trainable parameters',19,500,teal,'end');
frame(207,55,799,199,'#f0fbf7',teal,9);
label(229,82,'Illumination estimator F',20,700,teal,'start');
label(985,82,'Shared across training stages',17,400,teal,'end');
photo('low',22,168,'Low-light input');
variable(96,109,'y');
line('M170 168H249');
line('M189 168V289H1248V185');dot(189,168);
label(710,279,'Original RGB values',16,400);
line('M230 168V106H843V151');dot(230,168);
block(250,168,134,'Conv 3 → 3','ReLU');
line('M384 168H425');
line('M405 168V231H616V185');dot(405,168);
block(426,168,149,'Conv 3 → 3','BN + ReLU');
line('M575 168H599');op(616,168);
line('M632 168H661');
block(662,168,134,'Conv 3 → 3','Sigmoid',violet,lilac);
line('M796 168H826');op(843,168);
line('M859 168H892');frame(893,141,91,54,gold,amber);
label(938.5,175,'Clamp',18,700);
line('M984 168H1044');photo('light',1045,168,'Illumination');
variable(1119,109,'x¹ = F(y)');
line('M1193 168H1231');op(1248,168,true);
line('M1264 168H1308');photo('sci',1309,168,'Enhanced RGB');
variable(1383,109,'z');
line('M24 317H1456',false,'#d1d8e1');
label(25,356,'(b)   Self-calibration during training',25,700,ink,'start');
label(1455,356,'5,619 additional trainable parameters',19,500,violet,'end');
frame(207,377,953,204,'#faf7ff',violet,9);
label(229,405,'Correction network K',20,700,violet,'start');
label(1139,405,'Training only',17,400,violet,'end');
photo('sci',22,482,'Current output');
variable(96,423,'zᵗ');
line('M170 482H242');
line('M189 482V610H1082V518');dot(189,482);
block(243,482,141,'Conv 3 → 16','BN + ReLU');
frame(400,418,428,148,'#fffcf4',amber,7,'6 5');
line('M384 482H432');
label(614,440,'Shared residual block × 3',17,700,'#8b5a1f');
line('M415 482V546H786V499');dot(415,482);
block(433,482,142,'Conv 16 → 16','BN + ReLU',amber,gold);
line('M575 482H598');
block(599,482,142,'Conv 16 → 16','BN + ReLU',amber,gold);
line('M741 482H769');op(786,482);
line('M802 482H854');
block(855,482,140,'Conv 16 → 3','Sigmoid',violet,lilac);
line('M995 482H1021');
frame(1022,447,120,70,'white',violet);
label(1082,478,'zᵗ − g(zᵗ)',21,400,ink,'middle','math');label(1082,502,'Difference',16);
line('M1142 482H1214');op(1231,482);
variable(1185,465,'sᵗ');
line('M1231 411V465');variable(1231,397,'y');
line('M1247 482H1314');variable(1280,465,'vᵗ');
frame(1315,448,71,68,mint,teal);
label(1350,491,'F',27,700,teal,'middle','math');
line('M1386 482H1455');variable(1420,465,'xᵗ⁺¹');
label(1350,546,'Next estimate',17,600);
label(639,600,'Current enhanced RGB values',16);
line('M24 638H1456',false,'#d1d8e1');
label(25,678,'Conv',18,700,blue,'start');
label(84,678,'3 × 3 kernel, stride 1, padding 1',18,400,ink,'start');
label(423,678,'BN',18,700,blue,'start');label(461,678,'Batch normalization',18,400,ink,'start');
op(704,671);label(731,678,'Elementwise addition',18,400,ink,'start');
op(980,671,true);label(1007,678,'Elementwise division',18,400,ink,'start');
label(1240,678,'g',21,700,violet,'start','math');label(1264,678,'Sigmoid output',18,400,ink,'start');
add('</svg>');
writeFileSync(join(assets,'sci-architecture.svg'),parts.join('\n'));
