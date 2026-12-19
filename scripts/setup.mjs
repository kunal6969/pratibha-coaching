import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
if(existsSync('.env.local')){
 console.log('Keeping the existing .env.local unchanged.')
}else{
 const text=readFileSync('.env.example','utf8').replace(/^APP_SECRET=$/m,'APP_SECRET='+randomBytes(32).toString('hex'))
 writeFileSync('.env.local',text,{flag:'wx',mode:0o600})
 console.log('Created a local rehearsal configuration and a private session secret.')
}
