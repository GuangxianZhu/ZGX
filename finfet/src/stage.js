// WebGL2 舞台：场景步进 → 逐帧累积（抗锯齿、面光源软影、景深）→ 粒子 → 泛光 → 调色
import {KEYS,VS,SCENE,COPY,DOWN,FINAL,PVS,PFS} from './shader.js';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const KEY=norm([.74,.80,.30]),SAMPLES=36;
export class Stage{
  constructor(host,{manual=false}={}){
    this.host=host;this.manual=manual;this.ok=false;
    const cv=this.cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');
    const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:manual});
    if(!gl)return;
    this.half=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
    if(!this.half)return;
    gl.getExtension('OES_texture_float_linear');this.par=gl.getExtension('KHR_parallel_shader_compile');
    host.prepend(cv);
    this.S=Object.fromEntries(KEYS.map(k=>[k,0]));this.env={grid:[0,0,0,0],bMin:[-60,-60,-60],bMax:[60,80,60],Z0:0,floorY:-90,Q:new Float32Array(17),thru:.4};
    this.cam={az:.9,el:.5,r:400,t:[0,0,0]};this.goal={az:.9,el:.5,r:400,t:[0,0,0]};this.n=0;this.moving=0;this.scale=.7;this.full=1;this.parts=null;this.labels=[];this.vis=true;this.dt=16;
    this.compile();this.bind();
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ready=false});
    cv.addEventListener('webglcontextrestored',()=>{this.tex=null;this.compile();this.dirty()});
    new ResizeObserver(()=>this.dirty()).observe(host);
    new IntersectionObserver(e=>this.vis=e[0].isIntersecting).observe(host);
    this.ok=true;
  }
  compile(){
    const gl=this.gl,mk=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p['s'+t]=h}
      gl.linkProgram(p);return p};
    this.P={scene:mk(VS,SCENE),copy:mk(VS,COPY),down:mk(VS,DOWN),fin:mk(VS,FINAL),pt:mk(PVS,PFS)};this.ready=false;
    this.quad=gl.createVertexArray();gl.bindVertexArray(this.quad);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    for(const k of ['scene','copy','down','fin'])gl.bindAttribLocation(this.P[k],0,'a');
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.pva=gl.createVertexArray();gl.bindVertexArray(this.pva);this.pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bindVertexArray(null);
  }
  poll(){ // 着色器后台编译，编完再画，不卡页面
    const gl=this.gl;if(this.ready)return true;
    if(this.par&&!this.manual)for(const p of Object.values(this.P))if(!gl.getProgramParameter(p,this.par.COMPLETION_STATUS_KHR))return false;
    this.U={};for(const [k,p] of Object.entries(this.P)){if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.error(k,gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER]),gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER]),gl.getProgramInfoLog(p));this.failed=true;return false}
      const u=this.U[k]={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');u[nm]=gl.getUniformLocation(p,a.name)}}
    this.quadLoc=['scene','copy','down','fin'].map(k=>gl.getAttribLocation(this.P[k],'a'));
    gl.bindVertexArray(this.quad);for(const l of new Set(this.quadLoc)){gl.enableVertexAttribArray(l);gl.bindBuffer(gl.ARRAY_BUFFER,this.quadBuf??(this.quadBuf=this.mkQuad()));gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0)}
    gl.bindVertexArray(this.pva);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);for(const [nm,o] of [['p',0],['c',16]]){const l=gl.getAttribLocation(this.P.pt,nm);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,o)}
    gl.bindVertexArray(null);this.ready=true;this.host.classList.add('ready');return true;
  }
  mkQuad(){const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);return b}
  bind(){
    const el=this.cv,ps=new Map();let pinch=0;
    const zoom=k=>{this.goal.r=Math.min(this.rMax||900,Math.max(60,this.goal.r*k));this.user=true};
    el.addEventListener('pointerdown',e=>{ps.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(e.pointerType=='mouse')el.setPointerCapture(e.pointerId)});
    el.addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];ps.set(e.pointerId,[e.clientX,e.clientY]);
      if(ps.size==2){const [a,b]=[...ps.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d}
      else{this.goal.az=this.goal.az-dx*.0075;this.goal.el=Math.min(1.45,Math.max(-.02,this.goal.el+dy*.006));this.user=true}});
    for(const t of ['pointerup','pointercancel','pointerleave'])el.addEventListener(t,e=>{ps.delete(e.pointerId);pinch=0});
    el.addEventListener('wheel',e=>{if(!e.ctrlKey&&!this.wheelOn)return;e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
    el.addEventListener('click',()=>this.wheelOn=true);el.addEventListener('mouseleave',()=>this.wheelOn=false);
  }
  zoom(k){this.goal.r=Math.min(900,Math.max(60,this.goal.r*k));this.user=true}
  view(c,snap){Object.assign(this.goal,{az:c.az,el:c.el,r:c.r,t:[...c.t]});this.user=false;while(this.goal.az-this.cam.az>Math.PI)this.cam.az+=2*Math.PI;while(this.goal.az-this.cam.az<-Math.PI)this.cam.az-=2*Math.PI;if(snap){this.cam={...this.goal,t:[...c.t]};this.dirty()}}
  set(S,env){for(const k in S)this.S[k]=S[k];Object.assign(this.env,env);this.dirty()}
  dirty(){this.n=0;this.moving=8}
  basis(){const {az,el,r,t}=this.cam,asp=this.w/this.h,fit=Math.max(1,1.35/asp);const f=[-Math.sin(az)*Math.cos(el),-Math.sin(el),-Math.cos(az)*Math.cos(el)],R=norm(cross(f,[0,1,0])),U=cross(R,f);
    return {F:f,R,U,P:t.map((v,i)=>v-f[i]*r*fit),r:r*fit,tan:Math.tan(.24)}}
  project(p,b=this.B){const v=sub(p,b.P),z=dot(v,b.F),W=this.host.clientWidth,H=this.host.clientHeight;return [W/2+dot(v,b.R)/(z*b.tan)*H/2,H/2-dot(v,b.U)/(z*b.tan)*H/2,z]}
  targets(w,h){
    const gl=this.gl;if(this.tex&&this.tex.w==w&&this.tex.h==h)return;
    if(this.tex)for(const k of ['cur','acc','hdr','b1','b2','c1','c2']){gl.deleteTexture(this.tex[k].t);gl.deleteFramebuffer(this.tex[k].f)}
    const mk=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h}};
    const q=n=>Math.max(2,Math.round(n));this.tex={w,h,cur:mk(w,h),acc:mk(w,h),hdr:mk(w,h),b1:mk(q(w/4),q(h/4)),b2:mk(q(w/4),q(h/4)),c1:mk(q(w/12),q(h/12)),c2:mk(q(w/12),q(h/12))};this.n=0;
  }
  pass(P,dst,tex=[]){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:this.cv.width,dst?dst.h:this.cv.height);gl.useProgram(this.P[P]);
    tex.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(this.U[P]['abc'[i]],i)})}
  tri(){const gl=this.gl;gl.bindVertexArray(this.quad);gl.drawArrays(gl.TRIANGLES,0,3)}
  sample(i){
    const gl=this.gl,u=this.U.scene,T=this.tex,b=this.B,e=this.env,still=i>0;this.pass('scene',T.cur);
    gl.uniform1fv(u.S,KEYS.map(k=>this.S[k]));gl.uniform3fv(u.camP,b.P);gl.uniform3fv(u.camR,b.R);gl.uniform3fv(u.camU,b.U);gl.uniform3fv(u.camF,b.F);
    gl.uniform3fv(u.bMin,e.bMin);gl.uniform3fv(u.bMax,e.bMax);gl.uniform4fv(u.grid,e.grid);gl.uniform2f(u.res,T.w,T.h);gl.uniform1f(u.tanF,b.tan);gl.uniform1f(u.focus,b.r);gl.uniform1f(u.Z0,e.Z0);gl.uniform1f(u.floorY,e.floorY);gl.uniform1fv(u.Q,e.Q);
    const a=halton(i,2)*6.2832,r=Math.sqrt(halton(i,3)),A=norm(cross(KEY,[0,1,0])),B=cross(KEY,A),s=still?.10*r:0;
    gl.uniform3fv(u.keyL,norm(KEY.map((v,k)=>v+A[k]*Math.cos(a)*s*1.6+B[k]*Math.sin(a)*s)));gl.uniform1f(u.soft,still?34:9);
    gl.uniform2f(u.jit,still?halton(i,5)-.5:0,still?halton(i,7)-.5:0);const L=still?b.r*.0022*Math.sqrt(halton(i,11)):0,q=halton(i,13)*6.2832;gl.uniform2f(u.lens,Math.cos(q)*L,Math.sin(q)*L);
    gl.disable(gl.BLEND);this.tri();
    this.pass('copy',T.acc,[T.cur]);if(i>0){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA,gl.ZERO,gl.ONE);gl.blendColor(0,0,0,1/(i+1))}this.tri();gl.disable(gl.BLEND);
  }
  present(){
    const gl=this.gl,T=this.tex,b=this.B;this.pass('copy',T.hdr,[T.acc]);this.tri();
    if(this.parts&&this.parts.n){gl.useProgram(this.P.pt);const u=this.U.pt;gl.uniform3fv(u.camP,b.P);gl.uniform3fv(u.camR,b.R);gl.uniform3fv(u.camU,b.U);gl.uniform3fv(u.camF,b.F);gl.uniform2f(u.res,T.w,T.h);gl.uniform1f(u.tanF,b.tan);gl.uniform1f(u.thru,this.env.thru);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T.acc.t);gl.uniform1i(u.dep,0);gl.bindVertexArray(this.pva);gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bufferData(gl.ARRAY_BUFFER,this.parts.data,gl.DYNAMIC_DRAW);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,this.parts.n);gl.disable(gl.BLEND)}
    const blur=(src,a,c,th)=>{this.pass('down',a,[src]);gl.uniform2f(this.U.down.d,1.4/a.w,0);gl.uniform1f(this.U.down.th,th);this.tri();this.pass('down',c,[a]);gl.uniform2f(this.U.down.d,0,1.4/a.h);gl.uniform1f(this.U.down.th,0);this.tri()};
    blur(T.hdr,T.b1,T.b2,1.05);blur(T.b2,T.c1,T.c2,0);
    this.pass('fin',null,[T.hdr,T.b2,T.c2]);gl.uniform1f(this.U.fin.expo,1.12);this.tri();
  }
  size(s){const W=this.host.clientWidth,H=this.host.clientHeight,d=Math.min(2,devicePixelRatio||1),cap=Math.min(1,Math.sqrt(1.5e6/(W*H*d*d)));this.w=W;this.h=H;
    const w=Math.max(2,Math.round(W*d*cap)),h=Math.max(2,Math.round(H*d*cap));if(this.cv.width!=w||this.cv.height!=h){this.cv.width=w;this.cv.height=h}
    this.targets(Math.max(2,Math.round(w*s)),Math.max(2,Math.round(h*s)))}
  tick(now){ // 每帧由页面调用
    if(!this.ok||this.manual||!this.vis||!this.host.clientWidth||!this.poll())return false;
    const dt=Math.min(100,now-(this.last||now-16));this.last=now;this.dt+=(dt-this.dt)*.12;
    const k=1-Math.exp(-dt/170),c=this.cam,g=this.goal;let m=0;
    for(const q of ['az','el','r']){const d=(g[q]-c[q])*k;c[q]+=d;m+=Math.abs(d)/(q=='r'?200:1)}c.t=c.t.map((v,i)=>{const d=(g.t[i]-v)*k;m+=Math.abs(d)/200;return v+d});
    if(m>2e-4)this.dirty();
    const move=this.moving>0;if(move){this.moving--;if(this.dt>30)this.scale=Math.max(.34,this.scale*.96);else if(this.dt<19)this.scale=Math.min(1,this.scale*1.015)}
    else if(this.n>2&&this.n<SAMPLES&&this.dt>60)this.full=Math.max(.5,this.full*.94);
    this.size(move?Math.min(this.scale,this.full):this.full);this.B=this.basis();
    const pn=this.parts?this.parts.n:0;if(!move&&this.n>=SAMPLES&&!pn&&!this.lp)return true;this.lp=pn; // 画面静止就不再耗电
    if(move||this.n==0){this.sample(0);this.n=1}else if(this.n<SAMPLES)this.sample(this.n++);
    this.present();this.place();return true;
  }
  shot(n=1){if(!this.poll())return false;this.cam={...this.goal,t:[...this.goal.t]};this.size(1);this.B=this.basis();for(let i=0;i<n;i++)this.sample(i);this.present();this.place();return true}
  setLabels(a){for(const l of this.labels){l.el.remove();l.ln.remove()}
    this.labels=a.map(o=>{const el=document.createElement('div'),ln=document.createElement('div');el.className='tag'+(o.dim?' dim':'');el.innerHTML=o.t;ln.className='leader';if(o.c)for(const e of [el,ln])e.style.setProperty('--ac',o.c);this.host.append(ln,el);return {...o,el,ln}});this.B&&this.place()}
  place(){
    const W=this.host.clientWidth,H=this.host.clientHeight,s=Math.min(1,W/720),L=this.labels.map(l=>{const [x,y,z]=this.project(l.p);return {l,x,y,z,tx:x+l.d[0]*s,ty:y+l.d[1]*s,w:l.el.offsetWidth,h:l.el.offsetHeight}});
    for(const a of L){a.tx=Math.min(W-a.w/2-(a.ty<112?56:6),Math.max(a.w/2+6,a.tx));a.ty=Math.min(H-(this.padB||10)-a.h/2,Math.max(a.h/2+(this.padT||8),a.ty))}
    for(let k=0;k<4;k++)for(const a of L)for(const b of L)if(a!==b&&Math.abs(a.tx-b.tx)<(a.w+b.w)/2+4&&Math.abs(a.ty-b.ty)<(a.h+b.h)/2+3){const p=((a.h+b.h)/2+3-Math.abs(a.ty-b.ty))/2,g=a.ty<b.ty?1:-1;a.ty-=p*g;b.ty+=p*g}
    for(const a of L){const vis=a.x>-20&&a.x<W+20&&a.y>-20&&a.y<H+20&&a.z>0;a.l.el.style.opacity=a.l.ln.style.opacity=vis?1:0;a.l.el.style.transform=`translate(${a.tx}px,${a.ty}px) translate(-50%,-50%)`;
      const dx=a.x-a.tx,dy=a.y-a.ty,l=Math.hypot(dx,dy)||1,k=Math.min(1,Math.min(a.w/2/Math.abs(dx||1e-6),a.h/2/Math.abs(dy||1e-6)));a.l.ln.style.width=l*(1-k)+'px';a.l.ln.style.transform=`translate(${a.tx+dx*k}px,${a.ty+dy*k}px) rotate(${Math.atan2(dy,dx)}rad)`}
  }
}
