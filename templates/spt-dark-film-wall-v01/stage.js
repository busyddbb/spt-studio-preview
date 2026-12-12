document.querySelectorAll(".workpiece").forEach((el) => {
  const v = el.querySelector("video");
  function enter() {
    if (SPT.reduced.matches || document.querySelector("dialog[open]")) return;
    if (!v.src) v.src = v.dataset.preview;
    v.play()
      .then(() => {
        if (!v.paused) el.classList.add("preview");
      })
      .catch(() => {});
  }
  function leave() {
    el.classList.remove("preview");
    v.pause();
  }
  el.onpointerenter = (e) => {
    if (e.pointerType === "mouse") enter();
  };
  el.onpointerleave = leave;
  el.onfocus = () => {
    if (el.matches(":focus-visible")) enter();
  };
  el.onblur = el.onclick = leave;
});
