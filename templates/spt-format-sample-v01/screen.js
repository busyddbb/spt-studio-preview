const theme=new URLSearchParams(location.search).get("搭配");if(theme && CSS.supports("selector(:is(*))") && Array.from(document.styleSheets).some(sheet=>{try{return Array.from(sheet.cssRules).some(rule=>rule.selectorText==='[data-搭配="'+CSS.escape(theme)+'"]');}catch{return false}}))document.documentElement.dataset.搭配=theme;if(matchMedia("(prefers-reduced-motion: reduce)").matches)document.querySelectorAll("video[autoplay]").forEach(v=>{v.autoplay=false;v.pause()});(()=>{  function 撑满() {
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
})();
(()=>{(()=>{let i=document.documentElement,n=matchMedia("(prefers-reduced-motion: reduce)");i.classList.add("js");let c=document.querySelectorAll("[data-\u8FDB\u573A]");if("IntersectionObserver"in window&&!n.matches){let e=new IntersectionObserver(t=>{let l=0;for(let s of t)s.isIntersecting&&(s.target.style.setProperty("--\u6279",l++),s.target.classList.add("\u89C1"),e.unobserve(s.target))},{rootMargin:"0px 0px -10% 0px"});c.forEach(t=>e.observe(t))}else c.forEach(e=>e.classList.add("\u89C1"));let r=document.querySelector(".\u9996\u5C4F"),a=r.querySelector("video"),o=0,d=()=>{o=0,r.style.setProperty("--\u6EDA",Math.min(1,Math.max(0,scrollY/r.offsetHeight)).toFixed(4))};addEventListener("scroll",()=>{!o&&!n.matches&&(o=requestAnimationFrame(d))},{passive:!0}),new IntersectionObserver(([e])=>{n.matches||(e.isIntersecting?a.play().catch(()=>{}):a.pause())}).observe(r),document.querySelectorAll(".\u7247\u5934").forEach(e=>e.addEventListener("click",()=>{let t=e.getAttribute("aria-expanded")!=="true";e.setAttribute("aria-expanded",String(t)),e.parentElement.classList.toggle("\u5F00",t)}))})();})();
