// Portable story review only. The Next.js app uses local routes instead.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {Script} from 'node:vm'
const read=f=>readFileSync('public/'+f,'utf8')
const uri=f=>'data:'+({webp:'image/webp',ttf:'font/ttf',woff:'font/woff'})[f.split('.').at(-1)]+';base64,'+readFileSync('public/'+f).toString('base64')
let html=read('story.html').replace(/<script [^>]*><\/script>/g,'')
const demo='https://pratibha-thapliyal-athletic.heatedacorn16.chatgpt.site/#'
html=html.replace(/href="\/(calls|today|diet|strong-60)\/"/g,(_,route)=>'href="'+demo+route+'"')
html=html.replace(/(href|src|srcset)="(assets\/[^"]+)"/g,(_,tag,f)=>tag+'="'+uri(f)+'"')
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,f)=>'<style>'+read(f).replace(/url\(([^)]+)\)/g,(_,item)=>'url('+uri(item)+')')+'</style>')
const media=read('media.js').replace('img.dataset.src=video?', 'img.dataset.src=video?').replace("const img=card.querySelector('img'), local=photo;", "const img=card.querySelector('img'), local=asset(photo);")
const script=read('script.js').replaceAll("'assets/' + id + '.webp'","asset('assets/' + id + '.webp')").replace("location.replace('/account/')","location.replace('"+demo+"account')")
const gallery=read('journey.js').replace("image.src = 'assets/journey/' + entry.id + '.webp';","image.src = asset('assets/journey/' + entry.id + '.webp');").replace(/image.sizes = entry.wide[\s\S]*?image.src = thumb\(entry.id, 360\);/,"image.src = asset(thumb(entry.id,720));").replace(/const source = (.*?);/,"const source = asset($1);")
const images={}
for(const f of readdirSync('public/assets',{recursive:true}).map(x=>x.replaceAll('\\','/'))){
 if(!f.endsWith('.webp')||f.endsWith('-360.webp')||/^(valley|coach-|championship-|after-|services-)/.test(f))continue
 images['assets/'+f]=uri('assets/'+f)
}
const code=['const assets='+JSON.stringify(images)+';const asset=f=>assets[f]||f;',read('layouts.js'),script,gallery,media].join('\n;\n')
new Script(code)
writeFileSync('Pratibha_Story.html',html.replace('</body>',()=>'<script>'+code+'</script></body>'))
