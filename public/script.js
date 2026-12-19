const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const sections=all('#public section');
const url=new URL(location.href);
let version=url.searchParams.get('layout')?.toUpperCase();
let preview=Object.keys(layouts).includes(version);
if(!preview)version='comparison';
const design=$('#design'),stage=$('#stage'), viewer=$('#viewer');
let chapter=2;
function route(initial=false){
 const id=location.hash.slice(1);
 if(id==='login')return location.replace('/account/');
 const target=sections.find(section=>section.id===id);
 if(target && (!initial || id!=='home'))target.scrollIntoView({behavior:'instant'});
 paint();
}
function openPhotograph(src, caption, previewSrc = src) {
 const image = viewer.querySelector('img');
 image.src = previewSrc;
 image.alt = caption;
 viewer.querySelector('p').textContent = caption;
 viewer.showModal();

 if (previewSrc !== src) {
  const full = new Image();
  full.src = src;
  full.decode().then(() => {
   if (viewer.open && image.src === previewSrc) image.src = full.src;
  }).catch(() => {});
 }
}
function show(id){
 openPhotograph('assets/' + id + '.webp', photos[id]);
}
viewer.onclick=e=>{if(e.target===viewer||e.target.closest('button'))viewer.close()};
function card(id){
 const b=document.createElement('button');b.type='button';b.className='photo';b.dataset.id=id;
 b.setAttribute('aria-label','View photo · '+photos[id]);
 const image = document.createElement('img');
 image.loading = 'lazy';
 image.decoding = 'async';
 image.src = 'assets/' + id + '.webp';
 image.alt = photos[id];
 b.append(image);
 b.onclick=()=>show(id);return b;
}
function swipes(node,change){
 let x=0,y=0;
 node.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 node.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
 if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.35)change(dx<0?1:-1)},{passive:true});
 node.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();change(e.key==='ArrowRight'?1:-1)}});
}
function place(element,[x,y,w,h,tilt=0]){
 Object.assign(element.style,{left:x/4+'%',top:y/3+'%',width:w/4+'%',height:h/3+'%'});
 element.style.setProperty('--tilt',tilt+'deg');element.dataset.side=Math.sign(x-200);
}
function timeline(){
 const order=[0,1,4,3,2];
 [...stage.querySelectorAll('button')].forEach((el,i)=>{
  const offset=(i-chapter+7)%5;
  place(el,layouts.C.frames[order[offset]].slice(1));el.style.zIndex=[1,2,4,2,1][offset];
  el.onclick=()=>{if(chapter===i)show(el.dataset.id);else{chapter=i;timeline()}};
  el.setAttribute('aria-label',(i===chapter?'Open ':'Centre ')+photos[el.dataset.id]);
 });
}
swipes(stage,d=>{if(version==='C'){chapter=(chapter+d+5)%5;timeline()}});
const comparison = $('.comparison');
for (const controls of all('[data-carousel]')) {
 const pane = document.getElementById(controls.dataset.carousel);
 const images = [...pane.querySelectorAll('img')];
 const counter = controls.querySelector('[role="status"]');
 const label = pane.id === 'before-photos' ? 'Before' : 'After';
 let photoIndex = 0;

 function changePhoto(step) {
  images[photoIndex].setAttribute('aria-hidden', 'true');
  photoIndex = (photoIndex + step + images.length) % images.length;
  images[photoIndex].removeAttribute('aria-hidden');
  counter.textContent = (photoIndex + 1) + ' / ' + images.length;
  counter.setAttribute('aria-label', label + ' photo ' + (photoIndex + 1) + ' of ' + images.length);
 }

 controls.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => changePhoto(Number(button.dataset.step)));
 });
 swipes(pane, changePhoto);
}

