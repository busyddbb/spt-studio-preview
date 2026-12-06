/* 填.js：所有 v2 模板共用这一份，不按模板改。模板检查会核对它和通用版一字不差。
   读 window.内容，把字、图、片、链、列表填进 index.html 里标了 data-字 / data-图 / data-片 / data-链 / data-列表 的地方；
   设 <html data-搭配>，地址后加 ?搭配=名字 可临时预览别的搭配；标了 data-撑满 的字按容器宽算字号撑满一行。 */
(() => {
  const 内容 = window.内容 || {};
  const 根 = document.documentElement;
  const 选 = new URLSearchParams(location.search).get('搭配') || 内容.搭配;
  if (选) 根.setAttribute('data-搭配', 选);
  const 少动 = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const 文件 = v => (v && typeof v === 'object') ? v.文件 : v;
  const 缺 = (类, 名) => console.warn('内容.js 缺 ' + 类 + '「' + 名 + '」');

  function 写字(el, 值) {
    const 行 = String(值).split('\n');
    el.textContent = '';
    行.forEach((句, i) => {
      if (i) el.appendChild(document.createElement('br'));
      el.appendChild(document.createTextNode(句));
    });
    el.style.setProperty('--字数', [...String(值).replace(/\s/g, '')].length);
  }

  function 填(范围, 源) {
    范围.querySelectorAll('[data-字]').forEach(el => {
      const 值 = 源.字[el.dataset.字];
      值 == null ? 缺('字', el.dataset.字) : 写字(el, 值);
    });
    范围.querySelectorAll('[data-图]').forEach(el => {
      const 值 = 源.图[el.dataset.图];
      if (值 == null) return 缺('图', el.dataset.图);
      if (el.tagName === 'IMG') {
        el.src = 文件(值);
        if (值.说明) el.alt = 值.说明;
      } else if (el.tagName === 'VIDEO') el.poster = 文件(值);
      else el.style.backgroundImage = 'url("' + 文件(值) + '")';
    });
    范围.querySelectorAll('[data-片]').forEach(el => {
      const 值 = 源.片[el.dataset.片];
      if (值 == null) return 缺('片', el.dataset.片);
      el.muted = true;
      el.src = 文件(值);
      if (少动) { el.removeAttribute('autoplay'); el.pause(); }
      else if (el.hasAttribute('autoplay')) el.play().catch(() => {});
    });
    范围.querySelectorAll('[data-链]').forEach(el => {
      const 值 = 源.链[el.dataset.链];
      if (值 == null) return 缺('链', el.dataset.链);
      el.href = (值 && typeof 值 === 'object') ? 值.地址 : 值;
      if (值.文字) el.textContent = 值.文字;
    });
  }

  填(document, { 字: 内容.字 || {}, 图: 内容.图 || {}, 片: 内容.片 || {}, 链: 内容.链 || {} });

  document.querySelectorAll('template[data-列表]').forEach(模 => {
    const 项 = (内容.列表 || {})[模.dataset.列表];
    if (!Array.isArray(项)) return 缺('列表', 模.dataset.列表);
    项.forEach((条, i) => {
      const 片段 = 模.content.cloneNode(true);
      填(片段, { 字: 条, 图: 条, 片: 条, 链: 条 });
      [...片段.children].forEach(el => { el.style.setProperty('--序', i); el.dataset.序 = i; });
      模.before(片段);
    });
  });

  function 撑满() {
    document.querySelectorAll('[data-撑满]').forEach(el => {
      const 父 = getComputedStyle(el.parentElement);
      const 宽 = el.parentElement.clientWidth - parseFloat(父.paddingLeft) - parseFloat(父.paddingRight);
      const 上限 = parseFloat(el.dataset.撑满) || Infinity;
      const 量 = document.createRange();
      量.selectNodeContents(el);
      el.style.whiteSpace = 'nowrap';
      // 量三次：可变字体的字宽会随字号变（光学尺寸），一次算不准。
      let 号 = 100;
      for (let 次 = 0; 次 < 3; 次++) {
        el.style.fontSize = 号 + 'px';
        const 实 = 量.getBoundingClientRect().width;
        if (!实) return;
        号 = Math.min(上限, 号 * 宽 / 实 * 0.995);
      }
      el.style.fontSize = 号 + 'px';
    });
  }
  撑满();
  if (document.fonts) {
    document.fonts.ready.then(撑满);
    document.fonts.addEventListener('loadingdone', 撑满);
  }
  let 等 = 0;
  addEventListener('resize', () => { cancelAnimationFrame(等); 等 = requestAnimationFrame(撑满); });
  根.classList.add('已填');
  document.dispatchEvent(new Event('已填'));
})();
