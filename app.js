'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const on = (s, event, fn) => $(s).addEventListener(event, fn);
const text = (s, value) => $(s).textContent = value;
const press = (el, yes) => el.setAttribute('aria-pressed', String(yes));
let en = false;
const tr=(zh, english) => en ? english : zh;
const scenes=[
  ['fuji','富士山暮色','Mount Fuji',null,null,'69%'],
  ['shinjuku','新宿雨夜','Shinjuku','Marek Okon','2m6wr8qMiio','59%'],
  ['aurora','冰岛极光','Iceland','Alexandros Giannakakis','2NAlnB5B6_M','56%'],
  ['canals','运河光轨','Amsterdam','Ari Dinar','xMUevhbO8pk','42%'],
  ['boat','月下河湾','Moonlit canal','Fabio Sasso','Cly3Sge5SFM','58%'],
  ['dusk','暮色窗灯','Canal houses','mana5280','UFiOlbnsRt0','51%']
];
let heroIndex=0, labIndex=4, model='easy', showLight=false, metric='psnr_db';
const hero=$('#home'), bar=$('#bar'), mobile=matchMedia('(max-width:650px)');
const nameAt=i=>scenes[i][en?2:1];
const icon=(s,id)=>$(s+' use').setAttribute('href','#i-'+id);
const sections=$$('nav a').map(a=>$(a.hash));
function menu(open) {
  bar.classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
  icon('#menu',open?'close':'menu');
}
on('#menu','click',()=>menu(!bar.classList.contains('open')));
$$('nav a,.logo').forEach(a=>a.onclick=()=>menu(false));
function trackScroll(){
  bar.classList.toggle('solid',scrollY>24);
  const index=scrollY+innerHeight>=document.documentElement.scrollHeight-4 ? 4 :
    Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<=innerHeight*.37));
  $$('nav a').forEach((a,i)=>a.classList.toggle('active',index===i));
}
window.addEventListener('scroll',trackScroll,{passive:true});
window.addEventListener('resize',trackScroll);
trackScroll();
document.addEventListener('click',e=>{if(!bar.contains(e.target))menu(false)});
function focusView(on){
  document.body.classList.toggle('pure',on);
  icon('#focus',on?'close':'full');
  press($('#focus'),on);
  $('#focus').title=on?tr('退出纯净对比','Exit comparison'):tr('纯净对比','View comparison only');
  $('#focus').setAttribute('aria-label',$('#focus').title);
  $('.intro').inert=bar.inert=$('#hero-list').inert=on;
  $$('main>section:not(#home),footer').forEach(el=>el.inert=on);
  if(on)window.scrollTo({top:0,behavior:'instant'});
}
on('#focus','click',()=>focusView(!document.body.classList.contains('pure')));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){menu(false);if(document.body.classList.contains('pure'))focusView(false)}
});
function split(el,value){
  const r=el.querySelector('.slider');
  r.value=value;
  el.style.setProperty('--cut',r.value+'%');
  const legend=el.querySelector('.hero-legend');
  if(legend){
    el.classList.toggle('over-title',value<54);
    const pad=mobile.matches?123:162;
    legend.hidden=Math.min(value,100-value)*el.clientWidth/100<pad;
  }
  r.setAttribute('aria-valuetext',tr('原图占比 ','Input ')+r.value+'%');
}
$$('.slider').forEach(input=>{
  const el=input.parentNode;
  const update=()=>split(el,input.valueAsNumber);
  input.oninput=update;
  if(el===hero){
    input.addEventListener('pointerdown',()=>document.body.classList.add('dragging'));
    const release=()=>document.body.classList.remove('dragging');
    for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,release);
    input.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))document.body.classList.add('dragging')});
    input.addEventListener('keyup',release);
  }
  update();
});
const resetSplit=()=>split(hero,mobile.matches?50:57);
window.addEventListener('resize',()=>split(hero,$('#home .slider').valueAsNumber));
mobile.addEventListener('change',resetSplit);
resetSplit();
function addChoices(id,count,choose) {
  scenes.slice(0,count).forEach((entry,i)=>{
    const button=document.createElement('button');
    button.className='shot';
    const image=new Image();
    image.src='assets/'+entry[0]+'-sm.webp';image.alt='';
    button.append(image);
    button.onclick=()=>choose(i);
    $(id).append(button);
  });
}
function markChoices(){
  for(const [list,active] of [['#hero-list',heroIndex],['#lab-list',labIndex]]){
    $$(list+' button').forEach((button,i)=>{
      button.setAttribute('aria-label',nameAt(i)); button.title=nameAt(i);
      press(button,i===active);
    });
  }
  text('#scene-title',nameAt(heroIndex)+(heroIndex===0?tr(' · AI 生成',' · AI-generated'):''));
  $('#panorama .low').alt=nameAt(heroIndex);
  $('#panorama .enhanced').alt=nameAt(heroIndex)+tr('，SCI 增强',' · SCI enhanced');
}
let heroToken=0;
async function chooseHero(i){
  const token=++heroToken;
  const scene=scenes[i];
  const imgs=['low','sci'].map((part,j)=>{
    const im=new Image();
    im.src='assets/'+scene[0]+'-'+part+'.webp';
    im.className='scene '+(j?'enhanced':'low');
    return im;
  });
  try {
    await Promise.all(imgs.map(im=>im.decode()));
    if(token!==heroToken)return;
    heroIndex=i;
    hero.classList.toggle('lit-scene',i===1||i===3);
    $('#panorama').replaceChildren(...imgs);
    hero.style.setProperty('--mobile',scene[5]+' center');
    hero.style.setProperty('--focal',i===0?'center 33%':'center');
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('#panorama').animate([{opacity:.48},{opacity:1}],{duration:370});
    resetSplit();markChoices();
  } catch {text('#scene-title',tr('场景读取失败，请重试','Scene could not load. Try again.'))}
}
addChoices('#hero-list',4,chooseHero);
addChoices('#lab-list',6,i=>readInput(i));
markChoices();
on('#watch','click',()=>{$('#movie').showModal();$('video').play().catch(()=>{})});
on('#movie','close',()=>{$('video').pause();$('video').currentTime=0});
on('#credits','click',()=>$('#sources').showModal());
$$('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}};
});

