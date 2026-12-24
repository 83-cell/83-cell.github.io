'use strict';
const el=id=>document.getElementById(id),D=labData, motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function choose(id,titles,fn,initial=0){
 const root=el(id),buttons=titles.map((title,i)=>{
 const b=document.createElement('button');b.innerHTML=title;b.onclick=()=>set(i,true);root.append(b);return b});
 function set(i,user=false){buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));fn(i,user)}
 set(initial);return set
}
const steps=[['设计假设','以 15 至 50 米为观察区间，先定义前八发击倒率。未击倒的轮次也留在分母里。','look'],['固定输入','在 30 米记录一场连续八发的时间和落点，核对引擎与模型的偏差。','ads'],['采集轨迹','在 20、30、50 米各跑 3 场。另用三档虚拟玩家观察操作差异。','ui7'],['批量模拟','3 个方案、20 个距离、4 档护甲，每个条件一万轮。另扫描 27 组参数。','ui0'],['引擎复测','取两个候选，每个距离各跑 5 场，共 30 场。保留另外 15 场原参数对照。','tilt'],['偏差分析','把换样与映射造成的误差拆开，检查哪些差异值得继续验证。','cover']];
const step=choose('steps',steps.map(([t,p],i)=>'<b>0'+(i+1)+'　'+t+'</b>'+p),i=>{el('scene').src='lab/'+steps[i][2]+'.jpg';el('sceneText').textContent='0'+(i+1)+' / '+steps[i][0]+(i===2||i===3?'　存档界面':'　UE 实机')});
const table=(h,rows)=>'<table><thead><tr>'+h.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function graph(lines,max,label,end,active){
 let s='<svg viewBox="0 0 540 242" role="img" aria-label="'+label+'">';
 for(let k=0;k<=3;k++){let y=185-k*52;s+='<path stroke="#d9ded9" d="M42 '+y+'H516"/><text x="5" y="'+(y+5)+'" fill="#39483d">'+k+(active==null?'%':'°')+'</text>'}
 if(active!=null)s+='<path stroke="#777" stroke-dasharray="4 5" d="M'+(42+474*active/7)+' 20v180"/>';
 lines.forEach((a,i)=>{const pts=a.map(([x,y])=>[42+x/max*474,185-y*52]);s+='<polyline fill="none" stroke="'+(i?'#ce5a25':'#15753c')+'" stroke-width="2.7" points="'+pts.join(' ')+'"/>';if(i)for(const [x,y] of pts)s+='<circle fill="#ce5a25" cx="'+x+'" cy="'+y+'" r="5"/>'});
 return s+'<text x="42" y="235" fill="#39483d">'+(active==null?'0 秒':'第 1 发')+'</text><text x="516" text-anchor="end" y="235" fill="#39483d">'+end+'</text></svg>'
}
const player=el('player');
choose('profiles',['新手预设','普通预设','熟练预设'],(i,user)=>{
 const a=D.players[i],f=a.filter(r=>r[2]);el('mae').textContent=(f.reduce((s,r)=>s+Math.abs(r[1]),0)/f.length).toFixed(2)+'%';
 el('trace').innerHTML=graph([a],4000,'垂直偏差占画面宽度比例','4 秒');player.src='lab/p'+(i+1)+'.mp4';if(user)player.play().catch(()=>{})
});
el('again').onclick=()=>{player.currentTime=0;player.play().catch(()=>{})};
const weights=['等权','室内近战','中距标准','中远对枪'],signed=x=>(x>0?'+':'')+Number(x).toFixed(2);
let version=0,weight=0;
el('bars').innerHTML=weights.map(w=>'<div class="barRow"><div>'+w+'</div><div class="scale"><span><b></b></span></div></div>').join('');
function refresh(){
 const r=D.versions[version],a=r[weight*2],c=r[weight*2+1];
 el('rates').innerHTML=[a[2],a[3],c[3]].map((x,i)=>'<div><span>'+['AR-762X','AKM','Beryl M762'][i]+'</span>'+(100*x).toFixed(2)+'%</div>').join('');
 el('ci').textContent='AR-762X 减 AKM 为 '+signed(100*a[4])+' 个百分点，配对 95% 区间为 ['+signed(100*a[5])+', '+signed(100*a[6])+']。';
 el('sensitivity').innerHTML=table(['V4.1 扰动','差值（百分点）','95% 区间'],D.sens.filter(t=>t[0]===el('factor').value&&t[2]===weights[weight]).map(t=>[t[1],signed(t[3]),'['+signed(t[4])+', '+signed(t[5])+']']));
}
const sourcesByVersion = [
 ['UE 轨迹','数学公式','数学公式'],
 ['数学公式','数学公式','数学公式'],
 ['共享 UE 轨迹','共享 UE 轨迹','共享 UE 轨迹']
];
const methodNotes = [
 '<b>初次实验混用了两种方法。</b>只有 AR-762X 在三个采样距离的前八发使用 UE 记录，另外两把枪全程用公式。枪械差异和计算方法都可能影响排名。',
 '<b>相对初次实验，只改了一项。</b>把 AR-762X 在这三个距离的前八发也改为公式计算。三把枪在所有距离、所有发序都用数学公式。对比前两个版本，就能单独检查取样方式的影响。',
 '<b>同源指同一条件下三把枪用同一种方法。</b>在 20、30、50 米的前八发，三把枪共享同一组 AR-762X 轨迹并按各枪参数换算。其余情况都用公式。V4.1 还换了采样批次并重新拟合垂直偏移，无法把结果变化全部归因于共享轨迹。'
];
const changeVersion=choose('versions',['初次实验','V4 全公式','V4.1 同源模拟'],i=>{
 document.querySelectorAll('#sampled td').forEach((cell,j)=>{
   const source=sourcesByVersion[i][j];
   cell.textContent=source;
   cell.classList.toggle('ueSource',source!=='数学公式');
 });
 el('methodNote').innerHTML=methodNotes[i];
 version=i;
 document.querySelectorAll('.scale span').forEach((s,j)=>{const v=D.versions[i][j*2][4]*100;const wide=innerWidth>760?3.3:2.42;s.style.width=Math.abs(v)*wide+'%';s.style.left=50+Math.min(0,v)*wide+'%';s.classList.toggle('pos',v>0);s.firstChild.textContent=signed(v)});
 el('verName').textContent=['初次实验','V4 全公式','V4.1 同源模拟'][i];
 el('reason').textContent=[
 '中距标准下，AR-762X 落后 AKM 1.12 个百分点。换成中远对枪权重，AR-762X 领先 8.79 个百分点。',
 '中远对枪时，AR-762X 从领先 8.79 个百分点变为落后 11.90 个百分点。只改变落点来源就足以颠倒排名。',
 '四套权重下，AKM 估算模型都领先 AR-762X。中远对枪的差距为 7.03 个百分点。我撤回了原先对 AR-762X 中远距离优势的判断。'
 ][i];refresh()
});
matchMedia('(max-width:760px)').addEventListener('change',()=>changeVersion(version));
el('factor').onchange=refresh;
choose('weights',weights,i=>{weight=i;refresh()});
choose('shots',D.raw.map(r=>r[0]),i=>{
 const a=D.raw[i];el('raw').innerHTML=graph([3,4].map(j=>D.raw.map((r,k)=>[k,+r[j]])),7,'预测曲线与 UE 实测点','第 8 发',i);
 el('shotInfo').innerHTML='<div>第 '+a[0]+' 发　 /　实测减预测</div><b>'+Number(a[5]).toFixed(3)+'°</b><p><em>预测 '+a[3]+'°</em>　<span style="color:#ce5a25">实测 '+a[4]+'°</span></p><p class="minor">旧批次同发序残差 '+(a[2]-a[1]).toFixed(3)+'°。本次只验证了 30 米静态开镜条件。</p>'
},7);
choose('dist',['20 米','30 米','50 米'],i=>{
 el('metrics').innerHTML=table(['候选','前五发','TTK 中位数','横向绝对偏差'],D.metrics.filter(r=>+r[1]===[20,30,50][i]).map(r=>[r[0],+r[5]+'%',r[7]+' ms',r[9]+' cm']))
},1);
document.addEventListener('play',e=>{for(const v of document.querySelectorAll('section video'))if(e.target!==v)v.pause()},true);


const film=el('film'),chapters=[...document.querySelectorAll('.chapters button')];
function chapter(){const index=chapters.findLastIndex(b=>Number(b.dataset.time)<=film.currentTime+.03);chapters.forEach((b,i)=>b.setAttribute('aria-current',i===index?'true':'false'))}
chapters.forEach(b=>b.onclick=()=>{film.currentTime=Number(b.dataset.time);film.play().catch(()=>{});chapter();if(innerWidth<780)film.scrollIntoView({block:'center'})});
film.ontimeupdate=chapter;chapter();
