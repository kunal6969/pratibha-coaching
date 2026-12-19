// Opt in with PG_TEST_BIN pointed at initdb, pg_ctl and postgres binaries.
// Uses a fresh temporary loopback database. No existing DATABASE_URL is read.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {writeFileSync,unlinkSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import pg from 'pg'

test('Disposable Postgres, private worker and simulated Supabase Storage, Gmail and Calendar',async t=>{
 const bin=process.env.PG_TEST_BIN
 assert.ok(bin,'Set PG_TEST_BIN to an isolated PostgreSQL binary directory.')
 const root=mkdtempSync(join(tmpdir(),'pt-pg-'))
 const pass=()=>randomBytes(32).toString('hex'),password=pass()
 const pgTool=(name,...args)=>{
  const result=spawnSync(join(bin,name),args,{windowsHide:true,timeout:45000,stdio:name==='pg_ctl'?'ignore':'pipe',encoding:'utf8'})
  if(result.status!==0)throw Error(name+' failed: '+(result.stderr||result.error?.code||'no diagnostic').replaceAll(password,'[redacted]'))
 }
 const probe=createServer()
 await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve))
 const port=probe.address().port
 await new Promise(resolve=>probe.close(resolve))
 const data=join(root,'cluster')
 const pwfile=join(root,'pw')
 writeFileSync(pwfile,password,{mode:0o600,flag:'wx'})
 try{pgTool('initdb','-D',data,'-A','scram-sha-256','--pwfile='+pwfile,'-U','postgres','--no-locale','-E','UTF8')}
 finally{unlinkSync(pwfile)}
 pgTool('pg_ctl','-D',data,'-o','-h 127.0.0.1 -p '+port,'-l',join(root,'pg.log'),'-w','start')
 t.after(()=>{pgTool('pg_ctl','-D',data,'-w','-m','fast','stop');rmSync(root,{recursive:true,force:true})})
 const opts={host:'127.0.0.1',port,database:'postgres',password,ssl:false}
 const admin=new pg.Client({...opts,user:'postgres'})
 await admin.connect()
 try{
  await admin.query("CREATE ROLE coaching_app LOGIN PASSWORD '"+password+"'")
  await admin.query(readFileSync('ops/northflank.sql','utf8'))
 }finally{await admin.end()}
 const RealPool=pg.Pool
 pg.Pool=class LoopbackPool extends RealPool{
  constructor(options){
   assert.equal(options.ssl.rejectUnauthorized,true)
   super({...options,connectionString:undefined,...opts,user:'coaching_app'})
  }
 }
 const ids=Array.from({length:1000},(_,i)=>'synthetic'+i+'@example.invalid')
 const origin='https://stage.example.invalid'
 const staff='coach@example.invalid',a='a@example.invalid',b='b@example.invalid'
 Object.assign(process.env,{
  MODE:'live',DEPLOYMENT:'render',APP_ORIGIN:origin,APP_SECRET:pass(),ADMIN_EMAIL:staff,SUPPORT_EMAIL:staff,
  COHORT_START:new Date(Date.now()+7*86400000).toISOString().slice(0,10),COHORT_CAPACITY:'1',OPEN_HOUR:'9',CLOSE_HOUR:'17',
  DATABASE_URL:'postgres://coaching_app:'+pass()+'@database.invalid/postgres',STAGING_EMAILS:[staff,a,b,...ids].join(','),
  MAIL_TRANSPORT:'gmail',MAIL_FROM:staff,GOOGLE_CALENDAR_ID:'dedicated',GOOGLE_CLIENT_ID:pass(),
  GOOGLE_CLIENT_SECRET:pass(),GOOGLE_REFRESH_TOKEN:pass(),MEDIA_SECRET:pass(),
  S3_ENDPOINT:'https://objects.invalid/storage/v1/s3',S3_REGION:'test',S3_BUCKET:'staging',
  S3_ACCESS_KEY_ID:pass(),S3_SECRET_ACCESS_KEY:pass()
 })
 const {mediaServer}=await import('../server/media.mjs')
 const worker=mediaServer(process.env.MEDIA_SECRET)
 await new Promise(resolve=>worker.listen(0,'127.0.0.1',resolve))
 const media='http://127.0.0.1:'+worker.address().port
 process.env.MEDIA_URL=media
 const {handle}=await import('../server/api.mjs')
 const {problems}=await import('../server/config.mjs')
 const {closePool,one,run,tx,hash}=await import('../server/db.mjs')
 t.after(async()=>{worker.close();await closePool();pg.Pool=RealPool})
 assert.deepEqual(problems(),[])
 const network=globalThis.fetch,objects=new Map(),messages=[]
 let failMail=false
 t.mock.method(globalThis,'fetch',async(input,init)=>{
  const req=new Request(input,init),url=new URL(req.url)
  if(url.origin===media)return network(req)
  if(url.hostname==='objects.invalid'){
   assert.ok(req.headers.get('authorization')?.startsWith('AWS4-HMAC-SHA256 '))
   if(req.method==='PUT')objects.set(url.pathname,await req.arrayBuffer())
   return new Response(req.method==='PUT'?'':objects.get(url.pathname))
  }
  if(url.hostname==='oauth2.googleapis.com')return Response.json({access_token:pass(),expires_in:3600})
  if(url.hostname==='gmail.googleapis.com'){
   if(failMail)return new Response('',{status:503})
   messages.push(Buffer.from((await req.json()).raw,'base64url').toString())
   return Response.json({id:'message'})
  }
  if(url.pathname.endsWith('freeBusy'))return Response.json({calendars:{dedicated:{busy:[]}}})
  throw Error('Unexpected external request')
 })
 const api=async(op,cookie='',data)=>{
  const req=new Request(origin+'/api/'+op,{method:data?'POST':'GET',headers:{origin,cookie,'x-pt':'1'},
   body:data instanceof FormData?data:JSON.stringify(data)})
  if(data)req.headers.set('content-length',String((await req.clone().arrayBuffer()).byteLength))
  return handle(req,op.split('?')[0])
 }
 const login=async email=>{
  assert.equal((await api('code','',{email})).status,200)
  const code=messages.at(-1).match(/(\d{6}) is your sign-in code/)?.[1]
  assert.ok(code)
  const attempts=await Promise.all([api('verify','',{email,code}),api('verify','',{email,code})])
  assert.deepEqual(attempts.map(r=>r.status).sort(),[200,400])
  return attempts.find(r=>r.ok).headers.get('set-cookie').split(';')[0]
 }
 assert.equal((await api('code','',{email:'stranger@example.invalid'})).status,403)
 const members=[await login(a),await login(b)],coach=await login(staff)
 assert.equal((await api('qr',members[0])).status,403)
 const {slots}=await (await api('slots',members[0],{product:'60'})).json()
 const race=async details=>{
  const results=await Promise.all(members.map(cookie=>api('order',cookie,details)))
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
 }
 await race({product:'60',slot:slots[0]})
 await race({product:'group',phone:'9000000001',consent:true})
 const tokens=ids.map(pass)
 await run('INSERT INTO sessions SELECT * FROM unnest(?::text[],?::text[],?::bigint[])',tokens.map(hash),ids,ids.map(()=>Date.now()+600000))
 await run("INSERT INTO orders (id,email,product,price,state,created) SELECT email,email,'diet',400,'done',? FROM unnest(?::text[]) AS email",Date.now(),ids)
 const durations=await Promise.all(tokens.slice(0,100).map(async(s,i)=>{
  const begin=performance.now()
  const response=await api('state','__Host-pt='+s)
  assert.equal(response.status,200)
  const result=await response.json()
  assert.equal(result.email,ids[i])
  assert.equal(result.orders.length,1)
  assert.equal(result.orders[0].email,ids[i])
  return performance.now()-begin
 }))
 durations.sort((a,b)=>a-b)
 t.diagnostic('100 concurrent dashboard reads / 1,000 synthetic sessions and orders, local API plus Postgres. p95 '+Math.ceil(durations[94])+' ms, max '+Math.ceil(durations[99])+' ms.')
 const order=await (await api('order',members[0],{product:'diet'})).json()
 const {id}=order,ref='111222333444'
 assert.ok(id)
 const form=(file,type)=>{
  const f=new FormData()
  f.set('id',id);f.set('reference',ref);f.set('file',new File([file],'sample',{type}));return f
 }
 const image=readFileSync('public/assets/hills.webp')
 assert.equal((await fetch(media+'/image',{method:'POST',body:image})).status,403)
 assert.equal((await api('proof',members[0],form(image.subarray(0,16),'image/webp'))).status,400)
 failMail=true
 assert.equal((await api('proof',members[0],form(image,'image/webp'))).status,200)
 assert.equal((await one('SELECT count(*) n FROM mail WHERE attempts=1 AND sent IS NULL')).n,1)
 failMail=false
 await run('UPDATE mail SET due=0')
 await Promise.all([api('retry',coach,{}),api('retry',coach,{})])
 assert.equal((await one('SELECT count(*) n FROM mail WHERE attempts=2 AND sent IS NOT NULL')).n,1)
 const path='file?id='+id+'&kind=proof'
 assert.equal((await api(path,members[1])).status,404)
 assert.ok((await (await api(path,coach)).arrayBuffer()).byteLength>0)
 const verify=()=>api('verifyPayment',coach,{id,ref,match:true,paid:400})
 assert.deepEqual((await Promise.all([verify(),verify()])).map(r=>r.status).sort(),[200,400])
 const wav=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','anullsrc=r=8000:cl=mono','-t','1','-f','wav','pipe:1']).stdout
 assert.equal((await api('voice',members[0],form(wav,'audio/wav'))).status,200)
 assert.equal((await api('reply',coach,form(wav,'audio/wav'))).status,200)
 assert.equal((await api('file?id='+id+'&kind=reply',members[0])).status,403)
 const state=await (await api('state',coach)).json()
 assert.equal(state.jobs.find(o=>o.id===id).hasReply,1)
 assert.equal(state.merchant,null)
 assert.equal((await api('deliver',coach,{id,plan:'Example month chart'})).status,200)
 assert.equal((await api('file?id='+id+'&kind=reply',members[0])).status,200)
 assert.equal(objects.size,3)
 const refund=()=>api('refunded',coach,{id,ref,confirm:true})
 assert.deepEqual((await Promise.all([refund(),refund()])).map(r=>r.status).sort(),[200,400])
 assert.equal((await one("SELECT count(*) n FROM audit WHERE event='refunded'")).n,1)
 await assert.rejects(tx(async()=>{await run("UPDATE orders SET state='draft' WHERE id=?",id);throw Error('test rollback')}))
 assert.equal((await one('SELECT state FROM orders WHERE id=?',id)).state,'refunded')
})
