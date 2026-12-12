import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]),mime={'.js':'text/javascript','.json':'application/json','.wasm':'application/wasm','.html':'text/html','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return;}res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
let browser;try{browser=await chromium.launch();const page=await browser.newPage({hasTouch:true});await page.goto('http://127.0.0.1:'+server.address().port);const canvas=page.locator('canvas[aria-label="Count: 0"]');await canvas.waitFor();const before=await canvas.screenshot();await canvas.tap();const updated=page.locator('canvas[aria-label="Count: 1"]');await updated.waitFor();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.notDeepEqual(before,await updated.screenshot());console.log('CLICK_TEST_OK');}
finally{await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
