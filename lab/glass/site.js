(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
  var ease = function (t) { t = clamp(t); return t * t * (3 - 2 * t); };

  var FILMS = [{ n: '01', id: 270, t: '从渔火到世界之城', d: '01:54' }, { n: '02', id: 269, t: '巧娘 · 上集', d: '02:12' }, { n: '03', id: 282, t: '新中式女装', d: '00:28' }, { n: '04', id: 272, t: '致敬经典名场面', d: '00:30' }, { n: '05', id: 271, t: '管道里的古装喜剧', d: '01:11' }, { n: '07', id: 267, t: '母女的淋浴时光', d: '00:57' }, { n: '08', id: 343, t: '巧娘 · 下集', d: '01:48' }];

  /* ---------- 播放层 ---------- */
  var player = $('#player'), pv = $('#pVideo'), pName = $('#pName'), pNote = $('#pNote'), back = null;
  function openPlayer(i) {
    var f = FILMS[i], clip = 'media/films/film-' + f.n + '.mp4'; pName.textContent = f.t; pNote.textContent = f.d; pv.poster = 'media/films/film-' + f.n + '.webp';
    pv.onerror = function () { pv.onerror = null; pNote.textContent = '影片暂时无法播放'; };
    pNote.textContent = '7 秒预览'; pv.loop = true; pv.src = clip;
    if (player.showModal) player.showModal(); else player.setAttribute('open', '');
    document.body.style.overflow = 'hidden'; pv.play().catch(function () {}); $('#pClose').focus();
  }
  function closed() { pv.onerror = null; pv.pause(); pv.removeAttribute('src'); pv.load(); document.body.style.overflow = ''; if (back) back.focus(); }
  player.addEventListener('close', closed);
  $('#pClose').addEventListener('click', function () { if (player.close) player.close(); else { player.removeAttribute('open'); closed(); } });
  player.addEventListener('click', function (e) { if (e.target === player) player.close(); });

  /* ---------- 拼板 ---------- */
  var tiles = {}, order = [];
  $$('.tile').forEach(function (el, i) { tiles[el.dataset.id] = { el: el, i: i, cur: null, vid: el.querySelector('video'), hover: false }; order.push(el.dataset.id); });
  $$('.tile.film').forEach(function (el) {
    el.addEventListener('click', function () { back = el; openPlayer(+el.dataset.film); });
    el.addEventListener('pointerenter', function () { tiles[el.dataset.id].hover = true; }); el.addEventListener('pointerleave', function () { tiles[el.dataset.id].hover = false; });
  });
  var F = ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6'], S = ['s0', 's1', 's2', 's3', 's4'], T = ['t0', 't1'], I = ['i0', 'i1'];
  var W = 0, H = 0, layouts = [];

  /* 五章各一套摆法。没写到的色块退到屏幕外 */
  function build() {
    W = innerWidth; H = innerHeight; var m = W < 720, pad = Math.max(16, Math.min(38, W * .026)), g = m ? 8 : 12, Wa = W - 2 * pad, top = m ? Math.max(118, H * .17) : Math.max(128, H * .2), L = [{}, {}, {}, {}, {}];
    var put = function (c, id, x, y, w, h, r, z) { L[c][id] = { x: x, y: y, w: w, h: h, r: r || 0, z: z || 0, o: 1 }; };
    var row = function (c, ids, x, y, w, h, gap) { ids.forEach(function (id, k) { put(c, id, x + k * (w + gap), y, w, h); }); };
    if (!m) {
      /* 首屏：一块大片子，四周压着玻璃色块 */
      put(0, 'f0', W * .25, H * .135, W * .5, H * .66);
      put(0, 's0', W * .045, H * .15, W * .17, H * .3, -3, 60); put(0, 's1', W * .115, H * .485, W * .16, H * .3, 2.5, 110);
      put(0, 's2', W * .785, H * .115, W * .165, H * .285, 3, 70); put(0, 's3', W * .725, H * .43, W * .2, H * .27, -2, 120); put(0, 's4', W * .82, H * .73, W * .135, H * .215, 2, 50);
      put(0, 't0', W * .29, H * .725, W * .19, H * .235, -2, 130); put(0, 't1', W * .5, H * .755, W * .215, H * .21, 1.5, 90);
      put(0, 'i0', W * .025, H * .82, W * .115, H * .145, 2, 40); put(0, 'i1', W * .665, H * .835, W * .125, H * .125, -1.5, 60);
      /* 片库：一大六小 */
      var cw = (Wa - 3 * g) / 4, ch = cw * 9 / 16, availH = H - top - 26; if (3 * ch + 2 * g > availH) { ch = (availH - 2 * g) / 3; cw = ch * 16 / 9; }
      var gx = (W - (4 * cw + 3 * g)) / 2, cell = function (c, r) { return [gx + c * (cw + g), top + r * (ch + g)]; };
      put(1, 'f0', gx, top, 2 * cw + g, 2 * ch + g);
      [['f1', 2, 0], ['f2', 3, 0], ['f3', 2, 1], ['f4', 3, 1], ['f5', 0, 2], ['f6', 1, 2], ['i0', 2, 2], ['i1', 3, 2]].forEach(function (a) { var p = cell(a[1], a[2]); put(1, a[0], p[0], p[1], cw, ch); });
      /* 服务：五块并排，片子收成底下一条 */
      var sw = (Wa - 4 * g) / 5, sh = Math.min(H * .56, sw * 1.55); row(2, S, pad, top, sw, sh, g);
      var dh = Math.min(H * .1, (Wa - 6 * g) / 7 * 9 / 16 * .5), dw = dh * 16 / 9, dx = (W - (7 * dw + 6 * g)) / 2, dy = H - dh - 28; row(2, F, dx, dy, dw, dh, g);
      /* 工具：两块大的，片子和服务都收在底下 */
      var tw = (Wa - g) / 2, th = Math.min(H * .54, tw * .62); row(3, T, pad, top, tw, th, g);
      var eh = Math.min(H * .085, (Wa - 11 * g) / (7 * 16 / 9 + 5)), ew = eh * 16 / 9, ex = (W - (7 * ew + 5 * eh + 11 * g)) / 2, ey = H - eh - 28; row(3, F, ex, ey, ew, eh, g); row(3, S, ex + 7 * (ew + g), ey, eh, eh, g);
      /* 结尾：全部收成两排 */
      var fw = Math.min(W * .118, (Wa - 6 * g) / 7), fh = fw * 9 / 16, rw = 7 * fw + 6 * g, rx = (W - rw) / 2, ry = H * .56, bw = (rw - 8 * g) / 9; row(4, F, rx, ry, fw, fh, g); row(4, S.concat(T, I), rx, ry + fh + g, bw, bw * .82, g);
    } else {
      var hh = H * .4; put(0, 'f0', pad, 66, Wa, hh);
      var c3 = (Wa - 2 * g) / 3, r3 = (H - 66 - hh - g - 18 - 2 * g) / 3; S.concat(T, I).forEach(function (id, k) { put(0, id, pad + (k % 3) * (c3 + g), 66 + hh + g + Math.floor(k / 3) * (r3 + g), c3, r3); });
      var bh = Wa * 9 / 16, c2 = (Wa - g) / 2, h2 = Math.min(c2 * 9 / 16, (H - top - bh - 3 * g - 18) / 3); put(1, 'f0', pad, top, Wa, bh);
      F.slice(1).forEach(function (id, k) { put(1, id, pad + (k % 2) * (c2 + g), top + bh + g + Math.floor(k / 2) * (h2 + g), c2, h2); });
      var mdw = (Wa - 6 * g) / 7, mdh = mdw * .7, mdy = H - mdh - 18, s3h = (mdy - top - 3 * g) / 3;
      put(2, 's0', pad, top, c2, s3h); put(2, 's1', pad + c2 + g, top, c2, s3h); put(2, 's2', pad, top + s3h + g, c2, s3h); put(2, 's3', pad + c2 + g, top + s3h + g, c2, s3h); put(2, 's4', pad, top + 2 * (s3h + g), Wa, s3h);
      row(2, F, pad, mdy, mdw, mdh, g);
      var t2h = (mdy - top - 2 * g) / 2; put(3, 't0', pad, top, Wa, t2h); put(3, 't1', pad, top + t2h + g, Wa, t2h); row(3, F, pad, mdy, mdw, mdh, g);
      var c4 = (Wa - 3 * g) / 4, h4 = c4 * .66; order.forEach(function (id, k) { put(4, id, pad + (k % 4) * (c4 + g), H * .44 + Math.floor(k / 4) * (h4 + g), c4, h4); });
    }
    /* 没上场的：缩小、淡出，退到最近的屏幕边外 */
    L.forEach(function (lay, c) { order.forEach(function (id, k) { if (lay[id]) return; var prev = (L[c - 1] && L[c - 1][id] && L[c - 1][id].o) ? L[c - 1][id] : (L[c + 1] && L[c + 1][id]) || { x: W / 2, y: H / 2, w: 100, h: 80 };
      var right = prev.x + prev.w / 2 > W / 2; lay[id] = { x: right ? W + 40 : -prev.w * .6 - 40, y: prev.y + (k % 2 ? 60 : -40), w: prev.w * .6, h: prev.h * .6, r: right ? 14 : -14, z: -200, o: 0 }; }); });
    layouts = L;
  }

  var heads = $$('.heads p'), navA = $$('.nav nav a'), endText = $('#endText'), board = $('#board'), clock = $('#clock');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 4, target = function () { return clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * N; };
  var s = 0, last = 0, cur = -1, mx = 0, my = 0, px = 0, py = 0;
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; }, { passive: true });
  addEventListener('resize', build); build(); s = target();

  function setChapter(c) {
    cur = c; heads.forEach(function (h) { h.classList.toggle('on', +h.dataset.c === c); }); endText.classList.toggle('on', c === 4);
    navA.forEach(function (a, k) { a.classList.toggle('on', k + 1 === c); });
  }
  function tick() { var d = new Date(), t = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit' }); if (clock.textContent !== t) clock.textContent = t; }
  tick(); setInterval(tick, 15000);

  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { last = 0; return; }
    var t = now / 1000, dt = Math.min(.05, t - (last || t)) || .016; last = t;
    var tg = target(); s = reduce ? tg : s + (tg - s) * Math.min(1, dt * 5.5); px += (mx - px) * Math.min(1, dt * 3); py += (my - py) * Math.min(1, dt * 3);
    var a = clamp(Math.floor(s), 0, N), b = Math.min(N, a + 1), fr = s - a, near = fr < .5 ? a : b; if (near !== cur) setChapter(near);
    var A = layouts[a], B = layouts[b], n = order.length;
    for (var k = 0; k < n; k++) {
      var id = order[k], tl = tiles[id], p = A[id], q = B[id], d = (k * 7 % n) / n * .3, e = ease((fr * 1.3 - d)), arc = Math.sin(Math.PI * e);
      var x = p.x + (q.x - p.x) * e, y = p.y + (q.y - p.y) * e, w = p.w + (q.w - p.w) * e, h = p.h + (q.h - p.h) * e, r = p.r + (q.r - p.r) * e + arc * (k % 2 ? 5 : -5), z = p.z + (q.z - p.z) * e + arc * 160, o = p.o + (q.o - p.o) * e;
      var fl = reduce ? 0 : Math.sin(t * .7 + k * 1.7) * 4 * (1 - arc), st = tl.el.style, c = tl.cur || (tl.cur = {});
      var tf = 'translate3d(' + x.toFixed(1) + 'px,' + (y + fl).toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg)';
      if (c.tf !== tf) { st.transform = tf; c.tf = tf; }
      var wi = Math.round(w), hi = Math.round(h); if (c.w !== wi) { st.width = wi + 'px'; c.w = wi; } if (c.h !== hi) { st.height = hi + 'px'; c.h = hi; } var rd = Math.round(Math.min(26, W * .017 + 4, hi * .2)); if (c.rd !== rd) { st.borderRadius = rd + 'px'; c.rd = rd; }
      var oo = o.toFixed(2); if (c.o !== oo) { st.opacity = oo; st.pointerEvents = o < .5 ? 'none' : ''; c.o = oo; }
      if (tl.vid) { var want = !reduce && !player.open && o > .5 && (w > W * .3 || tl.hover) && arc < .2; if (want) { if (!tl.vid.src) tl.vid.src = tl.vid.dataset.src; if (tl.vid.paused) tl.vid.play().catch(function () {}); } else if (!tl.vid.paused) tl.vid.pause(); }
    }
    var hero = (1 - clamp(s * 2.2)).toFixed(2); if (tiles.f0.cur.hero !== hero) { tiles.f0.el.style.setProperty('--hero', hero); tiles.f0.el.querySelector('.meta').style.opacity = 1 - hero; tiles.f0.cur.hero = hero; }
    if (!reduce) board.style.transform = 'rotateX(' + (-py * 2.2).toFixed(2) + 'deg) rotateY(' + (px * 3).toFixed(2) + 'deg)';
  }
  requestAnimationFrame(frame);
})();
