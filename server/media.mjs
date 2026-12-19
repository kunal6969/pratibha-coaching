import {timingSafeEqual} from 'node:crypto'
import {createServer} from 'node:http'
import sharp from 'sharp'
import {audio,photo} from './files.mjs'
import {hosted} from './config.mjs'
import {check} from './store.mjs'

export async function validate(proof,type,bytes){
 if(!proof)return {mime:await audio({type},bytes),bytes}
 const mime=photo(bytes)
 try{
  const image=sharp(bytes,{limitInputPixels:16000000,failOn:'warning'})
  const meta=await image.metadata()
  if('image/'+meta.format!==mime||(meta.pages||1)>1)throw Error()
  // Normalise orientation and strip ancillary data, including GPS metadata.
  const clean=await image.rotate().resize({width:3000,height:3000,fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer()
  if(clean.length>5*1024*1024)throw Error()
  return {mime:'image/webp',bytes:clean}
 }catch{check(false,'Unable to read the image. Choose a smaller, clear screenshot.')}
}

export async function processFile(proof,file){
 const bytes=Buffer.from(await file.arrayBuffer())
 if(!hosted)return validate(proof,file.type,bytes)
 const response=await fetch(process.env.MEDIA_URL+(proof?'/image':'/audio'),{
  method:'POST',headers:{authorization:'Bearer '+process.env.MEDIA_SECRET,'content-type':file.type||'application/octet-stream'},
  body:bytes,signal:AbortSignal.timeout(22000),redirect:'error'
 })
 check(response.status!==422,proof?'Use a valid PNG, JPEG or WebP screenshot.':'Use valid audio up to five minutes.')
 check(response.ok,'Media validation unavailable. Please try again.',503)
 if(proof)return {mime:'image/webp',bytes:Buffer.from(await response.arrayBuffer())}
 return {mime:(await response.json()).mime,bytes}
}

export function mediaServer(secret){
 check(secret?.length>=32,'MEDIA_SECRET missing or invalid')
 const expected=Buffer.from('Bearer '+secret)
 let active=0
 const server=createServer(async(req,res)=>{
  const finish=(status,data)=>{res.writeHead(status,{'cache-control':'no-store'});res.end(data)}
  if(req.method==='GET'&&req.url==='/health')return finish(200,'ok')
  const auth=Buffer.from(req.headers.authorization||'')
  if(auth.length!==expected.length||!timingSafeEqual(auth,expected))return finish(403)
  const proof=req.url==='/image'
  if(req.method!=='POST'||(!proof&&req.url!=='/audio'))return finish(404)
  const size=Number(req.headers['content-length'])
  if(!(size>0&&size<=(proof?5:12)*1024*1024))return finish(413)
  if(active>=2)return finish(503)
  active++
  try{
   const chunks=[]
   for await(const chunk of req)chunks.push(chunk)
   const result=await validate(proof,req.headers['content-type']||'',Buffer.concat(chunks))
   finish(200,proof?result.bytes:JSON.stringify({mime:result.mime}))
  }catch(error){finish(error.exposed?422:500)}
  finally{active--}
 })
 server.requestTimeout=20000
 return server
}
