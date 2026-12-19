import {randomUUID} from 'node:crypto'
import {AwsClient} from 'aws4fetch'
import {hosted} from './config.mjs'
import {one,run,check} from './db.mjs'
const e=process.env
let s3
async function object(method,key,mime,body){
 check(hosted&&/^media\/[a-f0-9-]{36}$/.test(key),'Storage unavailable.',503)
 s3??=new AwsClient({accessKeyId:e.S3_ACCESS_KEY_ID,secretAccessKey:e.S3_SECRET_ACCESS_KEY,
  service:'s3',region:e.S3_REGION,retries:1})
 const r=await s3.fetch(e.S3_ENDPOINT+'/'+e.S3_BUCKET+'/'+key,{
  method,headers:body?{'Content-Type':mime}:{},body,redirect:'error',signal:AbortSignal.timeout(18000)
 })
 check(r.ok,'Private storage unavailable. Please try again.',503)
 return r
}
// Upload first, then commit the immutable object pointer with the order.
// Reconcile unreferenced keys separately, including uncertain commits.
export async function stageFile({mime,bytes}){
 if(!hosted)return {mime,bytes}
 const key='media/'+randomUUID()
 await object('PUT',key,mime,bytes)
 return {mime,key}
}
export async function saveFile(id,kind,file){
 const column=hosted?'object_key':'bytes'
 await run(`INSERT INTO files(id,kind,mime,${column}) VALUES(?,?,?,?)
 ON CONFLICT(id,kind) DO UPDATE SET mime=excluded.mime,${column}=excluded.${column}`,
 id,kind,file.mime,hosted?file.key:file.bytes)
}
export async function readFile(id,kind){
 const file=await one('SELECT * FROM files WHERE id=? AND kind=?',id,kind)
 check(file,'File unavailable.',404)
 if(!hosted)return file
 const response=await object('GET',file.object_key)
 return {mime:file.mime,bytes:response.body}
}
