// ===== 电学模型：全部用国际单位，尺寸输入为 nm，温度输入为 ℃ =====
// 可选输入：Leff 有效沟道长（nm，默认等于 L）、Rsd 单侧串联电阻（Ω·µm）、Dit 界面陷阱（1/cm²·eV）
export const FinFET=(()=>{
  const E0=8.854e-12,EOX=3.9,ESI=11.7,KQ=8.617e-5,VSAT=1e5,RSD=80/* 单侧 Ω·µm */,PITCH=60,XDEP=15,PHI=0.2;
  // 解 2q + ln q = v
  function charge(v){ if(v<-30)return Math.exp(v);
    let y=v>1?Math.log(v/2):v; for(let i=0;i<8;i++){const e=2*Math.exp(y);y-=(e+y-v)/(e+1)} return Math.exp(y) }
  function setup(p,planar=false){
    const r=ESI/EOX,{W,H,N,EOT}=p,L=p.Leff??p.L,cox=EOX*E0/(EOT*1e-9),T=p.T+273.15,Ut=KQ*T;
    let lam,body=0,Weff,vq=0;
    if(planar){lam=Math.sqrt(r*EOT*XDEP);body=r*EOT/XDEP;Weff=N*PITCH*1e-9}
    else{const a=r/2*W*EOT*(1+W/(4*r*EOT)),b=r*H*EOT*(1+H/(2*r*EOT));
      lam=1/Math.sqrt(1/a+1/b);vq=0.376/(0.3*W*W);Weff=N*(2*H+W)*1e-9}
    const S=1/(2*Math.cosh(L/(2*lam))),n=(1+body+1.602e-15*(p.Dit||0)/cox)/(1-2*S);
    const vthLong=p.Vth0+vq-6e-4*(T-300);
    return {L:L*1e-9,lam,S,n,Ut,T,Weff,vthLong,vthLin:vthLong-2*PHI*S,Cox:cox,
      mu0:0.030*Math.pow(T/300,-1.3),R:(p.Rsd??RSD)*1e-6/Weff,SS:Math.LN10*Ut*n*1e3,DIBL:S*1e3};
  }
  function intrinsic(d,Vg,Vd){
    const Vp=(Vg-d.vthLin+d.S*Vd)/d.n,qs=charge(Vp/d.Ut);
    const mu=d.mu0/(1+0.35*2*d.n*d.Ut*qs),lc=2*mu*d.Ut/(VSAT*d.L);
    const D=(-(lc+2)+Math.sqrt((lc+2)**2+8*lc*qs))/(2*lc),qsat=qs-D;
    const Vdsat=d.Ut*(2*D+Math.log(qs/qsat)),Ve=Vd/Math.pow(1+Math.pow(Vd/Vdsat,4),.25);
    const qd=charge((Vp-Ve)/d.Ut);
    const clm=1+0.3*d.lam*1e-9/d.L*Math.log(1+(Vd-Ve)/0.2);
    const F=(qs-qd)*(qs+qd+1)/(1+lc*(qs-qd));
    return {I:2*d.n*mu*d.Cox*d.Ut*d.Ut*d.Weff/d.L*F*clm,qs,qd,Vdsat,Vp,lc};
  }
  // 含源漏串联电阻：对电流二分求解
  function solve(d,Vg,Vd){
    if(Vd<=0)return {...intrinsic(d,Vg,0),I:0};
    let hi=intrinsic(d,Vg,Vd).I,lo=0;
    hi=Math.min(hi,Vd/(2*d.R));
    for(let i=0;i<32;i++){const m=(lo+hi)/2;intrinsic(d,Vg-m*d.R,Vd-2*m*d.R).I>m?lo=m:hi=m}
    const I=(lo+hi)/2,o=intrinsic(d,Vg-I*d.R,Vd-2*I*d.R);
    return {...o,I,Vdsat:o.Vdsat+2*I*d.R};
  }
  const id=(d,Vg,Vd)=>solve(d,Vg,Vd).I;
  // 恒流法取阈值：I = 100 nA × Weff / L
  function vth(d,Vd){const Ic=1e-7*d.Weff/d.L;let a=-2,b=2;for(let i=0;i<40;i++){const m=(a+b)/2;id(d,m,Vd)<Ic?a=m:b=m}return (a+b)/2}
  // 沟道内部：由电流连续性求各处电荷 q(x)，再叠加两端电场渗入
  function profile(d,o,x){ // x: 0..1
    const {qs,qd,lc}=o,G=(qs-qd)*(qs+qd+1)/(1+lc*(qs-qd));
    // (qs-q)(qs+q+1) = x·G + lc·G·(qs-q)
    const b=1-lc*G,c=qs*qs+qs-x*G-lc*G*qs;
    const z=Math.sqrt(Math.max(0,b*b+4*c));
    return Math.max(qd,b<0?(z-b)/2:2*c/(b+z)); // 两种写法等价，按符号选数值稳定的一种
  }
  function band(d,o,Vg,Vd,x){
    const l=d.L*1e9/d.lam,s=Math.sinh(l);
    const base=q=>Vg-o.I*d.R-d.vthLong-PHI-2*d.Ut*q; // 相对源极的电势
    const mid=base(profile(d,o,x)),Vs=0,Vdd=Vd;
    return -(mid+(Vs-base(o.qs))*Math.sinh((1-x)*l)/s+(Vdd-base(o.qd))*Math.sinh(x*l)/s);
  }
  return {setup,solve,id,vth,profile,band,PITCH};
})();
