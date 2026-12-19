import {test} from 'node:test'
import assert from 'node:assert/strict'
process.env.MODE='live'
process.env.GOOGLE_CALENDAR_ID='primary'
const {syncCalendar,busy}=await import('../server/calendar.mjs')
test('Calendar receives a single event per order and reuses it after a retry',async t=>{
 let event=null,created=0
 const link='https://meet.google.com/abc-defg-hij'
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
 if(url.endsWith('/token'))return Response.json({access_token:'fake',expires_in:3600})
 if(url.endsWith('/freeBusy'))return Response.json({calendars:{primary:{busy:[]}}})
 if(opts.method==='GET')return event?Response.json(event):new Response('',{status:404})
 if(opts.method==='POST')created++
 event={...event,...JSON.parse(opts.body),hangoutLink:link}
 return Response.json(event)
 })
 const o={slot:Date.now()+172800000,minutes:60,id:'abc123'}
 assert.deepEqual(await busy(),[])
 assert.equal(await syncCalendar(o),link)
 assert.equal(await syncCalendar(o),link)
 assert.equal(await syncCalendar({...o,slot:o.slot+3600000}),link)
 assert.equal(Date.parse(event.start.dateTime),o.slot+3600000)
 assert.equal(created,1)
})
test('A failed calendar check never turns into open slots',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({calendars:{primary:{errors:[{reason:'unavailable'}]}}}))
 await assert.rejects(busy())
})
