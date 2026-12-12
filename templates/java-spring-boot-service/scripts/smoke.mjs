import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {once} from 'node:events';
const child=spawn('java',['-jar',process.argv[2],'--server.port=0'],{stdio:['ignore','pipe','pipe']});
let output='';const timer=setTimeout(()=>child.kill(),60000);
try{const port=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',code=>reject(Error('exited '+code)));child.stderr.resume();child.stdout.on('data',b=>{output=(output+b).slice(-16000);const m=output.match(/Tomcat started on port (\d+)/);if(m)resolve(m[1]);});});
const url='http://127.0.0.1:'+port;assert.equal((await (await fetch(url+'/health')).json()).status,'up');assert.equal((await fetch(url+'/tasks',{method:'POST',headers:{'Content-Type':'text/plain'},body:'one'})).status,201);assert.equal((await (await fetch(url+'/tasks')).json())[0].title,'one');console.log('HTTP_SMOKE_OK');
}finally{clearTimeout(timer);if(child.exitCode===null&&child.signalCode===null){const closed=once(child,'exit');child.kill();await closed;}}
