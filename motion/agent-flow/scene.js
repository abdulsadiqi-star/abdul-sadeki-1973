// Deterministic frame renderer ("Navin Hoosh" series layout): window.draw(t) paints the frame at time t (seconds).
const W = 1080, H = 1920;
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

const IMG = {};
const loadImg = n => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IMG[n] = i; res(); }; i.onerror = rej; i.src = `assets/${n}.png`; });
function cover(g, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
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
const PANEL = { x: 100, y: 770, w: 880, h: 600 };   // step visuals use these coordinates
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

// ---------- backdrop: night city with holographic rings (series look) ----------
const CY2 = '#6fdcff', RED = '#ff6b7a';
let BG;
const rand = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
function buildBackdrop() {
  BG = new OffscreenCanvas(W, H); const g = BG.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#01040d'); gr.addColorStop(.28, '#062b57'); gr.addColorStop(.52, '#04315e'); gr.addColorStop(.75, '#031a36'); gr.addColorStop(1, '#01060f');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let layer = 0; layer < 2; layer++) {
    for (let x = -30; x < W; x += 60 + rand() * 70) {
      const w = 60 + rand() * 80, tall = Math.abs(x - 500) < 200 ? 560 : 260;
      const h = 160 + rand() * (layer ? 360 : tall), y = 1090 - h;
      g.fillStyle = layer ? 'rgba(4,20,42,.82)' : 'rgba(3,14,32,.9)'; g.fillRect(x, y, w, h);
      for (let yy = y + 14; yy < 1070; yy += 20) for (let xx = x + 8; xx < x + w - 10; xx += 16) {
        const r = rand(); if (r > .62) continue;
        g.fillStyle = r < .12 ? 'rgba(255,205,130,.55)' : 'rgba(130,200,255,.28)'; g.fillRect(xx, yy, 8, 6);
      }
    }
  }
  gr = g.createLinearGradient(0, 960, 0, 1200); gr.addColorStop(0, 'rgba(3,26,54,0)'); gr.addColorStop(1, 'rgba(3,26,54,1)');
  g.fillStyle = gr; g.fillRect(0, 960, W, 240);
  g.strokeStyle = 'rgba(90,180,255,.07)'; g.lineWidth = 2;
  for (let y = 1150; y < H; y += 17) { g.beginPath(); for (let x = 0; x <= W; x += 30) g.lineTo(x, y + Math.sin(x * .03 + y) * 3); g.stroke(); }
  gr = g.createRadialGradient(540, 820, 30, 540, 820, 640); gr.addColorStop(0, 'rgba(40,150,255,.34)'); gr.addColorStop(1, 'rgba(40,150,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function backdrop(t) {
  ctx.drawImage(BG, 0, 0);
  ctx.save(); ctx.translate(540, 1045);
  [[330, 62], [430, 88], [540, 118], [650, 150]].forEach(([rx, ry], i) => {
    ctx.strokeStyle = `rgba(90,200,255,${.3 - i * .05})`; ctx.lineWidth = i ? 2 : 4;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([24, 46]); ctx.lineDashOffset = t * (i % 2 ? 40 : -55); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, rx - 22, ry - 9, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  });
  ctx.restore();
  for (let i = 0; i < 38; i++) {
    const x = (i * 283.7) % W + Math.sin(t * .4 + i) * 18, y = 1150 - ((t * (14 + i % 7 * 5) + i * 97) % 960);
    ctx.fillStyle = i % 5 ? 'rgba(130,215,255,.45)' : 'rgba(255,200,120,.45)';
    ctx.beginPath(); ctx.arc(x, y, 2 + i % 3, 0, 7); ctx.fill();
  }
}

// ---------- series chrome ----------
function chrome(part) {
  box(ctx, 54, 64, 218, 64, 12, 'rgba(2,10,24,.85)', '#3f9fc4', 2);
  txt(ctx, '✦ نوین هوش', 163, 97, 32, '#f4fbff', 800);
  box(ctx, 882, 66, 142, 59, 10, '#7fe0ff');
  txt(ctx, 'بخش ' + fa(part), 953, 96, 32, '#04182b', 800);
  txt(ctx, 'AI-generated', 975, 1880, 26, 'rgba(255,255,255,.55)', 600, 'P');
}
// headline with [cyan] and {red} words, laid out right-to-left
function rich(str, x, y, size) {
  const parts = str.split(/(\[[^\]]*\]|\{[^}]*\})/).filter(Boolean).map(p =>
    p[0] === '[' ? [p.slice(1, -1), CY2] : p[0] === '{' ? [p.slice(1, -1), RED] : [p, '#f4f8ff']);
  ctx.save(); ctx.font = `800 ${size}px V, P`; ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  const ws = parts.map(([p]) => ctx.measureText(p).width);
  let cx = x + ws.reduce((a, b) => a + b, 0) / 2;
  ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  parts.forEach(([p, c], i) => { ctx.fillStyle = c; ctx.fillText(p, cx, y); cx -= ws[i]; });
  ctx.restore();
}
const HEADS = {
  intro: ['مسیر کامل [Agent]', 'از سؤال کاربر تا [پاسخ نهایی]'],
  s1: ['مرحلهٔ اول:', '[کاربر] سؤال می‌پرسد'], s2: ['[ایجنت] فکر می‌کند', 'و [ابزار] را انتخاب می‌کند'],
  s3: ['[سکیما]: راهنمای ابزار', 'چه [ورودی‌هایی] لازم است؟'], s4: ['[آرگیومنت]:', 'مقدارهای [واقعی] از سؤال'],
  s5: ['[دیسپچ]:', 'ابزار درست [پیدا] و [اجرا] می‌شود'], s6: ['[فنکشن]:', 'کار اصلی را [پایتون] انجام می‌دهد'],
  s7: ['[رَن‌تایم]:', 'کد [واقعاً] اجرا می‌شود'], s8: ['[آبزرویشن]:', 'نتیجه به ایجنت [برمی‌گردد]'],
  s9: ['و حالا [پاسخ نهایی]', 'به زبان [ساده]'], sum: ['خلاصهٔ مسیر:', '[فکر]، [اجرا]، [پاسخ]'],
  outro: ['یاد بگیرید ساختن', '[ایجنت‌های هوشمند] را']
};
const NAMES = ['User', 'Agent', 'Schema', 'Argument', 'Dispatch', 'Function', 'Runtime', 'Observation', 'Answer'];

