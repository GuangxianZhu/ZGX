// 三维画面：整块结构写成一个有符号距离场，在片元着色器里步进。单位 nm。x 沿电流，y 向上，z 跨鳍片。
export const KEYS=['W','TRY','MKY','OXY','PIN','POUT','GMY','SPT','SDY','EPI','DIFF','ILDY','ILDZ','TS','CAP','CTY','CTM','LG','YO','TIL','THK','TTIN','CUTX','ELEC','SURF','HOT','OUTL','NW','NL','NSP','NYO','SPR','RESID','TAP'];
const defs=KEYS.map((k,i)=>`#define ${k} S[${i}]`).join('\n');
export const VS=`#version 300 es
in vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
export const SCENE=`#version 300 es
precision highp float;precision highp int;
in vec2 uv;out vec4 o;
uniform float S[${KEYS.length}];
${defs}
uniform vec3 camP,camR,camU,camF,bMin,bMax;uniform vec4 grid;uniform vec2 res,jit,lens;uniform vec3 keyL;
uniform float tanF,focus,soft,Q[17],Z0,floorY;
#define TOP 34.
#define GT 80.
#define CW 11.
float rnd(float a,float b,float r){return length(max(vec2(a,b)+r,0.))+min(max(a,b)+r,0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float box(vec3 p,vec3 a,vec3 b){vec3 c=(a+b)*.5,h=(b-a)*.5-.8;vec3 q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.8;}
float EXTR=0.;
void cell(vec3 p,out float z,out float ax){
 z=abs(p.z-Z0-60.*clamp(floor((p.z-Z0)/60.+.5),grid.z,grid.w));
 ax=abs(p.x-90.*clamp(floor(p.x/90.+.5),grid.x,grid.y));}
float fin(float z,float y){return rnd(z-W*.5-max(0.,TOP-y)*TAP,y-TOP,min(2.6,W*.34));}
float oxide(float z,float y){return y-OXY-1.6*exp(-max(z-W*.5,0.)/4.);}
float epiD(float z,float y,float ax,float xr){
 float h=TOP-YO,yc=YO+h*.56,e=EPI;vec2 q=abs(vec2(z,y-yc));
 float r=(h*.5+3.)*.8*e+W*.2,d=q.x*.62+q.y*.785-r;d=max(d,q.x-(W*.5+12.)*e);d=max(d,q.y-(h*.5+1.5)*mix(.8,1.,e));
 d=min(d,max(z-W*.5,max(YO-4.-y,y-yc-h*.45*e)));
 return max(d-.4,xr+EXTR-ax);}
float map(vec3 p){EXTR=CUTX<500.&&p.x>0.?9.:0.;
 float z,ax;cell(p,z,ax);float y=p.y,lh=LG*.5,xr=lh+SPR,gc=p.x-CUTX;
 float f=fin(z,y);
 float d=smin(max(f,min(ax-xr-EXTR,y-SDY)),y-TRY,5.);
 if(MKY>TOP+.05)d=min(d,max(rnd(z-W*.5,y-MKY,1.5),TOP-.6-y));
 float ox=oxide(z,y);d=min(d,ox);
 d=min(d,y-POUT);
 if(PIN>YO+.2)d=min(d,max(max(ax-lh,y-PIN),gc));
 if(GMY>GT+.05)d=min(d,max(rnd(ax-lh,y-GMY,1.5),GT-.5-y));
 if(SPT>.05){float t=GT+max(0.,GMY-GT)*.6;d=min(d,max(max(rnd(ax-lh-SPT,y-t,min(SPT*.6,4.)),lh-ax),gc));}
 if(TS>.02){float g=min(min(f,ox),lh-ax);d=min(d,max(max(max(ax-lh,y-GT),g-TS),gc));}
 if(EPI>.01)d=min(d,epiD(z,y,ax,xr));
 float cx=abs(ax-45.)-CW;
 if(ILDY>YO+.2){float i=max(max(y-ILDY,xr-ax),p.z-ILDZ);i=max(i,-max(cx,CTY-y));d=min(d,i);}
 if(CTM>CTY+.1){float c=max(rnd(cx,y-CTM,.8),YO+(TOP-YO)*.55-y);if(CUTX<500.)c=max(c,min(p.x,max(y-TOP-11.,z-W*.5-5.)));d=min(d,c);}
 if(CAP>.02)d=min(d,max(max(y-GT-CAP,GT-.6-y),min(p.z-ILDZ,ax-xr)));
 return max(d,box(p,bMin,bMax));}
// 材料编号：0 硅 1 硬掩模 2 隔离氧化层 3 假栅多晶硅 4 侧墙 5 外延 6 层间介质 7 界面层 8 高k 9 TiN 10 TiAl 11 钨 12 接触金属 13 残留氧化 14 地面
int mat(vec3 p){EXTR=CUTX<500.&&p.x>0.?9.:0.;
 float z,ax;cell(p,z,ax);float y=p.y,lh=LG*.5,xr=lh+SPR,e=.06;
 float f=fin(z,y);
 if(EPI>.01&&epiD(z,y,ax,xr)<e&&y>SDY-.5){if(CTM>CTY+.1&&abs(ax-45.)<CW&&RESID>0.&&epiD(z,y,ax,xr)>-RESID&&y>YO+(TOP-YO)*.5)return 13;return 5;}
 if(smin(max(f,min(ax-xr-EXTR,y-SDY)),y-TRY,5.)<e)return 0;
 if(MKY>TOP+.05&&z<W*.5+e&&y>TOP-1.&&y<MKY+e)return 1;
 float ox=oxide(z,y);if(ox<e)return 2;
 if(CTM>CTY+.1&&abs(ax-45.)-CW<e&&y<CTM+e)return abs(ax-45.)>CW-1.6?9:12;
 float g=-1.;
 if(TS>.02&&ax<lh+e&&y<GT+e)g=min(min(f,ox),lh-ax);
 else if(CAP>.02&&y>GT-.2)g=y-GT;
 if(g>-.5){if(g<TIL&&(f<TIL+.01))return 7;float a=TIL;if(g<a+THK)return 8;a+=THK;if(g<a+TTIN)return 9;a+=TTIN;if(g<a+3.)return 10;return 11;}
 if(ax<lh+e&&y>GT)return 1;if(ax<lh+e&&(y<PIN+.4||SPT<.05))return 3;
 if(SPT>.05&&ax<lh+SPT+e&&y<GT+max(0.,GMY-GT)*.6+e)return 4;
 if(y<POUT+e&&POUT>YO+.2)return 3;
 return 6;}
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float h=h1(vec3(i+g,3.7));vec2 c=g+vec2(h,h1(vec3(i+g,8.1)))-f;float d=dot(c,c);if(d<a){b=a;a=d;id=h;}else b=min(b,d);}return .84+.26*id-.16*smoothstep(.10,.0,sqrt(b)-sqrt(a));}
vec3 env(vec3 d,float r){ // 影棚：顶部大柔光箱、左侧灯条、右后轮廓灯
 float s=.05+r*.55;vec3 c=mix(vec3(.028,.034,.045),vec3(.10,.125,.16),smoothstep(-.5,.9,d.y));
 vec2 t=d.xz/max(d.y,.05);float top=smoothstep(-s,s,d.y-.25)*smoothstep(.85+s,.85-s,abs(t.x+.15))*smoothstep(.55+s,.55-s,abs(t.y-.1));
 c+=vec3(1.75,1.7,1.6)*top/(1.+r*1.6);
 vec3 l=normalize(vec3(.35,.12,.93));float a=dot(d,l);c+=vec3(1.0,1.25,1.7)*smoothstep(.86-s*.7,.95+s*.3,a)*smoothstep(.34+s,.10,abs(d.x-.35))*.85;
 vec3 k=normalize(vec3(-.75,.28,-.6));c+=vec3(1.9,1.25,.75)*smoothstep(.80-s*.8,.97,dot(d,k));
 vec3 m=normalize(vec3(.95,.25,-.1));c+=vec3(.34,.42,.56)*smoothstep(.80-s*.8,.99,dot(d,m));
 return c;}
