(() => {
  const q = (s) => document.querySelector(s),
    stage = q("#stage"),
    track = q(".picker");
  const keys = SPT_FILMS.map((f, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "选择" + f.title);
    b.innerHTML = '<img src="covers/' + f.id + '.webp" alt="">';
    b.onclick = () => {
      let d = i - Number(stage.dataset.active);
      for (let j = 0; j < Math.abs(d); j++)
        q(d > 0 ? "#next" : "#prev").click();
    };
    track.append(b);
    return b;
  });
  function update() {
    const index = Number(stage.dataset.active);
    keys.forEach((b, i) => b.setAttribute("aria-current", String(i === index)));
    q(".glow").style.setProperty("--ambient", SPT_FILMS[index].color);
  }
  q(".quick").onclick = () => q("#play").click();
  new MutationObserver(update).observe(stage, {
    attributes: true,
    attributeFilter: ["data-active"],
  });
  q('[data-mode="wave"]').click();
  update();
})();
