(() => {
  const row = document.querySelector(".reel"),
    page = document.querySelector(".open-art"),
    pad = (n) => String(n).padStart(2, "0");
  let active = 0,
    down = 0,
    swipe = false;
  const deck = studies.map((name, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", name);
    b.onclick = (e) => {
      if (swipe && e.detail) return;
      if (i === active) location.href = page.href;
      else select(i);
    };
    row.append(b);
    return b;
  });
  function select(n) {
    active = (n + deck.length) % deck.length;
    const id = pad(active + 1);
    page.href = "archive/" + id + "/index.html";
    page.innerHTML = "<span>" + id + " / 30</span>" + studies[active] + "　↗";
    deck.forEach((b, i) => {
      const delta = ((i - active + 45) % 30) - 15,
        abs = Math.abs(delta);
      if (abs <= 2 && !b.firstChild)
        b.innerHTML =
          '<img draggable="false" alt="" src="media/study-' +
          pad(i + 1) +
          '.svg">';
      b.tabIndex = abs === 0 ? 0 : -1;
      b.inert = abs > 2;
      b.setAttribute("aria-current", String(!abs));
      b.style.setProperty("--p", Math.max(-3, Math.min(3, delta)));
      b.style.setProperty("--s", 1 - Math.min(abs, 3) * 0.135);
      b.style.zIndex = 5 - Math.min(abs, 4);
      b.style.opacity = abs < 3 ? 1 : 0;
    });
    document
      .querySelector(".prism")
      .style.setProperty(
        "--hue",
        ["#ffa566", "#82b2ff", "#ace8a3", "#ffa2be", "#b3a9ff", "#ffb14e"][
          active % 6
        ],
      );
  }
  document
    .querySelectorAll(".pager button")
    .forEach((b, i) => (b.onclick = () => select(active + (i ? 1 : -1))));
  row.onpointerdown = (e) => {
    down = e.clientX;
    swipe = false;
  };
  row.onpointerup = (e) => {
    if (Math.abs(e.clientX - down) > 36) {
      swipe = true;
      select(active + (e.clientX > down ? -1 : 1));
    }
  };
  row.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      select(active + (e.key === "ArrowLeft" ? -1 : 1));
      deck[active].focus({ preventScroll: true });
    }
  };
  select(0);
})();
