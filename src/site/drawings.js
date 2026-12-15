// House drawings for the public site. Ported from the approved prototype.
// Every string here is static, authored markup (no user input), rendered with <Drawing>.
// p(): a self-drawing stroke. All drawings use <path pathLength=1> so the draw-on works everywhere.
const p = (d, { s = 'var(--ink)', w = 1.5, d0 = 0, t = 700, cls = 'ln', fill = 'none', o = 1, dash } = {}) =>
  `<path class="${cls}" d="${d}" pathLength="1" fill="${fill}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o!==1?`opacity="${o}"`:''} ${dash?`data-dash`:''} style="--d:${d0}ms;--t:${t}ms"/>`;
const f = (d, fill, d0, cls = 'fl') => `<path class="${cls}" d="${d}" fill="${fill}" stroke="none" style="--d:${d0}ms"/>`;
const rect = (x, y, w, h) => `M${x},${y}h${w}v${h}h${-w}Z`;

// Hero house: a port of BlueprintHouse — grid, ground, foundation, walls, roof, chimney, windows, door, bushes, then glow + smoke.
function heroBlueprint() {
  const A = 'var(--accent)', I = 'var(--ink)', G = 'rgba(var(--ink-rgb),.1)';
  let grid = '';
  for (let i = 0; i < 8; i++) grid += `<line x1="20" y1="${40+i*22}" x2="240" y2="${40+i*22}" stroke="${G}" stroke-width=".5"/>`;
  for (let i = 0; i < 10; i++) grid += `<line x1="${20+i*24}" y1="40" x2="${20+i*24}" y2="216" stroke="${G}" stroke-width=".5"/>`;
  return `<svg viewBox="0 0 260 230" role="img" aria-label="A house drawing itself, from blueprint lines to a lit home">
    <g class="fd" style="--d:0ms">${grid}</g>
    ${p('M35,195H225', { s:'rgba(var(--ink-rgb),.35)', w:1, d0:100 })}
    ${f(rect(60,185,140,10), 'rgba(var(--ink-rgb),.1)', 500)}
    ${p(rect(60,185,140,10), { s:I, w:1.6, d0:450, t:500 })}
    ${p('M65,185V115', { s:I, w:2, d0:900 })}${p('M195,185V115', { s:I, w:2, d0:900 })}
    ${p('M60,115H200', { s:I, w:2, d0:1300, t:500 })}
    ${f(rect(65,115,130,70), 'rgba(var(--ink-rgb),.1)', 1600)}
    ${p(rect(160,62,12,40), { s:A, w:1.6, d0:1700, t:500 })}
    ${f('M130,58L50,117H210Z', 'var(--accent-glow)', 2200)}
    ${p('M50,117L130,58L210,117', { s:A, w:2.5, d0:1750, t:800 })}
    <g class="pp" style="--d:2500ms">${f(rect(78,135,24,28),'rgba(var(--ink-rgb),.1)',0,'')}${p(rect(78,135,24,28)+'M90,135V163M78,149H102',{s:I,w:1.5,cls:''})}</g>
    <g class="pp" style="--d:2640ms">${f(rect(158,135,24,28),'rgba(var(--ink-rgb),.1)',0,'')}${p(rect(158,135,24,28)+'M170,135V163M158,149H182',{s:I,w:1.5,cls:''})}</g>
    <g class="pp" style="--d:2760ms">${f(rect(115,150,30,35),'var(--accent-glow)',0,'')}${p(rect(115,150,30,35),{s:A,w:1.6,cls:''})}<circle cx="139" cy="168" r="2" fill="${A}"/></g>
    <rect class="glow" x="79" y="136" width="22" height="26" rx="1.5" fill="var(--accent-glow)" style="--d:3300ms"/>
    <rect class="glow" x="159" y="136" width="22" height="26" rx="1.5" fill="var(--accent-glow)" style="--d:3500ms"/>
    ${f(rect(111,185,38,4), 'rgba(var(--ink-rgb),.25)', 2900)}
    <g class="pp" style="--d:3000ms"><ellipse cx="46" cy="190" rx="12" ry="7" fill="rgba(var(--ink-rgb),.1)" stroke="rgba(var(--ink-rgb),.3)"/></g>
    <g class="pp" style="--d:3100ms"><ellipse cx="218" cy="190" rx="14" ry="8" fill="rgba(var(--ink-rgb),.1)" stroke="rgba(var(--ink-rgb),.3)"/></g>
    <circle class="smoke" cx="166" cy="52" r="2.5" fill="var(--accent-glow)" style="--d:3400ms"/>
    <circle class="smoke b" cx="169" cy="42" r="3.5" fill="rgba(var(--ink-rgb),.15)" style="--d:4000ms"/>
    <g class="fd" style="--d:1000ms"><g class="fdo" style="--d:2600ms">
      <path d="M65,203H195M65,199V207M195,199V207" stroke="rgba(var(--ink-rgb),.4)" stroke-width=".6"/>
      <text x="130" y="214" text-anchor="middle" font-size="7" fill="rgba(var(--ink-rgb),.55)" font-family="DM Mono, monospace">32'-6"</text>
    </g></g>
  </svg>`;
}