function icon(i, x, y, s, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = COL[i]; ctx.shadowBlur = 34;
  box(ctx, x - s / 2, y - s / 2, s, s, s * .24, '#0b1020', COL[i], 4); ctx.restore();
  ctx.save(); ctx.globalAlpha *= a; txt(ctx, fa(i + 1), x, y - s * .1, s * .42, COL[i], 800);
  txt(ctx, NAMES[i], x, y + s * .29, Math.min(s * .15, s * 1.2 / NAMES[i].length), '#dbe8ff', 600, 'P'); ctx.restore();
}
function core(x, y, r, t) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, r);
  g.addColorStop(0, 'rgba(190,240,255,.95)'); g.addColorStop(.35, 'rgba(60,170,255,.55)'); g.addColorStop(1, 'rgba(40,120,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,.7)'; ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x, y, r * .8, r * .26, t * .5 + k * Math.PI / 3, 0, 7); ctx.stroke(); }
}
function intro(t, q) {
  core(540, 740, 190 + Math.sin(t * 2) * 8, t);
  txt(ctx, '✦', 540, 742, 90, '#fff', 700, 'P');
  const order = [...Array(9).keys()].map(i => { const a = t * .34 + i * Math.PI * 2 / 9; return { i, x: 540 + Math.cos(a) * 385, y: 750 + Math.sin(a) * 250, z: Math.sin(a) }; });
  order.sort((p, n) => p.z - n.z).forEach(o => {
    const k = outBack((t - .4 - o.i * .12) / .6); if (k <= 0) return;
    icon(o.i, o.x, o.y, (125 + o.z * 28) * k, .75 + o.z * .25);
  });
  rise(q[3], t, () => pill('با یک مثال ساده: محاسبهٔ تخفیف', 540, 1100, 36, 1, '#7fe0ff', '#04182b'));
}
function step(i, t, q) {
  const c = COL[i];
  rise(.2, t, () => pill(`مرحلهٔ ${fa(i + 1)} از ۹ — ${STEPS[i].en}`, 540, 432, 26, 1, c, '#08101c'));
  const k = outBack((t - .1) / .7);
  ctx.save(); ctx.globalAlpha *= clamp((t - .1) / .3);
  ctx.translate(540, 800); ctx.scale(.4 + .6 * k, .4 + .6 * k); ctx.rotate((1 - k) * -.2);
  ctx.translate(-540, -(PANEL.y + PANEL.h / 2));
  panel(c); STEPS[i].draw(t, q); ctx.restore();
  for (let n = 0; n < 9; n++) box(ctx, 540 + (4 - n) * 40 - (n === i ? 16 : 8), 1136, n === i ? 32 : 16, 16, 8, n <= i ? COL[n] : 'rgba(255,255,255,.18)');
}
function summary(t, q) {
  const at = [q[0], q[1], q[2], q[2] + .5, q[3], q[3] + .45, q[3] + .9, q[4], q[5]];
  const fas = ['سؤال', 'تصمیم', 'راهنما', 'مقادیر', 'اجرا', 'تابع', 'اجرای واقعی', 'نتیجه', 'پاسخ'];
  NAMES.forEach((en, i) => rise(at[i], t, () => {
    const x = 120 + (2 - (i % 3)) * 290, y = 450 + Math.floor(i / 3) * 220;
    box(ctx, x, y, 260, 190, 30, 'rgba(8,14,30,.92)', COL[i], 4);
    ctx.fillStyle = COL[i]; ctx.beginPath(); ctx.arc(x + 130, y + 48, 30, 0, 7); ctx.fill();
    txt(ctx, fa(i + 1), x + 130, y + 51, 34, '#0b0b10', 800);
    txt(ctx, en, x + 130, y + 112, 32, '#fff', 600, 'P'); txt(ctx, fas[i], x + 130, y + 157, 30, '#b9c8e0', 400);
  }));
}
function outro(t, q) {
  core(540, 760, 300, t);
  [0, 1, 4, 5, 6, 8].forEach((n, k) => { const a = t * .3 + k * Math.PI / 3; icon(n, 540 + Math.cos(a) * 410, 790 + Math.sin(a) * 290, 100, .85); });
  rise(q[1], t, () => txt(ctx, '✦ نوین هوش', 540, 690, 104, '#fff', 800));
  rise(q[1] + .4, t, () => txt(ctx, 'آموزش ساده و کاربردی هوش مصنوعی', 540, 800, 38, '#cfe8ff', 500));
  rise(q[2], t, () => { const p = 1 + Math.sin(t * 6) * .025; ctx.translate(540, 905); ctx.scale(p, p); pill('+ دنبال کنید', 0, 0, 46, 1, '#ff4d7d', '#fff'); });
}

