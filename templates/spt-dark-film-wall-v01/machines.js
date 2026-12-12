/* A single family of vector parts. The top, light guide, pins, symbol and
   ground shadow are separate so the machine can physically open on arrival. */
window.SPTHardware = (() => {
  const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const defs = `<defs>
    <linearGradient id="ml-side">
      <stop stop-color="#71808c"/><stop offset=".04" stop-color="#2b3239"/><stop offset=".12" stop-color="#424c53"/><stop offset=".32" stop-color="#22282f"/>
      <stop offset=".47" stop-color="#39444b"/><stop offset=".5" stop-color="#5d6b74"/><stop offset=".54" stop-color="#24292d"/><stop offset=".76" stop-color="#111517"/><stop offset=".94" stop-color="#1e262c"/><stop offset="1" stop-color="#85909c"/>
    </linearGradient>
    <linearGradient id="ml-rim" x1="0" x2=".86" y1="0" y2="1">
      <stop stop-color="#f5ffff"/><stop offset=".18" stop-color="#b7c6cb"/><stop offset=".41" stop-color="#3e464c"/><stop offset=".56" stop-color="#84929a"/><stop offset=".77" stop-color="#e3ecef"/><stop offset=".93" stop-color="#626e78"/><stop offset="1" stop-color="#39454e"/>
    </linearGradient>
    <linearGradient id="ml-top" x1=".13" x2=".8" y1="0" y2="1">
      <stop stop-color="#586269"/><stop offset=".27" stop-color="#31383d"/><stop offset=".55" stop-color="#21262b"/><stop offset="1" stop-color="#13171a"/>
    </linearGradient>
    <linearGradient id="ml-glass" x2=".45" y2="1">
      <stop stop-color="#d5ff8e" stop-opacity=".62"/><stop offset=".23" stop-color="#bdff69" stop-opacity=".22"/><stop offset=".65" stop-color="#a3ff33" stop-opacity=".1"/><stop offset="1" stop-color="#deff79" stop-opacity=".3"/>
    </linearGradient>
    <linearGradient id="ml-steel" x1=".2" x2=".8" y1="0" y2="1">
      <stop stop-color="#ffffff"/><stop offset=".31" stop-color="#e1e9ed"/><stop offset=".6" stop-color="#9caab1"/><stop offset=".77" stop-color="#f5fdff"/><stop offset="1" stop-color="#bdc5c9"/>
    </linearGradient>
    <linearGradient id="ml-lime" x1="0" x2="1" y1="0" y2="1">
      <stop stop-color="#fcffe6"/><stop offset=".38" stop-color="#e9ff9a"/><stop offset=".66" stop-color="#c3f95e"/><stop offset="1" stop-color="#7bba2b"/>
    </linearGradient>
    <linearGradient id="ml-radiator" x1="0" x2=".3" y2="1"><stop stop-color="#a2ec44"/><stop offset=".36" stop-color="#6aa311"/><stop offset=".82" stop-color="#c5ff59"/><stop offset="1" stop-color="#f5ffbc"/></linearGradient>
    <linearGradient id="ml-edge"><stop stop-color="#bfd8ff" stop-opacity=".1"/><stop offset=".32" stop-color="#f0fbff" stop-opacity=".8"/><stop offset=".49" stop-color="#effcff"/><stop offset=".72" stop-color="#e2efff" stop-opacity=".35"/><stop offset="1" stop-color="#a3bacd" stop-opacity=".15"/></linearGradient>
    <radialGradient id="ml-shadow"><stop stop-color="#000"/><stop offset=".49" stop-color="#000" stop-opacity=".85"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="ml-light"><stop stop-color="#e4ff92" stop-opacity=".83"/><stop offset=".3" stop-color="#cefc5d" stop-opacity=".54"/><stop offset=".68" stop-color="#baff33" stop-opacity=".15"/><stop offset="1" stop-color="#86c62e" stop-opacity="0"/></radialGradient>
    <path id="ml-lid" d="M-13 -47Q0 -54 13 -47L81 -9Q96 0 81 9L13 47Q0 54 -13 47L-81 9Q-96 0 -81 -9Z"/>
    <path id="ml-wall" d="M-88.5 0L-88.5 12Q-88.5 17 -81 21L-13 59Q0 66 13 59L81 21Q88.5 17 88.5 12V0L0 46Z"/>
    <path id="ml-lip" d="M-88.5 0Q-88.5 5 -81 9L-13 47Q0 54 13 47L81 9Q88.5 5 88.5 0"/>
    <g id="ml-pad">
      <use href="#ml-wall" fill="url(#ml-side)"/><use href="#ml-lip" y="12" stroke="#85919a" stroke-width=".8" opacity=".75" fill="none"/>
      <use href="#ml-lid" fill="url(#ml-top)" stroke="url(#ml-rim)" stroke-width="1.6"/>
    </g>
    <g id="ml-pins">${row(12, (i) => `<path stroke="#65717b" stroke-width="2.2" d="M${-72 + i * 4.9} ${13 + i * 2.74}l-8 4.5v4"/><path stroke="url(#ml-rim)" stroke-width="1.3" d="M${-72 + i * 4.9} ${13 + i * 2.74}l-8 4.5"/>`)}</g>
  </defs>`;
  const symbols = {
    brief: `<g transform="skewY(-7)"><path fill="#ffffff25" stroke-width="3.6" d="M-20 -26H7L21 -12V26H-20Z"/><path stroke-width="3" d="M6-25V-11H20M-11 -4H10M-11 5H10M-11 14H4"/></g>`,
    kaia: `<path fill="url(#ml-lime)" stroke="none" d="M-25 -24H-11L-15 0L8 -24H27L3 -1L20 24H1L-10 6L-16 12L-18 24H-32Z"/><path fill="#ecffb3" stroke="none" d="M22 5L26 12L34 15L26 18L22 26L19 18L11 15L19 12Z"/>`,
    board: `<g transform="skewY(-8)" stroke-width="3.7"><path fill="#fcffff10" d="M-30 -19h60v38h-60z"/><path d="M-9 -19V19M8 -19V19M-30 -11H30M-30 11H30"/><path stroke-width="2" d="M-26 -3L-20 -7L-13 -3V6H-26ZM-5 6L0 -4L5 6ZM13 4L20 -4L26 4"/></g>`,
    voice: `<path fill="#efffff20" stroke-width="4" d="M-9 -17a9 9 0 0 1 18 0v15a9 9 0 0 1-18 0Z"/><path stroke-width="4" d="M-18 -4v3a18 18 0 0 0 36 0v-3M0 17V26M-9 26H9"/><g class="mic" stroke-width="2.6"><path d="M-26 -13v13M-33 -9v6M26 -13v13M33 -9v6"/></g>`,
    type: `<path fill="currentColor" stroke="none" d="M-32 -20H6V-8H2L0 -15H-9V16L-3 17V21H-23V17L-17 16V-15H-26L-28 -8H-32Z"/><path stroke-width="4" d="M3 0q12 -9 17 1v18M20 5Q0 4 2 14Q3 24 20 14"/><path class="caret" stroke-width="3" d="M29 -9V21"/>`,
    shot: `<g class="iris" stroke="currentColor"><circle r="26" stroke-width="3.5"/>${row(6, (i) => `<path transform="rotate(${60 * i})" stroke-width="2.7" d="M-5.8 -10H24"/>`)}</g>`,
    mix: `<g class="sound" stroke-width="4.5">${[5, 11, 17, 8, 22, 14, 19, 9, 4].map((n, i) => `<path d="M${i * 7.6 - 30.4} ${-n}v${n * 2}"/>`).join("")}</g>`,
    motion: `<g stroke-width="3.5"><path d="M-30 7L0 24L30 7" opacity=".5"/><path class="layer" d="M-30 -2L0 15L30 -2"/><path class="layer" d="M-30 -10L0 7L30 -10L0 -27Z" fill="#ffffff25"/></g>`,
    cat: `<g stroke-linejoin="round"><path d="M-25 -1L-25 -25L-10 -15Q0 -18 10 -15L25 -25V-1C33 15 14 24 0 24S-33 15 -25 -1Z" fill="#d9ff7e12" stroke-width="4.2"/><path stroke-width="4.4" d="M-11 -2v4M11 -2v4"/><path stroke-width="2.5" d="M-3 7h6L0 10ZM0 10Q-2 15 -6 12M0 10Q2 15 6 12M-20 5L-35 2M-20 10L-33 13M20 5L35 2M20 10L33 13"/></g>`,
    film: `<g transform="skewY(-5)"><path d="M-17 -24Q-20 -26 -20 -21V21Q-20 26 -16 24L24 3Q29 0 24 -3Z" fill="currentColor" stroke-width="1.2"/></g>`,
  };
  function tile(id) {
    const core = id === "kaia" || id === "cat";
    const glyph = symbols[id];
    return `<svg class="loom-machine" aria-hidden="true" viewBox="-100 -86 200 172" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cy="22" rx="125" ry="79" fill="url(#ml-shadow)"/>
      <ellipse class="footlight" cy="14" rx="152" ry="97" fill="url(#ml-light)" opacity=".1"/>
      <g class="bob">
        ${core ? `<g transform="translate(0 12)"><use href="#ml-pins"/><use href="#ml-pins" transform="scale(-1 1)"/></g>` : ""}
        <g transform="translate(0 9)">
          <use href="#ml-pad"/><use href="#ml-lip" y="8" stroke="#080d12" stroke-width="2.5"/><use href="#ml-lip" y="10" stroke="url(#ml-edge)" stroke-width=".7"/>
          <use href="#ml-lid" transform="scale(.94)" fill="#080d11" stroke="#6b757b" stroke-width="1.2"/>
          <use href="#ml-lid" transform="scale(.84)" fill="url(#ml-glass)" opacity=".55"/>
        </g>
        <g class="charge" opacity=".24">
          <use href="#ml-lid" y="4" fill="url(#ml-radiator)" stroke="#e5ff9f" stroke-width="1"/>
          <use href="#ml-lip" y="1" stroke="#f3ffbc" stroke-width="1.2"/>
          <use href="#ml-lip" y="3" stroke="#3a6614" stroke-width=".75"/>
          <use href="#ml-lip" y="7" stroke="#bfff43" stroke-width="4"/>
          <use href="#ml-lip" y="6" stroke="#efffc1" stroke-width="1.7"/>
          <ellipse rx="111" ry="76" fill="url(#ml-light)" opacity=".66"/>
        </g>
        <g class="deck" transform="translate(0 -9)">
          <use href="#ml-pad"/>
          <use href="#ml-lip" y="2" stroke="url(#ml-edge)" stroke-width="1.7"/>
          <use href="#ml-lip" y="9" stroke="#080a0c" stroke-width=".9"/>
          <use href="#ml-lid" class="capglow" fill="url(#ml-glass)" opacity=".1"/>
          <use href="#ml-lid" transform="scale(.905)" stroke="url(#ml-rim)" stroke-width=".7" opacity=".55"/>
          ${
            core
              ? `<use href="#ml-lid" transform="scale(.72)" fill="#121718" fill-opacity=".72" stroke="#ffffff35" stroke-width=".75"/>
            <g fill="#c8f677">${row(4, (k) => `<circle cx="${33 + k * 4}" cy="${38 - k * 2.23}" r="1.1"/>`)}</g>`
              : `<circle class="led" cx="43" cy="32" r="2.2"/>`
          }
          <g transform="translate(0 -4) scale(${core ? 0.93 : 0.9} ${core ? 0.83 : 0.8})" stroke="currentColor" color="${core ? "#dfff8e" : "#f1f6fa"}">
            ${glyph}
          </g>
        </g>
      </g>
    </svg>`;
  }
  return { defs, tile };
})();
