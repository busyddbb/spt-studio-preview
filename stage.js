const filters = [...document.querySelectorAll(".filter button")],
  tiles = [...document.querySelectorAll(".tile")];
filters.forEach(
  (btn, i) =>
    (btn.onclick = () => {
      filters.forEach((el) =>
        el.setAttribute("aria-pressed", String(el === btn)),
      );
      tiles.forEach(
        (t) => (t.hidden = i !== 0 && Number(t.dataset.kind) !== i - 1),
      );
      document.querySelector("sup").textContent =
        "0" + tiles.filter((t) => !t.hidden).length;
    }),
);
