const films = [
  {id:269, name:'聊斋志异 · 巧娘', kind:'叙事动画', duration:'02:12', image:'river', alt:'两人乘木船经过城楼'},
  {id:270, name:'从渔火到世界之城', kind:'城市影像', duration:'01:54', image:'harbour', alt:'沿着渔村岸边延伸的小路'},
  {id:282, name:'新中式女装', kind:'时尚广告', duration:'00:28', image:'fashion', alt:'新中式女装的面料与造型'}
];
const $ = selector => document.querySelector(selector);
const hero = $('.hero-img');
const stage = $('.stage');
const player = $('#player');
const brief = $('#brief');
const video = $('video');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let selected = 0;

function selectFilm(index) {
  selected = (index + films.length) % films.length;
  const film = films[selected];
  stage.dataset.film = selected;
  hero.src = 'img/' + film.image + '.webp';
  hero.alt = film.alt;
  $('#film-name').textContent = film.name;
  $('#kind').textContent = film.kind + '　/　' + film.duration;
  $('#number').textContent = '0' + (selected + 1);
  $('#hero-play').setAttribute('aria-label', '播放《' + film.name + '》');
  document.querySelectorAll('.meters i').forEach((bar, i) => bar.classList.toggle('on', i === selected));
}
selectFilm(0);
$('#prev').onclick = () => selectFilm(selected - 1);
$('#next').onclick = () => selectFilm(selected + 1);
let touchStart;
stage.addEventListener('touchstart', e => {touchStart = [e.touches[0].clientX, e.touches[0].clientY];}, {passive:true});
stage.addEventListener('touchend', e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart[0], dy = e.changedTouches[0].clientY - touchStart[1];
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) selectFilm(selected - Math.sign(dx));
  touchStart = null;
}, {passive:true});
function watch(index) {
  const film = films[index];
  $('#now').textContent = film.name;
  $('.source').href = 'https://square.aigcsdm.com/works/' + film.id;
  $('.source').textContent = '查看影片原发布页 ↗';
  video.poster = 'img/' + film.image + '.webp';
  video.src = 'https://busyddbb.github.io/spt-studio-preview/film-library/films/' + film.id + '.mp4';
  player.showModal();
  video.play().catch(() => {});
}
video.onerror = () => {if (player.open) $('.source').textContent = '影片加载失败，打开原发布页播放 ↗';};
$('#hero-play').onclick = () => watch(selected);
document.querySelectorAll('.poster').forEach(p => p.onclick = () => watch(Number(p.dataset.film)));
player.onclose = () => {
  if (player.open) return;
  video.pause(); video.removeAttribute('src'); video.load();
};
document.querySelectorAll('dialog').forEach(d => {
  d.querySelector('.dismiss').onclick = () => d.close();
  d.onclick = e => {if (e.target === d && (e.clientX < d.getBoundingClientRect().left || e.clientX > d.getBoundingClientRect().right || e.clientY < d.getBoundingClientRect().top || e.clientY > d.getBoundingClientRect().bottom)) d.close();};
});
$('.contact .brief-open').onclick = () => brief.showModal();
$('#brief form').onsubmit = e => {
  e.preventDefault();
  const values = new FormData(e.currentTarget);
  const text = ['SPT Studio 项目合作简报', '', '项目名称　' + values.get('project'), '制作方向　' + values.get('type'), '', '项目需求', values.get('needs')].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url; link.download = 'SPT Studio 项目合作简报.txt';
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  $('output').textContent = '简报已生成，可保存并发给制作团队。';
};
let raf = 0;
function paintScroll() {
  raf = 0;
  const bounds = stage.getBoundingClientRect();
  const progress = Math.min(1, Math.max(0, (95 - bounds.top) / bounds.height));
  stage.style.setProperty('--zoom', String(1 + progress * .085));
}
function onScroll() {if (!raf) raf = requestAnimationFrame(paintScroll);}
function setupMotion() {
  window.removeEventListener('scroll', onScroll);
  if (motion.matches) { cancelAnimationFrame(raf); raf = 0; stage.style.removeProperty('--zoom'); return; }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();
}
setupMotion(); motion.addEventListener('change', setupMotion);
if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver(items => items.forEach(({target,isIntersecting}) => {
    if (isIntersecting) {target.classList.remove('waiting');observer.unobserve(target);}
  }), {threshold:.06});
  document.querySelectorAll('.cards article,.lead,.contact-row').forEach(el => {
    el.classList.add('js-reveal','waiting'); observer.observe(el);
  });
}
