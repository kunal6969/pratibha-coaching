import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {randomBytes} from 'node:crypto'
const target=process.argv.includes('--render')?'render':'northflank'
const path='.env.'+target+'.local'
const template=readFileSync('ops/'+target+'.env.example','utf8')
if(process.argv[2]==='init'){
 if(existsSync(path))console.log('Private staging file present. Left unchanged.')
 else{
  const contents=template.replace(/^(APP_SECRET|MEDIA_SECRET)=$/gm,(_,k)=>k+'='+randomBytes(32).toString('hex'))
  writeFileSync(path,contents,{flag:'wx',mode:0o600})
  console.log('Private staging file created. Rehearsal configuration unchanged.')
 }
}else{
 const values=existsSync(path)?parseEnv(readFileSync(path,'utf8')):{}
 const keys=Object.keys(parseEnv(template))
 for(const key of keys)process.env[key]=values[key]||''
 const {problems}=await import('../server/config.mjs')
 const issues=problems()
 const bad=new Set()
 if(values.MODE!=='live')bad.add('MODE')
 if(values.DEPLOYMENT!==target)bad.add('DEPLOYMENT')
 if(target==='render'&&values.MEDIA_URL!=='http://127.0.0.1:8080')bad.add('MEDIA_URL')
 if(values.MAIL_TRANSPORT!=='gmail')bad.add('MAIL_TRANSPORT')
 for(const k of ['ADMIN_EMAIL','SUPPORT_EMAIL','MAIL_FROM']){
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values[k]||'')||values[k]?.endsWith('.test'))bad.add(k)
 }
 for(const k of ['COHORT_CAPACITY','OPEN_HOUR','CLOSE_HOUR'])if(issues.includes('Hours or capacity'))bad.add(k)
 if(issues.includes('Use a dedicated staging calendar'))bad.add('GOOGLE_CALENDAR_ID')
 for(const key of keys){
  const status=!values[key]?.trim()?'missing':bad.has(key)||issues.some(s=>s.startsWith(key))?'invalid':'present'
  console.log(key,status)
  if(status!=='present'&&key!=='DATABASE_CA')process.exitCode=1
 }
 if(issues.length)process.exitCode=1
}
