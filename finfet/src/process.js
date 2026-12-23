// 设备参数 → 结构尺寸 → 电学特性。页面、自检都只从这里取数。
import {FinFET} from './model.js';
export const NOM={fin:0,reveal:0,litho:0,spacer:8,anneal:1050,clean:4,hk:20,wfm:1.5,qtime:2,fga:400};
export const VDD=.8,N=2,CPP=90,TOP=34;
const KB=8.617e-5;
export function structure(r){
  const loss=.25*r.clean;                                  // 每次清洗每侧吃掉 0.25 nm
  const W0=10-.15*r.fin,W=Math.max(3,W0-2*loss);           // 横向刻蚀 → 鳍宽
  const H=TOP*(1+r.reveal/100)-(loss-1);                   // 回刻深度 → 鳍高
  const L=24-.4*r.litho;                                   // 曝光剂量 → 栅长
  const diff=8*Math.exp(3.5/(2*KB)*(1/1323-1/(r.anneal+273))); // 掺杂横向扩散，激活能 3.5 eV
  const ov=diff-r.spacer,Leff=Math.max(8,L-2*ov*(ov>0?1:.6));
  const act=1/(1+Math.exp(-(r.anneal-1000)/25));
  const Rext=30*r.spacer/8,Repi=20*.8808/act,rho=2.5e-9*(1+r.qtime/2),Rc=30*rho/5e-9;
  const tHK=.1*r.hk,EOT=.51+tHK*3.9/20;
  const d=r.fga-400,Dit=1e11*10**((d<0?1.3:1)*(d/150)**2)+3e12*Math.exp(-r.clean/.8);
  return {W0,W,H,L,Leff,spacer:r.spacer,diff,Rext,Repi,Rc,rho,Rsd:Rext+Repi+Rc,tHK,EOT,tTiN:r.wfm,Vth0:.32+.1*(r.wfm-1.5),Dit,loss,N,T:25};
}
export function electrical(s){
  const d=FinFET.setup(s),Ion=FinFET.id(d,VDD,VDD),Ioff=FinFET.id(d,0,VDD);
  const J=.2*10**(-.19*(s.tHK*10-21)),Ig=J*d.Weff*s.L*1e-9*1e4;        // A/cm² × 面积
  return {d,Ion,Ioff,Ig,Vt:FinFET.vth(d,VDD),SS:d.SS,DIBL:d.DIBL};
}
export const run=r=>{const s=structure({...NOM,...r});return {s,...electrical(s)}};
export const nominal=run({});
