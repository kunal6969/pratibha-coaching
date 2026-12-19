import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes,createHmac } from 'node:crypto'
import {dir,live,hosted,problems} from './config.mjs'
let db
export function database(){
 if(hosted)throw Error('Local storage unavailable on hosted staging')
 if(db)return db
 if(problems().length)throw new Error('Configuration incomplete. Run npm run doctor.')
 mkdirSync(dir,{recursive:true,mode:0o700})
 db=new DatabaseSync(join(dir,live?'live.sqlite':'practice.sqlite'))
 db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY,digest TEXT,until_ms INTEGER,tries INTEGER,sent INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,email TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,count INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS orders(
 id TEXT PRIMARY KEY,email TEXT,product TEXT,price INTEGER,state TEXT,created INTEGER,deadline INTEGER,
 slot INTEGER,minutes INTEGER,phone TEXT,cohort TEXT,reference TEXT,submitted INTEGER,verified INTEGER,
 note TEXT,plan TEXT,meet TEXT,moved INTEGER DEFAULT 0,updated INTEGER);
 CREATE INDEX IF NOT EXISTS owner ON orders(email,created);
 CREATE UNIQUE INDEX IF NOT EXISTS ref ON orders(reference) WHERE state IN ('review','verified','done');
 CREATE TABLE IF NOT EXISTS files(id TEXT,kind TEXT,mime TEXT,bytes BLOB,PRIMARY KEY(id,kind),FOREIGN KEY(id) REFERENCES orders(id));
 CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY,email TEXT,subject TEXT,body TEXT,due INTEGER,attempts INTEGER DEFAULT 0,sent INTEGER);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT,event TEXT,order_id TEXT,at INTEGER);`)
 return db
}
export const one=(sql,...args)=>database().prepare(sql).get(...args)
export const all=(sql,...args)=>database().prepare(sql).all(...args)
export const run=(sql,...args)=>database().prepare(sql).run(...args)
export const token=()=>randomBytes(32).toString('hex')
const localKey=token()
export const hash=s=>createHmac('sha256',live?process.env.APP_SECRET:localKey).update(s).digest('hex')
export function check(ok,message,status=400){if(!ok)throw Object.assign(new Error(message),{status,exposed:true})}
