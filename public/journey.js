(() => {
 const gallery = document.querySelector('.journey-gallery');
 const orbit = gallery.querySelector('#orbit');
 const slides = gallery.querySelector('#slides');
 const caption = gallery.querySelector('#caption');
 const count = gallery.querySelector('#journey-count');
 const singleColumn = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');

 // Dated milestones follow the competition sequence. Undated portraits sit near their related chapters.
 const entries = [
  {id: 'pre-bodybuilding', caption: 'Pre-bodybuilding fitness transformation'},
  {id: 'early-days', caption: 'Initial bodybuilding days'},
  {id: 'national-debut', caption: 'Training for my first national bodybuilding debut'},
  {id: 'new-training', caption: 'Training days', original: true},
  {id: 'training-together', caption: 'Training together in the gym', original: true},
  {id: 'photoshoot-gym', caption: 'My first professional photoshoot', wide: true},
  {id: 'photoshoot-stairs', caption: 'After winning Miss World'},
  {id: 'new-gym-friends', caption: 'Celebrating with my gym friends', original: true},
  {id: 'asian-championship', caption: 'Winning 3rd place at the 2023 Asian Championship'},
  {id: 'world-stage', caption: 'Competing on stage at the 2023 World Championship'},
  {id: 'podium', caption: 'On the podium', wide: true, existing: true},
  {id: 'world', caption: '2023 World Championships', existing: true},
  {id: 'husband-coach', caption: 'With my husband and world-class coach'},
  {id: 'saree', caption: 'Casual saree posing'},
  {id: 'new-world', caption: 'A proud championship moment', original: true},
  {id: 'new-sons', caption: 'With my two sons', original: true},
  {id: 'new-celebration', caption: 'Celebrating a special achievement', original: true},
  {id: 'new-extreme-pro', caption: 'Extreme Pro Championship in Bengaluru', original: true},
  {id: 'bengaluru-flex', caption: 'Holding my pose at Extreme Pro in Bengaluru', original: true},
  {id: 'gold-pose', caption: 'Under the stage lights in Telangana', original: true},
  {id: 'chief-guest', caption: 'Back at a bodybuilding event, this time as chief guest', original: true},
 ];

 const wrap = index => (index + entries.length) % entries.length;
 const middle = Math.floor(entries.length / 2);
 const distance = (index, active) => wrap(index - active + middle) - middle;
 const thumb = (id, width) => 'assets/journey/' + id + '-' + width + '.webp';

 const cards = entries.map((entry, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'journey-card';
  button.classList.toggle('journey-wide', Boolean(entry.wide));
  button.dataset.index = index;

  const image = document.createElement('img');
  image.alt = '';
  image.draggable = false;
  image.decoding = 'async';
  button.append(image);
  slides.append(button);
  return {button, image};
 });

 let current = 0;
 let drag = null;
 let frame = 0;
 let suppressClick = false;

 function prepareNearby() {
  for (const offset of [0, 1, -1, 2, -2]) {
   const index = wrap(current + offset);
   const entry = entries[index];
   const {image} = cards[index];
   if (image.hasAttribute('src')) continue;
   image.fetchPriority = Math.abs(offset) > 1 ? 'low' : 'auto';
   if (entry.original) {
    image.src = 'assets/journey/' + entry.id + '.webp';
    continue;
   }
   image.sizes = entry.wide
     ? '(max-width: 760px) 76vw, 440px'
     : '(max-width: 760px) 60vw, 320px';
   image.srcset = thumb(entry.id, 360) + ' 360w, ' + thumb(entry.id, 720) + ' 720w';
   image.src = thumb(entry.id, 360);
  }
 }

 function position(button, offset) {
  const angle = offset * .61;
  const depth = 1 - Math.cos(angle);
  button.style.setProperty('--slide-x', Math.sin(angle) * (singleColumn.matches ? 43 : 48) + 'cqw');
  button.style.setProperty('--slide-y', depth * 63 + 'px');
  button.style.setProperty('--slide-yaw', offset * -19 + 'deg');
  button.style.setProperty('--slide-scale', 1 - depth * .47);
  button.style.setProperty('--slide-opacity', Math.max(0, 1 - Math.abs(offset) * .46));
 }

 function render(previous = current) {
  cards.forEach(({button}, index) => {
   const offset = distance(index, current);
   const oldOffset = distance(index, previous);
   const visible = Math.abs(offset) <= 2;

   // Keep a departing card mounted for its fade. Hide the far side of the loop.
   button.hidden = !visible && Math.abs(oldOffset) > 2;
   button.inert = Math.abs(offset) > 1;
   button.tabIndex = offset === 0 ? 0 : -1;
   button.dataset.active = String(offset === 0);
   if (button.hidden) return;
   button.style.zIndex = String(4 - Math.abs(offset));
   button.setAttribute('aria-label', (offset === 0 ? 'Open photo: ' : 'Show photo: ') + entries[index].caption);
   position(button, offset);
  });
  caption.textContent = entries[current].caption;
  count.textContent = (current + 1) + ' / ' + entries.length;
 }

 function activate(index) {
  const previous = current;
  const focusedCard = document.activeElement === cards[current].button;
  current = wrap(index);
  prepareNearby();
  render(previous);
  if (focusedCard) cards[current].button.focus({preventScroll: true});
 }

 gallery.querySelector('#prev').onclick = () => activate(current - 1);
 gallery.querySelector('#next').onclick = () => activate(current + 1);
 slides.addEventListener('click', event => {
  const button = event.target.closest('.journey-card');
  if (!button || (suppressClick && event.detail > 0)) return;
  const index = Number(button.dataset.index);
  if (index !== current) {
   activate(index);
   return;
  }
  const entry = entries[index];
  const source = 'assets/' + (entry.existing ? '' : 'journey/') + entry.id + '.webp';
  openPhotograph(source, entry.caption, cards[index].image.currentSrc || source);
 });

 gallery.addEventListener('keydown', event => {
  const target = {ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: entries.length - 1}[event.key];
  if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  activate(target);
 });

 orbit.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  drag = {id: event.pointerId, x: event.clientX, y: event.clientY, width: orbit.clientWidth,
   time: event.timeStamp, horizontal: false, delta: 0};
 });

 orbit.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const delta = event.clientX - drag.x;
  const vertical = Math.abs(event.clientY - drag.y);
  if (!drag.horizontal) {
   if (vertical > 10 && vertical >= Math.abs(delta)) {
    drag = null;
    return;
   }
   if (Math.abs(delta) < 9 || Math.abs(delta) < vertical * 1.2) return;
   drag.horizontal = true;
   orbit.setPointerCapture(event.pointerId);
   orbit.dataset.dragging = 'true';
  }
  drag.delta = delta;
  if (frame) return;
  frame = requestAnimationFrame(() => {
   frame = 0;
   const pull = Math.min(.98, Math.max(-.98, drag.delta / (drag.width * .29)));
   for (let offset = -2; offset <= 2; offset++) {
    position(cards[wrap(current + offset)].button, offset + pull);
   }
  });
 });

 function endDrag(event, cancelled = false) {
  if (!drag || drag.id !== event.pointerId) return;
  const gesture = drag;
  drag = null;
  if (!gesture.horizontal) return;
  cancelAnimationFrame(frame);
  frame = 0;
  suppressClick = true;
  delete orbit.dataset.dragging;
  const distance = Math.abs(gesture.delta);
  const threshold = Math.max(32, Math.min(86, gesture.width * .12));
  const flick = distance >= 24 && event.timeStamp - gesture.time < 240;
  if (!cancelled && (distance >= threshold || flick)) {
   activate(current + (gesture.delta < 0 ? 1 : -1));
  } else {
   render();
  }
 }

 orbit.addEventListener('pointerup', event => endDrag(event));
 orbit.addEventListener('pointercancel', event => endDrag(event, true));
 orbit.addEventListener('lostpointercapture', event => {
  if (event.target === orbit) endDrag(event, true);
 });
 orbit.addEventListener('pointerleave', event => {
  if (event.pointerId === drag?.id && !drag.horizontal) drag = null;
 });
 singleColumn.addEventListener('change', () => render());
 render();

 if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
   if (!entry.isIntersecting) return;
   prepareNearby();
   observer.disconnect();
  }, {rootMargin: '450px 0px'});
  observer.observe(orbit);
 } else {
  prepareNearby();
 }
})();