// Same timing as HouseAnimation.jsx: phase p starts at 200 + p*480 ms.
const PH = (p, extra = 0) => 200 + p * 480 + extra;
const at = (cls, p, extra = 0) => `class="${cls}" style="--d:${PH(p, extra)}ms"`;

function heroBrick() {
  const A = 'var(--accent)', I = 'var(--ink)', F = 'rgba(var(--ink-rgb),.12)', G = 'rgba(var(--ink-rgb),.3)';
  const rows = [[170,2,0],[159,2,9],[148,3,0],[137,3,9],[126,3,0],[115,4,9],[104,4,0]];
  let bricks = '';
  rows.forEach(([y, ph, off], ri) => { for (let ci = 0; ci < 7; ci++) { const x = 58 + off + ci * 20; if (x + 18 > 200) continue;
    bricks += `<rect ${at('ap', ph, ci*40 + ri*20)} x="${x}" y="${y}" width="18" height="9" rx="1" fill="${F}" stroke="${I}" stroke-width="1"/>`; } });
  let tiles = '';
  [0,1,2].forEach(r => { const y = 95 - r*16, hw = 60 - r*16, n = Math.max(2, 6 - r*2);
    for (let c = 0; c < n; c++) tiles += `<rect ${at('ap', 5, 80 + c*50 + r*100)} x="${130 - hw + c*(hw*2/n)}" y="${y}" width="${hw*2/n - 2}" height="13" rx="1" fill="var(--accent-glow)" stroke="${A}" stroke-width=".5"/>`; });
  const win = (x, d, gd) => `<g ${at('pp', 6, d)}><rect x="${x}" y="125" width="24" height="22" rx="2" fill="${F}" stroke="${I}" stroke-width="1.5"/><path d="M${x+12},125V147M${x},136H${x+24}" stroke="${I}" stroke-width=".8"/></g>
    <rect class="glow" style="--d:${PH(8, gd)}ms" x="${x+1}" y="126" width="22" height="20" rx="1.5" fill="var(--accent-glow)"/>`;
  return `<svg viewBox="0 0 260 230" role="img" aria-label="A house built brick by brick">
    ${p('M35,192H225', { s:G, w:1.5, d0:PH(0), t:480 })}
    <g ${at('ap', 1)}><rect x="55" y="180" width="150" height="12" rx="2" fill="${F}" stroke="${I}" stroke-width="1.5"/><path d="M75,182V190M130,182V190M185,182V190" stroke="${G}" stroke-width=".8"/></g>
    ${bricks}
    ${p('M48,106L130,52', { s:A, w:2.5, d0:PH(5), t:480 })}${p('M212,106L130,52', { s:A, w:2.5, d0:PH(5), t:480 })}${p('M48,106H212', { s:A, w:2, d0:PH(5), t:480 })}
    ${tiles}
    <g ${at('ap', 5, 300)}><rect x="158" y="55" width="14" height="30" rx="1" fill="${F}" stroke="${A}" stroke-width="1.5"/><path d="M155,55H175" stroke="${A}" stroke-width="2"/></g>
    <circle class="smoke" cx="165" cy="45" r="3" fill="var(--accent-glow)" style="--d:${PH(8)}ms"/>
    <circle class="smoke b" cx="168" cy="35" r="4" fill="rgba(var(--ink-rgb),.15)" style="--d:${PH(8, 500)}ms"/>
    <g ${at('pp', 6)}><rect x="113" y="144" width="28" height="36" rx="3" fill="var(--accent-glow)" stroke="${A}" stroke-width="1.5"/><circle ${at('pp', 7, 60)} cx="135" cy="165" r="2" fill="${A}"/></g>
    ${win(70, 100, 0)}${win(164, 200, 500)}
    <ellipse ${at('pp', 7, 200)} cx="40" cy="188" rx="13" ry="7" fill="${F}" stroke="${G}"/>
    <ellipse ${at('pp', 7, 300)} cx="222" cy="188" rx="11" ry="6" fill="${F}" stroke="${G}"/>
    <rect ${at('ap', 7, 100)} x="108" y="180" width="38" height="5" rx="1" fill="${G}"/>
  </svg>`;
}

