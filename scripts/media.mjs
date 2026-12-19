import {mediaServer} from '../server/media.mjs'
import {hasProbe} from '../server/config.mjs'
if(!hasProbe())throw Error('ffprobe unavailable')
mediaServer(process.env.MEDIA_SECRET).listen(Number(process.env.PORT||8080),process.env.MEDIA_LOOPBACK==='1'?'127.0.0.1':'0.0.0.0',()=>process.send?.('ready'))
