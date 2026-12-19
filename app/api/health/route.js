import {problems} from '../../../server/config.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export function GET(){
 const ok=problems().length===0
 return new Response(ok?'ok':'configuration incomplete',{status:ok?200:503,headers:{'Cache-Control':'no-store'}})
}