// ---------- presenter (cartoon) ----------
const POSES = ['point', 'think', 'open', 'thumb', 'both'];
const ME = {}; let PARTS, ENV = null;
const loadMe = n => new Promise((res, rej) => { const i = new Image(); i.onload = () => { ME[n] = i; res(); }; i.onerror = rej; i.src = `assets/me/${n}.png`; });
function buildGlow() {
  for (const p of POSES) {
    const c = new OffscreenCanvas(700, 820), g = c.getContext('2d');
    for (const [blur, col] of [[46, 'rgba(60,170,255,.85)'], [20, 'rgba(130,225,255,.95)'], [8, 'rgba(160,235,255,.8)']]) {
      g.shadowColor = col; g.shadowBlur = blur; g.drawImage(ME['body_' + p], 40, 40);
    }
    ME['glow_' + p] = c;
  }
}
// pose timeline: [scene id, seconds into the scene, pose]
const ACT = { intro: [[0, 'open'], [5.3, 'both'], [9.8, 'point']], s1: [[0, 'point'], [4.2, 'open']], s2: [[0, 'think'], [7.3, 'point']],
  s3: [[0, 'open'], [2.7, 'point']], s4: [[0, 'open'], [4.3, 'point']], s5: [[0, 'think'], [2, 'point']], s6: [[0, 'open'], [6.8, 'point']],
  s7: [[0, 'point'], [2.8, 'both']], s8: [[0, 'open'], [7.6, 'thumb']], s9: [[0, 'point'], [7.6, 'open'], [10.9, 'thumb']],
  sum: [[0, 'open'], [1.5, 'point'], [8.8, 'both']], outro: [[0, 'both'], [5.6, 'thumb']] };