function heroSilhouette() {
  const A = 'var(--accent)', I = 'var(--ink)', C = 'var(--bg)';
  const win = (x, d, gd) => `<g ${at('pp', 6, d)}><rect x="${x}" y="128" width="28" height="28" rx="3" fill="${C}"/><path d="M${x+14},128V156M${x},142H${x+28}" stroke="${I}" stroke-width="1.5"/></g>
    <rect class="glow" style="--d:${PH(8, gd)}ms" x="${x+1}" y="129" width="26" height="26" rx="2.5" fill="var(--accent-glow)"/>`;
  const tree = (x, top, r1, r2, d) => `<g ${at('pp', 7, d)}><path d="M${x},192V${top}" stroke="${I}" stroke-width="2"/><circle cx="${x}" cy="${top-4}" r="${r1}" fill="${I}" opacity=".5"/><circle cx="${x}" cy="${top-8}" r="${r2}" fill="${I}" opacity=".4"/></g>`;
  return `<svg viewBox="0 0 260 230" role="img" aria-label="A house rising as a silhouette">
    <g ${at('fd', 0)}><rect x="20" y="192" width="220" height="30" fill="rgba(var(--ink-rgb),.1)"/><path d="M20,192H240" stroke="${I}"/></g>
    <g ${at('rs', 1)}>
      <rect ${at('rs', 2)} x="60" y="108" width="140" height="84" fill="${I}"/>
      <polygon ${at('rs', 4)} points="130,45 45,110 215,110" fill="${I}"/>
    </g>
    <g opacity=".35"><polygon ${at('rs', 5)} points="130,55 60,108 200,108" fill="${A}"/></g>
    <rect ${at('rs', 5)} x="165" y="50" width="16" height="35" rx="1" fill="${I}"/>
    <g opacity=".6"><rect ${at('rs', 5)} x="162" y="48" width="22" height="5" rx="1" fill="${A}"/></g>
    <circle class="smoke" cx="173" cy="38" r="3" fill="rgba(var(--ink-rgb),.12)" style="--d:${PH(8)}ms"/>
    <circle class="smoke b" cx="176" cy="28" r="4" fill="rgba(var(--ink-rgb),.08)" style="--d:${PH(8, 500)}ms"/>
    ${win(78, 0, 0)}${win(154, 150, 500)}
    <g ${at('pp', 6, 280)}><rect x="115" y="148" width="30" height="44" rx="4" fill="${C}"/><path d="M115,160Q130,148 145,160" fill="none" stroke="${I}"/><circle ${at('pp', 7, 80)} cx="139" cy="172" r="2.5" fill="${A}"/></g>
    <g opacity=".5"><rect ${at('fd', 7)} x="110" y="189" width="40" height="3" rx="1" fill="${A}"/></g>
    ${tree(35, 174, 8, 6, 200)}${tree(230, 178, 7, 5, 350)}
  </svg>`;
}

const HERO = { blueprint: heroBlueprint, brick: heroBrick, silhouette: heroSilhouette };

