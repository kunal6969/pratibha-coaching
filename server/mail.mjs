import nodemailer from 'nodemailer'
import {origin,live,support,hosted,testers,gmail} from './config.mjs'
import {one,run,tx} from './db.mjs'
import {google} from './calendar.mjs'
let transport
export async function send(email,subject,body){
 if(!live){console.info('[LOCAL MAIL]',email,subject,body);return}
 const e=process.env, port=+e.SMTP_PORT
 if(hosted&&!testers.includes(email))throw Error('Recipient outside staging')
 if(gmail){
  transport??=nodemailer.createTransport({streamTransport:true,buffer:true,newline:'windows'})
  const {message}=await transport.sendMail({from:e.MAIL_FROM,to:email,subject,text:body,replyTo:support})
  const r=await google('https://gmail.googleapis.com/gmail/v1/users/me/messages/send','POST',{raw:message.toString('base64url')})
  if(!r.ok||!(await r.json()).id)throw Error('Gmail delivery failed')
  return
 }
 transport??=nodemailer.createTransport({host:e.SMTP_HOST,port,secure:port===465,requireTLS:true,
 auth:{user:e.SMTP_USER,pass:e.SMTP_PASS},connectionTimeout:10000,socketTimeout:20000})
 await transport.sendMail({from:e.MAIL_FROM,to:email,subject,text:body,replyTo:support})
}
export function queue(o,subject,text){
 return run('INSERT INTO mail(email,subject,body,due) VALUES(?,?,?,?)',o.email,subject,
  'Order '+o.id+' | ₹'+o.price+'\n\n'+text+'\n\nMy coaching: '+origin+'/today/\nHelp: '+support,Date.now())
}
export async function flush(){
 for(let i=0;i<20;i++){
 const job=await tx(async()=>{
 const j=await one('SELECT * FROM mail WHERE sent IS NULL AND due<=? ORDER BY id LIMIT 1',Date.now())
 if(j)await run('UPDATE mail SET due=?,attempts=attempts+1 WHERE id=?',Date.now()+120000,j.id)
 return j})
 if(!job)return
 try{await send(job.email,job.subject,job.body)
 await run("UPDATE mail SET sent=?,body='' WHERE id=?",Date.now(),job.id)}
 catch{await run('UPDATE mail SET due=? WHERE id=?',Date.now()+Math.min(3600000,60000*2**job.attempts),job.id);console.error('Delivery pending for job',job.id)}
 }
}