// An isolated worker keeps inference off the main thread. No image is sent to a server.
let worker,workerURL,original,prediction,loadId=0;
const inputCanvas=$('#raw'), outputCanvas=$('#out');
function setBusy(wait){
  $('#busy').hidden=!wait;
  $('#save').disabled=wait||!prediction;
  $('#illum').disabled=wait||!prediction;
}
function describe(){
  const desc={
    easy:tr('主要使用 MIT 数据集训练。','Trained primarily on MIT.'),
    medium:tr('主要使用 LOL 和 LSRW 数据集训练。','Trained primarily on LOL and LSRW.'),
    difficult:tr('主要使用 DARKFACE 数据集训练。','Trained primarily on DARKFACE.')
  };
  text('#training',desc[model]);
  text('#out-tag',showLight?tr('估计光照','Illumination'):'SCI · '+model[0].toUpperCase()+model.slice(1));
  text('#illum',showLight?tr('查看增强图','Show result'):tr('查看光照图','Show illumination'));
  text('#save span',showLight?tr('保存光照图','Save illumination'):tr('保存增强图','Save enhanced image'));
  press($('#illum'),showLight);
}
function draw(){
  if(!prediction)return;
  const {width,height,rgba,light}=prediction;
  outputCanvas.width=width;outputCanvas.height=height;
  outputCanvas.getContext('2d').putImageData(new ImageData(showLight?light:rgba,width,height),0,0);
  describe();
}
function fail(){
  setBusy(false);
  text('#feedback',tr('推理失败，请尝试较小的照片或重新加载网页。','Inference failed. Try a smaller photo or reload the page.'));
}
function runModel(){
  if(!original)return;
  if(worker)worker.terminate();
  prediction=null;
  setBusy(true);describe();
  text('#feedback','');
  try{
    if(!workerURL)workerURL=URL.createObjectURL(new Blob([globalThis.SCI_WORKER_SOURCE],{type:'text/javascript'}));
    const job=worker=new Worker(workerURL);
    job.onmessage=e=>{
      if(job!==worker)return;
      if(e.data.error){fail();return}
      prediction=e.data;draw();setBusy(false);
      job.terminate();
    };
    job.onerror=fail;
    const rgba=original.data.slice();
    job.postMessage({width:original.width,height:original.height,rgba,model},[rgba.buffer]);
  }catch{fail()}
}
async function readInput(index,file){
  const current=++loadId;
  let objectURL;
  try{
    if(file&&(!/^image\/(jpeg|png|webp|avif)$/.test(file.type)||file.size>35*1024*1024))throw Error('format');
    const photo=new Image();
    photo.src=file?(objectURL=URL.createObjectURL(file)):window.SCENES[scenes[index][0]];
    await photo.decode();
    if(current!==loadId)return;
    const ratio=Math.min(1,1600/Math.max(photo.width,photo.height));
    const w=Math.max(1,Math.round(photo.width*ratio)),h=Math.max(1,Math.round(photo.height*ratio));
    inputCanvas.width=w;inputCanvas.height=h;
    const ctx=inputCanvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(photo,0,0,w,h);
    original=ctx.getImageData(0,0,w,h);
    labIndex=index;showLight=false;
    markChoices();
    text('#dimensions',w+' × '+h);
    split($('#lab'),45);runModel();
  }catch{
    setBusy(false);
    text('#feedback',tr('无法读取图片，请选择 35 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。','Choose a valid JPG, PNG, WebP or AVIF up to 35 MB.'));
  }finally{if(objectURL)URL.revokeObjectURL(objectURL)}
}
window.addEventListener('DOMContentLoaded',()=>readInput(labIndex),{once:true});
on('#file','change',e=>{const file=e.target.files[0];if(file)readInput(-1,file);e.target.value=''});
$$('#model button').forEach(b=>b.onclick=()=>{
  model=b.dataset.model;
  $$('#model button').forEach(other=>press(other,b===other));
  runModel();
});
on('#illum','click',()=>{showLight=!showLight;draw()});
on('#save','click',()=>{
  if(!prediction)return;
  const file='SCI-'+model+(showLight?'-light':'')+'.png';
  outputCanvas.toBlob(blob=>{
    if(!blob)return;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=file;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),15000);
  },'image/png');
});
function pixel(){
  const illum=$('#amount').valueAsNumber/100;
  const val=Math.floor(40/illum+1e-8);
  text('#equal',val>255?tr('限幅','clip'):Number.isInteger(4000/$('#amount').valueAsNumber)?'=':'≈');
  text('#light-val',illum.toFixed(2));text('#light-number',illum.toFixed(2));
  text('#result-val',Math.min(val,255));
  $('#result-swatch').style.background='rgb('+[val,val,val].join(',')+')';
}
on('#amount','input',pixel);pixel();

