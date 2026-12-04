/* 动效.js：本模板自己的动效，只管什么时候触发；时长、缓动、距离都读 搭配.css 的变量。 */
(() => {
  const 根 = document.documentElement;
  const 少动 = matchMedia('(prefers-reduced-motion: reduce)');
  根.classList.add('js');

  // 滚动进场：进入视窗底边内缩 10% 时进一次；同一批错开 var(--错开)。
  const 待 = document.querySelectorAll('[data-进场]');
  if ('IntersectionObserver' in window && !少动.matches) {
    const 观 = new IntersectionObserver(条们 => {
      let 批 = 0;
      for (const 条 of 条们) {
        if (!条.isIntersecting) continue;
        条.target.style.setProperty('--批', 批++);
        条.target.classList.add('见');
        观.unobserve(条.target);
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    待.forEach(el => 观.observe(el));
  } else 待.forEach(el => el.classList.add('见'));

  // 滚动联动：首屏滚出的进度 0→1 写进 --滚，大字横移、片子放大。
  const 首屏 = document.querySelector('.首屏');
  const 片 = 首屏.querySelector('video');
  let 帧 = 0;
  const 更新 = () => { 帧 = 0; 首屏.style.setProperty('--滚', Math.min(1, Math.max(0, scrollY / 首屏.offsetHeight)).toFixed(4)); };
  addEventListener('scroll', () => { if (!帧 && !少动.matches) 帧 = requestAnimationFrame(更新); }, { passive: true });

  // 片子看不见就停，省电。
  new IntersectionObserver(([条]) => {
    if (少动.matches) return;
    条.isIntersecting ? 片.play().catch(() => {}) : 片.pause();
  }).observe(首屏);

  // 点击：作品行展开介绍。
  document.querySelectorAll('.片头').forEach(钮 => 钮.addEventListener('click', () => {
    const 开 = 钮.getAttribute('aria-expanded') !== 'true';
    钮.setAttribute('aria-expanded', String(开));
    钮.parentElement.classList.toggle('开', 开);
  }));
})();
