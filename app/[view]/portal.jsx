'use client'
import {useEffect,useState,useRef} from 'react'
const price=n=>'₹'+Number(n).toLocaleString('en-IN')
const date=s=>new Date(+s+19800000).toISOString().slice(0,10)
const time=ms=>new Date(ms).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'})
const day=s=>new Date(s).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
const when=s=>day(s)+', '+time(s)+' IST'
const path=(id,kind)=>'/api/file/?id='+id+'&kind='+kind
const states={draft:['Awaiting payment','भुगतान बाकी'],review:['Payment under review','भुगतान की जाँच'],correct:['Clearer receipt needed','साफ़ रसीद भेजें'],verified:['Payment verified','भुगतान सत्यापित'],done:['Delivered','उपलब्ध'],expired:['Hold expired','समय समाप्त'],cancelled:['Cancelled','रद्द'],refunded:['Refund recorded','रिफ़ंड दर्ज']}
async function api(op,data){
 const file=data instanceof FormData
 const res=await fetch('/api/'+op+'/',{method:data?'POST':'GET',cache:'no-store',headers:{'x-pt':'1',...file?{}:{'Content-Type':'application/json'}},body:file?data:JSON.stringify(data)})
 const result=await res.json().catch(()=>null)
 if(!res.ok||!result)throw Error(result?.error||(res.status>=500?'The site is temporarily unavailable. Please try again shortly.':'Please try again.'))
 return result
}

function Calendar({product,slot,select,t}){
 const [list,set]=useState(null),[month,show]=useState(''),[picked,pick]=useState(''),[error,fail]=useState(''),[attempt,retry]=useState(0)
 useEffect(()=>{
 let active=true
 set(null);fail('')
 api('slots',{product}).then(({slots})=>{
 if(!active)return
 if(slot&&!slots.includes(slot))select(null)
 set(slots);const first=slots.includes(slot)?slot:slots[0]
 if(first){pick(date(first));show(date(first).slice(0,7))}
 }).catch(e=>{if(active)fail(e.message)})
 return ()=>{active=false}
 },[product,attempt])
 if(error)return <p role="alert">{error} <button onClick={()=>retry(attempt+1)}>Retry</button></p>
 if(!list)return <p role="status">{t('Checking availability…','खाली समय देख रहे हैं…')}</p>
 if(!list.length)return <p>{t('No times available in the next month.','अगले महीने में समय उपलब्ध नहीं है।')}</p>
 const months=[...new Set(list.map(s=>date(s).slice(0,7)))],i=months.indexOf(month)
 const start=new Date(month+'-01T00:00Z'),count=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate()
 const options=list.filter(s=>date(s)===picked)
 const change=j=>{show(months[j]);pick('');select(null)}
 return <div className="stack">
 <div className="barMonth"><button aria-label="Previous month" disabled={!i} onClick={()=>change(i-1)}>‹</button>
 <strong>{start.toLocaleString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'})}</strong>
 <button aria-label="Next month" disabled={i>=months.length-1} onClick={()=>change(i+1)}>›</button></div>
 <div className="cal">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><small key={d}>{d}</small>)}
 {Array.from({length:count},(_,j)=>{
 const d=month+'-'+String(j+1).padStart(2,'0')
 return <button key={d} aria-label={day(d)} style={j?{}:{gridColumnStart:start.getUTCDay()+1}} disabled={!list.some(s=>date(s)===d)} aria-pressed={picked===d} onClick={()=>{pick(d);select(null)}}>{j+1}</button>
 })}</div>
 <strong>{picked?day(picked)+' | IST':t('Select an available date','उपलब्ध तारीख चुनें')}</strong>
 <div className="set">{options.map(s=><button key={s} aria-pressed={slot===s} onClick={()=>select(s)}>{time(s)}</button>)}</div>
 </div>
}

