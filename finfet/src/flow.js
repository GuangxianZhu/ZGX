// 把“第几道工序、做到几成、尺寸多少”翻译成三维场景参数、机位、标注、粒子
import {TOP,nominal} from './process.js';
const GT=TOP+46,FB=-58,NONE=-60,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const TIL=.51,TAL=3;
// step：0=刚做完光刻掩模，1..10=十道工序；u：0..1 这道工序的进度
export function procScene(step,u,s){
  const yo=TOP-s.H,yN=TOP-nominal.s.H,d=k=>step>k?1:step==k?u:0,a=d(1),b=d(2),c=d(3),e=d(4),f=d(5),g=d(6),h=d(7),i=d(8),j=d(9),k=d(10);
  const W0=s.W0-0,S={
    W:mix(W0,s.W,sm(.72,1,g)),TAP:.045,TRY:mix(TOP,FB,sm(.12,1,a)),MKY:b>0?mix(TOP+18,TOP,sm(.4,.55,b)):TOP+18,
    OXY:b<=0?NONE-40:b<.4?mix(FB,TOP+18,sm(0,.4,b)):b<.55?mix(TOP+18,TOP,sm(.4,.55,b)):mix(TOP,yo,sm(.58,1,b)),
    PIN:c<=0?NONE:g>0?mix(GT,yo-1,sm(.36,.72,g)):mix(yo,GT,sm(0,.35,c)),POUT:c<=0||c>=1?NONE:c<.35?mix(yo,GT,sm(0,.35,c)):mix(GT,yo-1,sm(.52,1,c)),
    GMY:c<=.35?GT:mix(mix(GT,GT+12,sm(.35,.5,c)),GT,sm(.25,.36,g)),SPT:mix(0,s.spacer,sm(.05,.95,e)),SPR:e>0?s.spacer:0,
    SDY:mix(TOP,yo-3,sm(0,.35,f)),EPI:sm(.35,.82,f),DIFF:s.diff*sm(.8,1,f),HOT:f>.78&&f<1?Math.sin((f-.78)/.22*Math.PI):k>0&&k<1?.35*Math.sin(k*Math.PI):0,
    ILDY:g<=0?NONE:g<.25?mix(yo,GT+12,sm(0,.25,g)):mix(GT+12,GT,sm(.25,.36,g)),ILDZ:-30,TIL,THK:s.tHK,TTIN:s.tTiN,
    TS:h<=0?0:i<=0?mix(0,TIL+s.tHK,sm(.05,.95,h)):TIL+s.tHK+(i<.25?mix(0,s.tTiN,i/.25):i<.45?s.tTiN+mix(0,TAL,(i-.25)/.2):s.tTiN+TAL+mix(0,26,sm(.45,.82,i))),
    CAP:0,CTY:j<=0?GT+90:mix(GT+1,TOP+2,sm(0,.4,j)),CTM:0,LG:s.L,YO:yo,CUTX:1e3,ELEC:0,SURF:0,RESID:j>.4?cl((s.rho/5e-9-1)*.45,0,2.6):0,
    OUTL:0,NW:step==1?nominal.s.W0:step==6?nominal.s.W:-1,NL:step==3||step==4?nominal.s.L:-999,NSP:step==4?nominal.s.spacer:0,NYO:step==2&&u>=1?yN:-200};
  S.CAP=h<=0||i>=1?0:mix(S.TS,0,sm(.82,1,i));if(S.CAP>9)S.CAP=9;if(i>.82&&S.CAP<.3)S.CAP=0;
  S.CTM=j<=.4?-200:mix(TOP,GT,sm(.4,.85,j));
  const top=b<=0||c<.35&&b<.4?TOP+19:c<=0?TOP+19:GT+13;
  return {S,env:{grid:[-2,0,-2,0],bMin:[-196,-80,-150],bMax:[0,Math.max(top,GT+16),0],Z0:0,floorY:-81,thru:.6}};
}
const C={az:.86,el:.46,r:680,t:[-92,-14,-70]};
export const CAMS=[C,
  {az:1.02,el:.36,r:500,t:[-74,-14,-60]},{az:1.10,el:.30,r:440,t:[-60,-8,-58]},{az:.62,el:.46,r:520,t:[-92,8,-58]},{az:.40,el:.32,r:390,t:[-88,22,-36]},
  {az:.44,el:.36,r:390,t:[-84,18,-34]},{az:1.10,el:.36,r:400,t:[-30,22,-60]},{az:1.33,el:.17,r:88,t:[0,33,-60]},{az:1.30,el:.20,r:150,t:[0,40,-58]},
  {az:.36,el:.36,r:380,t:[-76,30,-34]},{az:1.33,el:.17,r:100,t:[0,30,-60]},{az:.86,el:.46,r:680,t:[-92,-8,-70]}];
