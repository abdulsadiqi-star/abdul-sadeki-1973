// Deterministic frame renderer: window.draw(t) paints the frame at time t (seconds).
const W = 1080, H = 1920, CX = 540, CY = 1040;
const ctx = document.getElementById('c').getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const outCubic = x => 1 - Math.pow(1 - clamp(x), 3);
const inOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const outBack = x => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const fa = s => String(s).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const COL = ['#ff5c8a', '#4da3ff', '#4cd97b', '#ffc233', '#b07cff', '#ff6b81', '#38c6f4', '#46d68c', '#9d7bff'];

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function box(g, x, y, w, h, r, fill, stroke, lw = 2) {
  rr(g, x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function txt(g, s, x, y, size, color = '#fff', weight = 500, font = 'V', align = 'center', dir) {
  g.font = `${weight} ${size}px ${font}, V, P`;
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.direction = dir || (/[\u0600-\u06FF]/.test(s) ? 'rtl' : 'ltr');
  g.fillText(s, x, y);
}
// Draw code with simple syntax colouring; `n` = number of visible characters (typing effect)
function code(g, lines, x, y, size, lh, n = 1e9, hi = -1, hiW = 800) {
  g.font = `400 ${size}px M`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.direction = 'ltr';
  let used = 0;
  lines.forEach((ln, i) => {
    if (i === hi) box(g, x - 16, y + i * lh - lh / 2, hiW, lh, 10, 'rgba(255,255,255,.09)');
    g.font = `400 ${size}px M`; g.textAlign = 'left'; g.direction = 'ltr';
    let cx = x;
    for (const tok of ln.match(/"[^"]*"|def\b|return\b|\d+|[A-Za-z_]+|\s+|./g) || []) {
      if (used >= n) return;
      const part = tok.slice(0, n - used); used += part.length;
      g.fillStyle = /^"/.test(tok) ? '#ff9ac1' : /^(def|return)$/.test(tok) ? '#6fb6ff' : /^\d/.test(tok) ? '#ffcf6b'
        : /_/.test(tok) ? '#8fe3c0' : '#e6e8ee';
      g.fillText(part, cx, y + i * lh); cx += g.measureText(part).width;
    }
  });
}
function gear(g, x, y, r, teeth, a, color) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color; g.beginPath();
  for (let i = 0; i < teeth * 4; i++) {
    const rad = (i % 4 < 2) ? r : r * .8, ang = i / (teeth * 4) * Math.PI * 2;
    g[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  g.closePath(); g.moveTo(r * .34, 0); g.arc(0, 0, r * .34, 0, Math.PI * 2, true); g.fill('evenodd'); g.restore();
}
function check(g, x, y, r, k = 1) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(outBack(k), outBack(k));
  g.fillStyle = '#1fbf86'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = r * .18; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-r * .45, 0); g.lineTo(-r * .1, r * .35); g.lineTo(r * .48, -r * .3); g.stroke(); g.restore();
}

// ---------- assets & card textures ----------
const IMG = {};
const loadImg = n => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IMG[n] = i; res(); }; i.onerror = rej; i.src = `assets/${n}.png`; });
function cover(g, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
const TEX = 320, PAD = 60, BLURS = [0, 6, 14, 24];
let CARDS = [];
function makeCard(bg, paint) {
  const base = new OffscreenCanvas(TEX, TEX), g = base.getContext('2d');
  rr(g, 0, 0, TEX, TEX, 30); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, TEX, TEX); paint(g);
  return BLURS.map(b => {
    if (!b) return base;
    const c = new OffscreenCanvas(TEX + PAD * 2, TEX + PAD * 2), cg = c.getContext('2d');
    cg.filter = `blur(${b}px)`; cg.drawImage(base, PAD, PAD); return c;
  });
}
function buildCards() {
  const c = 160;
  const big = (bg, s, col, font = 'P', size = 70) => makeCard(bg, g => txt(g, s, c, c, size, col, 600, font));
  const photo = (bg, name) => makeCard(bg, g => cover(g, IMG[name], 0, 0, TEX, TEX));
  const codeCard = (lines) => makeCard('#1b2030', g => code(g, lines, 22, 160 - (lines.length - 1) * 19, 21, 38));
  const tile = i => makeCard(COL[i], g => {
    txt(g, fa(i + 1), c, 135, 150, '#fff', 800);
    txt(g, ['User', 'Agent', 'Schema', 'Argument', 'Dispatch', 'Function', 'Runtime', 'Observation', 'Answer'][i], c, 255, 40, '#fff', 600, 'P');
  });
  CARDS = [
    photo('#ffd3e0', 'boy'), tile(0), photo('#d6e9ff', 'robot'), codeCard(['{', ' "price":', '   "number"', '}']),
    tile(2), big('#fff4cc', '500000', '#2a2140', 'P', 68), makeCard('#e9f0ff', g => { gear(g, 130, 140, 85, 9, .2, '#44506b'); gear(g, 225, 225, 60, 8, .5, '#6b7794'); }),
    codeCard(['def dispatch(', '  tool_name,', '  arguments):', '  return ...']), tile(3), photo('#e6ddff', 'robot2'),
    big('#ffe1ea', '10%', '#e0366d', 'P', 100), makeCard('#d9f6e5', g => check(g, c, c, 105)), tile(5),
    codeCard(['def calculate_', '    discount(', '  price,', '  percent):']), big('#111826', 'Python', '#ffd45c'),
    tile(7), big('#d9f6e5', '450000', '#14503a', 'P', 66), tile(8), big('#2b2168', 'Tool', '#fff', 'P', 80), tile(1)
  ];
}

