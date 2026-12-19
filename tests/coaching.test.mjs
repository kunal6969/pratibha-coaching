import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const root=mkdtempSync(join(tmpdir(),'pt-'))
const origin='http://localhost:3000'
Object.assign(process.env,{DATA_DIR:root,MODE:'local',APP_ORIGIN:origin,ADMIN_EMAIL:'admin@example.test',COHORT_START:'',COHORT_CAPACITY:'1',OPEN_HOUR:'9',CLOSE_HOUR:'17'})
const {handle}=await import('../server/api.mjs')
const {database,one,run}=await import('../server/store.mjs')
const {audio}=await import('../server/files.mjs')
const logs=[],info=console.info
console.info=(...a)=>logs.push(a)
after(()=>{console.info=info;database().close();rmSync(root,{recursive:true,force:true})})
async function req(op,body,cookie='',status=200){
 const request=new Request(origin+'/api/'+op,{headers:{host:'localhost:3000',origin,'x-pt':'1',cookie},method:body?'POST':'GET',body:body instanceof FormData?body:JSON.stringify(body)})
 const response=await handle(request,op.split('?')[0])
 const data=response.headers.get('Content-Type').includes('json')?await response.json():{}
 assert.equal(response.status,status,op+' '+(data.error||''))
 return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0]}
}
async function login(email){
 await req('code',{email})
 const code=logs.at(-1)[3].slice(0,6)
 const r=await req('verify',{email,code})
 await req('verify',{email,code},'',400)
 return r.cookie
}
const receipt=(id,ref)=>{
 const f=new FormData(); f.append('id',id);f.append('reference',ref)
 f.append('file',new File([readFileSync('public/assets/hills.webp')],'sample.webp',{type:'image/webp'}));return f
}
const wav=seconds=>{const r=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','anullsrc=r=8000:cl=mono','-t',String(seconds),'-f','wav','pipe:1'],{maxBuffer:6000000});assert.equal(r.status,0,'FFmpeg needed for voice tests');return r.stdout}
let user,staff,other
test('OTP is single use and only the configured address gets staff access',async()=>{
 user=await login('member@example.test');other=await login('second@example.test');staff=await login('admin@example.test')
 assert.equal((await req('state',undefined,user)).staff,false)
 assert.equal((await req('state',undefined,staff)).staff,true)
 await req('order',{product:'diet'},'',401)
 await req('retry',{},user,403)
})
test('Private call, overlap protection, two emails, one free change, delivery',async()=>{
 const product='60',ref='111222333444'
 const {slots}=await req('slots',{product})
 assert.ok(slots.length>5)
 const {id}=await req('order',{product,price:1,slot:slots[0]},user)
 assert.equal(one('SELECT price FROM orders WHERE id=?',id).price,1000)
 await req('order',{product,slot:slots[4]},user,409)
 await req('order',{product:'30',slot:slots[1]},other,409)
 await req('proof',receipt(id,ref),user)
 assert.ok(logs.at(-1)[3].includes('12 hours'))
 await req('file?id='+id+'&kind=proof',undefined,other,404)
 await req('file?id='+id+'&kind=proof',undefined,staff)
 const data={id,match:true,ref,paid:1000}
 await req('verifyPayment',data,user,403)
 await req('verifyPayment',{...data,paid:500},staff,400)
 await req('verifyPayment',data,staff)
 assert.equal(logs.at(-1)[2],'Payment verified')
 await req('verifyPayment',data,staff,400)
 await req('move',{id,slot:slots[3]},user)
 await req('move',{id,slot:slots[5]},user,400)
 const plan='An example written follow-up.'
 await req('deliver',{id,plan},staff)
 assert.equal((await req('state',undefined,user)).orders[0].plan,plan)
 assert.deepEqual((await req('state',undefined,other)).orders,[])
})
test('Invalid and oversized bodies receive client errors even without Content-Length',async()=>{
 const post=body=>handle(new Request(origin+'/api/slots',{method:'POST',body,headers:{host:'localhost:3000',origin,'x-pt':'1'}}),'slots')
 for(const invalid of ['{','null','[]',''])assert.equal((await post(invalid)).status,400)
 assert.equal((await post(' '.repeat(24001))).status,413)
})
test('A committed payment submission stays successful if the mail job cannot be leased',async()=>{
 const {id}=await req('order',{product:'diet'},other)
 const ref='444333222111'
 database().exec("CREATE TRIGGER test_fail_lease BEFORE UPDATE OF attempts ON mail BEGIN SELECT RAISE(ABORT,'Synthetic retry failure'); END")
 try{
  await req('proof',receipt(id,ref),other)
  assert.equal(one('SELECT state FROM orders WHERE id=?',id).state,'review')
  assert.equal(one('SELECT count(*) n FROM mail WHERE sent IS NULL').n,1)
 }finally{database().exec('DROP TRIGGER test_fail_lease')}
 await req('retry',{},staff)
 await req('refunded',{id,ref,confirm:true},staff)
})
test('Diet chart locked before payment, correction, voice validation and fulfilment',async()=>{
 const {id}=await req('order',{product:'diet'},user)
 const clip=new FormData();clip.append('id',id);clip.append('file',new File([wav(2)],'sample.wav',{type:'audio/wav'}))
 await req('voice',clip,user,403)
 await req('proof',receipt(id,'111222333444'),user,409)
 const ref='222333444555'
 await req('proof',receipt(id,ref),user)
 await req('correct',{id,note:'Include reference number'},staff)
 const competing=await req('order',{product:'diet'},other)
 await req('proof',receipt(competing.id,ref),other,409)
 await req('cancel',{id:competing.id},other)
 await req('proof',receipt(id,ref),user)
 await req('verifyPayment',{id,ref,paid:400,match:true},staff)
 await req('deliver',{id,plan:'Before receiving note'},staff,400)
 await req('voice',clip,user)
 await req('file?id='+id+'&kind=voice',undefined,other,404)
 await req('file?id='+id+'&kind=voice',undefined,staff)
 await req('reply',clip,user,403)
 await req('reply',clip,staff)
 await req('file?id='+id+'&kind=reply',undefined,user,403)
 await req('deliver',{id,plan:'One month example'},staff)
 await req('file?id='+id+'&kind=reply',undefined,user)
 await req('file?id='+id+'&kind=reply',undefined,other,404)
 await assert.rejects(audio({type:'audio/wav'},wav(305)))
})
test('Group requires permission, enforces last seat and manual addition',async()=>{
 const details={product:'group',phone:'9000000000'}
 await req('order',details,user,400)
 const {id}=await req('order',{...details,consent:true},user)
 await req('order',{...details,phone:'9000000001',consent:true},other,409)
 const ref='333444555666'
 await req('proof',receipt(id,ref),user)
 await req('verifyPayment',{id,ref,paid:5000,match:true},staff)
 const plan='Weekly Meet and group schedule'
 await req('deliver',{id,plan},staff,400)
 await req('deliver',{id,plan,added:true},staff)
 await req('deliver',{id,plan,added:true},staff,400)
 assert.ok(one("SELECT 1 FROM audit WHERE order_id=? AND event='whatsapp_number_visibility_v1'",id))
 await req('refunded',{id,ref,confirm:true},staff)
 assert.equal((await req('state',undefined,user)).seats,1)
 assert.equal((await req('state',undefined,staff)).jobs.find(o=>o.id===id).state,'refunded')
 await req('refunded',{id,ref,confirm:true},staff,400)
})
test('Past appointment cannot be confirmed by staff',async()=>{
 const product='30',ref='666555444333'
 const {slots}=await req('slots',{product})
 const {id}=await req('order',{product,slot:slots[0]},other)
 await req('proof',receipt(id,ref),other)
 run('UPDATE orders SET slot=1 WHERE id=?',id)
 await req('verifyPayment',{id,ref,paid:500,match:true},staff,409)
 assert.equal(one('SELECT state FROM orders WHERE id=?',id).state,'review')
})
test('Expired holds cannot be paid, logout removes access',async()=>{
 const {id}=await req('order',{product:'diet'},other)
 run('UPDATE orders SET deadline=1 WHERE id=?',id)
 await req('proof',receipt(id,'555666777888'),other,403)
 await req('logout',{},other)
 assert.equal((await req('state',undefined,other)).email,null)
})
test('Story has 21 entries, all assets and a real booking link',()=>{
 const rows=readFileSync('public/journey.js','utf8').split('const entries = [')[1].split('];')[0].trim().split('\n')
 assert.equal(rows.length,21)
 for(const row of rows){
 const id=row.split("'")[1]
 assert.ok(!['ms-india','new-posing'].includes(id))
 assert.ok(existsSync('public/assets/'+(row.includes('existing: true')?'':'journey/')+id+'.webp'),id)
 if(!row.includes('original: true'))for(const w of [360,720])assert.ok(existsSync('public/assets/journey/'+id+'-'+w+'.webp'))
 }
 assert.match(readFileSync('public/story.html','utf8'),/href="\/calls\/" class="book"/)
})