const n1=v=>v.toFixed(1),n2=v=>v.toFixed(2),OR='#ffb46b',CY='#7fd6ff',GR='#8df0cf',GD='#ffd27a',WT='#e8eef7';
export function procLabels(step,u,s){
  const yo=TOP-s.H,m=nominal.s,vs=(a,b,un,f=n1)=>Math.abs(a-b)<.005*Math.abs(b)?`${f(a)} ${un}`:`${f(a)} ${un}<small>目标 ${f(b)}</small>`;
  const L=[];const add=(t,p,d,c,dim)=>L.push({t,p,d,c,dim});
  if(step==0){add('硬掩模（挡住刻蚀）',[0,46,-60],[90,-60],GR);add('硅晶圆',[-60,-60,0],[-60,60],CY)}
  if(step==1){add('鳍片宽度 '+vs(s.W0,m.W0,'nm'),[0,14,-60],[110,-90],OR,1);add('硬掩模',[-40,50,-60],[-60,-70],GR);add('硅',[-60,-80,0],[-70,40],CY)}
  if(step==2){add('露出的鳍高 '+vs(s.H,m.H,'nm'),[0,TOP-s.H/2,-60],[120,-100],OR,1);add('隔离氧化层',[0,yo-24,-30],[-150,70],CY)}
  if(step==3){add('栅长 '+vs(s.L,m.L,'nm'),[-90,GT-12,0],[110,-90],OR,1);add('假栅（多晶硅）',[-180,GT-14,0],[-10,-80],'#c9b2f0');add('鳍片',[0,14,-60],[110,60],CY)}
  if(step==4){add('侧墙厚 '+vs(s.spacer,m.spacer,'nm'),[-90+s.L/2+s.spacer/2,GT-22,0],[120,-70],OR,1);add('假栅',[-90,GT-12,0],[-110,-60],'#c9b2f0')}
  if(step==5){add('源漏外延（掺杂硅）',[-45,yo+20,0],[90,90],GR);add('有效沟道 '+vs(s.Leff,m.Leff,'nm'),[-90,TOP-6,0],[-40,-120],OR,1);add('掺杂往栅下扩散 '+vs(s.diff,m.diff,'nm'),[-90+s.L/2+s.spacer-s.diff/2,TOP-15,0],[-150,80],GD,1)}
  if(step==6){add('清洗后的鳍宽 '+vs(s.W,m.W,'nm'),[0,16,-60],[110,-110],OR,1);add('假栅拆走留下的空槽',[-3,GT-8,-90],[60,-60],'#c9b2f0');add('层间介质',[-45,GT-14,-30],[-110,-70],CY)}
  const q=s.W/2;
  if(step==7){add('高 k（HfO₂）'+vs(s.tHK,m.tHK,'nm'),[0,18,-60+q+.51+s.tHK/2],[-130,-70],OR,1);add('界面氧化层 0.5 nm',[0,24,-60+q+.25],[-120,20],WT);add('硅鳍片',[0,14,-60],[120,70],CY)}
  if(step==8){const z=-60+q+.51+s.tHK;add('TiN '+vs(s.tTiN,m.tTiN,'nm'),[0,20,z+s.tTiN/2],[-140,-90],OR,1);add('TiAl 3 nm',[0,8,z+s.tTiN+1.5],[-130,20],'#b9c2ff');add('钨',[0,56,-86],[90,-50],WT);add('高 k',[0,TOP+1.5,-60],[120,-70],GD)}
  if(step==9){add('接触金属',[-45,GT-12,0],[90,-80],WT);add('残留氧化 '+(s.rho/5e-9>1.05?'变厚':'很薄'),[-45,yo+(s.H)*1.02,0],[120,40],'#ff8d80',1);add('源漏外延',[-45,yo+12,0],[-120,90],GR)}
  if(step==10){add('界面缺陷 '+fmtD(s.Dit)+'<small>每 cm²·eV</small>',[0,18,-60+q],[-130,-60],'#ff8d80',1);add('硅鳍片',[0,12,-60],[120,70],CY);add('栅金属',[0,50,-76],[90,-70],WT)}
  if(step==11){add('栅极',[-90,GT,-50],[-70,-80],GD);add('源漏接触',[-45,GT-4,-40],[90,-90],WT);add('鳍片',[0,20,-60],[110,60],CY)}
  return L;
}
const sup=n=>String(n).replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
export const fmtD=v=>{const e=Math.floor(Math.log10(v)+1e-9);return (v/10**e).toFixed(1)+'×10'+sup(e)};

