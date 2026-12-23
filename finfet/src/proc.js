import {FinFET} from './model.js';import {NOM,run,nominal,VDD} from './process.js';import {STEPS,SRC,LEGEND,STEP_LEG} from './lessons.js';import {$,$$,h,eng,nice,SB,frame,path,axes,legend,LOGT,lg,slider,kpis,quiz} from './ui.js';import {procScene,CAMS,procLabels} from './flow.js';
let app,K=1,u=1,R={...NOM},cur=run({}),lin=false,auto=false,tick0=0,labKey='';const past={};export const DUR=[0,5.5,6.5,6.5,4,6,6.5,5,7,5.5,5.5,1];
const GOALS=[['导通电流 ≥ 160 µA',o=>o.Ion>=160e-6],['关断漏电 ≤ 1 nA',o=>o.Ioff<=1e-9],['栅极漏电 ≤ 0.1 nA',o=>o.Ig<=1e-10]];export {GOALS};
export function init(a){app=a;STEPS.forEach((s,i)=>$('#psteps').append(h('button',{onclick:()=>{auto=false;go(i+1)}},`${i+1} ${s.name}`)));$('#psteps').append(h('button',{onclick:()=>{auto=false;go(11)}},'★ 自己配一炉'));
 $('#plin').onclick=e=>{lin=!lin;e.target.setAttribute('aria-pressed',lin);chart()};go(1,true)}
