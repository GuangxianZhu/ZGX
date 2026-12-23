// node build.mjs：把 src/ 打成单文件 index.html
import {build} from 'esbuild';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const D=path.dirname(fileURLToPath(import.meta.url)),r=f=>fs.readFileSync(path.join(D,'src',f),'utf8');
const js=(await build({entryPoints:[path.join(D,'src/app.js')],bundle:true,minify:true,format:'iife',target:'es2021',write:false,charset:'utf8'})).outputFiles[0].text.replace(/<\/script/g,'<\\/script');
const css=(await build({stdin:{contents:r('style.css'),loader:'css'},minify:true,write:false,charset:'utf8'})).outputFiles[0].text;
const out=r('page.html').replace('/*CSS*/',()=>css.trim()).replace('/*JS*/',()=>js.trim());fs.writeFileSync(path.join(D,'index.html'),out);console.log('index.html',(out.length/1024).toFixed(0)+' KB');
