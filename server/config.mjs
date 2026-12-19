import {existsSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {spawnSync} from 'node:child_process'
const env=process.env
export const live=env.MODE==='live'
export const render=env.DEPLOYMENT==='render'
export const hosted=render||env.DEPLOYMENT==='northflank'
export const merchantEnabled=live&&!hosted
export const gmail=env.MAIL_TRANSPORT==='gmail'
export const testers=(env.STAGING_EMAILS||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
const configuredOrigin=env.APP_ORIGIN||(render?env.RENDER_EXTERNAL_URL:undefined)
export const origin=configuredOrigin||'http://localhost:3000'
export const dir=resolve(env.DATA_DIR||'.data')
export const admin=(env.ADMIN_EMAIL||'admin@example.test').trim().toLowerCase()
export const support=env.SUPPORT_EMAIL||'help@example.test'
export const open=Number(env.OPEN_HOUR||9),close=Number(env.CLOSE_HOUR||17)
export const capacity=Number(env.COHORT_CAPACITY||15)
export const day=86400000, hour=3600000
export const ist=d=>new Date(+d+5.5*hour).toISOString().slice(0,10)
export const cohort=env.COHORT_START||ist(Date.now()+7*day)
export const probe=env.FFPROBE_PATH||'ffprobe'
export function problems(){
 const issues=[]
 if(env.MODE && !['local','live'].includes(env.MODE)) issues.push('MODE invalid')
 if(dir===resolve('public')||dir.startsWith(resolve('public')+sep))issues.push('DATA_DIR must be private')
 if(!/^\d{4}-\d\d-\d\d$/.test(cohort)||!Number.isFinite(Date.parse(cohort))||ist(Date.parse(cohort))!==cohort)issues.push('COHORT_START')
 if(![open,close,capacity].every(Number.isInteger)||open<0||close>24||open>=close||capacity<1)issues.push('Hours or capacity')
 if(env.DEPLOYMENT&&!['render','northflank','disk'].includes(env.DEPLOYMENT))issues.push('DEPLOYMENT')
 if(render&&!gmail)issues.push('MAIL_TRANSPORT invalid')
 if(render&&!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(env.MEDIA_URL||''))issues.push('MEDIA_URL invalid')
 if(hosted&&!live)issues.push('MODE must be live for hosted staging')
 if(live){
 const required='ADMIN_EMAIL SUPPORT_EMAIL COHORT_START APP_SECRET MAIL_FROM GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET GOOGLE_REFRESH_TOKEN GOOGLE_CALENDAR_ID'
 const mail=gmail?'':' SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS'
 const storage=hosted?' DATABASE_URL S3_ENDPOINT S3_REGION S3_BUCKET S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY MEDIA_URL MEDIA_SECRET STAGING_EMAILS':' PAYEE_NAME UPI_ID QR_FILE'
 for(const key of (required+mail+storage).split(' '))if(!env[key]?.trim())issues.push(key+' missing')
 if(env.MAIL_TRANSPORT&&!['gmail','smtp'].includes(env.MAIL_TRANSPORT))issues.push('MAIL_TRANSPORT')
 if(hosted){
  try{
   const db=new URL(env.DATABASE_URL)
   if(!['postgres:','postgresql:'].includes(db.protocol)||db.search||db.hash||!db.password||!/^coaching_app(\.|$)/.test(db.username))throw Error()
  }catch{issues.push('DATABASE_URL invalid')}
  if(!/^https:\/\/[a-z0-9.-]+(?:\/storage\/v1\/s3)?$/i.test(env.S3_ENDPOINT||''))issues.push('S3_ENDPOINT invalid')
  if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(env.S3_BUCKET||''))issues.push('S3_BUCKET invalid')
  if(!/^https?:\/\/[a-z0-9.-]+:\d{1,5}$/i.test(env.MEDIA_URL||''))issues.push('MEDIA_URL invalid')
  if((env.MEDIA_SECRET||'').length<32||env.MEDIA_SECRET===env.APP_SECRET)issues.push('MEDIA_SECRET invalid')
  if(env.STAGING_EMAILS?.trim()&&(!testers.includes(admin)||testers.some(a=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a))))issues.push('STAGING_EMAILS must include ADMIN_EMAIL and contain valid email addresses')
  if(env.GOOGLE_CALENDAR_ID==='primary')issues.push('GOOGLE_CALENDAR_ID must use a dedicated staging calendar')
 }
 if(!configuredOrigin?.trim())issues.push('APP_ORIGIN missing')
 else if(!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin))issues.push('APP_ORIGIN must be HTTPS without a trailing slash')
 if(merchantEnabled&&!existsSync(env.QR_FILE||''))issues.push('QR_FILE unavailable')
 if(env.APP_SECRET?.trim()&&env.APP_SECRET.length<32)issues.push('APP_SECRET too short')
 for(const key of (hosted?['ADMIN_EMAIL','SUPPORT_EMAIL','MAIL_FROM']:['ADMIN_EMAIL','SUPPORT_EMAIL'])){
  const value=env[key]?.trim()
  if(value&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)||/\.test$/i.test(value)))issues.push(key+' invalid')
 }
 if(!gmail&&![465,587].includes(Number(env.SMTP_PORT)))issues.push('Choose secure SMTP port 465 or 587')
 }else if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))issues.push('Use localhost for local mode')
 return issues
}
export const hasProbe=()=>spawnSync(probe,['-version'],{timeout:5000}).status===0