vec2 hitBox(vec3 ro,vec3 rd){vec3 i=1./rd,a=(bMin-1.-ro)*i,b=(bMax+1.-ro)*i,l=min(a,b),h=max(a,b);return vec2(max(max(l.x,l.y),l.z),min(min(h.x,h.y),h.z));}
float march(vec3 ro,vec3 rd,int n,float eps){vec2 b=hitBox(ro,rd);if(b.x>b.y||b.y<0.)return -1.;float t=max(b.x,0.);
 for(int i=0;i<n;i++){float d=map(ro+rd*t);if(d<eps*(1.+t*.0008))return t;t+=d*.86;if(t>b.y)return -1.;}return t;}
float shadow(vec3 ro,vec3 rd){vec2 b=hitBox(ro,rd);if(b.x>b.y||b.y<0.)return 1.;float t=max(b.x,.6),r=1.;
 for(int i=0;i<44;i++){float d=map(ro+rd*t);r=min(r,soft*d/t);if(r<.004)return 0.;t+=clamp(d*.9,.35,22.);if(t>b.y)break;}return smoothstep(0.,1.,r);}
vec3 nrm(vec3 p,float e){vec3 n=vec3(0.);for(int i=min(0,int(res.x));i<4;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(p+k*e);}return normalize(n);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=min(0,int(res.x));i<5;i++){float h=.7+float(i*i)*1.5;s+=(h-map(p+n*h))*w/h;w*=.72;}return clamp(1.-.36*s,0.,1.);}
void look(int m,vec3 p,out vec3 c,out float me,out float ro){
 me=0.;ro=.45;c=vec3(.5);
 if(m==0){c=vec3(.20,.24,.31);me=.55;ro=.26;}
 else if(m==1){c=vec3(.16,.42,.35);ro=.36;}
 else if(m==2){c=vec3(.20,.34,.50);ro=.3;}
 else if(m==3){c=vec3(.30,.22,.44);me=.25;ro=.42;}
 else if(m==4){c=vec3(.62,.51,.35);ro=.40;}
 else if(m==5){c=vec3(.012,.30,.25);me=.35;ro=.24;}
 else if(m==6){c=vec3(.13,.20,.30);ro=.26;}
 else if(m==7){c=vec3(.80,.90,1.);ro=.3;}
 else if(m==8){c=vec3(.90,.34,.03);me=.1;ro=.3;}
 else if(m==9){c=vec3(.66,.42,.13);me=.85;ro=.34;}
 else if(m==10){c=vec3(.27,.30,.62);me=.8;ro=.34;}
 else if(m==11||m==12){float g=ns(p*vec3(.5,.16,.5));c=vec3(.56,.57,.60)*(.88+.2*g);me=1.;ro=.32+.10*g;}
 else if(m==13){c=vec3(1.,.28,.22);ro=.5;}
 if(m==3)c*=grain((abs(p.x)<.4?p.zy:p.xy+p.zz*.7)*.13);
 if(m==11||m==12)c*=grain((abs(p.x)<.4?p.zy:p.xy+p.zz*.7)*vec2(.16,.07));
 if(m==6||m==2)c*=.93+.14*ns(p*.16);}
