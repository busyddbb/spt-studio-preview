(() => {
  const home = document.body;
  const header = home.querySelector('.head');
  const footer = home.querySelector('.foot');
  const contact = home.querySelector('.contactband');
  const mosaic = home.querySelector('.mosaic');
  const preview = mosaic.querySelector('.print-preview');
  const candidates = [...home.querySelectorAll('.ribbons,.card,.title,.rows a,.contactband h2,.stickers')];
  const profileCopy = mosaic.nextElementSibling;
  profileCopy.classList.add('profile-copy');
  candidates.push(profileCopy);
  const filters = home.querySelector('.home-filters');
  const cards = [...home.querySelectorAll('.cards .card')];
  let reveal, visibility, frame = 0, lastY = scrollY, drift = 0, active = false;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let wheel, wheelTicket = 0;
  function syncOverlay() {
    if (!wheel) return;
    if (home.querySelector('dialog[open],.menuopen')) wheel.stop(); else wheel.start();
  }
  async function syncWheel() {
    const ticket = ++wheelTicket;
    wheel?.destroy(); wheel = null;
    if (!active || !finePointer.matches) return;
    try {
      const {default: Lenis} = await import('./vendor/lenis.mjs');
      if (ticket !== wheelTicket) return;
      wheel = new Lenis({autoRaf:true,lerp:.1,anchors:true,stopInertiaOnNavigate:true,
        prevent:node => !!node.closest('dialog,.menuopen')});
      syncOverlay();
    } catch { /* Native scrolling remains available if this optional module fails to load. */ }
  }
  finePointer.addEventListener('change',syncWheel);
  const overlayObserver = new MutationObserver(syncOverlay);
  overlayObserver.observe(home.querySelector('dialog'),{attributes:true,attributeFilter:['open']});
  overlayObserver.observe(header.querySelector('.hamb'),{attributes:true,attributeFilter:['aria-expanded']});
  function metrics() {
    frame = 0;
    const edge = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const y = Math.min(edge, Math.max(0, scrollY));
    const delta = y - lastY;
    if (delta) drift = Math.sign(drift) === Math.sign(delta) ? drift + delta : delta;
    if (y < 64 || drift < -12) header.classList.remove('is-away');
    else if (drift > 12 && !header.classList.contains('menuopen')) header.classList.add('is-away');
    lastY = y;
    const exposure = Math.max(0, Math.min(1, (innerHeight - contact.getBoundingClientRect().bottom) / innerHeight));
    footer.style.setProperty('--exposure',exposure.toFixed(3));
  }
  function schedule() { if (active && !frame) frame = requestAnimationFrame(metrics) }
  function arm(item) {
    if (!active || !reveal || item.hidden) return;
    item.classList.remove('arrived');
    item.classList.add('pending');
    reveal.observe(item);
  }
  function configure() {
    active = !document.documentElement.classList.contains('nomotion') && 'IntersectionObserver' in window;
    reveal?.disconnect();
    visibility?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    home.classList.toggle('motion-ready',active);
    syncWheel();
    header.classList.remove('is-away');
    candidates.forEach(item => item.classList.remove('pending','arrived'));
    if (!active) return;
    lastY = scrollY; drift = 0;
    reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.replace('pending','arrived');
        reveal.unobserve(entry.target);
      }
    },{rootMargin:'0px 0px -4% 0px'});
    visibility = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('in-view',entry.isIntersecting));
    });
    [mosaic,home.querySelector('.ribbons')].forEach(item => visibility.observe(item));
    candidates.forEach(arm);
    metrics();
  }
  configure();
  new MutationObserver(configure).observe(home.querySelector('.toggle'),{attributes:true,attributeFilter:['aria-pressed']});
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  home.addEventListener('focusin',event => {
    const item = event.target.closest('.pending');
    if (item) { item.classList.remove('pending'); reveal?.unobserve(item) }
    if (header.contains(event.target)) header.classList.remove('is-away');
    if (active && footer.contains(event.target) && contact.getBoundingClientRect().bottom > 4)
      window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
  });

  filters.hidden = false;
  filters.addEventListener('click',event => {
    const button = event.target.closest('[data-home-kind]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const kind = button.dataset.homeKind;
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
    cards.forEach(card => {
      reveal?.unobserve(card);
      card.hidden = kind !== '全部' && card.dataset.kind !== kind;
      if (!card.hidden) arm(card);
    });
    filters.querySelector('output').textContent = cards.filter(card => !card.hidden).length + ' 部';
    schedule();
  });

  let selected, pinned = false;
  function close(restore = false) {
    const opener = selected;
    selected = null; pinned = false; preview.hidden = true;
    if (restore && opener?.matches(':not([aria-hidden])')) opener.focus({preventScroll:true});
  }
  function open(button,lock) {
    if (selected === button && !preview.hidden) { pinned ||= lock; return }
    selected = button; pinned = lock;
    const image = button.querySelector('img');
    preview.firstElementChild.src = image.src;
    preview.firstElementChild.alt = image.alt;
    const target = button.getBoundingClientRect(), box = mosaic.getBoundingClientRect();
    preview.style.setProperty('--dx', (target.left+target.width/2-box.left-box.width/2)*.35+'px');
    preview.style.setProperty('--dy', (target.top+target.height/2-box.top-box.height/2)*.35+'px');
    preview.hidden = false;
  }
  mosaic.addEventListener('pointermove',event => {
    if (event.pointerType !== 'mouse' || pinned) return;
    const button = event.target.closest('[data-print]');
    if (button) open(button,false);
  });
  mosaic.addEventListener('pointerleave',() => { if (!pinned) close() });
  mosaic.addEventListener('click',event => {
    const button = event.target.closest('[data-print]');
    if (!button) return;
    if (selected === button && pinned) close(); else open(button,true);
  });
  preview.addEventListener('click',()=>close(true));
  document.addEventListener('pointerdown',event => { if (!mosaic.contains(event.target)) close() });
  document.addEventListener('keydown',event => { if (event.key === 'Escape' && !preview.hidden) close(true) });
  mosaic.addEventListener('focusout', event => { if (!mosaic.contains(event.relatedTarget)) close() });
  home.querySelector('.screening').addEventListener('toggle',event => {
    event.target.querySelector('summary').textContent = event.target.open ? '收起作品放映室' : '打开作品放映室';
  });
})();
