import {AsyncLocalStorage} from 'node:async_hooks'
import pg from 'pg'
import * as local from './store.mjs'
import {hosted,problems} from './config.mjs'
export {hash,token,check} from './store.mjs'

const context=new AsyncLocalStorage()
let pool,tail=Promise.resolve()
function connect(){
 if(!pool){
  if(problems().length)throw Error('Incomplete configuration')
  const ca=process.env.DATABASE_CA?.replaceAll('\\n','\n')
  pool=new pg.Pool({connectionString:process.env.DATABASE_URL,
   ssl:{rejectUnauthorized:true,...(ca?{ca}:{})},max:4,connectionTimeoutMillis:8000,
   idleTimeoutMillis:15000,allowExitOnIdle:true,
   // Use a direct or session-mode connection, never a transaction pooler.
   onConnect:client=>client.query("SET statement_timeout = '8s'; SET search_path TO pg_catalog, coaching, pg_temp"),
   types:{getTypeParser:(oid,format)=>oid===20?Number:pg.types.getTypeParser(oid,format)}})
  pool.on('error',()=>console.error('Database connection interrupted'))
 }
 return pool.connect()
}
// Each SQLite transaction owns the single local connection across async calls.
// Postgres uses a checked-out connection and one transaction-scoped lock for
// cross-process booking, session, payment and outbox decisions in this pilot.
async function scope(fn,write=false){
 if(context.getStore())return fn(context.getStore())
 if(!hosted){
  const next=tail.then(()=>context.run(local,async()=>{
   if(!write)return fn(local)
   const db=local.database()
   db.exec('BEGIN IMMEDIATE')
   try{const result=await fn(local);db.exec('COMMIT');return result}
   catch(error){db.exec('ROLLBACK');throw error}
  }))
  tail=next.catch(()=>{})
  return next
 }
 const client=await connect()
 let discard=false
 try{
  if(!write)return await fn(client)
  await client.query('BEGIN')
  await client.query('SELECT pg_advisory_xact_lock(49017322)')
  const value=await context.run(client,()=>fn(client))
  await client.query('COMMIT')
  return value
 }catch(error){
  if(write)try{await client.query('ROLLBACK')}catch{discard=true}
  throw error
 }finally{client.release(discard)}
}
function query(op,sql,args){
 return scope(async db=>{
  if(!hosted)return db[op](sql,...args)
  let i=0
  const {rows,rowCount}=await db.query(sql.replaceAll('?',()=>'$'+(++i)),args)
  return op==='one'?rows[0]:op==='all'?rows:{changes:rowCount}
 })
}
export const tx=fn=>scope(fn,true)
export const one=(sql,...args)=>query('one',sql,args)
export const all=(sql,...args)=>query('all',sql,args)
export const run=(sql,...args)=>query('run',sql,args)
export const audit=(actor,event,id)=>run('INSERT INTO audit(actor,event,order_id,at) VALUES(?,?,?,?)',actor,event,id,Date.now())
export async function rate(k,max,ms){
 const now=Date.now()
 await run('DELETE FROM limits WHERE expires<=?',now)
 const n=await one('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET count=limits.count+1 RETURNING count',k,now+ms)
 local.check(n.count<=max,'Too many requests. Please try again later.',429)
}
export async function closePool(){if(pool)await pool.end()}