// Intro elevation (viewBox 400x300). Door is an HTML element layered on top so it can swing in 3D.
function introBlueprint() {
  const A = 'var(--accent)', I = 'var(--ink)', thin = 'rgba(var(--ink-rgb),.55)';
  const lines = (s, w, base) => [
    p('M20,250H380', { s, w:w*.7, d0:base+0, t:600 }),
    p(rect(90,238,220,12), { s, w, d0:base+200, t:500 }),
    p('M100,238V140', { s, w, d0:base+380 }), p('M300,238V140', { s, w, d0:base+380 }),
    p('M92,140H308', { s, w, d0:base+620, t:500 }),
    p(rect(248,66,16,46), { s, w, d0:base+760, t:400 }),
    p('M78,142L200,62L322,142', { s, w:w*1.1, d0:base+820, t:700 }),
    p(rect(122,160,40,40)+'M142,160V200M122,180H162', { s, w:w*.85, d0:base+1050, t:600 }),
    p(rect(238,160,40,40)+'M258,160V200M238,180H278', { s, w:w*.85, d0:base+1120, t:600 }),
    p(rect(182,172,36,66), { s, w, d0:base+1180, t:500 }),
    p(rect(176,238,48,5), { s, w:w*.8, d0:base+1250, t:300 }),
  ].join('');
  return `<svg viewBox="0 0 400 300" aria-hidden="true">
    <g>${lines(thin, 1, 150)}</g>
    <g class="fd" style="--d:450ms"><g class="fdo" style="--d:1700ms" font-family="DM Mono, monospace" font-size="8" fill="rgba(var(--ink-rgb),.6)">
      <path d="M100,268H300M100,263V273M300,263V273" stroke="rgba(var(--ink-rgb),.45)" stroke-width=".7"/>
      <text x="200" y="282" text-anchor="middle">32'-6"</text>
      <path d="M338,140V238M333,140H343M333,238H343" stroke="rgba(var(--ink-rgb),.45)" stroke-width=".7"/>
      <text x="346" y="192">9'-0"</text>
      <path d="M200,62L232,40H262" stroke="rgba(var(--ink-rgb),.45)" stroke-width=".7" fill="none"/>
      <text x="266" y="43">6/12 PITCH</text>
      <path d="M142,180L104,112H70" stroke="rgba(var(--ink-rgb),.45)" stroke-width=".7" fill="none"/>
      <text x="22" y="108">3040 DH</text>
    </g></g>
    <g class="fd" style="--d:1600ms">
      <path d="${rect(100,140,200,98)}" fill="rgba(var(--ink-rgb),.1)"/>
      <path d="M78,142L200,62L322,142Z" fill="var(--accent-glow)"/>
      <path d="${rect(248,66,16,46)}" fill="var(--bg)" stroke="${A}" stroke-width="2"/>
      <path d="M78,142L200,62L322,142" fill="none" stroke="${A}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M100,238V140M300,238V140M92,140H308" stroke="${I}" stroke-width="2.4"/>
      <path d="${rect(90,238,220,12)}" fill="rgba(var(--ink-rgb),.12)" stroke="${I}" stroke-width="2"/>
      <path d="${rect(122,160,40,40)}" fill="var(--accent-glow)" stroke="${I}" stroke-width="2"/>
      <path d="${rect(238,160,40,40)}" fill="var(--accent-glow)" stroke="${I}" stroke-width="2"/>
      <path d="M142,160V200M122,180H162M258,160V200M238,180H278" stroke="${I}" stroke-width="1.4"/>
      <path d="${rect(176,238,48,5)}" fill="rgba(var(--ink-rgb),.3)"/>
      <path d="M20,250H380" stroke="rgba(var(--ink-rgb),.4)" stroke-width="1"/>
      <ellipse cx="70" cy="246" rx="16" ry="9" fill="rgba(var(--accent-2-rgb),.35)"/>
      <ellipse cx="332" cy="245" rx="20" ry="10" fill="rgba(var(--accent-2-rgb),.35)"/>
    </g>
  </svg>`;
}