float qAt(float u){float f=clamp(u,0.,1.)*16.;int i=int(min(f,15.));return mix(Q[i],Q[i+1],f-float(i));}
vec3 emit(int m,vec3 p){
 if(m!=0||ELEC<.5)return vec3(0.);float z,ax;cell(p,z,ax);float lx=p.x-90.*clamp(floor(p.x/90.+.5),grid.x,grid.y),u=lx/LG+.5;
 float f=-fin(z,p.y);if(f<-.3||p.y<YO-3.)return vec3(0.);
 float s=max(f,0.),sf=(s/1.1)*exp(1.-s/1.1),blk=1.-pow(clamp(z/(W*.5+.01),0.,1.),2.);
 float surfFace=step(s,.4)*.75;
 float k=mix(blk*.8,max(sf,surfFace),SURF)*qAt(u)*smoothstep(-.05,.02,u)*smoothstep(1.05,.98,u)*smoothstep(YO-3.,YO+1.,p.y);
 return mix(vec3(.02,.25,1.),vec3(.35,.95,1.25),k)*k*k*1.9;}
vec3 lit(vec3 p,vec3 n,vec3 v,int m,float a,float sh){
 vec3 c;float me,ro;look(m,p,c,me,ro);bool cut=p.x>bMax.x-.25||p.z>bMax.z-.25||abs(p.x-CUTX)<.25;
 float z,ax;cell(p,z,ax);float xr=LG*.5+SPR;
 if(m==0&&DIFF>.01&&p.y>YO-6.){float t=smoothstep(3.,-1.5,(xr-DIFF)-ax+0.)*smoothstep(YO-8.,YO+2.,p.y);c=mix(c,vec3(.012,.30,.25),t*.95);}
 if(cut){if(m==11||m==12){ro=.5;c*=.72;}else ro*=.8;}
 vec3 f0=mix(vec3(.045),c,me),kd=c*(1.-me*.82);
 vec3 h=normalize(keyL+v);float nl=max(dot(n,keyL),0.),nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
 float a2=ro*ro;a2*=a2;float D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),k=ro*ro*.5+.02,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
 vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 key=vec3(3.3,3.05,2.7);
 vec3 col=(kd*.3183+min(D*G,6.)*F)*key*nl*sh;
 vec3 amb=mix(vec3(.030,.036,.048),vec3(.22,.25,.30),n.y*.5+.5)+vec3(.075,.10,.15)*max(n.z,0.)+vec3(.13,.15,.18)*max(n.x,0.);
 col+=kd*amb*a;
 if(m==2||m==6)col+=c*vec3(.03,.045,.065)*(.4+a);
 if(cut){float gy=smoothstep(bMin.y,GT,p.y);col*=mix(.50,1.12,gy);}
 vec3 r=reflect(-v,n);vec3 e=env(r,ro);
 if(ro<.42){float t=march(p+n*.5,r,26,.12);if(t>0.){vec3 q=p+n*.5+r*t,c2;float m2,r2;int id=mat(q-nrm(q,.4)*.1);look(id,q,c2,m2,r2);e=c2*(.16+.22*max(r.y,0.))+emit(id,q);}}
 vec3 Fe=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
 col+=e*Fe*mix(a,1.,.25);
 return col+emit(m,p);}
