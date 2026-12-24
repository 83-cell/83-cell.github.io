(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const home = document.body.classList.contains('home');
  const motion = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fine = matchMedia('(pointer:fine)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));
  const add = (tag, cls, parent = document.body) => {
    const el = document.createElement(tag);
    el.className = cls;
    parent.append(el);
    return el;
  };
  const smooth = motion && window.Lenis ? new Lenis({lerp:.095,autoRaf:true,allowNestedScroll:true}) : null;
  const bar = add('div','progress');
  const progress = () => bar.style.transform = 'scaleX('+clamp(scrollY / Math.max(1,document.documentElement.scrollHeight-innerHeight))+')';
  addEventListener('scroll',progress,{passive:true});
  progress();

  function curtain(out=false){
    const layer = add('div',out?'wipe out':'wipe');
    layer.setAttribute('aria-hidden','true');
    layer.textContent='YZ';
    if (!out) layer.onanimationend=()=>layer.remove();
  }
  if (!home && motion && !location.hash) curtain();
  addEventListener('pageshow',e=>{
    if(e.persisted) all('.wipe').forEach(el=>el.remove());
  });
  function expand(hash){
    const target = document.getElementById(hash.slice(1));
    const group = target?.closest('.dossier');
    if(group) group.open = true;
    return target;
  }
  if(location.hash) expand(location.hash);
  addEventListener('hashchange',()=>expand(location.hash)?.scrollIntoView());
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download'))return;
    const href=a.getAttribute('href');
    a.closest('dialog')?.close();
    if(href.startsWith('#')){
      const el=expand(href);
      if(!el || !smooth)return;
      e.preventDefault();
      smooth.start();
      smooth.resize();
      if(location.hash!==href)history.pushState(null,'',href);
      smooth.scrollTo(el,{offset:home && ['portfolio','profile','top','downloads','contact','about'].includes(el.id)?0:-80,duration:Math.min(.9,.36+Math.abs(el.getBoundingClientRect().top)/12500),easing:t=>1-Math.pow(1-t,4)});
    }else if(motion && /^(index|combat-lab|pubg-study|mobanhao|ar762x-gdd)\.html(\?[^#]*)?(#.*)?$/.test(href)){
      e.preventDefault();
      curtain(true);
      setTimeout(()=>location.assign(a.href),150);
    }
  });
  if(motion){
    const enter=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(isIntersecting){target.classList.add('shown');enter.unobserve(target)}
      }
    },{rootMargin:'0px 0px 5% 0px'});
    all('.sec-head,.step,.file-item,.shot,.work-card,.card,.sub-hero h1,#contact a,.intro').forEach(el=>{
      el.classList.add('reveal');
      enter.observe(el);
    });
  }
  if(!home)return;
  // Keep below-fold assets off the first screen's critical path.
  const near=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      near.unobserve(target);
      if(target.matches('video'))target.poster=target.dataset.poster;
      else if(target.matches('.playfield')){
        for(const src of ['assets/matter/matter.min.js','playground.js']){
          const script=document.createElement('script');
          script.async=false;
          script.src=src;
          document.head.append(script);
        }
      }
    }
  },{rootMargin:'1000px 0px'});
  all('video[data-poster]').forEach(v=>near.observe(v));
  if(motion && $('.playfield'))near.observe($('.playfield'));
  function openPanel(panel){
    smooth?.stop();
    panel.showModal();
    panel.onclose=()=>smooth?.start();
    panel.querySelector('.close').onclick=()=>panel.close();
    panel.onclick=e=>{if(e.target===panel)panel.close()};
  }
  $('#openMenu').onclick=()=>openPanel($('#menu'));
  all('.sections a').forEach((a,i)=>a.style.animationDelay=(.035*i)+'s');
  const pics=[
    ['GunFeelLab.png','UE5 训练场'],
    ['AR762X-Hip-1825.png','腰射测试'],
    ['anchor-it.jpg','《Anchor it》双人实机'],
    ['trio.png','三枪对比'],
    ['AR762X-ADS-Fix.png','开镜测试']
  ];
  const viewer=$('#viewer');
  let current=0, drag=0, held=null;
  function show(i){
    current=(i+pics.length)%pics.length;
    const [src,title]=pics[current];
    viewer.querySelector('img').src='assets/'+src;
    viewer.querySelector('img').alt=title;
    viewer.querySelector('p').textContent=(current+1)+' / '+pics.length+'　'+title;
    if(!viewer.open)openPanel(viewer);
  }
  viewer.querySelector('.prev').onclick=()=>show(current-1);
  viewer.querySelector('.next').onclick=()=>show(current+1);
  viewer.onkeydown=e=>{
    if(e.key==='ArrowRight')show(current+1);
    if(e.key==='ArrowLeft')show(current-1);
  };
  const deck=$('.deck');
  const cards=pics.map(([src,title],i)=>{
    const card=add('button','',deck);
    const img=add('img','',card);
    img.alt=title;img.src='assets/'+src;img.loading='lazy';
    let moved=false;
    card.onpointerdown=e=>{
      if(!motion)return;
      moved=false;
      held={card,x:e.clientX};
      card.setPointerCapture(e.pointerId);
    };
    card.onpointermove=e=>{
      if(held?.card!==card)return;
      drag=e.clientX-held.x;
      if(Math.abs(drag)>5)moved=true;
      update();
    };
    card.onlostpointercapture=()=>{
      if(!held)return;
      if(Math.abs(drag)>50){
        if(drag>0)cards.unshift(cards.pop());
        else cards.push(cards.shift());
      }
      drag=0;held=null;update();
    };
    card.onclick=e=>{if(!moved || !e.detail)show(i)};
    return card;
  });

  const film=$('.film'), frames=$('.frames'), cinema=$('#cinema');
  const player=cinema.querySelector('video');
  const clips=[
    ['UE-Gameplay.mp4','GunFeelLab.png','AR-762X · UE5 实机'],
    ['../lab/hero.mp4','../lab/cover.jpg','万枪模拟 · UE 实机'],
    ['AR-762X-V1.mp4','AR762X-ADS-Fix.png','AR-762X · 分段慢放'],
    ['AR-762X-Compare.mp4','trio.png','三枪同步模拟'],
    ['anchor-it.mp4','anchor-it.jpg','Anchor it · 双人实机']
  ];
  let startX, startLeft, dragged=false, follows=motion;
  const filmObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target;
      if(entry.isIntersecting && motion && !cinema.open)el.play().catch(()=>{});
      else el.pause();
    }
  },{threshold:.25});
  clips.forEach(([src,poster,label],i)=>{
    const btn=add('button','',frames);
    const clip=add('video','',btn);
    clip.loop=true;clip.muted=true;clip.playsInline=true;clip.preload='none';
    clip.dataset.poster='assets/'+poster;near.observe(clip);clip.src='assets/'+src;
    add('span','',btn).textContent='0'+(i+1)+'　'+label+'　▶';
    filmObserver.observe(clip);
    btn.onclick=e=>{
      if(dragged && e.detail)return;
      openPanel(cinema);
      all('.frames video').forEach(v=>v.pause());
      player.src=clip.src;
      player.play().catch(()=>{});
      cinema.querySelector('p').textContent=label;
    };
  });
  cinema.addEventListener('close',()=>{
    player.pause();
    all('.frames video').forEach(v=>{filmObserver.unobserve(v);filmObserver.observe(v)});
  });
  film.onpointerdown=e=>{
    follows=false;
    startX=e.clientX;startLeft=film.scrollLeft;dragged=false;
  };
  film.onpointermove=e=>{
    if(startX===undefined || !e.buttons)return;
    const delta=startX-e.clientX;
    if(Math.abs(delta)>6){
      dragged=true;
      film.setPointerCapture(e.pointerId);
      film.scrollLeft=startLeft+delta;
    }
  };
  film.onpointerup=film.onpointercancel=()=>{startX=undefined};
  film.onkeydown=()=>follows=false;
  film.onwheel=e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))follows=false};
  const rows=all('.work-card');
  const skills=all('.skill');
  rows.forEach((row,i)=>{
    row.dataset.no='0'+(i+1);
    if(!fine || !motion)return;
    const media=skills[i].querySelector('video,img');
    const peek=media.cloneNode(false);
    peek.className='peek';
    peek.setAttribute('aria-hidden','true');
    const isImage=peek instanceof HTMLImageElement;
    if(isImage){
      peek.alt='';
      peek.loading='eager';
    }
    document.body.append(peek);
    row.onpointerenter=e=>{
      if(innerWidth<=760)return;
      row.onpointermove(e);
      if(isImage){
        peek.decode().then(()=>{
          if(peek.naturalWidth && row.matches(':hover'))peek.classList.add('live');
        }).catch(()=>peek.classList.remove('live'));
        return;
      }
      peek.muted=true;
      peek.onplaying=()=>{
        if(row.matches(':hover'))peek.classList.add('live');
      };
      peek.play().catch(()=>{});
    };
    row.onpointermove=e=>{
      const x=Math.max(innerWidth*.55,Math.min(innerWidth*.66,e.clientX+55));
      const y=Math.max(12,Math.min(innerHeight-innerWidth*.18-12,e.clientY-innerWidth*.1));
      peek.style.transform='translate('+x+'px,'+y+'px) rotate(-5deg)';
    };
    row.onpointerleave=()=>{peek.onplaying=null;peek.classList.remove('live');peek.pause?.()};
  });
  const ribbons=Array.from({length:6},(_,i)=>{
    const line=add('div','',$('.ribbons'));
    line.textContent=(i%2?'GAME DESIGN  ✦  ':'COMBAT DESIGN  ✦  ').repeat(8);
    return line;
  });
  const title=$('#portfolio h2 span');
  const word=title.textContent;
  title.textContent='';
  const letters=[...word].map(c=>{const i=add('i','',title);i.textContent=c;return i});
  if(!motion)return;

  const preview=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const clip=entry.target;
      if(entry.isIntersecting)clip.play().catch(()=>{});
      else clip.pause();
    }
  },{threshold:.28});
  all('.skill video').forEach(video=>preview.observe(video));
  const poster=$('.poster'), hero=$('.prologue'), pad=$('.pad'), stamp=$('.stamp');
  const words=all('.composition b'), subtitle=$('.composition p'), jump=$('.jump');
  const reel=$('#reel'), about=$('#profile h2'), stroke=$('#profile path');
  const vision=$('.vision'), billboard=$('.billboard'), cube=$('.cube');
  const contact=$('#contact a'), gallery=$('.gallery');
  const visible=r=>r.bottom>=0 && r.top<=innerHeight;
  let queued=false;
  function update(){
    if(!queued){queued=true;requestAnimationFrame(draw)}
  }
  function draw(){
    queued=false;
    const h=innerHeight;
    const top=hero.getBoundingClientRect(), bio=about.getBoundingClientRect();
    const frame=reel.getBoundingClientRect(), panel=vision.getBoundingClientRect();
    const heading=title.getBoundingClientRect(), photos=gallery.getBoundingClientRect();
    const end=$('#contact').getBoundingClientRect();
    const strip=film.getBoundingClientRect();
    if(follows && visible(strip)){
      film.scrollLeft=clamp((h-strip.top)/(h+strip.height))*(film.scrollWidth-film.clientWidth);
    }
    const t=clamp(-top.top/(h*.73));
    skills.forEach((skill,i)=>{
      const bounds=skill.getBoundingClientRect();
      if(!visible(bounds))return;
      const distance=(bounds.top+bounds.height/2-h/2)/h;
      const side=i%2?1:-1;
      skill.firstElementChild.style.transform='translateX('+side*distance*24+'vw)';
      skill.lastElementChild.style.transform='translateY('+distance*-6+'vh) rotateY('+side*distance*40+'deg) rotate('+side*distance*10+'deg)';
    });
    words.forEach((el,i)=>{
      const d=Math.pow(t,1.35)*(i===1?-1:1);
      el.style.transform='translateX('+d*(75+i*16)+'vw) skewX('+d*15+'deg)';
    });
    pad.style.scale=1+1.15*t;
    pad.style.rotate=t*155+'deg';
    stamp.style.scale=1-t;
    stamp.style.rotate=-t*320+'deg';
    subtitle.style.opacity=jump.style.opacity=1-clamp(t*3);
    jump.style.pointerEvents=t>.3?'none':'auto';
    poster.style.opacity=1-clamp((t-.52)*2.1);
    if(visible(bio)){
      const p=clamp((h-bio.top)/(.6*h));
      about.style.textShadow='0 '+p*.045+'em #198918,0 '+p*.09+'em #114611';
      stroke.style.strokeDashoffset=1-p;
    }
    if(visible(frame)){
      const p=clamp((h-frame.top)/(.68*h));
      reel.style.transform='perspective(1300px) rotateX('+(1-p)*24+'deg) scale('+(.77+.23*p)+')';
    }
    if(visible(panel)){
      const p=clamp(-panel.top/Math.max(1,panel.height-h));
      const inset=clamp(panel.top/h);
      billboard.style.clipPath='inset(0 '+inset*28+'% round '+inset*10+'vw)';
      cube.style.transform='perspective(900px) rotateY('+(-45+90*p)+'deg) rotate('+(-22+44*p)+'deg) scale('+(.74+Math.sin(Math.PI*p)*.35)+')';
      ribbons.forEach((el,i)=>el.style.transform='translateX('+(-10-120*(i%2?p:1-p))+'vw)');
    }
    if(visible(heading))letters.forEach((el,i)=>{
      const p=clamp((h-heading.top)/(.4*h)-i*.07);
      el.style.transform='translateY('+(1-p)*95+'%) rotate('+(1-p)*30+'deg)';
      el.style.opacity=p;
    });
    if(visible(photos)){
      const p=clamp((h-photos.top-photos.height*.2)/(h*.6));
      cards.forEach((card,i)=>{
        const n=i-2;
        const active=card===held?.card;
        card.style.transition=active?'none':'transform .28s ease-out,scale .3s';
        card.style.zIndex=active?10:'';
        card.style.transform='translate(calc('+n*p*15+'vw + '+(active?drag:0)+'px),'+n*n*p*1.7+'vw) rotate('+(n*p*9+(active?drag*.06:0))+'deg)';
      });
    }
    if(visible(end))contact.style.transform='scale('+(.55+.45*clamp((h-end.top)/(.64*h)))+')';
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  document.fonts.ready.then(update);
  $('.dossier').addEventListener('toggle',update);
  update();
  if(fine){
    poster.onpointermove=e=>{
      const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
      for(const [key,v] of Object.entries({mx:60*x,my:50*y,px:36*x,py:26*y}))poster.style.setProperty('--'+key,v+'px');
      stamp.style.translate=x*16+'px '+y*24+'px';
    };
    all('.touch,#openMenu,.wheel,.brand').forEach(el=>{
      el.style.transition='translate .28s ease-out';
      el.onpointermove=e=>{
        const r=el.getBoundingClientRect();
        el.style.translate=(e.clientX-r.left-r.width/2)*.32+'px '+(e.clientY-r.top-r.height/2)*.4+'px';
      };
      el.onpointerleave=()=>el.style.translate='';
    });
  }
})();
