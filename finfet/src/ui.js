export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const h=(t,a={},...c)=>{const e=document.createElement(t);for(const k in a)k=='class'?e.className=a[k]:k.startsWith('on')?e[k]=a[k]:k=='html'?e.innerHTML=a[k]:e.setAttribute(k,a[k]);e.append(...c);return e};
export const eng=(v,u='A')=>{if(v===0)return '0 '+u;const e=[[1e-3,'m'],[1e-6,'µ'],[1e-9,'n'],[1e-12,'p'],[0,'f']].find(e=>Math.abs(v)>=e[0]);let n=v/(e[0]||1e-15);return (n>=100?n.toFixed(0):n.toPrecision(3))+' '+e[1]+u};
export const nice=m=>{const p=10**Math.floor(Math.log10(m));return [1,2,2.5,5,10].map(k=>k*p).find(s=>m/s<=5)||10*p};
export const narrow=()=>innerWidth<700;
export const SB=t=>`<tspan dy="3" font-size="9">${t}</tspan><tspan dy="-3">&#8203;</tspan>`;
export function frame(svg,{l=58,r=40,t=16,b=40,ratio}={}){const cw=svg.clientWidth,w=cw?Math.min(680,Math.max(300,Math.round(cw))):600,hh=ratio?Math.max(170,w*ratio):Math.round(Math.min(330,Math.max(250,w*.62)));svg.setAttribute('viewBox',`0 0 ${w} ${hh}`);
  const W=w-l-r,H=hh-t-b;return {w,h:hh,l,t,W,H,X:(v,a=0,c=1)=>l+(v-a)/(c-a)*W,Y:(v,a=0,c=1)=>t+H-(v-a)/(c-a)*H}}
export const path=(pts,c,w=2.4,x='')=>`<path d="M${pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
export const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="6" fill="${c}" stroke="var(--card)" stroke-width="2.5"/>`;
export const axes=(F,xt,yt,xl,yl)=>yt.map(([y,s])=>`<path d="M${F.l} ${y}H${F.l+F.W}" stroke="var(--grid)"/><text x="${F.l-8}" y="${y+4}" text-anchor="end">${s}</text>`).join('')+xt.map(([x,s])=>`<text x="${x}" y="${F.t+F.H+18}" text-anchor="middle">${s}</text>`).join('')+`<text x="${F.l+F.W/2}" y="${F.h-5}" text-anchor="middle">${xl}</text><text x="${F.l+4}" y="${F.t+12}">${yl}</text>`;
export const legend=(el,a)=>el.innerHTML=a.map(([c,t,d])=>`<span><i style="${d?`background:repeating-linear-gradient(90deg,${c} 0 5px,transparent 5px 8px)`:`background:${c}`}"></i>${t}</span>`).join('');
export const LOGT=[[-12,'1 p'],[-9,'1 n'],[-6,'1 µ'],[-3,'1 m']],lg=v=>Math.min(-3,Math.max(-12.6,Math.log10(v||1e-30)));
export const slider=({label,min,max,step,f,lo,hi},v,on)=>{const o=h('output',{},f(v)),i=h('input',{type:'range',min,max,step,value:v,'aria-label':label.replace(/<[^>]+>/g,'')});i.oninput=()=>{o.textContent=f(+i.value);on(+i.value)};
  const e=h('label',{class:'sl'},h('span',{html:label}),o,i);if(lo)e.append(h('small',{},lo),h('small',{class:'r'},hi));return Object.assign(e,{set:v=>{i.value=v;o.textContent=f(v)}})};
// 指标条：和目标值比，涨跌各用一个箭头；good 表示往哪边是好
export const METR=[['Ion','导通电流',o=>eng(o.Ion),1,'Ion'],['Ioff','关断漏电',o=>eng(o.Ioff),-1,'Ioff'],['Vt','阈值',o=>o.Vt.toFixed(2)+' V',0],['SS','关断斜率 SS',o=>o.SS.toFixed(0)+' mV/dec',-1],['DIBL','漏压影响 DIBL',o=>o.DIBL.toFixed(0)+' mV/V',-1],['Ig','栅极漏电',o=>eng(o.Ig),-1]];
export function change(k,o,n){const a=o[k],b=n[k],TH={Ion:.03,Ioff:.2,Ig:.35,SS:.02,DIBL:.06};if(k=='Vt'){const d=(a-b)*1e3;return Math.abs(d)<6?{d:0,t:'不变'}:{d:Math.sign(d),t:(d>0?'+':'−')+Math.abs(d).toFixed(0)+' mV'}}
  const r=a/b;if(Math.abs(Math.log(r))<Math.log(1+TH[k]))return {d:0,t:'不变'};
  if(r>=2)return {d:1,t:'× '+(r>=10?r.toFixed(0):r.toFixed(1))};if(r<=.5)return {d:-1,t:'÷ '+(1/r>=10?(1/r).toFixed(0):(1/r).toFixed(1))};return {d:Math.sign(r-1),t:(r>1?'+':'−')+Math.abs((r-1)*100).toFixed(0)+' %'}}
export const kpis=(el,o,n)=>el.innerHTML=METR.map(([k,t,f,g])=>{const c=change(k,o,n),cl=c.d==0?'':g==0?'mid':c.d*g>0?'good':'bad';return `<div class="${cl}"><span>${t}</span><b>${f(o)}</b><em>${c.d?(c.d>0?'▲ ':'▼ '):''}${c.t}</em></div>`}).join('');
// 选择题：答过才放行
export function quiz(el,{q,opts,ok,why},done,past){
  el.innerHTML='';el.append(h('p',{class:'q'},'先猜：'+q));const row=h('div',{class:'opts'});el.append(row);
  const fin=i=>{[...row.children].forEach((b,k)=>{b.disabled=true;if(k==ok)b.classList.add('ok');else if(k==i)b.classList.add('no')});el.append(h('p',{class:'ans',html:(i==ok?'<b class="g">猜对了。</b>':i<0?'':'<b class="r">没猜中。</b>')+(i==ok||i<0?'':`答案是“${opts[ok]}”。`)+why}));skip.remove()};
  opts.forEach((t,i)=>row.append(h('button',{onclick:()=>{fin(i);done(i)}},t)));
  const skip=h('button',{class:'skip',onclick:()=>{fin(-1);done(-1)}},'直接看答案');el.append(skip);if(past!==undefined)fin(past)}
