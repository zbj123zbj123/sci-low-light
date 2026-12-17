'use strict';
// Film and result inspection
(() => {
  const reel=$('#reel');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!reduced) {
    const observer=new IntersectionObserver(list=>{
      const visible=list[0].isIntersecting;
      if(!visible)reel.pause();
      else if(!$('#movie').open&&reel.currentTime===0)reel.play().catch(()=>{});
    },{threshold:.35});
    observer.observe(reel);
  }
  const photos=[
    ['shinjuku','Billboards in Shinjuku',72,33,'Compare the orange stripes behind the sign. Medium washes out much of the pattern. Difficult keeps the stripes visible.'],
    ['boat','Boats under the streetlights',30,59,'Easy reveals the moored boats and bicycles. Medium brings up more of the shadows but turns the amber lamps almost white.'],
    ['aurora','Snow in the northern lights',60,62,'The shaded slope brightens under Medium, but the snow on the right loses texture. Easy keeps more of the ridgeline visible.'],
    ['canals','Canal houses after dark',45,38,'With Easy, the pale trim stands out against the brickwork. Medium brightens both surfaces until the edges are hard to distinguish.'],
    ['dusk','Noise in the shadows',42,69,'Brightening the hull also brings out purple and green speckles. Look just below the windows to see the noise amplified by Medium.']
  ];
  const locator=$('#locator'), images=$$('.quad .crop img');
  let active=0, centerX=0,centerY=0;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  function locate(){
    const zoom=Number($('#magnify').value);
    const span=100/zoom;
    const x=clamp(centerX-span/2,0,100-span);
    const y=clamp(centerY-span/2,0,100-span);
    Object.assign($('#frame').style,{left:x+'%',top:y+'%',width:span+'%',height:span+'%'});
    images.forEach(im=>Object.assign(im.style,{
      width:zoom*100+'%',height:zoom*100+'%',
      left:-x*zoom+'%',top:-y*zoom+'%'
    }));
    text('#zoom-value',zoom+'×');
  }
  function resetCrop(){
    [, ,centerX,centerY]=photos[active];
    $('#magnify').value='4';
    locate();
  }
  function pick(i){
    active=i;
    const [file,heading,,,caption]=photos[i];
    $('#inspect-main').src='assets/'+file+'-low.webp';
    $('#inspect-main').alt=heading;
    ['low','sci','medium','difficult'].forEach((tag,j)=>{
      images[j].src='assets/'+file+'-'+tag+'.webp';
    });
    text('#detail-name',heading);text('#detail-caption',caption);
    $$('#photo-picks button').forEach((b,n)=>press(b,n===i));
    resetCrop();
  }
  photos.forEach(([key,heading],i)=>{
    const b=document.createElement('button'),img=new Image();
    b.className='shot';b.setAttribute('aria-label',heading);b.title=heading;
    img.src='assets/'+key+'-sm.webp';img.alt='';
    b.append(img);b.onclick=()=>pick(i);
    $('#photo-picks').append(b);
  });
  function position(e){
    const rect=locator.getBoundingClientRect();
    centerX=clamp((e.clientX-rect.left)/rect.width*100,0,100);
    centerY=clamp((e.clientY-rect.top)/rect.height*100,0,100);
    locate();
  }
  locator.onpointerdown=e=>{locator.setPointerCapture(e.pointerId);position(e)};
  locator.onpointermove=e=>{if(locator.hasPointerCapture(e.pointerId))position(e)};
  locator.onkeydown=e=>{
    const delta={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowDown:[0,2],ArrowUp:[0,-2]}[e.key];
    if(!delta)return;
    e.preventDefault();
    centerX=clamp(centerX+delta[0],0,100);centerY=clamp(centerY+delta[1],0,100);
    locate();
  };
  on('#reset-frame','click',resetCrop);
  on('#magnify','input',locate);
  pick(0);

  // This diagram illustrates the published data flow, not a new training run.
  const flows={
    train:[
      ['Y','Low-light input','Start from the observation','The first stage receives the observed RGB image. At every stage SCI divides this same observation by the current estimate of the illumination.'],
      ['F','Estimate','Stage one','The illumination estimator predicts a residual and adds it to its input. Dividing the original image by this light map gives the first enhanced view.'],
      ['G','Calibrate','Send a correction','A second network reads the enhanced view. It adds a learned correction to the original input before the next stage.'],
      ['F','Estimate','Stage two','The same estimator sees the corrected input. Sharing its parameters across stages lets later estimates guide the first pass.'],
      ['G','Calibrate','Refine the correction','The calibrator sees the second enhanced view. It updates the correction using the same parameters as before.'],
      ['F','Estimate','Stage three','Training encourages the three estimates to converge. At deployment, SCI can drop the calibrator and use a single estimator.']
    ],
    test:[
      ['Y','RGB input','Normalize the image','The browser reads each red, green and blue value and divides it by 255. No bright reference is required.'],
      ['F','One pass','Estimate the illumination','Three 3 × 3 convolutional layers and a residual connection form the estimator. Each public checkpoint uses 258 trainable parameters.'],
      ['I','Light map','Bound the estimate','The network adds its residual to the input. It limits the light estimate to the interval from 0.0001 to 1, keeping the denominator positive.'],
      ['R','Output','Recover the image','Divide the input by its light map, channel by channel. Clip the result to the display range, then convert back to eight bits.']
    ]
  };
  let mode='train',cursor=0,playing=!reduced,inView=false;
  const graph=$('#network');
  const updateStep=()=>{
    const step=flows[mode][cursor];
    [...graph.children].forEach((b,i)=>press(b,cursor===i));
    text('#step-title',step[2]);text('#step-text',step[3]);
    text('#animate',playing?'Pause animation':'Play animation');
    graph.classList.toggle('running',playing);
    $('.step-note').setAttribute('aria-live',playing?'off':'polite');
  };
  function mount(){
    graph.replaceChildren();
    graph.dataset.mode=mode;
    graph.setAttribute('aria-label',mode==='train'?'Training with shared weights':'Single-stage inference');
    flows[mode].forEach(([symbol,name,,],i)=>{
      const b=document.createElement('button');
      b.className='node';b.dataset.symbol=symbol;
      b.innerHTML='<span>'+symbol+'</span><b>'+name+'</b>';
      b.setAttribute('aria-label',name+', step '+(i+1));
      b.onclick=()=>{cursor=i;playing=false;updateStep()};
      graph.append(b);
    });
    $$('#mode button').forEach(b=>press(b,b.dataset.mode===mode));
    updateStep();
  }
  $$('#mode button').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;cursor=0;mount()});
  on('#animate','click',()=>{playing=!playing;updateStep()});
  new IntersectionObserver(events=>{inView=events[0].isIntersecting},{threshold:.6}).observe(graph);
  setInterval(()=>{
    if(!playing||!inView||document.hidden)return;
    cursor=(cursor+1)%flows[mode].length;updateStep();
  },5400);
  mount();
})();