const report=window.SCI_REPORT;
const ids=[...new Set(report.samples.map(v=>v.image_id))];
const keys=['input','easy','medium','difficult'];
const samples=$('#sample');
for(const id of ['mean',...ids])samples.add(new Option(id==='mean'?'':('ID '+String(id).padStart(3,'0')),id));
for(const key of keys){
  const row=document.createElement('div');
  row.className='row';
  row.innerHTML='<span></span><div class="track"><div></div></div><strong></strong>';
  $('#bars').append(row);
}
function chart(){
  const average=samples.value==='mean', psnr=metric==='psnr_db';
  samples.options[0].textContent=tr('全部均值','All images');
  const values=keys.map(name=>(average?report.mean[name]:report.samples.find(v=>v.model===name&&v.image_id===Number(samples.value)))[metric]);
  const max=Math.max(...values),labels=[tr('低光原图','Input'),'Easy','Medium','Difficult'];
  const valueText=v=>v.toFixed(psnr?2:4)+(psnr?' dB':'');
  const scale=psnr?25:1;
  $$('#bars .row').forEach((row,i)=>{
    row.classList.toggle('winner',values[i]===max);
    row.querySelector('span').textContent=labels[i];
    row.querySelector('strong').textContent=valueText(values[i]);
    row.querySelector('.track div').style.width=(values[i]/scale*100)+'%';
  });
  text('#metric-name',psnr?tr('峰值信噪比','Peak signal-to-noise ratio'):tr('结构相似性','Structural similarity'));
  text('#metric-description',psnr?tr('PSNR 越高，输出与参考图之间的平均像素误差越小。','Higher PSNR means a lower mean squared pixel error against the reference.'):tr('SSIM 从亮度、对比度和结构三个方面衡量相似程度，越接近 1 越好。','SSIM compares luminance, contrast and structure. A value closer to 1 is better.'));
  const winner=labels[values.indexOf(max)];
  const diff=valueText(max-values[0]);
  text('#finding',average?(psnr?tr('Medium 在 15 张中有 14 张得分最高，平均比原图高 7.01 dB。','Medium leads on 14 of 15 images, gaining 7.01 dB on average over the input.'):tr('Difficult 在 9 张照片上得分最高，平均 SSIM 比 Medium 高 0.0041。','Difficult leads on 9 images. Its mean SSIM exceeds Medium by 0.0041.')):
    tr('第 '+samples.value+' 号样本中，'+winner+' 得分最高，比原图提高 '+diff+'。','For sample '+samples.value+', '+winner+' leads with a gain of '+diff+' over the input.'));
}
$$('#metric button').forEach(b=>b.onclick=()=>{
  metric=b.dataset.key;
  $$('#metric button').forEach(other=>press(other,b===other));chart();
});
samples.onchange=chart;
let timer;
on('#copy','click',async()=>{
  let ok=false;
  try{await navigator.clipboard.writeText($('#citation-text').textContent);ok=true}
  catch{
    const selection=window.getSelection(),r=document.createRange();
    r.selectNodeContents($('#citation-text'));selection.removeAllRanges();selection.addRange(r);
    try{ok=document.execCommand('copy')}catch{}
    if(ok)selection.removeAllRanges();
  }
  icon('#copy',ok?'check':'copy');text('#copy span',ok?tr('已复制','Copied'):tr('请手动复制','Copy selected text'));
  clearTimeout(timer);timer=setTimeout(()=>{icon('#copy','copy');text('#copy span',tr('复制引用','Copy'))},2200);
});
const bilingual=$$('[data-en]').map(el=>[el,el.textContent]);
const labels=$$('[data-label]').map(el=>[el,el.getAttribute('aria-label')]);
function language(){
  document.documentElement.lang=en?'en':'zh-CN';
  bilingual.forEach(([el,zh])=>el.textContent=en?el.dataset.en:zh);
  labels.forEach(([el,zh])=>el.setAttribute('aria-label',en?el.dataset.label:zh));
  text('#language span',tr('EN','中文'));
  $('#language').setAttribute('aria-label',tr('Switch to English','切换至中文'));
  $('#menu').setAttribute('aria-label',tr('菜单','Menu'));
  $('#focus').title=$('#focus').getAttribute('aria-label');
  $('#source-links').replaceChildren();
  scenes.slice(1).forEach((entry,index)=>{
    const a=document.createElement('a');a.href='https://unsplash.com/photos/'+entry[4];a.rel='noopener';a.target='_blank';
    const label=document.createElement('span');label.textContent=nameAt(index+1);
    a.append(label,entry[3]);$('#source-links').append(a);
  });
  $$('.compare').forEach(el=>split(el,el.querySelector('input').value));
  markChoices();describe();chart();pixel();
}
on('#language','click',()=>{en=!en;language()});language();