float dash(float d,float w){return smoothstep(w,w*.35,abs(d));}
void main(){
 vec2 q=(gl_FragCoord.xy+jit-res*.5)/res.y*2.*tanF;
 vec3 rd=normalize(camF+camR*q.x+camU*q.y),ro=camP;
 vec3 fp=ro+rd*(focus/dot(rd,camF));ro+=camR*lens.x+camU*lens.y;rd=normalize(fp-ro);
 float px=2.*tanF/res.y;
 float t=march(ro,rd,110,.035),far=9999.;
 float tf=(floorY-ro.y)/rd.y;bool fl=t<0.&&tf>0.&&rd.y<0.;
 vec3 bg=mix(vec3(.007,.009,.014),vec3(.018,.024,.036),exp(-3.*abs(rd.y+.05)))+vec3(.014,.020,.030)*exp(-7.*dot(uv-vec2(.5,.62),uv-vec2(.5,.62)));
 vec3 col=bg;float dep=far;
 if(t>0.){
  vec3 p=ro+rd*t;float w=px*t;vec3 n=nrm(p,max(.12,w*.6));int m=mat(p-n*.09);
  if((m==11||m==12)&&abs(p.x-min(bMax.x,CUTX))>.3&&p.z<bMax.z-.3)n=normalize(n+.035*(vec3(ns(p*.5),ns(p*.5+9.),ns(p*.5+21.))-.5));
  float a=ao(p,n),sh=dot(n,keyL)>0.?shadow(p+n*.35,keyL):0.;
  col=lit(p,n,-rd,m,a,sh);
  bool cx=p.x>bMax.x-.25,cz=p.z>bMax.z-.25;
  if(cx||cz){ // 剖面：材料交界描细线，叠加目标尺寸虚线
   vec3 tx=cx?vec3(0,0,1):vec3(1,0,0);float s=max(w*.75,.05);
   int a1=mat(p-n*.09+tx*s),a2=mat(p-n*.09+vec3(0,s,0));if(a1!=m||a2!=m)col*=.45;
   if(OUTL>.01){float z,ax;cell(p,z,ax);float lw=max(w*1.3,.10),ds=step(.42,fract((NW>.5||cz?p.y+(cx?p.z:p.x):p.z)/5.2)),k=0.;
    if(cx){float f=rnd(z-NW*.5-max(0.,TOP-p.y)*TAP,p.y-TOP,min(2.6,NW*.34));if(NW>.5)k=dash(f,lw)*step(YO,p.y);k=max(k,dash(p.y-NYO,lw)*step(z,16.));}
    else{if(p.y>TOP&&p.y<GT)k=max(dash(ax-NL*.5,lw),dash(ax-NL*.5-NSP,lw));}
    col=mix(col,vec3(1.5,1.55,1.6),k*ds*OUTL);}
  }
  if(HOT>.01){float g=(.35+.65*ns(p*.03+HOT))*HOT;col+=vec3(1.,.23,.04)*g*.22*(m==5||m==0?1.6:.7);}
  dep=t;
 }else if(fl){
  vec3 p=ro+rd*tf;vec3 c=(bMin+bMax)*.5;float r=length(p.xz-c.xz);float sh=shadow(p+vec3(0,.2,0),keyL);
  vec3 d0=max(abs(p-c)-(bMax-bMin)*.5,0.);float occ=1.-.75*exp(-length(d0.xz)/28.);
  vec3 cc=vec3(.016,.020,.028)*(.35+1.7*sh*exp(-r*r/90000.))*occ;
  vec3 rr=reflect(rd,vec3(0,1,0));float F=.05+.6*pow(1.-max(-rd.y,0.),4.);vec3 e=bg*1.2;
  float th=march(p+vec3(0,.2,0),rr,40,.12);if(th>0.){vec3 h=p+rr*th,n=nrm(h,.4);int m=mat(h-n*.1);vec3 c;float me,rg;look(m,h,c,me,rg);e=c*(.10+.55*max(dot(n,keyL),0.)+.10*max(n.y,0.))+emit(m,h);}
  cc+=e*F*exp(-max(th,0.)*.010);
  col=mix(bg,cc,exp(-r*r/250000.));dep=tf;
 }
 if(any(isnan(col))||any(isinf(col)))col=vec3(0.);
 o=vec4(min(col,vec3(12.)),dep);}`;
export const COPY=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a;void main(){o=texture(a,uv);}`;
export const DOWN=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 d;uniform float th;
void main(){vec3 c=vec3(0.);float w[5]=float[5](.227,.1946,.1216,.054,.0162);
 for(int i=-4;i<=4;i++){vec3 s=texture(a,uv+d*float(i)).rgb;s*=th>0.?smoothstep(th,th*2.,max(s.r,max(s.g,s.b))):1.;c+=s*w[abs(i)];}o=vec4(c,1.);}`;
export const FINAL=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a,b,c;uniform float expo;
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 x=texture(a,uv).rgb+texture(b,uv).rgb*.28+texture(c,uv).rgb*.34;vec2 q=uv-.5;x*=1.-.55*dot(q,q)*1.6;
 x=pow(aces(x*expo),vec3(1./2.2));x=mix(x,x*x*(3.-2.*x),.42);x=max(mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.14),0.);x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;o=vec4(x,1.);}`;
export const PVS=`#version 300 es
in vec4 p;in vec4 c;uniform vec3 camP,camR,camU,camF;uniform vec2 res;uniform float tanF;out vec4 col;out float dst;
void main(){vec3 v=p.xyz-camP;float z=dot(v,camF);dst=length(v);col=c;gl_Position=vec4(dot(v,camR)/(tanF*res.x/res.y),dot(v,camU)/tanF,z*.5,z);gl_PointSize=clamp(p.w*res.y/(2.*tanF*z),1.5,64.);}`;
export const PFS=`#version 300 es
precision highp float;in vec4 col;in float dst;out vec4 o;uniform sampler2D dep;uniform vec2 res;uniform float thru;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float s=texture(dep,gl_FragCoord.xy/res).a;
 float k=smoothstep(thru,0.,dst-s);float core=smoothstep(.36,.10,r),glow=pow(1.-r,2.5)*.35;o=vec4(col.rgb*(core+glow)*col.a*k,0.);}`;