function Voice({order,send,t,answer=false}){
 const [clip,set]=useState(null),[playing,url]=useState(''),[recording,setRecording]=useState(false),[seconds,tick]=useState(0),[err,fail]=useState('')
 const rec=useRef(null)
 useEffect(()=>{if(clip){const u=URL.createObjectURL(clip);url(u);return ()=>URL.revokeObjectURL(u)}},[clip])
 useEffect(()=>()=>{rec.current?.stream.getTracks().forEach(x=>x.stop())},[])
 async function record(){
 let stream
 try{
 fail('');stream=await navigator.mediaDevices.getUserMedia({audio:true})
 const r=rec.current=new MediaRecorder(stream),parts=[]
 r.ondataavailable=e=>parts.push(e.data)
 const start=Date.now()
 r.onstop=()=>{clearInterval(timer);clearTimeout(end);stream.getTracks().forEach(x=>x.stop());setRecording(false);set(new File(parts,'note',{type:(parts[0]?.type||r.mimeType||'audio/webm').split(';')[0]}))}
 r.start();setRecording(true);tick(0)
 const timer=setInterval(()=>tick(Math.floor((Date.now()-start)/1000)),500)
 const end=setTimeout(()=>{if(r.state==='recording')r.stop()},299000)
 }catch{stream?.getTracks().forEach(x=>x.stop());fail('Microphone unavailable. Upload a recording instead.')}
 }
 return <div className="stack"><p>{answer?'Attach a private reply of up to five minutes. Deliver the written chart to release both.':t('Tell us about your goals, typical meals, allergies and food preferences. English, Hindi or Hinglish. Up to five minutes, 12 MB.','लक्ष्य, रोज़ का खाना, एलर्जी और पसंद बताएं। हिंदी, इंग्लिश या हिंग्लिश। अधिकतम पाँच मिनट, 12 MB।')}</p>
 <button onClick={()=>recording?rec.current.stop():record()}>{recording?'Stop • '+seconds+'s':t('Record a voice note','रिकॉर्ड करें')}</button>
 {err&&<small>{err}</small>}
 <label>{t('Or choose an audio file','या ऑडियो चुनें')}<input type="file" accept="audio/*" disabled={recording} onChange={e=>set(e.target.files[0])}/></label>
 {clip&&!recording&&<><audio controls src={playing}/><button className="primary" onClick={()=>{const f=new FormData();f.append('file',clip);f.append('id',order.id);send(answer?'reply':'voice',f)}}>{answer?'Attach voice reply':t('Share with the coaching team','टीम को भेजें')}</button></>}</div>
}

