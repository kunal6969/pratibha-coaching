import {live,problems,hasProbe,origin} from '../server/config.mjs'
console.log('Node',process.version,live?'Live':'Local rehearsal',origin)
const issues=problems()
if(+process.versions.node.split('.')[0]<24)issues.push('Use Node 24')
if(!hasProbe())issues.push('Install FFmpeg with ffprobe for voice notes')
if(issues.length){console.error(issues.join('\n'));process.exitCode=1}
else console.log('Configuration checks passed. No external calls or credential tests performed.')
