// Renders the two furniture scenes to PNG. Run from the repo root: node docs/design/v2/prototypes/src/art/render.mjs <folder with node_modules/three> <output folder>
// Then: python3 post.py <output folder> <assets/art>   (needs pillow and numpy). three is not a dependency of the app.
import {chromium} from '@playwright/test'
import fs from 'fs'
import {fileURLToPath} from 'url'
const [,,T,OUT]=process.argv,scene=fileURLToPath(new URL('scene.html',import.meta.url))
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--ignore-gpu-blocklist']});const p=await b.newPage()
p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message))
await p.route('http://x.test/**',r=>{const u=new URL(r.request().url()).pathname;r.fulfill({path:u=='/'?scene:T+'/node_modules'+u,contentType:u.endsWith('.js')?'text/javascript':'text/html'})})
await p.goto('http://x.test/');await p.waitForFunction('window.ready',null,{timeout:20000})
for(const [n,o] of Object.entries({many:{kind:'many',w:1500,h:1250,cam:[1.9,3.3,4.6],at:[.03,.4,.02],fov:29},one:{kind:'one',w:1200,h:900,cam:[2.1,2.6,4.6],at:[.22,.45,.1],fov:28},gap:{kind:'gap',w:1200,h:800,cam:[1.2,1.9,4.4],at:[0,.4,0],fov:32},door:{kind:'door',w:1000,h:1100,cam:[-1.7,2.2,4.9],at:[.3,.72,.3],fov:28},tipped:{kind:'tipped',w:1100,h:800,cam:[1.2,2.2,3.4],at:[0,.25,0],fov:26},pencil:{kind:'pencil',w:1100,h:700,cam:[.8,2.4,2.9],at:[0,.05,0],fov:32}})){const d=await p.evaluate(o=>window.render(o),o);fs.writeFileSync(OUT+'/'+n+'.png',Buffer.from(d.split(',')[1],'base64'))}
await b.close()