export function hud(){const el=$('#hud');el.innerHTML='';if(K<=10)el.append(h('button',{onclick:()=>{auto=false;replay()}},'⟲ 再做一遍'));el.append(h('button',{id:'auto',onclick:()=>{auto=!auto;if(auto)go(1,false,true);else hud()}},auto?'■ 停':'▶ 十道连播'),h('div',{class:'bar'},h('i')))}
function replay(){u=0;scene(true)}
export function go(i,quiet,keep){K=i;if(!keep)auto=false;R={...NOM};$$('#psteps button').forEach((b,k)=>{const on=k==i-1;on?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current');if(on&&!quiet){const c=b.parentNode;c.scrollTo({left:b.offsetLeft-c.clientWidth/2+b.offsetWidth/2,behavior:'smooth'})}});
 lesson();u=matchMedia('(prefers-reduced-motion:reduce)').matches||K>10?1:0;if(!quiet||app.page=='process'){hud();scene(true)}update();
 $('#mats').innerHTML=STEP_LEG[K].map(k=>`<span><i style="background:${LEGEND[k][1]}"></i>${LEGEND[k][0]}</span>`).join('')}
function lesson(){const el=$('#lesson'),w=$('#why');el.innerHTML='';if(K>10)return finale(el,w);const s=STEPS[K-1],box=h('div',{class:past[K]===undefined?'lock':''}),qz=h('div');
 el.append(h('div',{class:'sub'},`第 ${K} 道 / 共 10 道 · ${s.name}`),h('h2',{class:'t'},s.title),h('p',{},s.what),qz,box,h('div',{class:'foot'},K>1?h('button',{onclick:()=>go(K-1)},'← 上一道'):h('span'),h('button',{class:'pri',onclick:()=>go(K+1)},K<10?'下一道 →':'自己配一炉 →')));
 const sl=slider(s.knob,R[s.key],v=>{R[s.key]=v;u=1;update();scene()});box.append(sl,h('div',{class:'chain',id:'chain'}),h('div',{class:'row',style:'margin-top:10px'},h('button',{onclick:()=>{R[s.key]=NOM[s.key];sl.set(NOM[s.key]);u=1;update();scene()}},'回到目标值')));
 quiz(qz,{q:s.q,opts:s.opts,ok:s.ok,why:'拧下面的旋钮，看看是不是这样。'},i=>{past[K]=i;box.classList.remove('lock');$$('#psteps button')[K-1].classList.add('done');why()},past[K]);why()}
function why(){const w=$('#why'),s=STEPS[K-1];if(past[K]===undefined){w.innerHTML='<h2>为什么</h2><p class="sub">先在上面猜一次，这里会给出解释和依据。</p>';return}
 w.innerHTML=`<h2>为什么</h2><p>${s.why}</p><ul class="ev">${s.ev.map(([k,t,r])=>`<li><span class="e${k}">${k}</span><div>${t}${r?` <a href="${SRC[r][1]}" target="_blank" rel="noopener">来源</a>`:''}</div></li>`).join('')}</ul>`}
function finale(el,w){const box=h('div',{class:'all'}),g=h('div',{class:'goal',id:'goal'});el.append(h('div',{class:'sub'},'综合练习'),h('h2',{class:'t'},'十个旋钮都给你，配一炉更好的'),h('p',{},'目标：电流比标准配方多两成，漏电不许变大。'),g,box,h('div',{class:'foot'},h('button',{onclick:()=>go(10)},'← 上一道'),h('button',{onclick:()=>go(11)},'全部回到目标值')));
 for(const s of STEPS){const {lo,hi,...k}=s.knob;box.append(slider({...k,label:s.name+'：'+k.label},R[s.key],v=>{R[s.key]=v;update();scene()}))}
 w.innerHTML='<h2>给点思路</h2><p>哪一步能让电流和漏电按比例一起涨？哪一步能用一点点电流换回一大截漏电？把两步配在一起就够了。</p><p class="sub">调到极限的配方在这里跑得通，放到产线上未必做得稳：下一页看同一片晶圆上几百颗管子会怎样。</p>'}
export function update(){cur=run(R);kpis($('#pkpi'),cur,nominal);chart();if(K>10){$('#goal').innerHTML=GOALS.map(([t,f])=>`<div class="${f(cur)?'hit':''}">${t}</div>`).join('')+(GOALS.every(g=>g[1](cur))?'<b class="g">三条都达标。</b>':'');return}
 const s=STEPS[K-1],[n,v,un]=s.size(cur.s),[,v0]=s.size(nominal.s),f=x=>x>=100?x.toFixed(0):x.toFixed(x<2?2:1);$('#chain').innerHTML=`<div>设备参数<b>${s.knob.f(R[s.key])}</b></div><i>→</i><div>${n}<b>${f(v)} ${un}</b>目标 ${f(v0)}</div><i>→</i><div>导通 / 漏电<b>${eng(cur.Ion)}</b>${eng(cur.Ioff)}</div>`}
export function transfer(svg,o,n,linear,ratio){const F=frame(svg,{ratio}),xs=Array.from({length:41},(_,i)=>i/40),a=xs.map(v=>FinFET.id(o.d,v,VDD)),b=xs.map(v=>FinFET.id(n.d,v,VDD));let y,yt;
 if(linear){const mx=Math.max(a.at(-1),b.at(-1))*1e6,st=nice(mx),top=Math.ceil(mx/st)*st;y=v=>F.Y(v*1e6,0,top);yt=[];for(let t=0;t<=top+1e-9;t+=st)yt.push([F.Y(t,0,top),+t.toPrecision(3)])}else{y=v=>F.Y(lg(v),-12.6,-3);yt=LOGT.map(([e,s])=>[F.Y(e,-12.6,-3),s])}
 const P=v=>v.map((c,i)=>[F.X(xs[i]),y(c)]);svg.innerHTML=axes(F,[0,.2,.4,.6,.8,1].map(t=>[F.X(t),t]),yt,'栅压 V'+SB('GS')+'（V），漏压 0.8 V',linear?'电流（µA）':'电流（A，对数）')+`<path d="M${P(a).concat(P(b).reverse()).map(p=>p.map(q=>q.toFixed(1)).join(' ')).join('L')}Z" fill="var(--cur)" opacity=".13"/>`+path(P(b),'var(--nom)',2,'stroke-dasharray="6 5"')+path(P(a),'var(--cur)',2.8)}
function chart(){transfer($('#pc'),cur,nominal,lin);legend($('#plg'),[['var(--cur)','现在这颗'],['var(--nom)','目标',1]])}
export function scene(cam){if(!app||app.page!='process'||!app.stage.ok)return;const c=procScene(K,u,cur.s);c.S.OUTL=u>=1&&K<=6&&Math.abs(R[STEPS[K-1]?.key]-NOM[STEPS[K-1]?.key])>1e-6?1:0;app.stage.set(c.S,c.env);if(cam)app.stage.view(CAMS[K]);
 const k=u<1?'':'x';app.stage.setLabels(u<.92&&K<=10?[]:procLabels(K,u,cur.s))}
export function tick(t,dt){if(u<1){u=Math.min(1,u+dt/1e3/DUR[K]);scene();tick0=t}app.parts.proc(K,u,cur.s,t/1e3);const b=$('#hud .bar i');if(b)b.style.width=(auto?(K-1+u)*10:u*100)+'%';
 if(auto&&u>=1&&t-tick0>1300){if(K<10)go(K+1,false,true);else{auto=false;hud()}}}
export const hooks={go,set(k,v){R[k]=v;u=1;update();scene()},u(v){u=v;scene();app.parts.proc(K,u,cur.s,2.3)},answer(i){$$('#lesson .opts button')[i]?.click()},get cur(){return cur}};
