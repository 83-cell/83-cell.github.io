let pdfjs;

const $=s=>document.querySelector(s), view=$('#view'), content=$('#content'), reader=$('#reader'), input=$('input');
const params=new URLSearchParams(location.search);
const data=await (await fetch('reader/files/index.json')).json();
const initial=document.body.dataset.key;
const key=initial==='pubg-study' && ['pubg-study','pubg-feel','pubg-ecology'].includes(params.get('doc'))?params.get('doc'):initial;
const meta=data[key], pdf=!!meta.count, total=meta.count||meta.sheets.length;
const file='downloads/'+key+(pdf?'.pdf':'.xlsx');
const mobile=matchMedia('(max-width:800px)');
let pos=1, scale=1, fit=false, base=816, generation=0, doc;
const items=[], pages=[];
const clamp=n=>Math.max(1,Math.min(total,parseInt(n)||1));
const titles={'pubg-study':'PUBG 枪械系统设计研究','pubg-feel':'上篇 · 枪械手感设计专项拆解','pubg-ecology':'下篇 · 武器生态及成长体系拆解','ar762x-workbook':'AR-762X 单枪策划案','anchor-it':'《Anchor it》玩法策划案'};
$('h1').textContent=titles[key];
document.title=titles[key]+' · 于志屹';
$('#type').textContent=pdf?'PDF   /   '+total+' 页   ·   AKM 与 Beryl M762':'XLSX   /   '+total+' 张工作表   ·   只读预览';
$('#download').href=file;
$('#download').download='于志屹 - '+titles[key]+(pdf?'.pdf':'.xlsx');
$('#version').hidden=!pdf;
if(pdf)$('#version').value=key;
$('#version').onchange=e=>location.search='?doc='+e.target.value;
document.querySelectorAll('nav a')[pdf?0:key==='anchor-it'?2:1].classList.add('active');
$('#label').textContent=pdf?'原文目录':'工作表';
$('#count').textContent=' / '+total;
reader.classList.toggle('hidden',mobile.matches);
function entry(level,title,n){
 const el=document.createElement('button');
 el.style.setProperty('--indent',level-1);
 el.dataset.level=level;
 el.textContent=title.replace(/^\d+_/,'');
 const number=document.createElement('b');
 number.textContent=String(n).padStart(2,'0');
 el.append(number);
 el.onclick=()=>{if(mobile.matches)reader.classList.add('hidden');go(n)};
 $('#toc').append(el);items.push({el,n});
}
if(pdf)meta.toc.forEach(v=>entry(...v));
else meta.sheets.forEach((v,i)=>entry(2,v,i+1));
function mark(n){
 pos=n;input.value=n;
 $('#prev').disabled=n<=1;$('#next').disabled=n>=total;
 const selected=items.findLast(v=>v.n<=n)||items[0];
 for(const i of items)i.el.classList.toggle('current',i===selected);
 const a=$('aside'), el=selected.el;
 if(el.offsetTop<a.scrollTop||el.offsetTop+el.offsetHeight>a.scrollTop+a.clientHeight)a.scrollTop=el.offsetTop-a.clientHeight*.35;
 const url=new URL(location);url.searchParams.set(pdf?'p':'s',n);history.replaceState(null,'',url);
}
function resize(keep=true){
 const width=view.clientWidth-(mobile.matches?16:42);
 const prev=pages[0]?.offsetHeight+18;
 const rel=keep&&pdf?view.scrollTop/prev:0;
 if(!pdf && $('table')?.classList.contains('prose') && mobile.matches){
  if(fit)scale=1;
  $('table').style.width=width+'px';
 }else{
  if(!pdf && $('table'))$('table').style.width=base+'px';
  if(fit)scale=width/base;
 }
 scale=Math.min(3,Math.max(.15,scale));
 $('#scale').textContent=Math.round(scale*100)+'%';
 if(pdf){
  content.style.setProperty('--width',base*scale+'px');
  content.style.paddingBottom=Math.max(20,view.clientHeight-pages[0].offsetHeight)+'px';
  view.scrollTop=rel*(pages[0].offsetHeight+18);
  paintVisible();
 }else if($('table'))$('table').style.zoom=scale;
}
// PDF.js paints only the appearance on canvas. Map internal links to the virtual pages.
async function pageLinks(page,viewport){
 const links=document.createDocumentFragment();
 function add(n,x,y,right,bottom){
  const a=document.createElement('a');
  const url=new URL(location);url.searchParams.set('p',n);a.href=url.href;
  const back=y>viewport.height*.9;
  if(back){x=viewport.width*.11;right=viewport.width*.89}
  a.className='pdfJump';
  a.title=back?'返回目录':'跳转至第 '+n+' 页';
  a.setAttribute('aria-label',a.title);
  a.style.cssText=`position:absolute;left:${100*x/viewport.width}%;top:${100*y/viewport.height}%;width:${100*(right-x)/viewport.width}%;height:${100*(bottom-y)/viewport.height}%`;
  a.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();go(n);
  };
  links.append(a);
 }
 for(const link of await page.getAnnotations({intent:'display'})){
  if(link.subtype!=='Link'||!link.dest)continue;
  const dest=typeof link.dest==='string'?await doc.getDestination(link.dest):link.dest;
  if(!dest)continue;
  const index=Number.isInteger(dest[0])?dest[0]:await doc.getPageIndex(dest[0]);
  const [x,y,u,v]=viewport.convertToViewportRectangle(link.rect);
  add(index+1,Math.min(x,u),Math.min(y,v),Math.max(x,u),Math.max(y,v));
 }
 // The combined report's introductory page prints local page numbers without annotations.
 if(key==='pubg-study'&&page.pageNumber===1&&!links.childElementCount){
  for(const [n,x,y,u,v] of [[2,70,375,542,406],[7,70,482,184,509],[15,187,482,323,509],[20,327,482,542,509],
    [24,70,525,542,556],[33,70,632,166,659],[36,169,632,278,659],[39,282,632,542,659]]){
   add(n,x*viewport.scale,y*viewport.scale,u*viewport.scale,v*viewport.scale);
  }
 }
 return links;
}
async function render(el){
 const width=el.clientWidth;
 if(el.dataset.rendered===String(width))return;
 el.dataset.rendered=width;
 const ticket=el.ticket=Symbol();
 const page=await doc.getPage(+el.dataset.page);
 if(ticket!==el.ticket)return;
 const viewport=page.getViewport({scale:width/page.view[2]});
 const canvas=document.createElement('canvas'), layer=document.createElement('div');
 const dpr=Math.min(2.2,Math.max(1.45,devicePixelRatio),3500/width);
 canvas.width=width*dpr;canvas.height=viewport.height*dpr;
 await page.render({canvasContext:canvas.getContext('2d'),viewport,transform:[dpr,0,0,dpr,0,0]}).promise;
 if(ticket!==el.ticket)return;
 layer.className='textLayer';
 layer.style.setProperty('--scale-factor',viewport.scale);
 const links=await pageLinks(page,viewport).catch(err=>console.warn(err));
 if(ticket!==el.ticket)return;
 el.replaceChildren(canvas,layer);
 if(links)el.append(links);
 await new pdfjs.TextLayer({textContentSource:page.streamTextContent(),container:layer,viewport}).render();
}
function paintVisible(){
 if(!pages.length)return;
 const step=pages[0].offsetHeight+18;
 const first=Math.floor(view.scrollTop/step);
 const last=Math.ceil((view.scrollTop+view.clientHeight)/step);
 pages.forEach((el,i)=>{
  if(i>=first-1&&i<=last)render(el);
  else if(el.dataset.rendered){el.ticket=null;el.replaceChildren();el.dataset.rendered=''}
 });
}
async function go(n){
 n=clamp(n);mark(n);
 if(pdf){
  if(!pages.length)return;
  view.scrollTop=pages[n-1].offsetTop-pages[0].offsetTop;
  paintVisible();
 }else{
  const id=++generation;
  const html=await (await fetch('reader/files/'+key+'-'+(n-1)+'.html')).text();
  if(id!==generation)return;
  content.innerHTML=html.replaceAll('src="files/', 'src="reader/files/');
  const prose=key==='ar762x-workbook' && [1,2,3,4,5,7].includes(n);
  $('table').classList.toggle('prose',prose);
  base=parseFloat($('table').style.width);
  scale=mobile.matches?1:Math.max(.76,Math.min(1.12,(view.clientWidth-42)/base));
  $('table').style.setProperty('--min-size',14/scale+'px');
  fit=false;resize(false);view.scrollTo(0,0);
 }
}
$('#prev').onclick=()=>go(pos-1);$('#next').onclick=()=>go(pos+1);
input.onfocus=()=>input.select();input.onchange=()=>go(input.value);
input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
$('#toggle').onclick=()=>reader.classList.toggle('hidden');
view.onclick=()=>{if(mobile.matches)reader.classList.add('hidden')};
$('#fit').onclick=()=>{fit=true;resize()};
function zoom(value){fit=false;scale=value;resize()}
$('#scale').onclick=()=>zoom(1);$('#plus').onclick=()=>zoom(scale+.15);$('#minus').onclick=()=>zoom(scale-.15);
$('#full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 if(document.fullscreenEnabled)try{await reader.requestFullscreen();return}catch{}
 reader.classList.toggle('expanded');
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')reader.classList.remove('expanded');
 if(e.target!==input&&pdf&&e.target.tagName!=='SELECT'){
 if(e.key==='ArrowRight')go(pos+1);
 if(e.key==='ArrowLeft')go(pos-1);
 }
});
try{
 if(pdf){
  pdfjs=await import('./vendor/build/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/build/pdf.worker.min.mjs',import.meta.url).href;
  doc=await pdfjs.getDocument({url:file,cMapUrl:'./reader/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'./reader/vendor/standard_fonts/'}).promise;
  for(let i=1;i<=total;i++){
   const page=document.createElement('div');page.className='page';page.dataset.page=i;content.append(page);pages.push(page);
  }
  fit=view.clientWidth<860;resize(false);
  view.onscroll=()=>{
   const current=clamp(Math.floor((view.scrollTop+Math.min(view.clientHeight*.26,pages[0].offsetHeight*.45))/(pages[0].offsetHeight+18))+1);
   if(pos!==current && document.activeElement!==input)mark(current);
   paintVisible();
  };
 }
 await go(params.get(pdf?'p':'s') || (key==='ar762x-workbook'?2:1));
 let width=view.clientWidth,height=view.clientHeight;
 new ResizeObserver(()=>{if(width!==view.clientWidth||height!==view.clientHeight){width=view.clientWidth;height=view.clientHeight;resize()}}).observe(view);
}catch(err){content.textContent='预览加载失败，请下载原件查看。';console.error(err)}
