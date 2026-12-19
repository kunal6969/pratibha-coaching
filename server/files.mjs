import {spawn} from 'node:child_process'
import {check} from './store.mjs'
import {probe} from './config.mjs'
export function photo(bytes){
 if(bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a')return 'image/png'
 if(bytes.subarray(0,3).toString('hex')==='ffd8ff')return 'image/jpeg'
 if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return 'image/webp'
 check(false,'Use a PNG, JPEG or WebP screenshot.')
}
const formats={'audio/mpeg':'mp3','audio/mp3':'mp3','audio/wav':'wav','audio/x-wav':'wav','audio/webm':'matroska','audio/mp4':'mov','audio/x-m4a':'mov','audio/ogg':'ogg'}
export async function audio(file,bytes){
 const mime=file.type.split(';')[0]
 check(Object.hasOwn(formats,mime),'Use MP3, M4A, WAV, WebM or Ogg audio.')
 // Read packet timestamps even when mobile recordings omit container duration.
 const valid=await new Promise(resolve=>{
 const child=spawn(probe,['-v','error','-protocol_whitelist','pipe','-f',formats[mime],'-show_entries','stream=codec_type:packet=pts_time,duration_time','-of','json','pipe:0'],{timeout:15000,stdio:['pipe','pipe','ignore']})
 let json=''
 child.stdin.on('error',()=>{});child.stdin.end(bytes)
 child.on('error',()=>resolve(false))
 child.stdout.on('data',b=>{json+=b;if(json.length>5000000)child.kill()})
 child.on('close',code=>{
 try{
 const {streams,packets}=JSON.parse(json)
 const first=+packets[0].pts_time
 const length=packets.reduce((m,p)=>Math.max(m,+p.pts_time+(Number(p.duration_time)||0)-first),0)
 resolve(code===0&&streams.length===1&&streams[0].codec_type==='audio'&&length>0&&length<=300.05)
 }catch{resolve(false)}
 })
 })
 check(valid,'Could not verify this clip. Please use audio up to five minutes or contact support.')
 return mime
}