function introBrick() {
  const A = 'var(--accent)', I = 'var(--ink)', F = 'rgba(var(--ink-rgb),.12)';
  const holes = [[122,160,162,200],[238,160,278,200],[182,172,218,238]];
  let bricks = '';
  for (let r = 0; r < 7; r++) {
    const y = 226 - r*14;
    for (let c = 0; c < 9; c++) {
      const x = 100 + c*28 - (r % 2 ? 14 : 0), w = 26;
      const x0 = Math.max(100, x), x1 = Math.min(300, x + w); if (x1 - x0 < 6) continue;
      if (holes.some(([a,b,c2,d]) => x1 > a && x0 < c2 && y + 12 > b && y < d)) continue;
      bricks += `<rect class="ap" style="--d:${200 + r*150 + c*28}ms" x="${x0}" y="${y}" width="${x1-x0}" height="12" rx="1" fill="${F}" stroke="${I}" stroke-width="1"/>`;
    }
  }
  let tiles = '';
  [0,1,2,3].forEach(r => { const y = 128 - r*18, hw = 100 - r*28, n = Math.max(2, 7 - r*2);
    for (let c = 0; c < n; c++) tiles += `<rect class="ap" style="--d:${1350 + r*90 + c*30}ms" x="${200 - hw + c*(hw*2/n)}" y="${y}" width="${hw*2/n - 3}" height="15" rx="1" fill="var(--accent-glow)" stroke="${A}" stroke-width=".6"/>`; });
  const win = (x, d) => `<g class="pp" style="--d:${d}ms"><rect x="${x}" y="160" width="40" height="40" fill="var(--accent-glow)" stroke="${I}" stroke-width="2"/><path d="M${x+20},160V200M${x},180H${x+40}" stroke="${I}" stroke-width="1.4"/></g>`;
  return `<svg viewBox="0 0 400 300" aria-hidden="true">
    ${p('M20,250H380', { s:'rgba(var(--ink-rgb),.4)', w:1, d0:0, t:600 })}
    <g class="ap" style="--d:120ms"><rect x="90" y="238" width="220" height="12" rx="2" fill="${F}" stroke="${I}" stroke-width="2"/></g>
    ${bricks}
    ${p('M78,142L200,62L322,142', { s:A, w:3, d0:1200, t:500 })}
    ${tiles}
    <g class="ap" style="--d:1500ms"><rect x="248" y="66" width="16" height="40" fill="${F}" stroke="${A}" stroke-width="2"/></g>
    ${win(122, 1450)}${win(238, 1530)}
    <g class="fd" style="--d:1500ms"><rect x="176" y="238" width="48" height="5" fill="rgba(var(--ink-rgb),.3)"/>
      <ellipse cx="70" cy="246" rx="16" ry="9" fill="rgba(var(--accent-2-rgb),.35)"/><ellipse cx="332" cy="245" rx="20" ry="10" fill="rgba(var(--accent-2-rgb),.35)"/></g>
  </svg>`;
}

function introSilhouette() {
  const A = 'var(--accent)', I = 'var(--ink)', C = 'var(--bg)';
  const win = (x, d) => `<g class="pp" style="--d:${d}ms"><rect x="${x}" y="160" width="40" height="40" rx="3" fill="var(--accent-glow)"/><rect x="${x}" y="160" width="40" height="40" rx="3" fill="${C}" opacity=".55"/><path d="M${x+20},160V200M${x},180H${x+40}" stroke="${I}" stroke-width="2"/></g>`;
  return `<svg viewBox="0 0 400 300" aria-hidden="true">
    <g class="fd" style="--d:0ms"><rect x="0" y="250" width="400" height="50" fill="rgba(var(--ink-rgb),.08)"/><path d="M0,250H400" stroke="${I}" stroke-width="1"/></g>
    <rect class="rs" style="--d:250ms" x="100" y="140" width="200" height="110" fill="${I}"/>
    <polygon class="rs" style="--d:650ms" points="200,58 74,144 326,144" fill="${I}"/>
    <g opacity=".35"><polygon class="rs" style="--d:950ms" points="200,72 100,140 300,140" fill="${A}"/></g>
    <rect class="rs" style="--d:900ms" x="248" y="66" width="18" height="44" fill="${I}"/>
    <g opacity=".6"><rect class="rs" style="--d:950ms" x="244" y="62" width="26" height="6" rx="1" fill="${A}"/></g>
    <rect class="pp" style="--d:1250ms" x="182" y="172" width="36" height="66" rx="3" fill="${C}"/>
    ${win(122, 1300)}${win(238, 1400)}
    <g class="pp" style="--d:1450ms"><path d="M60,250V226" stroke="${I}" stroke-width="2.5"/><circle cx="60" cy="220" r="12" fill="${I}" opacity=".5"/></g>
    <g class="pp" style="--d:1550ms"><path d="M342,250V230" stroke="${I}" stroke-width="2.5"/><circle cx="342" cy="224" r="10" fill="${I}" opacity=".5"/></g>
  </svg>`;
}