// ---------- spiral of cards (the reference look) ----------
function key(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
    const [a, va] = pts[i - 1], [b, vb] = pts[i]; return lerp(va, vb, (t - a) / (b - a));
  }
  return pts[pts.length - 1][1];
}
const PER_REV = 12, LIVE = 24;
function spiral(flow, innerVis) {
  const base = Math.floor(flow), frac = flow - base;
  for (let j = 0; j < LIVE; j++) {
    const u = (j + frac) / PER_REV;                      // revolutions travelled from the centre
    const id = ((j - base) % CARDS.length + CARDS.length) % CARDS.length;
    const phi = u * Math.PI * 2;                         // counter-clockwise from the top
    const R = key(u, [[0, 250], [.25, 330], [.5, 380], [.75, 480], [1, 780], [1.5, 840], [1.75, 960], [2, 1150]]);
    const size = key(u, [[0, 45], [.25, 90], [.5, 130], [.75, 170], [1, 215], [1.5, 245], [2, 265]]);
    let alpha = key(u, [[0, 0], [.15, .18], [.5, .4], [.75, .65], [1, 1]]);
    const blur = key(u, [[0, 3], [.4, 2], [.7, 1], [.95, 0]]);
    alpha *= u < .95 ? innerVis : 1;
    if (alpha < .01) continue;
    const x = CX - R * Math.sin(phi), y = CY - R * Math.cos(phi);
    if (x < -size || x > W + size || y < -size || y > H + size) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-phi); ctx.scale(size / TEX, size / TEX);
    const lo = Math.floor(blur), mix = blur - lo;
    const paint = (lv, a) => { const t = CARDS[id][lv]; ctx.globalAlpha = a; ctx.drawImage(t, -t.width / 2, -t.height / 2); };
    paint(lo, alpha); if (mix > .02) paint(lo + 1, alpha * mix);
    ctx.restore();
  }
}

// ---------- shared layout ----------
function pill(s, x, y, size, k = 1, bg = 'rgba(255,255,255,.16)', color = '#fff') {
  ctx.save(); ctx.globalAlpha *= clamp(k);
  ctx.font = `500 ${size}px V, P`; ctx.direction = 'rtl';
  const w = ctx.measureText(s).width + size * 2.1;
  box(ctx, x - w / 2, y - size * 1.05, w, size * 2.1, size * 1.05, bg);
  txt(ctx, s, x, y + 2, size, color, 500); ctx.restore();
}
function rise(t0, t, fn, dy = 40) {
  const k = outCubic((t - t0) / .55); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * dy); fn(); ctx.restore();
}
const PANEL = { x: 100, y: 770, w: 880, h: 600 };
function panel(color) {
  const { x, y, w, h } = PANEL;
  ctx.save(); ctx.shadowColor = color + '55'; ctx.shadowBlur = 70;
  box(ctx, x, y, w, h, 44, '#0e1016'); ctx.restore();
  box(ctx, x, y, w, h, 44, null, color + '99', 3);
}

