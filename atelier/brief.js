(() => {
  const page = Number(document.body.dataset.page);
  const options = {
    0: "还没决定",
    1: "开灯试色",
    3: "光盘影像库",
    5: "流光片墙",
    8: "商业影像制作",
    9: "AI 工作流搭建",
  };
  const popup = document.createElement("dialog");
  popup.className = "inquiry";
  popup.setAttribute("aria-labelledby", "ask-title");
  popup.innerHTML =
    '<button class="dismiss" aria-label="关闭">×</button><p class="byline">SPT STUDIO　/　广州土司新媒体</p><h2 id="ask-title">聊聊你的项目</h2><label>感兴趣的方向<select>' +
    Object.entries(options)
      .map(([i, n]) => '<option value="' + i + '">' + n + "</option>")
      .join("") +
    '</select></label><label>品牌和想法<textarea maxlength="2000" rows="4" placeholder="例如，给我的珠宝品牌做一个能在线试戴的网站。"></textarea></label><div class="ask-actions"><button class="copy">复制需求</button><a href="https://square.aigcsdm.com/en/user/930" target="_blank" rel="noopener noreferrer">联系 SPT　↗</a></div><p role="status">复制后在 SPT 企业主页选择 Message，粘贴给我们。这里不会自动发送。</p>';
  document.body.append(popup);
  const q = (s) => popup.querySelector(s),
    field = q("textarea"),
    select = q("select"),
    note = q("[role=status]"),
    tip = note.textContent;
  select.value = String(page);
  q(".dismiss").onclick = () => popup.close();
  popup.onclose = () => document.dispatchEvent(new Event("briefclosed"));
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-brief]");
    if (!btn) return;
    if (btn.dataset.choice) select.value = btn.dataset.choice;
    note.textContent = tip;
    popup.showModal();
  });
  q(".copy").onclick = async () => {
    const n = Number(select.value),
      kind = select.selectedOptions[0].textContent,
      text =
        "你好，我想咨询" +
        (n === 0 ? "网站设计" : n <= 7 ? "「" + kind + "」同款网站" : kind) +
        "。" +
        (field.value.trim() ? "\n" + field.value.trim() : "") +
        (location.protocol === "https:" && page && page === n
          ? "\n" + location.origin + location.pathname
          : "");
    try {
      await navigator.clipboard.writeText(text);
      note.textContent =
        "已复制。点击「联系 SPT」，在企业主页选择 Message 后粘贴。";
    } catch {
      let box = q(".manual");
      if (!box) {
        box = document.createElement("textarea");
        box.className = "manual";
        box.readOnly = true;
        note.after(box);
      }
      box.value = text;
      box.select();
      note.textContent = "请复制下方文字，再到企业主页联系团队。";
    }
  };
})();
