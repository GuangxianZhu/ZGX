import {FinFET} from './model.js';import {$,$$,h,eng,nice,narrow,SB,frame,path,dot,axes,legend,LOGT,lg,slider,quiz} from './ui.js';import {devScene,DEVCAM,devLabels} from './flow.js';
const DEF={L:24,W:8,H:34,N:2,EOT:.9,Vth0:.32,T:25,Vg:.7,Vd:.6};let P={...DEF},view='cut',linear=false,fair=true,D,DP,O,sweep=0,K=0,cur1,cur2,app,geo='',ani={v:Array(16).fill(1),act:0,drive:0};
const DEFS={Vg:['栅压 V<sub>GS</sub>',0,1,.01,v=>v.toFixed(2)+' V'],Vd:['漏压 V<sub>DS</sub>',0,1,.01,v=>v.toFixed(2)+' V'],L:['栅长 L',14,80,1,v=>v+' nm'],W:['鳍宽 W<sub>fin</sub>',4,20,.5,v=>v+' nm'],H:['鳍高 H<sub>fin</sub>',15,60,1,v=>v+' nm'],N:['鳍片数 N',1,4,1,v=>v+' 片'],EOT:['等效氧化层厚度 EOT',.6,2,.05,v=>v.toFixed(2)+' nm'],Vth0:['功函数设定的阈值 V<sub>th0</sub>',.15,.5,.01,v=>v.toFixed(2)+' V'],T:['温度',-40,125,5,v=>v+' ℃']};
const inputs={},GX=Array.from({length:51},(_,i)=>i/50),FAM=[.4,.5,.6,.7,.8],tk=[0,.2,.4,.6,.8,1];
export const GUIDE=[
 ['开着',{Vg:.7,Vd:.6},'栅压 0.7 V，电流正在流','金属栅极从左、右、上三面包住硅鳍片。栅压把电子吸到鳍的表面，漏压把它们从源极拉到漏极。'],
 ['关断',{Vg:0,Vd:.8},'栅压归零，还在漏','山升高了，绝大多数电子翻不过去，但总有少数能量高的翻得过去。这点漏电乘上几百亿颗管子，就是待机发热。'],
 ['刚打开',{Vg:.8,Vd:.08},'漏压很小时像个电阻','沟道已经铺满电子，漏压加多少，电流就跟着涨多少。'],
 ['走平',{Vg:.8,Vd:.8},'漏压再加，电流也不怎么涨','漏端附近的电子接近最高速度，电流走平。数字电路里的管子导通时就从这里开始放电。'],
 ['栅缩短',{L:14,Vg:0,Vd:.8},'只把栅长缩到 14 nm，就关不住了','漏极的电场伸进沟道，把山拉低。栅压已经是零，漏电却涨了上千倍。'],
 ['鳍削薄',{L:14,W:5,Vg:0,Vd:.8},'栅长还是 14 nm，把鳍削薄就救回来大半','鳍越薄，两侧的栅极离中间越近，漏极越插不上手。这就是平面管变成 FinFET 的原因：换个形状，让栅极重新说了算。'],
 ['高温',{T:125,Vg:0,Vd:.8},'一热，漏电就涨几十倍','温度高了，能量高的电子变多，翻过山的也就多了。']];