function Staff({o,send,service}){
 const [ref,reference]=useState(''),[paid,amount]=useState(''),[match,checked]=useState(false),[reason,explain]=useState(''),[plan,write]=useState(o.plan||''),[added,confirm]=useState(false)
 const id=o.id
 return <details><summary>{service(o)} / {states[o.state][0]}<small>{o.email}</small></summary>
 <div className="stack"><small>{id} • {price(o.price)}<br/>Received {when(o.submitted)}{o.state==='review'&&<> • Respond by {when(o.submitted+43200000)}</>}</small>
 {o.slot&&<strong>{when(o.slot)}</strong>}{o.phone&&<p>Group {o.cohort} / +91 {o.phone}</p>}
 <details><summary>Receipt and transaction reference</summary><p>{o.reference}</p><img className="proof" src={path(id,'proof')} alt="UPI receipt" loading="lazy"/></details>
 {o.state==='review'&&<>
 <label>Credited UTR from bank<input inputMode="numeric" value={ref} onChange={e=>reference(e.target.value)}/></label>
 <label>Amount credited in rupees<input type="number" value={paid} onChange={e=>amount(e.target.value)}/></label>
 <label><input type="checkbox" checked={match} onChange={e=>checked(e.target.checked)}/>I checked the credit in the receiving account.</label>
 <button className="primary" onClick={()=>send('verifyPayment',{id,ref,paid,match})}>Verify and notify</button>
 <label>Reason for requesting a clearer receipt<input value={reason} onChange={e=>explain(e.target.value)}/></label><button onClick={()=>send('correct',{id,note:reason})}>Request clearer proof</button></>}
 {o.state==='correct'&&<p>{o.note}</p>}
 {['verified','done'].includes(o.state)&&<>
 {o.minutes>0&&o.state==='verified'&&(o.meet?<a href={o.meet}>Open Google Meet</a>:<button onClick={()=>send('sync',{id})}>Retry calendar sync</button>)}
 {o.product==='diet'&&(o.voice?<audio controls preload="none" src={path(id,'voice')}/>:<small>Waiting for a voice note</small>)}
 {o.product==='diet'&&o.voice===1&&o.state==='verified'&&<details><summary>{o.hasReply?'Voice reply attached • replace':'Add voice reply'}</summary><Voice answer order={o} send={send} t={en=>en}/></details>}
 {o.state==='verified'&&<>
 {o.product==='group'&&<label><input type="checkbox" checked={added} onChange={e=>confirm(e.target.checked)}/>I added this member to WhatsApp.</label>}
 <label>{o.product==='group'?'Welcome, schedule and weekly Meet link':o.product==='diet'?'One-month diet chart':'Written follow-up plan'}<textarea rows="8" maxLength={6000} value={plan} onChange={e=>write(e.target.value)}/></label>
 <button className="primary" onClick={()=>send('deliver',{id,plan,added})}>Deliver to member</button></>}
 {o.state==='done'&&<p className="mail">{o.plan}</p>}</>}
 {o.state==='refunded'?<p>External refund recorded {when(o.updated)}.</p>:<button className="plain" onClick={()=>{const ref=prompt('After issuing the refund in your bank and cancelling any event or group access, enter the original UTR to record it.');if(ref)send('refunded',{id,ref,confirm:true})}}>Record external refund</button>}
 </div></details>
}