const INTRO = { blueprint: introBlueprint, brick: introBrick, silhouette: introSilhouette };
// Keyed house for Direction C. Each part maps to one thing residents can do.
const KEYS = [
  { k:1, part:'mail', t:'Mailbox', h:'Pay rent', d:'Log each payment and get a receipt for it.' },
  { k:2, part:'win',  t:'Windows', h:'Sign your lease', d:'Read and e-sign it on your phone.' },
  { k:3, part:'door', t:'Front door', h:'Report a repair', d:'Add photos. Follow it until it’s done.' },
  { k:4, part:'roof', t:'Roof', h:'Keep your records', d:'Lease, payments, and notices in one place.' },
];
function keyedHouse() {
  const A = 'var(--accent)', I = 'var(--ink)';
  const tag = (k, x, y, lx, ly) => `<g class="tag" data-k="${k}" tabindex="0" role="button" aria-label="${KEYS[k-1].h}">
    <path d="M${x},${y}L${lx},${ly}" stroke="var(--accent)" stroke-width=".8" fill="none"/>
    <circle cx="${lx}" cy="${ly}" r="9"/><text x="${lx}" y="${ly+3.5}" text-anchor="middle">${k}</text></g>`;
  return `<svg class="keyed" viewBox="0 0 400 300" role="img" aria-label="House drawing with numbered notes">
    ${p('M10,250H390',{s:'rgba(var(--ink-rgb),.4)',w:1,d0:0,t:900})}
    <g class="part" data-part="roof">
      ${f('M78,142L200,62L322,142Z','var(--accent-glow)',1500)}
      ${p(rect(248,66,16,46),{s:A,w:1.8,d0:700,t:400})}
      ${p('M78,142L200,62L322,142',{s:A,w:2.6,d0:750,t:700})}
    </g>
    <g class="part" data-part="body">
      ${f(rect(100,140,200,98),'rgba(var(--ink-rgb),.08)',1500)}
      ${p('M100,238V140H300V238',{s:I,w:2,d0:250,t:800})}
      ${p(rect(90,238,220,12),{s:I,w:1.6,d0:150,t:500})}
    </g>
    <g class="part" data-part="win">
      ${f(rect(122,160,40,40)+rect(238,160,40,40),'var(--accent-glow)',1700)}
      ${p(rect(122,160,40,40)+'M142,160V200M122,180H162'+rect(238,160,40,40)+'M258,160V200M238,180H278',{s:I,w:1.6,d0:1100,t:600})}
    </g>
    <g class="part" data-part="door">
      ${f(rect(182,172,36,66),'var(--accent-glow)',1700)}
      ${p(rect(182,172,36,66),{s:A,w:2,d0:1200,t:500})}
      <circle class="pp" cx="211" cy="206" r="2.2" fill="${A}" style="--d:1800ms"/>
    </g>
    <g class="part" data-part="mail">
      ${p('M48,250V214',{s:I,w:1.8,d0:1300,t:300})}
      ${p('M34,214h28v-12a6,6 0 0 0 -6,-6h-16a6,6 0 0 0 -6,6Z',{s:A,w:1.6,d0:1400,t:400})}
      ${p('M62,206h6v-8',{s:A,w:1.4,d0:1600,t:200})}
    </g>
    <g class="fd" style="--d:1900ms">
      ${tag(1,48,198,30,160)}${tag(2,278,170,350,150)}${tag(3,218,205,262,280)}${tag(4,150,95,110,60)}
    </g>
  </svg>`;
}

const ICON = {
  rent:'<svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="7" width="22" height="15" rx="2"/><path d="M3 12h22M7 17h5"/></svg>',
  lease:'<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M7 3h10l5 5v17H7z"/><path d="M17 3v5h5M10 14h9M10 18h6M10 22c2-2 3 1 5-1"/></svg>',
  fix:'<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M17 4a5 5 0 0 0-5 6.5L4.5 18a2.1 2.1 0 0 0 3 3l7.5-7.5A5 5 0 0 0 21.5 9l-3 3-3-1-1-3 3-3z"/></svg>',
  file:'<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 7h7l2 3h11v13H4z"/><path d="M4 12h20"/></svg>',
  pin:'<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 25s8-7.5 8-14a8 8 0 0 0-16 0c0 6.5 8 14 8 14z"/><circle cx="14" cy="11" r="3"/></svg>',
};

export { HERO, INTRO, KEYS, keyedHouse, ICON };
