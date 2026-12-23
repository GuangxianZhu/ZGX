import {Stage} from './stage.js';import {Parts} from './flow.js';import {$,$$} from './ui.js';import {SRC} from './lessons.js';
import * as device from './device.js';import * as proc from './proc.js';import * as wafer from './wafer.js';import * as fault from './fault.js';
const manual=/[?&]manual=1/.test(location.search),host=$('#stage'),PG={device,process:proc,wafer,fault};
const app={page:'',stage:new Stage(host,{manual}),parts:new Parts()};if(!app.stage.ok)host.classList.add('no');app.stage.parts=app.parts;app.stage.padB=52;
$$('.zoom button').forEach(b=>b.onclick=()=>app.stage.zoom(+b.dataset.z));
app.mount=()=>{const s=$('#slot-'+app.page);if(s)s.append(host);else $('main').prepend(host);$('#hud').innerHTML='';app.parts.n=0;if(app.page=='process')proc.hud();app.stage.last=0;PG[app.page].scene?.(true)};
app.go=(p,step)=>{if(!PG[p])p='device';const same=p==app.page;app.page=p;$$('.page').forEach(e=>e.classList.toggle('on',e.id=='p-'+p));$$('#nav a').forEach(a=>{const on=a.hash=='#'+p;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 if(step)proc.go(step);app.mount();if(p=='device')device.update();if(p=='process'){proc.update()}if(p=='wafer')wafer.draw();if(p=='fault')fault.resize();if(!same)scrollTo(0,0)};
$('#src').innerHTML=Object.values(SRC).map(([t,u,n])=>`<p><a href="${u}" target="_blank" rel="noopener">${t}</a>：${n}。</p>`).join('')+'<p>每道工序标“假设”的数字是为了演示取的，真实设备要用自己的实验数据替换。工序顺序按后栅极（先做假栅、最后换金属）流程，省掉了阱注入、应力和多层互连。</p>';
device.init(app);proc.init(app);wafer.init(app);fault.init(app);
const route=()=>app.go(location.hash.slice(1)||'device');addEventListener('hashchange',route);route();
let rw=innerWidth;addEventListener('resize',()=>{if(innerWidth!=rw){rw=innerWidth;app.go(app.page)}});
let last=0;function loop(t){requestAnimationFrame(loop);const dt=Math.min(60,t-last);last=t;if(!app.stage.ok||!app.stage.vis||!host.offsetParent)return;if(app.stage.failed){host.classList.add('no');return}PG[app.page].tick?.(t,dt);app.stage.tick(t)}
if(manual)app.stage.cv.style.transition='none';else requestAnimationFrame(loop);
window.__fin={app,device:device.hooks,proc:proc.hooks,wafer:wafer.hooks,fault:fault.hooks,shot:n=>{const p=PG[app.page];if(app.page=='device'){for(let i=0;i<30;i++)device.tick(i*33,33)}else if(app.page=='fault')fault.tick(2300);app.stage.vis=true;return app.stage.shot(n)}};