// mouth shape from the loudness of the voice, held for 3 frames (0.1 s) to avoid flicker
function mouth(t) {
  if (!ENV) return 'C';
  const i = Math.floor(t * 30), b = i - i % 3;
  const lv = ((ENV[b] || 0) + (ENV[b + 1] || 0) + (ENV[b + 2] || 0)) / 3, n = Math.floor(b / 3);
  if (lv < .09) return 'C';
  if (lv < .26) return ['R', 'O', 'C', 'O'][n % 4];
  return ['O', 'W', 'R', 'W', 'O', 'S'][n % 6];
}
function presenter(t, sc, lt) {
  const tl = ACT[sc.id]; let k = 0; while (k < tl.length - 1 && lt >= tl[k + 1][0]) k++;
  const pose = tl[k][1], since = k ? lt - tl[k][0] : lt;
  const pop = 1 - .035 * (1 - outCubic(since / .25));
  const sway = Math.sin(t * .9) * 5, breathe = 1 + Math.sin(t * 2.1) * .004;
  ctx.save(); ctx.translate(270 + sway, 1920); ctx.scale(pop * 1, pop * breathe); ctx.translate(-270, -1920);
  const [mx, my] = PARTS[pose].mouth, [ex, ey] = PARTS[pose].eyes;
  ctx.drawImage(ME['glow_' + pose], -40, 1120);
  ctx.drawImage(ME[`mouth_${pose}_${mouth(t)}`], mx, 1160 + my);
  if ((t + 1.3) % 3.7 < .13) ctx.drawImage(ME['eyes_' + pose], ex, 1160 + ey);
  ctx.restore();
  const g = ctx.createLinearGradient(0, 1760, 0, 1920); g.addColorStop(0, 'rgba(1,6,15,0)'); g.addColorStop(1, 'rgba(1,6,15,.92)');
  ctx.fillStyle = g; ctx.fillRect(0, 1760, W, 160);
}

// ---------- timeline ----------
let SCENES = [], TOTAL = 0, PART = 12;
window.setEnvelope = e => { ENV = e; };
window.draw = function (t) {
  let n = 0; while (n < SCENES.length - 1 && t >= SCENES[n + 1].start) n++;
  const sc = SCENES[n], lt = t - sc.start, q = sc.cues;
  backdrop(t);
  const outK = n < SCENES.length - 1 ? clamp((sc.start + sc.dur - t) / .3) : 1;
  ctx.save(); ctx.globalAlpha = outK;
  const head = HEADS[sc.id];
  rise(.1, lt, () => rich(head[0], 540, 225, 62));
  rise(sc.id === 'intro' ? q[2] : .45, lt, () => rich(head[1], 540, 330, 62));
  if (sc.id === 'intro') intro(lt, q);
  else if (sc.id === 'sum') summary(lt, q);
  else if (sc.id === 'outro') outro(lt, q);
  else step(+sc.id.slice(1) - 1, lt, q);
  ctx.restore();
  presenter(t, sc, lt);
  chrome(PART);
};
window.ready = (async () => {
  const cfg = await (await fetch('script.json')).json();
  PART = cfg.part;
  cfg.scenes.forEach(s => { SCENES.push({ ...s, start: TOTAL }); TOTAL += s.dur; });
  await Promise.all(['boy', 'robot', 'robot2'].map(loadImg));
  PARTS = await (await fetch('assets/me/parts.json')).json();
  await Promise.all(POSES.flatMap(p => ['body_' + p, 'eyes_' + p, ...'CORSW'.split('').map(m => `mouth_${p}_${m}`)]).map(loadMe));
  await Promise.all(['400 20px V', '500 20px V', '700 20px V', '800 20px V', '400 20px P', '500 20px P', '600 20px P', '400 20px M', '700 20px M']
    .map(f => document.fonts.load(f, f.endsWith('V') ? 'سلام' : 'abc')));
  buildBackdrop(); buildGlow();
  return { total: TOTAL, fps: cfg.fps };
})();