// ---- 粒子 ----
const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
export class Parts{
  constructor(n=900){this.max=n;this.data=new Float32Array(n*8);this.n=0}
  put(x,y,z,s,r,g,b,a){if(this.n>=this.max||a<=.003)return;this.data.set([x,y,z,s,r,g,b,a],this.n++*8)}
  proc(step,u,s,t){
    this.n=0;const e=this.max,yo=TOP-s.H,run=u<1;
    const fall=(n,col,y0,y1,sp,sz,k=1)=>{for(let i=0;i<n;i++){const v=(rnd(i)*1+t*sp*(.7+.6*rnd(i+500)))%1,x=-196+196*rnd(i+1000),z=-150*rnd(i+2000),y=mix(y0,y1,v);for(let j=0;j<3;j++)this.put(x,y+j*3.2,z,sz*(1-j*.22),...col,k*(.9-j*.3)*Math.min(1,v*8,(1-v)*6))}};
    const gas=(n,col,sz,box,k=1)=>{for(let i=0;i<n;i++){const p=(rnd(i)+t*(.05+.05*rnd(i+77)))%1,w=t*(.5+rnd(i+5));this.put(mix(box[0],box[1],rnd(i+31))+Math.sin(w*1.3+i)*3,mix(box[3],box[2],p)+Math.sin(w+i*2)*2,mix(box[4],box[5],rnd(i+91))+Math.cos(w*1.1+i)*3,sz*(.7+.6*rnd(i+3)),...col,k*Math.min(1,p*5,(1-p)*5))}};
    if(!run&&step!=10)return;
    if(step==1&&u>.08)fall(170,[.55,.45,1.5],150,mix(TOP,FB,sm(.12,1,u)),.9,3);
    if(step==2&&u<.42)gas(200,[.35,.75,1.4],3.2,[-196,0,-20,130,-150,0],.8);
    if(step==2&&u>.58)gas(170,[.4,1.1,1.3],2.6,[-196,0,130,yo,-150,0],.7);
    if(step==3&&u<.35)gas(150,[.9,.6,1.4],3,[-196,0,40,150,-150,0],.8);
    if(step==3&&u>.52)fall(170,[.55,.45,1.5],160,mix(GT,yo,sm(.52,1,u)),.9,3);
    if(step==4)gas(170,[1.3,1.1,.7],2.6,[-196,0,yo,140,-150,0],.8);
    if(step==5&&u>.35&&u<.82)gas(190,[.2,1.3,1],2.8,[-196,0,yo,130,-150,0],.9);
    if(step==6&&u>.34)gas(210,[.35,.9,1.5],2.6,[-30,2,140,yo,-150,0],.9);
    if(step==7)gas(240,[1.5,.8,.2],.85,[-1,3,-2,62,-92,-28],1);
    if(step==8&&u<.82)gas(220,[1.1,.95,.7],1.4,[-1,4,-2,90,-105,-15],.9);
    if(step==9&&u<.4)fall(110,[.55,.45,1.5],160,mix(GT,TOP,sm(0,.4,u)),1,2.6);
    if(step==10){ // 红点：界面断键；蓝白点：氢
      const q=s.W/2,per=2*s.H+s.W,yb=yo,n0=70,heal=sm(.25,.9,u),want=Math.round(cl((Math.log10(s.Dit)-10.6)/1.9)*70);
      for(let i=0;i<n0;i++){const v=rnd(i+9)*per;let y,z;if(v<s.H){y=yb+v;z=-q}else if(v<s.H+s.W){y=TOP;z=v-s.H-q}else{y=TOP-(v-s.H-s.W);z=q}
        const stay=i<want,al=stay?1:1-heal;this.put(.4,y,-60+z,.95,2.6,.30,.16,al*(.8+.2*Math.sin(t*3+i)));if(!stay&&heal>.02)this.put(.4,y,-60+z,.7,.5,1.1,1.6,heal*.8)}
      if(run)gas(150,[.6,1.1,1.6],.75,[-.5,2.5,75,-2,-88,-32],.8)}
  }
  device(P,O,q,act,drive,t,dt,view){ // 电子：沿源→漏方向漂移；弱反型时散在鳍里，强反型时贴着三个面
    const n=Math.min(this.max,260*P.N);if(!this.el||this.el.length!=n)this.el=Array.from({length:n},(_,i)=>({x:rnd(i),s:rnd(i+300),j:rnd(i+600),d:rnd(i+800),f:i%P.N}));
    this.n=0;const X1=P.L/2+14,tot=2*X1,W=P.W,H=P.H,per=2*H+W,strong=O.qs/(O.qs+1),z0=-(P.N-1)*30;
    for(let i=0;i<n;i++){const p=this.el[i],X=-X1+p.x*tot,c=Math.min(15,Math.max(0,Math.floor((X/P.L+.5)*16))),v=drive*Math.min(2.5,Math.max(.35,q.v[c]));p.x+=v*dt*.36*Math.min(1.6,40/tot);if(p.x>1){p.x-=1;p.s=rnd(i+t)}
      if(i>=act*n)continue;const jt=drive==0?Math.sin(t*4+p.j*50)*.8:0,s=p.s*per;let y,z,dn;if(s<H){y=s;z=-W/2;dn=[0,1]}else if(s<H+W){y=H;z=s-H-W/2;dn=[-1,0]}else{y=s-H-W;z=W/2;dn=[0,-1]}
      const deep=mix(p.d*W*.5,.2+p.d*1.2,strong);y=Math.max(1,y+(dn[0]?-deep:0));z+=dn[1]*deep;
      this.put(X+jt,TOP-H+y,z0+p.f*60+z,1.7,.35,1.25,1.7,.85*Math.min(1,p.x*9,(1-p.x)*9))}
  }
}
// ---- 成品器件 ----
export function devScene(P,O,Q,view){
  const yo=TOP-P.H,z0=-(P.N-1)*30,zb=Math.max(34,P.N*30+6);
  const S={W:P.W,TAP:.03,TRY:FB,MKY:TOP,OXY:yo,PIN:NONE,POUT:NONE,GMY:GT,SPT:8,SPR:8,SDY:yo-3,EPI:1,DIFF:8,HOT:0,ILDY:NONE,ILDZ:-30,TIL:Math.min(.51,P.EOT*.5),THK:Math.max(.6,(P.EOT-Math.min(.51,P.EOT*.5))*20/3.9),TTIN:1.5,TS:40,CAP:0,CTY:TOP,CTM:GT,LG:P.L,YO:yo,CUTX:view=='cut'?0:1e3,ELEC:1,SURF:O.qs/(O.qs+1),RESID:0,OUTL:0,NW:P.W,NL:P.L,NSP:8,NYO:-200};
  S.THK=Math.min(S.THK,4.5);if(view=='core')S.CUTX=1e3;
  return {S,env:{grid:[0,0,0,P.N-1],bMin:[-78,-70,-zb],bMax:[78,GT+6,view=='core'?-z0:zb],Z0:z0,floorY:-71,Q,thru:view=='solid'?.5:Math.max(5,P.W*.9)}};
}
export const DEVCAM={cut:{az:1.02,el:.40,r:460,t:[4,8,0]},core:{az:.34,el:.22,r:400,t:[0,14,20]},solid:{az:.72,el:.42,r:500,t:[0,6,0]}};
export const devLabels=(P,view)=>[{t:'源极 S',p:[-52,GT-6,view=='core'?(P.N-1)*30:0],d:[-70,-70],c:CY},{t:'栅极 G',p:[view=='cut'?-P.L/4:0,GT,view=='core'?(P.N-1)*30-4:0],d:[0,-74],c:GD},{t:'漏极 D',p:[52,view=='cut'?TOP+12:GT-6,view=='core'?(P.N-1)*30:(P.N-1)*30],d:[90,-80],c:GR}];
