import {flush} from '../server/mail.mjs'
import {closePool} from '../server/db.mjs'
import {problems} from '../server/config.mjs'
try{
 if(problems().length)throw Error()
 await flush()
}catch{console.error('Mail job could not complete. Check configuration and database connectivity.');process.exitCode=1}
finally{await closePool()}
