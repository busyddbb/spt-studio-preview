const films = window.SPT_FILMS;
const filmBase = 'https://busyddbb.github.io/spt-studio-preview/film-library/films/';
const screen = document.querySelector('.screen');
const strip = document.querySelector('.strip');
const disc = document.querySelector('.disc');
const dialog = document.querySelector('dialog');
const video = dialog.querySelector('video');
const message = dialog.querySelector('p');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let selected = -1;
let spin;
let wheelAt = -Infinity;
let startX;
let startY;

function select(index) {
  index = (index + films.length) % films.length;
  if (index === selected) return;
  const film = films[index];
  const previous = selected;
  selected = index;
  const url = 'frames/' + film.id + '.webp';
  const image = screen.children[index];
  image.src = url;
  screen.querySelector('.active')?.classList.remove('active');
  image.classList.add('active');
  disc.style.setProperty('--art', 'url("' + url + '")');
  disc.setAttribute('aria-label', '播放《' + film.title + '》');
  document.querySelector('#selection').textContent = film.title + '，' + film.genre + '，' + film.duration;
  strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const frame = strip.children[index];
  frame.setAttribute('aria-current', 'true');
  frame.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced.matches ? 'instant' : 'smooth'});
  spin?.cancel();
  if (previous >= 0 && !reduced.matches) {
    spin = disc.querySelector('.print').animate([{rotate:'-18deg'}, {rotate:'0deg'}], {duration:350,easing:'cubic-bezier(.2,0,0,1)'});
  }
}

films.forEach((film, index) => {
  const still = new Image();
  still.alt = '';
  screen.append(still);
  const frame = document.createElement('button');
  frame.className = 'frame';
  frame.setAttribute('aria-label', '选择《' + film.title + '》');
  const thumb = new Image();
  thumb.src = 'covers/' + film.id + '.webp';
  thumb.alt = '';
  frame.append(thumb);
  frame.addEventListener('click', () => select(index));
  strip.append(frame);
});
select(0);
document.querySelector('.next').onclick = () => select(selected + 1);
document.querySelector('.prev').onclick = () => select(selected - 1);
screen.addEventListener('wheel', event => {
  if (event.ctrlKey) return;
  event.preventDefault();
  const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  const now = performance.now();
  if (!delta) return;
  const first = now - wheelAt > 165;
  wheelAt = now;
  if (first) select(selected + Math.sign(delta));
}, {passive:false});
screen.onpointerdown = event => {
  startX = event.clientX;
  startY = event.clientY;
  screen.setPointerCapture(event.pointerId);
};
screen.onpointerup = event => {
  const dx = event.clientX - startX, dy = event.clientY - startY;
  if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) select(selected - Math.sign(dx));
};
screen.ondragstart = () => false;
document.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  select(selected + (event.key === 'ArrowRight' ? 1 : -1));
  if (strip.contains(document.activeElement)) strip.children[selected].focus({preventScroll:true});
});
disc.onclick = () => {
  const id = films[selected].id;
  message.hidden = true;
  video.poster = 'frames/' + id + '.webp';
  video.src = filmBase + id + '.mp4';
  dialog.showModal();
  video.play().catch(error => {if (dialog.open && error.name !== 'NotAllowedError' && error.name !== 'AbortError') message.hidden = false;});
};
dialog.querySelector('.close').onclick = () => dialog.close();
video.onerror = () => {if (dialog.open) message.hidden = false;};
dialog.onclose = () => {
  if (dialog.open) return;
  video.pause();
  video.removeAttribute('src');
  video.load();
  disc.focus({preventScroll:true});
};
