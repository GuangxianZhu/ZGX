// node test/test_model.mjs：模型连续性、工艺方向、文案数字、故障指纹、良率
import {FinFET} from '../src/model.js';import {run,nominal as n,NOM,structure} from '../src/process.js';import {STEPS,FAULTS,SRC} from '../src/lessons.js';import {change} from '../src/ui.js';import {options} from '../src/fault.js';import {wafer,yieldOf,SENS,TOOLS,dies} from '../src/wafer.js';import {GUIDE} from '../src/device.js';import {procScene} from '../src/flow.js';import {KEYS} from '../src/shader.js';
let bad=0,cnt=0;const ok=(c,m)=>{cnt++;if(!c){bad++;console.log('✗',m)}},near=(a,b,t,m)=>ok(Math.abs(a/b-1)<=t,`${m}：${a.toPrecision(4)}，应约 ${b}`);
// 1 模型：无异常值，电流随栅压、漏压单调
let mono=0,inf=0;for(const L of [14,24,80])for(const W of [4,8,20])for(const EOT of [.6,2])for(const T of [-40,125])for(const Dit of [0,3e12]){const d=FinFET.setup({L,W,H:34,N:2,EOT,Vth0:.32,T,Dit});for(const f of [v=>FinFET.id(d,v,.8),v=>FinFET.id(d,.7,v)]){let p=-1;for(let v=0;v<=1.001;v+=.05){const I=f(v);if(!isFinite(I))inf++;if(I<p*(1-1e-6))mono++;p=I}}}
ok(!inf,'有非有限值');ok(!mono,'电流不单调');
// 2 标准配方 = 器件页默认尺寸
const s=n.s;ok(s.W==8&&s.H==34&&s.L==24&&Math.abs(s.Leff-24)<1e-6&&Math.abs(s.EOT-.9)<1e-9&&Math.abs(s.Rsd-80)<.01&&Math.abs(s.Vth0-.32)<1e-9,'标准配方尺寸不对');
// 3 每个旋钮全程有限，且旋钮覆盖标准值
for(const st of STEPS){const k=st.knob;ok(NOM[st.key]>=k.min&&NOM[st.key]<=k.max,st.name+' 标准值不在范围内');for(let v=k.min;v<=k.max+1e-9;v+=k.step){const o=run({[st.key]:v});ok(isFinite(o.Ion+o.Ioff+o.SS+o.Vt+o.Ig)&&o.Ion>0,st.name+' '+v+' 异常')}ok(st.ok<st.opts.length&&st.ev.length>1,st.name+' 缺内容');for(const e of st.ev)ok(['公认','资料','推断','假设'].includes(e[0])&&(!e[2]||SRC[e[2]])&&(e[0]!='资料'||e[2]),st.name+' 证据标签')}
// 4 猜题里的数字
let o=run({fin:-20});near(o.s.W,11,.001,'鳍宽');near(o.Ioff/n.Ioff,20,.1,'鳍片漏电倍数');ok(o.Ion>n.Ion&&o.Vt<n.Vt,'鳍片干扰项');
o=run({reveal:30});near(o.s.H,44,.01,'鳍高');near(o.Ioff/n.Ioff,1.33,.05,'鳍高漏电');near(o.Ion/n.Ion,1.27,.05,'鳍高电流');
o=run({litho:15});near(o.s.L,18,.001,'栅长');near(o.Ion/n.Ion,1.2,.03,'栅长电流');near(o.Ioff/n.Ioff,40,.1,'栅长漏电');
o=run({spacer:4});near(o.s.Leff,16,.001,'侧墙有效沟道');ok(o.s.L==24&&o.Ioff/n.Ioff>50,'侧墙漏电');o=run({spacer:13});ok(o.s.Rsd>s.Rsd&&o.Ion<n.Ion,'厚侧墙');
o=run({anneal:970});ok(o.Ion<n.Ion*.85&&o.Ioff<n.Ioff&&o.SS<n.SS&&o.s.Rsd>s.Rsd,'低温退火');o=run({anneal:1090});ok(o.Ioff>50*n.Ioff,'过热退火');
o=run({clean:9});ok(o.Ioff<n.Ioff&&o.Ion<n.Ion,'多洗');o=run({clean:1});ok(o.s.Dit>5*s.Dit&&o.SS>n.SS,'少洗');
o=run({hk:8});ok(o.Ig/n.Ig>100&&o.Ig/n.Ig<999&&o.Ioff<n.Ioff,'薄高 k');near(run({hk:21}).Ig/run({hk:24}).Ig,3.76,.05,'高 k 3 循环漏电');near(structure({...NOM,hk:21}).EOT,.92,.07,'21 循环等效厚度');
o=run({wfm:.5});ok(Math.abs(o.SS-n.SS)<.01&&Math.abs(o.DIBL-n.DIBL)<.01&&o.Ioff/n.Ioff>20&&o.Vt<n.Vt,'TiN');
o=run({qtime:24});ok(Math.abs(o.Vt-n.Vt)<.003&&o.Ion<.8*n.Ion&&Math.abs(o.Ioff/n.Ioff-1)<.01,'接触');
o=run({fga:250});ok(o.SS>n.SS+3&&Math.abs(o.DIBL-n.DIBL)<.01,'氢退火');ok(run({fga:550}).s.Dit>n.s.Dit,'氢退火过热');
// 5 器件页导览
const G=Object.fromEntries(GUIDE.map(g=>[g[0],{L:24,W:8,H:34,N:2,EOT:.9,Vth0:.32,T:25,...g[1]}])),I=p=>FinFET.id(FinFET.setup(p),p.Vg,p.Vd);
ok(I(G.栅缩短)/I(G.关断)>1000,'栅缩短应涨上千倍');ok(I(G.鳍削薄)<I(G.栅缩短)/20,'鳍削薄应救回大半');const hot=I(G.高温)/I(G.关断);ok(hot>30&&hot<100,'高温漏电倍数 '+hot);ok(FinFET.solve(FinFET.setup(G.刚打开),.8,.08).Vdsat>.08&&FinFET.solve(FinFET.setup(G.走平),.8,.8).Vdsat<.8,'工作区');
// 6 综合练习有解
o=run({reveal:30,fin:6});ok(o.Ion>=160e-6&&o.Ioff<=1e-9&&o.Ig<=1e-10,`综合练习示例解 ${o.Ion} ${o.Ioff} ${o.Ig}`);
// 7 故障：指纹方向和选项
const D=(k,r)=>change(k,r,n).d;for(const f of FAULTS)for(const v of f.v){const r=run({[f.key]:v}),g=['Ion','Ioff','SS','DIBL','Ig'].map(k=>D(k,r)),t=f.name+' '+v+' '+g;
 if(f.cls=='sce')ok(g[1]>0&&g[2]>0&&g[3]>0,t);if(f.cls=='long')ok(g[0]<0&&g[1]<0&&g[3]<0,t);if(f.cls=='h')ok(g[0]!=0&&g[0]==g[1]&&g[2]==0,t);if(f.cls=='wf')ok(g[1]!=0&&g[2]==0&&g[3]==0,t);if(f.cls=='r')ok(g[0]<0&&!g[1]&&!g[2]&&!g[3],t);if(f.cls=='dit')ok(g[2]>0&&g[3]==0,t);if(f.cls=='eot')ok(g[0]<0&&g[2]>0&&g[3]>0,t);if(f.cls=='ig')ok(g[4]>0&&g[2]<=0,t)}
