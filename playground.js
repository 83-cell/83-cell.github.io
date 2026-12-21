(() => {
  if(!window.Matter || matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const {Engine, Bodies, Body, Composite, Query, Sleeping}=Matter;
  const box=document.querySelector('.playfield');
  const canvas=box.appendChild(document.createElement('canvas'));
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  const engine=Engine.create({enableSleeping:true});
  const keys=['A','B','X','Y','↗','✦','YZ','↑','↓','←','→','+'];
  let w,h,r,items=[],active=false,tick,last,dragged,mouse;
  function reset(){
    Composite.clear(engine.world,false);
    Engine.clear(engine);
    dragged=null;
    w=box.clientWidth;h=box.clientHeight;
    const ratio=Math.min(2,devicePixelRatio);
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    r=Math.min(62,Math.max(24,w/23),h*.095);
    const wall={isStatic:true};
    Composite.add(engine.world,[
      Bodies.rectangle(w/2,h+30,w+120,60,wall),
      Bodies.rectangle(-30,0,60,4*h,wall),
      Bodies.rectangle(w+30,0,60,4*h,wall)
    ]);
    const cols=Math.floor(w/(r*2.25));
    items=Array.from({length:cols*3},(_,i)=>{
      const x=(i%cols+.5)*w/cols;
      const y=-(Math.floor(i/cols)+1)*r*2.4-Math.random()*r;
      const options={restitution:.55,friction:.45,angle:Math.random()*2-1};
      return i%2?Bodies.circle(x,y,r,options):Bodies.rectangle(x,y,r*1.86,r*1.86,{...options,chamfer:{radius:r*.4}});
    });
    Composite.add(engine.world,items);
    start();
  }
  function paint(){
    ctx.clearRect(0,0,w,h);
    items.forEach(({position,angle},i)=>{
      ctx.save();
      ctx.translate(position.x,position.y);
      ctx.rotate(angle);
      ctx.beginPath();
      if(i%2)ctx.arc(0,0,r,0,Math.PI*2);
      else ctx.roundRect(-r*.93,-r*.93,r*1.86,r*1.86,r*.4);
      ctx.fillStyle=i%5?'#191919':'#20f510';ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle=i%3?'#20f510':'#fff';ctx.stroke();
      ctx.fillStyle=i%5?'#fff':'#151515';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+r+'px Arial';
      ctx.fillText(keys[i%keys.length],0,0);
      ctx.restore();
    });
  }
  function frame(time){
    tick=null;
    if(!active)return;
    if(dragged){
      Sleeping.set(dragged,false);
      Body.setVelocity(dragged,{x:Math.max(-22,Math.min(22,(mouse.x-dragged.position.x)*.3)),y:Math.max(-22,Math.min(22,(mouse.y-dragged.position.y)*.3))});
    }
    const dt=Math.min(33,time-last||16);
    last=time;
    Engine.update(engine,dt/2);Engine.update(engine,dt/2);
    paint();
    if(dragged||items.some(item=>!item.isSleeping))start();
  }
  function start(){if(active&&!tick)tick=requestAnimationFrame(frame)}
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting;
    if(active)start();
  }).observe(box);
  new ResizeObserver(reset).observe(box);
  box.querySelector('button').onclick=reset;
  canvas.onpointerdown=e=>{
    mouse={x:e.offsetX,y:e.offsetY};
    dragged=Query.point(items,mouse)[0];
    if(dragged)canvas.setPointerCapture(e.pointerId);
    start();
  };
  canvas.onpointermove=e=>{
    mouse={x:e.offsetX,y:e.offsetY};
    if(!dragged && e.pointerType==='mouse'){
      for(const item of Query.point(items,mouse)){
        Sleeping.set(item,false);
        Body.setVelocity(item,{x:Math.max(-12,Math.min(12,e.movementX)),y:-9});
      }
      start();
    }
  };
  canvas.onlostpointercapture=()=>dragged=null;
})();