// Lines use the true spacing of the six RGB scale factors.
(() => {
  const data=window.SCI_SWEEP;
  const svg=$('#curves');
  const paint=['#a1b0c2','#6cdfcd','#b899ff','#ffc175','#76abff'];
  const names=['Input','Gamma 0.5','Easy','Medium','Difficult'];
  let metric='psnr_db',positions=[];
  const NS='http://www.w3.org/2000/svg';
  function add(tag,attrs,label){
    const item=document.createElementNS(NS,tag);
    Object.entries(attrs).forEach(([key,value])=>item.setAttribute(key,value));
    if(label!==undefined)item.textContent=label;
    svg.append(item);
  }
  function render(){
    const idx=$('#scale').valueAsNumber;
    const psnr=metric==='psnr_db';
    const w=Math.max(245,svg.clientWidth),h=svg.clientHeight;
    const min=psnr?4:0, max=psnr?20:.7;
    const pad=psnr?30:34;
    const x=f=>pad+(w-pad-25)*(f-.25)/1.75;
    positions=data.factors.map(x);
    const y=v=>14+(max-v)/(max-min)*(h-48);
    const fmt=v=>v.toFixed(psnr?2:4)+(psnr?' dB':'');
    const title=psnr?'Mean PSNR (dB)':'Mean SSIM';
    text('#axis-title',title);text('#factor',data.factors[idx]+'×');
    $('#scale').setAttribute('aria-valuetext',data.factors[idx]+' times the input RGB');
    svg.setAttribute('aria-label',title+' by input brightness, across 15 pairs');
    svg.replaceChildren();
    const label={fill:'#b2bfd2','font-size':w<380?12:14};
    for(const tick of psnr?[4,8,12,16,20]:[0,.1,.2,.3,.4,.5,.6,.7]){
      add('line',{x1:pad,x2:w-25,y1:y(tick),y2:y(tick),stroke:'#ffffff18'});
      add('text',{...label,x:pad-10,y:y(tick)+4,'text-anchor':'end'},tick);
    }
    data.factors.forEach((f,i)=>{
      const selected=idx===i;
      if(w>340||selected||![1,3].includes(i))
        add('text',{...label,x:x(f),y:h-8,'text-anchor':'middle',fill:selected?'white':label.fill},f+'×');
    });
    add('line',{x1:positions[idx],x2:positions[idx],y1:10,y2:h-30,stroke:'#ffffff70','stroke-dasharray':'3 4'});
    const win=data.winners[metric][idx];
    $('#score-list').replaceChildren();
    data.models.forEach((model,i)=>{
      const values=data[metric][model],color=paint[i];
      add('polyline',{points:values.map((v,j)=>positions[j]+','+y(v)).join(' '),stroke:color,'stroke-linejoin':'round','stroke-width':2.4,fill:'none','stroke-dasharray':i===0?'4 4':'none'});
      values.forEach((v,j)=>add('circle',{cx:positions[j],cy:y(v),r:j===idx?5:2.6,fill:color,stroke:'#09111b','stroke-width':j===idx?1.5:.5}));
      const el=document.createElement('div');
      el.innerHTML='<span><i style="background:'+color+'"></i>'+names[i]+'</span><strong>'+fmt(values[idx])+'</strong>';
      if(model===win)el.classList.add('leading');
      $('#score-list').append(el);
    });
    const scores=data.models.map(k=>data[metric][k][idx]).sort((a,b)=>b-a);
    text('#advantage',names[data.models.indexOf(win)]+' leads by '+fmt(scores[0]-scores[1])+' at '+data.factors[idx]+'×.');
  }
  function selectPoint(e){
    const at=e.clientX-svg.getBoundingClientRect().left;
    const nearest=positions.reduce((best,v,i)=>Math.abs(v-at)<Math.abs(positions[best]-at)?i:best,0);
    if(nearest!==$('#scale').valueAsNumber){$('#scale').value=nearest;render()}
  }
  svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);selectPoint(e)};
  svg.onpointermove=e=>{if(e.pointerType==='mouse'||svg.hasPointerCapture(e.pointerId))selectPoint(e)};
  $$('#measure button').forEach(b=>b.onclick=()=>{
    metric=b.dataset.key;
    $$('#measure button').forEach(other=>press(other,b===other));render();
  });
  on('#scale','input',render);
  new ResizeObserver(render).observe(svg);render();
})();
// Near-white pixel counts are computed on raw predictions by check_highlights.py.
(() => {
  const regions=[
    ['canals',45,38,[0,7.36,47.51,5.31]],
    ['shinjuku',72,33,[1.28,9.01,37.80,2.85]],
    ['aurora',60,62,[0,0.01,8.86,0.22]]
  ];
  const buttons=$$('#limit-mode button');
  function select(k){
    buttons.forEach((b,i)=>press(b,i===k));
    $$('.examples figure').forEach((figure,i)=>{
      const [file,x,y,scores]=regions[i],img=figure.querySelector('img');
      img.src='assets/'+file+'-'+['low','sci','medium','difficult'][k]+'.webp';
      img.style.left=(50-4*x)+'%';
      img.style.top=(50-4*y)+'%';
      figure.querySelector('output').textContent=scores[k].toFixed(2)+'%';
    });
  }
  buttons.forEach((b,k)=>b.onclick=()=>select(k));
  select(2);
})();