// ---------- step visuals (t = seconds inside the scene) ----------
const STEPS = [
  { title: 'کاربر سؤال می‌پرسد', en: 'User Input', cap: 'همه‌چیز با یک سؤال شروع می‌شود', draw(t, q) {
    ctx.save(); rr(ctx, 130, 1085, 230, 265, 30); ctx.clip(); cover(ctx, IMG.boy, 130, 1085, 230, 265); ctx.restore();
    rise(q[0], t, () => {
      box(ctx, 260, 805, 690, 240, 36, '#fff');
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(420, 1040); ctx.lineTo(372, 1105); ctx.lineTo(500, 1040); ctx.fill();
    });
    ['قیمت ۵۰۰٬۰۰۰ است', '۱۰ فیصد تخفیف بده.', 'قیمت نهایی چند می‌شود؟'].forEach((s, i) =>
      rise(q[i + 1], t, () => txt(ctx, s, 605, 855 + i * 70, 46, '#161229', 700), 20));
    rise(q[4], t, () => pill('User', 680, 1220, 38, 1, '#ff5c8a'));
  } },
  { title: 'ایجنت فکر می‌کند', en: 'Understand & Plan', cap: 'تحلیل درخواست و انتخاب ابزار مناسب', draw(t, q) {
    ctx.save(); ctx.beginPath(); ctx.arc(310, 1070, 180, 0, 7); ctx.fillStyle = '#d6e9ff'; ctx.fill(); ctx.clip();
    cover(ctx, IMG.robot, 130, 890 + Math.sin(t * 2.2) * 6, 360, 360); ctx.restore();
    const pick = t > q[1];
    ['send_email', 'calculate_discount', 'get_weather'].forEach((n, i) => rise(q[0] + i * .35, t, () => {
      const on = pick && i === 1, y = 900 + i * 140;
      ctx.save(); if (pick && !on) ctx.globalAlpha *= .3;
      box(ctx, 530, y, 420, 100, 24, on ? '#4da3ff' : '#1d2230', on ? '#cfe6ff' : '#3a4258');
      txt(ctx, n, 740, y + 52, 32, on ? '#04101f' : '#dfe5f2', 700, 'M'); ctx.restore();
    }));
    check(ctx, 945, 1040, 34, (t - q[1] - .3) / .4);
  } },
  { title: 'سکیما؛ راهنمای ابزار', en: 'Tool Schema', cap: 'مشخص می‌کند ابزار چه ورودی‌هایی لازم دارد', draw(t, q) {
    const hi = t > q[2] ? 4 : t > q[1] ? 3 : -1;
    code(ctx, ['{', '  "name": "calculate_discount",', '  "parameters": {', '    "price": "number",', '    "discount_percent": "number"', '  }', '}'],
      150, 860, 34, 72, (t - q[0]) * 22, hi, 780);
  } },
  { title: 'آرگیومنت‌ها آماده می‌شوند', en: 'Prepare Arguments', cap: 'مقدارهای واقعی از سؤال کاربر گرفته می‌شوند', draw(t, q) {
    rise(q[0], t, () => { box(ctx, 170, 815, 740, 110, 28, '#fff'); txt(ctx, 'قیمت ۵۰۰٬۰۰۰ است، ۱۰ فیصد تخفیف', 540, 872, 40, '#161229', 700); });
    code(ctx, ['{', '  "price":', '  "discount_percent":', '}'], 160, 1030, 38, 90, (t - q[1]) * 18);
    [['500000', 700, 440, 1120, q[2]], ['10', 320, 660, 1210, q[3]]].forEach(([v, x0, x1, y1, t0]) => {
      const k = inOut((t - t0) / 1); if (t < t0) return;
      const x = lerp(x0, x1 + 80, k), y = lerp(872, y1, k);
      box(ctx, x - 95, y - 36, 190, 72, 20, '#ffc233');
      txt(ctx, v, x, y + 2, 40, '#211800', 700, 'M');
    });
  } },
  { title: 'دیسپچ: ابزار پیدا می‌شود', en: 'Dispatch Tool', cap: 'ابزار درست را از روی نام پیدا و صدا می‌زند', draw(t, q) {
    code(ctx, ['def dispatch_tool(tool_name, arguments):', '    tool_function = TOOL_FUNCTIONS[tool_name]', '    result = tool_function(**arguments)', '    return result'],
      140, 850, 29, 68, (t - q[0]) * 38, t > q[3] ? 2 : t > q[1] ? 1 : -1, 810);
    rise(q[2], t, () => {
      box(ctx, 140, 1170, 330, 130, 26, '#241a3d', '#b07cff', 3); txt(ctx, 'tool_name', 305, 1235, 34, '#e9ddff', 700, 'M');
      box(ctx, 610, 1170, 330, 130, 26, '#241a3d', '#b07cff', 3); txt(ctx, 'Function', 775, 1235, 38, '#e9ddff', 600, 'P');
    });
    if (t > q[2] + .7) {
      ctx.strokeStyle = '#b07cff'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 70;
      ctx.beginPath(); ctx.moveTo(485, 1235); ctx.lineTo(lerp(485, 595, clamp(t - q[2] - .7)), 1235); ctx.stroke(); ctx.setLineDash([]);
    }
  } },
  { title: 'تابع پایتون کار را انجام می‌دهد', en: 'Function (Tool)', cap: 'همان کدی که تخفیف را محاسبه می‌کند', draw(t, q) {
    code(ctx, ['def calculate_discount(price, discount_percent):', '    discount = price * (discount_percent / 100)', '    final_price = price - discount', '    return final_price'],
      135, 845, 27, 64, (t - q[0]) * 45, t > q[2] + 1.6 ? 3 : t > q[2] ? 2 : t > q[1] ? 1 : -1, 815);
    rise(q[1], t, () => { box(ctx, 160, 1110, 760, 90, 22, '#2a1620'); txt(ctx, '500000 × 10 / 100 = 50000', 540, 1157, 40, '#ffb3c1', 700, 'M'); });
    rise(q[2], t, () => { box(ctx, 160, 1220, 760, 90, 22, '#13291f'); txt(ctx, '500000 − 50000 = 450000', 540, 1267, 40, '#a9f0c6', 700, 'M'); });
  } },
  { title: 'رَن‌تایم: اجرای واقعی', en: 'Execute Code', cap: 'کد واقعاً اجرا و نتیجه محاسبه می‌شود', draw(t, q) {
    const spin = t * 1.8;
    gear(ctx, 470, 940, 130, 10, spin, '#38c6f4'); gear(ctx, 660, 1030, 85, 8, -spin * 1.32 + .25, '#8fdcf7');
    rise(q[0], t, () => { box(ctx, 150, 1140, 780, 100, 24, '#14202b', '#38c6f4'); txt(ctx, 'calculate_discount(500000, 10)', 540, 1192, 36, '#dff6ff', 700, 'M'); });
    const k = inOut((t - q[0]) / (q[1] - q[0]));
    box(ctx, 150, 1282, 780, 22, 11, '#1d2733'); box(ctx, 150, 1282, Math.max(22, 780 * k), 22, 11, k >= 1 ? '#4cd97b' : '#38c6f4');
  } },
  { title: 'نتیجه برمی‌گردد', en: 'Observation', cap: 'خروجی ابزار دوباره به ایجنت داده می‌شود', draw(t, q) {
    box(ctx, 150, 830, 320, 140, 30, '#14231c', '#46d68c', 3); txt(ctx, 'Tool', 310, 902, 56, '#fff', 600, 'P');
    ctx.save(); rr(ctx, 620, 1070, 300, 260, 30); ctx.fillStyle = '#d6e9ff'; ctx.fill(); ctx.clip(); cover(ctx, IMG.robot, 620, 1060, 300, 300); ctx.restore();
    ctx.strokeStyle = '#46d68c'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 70;
    ctx.beginPath(); ctx.moveTo(310, 990); ctx.quadraticCurveTo(310, 1200, 600, 1200); ctx.stroke(); ctx.setLineDash([]);
    if (t > q[0]) {
      const k = inOut((t - q[1]) / (q[2] - q[1]));
      const x = (1 - k) * (1 - k) * 310 + 2 * (1 - k) * k * 310 + k * k * 475, y = (1 - k) * (1 - k) * 990 + 2 * (1 - k) * k * 1200 + k * k * 1200;
      box(ctx, x - 130, y - 48, 260, 96, 24, '#fff'); txt(ctx, '450000', x, y + 2, 52, '#14503a', 700, 'M');
    }
    check(ctx, 910, 1080, 46, (t - q[2] - .2) / .45);
  } },
  { title: 'پاسخ نهایی', en: 'Final Answer', cap: 'ایجنت نتیجه را به زبان ساده می‌گوید', draw(t, q) {
    rise(q[0], t, () => { box(ctx, 160, 815, 760, 250, 36, '#fff'); });
    rise(q[1], t, () => txt(ctx, 'قیمت نهایی بعد از ۱۰ فیصد تخفیف:', 540, 885, 42, '#161229', 700), 20);
    rise(q[2], t, () => txt(ctx, '۴۵۰٬۰۰۰', 540, 992, 92, '#6c3df4', 800), 30);
    ctx.save(); rr(ctx, 410, 1095, 260, 250, 30); ctx.fillStyle = '#e6ddff'; ctx.fill(); ctx.clip(); cover(ctx, IMG.robot2, 410, 1095, 260, 369); ctx.restore();
    check(ctx, 740, 1210, 62, (t - q[3]) / .45);
  } }
];

