import {randomInt,randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {admin,live,hosted,merchantEnabled,testers,support,origin,capacity,ist,cohort,hour,day,problems} from './config.mjs'
import {check,tx,one,run,all,hash,token,rate,audit} from './db.mjs'
import {send,queue,flush} from './mail.mjs'
import {busy,slots,syncCalendar} from './calendar.mjs'
import {photo} from './files.mjs'
import {processFile} from './media.mjs'
import {stageFile,saveFile,readFile} from './objects.mjs'

export const prices={30:500,60:1000,120:1500,diet:400,group:5000}
const getOrder=id=>one('SELECT * FROM orders WHERE id=?',id)
const owns=async(id,email)=>{
 const o=await getOrder(id);check(o&&o.email===email,'Order not found.',404);return o
}
const now=()=>Date.now()
const stamp=ms=>new Date(ms).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
const common={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(data={},extra={},status=200)=>Response.json(data,{status,headers:{...common,...extra}})
const cookie=(value,age)=>({'Set-Cookie':(live?'__Host-pt':'pt')+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(live?'; Secure':'')})
const binary=(bytes,mime)=>new Response(bytes,{headers:{...common,'Content-Type':mime,'Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}})
const seats=async()=>Math.max(0,capacity-(await one("SELECT count(*) AS n FROM orders WHERE cohort=? AND state NOT IN ('expired','refunded','cancelled')",cohort)).n)
const requireAdmin=email=>check(email===admin,'Staff only.',403)
const expire=()=>run("UPDATE orders SET state='expired' WHERE state='draft' AND deadline<=?",now())
async function requestBody(req,upload){
 const limit=upload?12600000:24000
 const length=req.headers.get('content-length')
 if(length!==null)check(/^\d+$/.test(length)&&Number(length)<=limit,'Request too large.',413)
 check(req.body,'Request body is required.')
 const reader=req.body.getReader(),chunks=[]
 let total=0
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   total+=value.byteLength
   if(total>limit){
    void reader.cancel().catch(()=>{})
    check(false,'Request too large.',413)
   }
   chunks.push(value)
  }
 }finally{reader.releaseLock()}
 check(total>0,'Request body is required.')
 const body=Buffer.concat(chunks,total)
 let result
 try{
  result=upload?await new Response(body,{headers:{'Content-Type':req.headers.get('content-type')||''}}).formData():
   JSON.parse(body.toString('utf8'))
 }catch{check(false,upload?'Choose a file and try again.':'Invalid request body.')}
 check(result!==null&&typeof result==='object'&&!Array.isArray(result),'Invalid request body.')
 return result
}
async function unusedReference(ref,id){
 check(!await one("SELECT id FROM orders WHERE reference=? AND id<>? AND state IN ('review','correct','verified','done','refunded')",ref,id),'Reference already submitted. Contact support.',409)
}
async function publicState(email){
 const staff=email===admin
 const orders=email?await all(`SELECT o.*, CASE WHEN EXISTS(SELECT 1 FROM files f WHERE f.id=o.id AND kind='voice') THEN 1 ELSE 0 END AS "voice", CASE WHEN EXISTS(SELECT 1 FROM files f WHERE f.id=o.id AND kind='reply') THEN 1 ELSE 0 END AS "hasReply" FROM orders o WHERE email=? ORDER BY created DESC`,email):[]
 const jobs=staff?await all(`SELECT o.*, CASE WHEN EXISTS(SELECT 1 FROM files f WHERE f.id=o.id AND kind='voice') THEN 1 ELSE 0 END AS "voice", CASE WHEN EXISTS(SELECT 1 FROM files f WHERE f.id=o.id AND kind='reply') THEN 1 ELSE 0 END AS "hasReply" FROM orders o WHERE state IN ('review','verified','correct','done','refunded') ORDER BY CASE state WHEN 'review' THEN 0 WHEN 'verified' THEN 1 WHEN 'correct' THEN 2 WHEN 'done' THEN 3 ELSE 4 END, submitted`):[]
 return {live,hosted,email,staff,orders,jobs,prices,cohort,seats:Date.parse(cohort+'T00:00:00+05:30')>now()+12*hour?await seats():0,support,
 mailPending:staff?(await one('SELECT COUNT(*) n FROM mail WHERE sent IS NULL')).n:0,
 merchant:merchantEnabled&&orders.some(o=>o.state==='draft')?{name:process.env.PAYEE_NAME,upi:process.env.UPI_ID}:null}
}
async function act(req,op){
 check(!problems().length,'Setup incomplete. Run npm run doctor.',503)
 const read=['state','file','qr'].includes(op)
 check(req.method===(read?'GET':'POST'),'Invalid request method.',405)
 if(!live)check(['localhost','127.0.0.1'].includes((req.headers.get('host')||'').split(':')[0]),'Local rehearsal only.',403)
 if(!read)check(req.headers.get('origin')===origin&&req.headers.get('x-pt')==='1','Open the configured website and try again.',403)
 const params=new URL(req.url).searchParams
 const session=hash(req.headers.get('cookie')?.split('; ').find(s=>s.startsWith(live?'__Host-pt=':'pt='))?.split('=')[1]||'')
 const email=(await one('SELECT email FROM sessions WHERE digest=? AND expires>?',session,now()))?.email||null
 if(hosted&&email)check(testers.includes(email),'Staging access only.',403)
 if(!['slots','code','verify','logout','file'].includes(op))await expire()
 if(op==='state')return reply(await publicState(email))
 if(op==='logout'){await run('DELETE FROM sessions WHERE digest=?',session);return reply({},cookie('',0))}
 if(op==='file'||op==='qr'){
 check(email,'Please sign in.',401)
 if(op==='qr'){
 check(merchantEnabled&&await one("SELECT 1 FROM orders WHERE email=? AND state='draft'",email),'No active checkout.',403)
 const b=readFileSync(process.env.QR_FILE);return binary(b,photo(b))
 }
 const id=params.get('id')||'',kind=params.get('kind')||''
 if(email!==admin){
 const order=await owns(id,email)
 if(kind==='reply') check(order.state==='done','Reply is not available yet.',403)
 }
 const f=await readFile(id,kind)
 return binary(f.bytes,f.mime)
 }
 const upload=['proof','voice','reply'].includes(op)
 if(upload){check(email,'Please sign in.',401);await rate('file:'+email,20,hour)}
 const body=await requestBody(req,upload)
 const form=upload?body:null
 const data=upload?{}:body
 if(['code','verify'].includes(op)){
 const addr=String(data.email||'').trim().toLowerCase()
 check(/^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(addr)&&addr.length<=180,'Enter a valid email address.')
 if(hosted)check(testers.includes(addr),'Staging access only.',403)
 if(op==='code'){
 await rate('code:'+addr,5,hour);await rate('mail',100,60000)
 const pin=String(randomInt(100000,1000000)),digest=hash(addr+pin)
 await tx(async()=>{
 await run('DELETE FROM sessions WHERE expires<=?',now());await run('DELETE FROM codes WHERE until_ms<=?',now())
 const row=await one('SELECT * FROM codes WHERE email=?',addr)
 check(!row||now()-row.sent>=45000,'Please wait 45 seconds before requesting a new code.',429)
 await run('INSERT INTO codes VALUES(?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET digest=excluded.digest,until_ms=excluded.until_ms,tries=0,sent=excluded.sent',addr,digest,now()+600000,0,now())
 })
 try{await send(addr,'Your Pratibha coaching code',pin+' is your sign-in code. It expires in 10 minutes. Do not share it.')}
 catch{await run('DELETE FROM codes WHERE email=? AND digest=?',addr,digest);check(false,'Email delivery failed. Please retry later.',503)}
 return reply({sent:true})
 }
 await rate('verify:'+addr,15,600000)
 const sid=token(),ttl=addr===admin?28800:604800
 const valid=await tx(async()=>{
 const row=await one('SELECT * FROM codes WHERE email=?',addr)
 check(row&&row.tries<5&&row.until_ms>now(),'Request a new code.')
 if(row.digest!==hash(addr+String(data.code))){
 await run('UPDATE codes SET tries=tries+1 WHERE email=?',addr)
 return false
 }
 await run('DELETE FROM codes WHERE email=?',addr)
 await run('INSERT INTO sessions VALUES(?,?,?)',hash(sid),addr,now()+ttl*1000)
 return true
 })
 check(valid,'Incorrect code.')
 return reply({signedIn:true},cookie(sid,ttl))
 }
 if(op==='slots'){
 if(hosted)check(email,'Sign in with an approved test account to check availability.',401)
 const m=Number(data.product)
 check([30,60,120].includes(m),'Choose a duration.')
 await rate('slots',200,60000)
 return reply({slots:await slots(m,await busy())})
 }
 check(email,'Please sign in.',401)
 const id=String(form?.get('id')||data.id||'')
 if(op==='order'){
 const product=String(data.product),price=prices[product],minutes=Number(product)||0
 check(Object.hasOwn(prices,product),'Select a service.')
 await rate('order:'+email,12,hour)
 const blocks=minutes?await busy():[]
 return await tx(async()=>{
 await expire()
 check(email!==admin,'Use a separate member account to book.',403)
 const prev=await one("SELECT id,slot FROM orders WHERE email=? AND product=? AND state IN ('draft','review','correct','verified')",email,product)
 if(prev){
  check(!minutes||prev.slot===data.slot,'You already have a booking for this duration. Check My coaching before reserving another time.',409)
  return reply({id:prev.id})
 }
 if(minutes)check((await slots(minutes,blocks)).includes(data.slot),'This time is unavailable. Pick another slot.',409)
 if(product==='group'){
 check(data.consent===true&&/^[6-9]\d{9}$/.test(data.phone),'Enter a 10-digit Indian WhatsApp number and confirm permission.')
 check(Date.parse(cohort+'T00:00:00+05:30')>now()+12*hour&&await seats()>0,'This group is closed.',409)
 check(!await one("SELECT id FROM orders WHERE cohort=? AND (phone=? OR email=?) AND state NOT IN ('cancelled','refunded','expired')",cohort,data.phone,email),'You already have a group reservation.')
 }
 const key=randomBytes(12).toString('hex')
 await run(`INSERT INTO orders(id,email,product,price,state,created,deadline,slot,minutes,phone,cohort,updated)
 VALUES(?,?,?,?,'draft',?,?,?,?,?,?,?)`,key,email,product,price,now(),now()+20*60000,minutes?data.slot:null,minutes,product==='group'?data.phone:null,product==='group'?cohort:null,now())
 await audit(email,'hold',key)
 if(product==='group')await audit(email,'whatsapp_number_visibility_v1',key)
 return reply({id:key})
 })
 }
 if(op==='cancel')return await tx(async()=>{
 const o=await owns(id,email);check(o.state==='draft','Contact support for paid orders.')
 await run("UPDATE orders SET state='cancelled' WHERE id=?",id);await audit(email,'cancel',id);return reply()
 })
 if(upload){
 const answer=op==='reply'
 if(answer)requireAdmin(email)
 const o=answer?await getOrder(id):await owns(id,email),proof=op==='proof',file=form.get('file')
 check(o,'Order unavailable.',404)
 if(answer)check(await one("SELECT 1 FROM files WHERE id=? AND kind='voice'",id),'Wait for a member voice note.')
 check(file instanceof File&&file.size>0&&file.size<=(proof?5:12)*1024*1024,'Choose a file within the size limit.')
 check(proof?['draft','correct'].includes(o.state):o.state==='verified'&&o.product==='diet','This upload is unavailable.',403)
 const ref=String(form.get('reference')||'').trim()
 if(proof){
  check(/^\d{12}$/.test(ref),'Use the 12-digit UPI transaction reference.')
  await unusedReference(ref,id)
 }else if(!answer)check(!await one("SELECT 1 FROM files WHERE id=? AND kind='voice'",id),'Voice note already received.')
 const attachment=await stageFile(await processFile(proof,file))
 await tx(async()=>{
 const current=answer?await getOrder(id):await owns(id,email)
 check(current.state===o.state&&(!proof||o.state==='correct'||o.deadline>now()),'Reservation changed or expired. If already paid, contact support without paying again.',409)
 if(proof){
 await unusedReference(ref,id)
 await run("UPDATE orders SET state='review',submitted=?,reference=?,updated=? WHERE id=?",now(),ref,now(),id)
 await queue(o,'Payment under verification','We received your screenshot. We’ll email you within 12 hours. Please do not pay again.')
 }else{
 check(answer||!await one("SELECT 1 FROM files WHERE id=? AND kind='voice'",id),'Voice note already received.')
 await run('UPDATE orders SET updated=? WHERE id=?',now(),id)
 }
 await saveFile(id,op,attachment)
 await audit(email,op,id)
 })
 return reply()
 }
 if(op==='move'){
 const o=await owns(id,email)
 check(o.minutes&&o.state==='verified'&&!o.moved&&o.slot>=now()+12*hour,'Please contact staff to change this call.')
 const blocks=await busy()
 await tx(async()=>{
 const cur=await owns(id,email)
 check(cur.state==='verified'&&!cur.moved&&cur.slot===o.slot&&o.slot!==data.slot&&(await slots(o.minutes,blocks)).includes(data.slot),'Time unavailable. Refresh and retry.',409)
 await run('UPDATE orders SET slot=?,moved=1,meet=NULL,updated=? WHERE id=?',data.slot,now(),id)
 await audit(email,'move',id)
 await queue(o,'Consultation rescheduled','New time: '+stamp(data.slot)+'. Check My coaching for the updated Meet link.')
 })
 await calendar(await getOrder(id))
 return reply()
 }
 requireAdmin(email)
 if(op==='retry'){await flush();return reply()}
 if(op==='sync'){
  const o=await getOrder(id)
  check(o&&o.email!==email&&o.state==='verified'&&o.minutes,'No active appointment.')
  await calendar(o,true);return reply()
 }
 let appointment
 const result=await tx(async()=>{
 const o=await getOrder(id)
 check(o,'Order not found.',404)
 check(o.email!==email,'Staff may not review their own orders.',403)
 if(op==='verifyPayment'){
 check(o.state==='review'&&data.match===true&&data.ref===o.reference&&Number(data.paid)===o.price,'Check the credited amount and reference against your bank statement.')
 check(!o.minutes||o.slot>now(),'This appointment has passed. Arrange a replacement or refund with the member.',409)
 check(!o.cohort||Date.parse(o.cohort+'T00:00:00+05:30')>now(),'This group has started. Contact the member before proceeding.',409)
 await run("UPDATE orders SET state='verified',verified=?,updated=?,note=NULL WHERE id=?",now(),now(),id)
 await queue(o,'Payment verified',o.minutes?'We verified your payment for the time requested on '+stamp(o.slot)+'. Check My coaching for the Meet link. Contact support if the link remains pending.':o.product==='diet'?'Upload your voice note in My coaching to start your one-month diet chart.':'Your 60-day place is confirmed. We’ll add your number to WhatsApp before '+o.cohort+'.')
 await audit(email,op,id)
 if(o.minutes)appointment=o
 return reply()
 }
 if(op==='correct'){
 check(o.state==='review'&&String(data.note||'').trim().length>=5,'Enter a reason.')
 await run("UPDATE orders SET state='correct',note=?,updated=? WHERE id=?",data.note,now(),id)
 await queue(o,'Please review your receipt',data.note+'\nUpload clearer proof in My coaching. Do not pay again.')
 await audit(email,op,id)
 return reply()
 }
 if(op==='deliver'){
 const text=String(data.plan||'').trim()
 check(o.state==='verified'&&text.length>=10&&text.length<=6000,'Provide 10 to 6,000 characters.')
 if(o.product==='diet')check(await one("SELECT 1 FROM files WHERE id=? AND kind='voice'",id),'Wait for the member’s voice note.')
 if(o.product==='group')check(data.added===true,'Confirm WhatsApp enrolment first.')
 await run("UPDATE orders SET state='done',plan=?,updated=? WHERE id=?",text,now(),id)
 await queue(o,'Your coaching update is ready','Sign in to My coaching to read your update.')
 await audit(email,op,id)
 return reply()
 }
 if(op==='refunded'){
 check(['review','correct','verified','done'].includes(o.state)&&data.confirm===true&&data.ref===o.reference,'Confirm the bank refund first.')
 await run("UPDATE orders SET state='refunded',updated=?,meet=NULL,plan=NULL WHERE id=?",now(),id)
 await queue(o,'Refund recorded','Our team has recorded your refund. Contact support for any questions.')
 await audit(email,op,id)
 return reply()
 }
 check(false,'Unknown action.',404)
 })
 if(appointment)await calendar(appointment)
 return result
}
async function calendar(o,strict=false){
 try{
 const url=await syncCalendar(o)
 if(url)await run("UPDATE orders SET meet=? WHERE id=? AND slot=? AND state='verified'",url,o.id,o.slot)
 }catch(e){await audit('calendar','sync pending',o.id);if(strict)throw e}
}
let activeUploads=0
export async function handle(req,op){
 const bounded=hosted&&['proof','voice','reply'].includes(op)
 if(bounded&&activeUploads>=2)return reply({error:'Upload capacity reached. Please try again shortly.'},{'Retry-After':'10'},503)
 if(bounded)activeUploads++
 try{
 const response=await act(req,op)
 if(req.method==='POST'&&['verifyPayment','correct','deliver','move','proof','refunded'].includes(op)){
  // The order and queued email are already committed. A retry failure cannot undo them.
  try{await flush()}catch{console.error('Mail queue retry unavailable')}
 }
 return response
 }catch(error){
 if(!error.exposed)console.error('Request failed',error.name)
 return reply({error:error.exposed?error.message:'Unable to complete the request. Check My coaching before retrying.'},{},error.exposed?error.status:500)
 }finally{if(bounded)activeUploads--}
}