export default function Portal({view}){
 const [s,set]=useState(null),[hi,lang]=useState(false),[loading,wait]=useState(false),[err,fail]=useState(''),[message,notify]=useState('')
 const [email,address]=useState(''),[sent,requested]=useState(false),[code,pin]=useState('')
 const [product,choose]=useState(view==='diet'?'diet':view==='strong-60'?'group':'60'),[slot,select]=useState(null),[phone,number]=useState(''),[consent,allow]=useState(false)
 const [,tick]=useState(0)
 const [intent,sign]=useState(false),[moving,move]=useState(''),[start,selectNew]=useState(null)
 const t=(a,b)=>hi?b:a
 const personal=['account','today','admin'].includes(view)
 const title={today:t('My coaching','मेरी कोचिंग'),account:t('My account','मेरा खाता'),admin:'Staff desk',calls:t('Talk to Pratibha','प्रतिभा से बात करें'),diet:t('Personal diet chart','निजी डाइट चार्ट'),'strong-60':t('Strong in 60','60 दिन की ट्रेनिंग')}[view]
 const service=o=>o.product==='group'?t('Strong in 60','60 दिन की ट्रेनिंग'):o.product==='diet'?t('Personal diet chart','निजी डाइट चार्ट'):o.minutes+t(' minute call',' मिनट की कॉल')
 const load=async()=>set(await api('state'))
 useEffect(()=>{lang(localStorage.getItem('pt-lang')==='hi');load().catch(e=>fail(e.message))},[])
 useEffect(()=>{
  const deadlines=s?.orders?.filter(o=>o.state==='draft').map(o=>o.deadline)||[]
  if(!deadlines.length)return
  let timer
  const refresh=()=>{
   clearTimeout(timer)
   const now=Date.now()
   tick(now)
   const next=Math.min(...deadlines.filter(d=>d>now))
   if(Number.isFinite(next))timer=setTimeout(refresh,next-now+5)
  }
  refresh()
  document.addEventListener('visibilitychange',refresh)
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
 },[s])
 useEffect(()=>{document.documentElement.lang=hi?'hi':'en'},[hi])
 async function task(fn){
 if(loading)return
 wait(true);fail('');notify('')
 try{await fn()}catch(e){fail(e.message);window.scrollTo(0,0)}finally{wait(false)}
 }
 function send(op,data){return task(async()=>{
 await api(op,data);await load();move('');selectNew(null)
 notify(t('Changes saved.','जानकारी सहेजी गई।'));window.scrollTo(0,0)
 })}
 function begin(){if(!s.email){sign(true);return}
 task(async()=>{await api('order',{product,slot,phone,consent});location.assign('/today/')})}
 function proof(e,id){
 e.preventDefault()
 const f=new FormData(e.currentTarget);f.append('id',id)
 send('proof',f)
 }
 function auth(){return <form className="stack" onSubmit={e=>{e.preventDefault();task(async()=>{
 if(!sent){await api('code',{email});requested(true)}
 else{await api('verify',{email,code});await load();sign(false);requested(false);pin('')}
 })}}>
 <h2>{t('Sign up or sign in','खाता बनाएँ या साइन इन करें')}</h2>
 <label>{t('Email','ईमेल')}<input required type="email" autoComplete="email" value={email} readOnly={sent} onChange={e=>address(e.target.value)}/></label>
 {sent&&<><label>{t('Six-digit code','छह अंकों का कोड')}<input inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" onChange={e=>pin(e.target.value)} value={code}/></label>
 <small>{s.live?t('Check your email. The code expires in 10 minutes.','ईमेल देखें। कोड 10 मिनट तक मान्य है।'):'Read the code in your local server terminal.'}</small></>}
 <button className="primary">{sent?t('Verify email','ईमेल सत्यापित करें'):t('Send a code','कोड भेजें')}</button>
 {sent&&<button type="button" className="plain" onClick={()=>requested(false)}>{t('Change email or resend','ईमेल बदलें या फिर भेजें')}</button>}
 {!personal&&!s.hosted&&<button type="button" className="plain" onClick={()=>sign(false)}>{t('Back','वापस')}</button>}
 </form>}
 function offer(){return <>
 {view==='calls'?<>
 <p>{t('Meet Pratibha privately on Google Meet. Your coach prepares a brief and Pratibha sends a written plan after the call.','Google Meet पर प्रतिभा से व्यक्तिगत बात करें। कोच आपकी जानकारी तैयार करेंगे और कॉल के बाद प्रतिभा लिखित प्लान भेजेंगी।')}</p>
 <div className="set">{['30','60','120'].map(m=><button key={m} aria-pressed={product===m} onClick={()=>{choose(m);select(null)}}>{m} {t('min','मिनट')} / {price(s.prices[m])}</button>)}</div>
 <Calendar key={product} {...{product,slot,select,t}}/>
 <small>{t('One free change at least 12 hours ahead. Contact us for late requests or missed calls.','12 घंटे पहले एक बार मुफ़्त बदलाव। देर होने या कॉल छूटने पर संपर्क करें।')}</small>
 {slot&&<strong>{when(slot)}</strong>}</>:view==='diet'?<>
 <h2>{t('One month','एक महीना')} / ₹400</h2><p>{t('After we verify payment, send a voice note of up to five minutes. Tell us what you eat and what you want to change. Your chart will appear in My coaching.','भुगतान की जाँच के बाद पाँच मिनट तक का वॉइस नोट भेजें। अपनी दिनचर्या और लक्ष्य बताएं। चार्ट मेरी कोचिंग में मिलेगा।')}</p>
 </>:<>
 <h2>{t('60 days','60 दिन')} / ₹5,000</h2>
 <p>{t('Daily workouts and meal plans, a private WhatsApp group and weekly Google Meet sessions.','रोज़ का व्यायाम व डाइट प्लान, WhatsApp समूह और साप्ताहिक Google Meet सेशन।')}</p>
 <strong>{t('Starts','शुरुआत')} {day(s.cohort)} / {s.seats} {t('places left','स्थान बाकी')}</strong>
 <label>{t('WhatsApp number (+91)','WhatsApp नंबर (+91)')}<input type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={e=>number(e.target.value.replace(/\D/g,''))}/></label>
 <label><input type="checkbox" checked={consent} onChange={e=>allow(e.target.checked)}/>{t('Add me to the group after verification. Other members may see my number.','सत्यापन के बाद मुझे समूह में जोड़ें। अन्य सदस्य मेरा नंबर देख सकते हैं।')}</label>
 </>}
 <small>{t('Payment by UPI. We check your receipt within 12 hours.','UPI से भुगतान। रसीद की जाँच 12 घंटों के भीतर होगी।')}</small>
 <button className="primary" disabled={view==='calls'?!slot:product==='group'&&(!consent||!s.seats||!/^[6-9]\d{9}$/.test(phone))} onClick={begin}>{s.email?t('Reserve and continue','बुकिंग जारी रखें'):t('Continue with email','ईमेल से आगे बढ़ें')} / {price(s.prices[product])}</button></>}
 function order(o){
 const id=o.id
 const state=o.state==='draft'&&o.deadline<=Date.now()?'expired':o.state
 const draft=state==='draft'
 return <article key={id} className="stack">
 <h2>{service(o)}</h2><div className="line"><strong>{t(...states[state])}</strong><span className="num">{price(o.price)}</span></div>
 <small>{id}</small>
 {o.slot&&<strong>{when(o.slot)}</strong>}
 {o.phone&&<p>{day(o.cohort)} / +91 {o.phone}</p>}
 {draft&&<>
 <small>{t('Hold ends','समय सीमा')} {when(o.deadline)}</small>
 {s.merchant?<div className="payee"><img src="/api/qr/" alt="Merchant UPI QR" width="192"/><strong>{s.merchant.name}</strong><p>{s.merchant.upi}</p>
 <a href={'upi://pay?'+new URLSearchParams({pa:s.merchant.upi,pn:s.merchant.name,am:String(o.price),cu:'INR',tn:id})}>{t('Open UPI app','UPI ऐप खोलें')}</a></div>:<p>Practice only. Use a fictional 12-digit reference and a sample image.</p>}
 </>}
 {o.state==='correct'&&<p>{o.note} / {t('Do not pay again.','दोबारा भुगतान न करें।')}</p>}
 {(draft||o.state==='correct')&&<form className="stack" onSubmit={e=>proof(e,id)}>
 <label>{t('UPI reference (12 digits)','UPI संदर्भ (12 अंक)')}<input name="reference" inputMode="numeric" required pattern="[0-9]{12}"/></label>
 <label>{t('Payment screenshot, up to 5 MB','भुगतान स्क्रीनशॉट, 5 MB तक')}<input type="file" name="file" required accept="image/jpeg,image/png,image/webp"/></label>
 <small>{t('Hide unrelated bank details. Never share your PIN.','बैंक की अन्य जानकारी छिपाएँ। PIN कभी साझा न करें।')}</small>
 <button className="primary">{t('Submit for review','जाँच के लिए भेजें')}</button>
 {draft&&<button type="button" className="plain" onClick={()=>send('cancel',{id})}>{t('Cancel unpaid reservation','बिना भुगतान की बुकिंग रद्द करें')}</button>}
 </form>}
 {['expired','cancelled'].includes(state)&&<p>{t('Already paid? Contact support with your order ID. Do not pay again.','भुगतान कर दिया? ऑर्डर नंबर के साथ संपर्क करें। दोबारा भुगतान न करें।')} <a href={'mailto:'+s.support+'?subject='+encodeURIComponent('Payment help for order '+id)}>{s.support}</a></p>}
 {o.state==='review'&&<p>{t('We’ll email you by ','ईमेल मिलने का समय ')}{when(o.submitted+43200000)}</p>}
 {o.state==='verified'&&(o.minutes?<>{o.meet?<a className="primary" href={o.meet}>Join Google Meet</a>:<p>{s.live?t('Meeting link pending. Refresh or contact support.','मीटिंग लिंक जल्द आएगा।'):'Practice booking. No external meeting created.'}</p>}
 {!o.moved&&o.slot>Date.now()+43200000?(moving===id?<><Calendar product={o.product} slot={start} select={selectNew} t={t}/><button disabled={!start} onClick={()=>send('move',{id,slot:start})}>{t('Confirm free change','बदलाव की पुष्टि करें')}</button><button onClick={()=>move('')}>{t('Keep my time','समय न बदलें')}</button></>:<button onClick={()=>{selectNew(null);move(id)}}>{t('Reschedule once','समय बदलें')}</button>):<small>{t('Contact support for changes.','बदलाव के लिए संपर्क करें।')}</small>}</>:o.product==='diet'?(o.voice?<p>{t('Voice note received. Your chart is being prepared.','वॉइस नोट मिल गया। चार्ट बन रहा है।')}</p>:<Voice order={o} send={send} t={t}/>):<p>{t('Your place is confirmed. We’ll add you to WhatsApp before the start date.','स्थान पक्का है। शुरुआत से पहले आपको WhatsApp में जोड़ेंगे।')}</p>)}
 {o.state==='done'&&o.hasReply===1&&<><strong>{t('Coach’s voice reply','कोच का वॉइस नोट')}</strong><audio controls src={path(id,'reply')}/></>}
 {o.plan&&<><h3>{t('Your plan','आपका प्लान')}</h3><div className="mail">{o.plan.split(/(https:\/\/meet\.google\.com\/[\w-]+)/).map((x,i)=>i%2?<a key={i} href={x}>Google Meet</a>:x)}</div><button onClick={()=>window.print()}>{t('Print or save as PDF','प्रिंट या PDF')}</button></>}
 </article>
 }
 return <><header><div className="bar"><a className="brand" href="/">Pratibha Thapliyal</a><nav><button className="plain" onClick={()=>{localStorage.setItem('pt-lang',hi?'en':'hi');lang(!hi)}}>{hi?'English':'हिन्दी'}</button><a href="/today/">{t('My coaching','मेरी कोचिंग')}</a>{s?.staff&&<a href="/admin/">Staff</a>}</nav></div></header>
 <main className="shell"><section className="intro"><a href="/#services">{t('← Services','← सेवाएँ')}</a><h1>{title}</h1><div className="portrait"><img alt="" src="/assets/coach-cutout-480.webp"/></div></section>
 <section className="sheet" aria-busy={loading}>
 {err&&<p role="alert">{err}</p>}{message&&<p role="status">{message}</p>}
 {!s?(!err?<p>Loading…</p>:<a href="">Retry</a>):<>
 {s.hosted&&<small className="notice">Private staging. Use approved test accounts and fictional receipts. Do not pay.</small>}
 {!s.live&&<small className="notice">Local rehearsal. Use fictional details only. No payments or external messages.</small>}
 {s.email&&<div className="line"><small>{s.email}</small><button className="plain" onClick={()=>task(async()=>{await api('logout',{});location.reload()})}>{t('Sign out','साइन आउट')}</button></div>}
 <fieldset disabled={loading} className="stack">
 {!s.email&&(intent||personal||s.hosted)?auth():!personal?offer():view==='admin'?s.staff?<><p>Orders needing review appear first. Pending emails: {s.mailPending}</p><button onClick={()=>send('retry',{})}>Retry due emails</button>{s.jobs.length?s.jobs.map(o=><Staff key={o.id+o.state} {...{o,service,send}}/>):<small>No receipts to review.</small>}</>:<p>Staff only.</p>:<>
 {s.orders.length?s.orders.map(order):<p>{t('Your bookings and plans will appear here.','आपकी बुकिंग और प्लान यहाँ दिखेंगे।')}</p>}
 <a href="/#services">{t('Browse services','सेवाएँ देखें')}</a></>}
 </fieldset>
 {loading&&<small role="status">{t('Working…','कृपया प्रतीक्षा करें…')}</small>}
 <small>{t('Need help?','सहायता चाहिए?')} <a href={'mailto:'+s.support}>{s.support}</a></small>
 </>}
 </section></main></>
}
