import {handle} from '../../../server/api.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export async function GET(req,{params}){return handle(req,(await params).op)}
export const POST=GET
