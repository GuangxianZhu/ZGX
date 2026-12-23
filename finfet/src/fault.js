import {run,nominal,NOM} from './process.js';import {FAULTS,STEPS} from './lessons.js';import {$,h,kpis,legend,METR,change} from './ui.js';import {transfer} from './proc.js';import {procScene,procLabels,CAMS} from './flow.js';
let app,F,o,done=false,n=0,win=0,last=-1;const bag=[];
const pick=a=>a[Math.floor(Math.random()*a.length)],shuffle=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
export function options(f,rand=shuffle){const cl=new Set([f.cls]),out=[f];for(const g of rand(FAULTS))if(out.length<4&&!cl.has(g.cls)&&g.key!=f.key){cl.add(g.cls);out.push(g)}return rand(out)}
export function init(a){app=a;legend($('#flg'),[['var(--cur)','实测'],['var(--nom)','目标',1]]);table();next()}
export function next(k){if(!bag.length)bag.push(...shuffle(FAULTS.map((_,i)=>i)));let i=k??bag.pop();if(i==last&&k===undefined&&bag.length)i=bag.pop();last=i;F=FAULTS[i];done=false;const st=STEPS.find(s=>s.key==F.key).knob.step,v=Math.round((F.v[0]+Math.random()*(F.v[1]-F.v[0]))/st)*st;o=run({[F.key]:v});
 kpis($('#fkpi'),o,nominal);plot();$('#frev').hidden=true;score();const q=$('#fq');q.innerHTML='';q.append(h('p',{class:'q'},'最可能是哪一道？'));const row=h('div',{class:'opts'});q.append(row);
 for(const f of options(F))row.append(h('button',{onclick:e=>ans(f,e.target,row)},f.name))}
function plot(){transfer($('#fc1'),o,nominal,false,.42);transfer($('#fc2'),o,nominal,true,.42)}
function ans(f,b,row){if(done)return;done=true;n++;const ok=f==F;if(ok)win++;[...row.children].forEach(x=>{x.disabled=true;if(x.textContent==F.name)x.classList.add('ok');else if(x==b)x.classList.add('no')});score();
 const s=STEPS.find(s=>s.key==F.key),[nm,v,u]=s.size(o.s),[,v0]=s.size(nominal.s),z=x=>x>=100?x.toFixed(0):x.toFixed(x<2?2:1);$('#fq').append(h('p',{class:'ans',html:(ok?'<b class="g">找对了。</b>':`<b class="r">没找对。</b>答案是“${F.name}”。`)+F.tell}),h('button',{class:'pri',onclick:()=>{next();$('#p-fault').scrollIntoView({behavior:'smooth'})}},'下一颗 →'));
 $('#frev').hidden=false;$('#fexp').innerHTML=`<h2>切开看：${nm} ${z(v)} ${u}，目标 ${z(v0)} ${u}</h2><p>${s.why}</p>`;$('#fexp').append(h('button',{onclick:()=>{location.hash='process';app.go('process',STEPS.indexOf(s)+1)}},'回到这道工序'));app.mount()}
const score=()=>$('#fscore').textContent=n?`${win} / ${n} 找对`:'';
export function scene(cam){if(!app||app.page!='fault'||!app.stage.ok||!done)return;const k=STEPS.findIndex(s=>s.key==F.key)+1,c=procScene(k,1,o.s);c.S.OUTL=k<=6?1:0;app.stage.set(c.S,c.env);app.stage.setLabels(procLabels(k,1,o.s));if(cam)app.stage.view(CAMS[k],true);app.step=k}
export const resize=plot;
export function tick(t){app.parts.proc(done?STEPS.findIndex(s=>s.key==F.key)+1:0,1,o.s,t/1e3)}
function table(){$('#ftab').innerHTML='<tr><th>故障</th>'+METR.map(m=>`<th>${m[1].replace('漏压影响 ','').replace('关断斜率 ','')}</th>`).join('')+'</tr>'+FAULTS.map(f=>{const r=run({[f.key]:(f.v[0]+f.v[1])/2});return `<tr><td>${f.name}</td>`+METR.map(([k])=>{const c=change(k,r,nominal);return `<td class="${c.d>0?'u':c.d<0?'d':'z'}">${c.t}</td>`}).join('')+'</tr>'}).join('')}
export const hooks={next,answer(){const b=[...document.querySelectorAll('#fq .opts button')].find(b=>b.textContent==F.name);b.click()},get F(){return F}};
