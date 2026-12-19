// Run on the owner's computer. The one-time callback only listens on loopback.
import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
const render=process.argv.includes('--render')
const staging=render||process.argv.includes('--staging')
const path=render?'.env.render.local':staging?'.env.northflank.local':'.env.local',contents=readFileSync(path,'utf8')
const settings=staging?parseEnv(contents):process.env
const {GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret}=settings
if(!client_id||!client_secret||!/^GOOGLE_REFRESH_TOKEN=[ \t]*$/m.test(contents)||settings.GOOGLE_REFRESH_TOKEN){
 console.error('Set the client ID and secret privately first. Existing tokens are never overwritten.');process.exit(1)
}
const redirect_uri='http://127.0.0.1:47831/oauth/callback'
const state=randomBytes(24).toString('hex')
const verifier=randomBytes(48).toString('base64url')
const query=new URLSearchParams({client_id,redirect_uri,state,access_type:'offline',response_type:'code',prompt:'consent',
 code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url'),
 scope:'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.freebusy'+(settings.MAIL_TRANSPORT==='gmail'?' https://www.googleapis.com/auth/gmail.send':'')})
let done=false
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/plain')
 const u=new URL(req.url,redirect_uri),code=u.searchParams.get('code')
 if(done||req.headers.host!=='127.0.0.1:47831'||u.pathname!=='/oauth/callback'||u.searchParams.get('state')!==state||!code){
 res.writeHead(400);return res.end('Callback not accepted. Restart setup if required.')}
 done=true
 try{
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(15000),body:new URLSearchParams({client_id,client_secret,redirect_uri,code,grant_type:'authorization_code',code_verifier:verifier})})
 const v=(await r.json()).refresh_token
 if(!r.ok||!v||!/^[-a-zA-Z0-9_./~]+$/.test(v)||readFileSync(path,'utf8')!==contents)throw Error()
 writeFileSync(path,contents.replace(/^GOOGLE_REFRESH_TOKEN=[ \t]*$/m,()=> 'GOOGLE_REFRESH_TOKEN='+v))
 res.end('Google permission saved locally. You can close this tab.')
 console.log('Refresh token stored in the private local configuration.')
 }catch{res.writeHead(500);res.end('Could not save the permission. Restart setup.');process.exitCode=1}
 finally{server.close();clearTimeout(timer)}
})
const timer=setTimeout(()=>{console.log('Setup expired.');server.close()},300000)
server.listen(47831,'127.0.0.1',()=>console.log('Open privately on this computer. Do not paste this URL or its callback into chat.\nhttps://accounts.google.com/o/oauth2/v2/auth?'+query))
