// Render Free runs the web server and a loopback-only validator in one container.
import {fork,spawn} from 'node:child_process'
import {problems,render} from '../server/config.mjs'
import {flush} from '../server/mail.mjs'
if(!render||process.env.MEDIA_URL!=='http://127.0.0.1:8080'||problems().length){
 console.error('Render configuration incomplete. Check private settings with npm run render:check.')
 process.exit(1)
}
let web,timer,closing=false,sending=false
const worker=fork('scripts/media.mjs',[],{env:{
 PATH:process.env.PATH,MEDIA_SECRET:process.env.MEDIA_SECRET,MEDIA_LOOPBACK:'1',PORT:'8080'
}})
function stop(code){
 if(closing)return
 closing=true
 clearInterval(timer)
 process.exitCode=code
 web?.kill()
 worker.kill()
 setTimeout(()=>process.exit(code),8000).unref()
}
async function retry(){
 if(sending||closing)return
 sending=true
 try{await flush()}catch{console.error('Mail retry unavailable')}
 finally{sending=false}
}
worker.once('error',()=>stop(1))
worker.once('exit',()=>stop(1))
worker.once('message',status=>{
 if(closing||status!=='ready')return
 web=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','0.0.0.0','--port',process.env.PORT||'3000'],{stdio:'inherit'})
 web.once('error',()=>stop(1))
 web.once('exit',()=>stop(1))
 timer=setInterval(retry,60000)
 void retry()
})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>stop(0))
