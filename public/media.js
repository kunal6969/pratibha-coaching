(()=>{
const news=[
['Times of India via inkl','How a thyroid disorder led me to the gym and national gold','assets/press/0.webp','www.inkl.com/news/mom-who-hit-gym-due-to-thyroid-disorder-now-a-national-body-building-champion'],
['ANI via LatestLY','Uttarakhand CM Pushkar Singh Dhami honours Pratibha Thapliyal',null,'www.latestly.com/agency-news/sports-news-uttarakhand-cm-pushkar-singh-dhami-honours-international-bodybuilder-pratibha-thapliyal-7313183.html'],
['Lokmat Times · ANI','Recognition in Uttarakhand for international bodybuilding','assets/press/2.webp','www.lokmattimes.com/other-sports/uttarakhand-cm-pushkar-singh-dhami-honours-international-bodybuilder-pratibha-thapliyal'],
['ETV Bharat · Hindi','The road to gold at the 2023 Miss India championship','assets/press/3.webp','www.etvbharat.com/hindi/delhi/bharat/uttarakhand-first-female-bodybuilder-pratibha-thapliyal-won-gold-in-13th-ibbf-miss-india-bodybuilding-competition-2023/na20230311191839094094122'],
['Asianet Newsable','CM Dhami celebrates Pratibha’s bodybuilding achievements','assets/press/4.webp','newsable.asianetnews.com/sports/cm-dhami-honours-bodybuilder-pratibha-thapliyal-for-achievements-articleshow-iegr2rv'],
['Drishti IAS','Selected for the 2023 Asian and World Championships','assets/press/5.webp','www.drishtiias.com/state-pcs-current-affairs/uttarakhand-pratibha-thapliyal-selected-for-asia-world-bodybuilding-championship'],
['The Pioneer','Uttarakhand’s Chief Minister honours Pratibha','assets/press/6.webp','pioneeredge.in/?p=170487'],
['DNP India','From a thyroid diagnosis to a national bodybuilding title','assets/press/7.webp','www.dnpindia.in/sports/uttarakhand-woman-wins-national-bodybuilding-championship/193595/'],
['Garhwal Post','Gold in Indore in 2026','assets/press/8.webp','garhwalpost.in/?p=102749'],
['Garhwal Post','Chief Minister Dhami felicitates Pratibha Thapliyal','assets/press/9.webp','garhwalpost.in/?p=100160'],
['Garhwal Post','Speaker Ritu Khanduri Bhushan honours Pratibha','assets/press/10.webp','garhwalpost.in/?p=100431']
];
const videos=['PmH-VYzHuqo?si=_PRMPgbXNxyNCzBv','dP_sr0osslY?si=hdBaUFSD_ZzpHpaJ','3nKpmz12Gdo?si=e-kWscsak7R6gcJ1','3ikEHwfjZLk?si=m2RMlkiqOivMpAQc','eGgG91SVixE?si=A003crzbID2YVVai'];
function build(id,items){
 const root=document.getElementById(id), video=id==='videos', noun=video?'video':'article';
 const rail=document.createElement('div');
 rail.className='reel';
 rail.innerHTML='<div class="arc"></div><div class="gallery-controls"><button aria-label="Previous '+noun+'">‹</button><span aria-live="polite"></span><button aria-label="Next '+noun+'">›</button></div>';
 root.querySelector('h2').after(rail);
 const arc=rail.firstChild, n=items.length;
 let active=0, start=null, dragged=false, ready=false;
 const cards=items.map((entry,i)=>{
  const card=document.createElement('a');
  const [name,title,photo,url]=video?['YouTube','','assets/journey/'+['national-debut','world','asian-championship','early-days','photoshoot-stairs'][i]+'-720.webp','youtu.be/'+entry]:entry;
  card.href='https://'+url;card.target='_blank';card.rel='noopener noreferrer';card.draggable=false;
  card.innerHTML='<div class="still"><img alt="" decoding="async"></div>'+(video?'':'<small>'+name+'</small><strong>'+title+'</strong>')+'<b>'+(video?'Watch on YouTube':'Read article')+' ↗</b>';
  if(video)card.setAttribute('aria-label','Watch video '+(i+1)+' on YouTube');
  const img=card.querySelector('img'), local=photo;
  if(!photo){card.classList.add('text-only');img.parentElement.remove()} else {
  img.dataset.src=video?'https://i.ytimg.com/vi/'+entry.split('?')[0]+'/mqdefault.jpg':local;
  img.onerror=()=>{img.onerror=null;if(video)img.src=local;else{card.classList.add("text-only");img.parentElement.remove()}};
  }
  card.onclick=e=>{
   if(dragged && e.detail){e.preventDefault();return}
   if(active!==i){e.preventDefault();show(i)}
  };
  arc.append(card);return card;
 });
 function show(index,offset=0){
  active=(index+n)%n;
  cards.forEach((card,i)=>{
   const d=(i-active+n+Math.floor(n/2))%n-Math.floor(n/2);
   card.tabIndex=d? -1:0;card.setAttribute('aria-hidden',!!d);
   const img=card.querySelector('img');
   if(img && ready && Math.abs(d)<=2 && !img.hasAttribute('src'))img.src=img.dataset.src;
   card.style.visibility=Math.abs(d)>1?"hidden":"visible";
   card.style.zIndex=5-Math.abs(d);
   card.style.opacity=d===0?1:Math.abs(d)===1?.55:0;
   card.style.pointerEvents=Math.abs(d)>1?'none':'auto';
   const x=d+offset;
   card.style.transform='translate3d('+x*94+'%,'+Math.abs(x)*5+'%,0) rotateY('+(-x*17)+'deg) scale('+(1-Math.abs(x)*.17)+')';
  });
  if(!offset)rail.querySelector('span').textContent=String(active+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
 }
 show(0);
 new IntersectionObserver(([entry],obs)=>{if(entry.isIntersecting){ready=true;show(active);obs.disconnect()}},{rootMargin:'800px'}).observe(root);
 rail.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>show(active+(i?1:-1)));
 rail.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show(active+(e.key==='ArrowRight'?1:-1));cards[active].focus({preventScroll:true})}};
 arc.onpointerdown=e=>{if(e.isPrimary && e.button===0){start=e.clientX;dragged=false}};
 arc.onpointermove=e=>{
  if(start===null||!e.isPrimary)return;
  const dx=e.clientX-start;
  if(Math.abs(dx)>7 || dragged){
   dragged=true;arc.setPointerCapture(e.pointerId);arc.classList.add('moving');
   show(active,Math.max(-1,Math.min(1,dx/cards[0].offsetWidth)));
  }
 };
 arc.onpointerup=arc.onpointercancel=e=>{
  if(start===null||!e.isPrimary)return;
  const dx=e.clientX-start;start=null;arc.classList.remove('moving');
  show(active+(dragged&&e.type==='pointerup'&&Math.abs(dx)>32?-Math.sign(dx):0));
 };
}
build('press',news);build('videos',videos);
})();
