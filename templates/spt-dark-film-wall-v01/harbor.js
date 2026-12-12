/* A single drawing for the sketch, the storyboard and the colour study. */
window.SPTHarbor = (() => {
  let state = 270;
  const random = () => ((state = (state * 16807) % 2147483647) / 2147483647);
  const rows = (count, paint) => Array.from({length:count},(_,i)=>paint(i)).join('');
  const round = x => Math.round(x * 10) / 10;
  const pier = rows(24, i => {
    const x=438+9*i, h=Math.floor(4+random()**1.7*28);
    return '<path d="M'+x+' 186v-'+h+'h9v'+h+'"/>';
  });
  const windows = rows(58,i=>{
    const x=Math.floor(445+random()*196),y=Math.floor(178+random()*9);
    return '<path d="M'+x+' '+y+'h'+(i%4+1)+'"/>';
  });
  // Across the sun's path the shortest facets are closest to the horizon.
  const ripples = rows(5,j=> {
    const strokes=rows(38,i=>{
      const z=random()**1.6, y=round(190+171*z), len=round((2+random()*34)*(.32+z));
      return 'M'+Math.floor(660*random()-16)+' '+y+'l'+len+' '+round((random()-.5)*1.5);
    });
    return '<path d="'+strokes+'" opacity="'+[.35,.6,.42,.4,.5][j]+'" stroke="'+['#60adae','#ffdeb1','#32757c','#ffe3ac','#245562'][j]+'" stroke-width="'+(.45+.28*j)+'"/>';
  });
  const glints=rows(6,j=>{
    const d=rows(19,()=>{
      const z=random()**1.5,y=round(191+168*z);
      return 'M'+round(368+(random()+random()-1)*(45+142*z))+' '+y+'h'+round(1+random()*14*(.2+z));
    });
    return '<path d="'+d+'" stroke-width="'+(.45+j*.28)+'" class="hb-glitter" style="animation-delay:-'+j*.79+'s"/>';
  });
  const village=rows(10,i=>{
    const x=i*16-4, y=163+Math.floor(random()*11), w=10+Math.floor(random()*11);
    return '<g transform="translate('+x+' '+y+')"><path fill="#b78967" d="M0 5L7 0H'+w+'l4 5v9H0Z"/><path fill="#55414a" d="M-2 5L6-1H'+w+'l6 6Z"/><path fill="#ffd47b" d="M4 8h2v3H4zM9 8h3v3H9z"/></g>';
  });
  const pierReflection=rows(48,i=>{
    const y=193+Math.floor(random()**2*43),x=453+Math.floor(random()*196);
    return 'M'+x+' '+y+'h'+Math.ceil(random()*16);
  });
  return `<svg class="spt-harbor" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%" role="img" aria-label="朝阳下的渔船、海湾与远处的港口">
<style>
.spt-harbor{display:block;overflow:hidden;stroke-linejoin:round;stroke-linecap:round;isolation:isolate}
.spt-harbor .hb-boat{transform-origin:171px 276px;animation:hb-roll 5s ease-in-out infinite alternate}
.spt-harbor .hb-glitter{animation:hb-flash 2.8s ease-in-out infinite alternate}
.spt-harbor .hb-wake{animation:hb-wash 7s ease-in-out infinite alternate}
.spt-harbor .hb-birds{animation:hb-flight 21s linear infinite}
.spt-harbor .hb-cloud{animation:hb-air 29s ease-in-out infinite alternate}
.spt-harbor .hb-guides{display:none}
@keyframes hb-roll{from{transform:translateY(-1.4px) rotate(-.8deg)}to{transform:translateY(1.7px) rotate(.7deg)}}
@keyframes hb-air{from{transform:translateX(-13px)}to{transform:translateX(22px)}}
@keyframes hb-wash{to{transform:translate(8px,1px)}}
@keyframes hb-flash{0%{opacity:.2;transform:translateX(-2px)}70%{opacity:1}100%{opacity:.68;transform:translate(5px,-1px)}}
@keyframes hb-flight{from{transform:translate(-355px,40px)}to{transform:translate(458px,-30px)}}
.spt-harbor .hb-birds{animation-delay:-8.5s}
[data-scene="0"] .spt-harbor{--hb-ink:#d9ff58;--hb-paper:#0c100b}
[data-scene="1"] .spt-harbor{--hb-ink:#ede6cb;--hb-paper:#24241f}
:is([data-scene="0"],[data-scene="1"]) .spt-harbor :is(path,rect,circle,ellipse,polygon,polyline){fill:var(--hb-paper);stroke:var(--hb-ink);stroke-width:1}
:is([data-scene="0"],[data-scene="1"]) .spt-harbor :is(.hb-ink path,.hb-lines,.hb-guides path){fill:none}
:is([data-scene="0"],[data-scene="1"]) .spt-harbor .hb-field{stroke:none}
:is([data-scene="0"],[data-scene="1"]) .spt-harbor .hb-only-color,[data-scene="0"] .spt-harbor .hb-detail{display:none}
[data-scene="1"] .spt-harbor .hb-guides{display:inline}
[data-scene="1"] .spt-harbor .hb-wall{fill:url(#hb-hatch)}
[data-scene="1"] .spt-harbor .hb-sun{fill:var(--hb-ink)}
[data-scene="1"] .spt-harbor .hb-guides .hb-corner{stroke-width:2;stroke:#d9ff58}
[data-scene="0"] .spt-harbor .hb-ink path,[data-scene="1"] .spt-harbor .hb-ink path{stroke-width:.7}
.is-paused .spt-harbor *{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){.spt-harbor *{animation:none!important}}
</style>
<defs>
 <linearGradient id="hb-sky" x2="0" y2="1"><stop stop-color="#477c91"/><stop offset=".5" stop-color="#e0b898"/><stop offset="1" stop-color="#ffe3a2"/></linearGradient>
 <radialGradient id="hb-halo"><stop stop-color="#fff7cd"/><stop offset=".23" stop-color="#ffdd8b" stop-opacity=".9"/><stop offset="1" stop-color="#ffb670" stop-opacity="0"/></radialGradient>
 <linearGradient id="hb-sea" x2=".1" y2="1"><stop stop-color="#dbb18f"/><stop offset=".37" stop-color="#698e94"/><stop offset="1" stop-color="#103f4d"/></linearGradient>
 <radialGradient id="hb-gold" cx=".5" cy="0" r=".49" gradientTransform="scale(1 2.5)"><stop stop-color="#fff8c4"/><stop offset=".22" stop-color="#ffe8a8" stop-opacity=".97"/><stop offset=".57" stop-color="#ffc77d" stop-opacity=".6"/><stop offset="1" stop-color="#ff9d51" stop-opacity="0"/></radialGradient>
 <pattern id="hb-hatch" width="4" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><path d="M0 0V6" stroke="#eadfc3" opacity=".36"/></pattern>
</defs>
<rect class="hb-field" width="640" height="360" fill="#0c100b"/>
<rect class="hb-only-color" width="640" height="197" fill="url(#hb-sky)"/>
<circle class="hb-only-color" cx="376" cy="138" r="212" fill="url(#hb-halo)"/>
<g class="hb-cloud hb-detail" opacity=".5" fill="#ffebbf">
<path d="M-40 53Q14 47 39 48T107 40Q135 32 175 43T268 52Q158 57-40 53ZM409 83Q479 72 507 77T604 70L704 76L570 81Z"/>
<path d="M199 99Q228 91 247 97Q261 93 272 97L351 101ZM341 55L485 43L522 47L470 48Z"/>
</g>
<circle class="hb-sun" cx="376" cy="133" r="31" fill="#fffae3"/>
<path fill="#af8272" opacity=".72" d="M-2 114L62 107L84 98L132 112L153 104L174 113L202 115L247 130L263 129L298 139L321 136L369 151L397 148L420 138L437 141L481 112L512 101L538 124L555 121L592 143L644 112V192H-2Z"/>
<path class="hb-wall" fill="#827574" d="M-3 111L39 89L77 94L115 117L143 120L168 136L209 141L243 156L285 152L336 170L386 161L438 166L468 153L518 148L571 125L618 115L645 117V191H-3Z"/>
<path fill="#44606a" d="M-2 111L32 124L60 131L96 145L134 147L181 170L218 172L281 187H-2ZM401 185L465 171L490 166L532 146L579 141L618 135L650 120V191H401Z"/>
<path fill="#253f49" d="M-2 136Q35 145 56 160L113 165L158 180L197 189H-2Z"/>
<g class="hb-detail">${village}</g>
<path fill="#29424c" d="M-1 178L92 181L173 186L214 191H-1Z"/>
<g fill="#54606a" class="hb-detail">${pier}<path d="M538 174V119L542 107L546 175M565 175V138H572V175M586 173V126H592V173"/></g>
<g class="hb-ink" stroke="#ffcb74" stroke-width="1.2">${windows}</g>
<g fill="#863f35" stroke="#784135">
${[[468,181,.56],[520,181,.71],[588,182,1],[636,182,.81]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">
<path d="M-17 0L-7-64H5L19 0H14L4-26H-7L-13 0ZM-5-63L-2-102H1L4-63Z"/>
<path d="M-80-65L35-63L38-59L-80-62Z"/>
<g class="hb-ink" fill="none" stroke-width="1.25"><path d="M-80-65L0-101L32-63M-39-64L-2-100M-11-28L10-48H-10L11-28ZM-41-62V-29H-34V-62"/></g>
<path fill="#583739" d="M-48-30H-27V-24H-48ZM14-58H30V-50H14Z"/>
</g>`).join('')}
</g>
<path fill="#273e48" d="M414 182H640V195H396Z"/>
<path class="hb-field" d="M0 189H640V360H0Z" fill="url(#hb-sea)"/>
<path class="hb-only-color" fill="url(#hb-gold)" opacity=".86" d="M216 189H536V360H216Z"/>
<g fill="none" class="hb-ink"><path d="M0 190H640" stroke="#ffc489" stroke-width="1.2"/><path d="${pierReflection}" opacity=".42" stroke="#294351" stroke-width="2.6"/></g>
<g class="hb-wake hb-ink hb-detail" fill="none">${ripples}</g>
<g class="hb-ink" fill="none" stroke="#fff4ba">${glints}</g>
<g fill="#2a4248" stroke="#2a4248">
${[[295,208,.58],[43,223,.77],[420,223,.8],[563,200,.52],[363,196,.35]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">
<path d="M-24-7L18-6L25-9L20-2L12 0H-19Z M-15-6V-12H-3V-6Z"/>
<path class="hb-lines" fill="none" d="M1-7V-27L19-6M-18-6L1-22" stroke-width="1.1"/>
<path class="hb-lines" fill="none" d="M-22 3h37m-29 3h33m-22 3h12" opacity=".63" stroke-width="1.9"/></g>`).join('')}
</g>
<g class="hb-boat" fill="#112c34">
<path class="hb-detail" fill="#061d28" opacity=".48" d="M50 276Q162 290 245 277L187 287L234 290L214 295L142 294L193 299H87L143 292L65 288L102 285Z"/>
<g class="hb-ink" fill="none" stroke="#263038" stroke-width="1.25">
<path d="M73 250L157 132L238 254M157 151L96 220M158 164L218 244M83 211L158 157L192 201M58 245L103 194L159 151M235 255L213 218L185 246"/>
<path d="M77 247L83 193M211 249L214 210" stroke-width="2.6"/>
</g>
<path d="M153 252L155 126L158 122L159 255Z"/>
<path fill="#d8613d" d="M157 128Q168 122 177 127L194 124Q186 128 190 132Q180 138 174 134L158 137Z"/>
<g class="hb-detail">
<path fill="#693d30" d="M108 178L157 157L196 202L158 173Z"/>
<path fill="#ce895b" d="M159 174L197 202L180 206L158 181Z"/>
<path d="M56 254V235H96V254M202 253Q213 236 219 242Q232 240 233 253Z"/>
<path fill="#2c4347" d="M80 211L140 211L145 252H75Z"/>
<path fill="#eca961" d="M87 217H98V229H86ZM103 217H115V229H103ZM120 217H134V229H120Z"/>
<path d="M69 211Q98 205 148 207L153 213L68 216ZM81 234H141V236H81Z"/>
<path fill="#122f37" d="M178 224Q176 216 183 215Q188 215 189 220L188 225L195 245L192 250H173L175 235Z"/>
<path fill="#ac7042" d="M169 220L182 212L195 219Z"/>
<path class="hb-lines" fill="none" d="M189 228L205 236L213 229M183 227L198 242" stroke="#112c34" stroke-width="4"/>
</g>
<path d="M38 238Q120 261 261 243L246 266Q216 285 76 278Q52 272 38 238Z" class="hb-wall"/>
<path class="hb-ink hb-lines" stroke="#b45b39" stroke-width="5" fill="none" d="M47 251Q127 270 254 251"/>
<path class="hb-ink hb-lines" stroke="#f6bc77" stroke-width="1.6" fill="none" d="M37 238Q134 263 261 243"/>
<g class="hb-detail" fill="none" stroke="#091f26" stroke-width="5"><circle cx="89" cy="258" r="8"/><circle cx="194" cy="260" r="8"/><circle cx="223" cy="256" r="7"/></g>
<g class="hb-detail hb-ink" stroke="#b0d3c9" stroke-width="1.4" fill="none"><path d="M42 278H129M66 283H218M186 278H253M61 288H103M201 285H245"/></g>
</g>
<g class="hb-birds" fill="#263440">
<path d="M249 85Q257 82 265 88Q270 79 282 80Q271 82 265 92Q259 86 249 85Z"/>
<path d="M282 68Q290 66 296 71Q301 64 309 64Q300 66 296 74Q291 69 282 68Z"/>
<path d="M299 103Q304 100 310 104Q312 99 321 99Q315 100 310 107Z"/>
</g>
<g class="hb-guides" fill="none">
<path d="M214 0V360M427 0V360M0 120H640M0 240H640" stroke-dasharray="4 6" opacity=".26"/>
<path class="hb-corner" d="M18 43V18H43M597 18H622V43M18 317V342H43M597 342H622V317"/>
<path d="M309 180H331M320 169V191"/>
</g></svg>`;
})();
