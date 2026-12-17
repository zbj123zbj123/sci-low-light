/**
 * SCI wipe-comparison film. Node 18+, FFmpeg with drawtext and libx264.
 * node create-film.mjs --assets ../../dist/assets --out showcase.mp4
 * Optional flags: --ffmpeg <path> --regular <path.ttf> --bold <path.ttf>
 * The sources for these four images are in the site's credits and README.
 */
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const arg = (name, fallback) => {
  const pos = process.argv.indexOf('--' + name);
  return pos === -1 ? fallback : process.argv[pos + 1];
};
const assets = resolve(arg('assets',fileURLToPath(new URL('../../dist/assets/', import.meta.url))));
const ffmpeg = arg('ffmpeg', 'ffmpeg');
const dest = resolve(arg('out','showcase.mp4'));
const findFont = (bold) => {
  const files = bold ?
    ['C:/Windows/Fonts/segoeuib.ttf','/System/Library/Fonts/Supplemental/Arial Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] :
    ['C:/Windows/Fonts/segoeui.ttf','/System/Library/Fonts/Supplemental/Arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'];
  const path = arg(bold?'bold':'regular',files.find(p=>existsSync(p)));
  if (!path) throw new Error('Please provide --bold and --regular font file paths.');
  return resolve(path).replaceAll('\\','/').replace(':','\\:');
};
const regular = findFont(false), bold = findFont(true);
const width = 1600, height = 900, fps = 30, frames = fps * 6.5;
const stride = width * 3, bytes = stride * height;
const scenes = [
  ['fuji','Mount Fuji','AI-generated scene'],
  ['shinjuku','Shinjuku, Tokyo','Photo by Marek Okon'],
  ['aurora','Northern lights, Iceland','Photo by Alexandros Giannakakis'],
  ['canals','Amsterdam, Netherlands','Photo by Ari Dinar']
];
const ff = (args, filter, fmt='rgb24') => {
  const r = spawnSync(ffmpeg, ['-v','error',...args,'-vf',filter,'-frames:v','1','-pix_fmt',fmt,'-f','rawvideo','pipe:1'], {maxBuffer:bytes+10000});
  if (r.status!==0) throw r.error || new Error(r.stderr.toString());
  return r.stdout;
};
// All text masks are rasterized only once, to keep each frame of a wipe registered.
function stencil(text,size,x,y,font=bold) {
  const f = "drawtext=fontfile='"+font+"':text='"+text+"':fontsize="+size+":fontcolor=white:x="+x+":y="+y;
  const mask = ff(['-f','lavfi','-i','color=c=black:s=1600x900:d=1'],f,'gray');
  const pixels=[];
  for (let i=0;i<mask.length;i++) if(mask[i]) pixels.push(i*3,mask[i]/255);
  return (out,alpha=1,color=[255,255,255]) => {
    if(alpha<=0) return;
    for (let i=0;i<pixels.length;i+=2) {
      const a=pixels[i+1]*alpha;
      for (let c=0;c<3;c++) {
        const p=pixels[i]+c;
        out[p] = Math.round((1-a)*out[p]+a*color[c]);
      }
    }
  };
}
const inputText = stencil('I N P U T',20,64,48);
const outputText = stencil('E N H A N C E D',20,'w-tw-64',48);
const modelText = stencil('S C I    /    E A S Y',19,64,754);
const clamp = t=>Math.min(1,Math.max(0,t));
const ease = t=>0.5-0.5*Math.cos(Math.PI*clamp(t));
function sceneImages([key, title, author]) {
  const display = stencil(title,49,62,796);
  const byline = stencil(author,22,'w-tw-64',816,regular);
  const source = (suffix)=>{
    const pixels = ff(['-i',join(assets,key+'-'+suffix+'.webp')],
      'scale=1600:900:force_original_aspect_ratio=increase:flags=lanczos,crop=1600:900,setsar=1');
    for (let y=0;y<height;y++) {
      const darkness=0.7*clamp(1-y/194)**2+0.91*clamp((y-600)/300)**1.55;
      if (!darkness) continue;
      for(let i=y*stride;i<(y+1)*stride;i++) pixels[i]=Math.round(pixels[i]*(1-darkness)+darkness*[6,10,20][i%3]);
    }
    modelText(pixels,1,[255,201,119]); display(pixels); byline(pixels,0.93);
    return pixels;
  };
  return [source('low'), source('sci')];
}
const encoder = spawn(ffmpeg,['-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size','1600x900','-framerate',String(fps),'-i','pipe:0',
  '-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
  '-c:v','libx264','-threads','5','-preset','veryfast','-crf','17','-maxrate','3000k','-bufsize','5000k','-movflags','+faststart',dest], {stdio:['pipe','ignore','inherit']});
const finished = once(encoder,'close');
let previous;
const dissolve=18;
for (const scene of scenes) {
  console.log('Encoding',scene[1]);
  const [low, high] = sceneImages(scene);
  for(let frame=0;frame<frames;frame++) {
    const t=frame/fps;
    // Hold the input, move to a centered split, then reveal the whole prediction.
    const x = Math.round(width * (1 - 0.5*ease((t-1.15)/1.6) - 0.5*ease((t-3.65)/1.60)));
    const out = Buffer.from(low);
    if(x<width) {
      for(let y=0;y<height;y++){
        const index=y*stride+x*3;
        high.copy(out,index,index,(y+1)*stride);
        // A fine divider with soft contrast on both bright skies and night scenes.
        if (x>1 && x<width-1) {
          const opacity=0.95*clamp(Math.min(x,width-x)/40);
          for(let c=-3;c<3;c++) out[index+c] = Math.round(255*opacity+out[index+c]*(1-opacity));
        }
      }
    }
    inputText(out,ease((x-165)/130));
    outputText(out,ease((width-x-240)/130));
    if (previous && frame<dissolve) {
      const f=ease(frame/dissolve);
      for(let n=0;n<bytes;n++) out[n]=Math.round(previous[n]*(1-f)+out[n]*f);
    }
    if(frame===frames-1) previous=out;
    if (!encoder.stdin.write(out)) await once(encoder.stdin,'drain');
  }
}
encoder.stdin.end();
if ((await finished)[0]!==0) throw new Error('Encoding failed');
console.log(dest);