export function init(a){app=a;
 for(const k in DEFS){const [label,min,max,step,f]=DEFS[k];inputs[k]=slider({label,min,max,step,f},P[k],v=>{stop();P[k]=v;update()});$(k=='Vg'||k=='Vd'?'#bias':'#geo').append(inputs[k])}
 for(const [v,t] of [['cut','剖开栅极'],['core','剖到鳍芯'],['solid','完整外观']])$('#view').append(h('button',{'data-v':v,'aria-pressed':v==view,onclick:()=>{view=v;$$('#view [data-v]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v==v));geo='';scene(true)}},t));
 $('#view').append(h('button',{id:'sw','aria-pressed':'false',onclick:e=>{sweep=sweep?0:performance.now();e.target.setAttribute('aria-pressed',!!sweep)}},'自动扫栅压'));
 $('#lin').onclick=e=>{linear=!linear;e.target.setAttribute('aria-pressed',linear);update()};$('#fair').onclick=e=>{fair=!fair;e.target.setAttribute('aria-pressed',fair);update()};
 GUIDE.forEach(([n],i)=>$('#dsteps').append(h('button',{onclick:()=>go(i)},`${i+1} ${n}`)));
 $('#csv').onclick=()=>{const t='V,I_VGS_at_VDS_A,I_VGS_at_0.05V_A,I_VGS_planar_A,I_VDS_at_VGS_A\n'+cur1.map((r,i)=>[...r,cur2[i][1]].join()).join('\n'),a=h('a',{href:URL.createObjectURL(new Blob([t],{type:'text/csv'})),download:'finfet.csv'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e3)};
 charts();valid();go(0)}
const stop=()=>{sweep=0;$('#sw')?.setAttribute('aria-pressed','false')};
function go(i){K=i;stop();P={...DEF,...GUIDE[i][1]};$$('#dsteps button').forEach((b,k)=>k==i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));$('#dtext').innerHTML=`<b>${GUIDE[i][2]}</b><br>${GUIDE[i][3]}`;update()}
// 平面管：同占地、同栅长；fair 时把它的阈值调到漏电和 FinFET 一样，再比导通电流
function planar(){if(!fair)return FinFET.setup(P,true);const t=FinFET.id(D,0,Math.max(P.Vd,.05));let a=-1,b=3;for(let i=0;i<34;i++){const m=(a+b)/2;FinFET.id(FinFET.setup({...P,Vth0:m},true),0,Math.max(P.Vd,.05))>t?a=m:b=m}return FinFET.setup({...P,Vth0:b},true)}
export function update(){
 for(const k in inputs)inputs[k].set(P[k]);D=FinFET.setup(P);DP=planar();O=FinFET.solve(D,P.Vg,P.Vd);
 const I=O.I,V=v=>v.toFixed(2)+' V',vt=FinFET.vth(D,Math.max(P.Vd,.05)),on=FinFET.id(D,.8,.8),off=FinFET.id(D,0,.8),r=P.L/D.lam;
 $('#dkpi').innerHTML=[['漏极电流 I<sub>D</sub>',eng(I)],['实际阈值 V<sub>th</sub>',V(vt)],['关断斜率 SS',D.SS.toFixed(0)+' mV/dec'],['漏压影响 DIBL',D.DIBL.toFixed(0)+' mV/V'],['开关比（0.8 V）',(on/off).toExponential(1).replace(/e\+?(\d+)/,(_,e)=>'×10'+[...e].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''))],['栅长 / 自然长度',r.toFixed(1)+' 倍']].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('');
 const reg=P.Vg<vt?'关断（亚阈值区）':P.Vd<O.Vdsat?'线性区':'饱和区';
 let s=P.Vd==0?'漏压为 0，两边一样高，没有净电流。':P.Vg<vt?`栅压低于阈值 ${V(vt)}，山还很高，只有少数电子能翻过去，漏电流 ${eng(I)}。`:P.Vd<O.Vdsat?`沟道已经打开，此时像一个电阻。漏压到约 ${V(O.Vdsat)} 后开始走平。`:`沟道已经打开，漏端附近的电子接近最高速度。${r<4?'继续加漏压，电流仍会明显上升，因为漏极在不断压低阈值。':'继续加漏压，电流只会小幅增加。'}`;
 if(vt<=0)s+=` 阈值已经降到 ${V(vt)}，栅压归零也关不断。`;if(P.Vth0-vt>.05)s+=` 设定的阈值是 ${V(P.Vth0)}，短沟道和漏压把它拉低到 ${V(vt)}。`;if(r<4)s+=` 栅长只有自然长度的 ${r.toFixed(1)} 倍，漏极正在和栅极抢控制权。`;
 $('#say').innerHTML=`<b>${reg}</b><br>${s}`;draw();section();scene()}
export function scene(cam){if(!app||app.page!='device'||!app.stage.ok)return;const Q=app.stage.env.Q;for(let i=0;i<17;i++)Q[i]=Math.min(1,Math.max(0,(Math.log10(FinFET.profile(D,O,i/16))+4)/5.2));
 const c=devScene(P,O,Q,view);app.stage.set(c.S,c.env);const g=[P.L,P.H,P.N,view].join();if(cam||g!=geo){geo=g;app.stage.setLabels(devLabels(P,view));if(cam||!app.stage.user){const v=DEVCAM[view];app.stage.view({...v,r:v.r*Math.max(1,(P.N*60+90)/210)})}}
 const lI=Math.log10(Math.max(O.I/P.N,1e-15));ani.act=P.Vd==0?Math.min(1,Math.max(0,(Math.log10(O.qs)+4)/5)):Math.min(1,Math.max(0,(lI+11)/7));ani.drive=P.Vd==0?0:.12+.88*Math.min(1,P.Vd/Math.max(.05,O.Vdsat));
 const q=Array.from({length:16},(_,i)=>FinFET.profile(D,O,(i+.5)/16)),m=q.reduce((a,b)=>a+1/b,0)/16;ani.v=q.map(x=>1/x/m)}
export function tick(t,dt){if(sweep){const c=((t-sweep)/8000)%1,v=Math.round((c<.5?c*2:2-2*c)*100)/100;if(v!==P.Vg){P.Vg=v;update()}}app.parts.device(P,O,ani,ani.act,ani.drive,t/1e3,dt/1e3,view)}
let F1,F2,F3;
function draw(){
 const p5=v=>FinFET.id(D,v,.05);cur1=GX.map(v=>[v,FinFET.id(D,v,P.Vd),p5(v),FinFET.id(DP,v,P.Vd)]);const mx=Math.max(...cur1.at(-1).slice(1),1e-9);F1=frame($('#c1'));let y,yt;
 if(linear){const st=nice(mx*1e6),top=Math.ceil(mx*1e6/st)*st;y=v=>F1.Y(v*1e6,0,top);yt=[];for(let t=0;t<=top+1e-9;t+=st)yt.push([F1.Y(t,0,top),+t.toPrecision(3)])}else{y=v=>F1.Y(lg(v),-12.6,-3);yt=LOGT.map(([e,s])=>[F1.Y(e,-12.6,-3),s])}
 $('#c1').innerHTML=axes(F1,tk.map(t=>[F1.X(t),t]),yt,'栅压 V'+SB('GS')+'（V）',linear?'电流（µA）':'电流（A，对数）')+[[3,'var(--teal)'],[2,'var(--blue)'],[1,'var(--cur)']].map(([k,c])=>path(cur1.map(r=>[F1.X(r[0]),y(r[k])]),c)).join('')+dot(F1.X(P.Vg),y(O.I),'var(--cur)');
 legend($('#lg1'),[['var(--cur)',`FinFET，漏压 ${P.Vd.toFixed(2)} V`],['var(--blue)','FinFET，漏压 0.05 V'],['var(--teal)',`同占地平面管${fair?'，漏电调成一样':''}`]]);
 cur2=GX.map(v=>[v,FinFET.id(D,P.Vg,v),...FAM.map(g=>FinFET.id(D,g,v))]);const m2=Math.max(...cur2.at(-1).slice(1))*1e6,st=nice(m2),top=Math.ceil(m2/st)*st;F2=frame($('#c2'));const y2=v=>F2.Y(v*1e6,0,top),y2t=[];for(let t=0;t<=top+1e-9;t+=st)y2t.push([F2.Y(t,0,top),+t.toPrecision(3)]);
 let last=1e9;const ends=FAM.map((g,i)=>{const yy=y2(cur2.at(-1)[i+2]);if(last-yy<14)return '';last=yy;return `<text x="${F2.l+F2.W+6}" y="${yy+4}">${g.toFixed(1)}</text>`}).join('');
 $('#c2').innerHTML=axes(F2,tk.map(t=>[F2.X(t),t]),y2t,'漏压 V'+SB('DS')+'（V）','电流（µA）')+FAM.map((g,i)=>path(cur2.map(r=>[F2.X(r[0]),y2(r[i+2])]),`var(--o${i+1})`,2)).join('')+path(cur2.map(r=>[F2.X(r[0]),y2(r[1])]),'var(--cur)')+ends+dot(F2.X(P.Vd),y2(O.I),'var(--cur)');
 legend($('#lg2'),[['var(--cur)',`当前栅压 ${P.Vg.toFixed(2)} V`],['var(--o3)','蓝线右端的数字是各自的栅压（V）']]);
 F3=frame($('#c3'));const a=-12,b=P.L+12,xs=Array.from({length:121},(_,i)=>a+(b-a)*i/120),o0=FinFET.solve(D,P.Vg,0),f=(o,vd)=>x=>x<=0?0:x>=P.L?-vd:FinFET.band(D,o,P.Vg,vd,x/P.L),yb=v=>F3.Y(v,-1.1,.7),xb=v=>F3.X(v,a,b),e1=f(O,P.Vd),e0=f(o0,0),pk=xs.reduce((m,x)=>e1(x)>e1(m)?x:m,xs[0]);
 $('#c3').innerHTML=`<rect x="${xb(0)}" y="${F3.t}" width="${xb(P.L)-xb(0)}" height="${F3.H}" fill="#fff" opacity=".04"/>`+axes(F3,[0,.25,.5,.75,1].map(t=>[xb(t*P.L),+(t*P.L).toFixed(1)]),[-1,-.5,0,.5].map(v=>[yb(v),v]),'沿沟道位置（nm）','')+`<text x="${xb(P.L/2)}" y="${F3.t+14}" text-anchor="middle">栅极覆盖区</text><text x="${F3.l+3}" y="${yb(0)+18}">源极</text><text x="${F3.l+F3.W-3}" y="${yb(-P.Vd)+18}" text-anchor="end">漏极</text>`+path(xs.map(x=>[xb(x),yb(e0(x))]),'var(--blue)')+path(xs.map(x=>[xb(x),yb(e1(x))]),'var(--cur)')+(e1(pk)>.02?dot(xb(pk),yb(e1(pk)),'var(--cur)')+`<text x="${xb(pk)}" y="${yb(e1(pk))-13}" text-anchor="middle">山高 ${e1(pk).toFixed(2)} eV</text>`:'');
 legend($('#lg3'),[['var(--cur)',`漏压 ${P.Vd.toFixed(2)} V`],['var(--blue)','漏压 0 V'],['transparent','纵轴：电子能量（eV），源极为 0']]);
 if($('#tab').closest('details').open)table()}
function table(){$('#tab').innerHTML=`<tr><th>电压（V）</th><th>I(V<sub>GS</sub>)，V<sub>DS</sub>=${P.Vd.toFixed(2)} V</th><th>I(V<sub>GS</sub>)，V<sub>DS</sub>=0.05 V</th><th>平面管 I(V<sub>GS</sub>)</th><th>I(V<sub>DS</sub>)，V<sub>GS</sub>=${P.Vg.toFixed(2)} V</th></tr>`+cur1.map((r,i)=>`<tr><td>${r[0].toFixed(2)}</td>${[r[1],r[2],r[3],cur2[i][1]].map(v=>`<td>${eng(v)}</td>`).join('')}</tr>`).join('')}
function charts(){$('#tab').closest('details').ontoggle=table;
 for(const [id,key] of [['#c1','Vg'],['#c2','Vd'],['#c3','']]){const el=$(id),tip=$('#tip'),FF=()=>({'#c1':F1,'#c2':F2,'#c3':F3})[id];
  const at=e=>{const r=el.getBoundingClientRect(),F=FF();return Math.min(1,Math.max(0,((e.clientX-r.left)/r.width*F.w-F.l)/F.W))};
  const show=e=>{const u=at(e),i=Math.round(u*50),v=i/50,F=FF();let t;if(key=='Vg')t=`<b>栅压 ${v.toFixed(2)} V</b><br>FinFET：${eng(cur1[i][1])}<br>漏压 0.05 V：${eng(cur1[i][2])}<br>平面管：${eng(cur1[i][3])}`;else if(key)t=`<b>漏压 ${v.toFixed(2)} V</b><br>当前栅压：${eng(cur2[i][1])}<br>`+FAM.map((g,k)=>`${g.toFixed(1)} V：${eng(cur2[i][k+2])}`).join('<br>');else{const x=-12+(P.L+24)*u,en=x<=0?0:x>=P.L?-P.Vd:FinFET.band(D,O,P.Vg,P.Vd,x/P.L);t=`<b>位置 ${x.toFixed(1)} nm</b><br>电子能量 ${en.toFixed(3)} eV`}
   tip.innerHTML=t;tip.style.display='block';tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-8,e.clientX+14))+'px';tip.style.top=Math.max(4,Math.min(innerHeight-tip.offsetHeight-8,e.clientY-30))+'px';
   let c=el.querySelector('.ch');if(!c){c=document.createElementNS('http://www.w3.org/2000/svg','path');c.setAttribute('class','ch');c.setAttribute('stroke','var(--ink2)');el.append(c)}c.setAttribute('d',`M${F.l+(key?v:u)*F.W} ${F.t}V${F.t+F.H}`)};
  const hide=()=>{tip.style.display='none';el.querySelector('.ch')?.remove()};
  // 触屏：横着拖才改电压，竖着滑交给页面滚动，轻点则跳到那一点
  let st=null,on=false;const set=e=>{if(key){stop();P[key]=Math.round(at(e)*100)/100;update()}};
  el.onpointerdown=e=>{st=[e.clientX,e.clientY];on=e.pointerType!='touch';if(on){el.setPointerCapture(e.pointerId);set(e);show(e)}};
  el.onpointermove=e=>{if(st&&!on&&Math.abs(e.clientX-st[0])>7&&Math.abs(e.clientX-st[0])>Math.abs(e.clientY-st[1])){on=true;el.setPointerCapture(e.pointerId)}if(st&&on)set(e);if(on||e.pointerType!='touch')show(e)};
  el.onpointerup=e=>{if(st&&!on&&Math.hypot(e.clientX-st[0],e.clientY-st[1])<7){set(e);show(e);setTimeout(hide,1500)}else if(e.pointerType=='touch')hide();st=null;on=false};el.onpointercancel=()=>{st=null;on=false;hide()};el.onpointerleave=()=>{if(!st)hide()}}}
function section(){const c=$('#sec'),g=c.getContext('2d'),s=Math.min(10,540/(P.H+8)),w=P.W*s,hh=P.H*s,x0=600-w/2,yb=640,y0=yb-hh,ox=Math.max(6,P.EOT*s*1.6),RR=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,[r,r,0,0]);g.fill()};
 let G=g.createLinearGradient(0,0,0,760);G.addColorStop(0,'#121826');G.addColorStop(1,'#0c111b');g.fillStyle=G;g.fillRect(0,0,1200,760);
 G=g.createLinearGradient(290,0,910,0);G.addColorStop(0,'#5a606c');G.addColorStop(.35,'#8f96a3');G.addColorStop(1,'#4b515d');g.fillStyle=G;g.fillRect(290,Math.max(8,y0-70),620,hh+Math.min(70,y0-8));G=g.createLinearGradient(0,yb,0,740);G.addColorStop(0,'#5d8fb8');G.addColorStop(1,'#38597a');g.fillStyle=G;g.fillRect(290,yb,620,100);
 g.fillStyle='#e8a01c';RR(x0-ox,y0-ox,w+2*ox,hh+ox,Math.min(w/3,18)+ox);g.fillStyle='#2c3444';RR(x0,y0,w,hh+100,Math.min(w/3,18));
 g.save();g.beginPath();g.roundRect(x0,y0,w,hh,[Math.min(w/3,18),Math.min(w/3,18),0,0]);g.clip();const nx=56,ny=110,strong=O.qs/(O.qs+1),lev=Math.min(1,Math.max(0,(Math.log10(O.qs)+5)/6.5)),A=[44,52,68],B=[120,225,255];
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=(i+.5)/nx*P.W,y=(j+.5)/ny*P.H,q=d=>(d/1.1)*Math.exp(1-d/1.1),k=lev*(strong*Math.min(1,q(x)+q(P.W-x)+q(y))+(1-strong)*Math.sin(Math.PI*x/P.W));g.fillStyle=`rgb(${A.map((a,t)=>Math.round(a+(B[t]-a)*k))})`;g.fillRect(x0+i*w/nx,y0+j*hh/ny,w/nx+1,hh/ny+1)}g.restore();
 const fs=c.clientWidth<420?38:28;g.font=`${fs}px system-ui,"Noto Sans CJK SC",sans-serif`;const lab=(t,x,y,tx,ty)=>{g.textAlign='left';g.fillStyle='#eef2f8';g.fillText(t,x,y);g.strokeStyle='#9aa6b8';g.lineWidth=2;g.beginPath();g.moveTo(x-8,y-9);g.lineTo(tx,ty);g.stroke()};
 lab('栅极金属',940,Math.max(48,y0-24),860,Math.max(39,y0-33));lab('栅介质',940,y0+hh*.36,x0+w+ox/2,y0+hh*.36);lab('硅鳍片',940,y0+hh*.72,x0+w*.8,y0+hh*.72);lab('隔离氧化层',940,yb+60,870,yb+50);
 g.textAlign='right';(strong>.5?['电子贴着','三面表面走']:['电子散在','鳍片内部']).forEach((t,i)=>g.fillText(t,270,y0+hh*.45+i*fs*1.4))}
function valid(){const p={L:34,W:8,H:34,N:2,EOT:.9,Vth0:.26,T:25},d=FinFET.setup(p),a=FinFET.id(d,.8,.8)/d.Weff,b=FinFET.id(d,0,.8)/d.Weff;
 $('#valid').innerHTML=`<table><tr><th>栅长 34 nm，0.8 V</th><th>论文实测</th><th>本页模型</th></tr><tr><td>导通电流（mA/µm）</td><td>0.78～0.88</td><td>${(a*1e-3).toFixed(2)}</td></tr><tr><td>漏电（nA/µm）</td><td>1～5</td><td>${(b*1e3).toFixed(1)}</td></tr><tr><td>斜率（mV/dec）</td><td>约 70</td><td>${d.SS.toFixed(0)}</td></tr><tr><td>DIBL（mV/V）</td><td>约 50</td><td>${d.DIBL.toFixed(0)}</td></tr></table><p>电流对得上；斜率和 DIBL 偏乐观，因为模型里的器件没有缺陷，尺寸也完全均匀。</p>`}
export const hooks={go,get P(){return P},set(o){Object.assign(P,o);update()},view(v){$(`#view [data-v=${v}]`).click()}};