for(let i=0;i<200;i++)for(const f of FAULTS){const a=options(f);if(a.length!=4||!a.includes(f)||new Set(a.map(x=>x.cls)).size!=4||a.filter(x=>x.key==f.key).length!=1){ok(0,'选项重复 '+a.map(x=>x.name));i=999}}
// 8 晶圆
const y=(t,e,sh)=>yieldOf(wafer({tool:t,edge:e,shift:sh,noise:1}));ok(dies.length>200,'晶粒数');ok(y('fin',0,0)>.93,'均匀时良率 '+y('fin',0,0));
for(const t in TOOLS){const a=y(t,1,0);let b=0;for(let k=0;k<=1;k+=.05)b=Math.max(b,y(t,1,k));console.log(TOOLS[t][0],'不均匀',a.toFixed(2),'补偿后最好',b.toFixed(2));ok(a<.93,t+' 不均匀应掉良率');ok(b>a+.01,t+' 补偿应有用')}
ok(wafer({tool:'fin',edge:1,shift:0,noise:0}).filter(d=>d.st==1).length>20,'边缘应漏电超标');ok(SENS[0][0].startsWith('TiN')&&SENS.at(-1)[0].startsWith('鳍高'),'敏感度排序 '+SENS);
// 9 三维参数都是有限数
for(let k=0;k<=11;k++)for(let u=0;u<=1.001;u+=.1){const c=procScene(k,Math.min(1,u),n.s);ok(KEYS.every(q=>isFinite(c.S[q])),`场景参数 ${k} ${u} `+KEYS.filter(q=>!isFinite(c.S[q])))}
console.log(bad?`${bad} 项不通过`:`全部通过（${cnt} 项）`);process.exit(bad?1:0);