// ---------- scenes ----------
let SCENES = [], TOTAL = 0;
function heading(t, lines, sub, btn, at) {
  const y0 = CY - 70 - (lines.length - 1) * 55;
  ctx.save(); const g = ctx.createRadialGradient(CX, CY, 60, CX, CY, 520);
  g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, CY - 520, W, 1040); ctx.restore();
  lines.forEach((l, i) => rise(i ? (at.length > 3 ? at[1] : at[0] + .2) : at[0], t, () => txt(ctx, l, CX, y0 + i * 118, 86, '#fff', 800)));
  const yb = y0 + (lines.length - 1) * 118;
  rise(at[at.length - 2], t, () => txt(ctx, sub, CX, yb + 110, 40, '#c9ccd4', 400));
  rise(at[at.length - 1], t, () => pill(btn, CX, yb + 215, 34));
}
function stepScene(i, t, q) {
  const s = STEPS[i], c = COL[i];
  rise(.05, t, () => pill(`مرحلهٔ ${fa(i + 1)} از ۹`, CX, 505, 32, 1, c, '#0b0b10'));
  rise(.15, t, () => txt(ctx, s.title, CX, 612, 68, '#fff', 800));
  rise(.3, t, () => txt(ctx, s.en, CX, 703, 36, c, 500, 'P'));
  const k = outBack((t - .1) / .7);
  ctx.save(); ctx.globalAlpha *= clamp((t - .1) / .3);
  const my = PANEL.y + PANEL.h / 2;
  ctx.translate(CX, my); ctx.rotate((1 - k) * -.35); ctx.scale(.35 + .65 * k, .35 + .65 * k); ctx.translate(-CX, -my);
  panel(c); s.draw(t, q); ctx.restore();
  rise(.9, t, () => txt(ctx, s.cap, CX, 1440, 40, '#c9ccd4', 500));
}
function summary(t, q) {
  rise(.1, t, () => txt(ctx, 'خلاصهٔ مسیر', CX, 545, 76, '#fff', 800));
  const names = [['User', 'سؤال'], ['Agent', 'تصمیم'], ['Schema', 'راهنما'], ['Argument', 'مقادیر'], ['Dispatch', 'اجرا'], ['Function', 'تابع'], ['Runtime', 'اجرای واقعی'], ['Observation', 'نتیجه'], ['Answer', 'پاسخ']];
  const at = [q[0], q[1], q[2], q[2] + .5, q[3], q[3] + .45, q[3] + .9, q[4], q[5]];
  names.forEach(([en, f], i) => rise(at[i], t, () => {
    const col = 2 - (i % 3), row = Math.floor(i / 3), x = 100 + col * 305, y = 660 + row * 250;   // right-to-left order
    box(ctx, x, y, 270, 210, 34, '#10121a', COL[i], 4);
    ctx.fillStyle = COL[i]; ctx.beginPath(); ctx.arc(x + 135, y + 52, 32, 0, 7); ctx.fill();
    txt(ctx, fa(i + 1), x + 135, y + 55, 36, '#0b0b10', 800);
    txt(ctx, en, x + 135, y + 122, 34, '#fff', 600, 'P'); txt(ctx, f, x + 135, y + 172, 32, '#b9bdc8', 400);
  }));
  rise(q[5] + .7, t, () => txt(ctx, 'فکر ← انتخاب ← اجرا ← نتیجه ← پاسخ', CX, 1465, 42, '#fff', 700));
}
window.draw = function (t) {
  let n = 0; while (n < SCENES.length - 1 && t >= SCENES[n + 1].start) n++;
  const sc = SCENES[n], lt = t - sc.start;
  // spiral flow: steady drift plus an eased push at every scene change
  let flow = 40 + t * .75;
  SCENES.forEach((s, i) => { if (i) flow += 3 * inOut((t - s.start + .45) / 1.2); });
  const vis = id => (id === 'intro' || id === 'outro') ? 1 : 0;
  const inner = n ? lerp(vis(SCENES[n - 1].id), vis(sc.id), clamp(lt / .6)) : 1;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  spiral(flow, inner);
  // content fades out just before the next scene
  const outK = n < SCENES.length - 1 ? clamp((sc.start + sc.dur - t) / .35) : 1;
  ctx.save(); ctx.globalAlpha = outK;
  const m = 1 - (1 - outK) * .08; ctx.translate(CX, CY); ctx.scale(m, m); ctx.translate(-CX, -CY);
  if (sc.id === 'intro') heading(lt, ['مسیر کامل Agent', 'چگونه کار می‌کند؟'], 'از سؤال کاربر تا پاسخ نهایی', 'با یک مثال ساده: محاسبهٔ تخفیف', sc.cues);
  else if (sc.id === 'sum') summary(lt, sc.cues);
  else if (sc.id === 'outro') heading(lt, ['فکر. اجرا. پاسخ.'], 'ساختن ایجنت‌های هوشمند با Python', 'ما را دنبال کنید', sc.cues);
  else stepScene(+sc.id.slice(1) - 1, lt, sc.cues);
  ctx.restore();
  if (/^s\d$/.test(sc.id)) {                              // progress dots, right to left
    const i = +sc.id.slice(1) - 1;
    for (let k = 0; k < 9; k++) box(ctx, CX + (4 - k) * 46 - (k === i ? 18 : 9), 1525, k === i ? 36 : 18, 18, 9, k <= i ? COL[i] : '#333844');
  }
};
window.ready = (async () => {
  const cfg = await (await fetch('script.json')).json();
  cfg.scenes.forEach(s => { SCENES.push({ ...s, start: TOTAL }); TOTAL += s.dur; });
  await Promise.all(['boy', 'robot', 'robot2'].map(loadImg));
  await Promise.all(['400 20px V', '500 20px V', '700 20px V', '800 20px V', '400 20px P', '500 20px P', '600 20px P', '400 20px M', '700 20px M']
    .map(f => document.fonts.load(f, f.endsWith('V') ? 'سلام' : 'abc')));
  buildCards();
  return { total: TOTAL, fps: cfg.fps };
})();
