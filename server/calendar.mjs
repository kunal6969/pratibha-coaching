import {live,day,hour,open,close,ist} from './config.mjs'
import {all,check} from './db.mjs'
const e=process.env
const root='https://www.googleapis.com/calendar/v3'
const events=root+'/calendars/'+encodeURIComponent(e.GOOGLE_CALENDAR_ID||'primary')+'/events'
const stamp=x=>new Date(x).toISOString()
let access,until=0
export async function google(url,method,body){
 if(Date.now()>until){
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',signal:AbortSignal.timeout(10000),body:new URLSearchParams({
 client_id:e.GOOGLE_CLIENT_ID,client_secret:e.GOOGLE_CLIENT_SECRET,refresh_token:e.GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'})})
 check(r.ok,'Google connection unavailable. Contact support.',503)
 const data=await r.json();access=data.access_token;until=Date.now()+1000*(data.expires_in-90)
 }
 return fetch(url,{method,cache:'no-store',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
}
export async function busy(){
 if(!live)return []
 const id=e.GOOGLE_CALENDAR_ID
 const r=await google(root+'/freeBusy','POST',{timeMin:stamp(Date.now()),timeMax:stamp(Date.now()+32*day),items:[{id}]})
 check(r.ok,'Calendar unavailable. Please try again.',503)
 const calendars=(await r.json()).calendars||{};const c=calendars[id]||(Object.keys(calendars).length===1?Object.values(calendars)[0]:null)
 check(c?.busy&&!c.errors?.length,'Unable to read availability.',503)
 return c.busy.map(x=>[Date.parse(x.start),Date.parse(x.end)])
}
export async function slots(minutes,blocks,except=''){
 const now=Date.now(), duration=minutes*60000
 const taken=await all("SELECT slot,minutes FROM orders WHERE id<>? AND slot IS NOT NULL AND state IN ('draft','review','verified','done','correct') AND (state!='draft' OR deadline>?)",except,now)
 const exclusions=blocks.concat(taken.map(o=>[o.slot,o.slot+o.minutes*60000]))
 const start=Date.parse(ist(now)+'T00:00:00+05:30')
 const out=[]
 for(let d=start;d<start+31*day;d+=day){
 if(new Date(d+6*hour).getUTCDay()===0)continue
 for(let s=d+open*hour;s+duration<=d+close*hour;s+=hour/2)
 if(s>=now+24*hour&&!exclusions.some(([a,b])=>s<b&&s+duration>a))out.push(s)
 }
 return out
}
export async function syncCalendar(o){
 if(!live)return ''
 const id='pt'+o.id
 const url=events+'/'+id
 const body={summary:'Private coaching with Pratibha',start:{dateTime:stamp(o.slot)},end:{dateTime:stamp(o.slot+60000*o.minutes)}}
 let response=await google(url,'GET')
 if(response.status===404){
 const blocked=await busy()
 check(!blocked.some(([a,b])=>o.slot<b&&o.slot+60000*o.minutes>a),'Calendar conflict. Contact the member to arrange a replacement or refund.',409)
 response=await google(events+'?conferenceDataVersion=1','POST',{...body,id,conferenceData:{createRequest:{requestId:id,conferenceSolutionKey:{type:'hangoutsMeet'}}}})
 }else if(response.ok){
 const existing=await response.json()
 check(existing.status!=='cancelled','Event cancelled. Check the calendar.',409)
 if(Date.parse(existing.start.dateTime)===o.slot&&existing.hangoutLink)return existing.hangoutLink
 response=await google(url,'PATCH',body)
 }
 check(response.ok,'Calendar sync failed. Retry from Staff.',503)
 const event=await response.json()
 check(event.hangoutLink?.startsWith('https://meet.google.com/'),'Meet link pending. Retry from Staff.',503)
 return event.hangoutLink
}
