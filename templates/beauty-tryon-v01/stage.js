if (window.台) {
  台.立即开灯();
  document.querySelectorAll(".品")[5]?.click();
}
const lights = document.querySelectorAll(".temperature button");
lights.forEach(
  (btn, i) =>
    (btn.onclick = () => {
      document.body.classList.toggle("warm", i === 0);
      document.body.classList.toggle("cool", i === 2);
      lights.forEach((l) => l.setAttribute("aria-pressed", String(l === btn)));
    }),
);
