'use strict';
/* Rencana Hari Minggu - animasi stickman (canvas 720x1280, 9:16) */
const W = 720, H = 1280, DPR = 1.5;
let TOTAL = 76.5;
const FONT = '"Arial Rounded MT Bold","Helvetica Neue",Arial,sans-serif';
const cv = document.getElementById('c');
cv.width = W * DPR; cv.height = H * DPR;
const ctx = cv.getContext('2d');
let T = 0; // waktu global (untuk animasi kecil)

/* ---------- util ---------- */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x * x * (3 - 2 * x);
const easeOut = x => 1 - Math.pow(1 - x, 3);
const backOut = x => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const pulse = (t, a, b, c) => t < a ? 0 : t < b ? easeOut(prog(t, a, b)) : 1 - ease(prog(t, b, c));
const shk = (t, m) => [Math.sin(t * 91.7) * m, Math.cos(t * 73.3) * m];
const pad2 = n => String(Math.floor(n)).padStart(2, '0');
const clockStr = m => pad2(Math.floor(m / 60) % 24) + ':' + pad2(m % 60);

function ramp(stops, p) {
  const n = stops.length - 1, x = clamp(p) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  return 'rgb(' + stops[i].map((v, k) => Math.round(lerp(v, stops[i + 1][k], f))).join(',') + ')';
}
function zoomAt(z, cx, cy) { ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
function bg(c) { ctx.fillStyle = c; ctx.fillRect(-150, -150, W + 300, H + 300); }
function rrPath(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function rr(x, y, w, h, r, fill, stroke, lw = 6) {
  rrPath(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function circ(x, y, r, fill, stroke, lw = 6) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function txt(s, x, y, o = {}) {
  const { size = 40, color = '#fff', stroke = null, sw = 8, align = 'center', rot = 0, sc = 1, alpha = 1, weight = 800 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha *= alpha;
  ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore();
}
const emo = (e, x, y, size, o = {}) => txt(e, x, y, Object.assign({ size }, o));

function wrap(s, maxW, font) {
  ctx.font = font; const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur); return lines;
}
function bubble(cx, cy, w, h, lines, tx, ty, p, size = 40) {
  if (p <= 0) return;
  ctx.save(); ctx.translate(tx, ty); const k = backOut(p); ctx.scale(k, k); ctx.translate(-tx, -ty);
  ctx.beginPath(); ctx.moveTo(cx - 30, cy + h / 2 - 4); ctx.lineTo(tx, ty); ctx.lineTo(cx + 30, cy + h / 2 - 4); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#111'; ctx.stroke();
  rr(cx - w / 2, cy - h / 2, w, h, 34, '#fff', '#111', 6);
  ctx.fillStyle = '#fff'; ctx.fillRect(cx - 28, cy + h / 2 - 8, 56, 10);
  lines.forEach((l, i) => txt(l, cx, cy + (i - (lines.length - 1) / 2) * (size * 1.2), { size, color: '#111' }));
  ctx.restore();
}

/* ---------- stickman ---------- */
function stick(o) {
  o = Object.assign({
    x: 360, y: 800, s: 1, rot: 0, lean: 0, tilt: 0, shirt: '#ff5a5f',
    aL: [-0.35, -0.2], aR: [0.35, 0.2], lL: [-0.12, -0.05], lR: [0.12, 0.05],
    eyes: 'open', mouth: 'smile', brow: 'none', talk: 0, look: [0, 0], sweat: 0
  }, o);
  const sn = Math.sin, cs = Math.cos;
  const neck = [sn(o.lean) * 88, -cs(o.lean) * 88];
  const sh = [neck[0] * 0.92, neck[1] * 0.92];
  const limb = (st, a, l1, l2) => {
    const e = [st[0] + l1 * sn(a[0]), st[1] + l1 * cs(a[0])];
    return [e, [e[0] + l2 * sn(a[1]), e[1] + l2 * cs(a[1])]];
  };
  const [eL, hL] = limb(sh, o.aL, 52, 48), [eR, hR] = limb(sh, o.aR, 52, 48);
  const [kL, fL] = limb([-6, 0], o.lL, 62, 62), [kR, fR] = limb([6, 0], o.lR, 62, 62);
  const ha = o.lean + o.tilt, hc = [neck[0] + sn(ha) * 38, neck[1] - cs(ha) * 38];

  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(o.s, o.s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
  const line = (pts, lw = 10) => { ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  // kaki
  line([[-6, 0], kL, fL]); line([[6, 0], kR, fR]);
  circ(fL[0], fL[1], 9, '#111'); circ(fR[0], fR[1], 9, '#111');
  // badan
  ctx.lineWidth = 32; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(neck[0] * 0.9, neck[1] * 0.9); ctx.stroke();
  ctx.strokeStyle = o.shirt; ctx.lineWidth = 21; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(neck[0] * 0.9, neck[1] * 0.9); ctx.stroke();
  ctx.strokeStyle = '#111';
  // tangan
  line([sh, eL, hL]); line([sh, eR, hR]);
  circ(hL[0], hL[1], 8, '#fff', '#111', 4); circ(hR[0], hR[1], 8, '#fff', '#111', 4);
  // kepala
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(ha);
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-5, -38); ctx.quadraticCurveTo(-12, -58, -2, -60); ctx.moveTo(4, -38); ctx.quadraticCurveTo(14, -52, 20, -50); ctx.stroke();
  circ(0, 0, 40, '#fff', '#111', 8);
  const lk = o.look;
  const eye = (x, y) => {
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#111'; ctx.fillStyle = '#111';
    switch (o.eyes) {
      case 'dot': circ(x + lk[0] * 3, y + lk[1] * 3, 5, '#111'); break;
      case 'open': circ(x, y, 9, '#fff', '#111', 3.5); circ(x + lk[0] * 3.5, y + lk[1] * 3.5, 4, '#111'); break;
      case 'wide': circ(x, y, 14, '#fff', '#111', 4); circ(x + lk[0] * 5, y + lk[1] * 5, 3.2, '#111'); break;
      case 'half': case 'sad':
        circ(x, y, 9, '#fff', '#111', 3.5); circ(x + lk[0] * 3, y + 3, 4, '#111');
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 11, y - 12, 22, 12); ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.stroke(); break;
      case 'closed': ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.stroke(); break;
      case 'happy': ctx.beginPath(); ctx.arc(x, y + 5, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); break;
      case 'x': ctx.beginPath(); ctx.moveTo(x - 8, y - 8); ctx.lineTo(x + 8, y + 8); ctx.moveTo(x + 8, y - 8); ctx.lineTo(x - 8, y + 8); ctx.stroke(); break;
    }
  };
  eye(-15, -5); eye(15, -5);
  ctx.strokeStyle = '#111'; ctx.lineWidth = 5;
  const brow = (x, d) => {
    ctx.beginPath();
    if (o.brow === 'angry') { ctx.moveTo(x - 10 * d, -26 - 6 * d * 0); ctx.moveTo(x - 10, -26 + (d < 0 ? 0 : 0)); }
    ctx.stroke();
  };
  if (o.brow === 'angry') { ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(-6, -19); ctx.moveTo(26, -26); ctx.lineTo(6, -19); ctx.stroke(); }
  else if (o.brow === 'sad' || o.eyes === 'sad') { ctx.beginPath(); ctx.moveTo(-26, -19); ctx.lineTo(-6, -27); ctx.moveTo(26, -19); ctx.lineTo(6, -27); ctx.stroke(); }
  else if (o.brow === 'up') { ctx.beginPath(); ctx.arc(-15, -14, 14, Math.PI * 1.2, Math.PI * 1.8); ctx.moveTo(30, -14 - 0); ctx.arc(15, -14, 14, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
  // mulut
  ctx.lineWidth = 5; ctx.strokeStyle = '#111';
  let m = o.mouth; if (o.talk > 0) m = 'talk';
  if (m === 'smile') { ctx.beginPath(); ctx.arc(0, 8, 15, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  else if (m === 'grin') { ctx.beginPath(); ctx.arc(0, 8, 18, 0, Math.PI); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-17, 8); ctx.lineTo(17, 8); ctx.stroke(); }
  else if (m === 'flat') { ctx.beginPath(); ctx.moveTo(-10, 18); ctx.lineTo(10, 18); ctx.stroke(); }
  else if (m === 'sad') { ctx.beginPath(); ctx.arc(0, 30, 13, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  else if (m === 'open') { ctx.beginPath(); ctx.ellipse(0, 20, 12, 15, 0, 0, 6.2832); ctx.fillStyle = '#7a1f1f'; ctx.fill(); ctx.stroke(); }
  else if (m === 'yawn') { ctx.beginPath(); ctx.ellipse(0, 20, 15, 20, 0, 0, 6.2832); ctx.fillStyle = '#7a1f1f'; ctx.fill(); ctx.stroke(); }
  else if (m === 'talk') { const h = 3 + Math.abs(Math.sin(T * 14)) * 12 * o.talk; ctx.beginPath(); ctx.ellipse(0, 19, 9 + h * 0.3, h, 0, 0, 6.2832); ctx.fillStyle = '#7a1f1f'; ctx.fill(); ctx.stroke(); }
  else if (m === 'wavy') { ctx.beginPath(); ctx.moveTo(-14, 20); ctx.bezierCurveTo(-8, 12, -3, 28, 2, 20); ctx.bezierCurveTo(7, 12, 11, 26, 15, 18); ctx.stroke(); }
  if (o.sweat) { const k = (T * 1.5) % 1; emo('💧', 52, -30 + k * 30, 30, { alpha: 1 - k * 0.6 }); emo('💧', -54, -20 + ((k + .5) % 1) * 30, 24, { alpha: 0.8 }); }
  ctx.restore();
  ctx.restore();
  const Wp = p => { const c = cs(o.rot), s = sn(o.rot); return [o.x + o.s * (p[0] * c - p[1] * s), o.y + o.s * (p[0] * s + p[1] * c)]; };
  return { hand: [Wp(hL), Wp(hR)], head: Wp(hc), neck: Wp(neck), foot: [Wp(fL), Wp(fR)] };
}

/* ---------- props ---------- */
function clockFace(cx, cy, r, minutes) {
  circ(cx, cy, r, '#fff', '#111', Math.max(5, r * 0.07));
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6; ctx.lineWidth = 4; ctx.strokeStyle = '#111'; ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * r * 0.82, cy - Math.cos(a) * r * 0.82); ctx.lineTo(cx + Math.sin(a) * r * 0.92, cy - Math.cos(a) * r * 0.92); ctx.stroke();
  }
  const ma = minutes * 6 * Math.PI / 180, ha = minutes * 0.5 * Math.PI / 180;
  ctx.lineCap = 'round'; ctx.strokeStyle = '#111';
  ctx.lineWidth = Math.max(5, r * 0.07); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ha) * r * 0.5, cy - Math.cos(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = Math.max(4, r * 0.05); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma) * r * 0.78, cy - Math.cos(ma) * r * 0.78); ctx.stroke();
  circ(cx, cy, r * 0.06, '#e63946');
}
function sofa(y) {
  rr(60, y - 130, 600, 150, 34, '#1f7f7b', '#111', 6);
  rr(20, y - 60, 90, 170, 34, '#1a6e6a', '#111', 6); rr(610, y - 60, 90, 170, 34, '#1a6e6a', '#111', 6);
  rr(70, y, 580, 100, 28, '#2aa6a0', '#111', 6);
  ctx.fillStyle = '#111'; ctx.fillRect(100, y + 100, 14, 26); ctx.fillRect(606, y + 100, 14, 26);
}
function bed() {
  rr(80, 690, 44, 240, 14, '#8a5a3a', '#111', 6);
  rr(100, 840, 480, 70, 18, '#5d8bff', '#111', 6);
  ctx.fillStyle = '#111'; ctx.fillRect(130, 910, 14, 40); ctx.fillRect(540, 910, 14, 40);
  ctx.beginPath(); ctx.ellipse(280, 826, 78, 24, 0, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#111'; ctx.stroke();
}
function phone(x, y, rot, glow) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (glow) { const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 160); g.addColorStop(0, 'rgba(120,190,255,.7)'); g.addColorStop(1, 'rgba(120,190,255,0)'); ctx.fillStyle = g; ctx.fillRect(-170, -170, 340, 340); }
  rr(-26, -44, 52, 88, 9, '#222', '#111', 4); rr(-21, -38, 42, 74, 5, glow ? '#9fd3ff' : '#fff'); ctx.restore();
}
function zzz(x, y, t, n = 3) {
  for (let i = 0; i < n; i++) {
    const k = ((t * 0.6 + i / n) % 1);
    txt('Z', x + k * 50 + i * 8, y - k * 120, { size: 30 + k * 40, color: '#fff', stroke: '#111', sw: 6, alpha: 1 - k * k, rot: -0.3 + k * 0.5 });
  }
}

/* ---------- adegan ---------- */
function thoughtBubble(lt, cx, cy, tStart, popAt) {
  const icons = ['🏃', '🧹', '🛒', '📖', '🥗'];
  const pa = popAt === null ? 0 : prog(lt, popAt, popAt + 0.3);
  ctx.save();
  ctx.globalAlpha *= 1 - pa;
  const k = backOut(prog(lt, tStart - 0.2, tStart + 0.3)) * (1 + pa * 0.6);
  ctx.translate(cx, cy + 120); ctx.scale(k, k); ctx.translate(-cx, -cy - 120);
  ctx.beginPath(); ctx.ellipse(cx, cy, 290, 118, 0, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#111'; ctx.stroke();
  circ(cx - 10, cy + 150, 15, '#fff', '#111', 5); circ(cx - 20, cy + 190, 9, '#fff', '#111', 4);
  ctx.restore();
  icons.forEach((e, i) => {
    const a = tStart + i * 0.28, p = backOut(prog(lt, a, a + 0.3));
    const fly = popAt === null ? 0 : Math.max(0, lt - popAt);
    emo(e, cx - 200 + i * 100 + Math.sin(fly * 9 + i) * fly * 30, cy - fly * 700, 80, { sc: p, alpha: 1 - clamp(fly * 2) });
  });
}

function sc0(lt) {
  const p = clamp(lt / 4.9);
  const top = ramp([[110, 190, 255], [255, 150, 90], [45, 25, 85]], p), bot = ramp([[200, 235, 255], [255, 215, 130], [130, 55, 100]], p);
  ctx.save();
  const z = 1 + 1.5 * ease(prog(lt, 3.7, 4.4)), sk = lt > 4.3 ? shk(lt, 4) : [0, 0];
  ctx.translate(sk[0], sk[1]); zoomAt(z, 360, 670);
  const g = ctx.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, 1300);
  if (p > 0.75) for (let i = 0; i < 18; i++) circ((i * 97) % 720, (i * 53) % 500, 2.5, '#fff');
  const sx = lerp(90, 630, p), sy = 1010 - Math.sin(Math.PI * p) * 760;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(lt * 3);
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillStyle = '#ffc533'; ctx.fillRect(-6, -104, 12, 28); }
  ctx.restore(); circ(sx, sy, 64, '#ffd23f', '#111', 6);
  for (let i = 0; i < 3; i++) emo('☁️', (((i * 260 - lt * (140 + i * 50)) % 900) + 900) % 900 - 90, 190 + i * 100, 110, { alpha: 1 - p * 0.5 });
  ctx.fillStyle = ramp([[110, 200, 110], [90, 130, 80], [25, 30, 45]], p); ctx.fillRect(-300, 1000, W + 600, 400);
  ctx.fillStyle = '#111'; ctx.fillRect(-300, 997, W + 600, 6);
  const panic = lt > 2.3;
  const w = Math.sin(lt * 25);
  thoughtBubble(lt, 360, 340, 0.5, 2.3);
  stick({
    x: 360, y: 830, s: 1.3, lean: panic ? 0 : Math.sin(lt * 3) * 0.05,
    aL: panic ? [-2.6 + w * 0.2, -2.9 + w * 0.3] : [-0.3, -0.2],
    aR: panic ? [2.6 - w * 0.2, 2.9 - w * 0.3] : [1.0, 2.7],
    eyes: panic ? 'wide' : 'open', mouth: panic ? 'open' : 'smile', brow: panic ? 'up' : 'none',
    look: panic ? [0.5, -0.8] : [0.6, -0.8], talk: lt < 3.2 ? 0.7 : 0, sweat: lt > 3.5 ? 1 : 0,
    lL: panic ? [-0.2 + w * 0.1, -0.1] : [-0.1, -0.05], lR: panic ? [0.2 - w * 0.1, 0.1] : [0.1, 0.05]
  });
  if (lt > 4.2) txt('!!', 520, 520, { size: 150, color: '#ff2d2d', stroke: '#fff', sw: 14, rot: 0.2, sc: 1 + Math.sin(lt * 30) * 0.1 });
  ctx.restore();
  // judul + jam cepat
  if (lt < 2.3) {
    const a = 1 - prog(lt, 1.9, 2.3);
    txt('RENCANA HARI MINGGU', 360, 110, { size: 52, color: '#fff', stroke: '#111', sw: 12, alpha: a, sc: backOut(prog(lt, 0, 0.35)) });
  } else {
    const hrs = lerp(6, 18, p) * 60;
    rr(220, 70, 280, 90, 24, '#111'); txt(clockStr(hrs), 360, 116, { size: 62, color: p > 0.8 ? '#ff5a5f' : '#ffd23f' });
  }
}

function sc1(lt) {
  ctx.save();
  const z = 1 + 0.008 * lt + 0.4 * pulse(lt, 8.2, 8.6, 9.8), sk = shk(lt, lt > 8.2 && lt < 8.7 ? 5 : 0);
  ctx.translate(sk[0], sk[1]); zoomAt(z, 520, 880);
  bg('#272f6e'); ctx.fillStyle = '#3a2a52'; ctx.fillRect(-150, 1000, W + 300, 400); ctx.fillStyle = '#111'; ctx.fillRect(-150, 997, W + 300, 6);
  rr(50, 150, 250, 300, 16, '#0b1038', '#111', 8);
  for (let i = 0; i < 9; i++) circ(80 + (i * 61) % 210, 185 + (i * 47) % 250, 2.5, '#fff');
  emo('🌙', 200, 270, 110);
  ctx.lineWidth = 8; ctx.strokeStyle = '#111'; ctx.beginPath(); ctx.moveTo(175, 150); ctx.lineTo(175, 450); ctx.moveTo(50, 300); ctx.lineTo(300, 300); ctx.stroke();
  // notepad
  ctx.save(); ctx.translate(535, 500); ctx.rotate(0.03);
  rr(-165, -270, 330, 540, 16, '#fff7b0', '#111', 6);
  for (let i = 0; i < 9; i++) circ(-130 + i * 32, -270, 7, '#111');
  const title = 'RENCANA MINGGU';
  txt(title.slice(0, Math.floor(title.length * prog(lt, 0.6, 2.6))), 0, -215, { size: 32, color: '#e63946' });
  ctx.restore();
  const items = [['🏃', 'Jogging'], ['🧹', 'Bersihin kamar'], ['🛒', 'Belanja'], ['📖', 'Baca buku'], ['🥗', 'Hidup sehat']];
  const times = [3.9, 4.9, 5.8, 6.7, 7.5];
  items.forEach((it, i) => {
    const p = backOut(prog(lt, times[i], times[i] + 0.3)); if (p <= 0) return;
    const y = 355 + i * 85;
    emo(it[0], 405, y, 42, { sc: p }); txt(it[1], 440, y, { size: 28, color: '#222', align: 'left', sc: p });
    const c = backOut(prog(lt, times[i] + 0.3, times[i] + 0.55));
    if (c > 0) txt('✔', 682, y, { size: 42, color: '#18a558', stroke: '#fff', sw: 4, sc: c });
  });
  // stickman
  const flex = lt > 8.2, w = Math.sin(lt * 20);
  stick({
    x: 190, y: 850, s: 1.15, lean: Math.sin(lt * 4) * 0.03,
    aL: flex ? [-1.57, -3.1 + w * 0.1] : [-0.35, -0.2],
    aR: flex ? [1.57, 3.1 - w * 0.1] : (lt < 3.7 ? [1.0, 2.7] : [1.45, 1.55]),
    eyes: flex ? 'happy' : 'open', mouth: flex ? 'grin' : 'smile', look: [1, -0.4], talk: (lt > 3.7 && lt < 8.2) ? 0.6 : 0
  });
  if (flex) {
    const k = backOut(prog(lt, 8.2, 8.5));
    emo('⏰', 525, 905, 150, { sc: k, rot: Math.sin(lt * 18) * 0.15 });
    rr(430, 975, 190, 70, 16, '#111'); txt('06:00', 525, 1010, { size: 54, color: '#ff4d4d', sc: k });
    emo('✨', 90, 640 + Math.sin(lt * 8) * 8, 50); emo('✨', 300, 620 + Math.cos(lt * 8) * 8, 40);
  }
  ctx.restore();
}

function sc2(lt) {
  ctx.save();
  let z = 1, cx = 645, cy = 720;
  const ring = lt < 3.6;
  const zin = lt >= 2.6 && lt < 3.6 ? easeOut(prog(lt, 2.6, 2.85)) : (lt >= 3.6 && lt < 3.85 ? 1 - ease(prog(lt, 3.6, 3.85)) : 0);
  z = 1 + 1.4 * zin;
  const sk = ring ? shk(lt, lt < 2.2 ? 5 : 2) : [0, 0];
  ctx.translate(sk[0], sk[1]); zoomAt(z, cx, cy);
  bg(ramp([[255, 233, 168], [255, 210, 130]], 0.5)); ctx.fillStyle = '#c98b5a'; ctx.fillRect(-150, 1000, W + 300, 400); ctx.fillStyle = '#111'; ctx.fillRect(-150, 997, W + 300, 6);
  rr(50, 150, 260, 300, 16, '#9be3ff', '#111', 8); circ(230, 260, 55, '#ffd23f', '#111', 5);
  ctx.lineWidth = 8; ctx.strokeStyle = '#111'; ctx.beginPath(); ctx.moveTo(180, 150); ctx.lineTo(180, 450); ctx.moveTo(50, 300); ctx.lineTo(310, 300); ctx.stroke();
  // nakas + jam
  rr(585, 790, 125, 210, 10, '#8a5a3a', '#111', 6);
  bed();
  const awake = lt >= 2.2, sit = prog(lt, 9.2, 9.6), k = ease(sit);
  const lieRot = -Math.PI / 2 * (1 - k) * (1 + (sit > 0 && sit < 1 ? 0 : 0));
  const hipX = lerp(400, 340, k), hipY = lerp(806, 800, k);
  const talk = (lt > 5.2 && lt < 7) ? 0.7 : 0;
  let eyes, mouth = 'flat', lk = [0, 0];
  if (lt < 2.2) { eyes = 'closed'; mouth = 'wavy'; }
  else if (lt < 3.6) { eyes = 'wide'; mouth = 'open'; lk = [1, -0.5]; }
  else if (lt < 5.2) { eyes = 'half'; mouth = 'flat'; lk = [1, 0]; }
  else if (lt < 7.2) { eyes = 'closed'; mouth = 'smile'; }
  else if (lt < 9.2) { eyes = 'closed'; mouth = 'smile'; }
  else { eyes = 'open'; mouth = 'grin'; lk = [1, 0]; }
  const aL = lt < 9.2 ? [-0.2, -0.1] : [-0.4, -0.3];
  const aR = lt >= 9.6 ? [0.9, 2.3] : [0.25, 0.1];
  const st = stick({
    x: hipX, y: hipY, s: 1, rot: lieRot, lean: k * -0.1,
    aL, aR, lL: [lerp(0.05, 1.45, k), lerp(0.05, 1.5, k)], lR: [lerp(0.1, 1.55, k), lerp(0.1, 1.6, k)],
    eyes, mouth: talk ? 'smile' : mouth, talk, look: lk, tilt: (lt >= 5.2 && lt < 9.2) ? 0.05 : 0, brow: lt >= 2.2 && lt < 3.6 ? 'up' : 'none'
  });
  rr(sit > 0.3 ? 360 : 380, 770, 220, 85, 28, '#ff8fa3', '#111', 6);
  if (lt < 2.2) zzz(250, 740, lt);
  // jam alarm
  const shake = lt < 3.6 ? Math.sin(lt * 60) * 0.25 : 0;
  emo('⏰', 648, 725, 110, { rot: shake });
  if (lt < 3.6) {
    for (let i = 0; i < 3; i++) { const a = (lt * 6 + i * 0.33) % 1; ctx.globalAlpha = 1 - a; ctx.strokeStyle = '#e63946'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(648, 700, 70 + a * 50, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.globalAlpha = 1; }
  } else if (lt < 5) emo('💢', 600, 650, 50, { sc: backOut(prog(lt, 3.6, 3.8)) });
  if (zin > 0.2) { rr(560, 790 - 0, 180, 0, 0); txt('06:00', 645, 800, { size: 36, color: '#ff4d4d', stroke: '#111', sw: 8 }); }
  if (awake && lt < 3) txt('!', st.head[0] + 70, st.head[1] - 70, { size: 90, color: '#ff2d2d', stroke: '#fff', sw: 10, sc: backOut(prog(lt, 2.2, 2.4)) });
  bubble(300, 520, 400, 130, ['Lima menit', 'lagi deh.'], st.head[0], st.head[1] - 55, lt >= 5.2 && lt < 7.2 ? prog(lt, 5.2, 5.5) : 0, 38);
  if (lt >= 9.6) {
    phone(st.hand[1][0] + 18, st.hand[1][1] - 6, 0.3, true);
    for (let i = 0; i < 3; i++) { const a = ((lt * 0.8 + i / 3) % 1); emo(['❤️', '👍', '💬'][i], st.hand[1][0] + 30 + Math.sin(a * 6 + i) * 30, st.hand[1][1] - 60 - a * 260, 44, { alpha: 1 - a }); }
  }
  ctx.restore();
  // time-lapse
  if (lt >= 7.2 && lt < 9.4) {
    const a = Math.min(prog(lt, 7.2, 7.35), 1 - prog(lt, 9.25, 9.4));
    ctx.save(); ctx.globalAlpha = a;
    const q = prog(lt, 7.2, 9.0), M = 365 + 60 * ease(q);
    bg(ramp([[255, 200, 120], [120, 200, 255], [255, 240, 150]], (lt * 1.2) % 1 < 0.5 ? q : 1 - q));
    ctx.save(); ctx.translate(360, 640); ctx.rotate(0); ctx.translate(-360, -640);
    for (let i = 0; i < 14; i++) { ctx.save(); ctx.translate(360, 640); ctx.rotate(i * 0.45 + lt * 4); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(250, -8, 300, 16); ctx.restore(); }
    ctx.restore();
    clockFace(360, 640, 230, M);
    rr(190, 930, 340, 110, 26, '#111'); txt(clockStr(M), 360, 986, { size: 90, color: '#ffd23f' });
    if (lt < 8.3) txt('5 MENIT', 360, 220, { size: 90, color: '#fff', stroke: '#111', sw: 16 });
    else {
      txt('5 MENIT', 360, 160, { size: 54, color: '#fff', stroke: '#111', sw: 12, alpha: 0.8 });
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(130, 160); ctx.lineTo(590, 160); ctx.stroke();
      const s = 1 + 2 * (1 - easeOut(prog(lt, 8.3, 8.55)));
      txt('1 JAM!', 360, 280, { size: 130, color: '#ff4d4d', stroke: '#111', sw: 18, sc: s, rot: -0.06 });
    }
    ctx.restore();
  }
}

function sc3(lt) {
  const z0 = lt < 4.6 ? 1 + 1.6 * pulse(lt, 3.6, 3.85, 4.5) : 1;
  ctx.save();
  const sk = lt < 4.6 ? shk(lt, lt > 3.8 && lt < 4.4 ? 5 : 0) : [0, 0];
  ctx.translate(sk[0], sk[1]);
  if (lt < 4.6) {
    zoomAt(z0, 240, 190);
    bg('#1d1d2b');
    const M = lt < 2.2 ? 430 + lt * 5 : lerp(441, 660, ease(prog(lt, 2.2, 4.2)));
    rr(130, 120, 460, 940, 50, '#111'); rr(150, 150, 420, 880, 34, '#fff');
    ctx.save(); rrPath(150, 150, 420, 880, 34); ctx.clip();
    const scroll = lt < 2.2 ? lt * 350 : 770 + (lt - 2.2) * 1800, kk = Math.floor(scroll / 330);
    const cols = ['#ffd6e0', '#d6efff', '#fff3c4', '#d9ffd6', '#e6d9ff'], ems = ['🐱', '🍕', '😂', '💃', '🎮'];
    for (let i = 0; i < 4; i++) {
      const id = kk + i, y = 215 + i * 330 - (scroll % 330);
      rr(170, y, 380, 300, 22, cols[id % 5], '#111', 4);
      emo(ems[id % 5], 360, y + 125, 120); rr(190, y + 240, 200, 16, 8, '#999'); txt('❤️', 500, y + 250, { size: 36 });
    }
    rr(150, 150, 420, 90, 0, '#fff'); ctx.restore();
    txt(clockStr(M), 360, 190, { size: 50, color: M >= 655 ? '#e63946' : '#111' });
    txt('📶', 215, 190, { size: 28 }); txt('🔋', 515, 190, { size: 28 });
    // wajah mengintip
    stick({ x: 360, y: 1330, s: 1.15, eyes: lt > 3.9 ? 'wide' : 'half', mouth: lt > 3.9 ? 'open' : 'flat', look: [0, -1], brow: lt > 3.9 ? 'up' : 'none', aL: [-0.8, -0.6], aR: [0.8, 0.6] });
    if (lt > 3.9) txt('11:00?!', 360, 1100, { size: 70, color: '#ff4d4d', stroke: '#111', sw: 14, rot: -0.05 });
  } else {
    bg('#fff1d6'); ctx.fillStyle = '#d9a066'; ctx.fillRect(-150, 1000, W + 300, 400); ctx.fillStyle = '#111'; ctx.fillRect(-150, 997, W + 300, 6);
    rr(480, 130, 190, 230, 12, '#bde8ff', '#111', 6); emo('☀️', 575, 230, 90);
    sofa(870);
    const t1 = lt - 4.6;
    if (lt < 10.2) {
      // berdiri
      const hungry = lt < 7, eat = lt >= 7 && lt < 8.6, sleepy = lt >= 8.6;
      const nod = sleepy ? Math.sin(lt * 3) * 0.12 + (lt - 8.6) * 0.06 : 0;
      let aR = [0.35, 0.2], aL = [-0.35, -0.2], eyes = 'open', mouth = 'smile', lean = 0, talk = 0;
      if (hungry) { aR = [0.5, -1.6]; eyes = 'half'; mouth = 'sad'; lean = 0.22; if (lt > 5.6) { eyes = 'open'; aR = [0.5, 0.2]; aL = [-1.2, -1.1]; mouth = 'smile'; } }
      if (eat) { aR = [1.0, 2.5]; aL = [-1.0, -2.5]; eyes = 'happy'; mouth = 'talk'; talk = 0.9; }
      if (sleepy) { eyes = lt > 9.6 ? 'closed' : 'half'; mouth = 'yawn'; lean = nod; }
      const st = stick({ x: 300, y: 844, s: 1.2, lean, aL, aR, eyes, mouth, talk, tilt: nod });
      if (hungry && lt < 5.6) { txt('GRUUUK', 300 + shk(lt, 3)[0], 640, { size: 64, color: '#ffd23f', stroke: '#111', sw: 14, rot: -0.1 }); }
      if (lt > 5.6 && lt < 7) {
        const a = prog(lt, 5.6, 6.6); emo('🛵', lerp(-100, 800, a), 560, 120); txt('ting!', 360, 400, { size: 60, color: '#fff', stroke: '#111', sw: 12, alpha: pulse(lt, 5.6, 5.8, 6.6) });
        if (lt > 6.4) emo('🛍️', 520, lerp(-100, 800, easeOut(prog(lt, 6.4, 6.9))), 130);
      }
      if (eat) {
        emo('🍜', st.hand[1][0] + 20, st.hand[1][1] - 25 + Math.sin(lt * 20) * 6, 90);
        for (let i = 0; i < 3; i++) { const a = (lt * 3 + i / 3) % 1; emo('🍗', 350 + i * 40, 900 - a * 140, 34, { alpha: 1 - a }); }
        txt('nyam!', 480, 650, { size: 56, color: '#fff', stroke: '#111', sw: 12, rot: 0.1, sc: 1 + Math.sin(lt * 14) * 0.1 });
      }
      if (sleepy) zzz(360, 680, lt);
    } else {
      const f = easeOut(prog(lt, 10.2, 10.6));
      const hx = lerp(300, 430, f), hy = lerp(844, 836, f), rot = -Math.PI / 2 * f;
      const bounce = lt > 10.6 ? Math.exp(-(lt - 10.6) * 6) * Math.sin((lt - 10.6) * 30) * 6 : 0;
      const sleep = lt >= 11.4;
      const st = stick({ x: hx, y: hy + bounce, s: 1.1, rot, eyes: sleep ? 'closed' : 'half', mouth: lt >= 11.7 && lt < 14.8 ? 'smile' : 'wavy', talk: 0, tilt: 0.05 });
      if (lt > 10.6 && lt < 11.4) txt('PLOP', 360, 640, { size: 70, color: '#fff', stroke: '#111', sw: 14, alpha: 1 - prog(lt, 10.9, 11.4) });
      if (lt >= 11.7) bubble(330, 560, 560, 150, ['Rebahan sebentar', 'nggak bakal masalah.'], st.head[0], st.head[1] - 55, prog(lt, 11.7, 12), 38);
      if (lt >= 12.6) zzz(260, 760, lt);
    }
  }
  ctx.restore();
}

function sc4(lt) {
  ctx.save();
  if (lt < 1.5) {
    bg('#05050c');
    const o = lt < 0.6 ? 0 : (lt < 1.0 ? 1 : (lt < 1.2 ? 0 : 1));
    if (lt > 0.4) { txt('zzz…', 360, 560, { size: 50, color: '#4a4a66', alpha: Math.sin(lt * 3) * 0.5 + 0.5 }); }
    if (lt >= 1.1) {
      const k = prog(lt, 1.1, 1.3);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(300, 700, 36, 36 * k, 0, 0, 6.2832); ctx.ellipse(420, 700, 36, 36 * k, 0, 0, 6.2832); ctx.fill();
      circ(300, 700, 12 * k, '#111'); circ(420, 700, 12 * k, '#111');
    }
    ctx.restore(); return;
  }
  const zin = lt < 6.4 ? (lt >= 3.9 ? easeOut(prog(lt, 3.9, 4.15)) * (1 - ease(prog(lt, 6.2, 6.5))) : 0) : 0;
  const sk = (lt > 1.5 && lt < 2.2) ? shk(lt, 6) : (zin > 0.5 ? shk(lt, 5) : [0, 0]);
  ctx.translate(sk[0], sk[1]); zoomAt(1 + 1.6 * zin, 560, 330);
  bg('#2b1d3c'); ctx.fillStyle = '#1c1228'; ctx.fillRect(-150, 1000, W + 300, 400);
  // jendela sunset
  rr(60, 150, 250, 300, 16, ramp([[255, 140, 70], [90, 40, 90]], 0.3), '#111', 8); circ(185, 400, 60, '#ffb347');
  ctx.lineWidth = 8; ctx.strokeStyle = '#111'; ctx.beginPath(); ctx.moveTo(185, 150); ctx.lineTo(185, 450); ctx.moveTo(60, 300); ctx.lineTo(310, 300); ctx.stroke();
  // jam dinding
  clockFace(560, 330, 95, 360);
  if (zin > 0.3) txt('18:00', 560, 470, { size: 50, color: '#ff4d4d', stroke: '#111', sw: 10 });
  if (zin > 0.3) txt('18.00!', 560, 190, { size: 0.1 });
  sofa(990);
  const wake = ease(prog(lt, 2.3, 2.6));
  const dej = lt >= 6.7;
  const st = stick({
    x: lerp(430, 320, wake), y: 952, s: 1.1, rot: -Math.PI / 2 * (1 - wake), lean: dej ? 0.2 : 0,
    lL: [lerp(0.05, 1.5, wake), lerp(0.05, 1.5, wake)], lR: [lerp(0.1, 1.5, wake), lerp(0.1, 1.5, wake)],
    eyes: lt < 2.3 ? 'half' : (dej ? 'sad' : 'wide'), mouth: dej ? 'sad' : (lt < 2.3 ? 'wavy' : 'open'),
    brow: !dej && lt >= 2.3 ? 'up' : 'none', sweat: lt > 3 ? 1 : 0, look: dej ? [0, 1] : [0.8, -0.5],
    aL: dej ? [-0.4, -0.2] : (wake > 0.5 ? [-2.7, -3] : [-0.2, -0.1]), aR: dej ? [0.4, 0.2] : (wake > 0.5 ? [2.7, 3] : [0.2, 0.1]),
    tilt: dej ? Math.sin(lt * 3) * 0.1 : 0
  });
  if (lt >= 2.3 && lt < 3.4) txt('HAH?!', st.head[0], st.head[1] - 110, { size: 70, color: '#ff4d4d', stroke: '#fff', sw: 12, sc: backOut(prog(lt, 2.3, 2.5)) });
  // kartu
  const cards = [['👟', 'Jogging gagal', 6.7], ['🧦', 'Kamar masih berantakan', 8.0], ['📕', 'Buku belum dibuka', 9.8], ['🧼', 'Mandi pun belum', 11.2]];
  cards.forEach((c, i) => {
    const a = c[2], p = prog(lt, a, a + 0.18); if (p <= 0) return;
    const y = 140 + i * 160, s = 1 + 1.5 * (1 - easeOut(p));
    ctx.save(); ctx.globalAlpha *= p; ctx.translate(360, y + 70); ctx.scale(s, s); ctx.translate(-360, -y - 70);
    rr(50, y, 620, 140, 26, '#fff', '#111', 6);
    emo(c[0], 115, y + 72, 80);
    txt(c[1], 175, y + 72, { size: c[1].length > 18 ? 34 : 42, color: '#222', align: 'left' });
    const x = backOut(prog(lt, a + 0.25, a + 0.5));
    if (x > 0) txt('❌', 620, y + 40, { size: 70, sc: x, rot: 0.2 });
    ctx.restore();
  });
  if (lt >= 11.2) {
    for (let i = 0; i < 3; i++) { const a = (lt * 0.9 + i / 3) % 1; ctx.strokeStyle = '#8bc34a'; ctx.lineWidth = 6; ctx.beginPath(); const bx = 230 + i * 70; ctx.moveTo(bx, 900); ctx.bezierCurveTo(bx - 20, 860 - a * 40, bx + 20, 820 - a * 40, bx, 780 - a * 40); ctx.globalAlpha = 1 - a; ctx.stroke(); ctx.globalAlpha = 1; }
    emo('🪰', 330 + Math.cos(lt * 7) * 90, 780 + Math.sin(lt * 9) * 40, 40);
  }
  if (lt >= 13.2) txt('hhhh…', 360, 800, { size: 50, color: '#aaa', alpha: 0.7 });
  ctx.restore();
}

function sc5(lt) {
  ctx.save();
  if (lt < 10.7) {
    const regret = lt >= 6, bub = lt >= 8.2;
    const z = regret ? 1 + 0.8 * ease(prog(lt, 6, 6.8)) * (1 - ease(prog(lt, 9.8, 10.5))) : 1;
    zoomAt(z, 330, 800);
    bg('#1b1a3a'); ctx.fillStyle = '#12112a'; ctx.fillRect(-150, 1000, W + 300, 400);
    emo('🌙', 600, 160, 100); for (let i = 0; i < 10; i++) circ((i * 83 + 30) % 700, (i * 61) % 400, 2.5, '#fff');
    sofa(990);
    const raise = ease(prog(lt, 1.8, 2.4)), put = lt >= 6;
    const st = stick({
      x: 320, y: 952, s: 1.1, lean: 0.12 + (regret ? 0.1 : 0), lL: [1.5, 1.5], lR: [1.5, 1.5],
      aL: [-0.4, -0.2], aR: put ? [0.4, 0.2] : [lerp(0.4, 0.9, raise), lerp(0.2, 2.3, raise)],
      eyes: lt < 4 ? 'half' : (lt < 4.5 ? 'wide' : (bub ? (lt > 9.6 ? 'happy' : 'sad') : 'sad')), mouth: bub ? (lt > 9.2 ? 'grin' : 'smile') : (lt < 4.4 ? 'flat' : 'sad'),
      talk: lt >= 8.4 && lt < 10.6 ? 0.7 : 0, sweat: lt > 4.3 ? 1 : 0, look: [0.8, 0], tilt: regret ? 0.15 : 0,
      aR2: 0
    });
    if (lt >= 2.4 && lt < 6) {
      phone(st.hand[1][0] + 18, st.hand[1][1] - 6, 0.3, true);
    }
    // kalender
    if (lt >= 3.2 && lt < 6.2) {
      const p = backOut(prog(lt, 3.2, 3.6)) * (1 - prog(lt, 5.9, 6.2));
      ctx.save(); ctx.translate(360, 440); ctx.scale(p, p);
      rr(-310, -230, 620, 440, 30, '#fff', '#111', 8);
      rr(-310, -230, 620, 90, 30, '#e63946', '#111', 8);
      txt('KALENDER', 0, -185, { size: 46 });
      const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'], mon = lt >= 4.1;
      days.forEach((d, i) => {
        const x = -255 + i * 85, hi = mon ? i === 0 : i === 6;
        rr(x - 36, -100, 72, 120, 14, hi ? (mon ? '#e63946' : '#ffd23f') : '#f1f1f1', '#111', 4);
        txt(d, x, -62, { size: 28, color: hi && mon ? '#fff' : '#222' }); txt(String(i + 1), x, -10, { size: 40, color: hi && mon ? '#fff' : '#222' });
      });
      if (mon) txt('SENIN', 0, 110, { size: 110, color: '#e63946', stroke: '#111', sw: 14, rot: -0.04, sc: 1 + 2 * (1 - easeOut(prog(lt, 4.1, 4.4))) });
      else txt('Hari ini: Minggu', 0, 110, { size: 44, color: '#222' });
      ctx.restore();
    }
    if (lt >= 4.1 && lt < 4.7) { ctx.globalAlpha = 1 - prog(lt, 4.1, 4.7); ctx.fillStyle = '#fff'; ctx.fillRect(-150, -150, W + 300, H + 300); ctx.globalAlpha = 1; }
    if (bub) {
      bubble(360, 540, 620, 190, ['Nggak apa-apa,', 'minggu depan gue mulai.'], st.head[0], st.head[1] - 55, prog(lt, 8.2, 8.5), 40);
      if (lt > 9.6) emo('👍', st.hand[0][0] - 30, st.hand[0][1] - 20, 70, { sc: backOut(prog(lt, 9.6, 9.9)) });
      if (lt > 9) emo('😭', st.head[0] - 90, st.head[1] - 10, 0.01);
    }
    if (regret && !bub) emo('🥲', 600, 700, 0.01);
  } else if (lt < 15.3) {
    bg('#ffe9a8');
    const q = lt - 10.7;
    txt('3 BULAN BERTURUT-TURUT', 360, 130, { size: 46, color: '#e63946', stroke: '#111', sw: 10, sc: backOut(prog(lt, 10.7, 11)) });
    for (let i = 0; i < 12; i++) {
      const a = 10.9 + i * 0.3, p = backOut(prog(lt, a, a + 0.25)); if (p <= 0) continue;
      const cx = 120 + (i % 3) * 240, cy = 290 + Math.floor(i / 3) * 200;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(p, p); ctx.rotate(((i * 37) % 7 - 3) * 0.02);
      rr(-105, -80, 210, 160, 20, '#fff', '#111', 5); txt('Minggu ' + (i + 1), 0, -52, { size: 26, color: '#444' });
      emo('🛋️', 0, 0, 56); txt('MULAI!', 0, 52, { size: 34, color: '#e63946', rot: -0.1 }); ctx.restore();
    }
    const cnt = Math.min(12, Math.floor(Math.max(0, lt - 10.9) / 0.3) + 1);
    txt('Minggu depan gue mulai x' + cnt, 360, 1010, { size: 40, color: '#111', alpha: lt > 10.9 ? 1 : 0 });
    if (lt > 14.6) txt('😮‍💨', 360, 1120, { size: 100, sc: backOut(prog(lt, 14.6, 14.9)) });
  } else {
    const l = lt - 15.3;
    bg('#272f6e'); ctx.fillStyle = '#3a2a52'; ctx.fillRect(-150, 1000, W + 300, 400); ctx.fillStyle = '#111'; ctx.fillRect(-150, 997, W + 300, 6);
    emo('🌙', 600, 140, 100); for (let i = 0; i < 10; i++) circ((i * 83 + 30) % 700, (i * 61) % 350 + 20, 2.5, '#fff');
    txt('SABTU MALAM (LAGI)', 360, 230, { size: 48, color: '#ffd23f', stroke: '#111', sw: 10, sc: backOut(prog(l, 0, 0.3)) });
    const w = Math.sin(l * 6);
    thoughtBubble(l, 360, 460, 0.5, null);
    stick({ x: 360, y: 850, s: 1.15, aL: [-1.57, -3.1 + w * 0.1], aR: [1.57, 3.1 - w * 0.1], eyes: l > 2.3 ? 'happy' : 'open', mouth: 'grin', talk: l < 4 && l > 1.2 ? 0.6 : 0, sweat: l > 2.6 ? 1 : 0 });
    ctx.save(); ctx.translate(360, 460); ctx.rotate(-l * 2.5); emo('🔄', 0, 0, 80, { alpha: 0.9 }); ctx.restore();
    if (l > 2.3) {
      const a = prog(l, 2.3, 4);
      txt('…dan terulang lagi.', 360, 1110, { size: 48, color: '#fff', stroke: '#111', sw: 10, alpha: a });
    }
    if (l > 3.2) { ctx.globalAlpha = prog(l, 3.2, 4.2); ctx.fillStyle = '#000'; ctx.fillRect(-150, -150, W + 300, H + 300); ctx.globalAlpha = 1; txt('TAMAT?', 360, 560, { size: 120, color: '#ffd23f', stroke: '#fff', sw: 0, alpha: prog(l, 3.5, 4.2) }); txt('Minggu depan, ulang lagi.', 360, 700, { size: 40, color: '#fff', alpha: prog(l, 3.8, 4.2) }); }
  }
  ctx.restore();
}

/* ---------- daftar adegan, narasi, SFX ---------- */
const SCENES = [
  { t0: 0, d: 5, draw: sc0, accent: '#ffd23f', chip: '' },
  { t0: 5, d: 10, draw: sc1, accent: '#5d8bff', chip: 'SABTU MALAM 🌙' },
  { t0: 15, d: 12, draw: sc2, accent: '#ff8fa3', chip: 'MINGGU PAGI ⏰' },
  { t0: 27, d: 15, draw: sc3, accent: '#2aa6a0', chip: 'MINGGU SIANG' },
  { t0: 42, d: 15, draw: sc4, accent: '#ff7a3d', chip: 'MINGGU SORE' },
  { t0: 57, d: 19.5, draw: sc5, accent: '#e63946', chip: 'MINGGU MALAM' }
];
const CUES = [
  [0.0, 3.0, 'Pernah nggak punya segudang rencana hari Minggu…'],
  [2.9, 1.8, 'lalu sadar matahari sudah terbenam?'],
  [5.2, 3.4, 'Sabtu malam, si tokoh menyusun rencana luar biasa.'],
  [8.7, 3.7, 'Jogging, bersihin kamar, belanja, baca buku, hidup sehat.'],
  [12.4, 2.0, 'Sampai alarm jam 6 dipasang.'],
  [15.2, 2.0, 'Minggu pagi, alarm bunyi.'],
  [17.4, 2.6, 'Dia buka mata, lihat jam, lalu berkata…'],
  [20.2, 1.8, '“Lima menit lagi deh.”', 'c'],
  [22.2, 1.9, 'Lima menit jadi satu jam.'],
  [24.2, 2.5, 'Bangun-bangun langsung buka HP.'],
  [27.2, 2.0, 'Niatnya scrolling sebentar.'],
  [29.4, 2.0, 'Tiba-tiba sudah jam 11 siang.'],
  [31.6, 2.2, 'Lapar, akhirnya pesan makanan.'],
  [34.0, 3.0, 'Habis makan, ngantuk luar biasa.'],
  [37.4, 1.1, 'Dia pun berkata…'],
  [38.7, 2.8, '“Rebahan sebentar nggak masalah.”', 'c'],
  [42.0, 3.1, 'Pas buka mata, kamar sudah gelap.'],
  [45.7, 2.2, 'Jam enam sore!'],
  [48.7, 1.1, 'Jogging gagal.'],
  [50.0, 1.6, 'Kamar berantakan.'],
  [51.8, 1.2, 'Buku belum dibuka.'],
  [53.2, 1.8, 'Mandi pun belum.'],
  [57.0, 3.4, 'Dia ambil HP, buka kalender.'],
  [61.2, 1.6, 'Besok hari Senin.'],
  [63.0, 2.0, 'Dengan penyesalan, dia berkata…'],
  [65.2, 2.4, '“Nggak apa-apa, minggu depan gue mulai.”', 'c'],
  [67.7, 4.1, 'Kalimat itu sudah tiga bulan dia ucapkan.'],
  [72.3, 4.0, 'Dan minggu depan… dia ulang lagi.']
].map(c => ({ t: c[0], d: c[1], text: c[2], kind: c[3] === 'c' ? 'char' : 'narr' }));
CUES.forEach(c => { c.rate = clamp(c.text.length / (13 * c.d), 0.95, 1.6); });

const EV = [];
const ev = (t, n) => EV.push([t, n]);
[5, 15, 27, 42, 57].forEach(t => ev(t, 'whoosh'));
[0.6, 0.9, 1.2, 1.5, 1.8].forEach(t => ev(t, 'pop')); ev(2.3, 'whoosh'); ev(2.3, 'sting'); ev(3.7, 'zoom'); ev(4.3, 'gasp');
[8.9, 9.9, 10.8, 11.7, 12.5].forEach(t => ev(t, 'pop')); ev(13.2, 'ding'); ev(13.5, 'ding');
[15, 15.5, 16, 16.5, 17].forEach(t => ev(t, 'alarm')); ev(17.2, 'gasp'); ev(17.6, 'zoom'); ev(18.6, 'slap'); ev(20.2, 'snore');
ev(22.2, 'whoosh'); for (let i = 0; i < 18; i++) ev(22.2 + i * 0.1, 'tick'); ev(23.5, 'slam'); ev(24.7, 'bloop');
ev(27.4, 'swipe'); ev(27.9, 'swipe'); ev(28.4, 'swipe'); ev(29.4, 'whoosh'); for (let i = 0; i < 10; i++) ev(29.4 + i * 0.18, 'swipe');
ev(30.7, 'zoom'); ev(31.3, 'sting'); ev(31.8, 'growl'); ev(32.6, 'ding'); ev(33.5, 'bell');
[34.1, 34.5, 34.9, 35.3].forEach(t => ev(t, 'chomp')); ev(36.4, 'snore'); ev(37.4, 'snore'); ev(37.8, 'boing'); ev(38.0, 'thud');
ev(43.1, 'gasp'); ev(44.3, 'boing'); ev(45.9, 'zoom'); ev(46.2, 'sting'); ev(48.7, 'thud'); ev(50.0, 'thud'); ev(51.8, 'thud'); ev(53.2, 'thud'); ev(54.6, 'sad');
ev(59.0, 'bloop'); ev(60.3, 'ding'); ev(61.1, 'slam'); ev(63.0, 'sad');
for (let i = 0; i < 12; i++) ev(67.9 + i * 0.3, 'stamp'); ev(72.3, 'whoosh'); ev(74.0, 'ding'); ev(75.5, 'sad');
EV.sort((a, b) => a[0] - b[0]);

/* ---------- audio ---------- */
let AC = null, master = null, muted = false, noiseBuf = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AC = new C(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f, d, type = 'sine', v = 0.2, f2 = null, delay = 0) {
  if (!AC || muted) return;
  const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.05);
}
function noise(d, v, f1, f2, delay = 0) {
  if (!AC || muted) return;
  const t0 = AC.currentTime + delay, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f1, t0); fl.frequency.exponentialRampToValueAtTime(f2, t0 + d); fl.Q.value = 1.2;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t0); s.stop(t0 + d + 0.05);
}
const SFX = {
  pop: () => tone(500, 0.12, 'sine', 0.3, 1100),
  whoosh: () => noise(0.35, 0.35, 300, 3500),
  sting: () => { tone(700, 0.4, 'sawtooth', 0.15, 200); tone(350, 0.4, 'square', 0.08, 100); },
  alarm: () => { tone(1400, 0.1, 'square', 0.12); tone(1400, 0.1, 'square', 0.12, null, 0.15); tone(1400, 0.1, 'square', 0.12, null, 0.3); },
  zoom: () => tone(200, 0.28, 'sawtooth', 0.15, 1400),
  slap: () => { noise(0.12, 0.6, 2500, 900); tone(160, 0.1, 'square', 0.2, 60); },
  tick: () => tone(1800, 0.03, 'square', 0.08),
  slam: () => { tone(110, 0.4, 'sine', 0.6, 40); noise(0.2, 0.4, 500, 100); },
  bloop: () => { tone(600, 0.1, 'sine', 0.25, 900); tone(900, 0.12, 'sine', 0.25, 1200, 0.1); },
  swipe: () => noise(0.14, 0.22, 800, 2500),
  growl: () => { tone(70, 1.0, 'sawtooth', 0.2, 45); noise(1, 0.18, 160, 80); },
  ding: () => { tone(1320, 0.6, 'sine', 0.25); tone(1760, 0.5, 'sine', 0.15, null, 0.1); },
  bell: () => { tone(660, 0.5, 'sine', 0.25); tone(523, 0.7, 'sine', 0.25, null, 0.4); },
  chomp: () => { noise(0.1, 0.5, 700, 200); tone(220, 0.08, 'square', 0.1, 110); },
  snore: () => tone(110, 0.7, 'sawtooth', 0.12, 65),
  boing: () => tone(250, 0.4, 'sine', 0.3, 800),
  thud: () => tone(130, 0.28, 'sine', 0.5, 45),
  sad: () => { tone(392, 0.4, 'sawtooth', 0.12, 370); tone(370, 0.4, 'sawtooth', 0.12, 349, 0.4); tone(349, 0.4, 'sawtooth', 0.12, 330, 0.8); tone(330, 1.1, 'sawtooth', 0.12, 220, 1.2); },
  stamp: () => { tone(140, 0.15, 'sine', 0.4, 60); noise(0.08, 0.3, 1500, 500); },
  gasp: () => noise(0.3, 0.3, 600, 1800)
};
// musik latar sederhana
let lastBeat = '';
function music(t, si) {
  if (!AC || muted) return;
  const sad = si >= 4, step = sad ? 0.75 : 0.375, idx = Math.floor(t / step), key = si + ':' + idx;
  if (key === lastBeat) return; lastBeat = key;
  if (si === 2 && t > 15 && t < 22.2 && !sad) { /* alarm menyala, musik diam */ if (t < 17.2) return; }
  const notes = sad ? [110, 98, 92.5, 98] : [220, 247, 330, 247, 294, 247];
  tone(notes[idx % notes.length] / (sad ? 1 : 2), step * 0.9, 'triangle', sad ? 0.07 : 0.09);
  if (!sad && idx % 2 === 1) noise(0.04, 0.05, 6000, 8000);
}
/* ---------- suara narasi ----------
   Utama: file VO asli (audio/vo-NN.mp3) yang dibuat tools/gen_vo.py.
   Cadangan: Web Speech bawaan HP (kalau file VO belum ada).           */
const VO = { ready: false, mode: 'none', total: 0 };
const LINES = CUES.map(c => ({ start: c.t, dur: c.d, text: c.text, kind: c.kind, rate: c.rate, audio: null }));
let voice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices(); if (!vs.length) return;
  const id = vs.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith('id'));
  const rank = v => (/neural|natural|enhanced|premium|google/i.test(v.name) ? 0 : v.localService ? 1 : 2);
  id.sort((a, b) => rank(a) - rank(b));
  voice = id[0] || vs.find(v => /indonesia/i.test(v.name)) || null;
}
if ('speechSynthesis' in window) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) { } }
function chunkText(s) {
  return s.replace(/[“”]/g, '').split(/(?<=[.!?…])\s+/).filter(Boolean).reduce((acc, part) => {
    if (part.length > 160) {
      let cur = '';
      part.split(' ').forEach(w => { if ((cur + ' ' + w).length > 160) { acc.push(cur.trim()); cur = w; } else cur += ' ' + w; });
      if (cur.trim()) acc.push(cur.trim());
    } else acc.push(part);
    return acc;
  }, []);
}
function stopSpeech() { if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) { } } }
function speak(line) {
  if (muted || VO.ready || !('speechSynthesis' in window)) return;
  if (!voice) pickVoice();
  const parts = chunkText(line.text); if (!parts.length) return;
  stopSpeech();
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = voice ? voice.lang : 'id-ID'; if (voice) u.voice = voice;
    u.rate = line.rate; u.pitch = line.kind === 'char' ? 1.4 : 1.0; u.volume = 1;
    setTimeout(() => { if (!muted && !VO.ready && playing) { try { speechSynthesis.speak(u); } catch (e) { } } }, 60 + i * 30);
  });
}
function stopVO() {
  LINES.forEach(l => { const a = l.audio; if (a) { try { a.pause(); a.currentTime = 0; } catch (e) { } } });
  stopSpeech();
}
function playVO(i) {
  const a = LINES[i] && LINES[i].audio; if (!a || muted) return;
  try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
}
function loadVO() {
  return fetch('audio/timing.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error('no timing'); return r.json(); })
    .then(m => new Promise(res => {
      const items = m.items || []; if (!items.length) return res(false);
      let pending = items.length, settled = false;
      const one = () => { if (!settled && --pending <= 0) { settled = true; res(true); } };
      items.forEach((it, i) => {
        if (i >= LINES.length) { one(); return; }
        const a = new Audio('audio/' + it.file); a.preload = 'auto';
        a.addEventListener('canplaythrough', one, { once: true });
        a.addEventListener('error', () => { a.__bad = true; one(); }, { once: true });
        setTimeout(one, 12000);
        LINES[i].audio = a; LINES[i].start = it.start; LINES[i].dur = it.dur;
      });
      if (m.total) VO.total = m.total;
    }))
    .then(() => {
      VO.ready = LINES.every(l => l.audio && !l.audio.__bad);
      VO.mode = VO.ready ? 'vo' : 'tts';
      return VO.ready;
    })
    .catch(() => { VO.mode = 'tts'; return false; });
}

/* ---------- render utama ---------- */
function sceneIndex(t) { let i = 0; for (let k = 0; k < SCENES.length; k++) if (t >= SCENES[k].t0) i = k; return i; }

function render(t) {
  T = t;
  const si = sceneIndex(t), S = SCENES[si];
  // waktu lokal: tiap adegan melar hanya di dalam batasnya sendiri
  const next = si + 1 < SCENES.length ? SCENES[si + 1].t0 : TOTAL;
  const k = (next - S.t0) / S.d;
  const lt = (t - S.t0) / (k > 1 ? k : 1);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  const pp = prog(lt, 0, 0.3);
  if (si > 0) zoomAt(1 + 0.08 * (1 - easeOut(pp)), W / 2, H / 2);
  S.draw(lt);
  ctx.restore();
  // transisi cepat
  if (si > 0 && lt < 0.32) {
    const k = easeOut(lt / 0.32), x0 = W * k;
    ctx.fillStyle = S.accent; ctx.fillRect(x0, 0, W - x0, H);
    ctx.fillStyle = '#111'; ctx.fillRect(x0 - 12, 0, 12, H);
  }
  // chip waktu
  if (S.chip && !(si === 0)) {
    const k = backOut(prog(lt, 0.25, 0.55)) * (1 - prog(lt, S.d - 0.5, S.d));
    if (k > 0 && !(si === 4 && lt < 1.6)) {
      ctx.save(); ctx.translate(40, 52); ctx.scale(k, k);
      ctx.font = '800 28px ' + FONT; const w = ctx.measureText(S.chip).width + 36;
      rr(0, -26, w, 52, 26, '#111'); txt(S.chip, 18, 1, { size: 28, color: '#ffd23f', align: 'left' }); ctx.restore();
    }
  }
  // subtitle (mengikuti durasi VO asli, tidak menabrak baris berikutnya)
  let li = -1;
  for (let k = 0; k < LINES.length; k++) if (t >= LINES[k].start - 0.05) li = k;
  if (li >= 0) {
    const L = LINES[li], next = li + 1 < LINES.length ? LINES[li + 1].start : Infinity;
    const end = Math.min(next - 0.05, L.start + L.dur + 0.45);
    if (t < end && t < TOTAL - 0.8) {
      const a = prog(t, L.start - 0.05, L.start + 0.12), font = '800 40px ' + FONT, lines = wrap(L.text, 620, font);
      const y0 = 1170 - (lines.length - 1) * 24;
      lines.forEach((l, i) => txt(l, 360, y0 + i * 52, { size: 40, color: L.kind === 'char' ? '#ffe14d' : '#fff', stroke: '#000', sw: 10, alpha: a, sc: 0.9 + 0.1 * a }));
    }
  }
}

/* ---------- pemutar ---------- */
let t = 0, playing = false, last = 0, ei = 0, li2 = 0;
const $ = id => document.getElementById(id);
function reseek() {
  ei = EV.findIndex(e => e[0] >= t); if (ei < 0) ei = EV.length;
  li2 = LINES.findIndex(l => l.start >= t - 0.02); if (li2 < 0) li2 = LINES.length;
  lastBeat = ''; stopVO();
}
function setPlaying(p) {
  playing = p; $('play').innerHTML = p ? '&#10074;&#10074;' : '&#9654;';
  if (!p) stopVO();
  else if (VO.ready) { const i = activeLine(); if (i >= 0) playVO(i); }
}
function activeLine() { for (let k = LINES.length - 1; k >= 0; k--) if (t >= LINES[k].start && t < LINES[k].start + LINES[k].dur + 0.4) return k; return -1; }
function startPlay(from) {
  initAudio(); if (from !== undefined) t = from; reseek();
  const s = $('start'); s.classList.add('hide');
  setPlaying(true); badge();
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing) {
    t += dt;
    while (ei < EV.length && EV[ei][0] <= t) { if (t - EV[ei][0] < 0.3) { const f = SFX[EV[ei][1]]; if (f) f(); } ei++; }
    while (li2 < LINES.length && LINES[li2].start <= t) {
      if (t - LINES[li2].start < 0.6) { if (VO.ready) playVO(li2); else speak(LINES[li2]); }
      li2++;
    }
    music(t, sceneIndex(t));
    if (t >= TOTAL) {
      t = TOTAL; setPlaying(false);
      const s = $('start'); s.classList.remove('hide'); s.style.background = 'rgba(16,16,24,.94)'; s.style.color = '#fff';
      $('go').innerHTML = '&#8635; Ulangi';
    }
  }
  render(Math.min(t, TOTAL - 0.001));
  $('prog').firstElementChild.style.width = (t / TOTAL * 100) + '%';
  $('tm').textContent = Math.floor(t / 60) + ':' + pad2(t % 60);
  requestAnimationFrame(frame);
}
function badge() {
  const b = $('vo'); if (!b) return;
  if (VO.mode === 'vo') { b.textContent = '🔊 VO asli'; b.className = 'ok'; }
  else if (VO.mode === 'tts') { b.textContent = voice ? '🔈 suara HP' : '🔇 suara HP — VO Indonesia belum terpasang'; b.className = 'warn'; }
  else { b.textContent = '⏳ memuat VO…'; b.className = ''; }
}
$('go').onclick = () => startPlay(t >= TOTAL - 0.01 ? 0 : t);
$('play').onclick = () => { if (playing) setPlaying(false); else startPlay(t >= TOTAL - 0.01 ? 0 : t); };
$('replay').onclick = () => startPlay(0);
$('snd').onclick = () => {
  muted = !muted; $('snd').innerHTML = muted ? '&#128263;' : '&#128266;';
  if (muted) stopVO(); else if (playing) { const i = activeLine(); if (VO.ready && i >= 0) playVO(i); }
};
$('prog').addEventListener('pointerdown', e => {
  const r = $('prog').getBoundingClientRect(); t = clamp((e.clientX - r.left) / r.width) * TOTAL; reseek();
  if (playing && VO.ready) { const i = activeLine(); if (i >= 0) playVO(i); }
});
$('go').disabled = true; badge();
loadVO().then(ok => {
  if (ok && VO.total > 0) {
    // VO bisa lebih panjang dari film: hanya ujung tiap adegan yang melar,
    // jadi VO tetap duduk di adegan yang sama.
    const last = LINES[LINES.length - 1];
    const need = last.start + last.dur + 1.0;
    const S5 = SCENES[SCENES.length - 1], have = TOTAL - S5.t0;
    if (need > TOTAL + 0.05) {
      S5.d = Math.max(S5.d, need - S5.t0);
      const m = have > 0 ? S5.d / have : 1;
      EV.forEach(e => { if (e[0] > S5.t0) e[0] = S5.t0 + (e[0] - S5.t0) * m; });
      TOTAL = S5.t0 + S5.d;
    }
  }
  $('go').disabled = false; badge();
});
requestAnimationFrame(now => { last = now; frame(now); });