function render(){
 const showComparison = version === 'comparison';
 $('#transformation').classList.toggle('has-comparison', showComparison);
 comparison.hidden = !showComparison;
 stage.hidden = showComparison;
 if (showComparison) return;
 stage.replaceChildren();stage.dataset.version=version;
 all('#design button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===version));
 const l=layouts[version],m=document.createElement('div');m.className='mirror';
 place(m,[l.mirror[0],l.mirror[1],l.mirror[2]*2,l.mirror[3]*2]);
 if(version==='D')m.innerHTML='<span><small>AGE</small>41</span>';
 stage.append(m);
 if(version==='D')stage.insertAdjacentHTML('beforeend','<div class="ring"></div>');
 const list=version==='C'?[0,1,4,3,2].map(i=>l.frames[i]):l.frames;
 list.forEach(([id,...pos])=>{const b=card(id);place(b,pos);stage.append(b)});
 if(version==='D')stage.insertAdjacentHTML('beforeend','<div class="ring near"></div>');
 if(version==='C')timeline();
}
if(preview){
 design.hidden=false;
 Object.keys(layouts).forEach(key=>{
 let b=document.createElement('button');b.textContent=key;b.title=layouts[key].name;b.setAttribute('aria-label',key+' · '+b.title);
 b.onclick=()=>{version=key;chapter=2;let u=new URL(location.href);u.searchParams.set('layout',key);u.hash='transformation';history.replaceState(null,'',u);render();paint()};
 $('#design div').append(b);
 });
}
render();
const compactMotion = matchMedia('(max-width: 760px), (pointer: coarse)');
const atmospheres = sections.map(section => {
 const atmosphere = document.createElement('div');
 atmosphere.className = 'gold-atmosphere';
 atmosphere.setAttribute('aria-hidden', 'true');
 const halo = document.createElement('div');
 halo.className = 'gold-bloom';
 atmosphere.append(halo);
 const parent = section.id === 'home' ? section.querySelector('.vista') : section;
 parent.prepend(atmosphere);
 return atmosphere;
});

function updateDust() {
 atmospheres.forEach((atmosphere, sectionNumber) => {
  const sectionId = sections[sectionNumber].id;
  const framesPortrait = ['home', 'coach', 'services'].includes(sectionId);
  const count = motion.matches ? 8
   : compactMotion.matches ? (framesPortrait ? 19 : 11)
   : sectionId === 'home' ? 54 : framesPortrait ? 38 : 22;
  const existing = atmosphere.querySelector('.gold-dust');
  if (existing?.childElementCount === count) return;

  const dust = document.createElement('div');
  dust.className = 'gold-dust';
  for (let index = 0; index < count; index++) {
   const offset = index + sectionNumber * 13;
   const spark = document.createElement('i');
   const bright = index % 7 === 0;
   spark.className = bright ? 'gold-spark gold-star' : 'gold-spark';
   const x = ((offset * 61.37 + index * index * .29) % 94) + 3;
   const depth = (offset * 17 % 97) / 97;
   const y = 23 + 77 * Math.sqrt((offset * 41.73 % 100) / 100);
   spark.style.left = x + '%';
   spark.style.top = y + '%';
   spark.style.setProperty('--spark-size', (bright ? 2.4 + depth : .9 + depth * 2.5) + 'px');
   spark.style.setProperty('--spark-duration', (6.6 + (offset * 11 % 51) * .15) + 's');
   spark.style.setProperty('--spark-delay', -(offset % 37) * .46 + 's');
   spark.style.setProperty('--spark-drift', (8 + offset * 7 % 32) * (x < 50 ? -1 : 1) + 'px');
   spark.style.setProperty('--spark-rise', (64 + depth * 92) + 'px');
   dust.append(spark);
  }
  if (existing) existing.replaceWith(dust);
  else atmosphere.append(dust);
 });
}
updateDust();
compactMotion.addEventListener('change', updateDust);
motion.addEventListener('change', updateDust);

if ('IntersectionObserver' in window) {
 const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   entry.target.classList.replace('awaiting-entry', 'has-entered');
   reveal.unobserve(entry.target);
  }
 });
 const revealTargets = all('.split .model, .split .copy, .storytext, .comparison, .challenge, #journey h2, .journey-gallery');
 const belowFold = revealTargets.filter(node => node.getBoundingClientRect().top >= innerHeight);
 for (const node of belowFold) {
  node.classList.add('awaiting-entry');
  reveal.observe(node);
 }

 const prepareSlides = new IntersectionObserver(entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   for (const image of entry.target.querySelectorAll('img')) {
    image.loading = 'eager';
    image.decode().catch(() => {});
   }
   prepareSlides.unobserve(entry.target);
  }
 }, {rootMargin: '420px 0px'});
 prepareSlides.observe(comparison);
}

const header = $('header');
const publicHome = $('#public');
let pending = false;
let parallaxWasEnabled = false;

function paint() {
 pending = false;
 const viewportHeight = innerHeight;
 const homepageVisible = !publicHome.hidden;
 const parallax = !motion.matches && !compactMotion.matches;
 if (!parallax && parallaxWasEnabled) {
  for (const section of sections) {
   for (const property of ['--mist', '--halo-offset', '--portrait-offset', '--copy-offset', '--beam-travel']) {
    section.style.removeProperty(property);
   }
  }
  stage.style.removeProperty('--gleam');
  for (const card of stage.querySelectorAll('button')) card.style.removeProperty('--move');
 }
 parallaxWasEnabled = parallax;
 const positions = homepageVisible ? sections.map(section => section.getBoundingClientRect()) : [];

 header.classList.toggle('solid', scrollY > 35 || !homepageVisible);

 for (const [index, section] of sections.entries()) {
  const rect = positions[index];
  const visible = Boolean(rect && rect.bottom > 0 && rect.top < viewportHeight);
  section.classList.toggle('motion-active', visible && parallax);
  section.classList.toggle('embers-active', visible && !motion.matches);
  if (!visible) continue;


  if (!parallax) continue;

  const center = (rect.top + rect.height / 2 - viewportHeight / 2) / viewportHeight;
  const travel = Math.max(-1, Math.min(1, center));
  const motionStyle = section.style;
  motionStyle.setProperty('--mist', (-travel * 104).toFixed(1) + 'px');
  motionStyle.setProperty('--halo-offset', (-travel * 61).toFixed(1) + 'px');
  if (section.id === 'services') motionStyle.setProperty('--portrait-offset', (travel * 46).toFixed(1) + 'px');
  if (section.id !== 'journey') motionStyle.setProperty('--copy-offset', (travel * 23).toFixed(1) + 'px');
  motionStyle.setProperty('--beam-travel', (travel * 36).toFixed(1) + '%');

  if (section.id === 'transformation' && !stage.hidden) {
   stage.style.setProperty('--gleam', travel * 90 + '%');
   for (const card of stage.querySelectorAll('button')) {
    card.style.setProperty('--move', travel * Number(card.dataset.side) * 54 + 'px');
   }
  }
 }

}
function refresh(){if(!pending){pending=true;requestAnimationFrame(paint)}}
window.addEventListener('scroll',refresh,{passive:true});window.addEventListener('resize',refresh);
window.addEventListener('hashchange',()=>route());motion.addEventListener('change',refresh);compactMotion.addEventListener('change',refresh);
route(true);
document.getElementById("copyright-year").textContent = new Date().getFullYear();
