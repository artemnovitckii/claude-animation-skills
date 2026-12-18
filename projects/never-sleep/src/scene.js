// WHAT HAPPENS IF YOU NEVER SLEEP AGAIN? — 9:16, 58 s, six scenes, English VO.
// Every frame is drawn in code on a 720x1280 canvas (upscaled to 1080x1920 at encode).
// The voice-over timings come from script.json; window.renderAt(t) is deterministic.

const W = 720, H = 1280;
const sceneCanvas = document.getElementById('gl');
sceneCanvas.width = W; sceneCanvas.height = H;
const ctx = sceneCanvas.getContext('2d');
const textCanvas = document.getElementById('text');
textCanvas.width = W; textCanvas.height = H;
const tctx = textCanvas.getContext('2d');
const c = ctx;            // the scene layer: every scene draws straight onto it

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r = 0) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function glow(c, x, y, r, col, a = 1) {
  const nums = String(col).replace('ALPHA', '1').match(/[\d.]+/g) || ['255', '255', '255', '1'];
  const rgb = nums.slice(0, 3).join(',');
  const al = (nums.length > 3 ? parseFloat(nums[3]) : 1) * a;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${al})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

// ---------------------------------------------------------------- palette
const INK = '#04050a';
const WALL = '#0a0c15';
const WARM = '#f2cb7a';
const PALE = '#f4ecdd';
const RED = '#e2503f';
const CYAN = '#8fd6ff';
const SKIN = '#6d564b';

// ---------------------------------------------------------------- timeline
const DURATION = 60;
const SCRIPT = await (await fetch('./script.json')).json();
let META = [];
try { META = await (await fetch('./audio/vo_lines.json')).json(); } catch (e) { META = []; }

// a scene starts a breath before its line; the first one holds the hook
const SC = [0, ...SCRIPT.slice(1).map((l, i) => Math.max(2.6, l.t - 0.30))];

const CARDS = [
  { a: 0.22, b: 3.15, t: 'NO MORE\nSLEEP.', s: 'Hour 00:00', hook: 1 },
  { a: SC[1] + 0.25, b: SC[1] + 3.30, t: '24 HOURS', s: 'Slower reactions. Poorer decisions.' },
  { a: SC[2] + 0.25, b: SC[2] + 3.40, t: '48 HOURS', s: 'Your brain starts playing tricks.' },
  { a: SC[3] + 0.25, b: SC[3] + 3.40, t: '72 HOURS', s: 'Hallucinations. Confusion. Disorientation.' },
  { a: SC[4] + 0.30, b: SC[4] + 3.10, t: 'MICROSLEEPS.', s: 'Your brain sleeps without permission.' },
  { a: DURATION - 5.6, b: DURATION, t: "YOU CAN'T\nOUTRUN SLEEP.", s: 'Would you survive one more night?', hook: 1 },
];

// Captions are the voice, word for word, in chunks of three to six words.
function chunkWords(text) {
  const out = [];
  for (const sentence of text.split(/(?<=[.?!])\s+(?=[A-Z"'])/)) {
    const w = sentence.split(' ');
    while (w.length) {
      let n = Math.min(6, w.length);
      if (w.length - n > 0 && w.length - n < 3) n = Math.max(3, w.length - 3);
      const STOP = new Set(['and', 'or', 'but', 'the', 'a', 'of', 'to', 'that', 'this', 'can',
        'would', 'is', 'are', 'was', 'were', 'your', 'you', 'it', 'in', 'on', 'with', 'may',
        'might', 'even', 'as', 'at', 'by', 'for', 'from', 'so', 'than', 'then', 'not', 'no',
        'be', 'been', 'has', 'have', 'if', 'when', 'while', 'how', 'what', 'which']);
      while (n < w.length && n < 8 && STOP.has(w[n - 1].toLowerCase().replace(/[^a-z']/g, ''))) n++;
      out.push(w.splice(0, n).join(' '));
    }
  }
  return out;
}
const CAPS = (() => {
  const caps = [];
  SCRIPT.forEach((line, i) => {
    const m = META[i] || {};
    const end = m.end || (i + 1 < SCRIPT.length ? SCRIPT[i + 1].t - 0.25 : DURATION - 1.2);
    const chunks = chunkWords(line.text);
    const total = chunks.reduce((s, c) => s + c.length + 2, 0);
    let t = line.t - 0.05;
    const span = Math.max(1.2, end - t);
    for (const ch of chunks) {
      const d = span * (ch.length + 2) / total;
      caps.push({ t, e: t + d + 0.12, text: ch });
      t += d;
    }
  });
  return caps;
})();

// ---------------------------------------------------------------- backgrounds
function nightBG(c, tone = 1) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070912');
  g.addColorStop(0.55, '#04050b');
  g.addColorStop(1, '#020308');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  glow(c, W * 0.5, H * 0.42, 620, `rgba(38,54,104,ALPHA)`.replace('ALPHA', 0.22 * tone), 1);
}

function vignette(c, a = 0.55) {
  const g = c.createRadialGradient(W / 2, H * 0.46, H * 0.24, W / 2, H * 0.5, H * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- the figure
// A flat silhouette with a warm rim on the lamp side; enough to read as a person
// in the dark, and cheap enough to draw forty times a second.
function figure(c, x, baseY, h, o = {}) {
  const pose = o.pose || 'stand';
  const s = h / (pose === 'bust' ? 200 : 320);
  const col = o.col || '#080910';
  const rim = o.rim || 'rgba(242,203,122,0.5)';
  const lean = o.lean || 0;
  c.save();
  c.translate(x, baseY);
  if (o.alpha != null) c.globalAlpha *= o.alpha;

  const headR = 30 * s;
  const headY = pose === 'sit' ? -h + headR * 0.9 : -h + headR;
  const hipY = pose === 'sit' ? -headR * 0.2 : -h * 0.44;
  const shW = 66 * s;
  const shY = headY + headR * 1.85;

  const body = c.createLinearGradient(x - shW, shY - headR, x + shW, baseY);
  body.addColorStop(0, '#03040a');
  body.addColorStop(0.55, '#080b16');
  body.addColorStop(1, col);
  c.fillStyle = body;
  // torso
  c.beginPath();
  c.moveTo(-shW, shY);
  c.quadraticCurveTo(-shW * 1.08, shY + 40 * s, -shW * 0.8, hipY);
  c.lineTo(shW * 0.8, hipY);
  c.quadraticCurveTo(shW * 1.08, shY + 40 * s, shW, shY);
  c.quadraticCurveTo(0, shY - 18 * s, -shW, shY);
  c.closePath(); c.fill();
  // head, lit on the side the lamp is on
  const hx = lean * 26 * s;
  const hg = c.createRadialGradient(x + hx + headR * 0.45, headY - headR * 0.35, headR * 0.08,
    x + hx, headY, headR * 1.05);
  hg.addColorStop(0, '#2a3247');
  hg.addColorStop(0.55, '#10141f');
  hg.addColorStop(1, '#03040a');
  c.fillStyle = hg;
  c.beginPath(); c.arc(hx, headY, headR, 0, TAU); c.fill();
  c.fillStyle = body;
  // neck
  c.fillRect(-headR * 0.36 + lean * 22 * s, headY + headR * 0.7, headR * 0.72, headR * 0.9);

  if (pose === 'stand') {
    // legs
    c.fillRect(-shW * 0.62, hipY, shW * 0.42, -hipY);
    c.fillRect(shW * 0.20, hipY, shW * 0.42, -hipY);
    // arms
    c.fillRect(-shW * 1.12, shY + 14 * s, shW * 0.30, -hipY * 0.9);
    c.fillRect(shW * 0.82, shY + 14 * s, shW * 0.30, -hipY * 0.9);
  } else if (pose === 'sit') {
    // thighs forward, shins down
    c.beginPath();
    c.moveTo(-shW * 0.9, hipY + 6 * s);
    c.lineTo(shW * 0.9, hipY + 6 * s);
    c.lineTo(shW * 0.9, hipY + 42 * s);
    c.lineTo(-shW * 0.9, hipY + 42 * s);
    c.closePath(); c.fill();
    c.fillRect(-shW * 0.85, hipY + 34 * s, shW * 0.42, -(hipY + 34 * s));
    c.fillRect(shW * 0.35, hipY + 34 * s, shW * 0.42, -(hipY + 34 * s));
    // forearms resting
    c.fillRect(-shW * 1.15, shY + 26 * s, shW * 0.32, 120 * s);
    c.fillRect(shW * 0.83, shY + 26 * s, shW * 0.32, 120 * s);
  }

  // rim light along the right edge and the top of the head
  c.strokeStyle = rim;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(lean * 26 * s, headY, headR - 1, -0.45, 0.75);
  c.stroke();
  c.beginPath();
  c.moveTo(shW - 1, shY + 6 * s);
  c.quadraticCurveTo(shW * 1.02, shY + 42 * s, shW * 0.78, hipY - 2);
  c.stroke();

  // eyes: two pinpoints, the only thing that catches the light
  if (o.eyes) {
    const ey = headY + headR * 0.06;
    for (const sx of [-1, 1]) {
      glow(c, sx * headR * 0.36 + lean * 26 * s, ey, 9 * s, `rgba(255,214,150,ALPHA)`.replace('ALPHA', 0.42 * o.eyes), 1);
      c.fillStyle = o.eyeCol || 'rgba(255,226,178,0.92)';
      c.beginPath(); c.arc(sx * headR * 0.36 + lean * 26 * s, ey, 1.9 * s, 0, TAU); c.fill();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------- eye macro
function eyeMacro(c, cx, cy, R, o = {}) {
  const close = o.close ?? 0;
  const open = 1 - close;
  const sw = R;                             // half width of the opening
  const sh = R * 0.54 * open + 2.5;         // half height
  const look = o.look || 0;
  const ir = sh * 0.70;
  const ix = cx + look * sw * 0.26;

  // the face, barely lit: warm skin at the edge of the frame
  const face = c.createLinearGradient(0, 0, W * 0.9, H);
  face.addColorStop(0, '#100b09');
  face.addColorStop(0.5, '#1e1410');
  face.addColorStop(1, '#33211a');
  c.fillStyle = face; c.fillRect(0, 0, W, H);
  glow(c, cx + sw * 0.8, cy - sh * 1.6, sw * 1.5, 'rgba(242,170,110,ALPHA)'.replace('ALPHA', 0.10));
  glow(c, cx, cy, sw * 1.7, 'rgba(8,5,5,ALPHA)'.replace('ALPHA', 0.55));

  // socket shadow above the lid
  c.fillStyle = 'rgba(6,4,4,0.45)';
  c.beginPath();
  c.ellipse(cx, cy - sh * 1.2, sw * 0.95, sh * 0.42, 0, 0, TAU);
  c.fill();

  c.save();
  c.beginPath();
  c.moveTo(cx - sw, cy);
  c.quadraticCurveTo(cx, cy - sh * 1.95, cx + sw, cy);
  c.quadraticCurveTo(cx, cy + sh * 1.55, cx - sw, cy);
  c.closePath();
  c.clip();

  // sclera
  c.fillStyle = '#d9cfc0';
  c.fillRect(cx - sw, cy - sh * 2.2, sw * 2, sh * 4.4);
  glow(c, cx - sw * 0.95, cy + sh * 0.1, sh * 1.5, 'rgba(120,74,58,ALPHA)'.replace('ALPHA', 0.55));
  glow(c, cx + sw * 0.95, cy + sh * 0.1, sh * 1.5, 'rgba(120,74,58,ALPHA)'.replace('ALPHA', 0.5));
  glow(c, cx, cy - sh * 0.95, sh * 1.3, 'rgba(70,40,32,ALPHA)'.replace('ALPHA', 0.45));

  // iris: a warm brown disc with a dark limbal ring
  const ig = c.createRadialGradient(ix, cy - ir * 0.18, ir * 0.06, ix, cy, ir);
  ig.addColorStop(0, '#b98f4f');
  ig.addColorStop(0.55, '#8a6733');
  ig.addColorStop(0.9, '#4a3419');
  ig.addColorStop(1, '#2a1c0c');
  c.fillStyle = ig;
  c.beginPath(); c.arc(ix, cy, ir, 0, TAU); c.fill();
  for (let i = 0; i < 90; i++) {                        // fibres
    const ang = (i / 90) * TAU;
    const outer = ir * (0.86 + hash(i * 3.3) * 0.1);
    c.strokeStyle = hash(i * 5.1) > 0.55 ? 'rgba(226,196,138,0.10)' : 'rgba(40,26,10,0.22)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(ix + Math.cos(ang) * ir * 0.34, cy + Math.sin(ang) * ir * 0.34);
    c.lineTo(ix + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
    c.stroke();
  }
  c.strokeStyle = 'rgba(16,10,4,0.85)';
  c.lineWidth = ir * 0.09;
  c.beginPath(); c.arc(ix, cy, ir * 0.95, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(222,182,116,0.22)';
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(ix, cy, ir * 0.44, 0, TAU); c.stroke();

  // the clock, reflected on the cornea
  if (o.reflect) {
    c.save();
    c.globalAlpha = 0.9;
    c.font = `800 ${Math.round(ir * 0.34)}px InterT, system-ui, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(242,203,122,0.9)';
    c.shadowBlur = 22;
    c.fillStyle = '#ffdf9e';
    c.fillText(o.reflect, ix, cy - ir * 0.52);
    c.restore();
  }

  // pupil
  const pr = ir * (0.42 + (o.dilate || 0) * 0.3);
  c.fillStyle = '#050408';
  c.beginPath(); c.arc(ix, cy + (o.iy || 0), pr, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.beginPath(); c.arc(ix - pr * 0.38, cy - pr * 0.45, pr * 0.26, 0, TAU); c.fill();
  c.fillStyle = 'rgba(242,203,122,0.55)';
  c.beginPath(); c.arc(ix + pr * 0.52, cy + pr * 0.42, pr * 0.14, 0, TAU); c.fill();

  // veins, more of them the longer the night runs
  if ((o.red || 0) > 0.01) {
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const y0 = cy + (hash(i * 7.3) - 0.5) * sh * 1.1;
      c.strokeStyle = `rgba(178,38,32,${(0.08 + hash(i * 2.2) * 0.16) * o.red})`;
      c.lineWidth = 0.8 + hash(i * 4.4) * 1.2;
      c.beginPath();
      c.moveTo(cx + side * sw * 0.98, y0);
      c.quadraticCurveTo(cx + side * sw * 0.6, y0 + (hash(i * 9.1) - 0.5) * 26,
        cx + side * sw * (0.22 + hash(i * 6.6) * 0.3), y0 + (hash(i * 3.7) - 0.5) * 18);
      c.stroke();
    }
  }
  c.restore();

  // lids: the thick lash line, the crease and a few lashes
  c.strokeStyle = 'rgba(10,7,6,0.9)';
  c.lineWidth = sh * 0.11 + 2;
  c.beginPath();
  c.moveTo(cx - sw, cy);
  c.quadraticCurveTo(cx, cy - sh * 1.95, cx + sw, cy);
  c.stroke();
  c.strokeStyle = 'rgba(58,38,30,0.85)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - sw, cy);
  c.quadraticCurveTo(cx, cy + sh * 1.55, cx + sw, cy);
  c.stroke();
  c.strokeStyle = 'rgba(240,196,150,0.35)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - sw * 0.9, cy + sh * 0.55);
  c.quadraticCurveTo(cx, cy + sh * 1.15, cx + sw * 0.9, cy + sh * 0.55);
  c.stroke();
  c.strokeStyle = 'rgba(12,8,7,0.6)';
  c.lineWidth = 2.4;
  for (let i = 0; i < 11; i++) {
    const q = i / 10;
    const px = cx - sw * 0.85 + q * sw * 1.7;
    const py = cy - sh * (1.55 - Math.abs(q - 0.5) * 0.9);
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - 6 + q * 12, py - 12 - hash(i) * 8); c.stroke();
  }
  // the crease line, above the lashes
  c.strokeStyle = 'rgba(30,18,14,0.35)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - sw * 1.02, cy - sh * 0.3);
  c.quadraticCurveTo(cx, cy - sh * 2.35, cx + sw * 1.02, cy - sh * 0.3);
  c.stroke();
}

// ---------------------------------------------------------------- clock + props
function clockDigital(c, x, y, w, text, o = {}) {
  const h = w * 0.44;
  c.save();
  if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.fillStyle = 'rgba(6,8,14,0.92)';
  rr(c, x - w / 2, y - h / 2, w, h, 8); c.fill();
  c.strokeStyle = 'rgba(120,140,180,0.18)';
  c.lineWidth = 2; rr(c, x - w / 2, y - h / 2, w, h, 8); c.stroke();
  const col = o.col || WARM;
  c.font = `800 ${Math.round(h * 0.62)}px InterT, system-ui, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if ('letterSpacing' in c) c.letterSpacing = '1px';
  if (o.glitch > 0) {
    c.save();
    c.globalAlpha *= 0.6;
    c.fillStyle = RED;
    c.fillText(text, x - 2 * o.glitch, y + 1);
    c.fillStyle = CYAN;
    c.fillText(text, x + 2 * o.glitch, y - 1);
    c.restore();
  }
  c.shadowColor = col; c.shadowBlur = 18 * (o.glow ?? 1);
  c.fillStyle = col;
  c.fillText(text, x, y + h * 0.02);
  c.shadowBlur = 0;
  c.fillStyle = 'rgba(242,203,122,0.5)';
  c.beginPath(); c.arc(x + w / 2 - 18, y + h * 0.26, 3, 0, TAU); c.fill();
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.restore();
}

function mug(c, x, y, rot, o = {}) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = '#d9d2c4';
  rr(c, -26, -34, 52, 68, 6); c.fill();
  c.strokeStyle = '#d9d2c4'; c.lineWidth = 7;
  c.beginPath(); c.arc(30, 0, 15, -1.2, 1.2); c.stroke();
  c.fillStyle = 'rgba(38,26,20,0.95)';
  c.beginPath(); c.ellipse(0, -32, 26, 7, 0, 0, TAU); c.fill();
  if (o.spill) {
    c.fillStyle = 'rgba(48,32,22,0.8)';
    c.beginPath(); c.ellipse(0, -6, 22, 9, 0, 0, TAU); c.fill();
  }
  c.restore();
}

// ---------------------------------------------------------------- bedroom
function bedroom(c, t, o = {}) {
  nightBG(c, 1);
  c.strokeStyle = 'rgba(120,140,190,0.045)';
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.moveTo(i * 180 - 60, 0); c.lineTo(i * 180 - 100, 760); c.stroke();
  }
  // window, and no moon in it
  c.fillStyle = '#0b1120';
  rr(c, 430, 260, 226, 320, 8); c.fill();
  c.fillStyle = '#0d1830';
  rr(c, 442, 272, 202, 296, 5); c.fill();
  for (let i = 0; i < 46; i++) {
    const sx = 452 + hash(i * 3.1) * 182, sy = 280 + hash(i * 7.7) * 280;
    c.fillStyle = `rgba(198,216,255,${0.15 + hash(i * 2.3) * 0.5})`;
    c.fillRect(sx, sy, 1.6, 1.6);
  }
  glow(c, 543, 430, 180, 'rgba(40,70,140,ALPHA)'.replace('ALPHA', 0.14));
  c.strokeStyle = '#161c2b'; c.lineWidth = 8;
  c.beginPath(); c.moveTo(543, 260); c.lineTo(543, 580); c.moveTo(430, 420); c.lineTo(656, 420); c.stroke();

  // the bedside lamp, the only warm thing left in the room
  glow(c, 214, 700, 240, 'rgba(242,203,122,ALPHA)'.replace('ALPHA', 0.26));
  c.fillStyle = '#20180f';
  rr(c, 170, 668, 88, 54, 6); c.fill();
  c.fillStyle = 'rgba(242,203,122,0.92)';
  rr(c, 176, 674, 76, 40, 4); c.fill();
  c.fillStyle = '#151009';
  c.fillRect(210, 722, 8, 40);
  rr(c, 182, 760, 64, 8, 4); c.fill();

  // nightstand, clock facing us
  c.fillStyle = '#141018';
  rr(c, 66, 790, 176, 128, 4); c.fill();
  c.fillStyle = 'rgba(60,44,30,0.4)';
  c.fillRect(74, 800, 160, 5);
  clockDigital(c, 148, 772, 136, o.clock || '00:00', { glitch: o.glitch || 0, alpha: 0.95 });

  const by = 890;
  const u = o.u ?? 0;
  const turn = smooth(seg(u, o.turnAt ?? 3.2, (o.turnAt ?? 3.2) + 0.6));
  figure(c, 382, by + 118, 330, {
    pose: 'bust', lean: turn * 0.9, eyes: 0.35 + 0.65 * turn,
    eyeCol: 'rgba(255,232,190,0.95)', rim: 'rgba(242,203,122,0.5)',
  });

  // bed
  c.fillStyle = '#120e1c';
  rr(c, 250, by + 76, 500, 156, 12); c.fill();
  c.fillStyle = '#1c1626';
  rr(c, 242, by + 26, 508, 118, 16); c.fill();
  c.fillStyle = '#241d30';
  rr(c, 566, by + 2, 184, 56, 22); c.fill();
  c.strokeStyle = 'rgba(140,160,210,0.10)';
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(262, by + 78); c.quadraticCurveTo(420, by + 96, 700, by + 80); c.stroke();
  c.strokeStyle = 'rgba(140,160,210,0.07)';
  c.beginPath(); c.moveTo(262, by + 112); c.quadraticCurveTo(430, by + 128, 700, by + 114); c.stroke();
  c.fillStyle = '#070810';
  c.fillRect(0, 1044, W, H - 1044);
  c.fillStyle = 'rgba(120,140,190,0.03)';
  c.fillRect(0, 1044, W, 4);

  if (u > (o.midnightAt ?? 2.4)) glow(c, 148, 772, 80, 'rgba(242,203,122,ALPHA)'.replace('ALPHA', 0.18));
  vignette(c, 0.6);
}

function deskShot(c, t, o = {}) {
  nightBG(c, 0.8);
  const mx = 90, my = 280, mw = 440, mh = 290;
  glow(c, mx + mw / 2, my + mh / 2, 420, 'rgba(120,200,255,ALPHA)'.replace('ALPHA', 0.14));
  c.fillStyle = '#0a1018';
  rr(c, mx - 12, my - 12, mw + 24, mh + 24, 10); c.fill();
  c.fillStyle = '#0d2333';
  rr(c, mx, my, mw, mh, 4); c.fill();
  for (let i = 0; i < 15; i++) {
    const y = my + 24 + i * 17;
    const w = 50 + hash(i * 2.9) * 280;
    c.fillStyle = `rgba(143,214,255,${0.08 + hash(i * 5.3) * 0.14})`;
    c.fillRect(mx + 20 + (i % 4) * 14, y, w, 5);
  }
  c.fillStyle = '#05070c';
  c.fillRect(mx + mw / 2 - 6, my + mh, 12, 66);
  c.fillRect(mx + mw / 2 - 66, my + mh + 62, 132, 9);

  // keyboard and mouse, so the desk reads as a desk
  c.fillStyle = '#0b0d14';
  rr(c, 250, 664, 210, 22, 6); c.fill();
  c.strokeStyle = 'rgba(143,214,255,0.10)';
  c.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    c.beginPath(); c.moveTo(258 + i * 22, 668); c.lineTo(258 + i * 22, 682); c.stroke();
  }

  // the person, sitting in the screen light
  figure(c, 520, 900, 360, {
    pose: 'bust', lean: o.lean || 0, eyes: 1, eyeCol: 'rgba(230,84,66,0.95)',
    rim: 'rgba(143,214,255,0.4)', col: '#0a0c14',
  });

  // desk and chair
  c.fillStyle = '#120e16';
  c.fillRect(60, 690, 600, 16);
  c.fillRect(110, 706, 16, 230);
  c.fillRect(590, 706, 16, 230);
  c.fillStyle = '#0b0910';
  c.fillRect(60, 706, 600, 58);

  // keyboard and mouse, so the desk reads as a desk
  c.fillStyle = '#0b0d14';
  rr(c, 250, 664, 210, 22, 6); c.fill();
  c.strokeStyle = 'rgba(143,214,255,0.10)';
  c.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    c.beginPath(); c.moveTo(258 + i * 22, 668); c.lineTo(258 + i * 22, 682); c.stroke();
  }

  // the person, sitting in the screen light
  figure(c, 520, 900, 360, {
    pose: 'bust', lean: o.lean || 0, eyes: 1, eyeCol: 'rgba(230,84,66,0.95)',
    rim: 'rgba(143,214,255,0.4)', col: '#0a0c14',
  });

  // the mug, going over the edge
  const fall = o.mugFall || 0;
  c.save();
  c.translate(660, 664); c.scale(0.6, 0.6); c.translate(-660, -664);
  if (fall < 0.02) mug(c, 640, 662, 0.08, {});
  else {
    const tt = clamp(fall, 0, 1);
    mug(c, 640 + tt * 60, 662 + tt * tt * 240, 0.08 + tt * 2.8, { spill: 1 });
    if (tt > 0.5) {
      for (let i = 0; i < 10; i++) {
        const a = -0.4 - hash(i * 4.2) * 1.2;
        const d = (tt - 0.5) * (50 + hash(i * 2.8) * 110);
        c.fillStyle = 'rgba(78,54,38,0.8)';
        c.beginPath();
        c.arc(648 + Math.cos(a) * d * 1.3, 690 + Math.sin(a) * d + (tt - 0.5) * 210, 3 + hash(i * 6.1) * 5, 0, TAU);
        c.fill();
      }
    }
  }
  vignette(c, 0.62);
}

// ---------------------------------------------------------------- corridor
function hallway(c, t, o = {}) {
  nightBG(c, 0.4);
  const vx = 360 + (o.vx || 0), vy = 620 + (o.vy || 0);
  const stretch = o.stretch || 0;
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const d = i / N;
    const w = W * (1 - d * 0.90), h = H * (1 - d * 0.84);
    const dx = Math.sin(t * 1.3 + d * 3) * stretch * d;
    const x = vx - w / 2 + dx, y = vy - h * 0.46;
    c.fillStyle = i % 2 ? '#101425' : '#0b0e1a';
    c.fillRect(x, y, w, h);
    // side walls of the frame, a touch lighter, so the tunnel has planes
    c.strokeStyle = 'rgba(130,160,225,0.10)';
    c.lineWidth = 1.4;
    c.strokeRect(x, y, w, h);
    c.fillStyle = 'rgba(30,38,62,0.6)';
    c.fillRect(x, y, w * 0.08, h);
    c.fillRect(x + w * 0.92, y, w * 0.08, h);
    // a ceiling panel every other ring
    if (i % 2 === 0) {
      const fl = o.flicker ? (hash(i * 7.1 + Math.floor(t * 16)) > 0.4 ? 1 : 0.05) : 0.9;
      c.fillStyle = `rgba(232,242,255,${0.7 * fl})`;
      c.fillRect(x + w * 0.40, y + h * 0.045, w * 0.20, Math.max(2, h * 0.012));
      glow(c, x + w * 0.5, y + h * 0.05, w * 0.22, `rgba(150,195,255,ALPHA)`.replace('ALPHA', 0.10 * fl));
    }
  }
  // the four corners of the tunnel, and the shadow that stands at its end
  c.strokeStyle = 'rgba(120,150,215,0.10)';
  c.lineWidth = 1.6;
  for (const [cx0, cy0] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(vx, vy); c.stroke();
  }
  if (o.shadow > 0.01) {
    c.save();
    c.globalAlpha *= o.shadow;
    figure(c, vx + (o.shadowX || 0), vy + 66, 220, {
      pose: 'stand', col: '#02030a', rim: 'rgba(120,150,210,0.10)',
    });
    c.restore();
  }
  vignette(c, 0.62);
}

function mirrorShot(c, t, o = {}) {
  nightBG(c, 0.5);
  // the mirror frame, and the colder room inside it
  const mx = 190, my = 250, mw = 340, mh = 470;
  c.fillStyle = '#0a0c14';
  rr(c, mx - 18, my - 18, mw + 36, mh + 36, 8); c.fill();
  c.strokeStyle = 'rgba(143,214,255,0.18)';
  c.lineWidth = 3; rr(c, mx - 18, my - 18, mw + 36, mh + 36, 8); c.stroke();
  c.save();
  rr(c, mx, my, mw, mh, 4); c.clip();
  c.fillStyle = '#0b1220'; c.fillRect(mx, my, mw, mh);
  glow(c, mx + mw * 0.5, my + 120, 260, 'rgba(80,120,200,ALPHA)'.replace('ALPHA', 0.14));
  // reflected back wall + door
  c.fillStyle = '#111624';
  c.fillRect(mx + 30, my + 90, 60, 380);
  c.fillStyle = '#0c1120';
  c.fillRect(mx + mw - 96, my + 70, 70, 400);
  // reflection of the person, one beat late
  const lag = o.lag || 0;
  const rl = Math.sin((t - lag) * 0.9);
  figure(c, mx + mw * 0.52, my + mh - 20, 330, {
    pose: 'bust', lean: rl * 0.5, eyes: 0.5,
    eyeCol: 'rgba(255,230,190,0.8)', rim: 'rgba(143,214,255,0.3)', col: '#05060b',
  });
  c.restore();

  // the person in the room, back to us, bigger and closer
  figure(c, 520, 1140, 560, {
    pose: 'bust', lean: 0, col: '#04050a', rim: 'rgba(180,205,255,0.22)',
  });
  c.fillStyle = '#04050a';
  c.beginPath(); c.ellipse(520, 1120, 130, 150, 0, 0, TAU); c.fill();
  vignette(c, 0.62);
}

// ---------------------------------------------------------------- the rooms that break
function copiesRoom(c, t, o = {}) {
  nightBG(c, 0.6);
  // floor
  c.fillStyle = '#06070d';
  c.fillRect(0, 860, W, H - 860);
  c.strokeStyle = 'rgba(143,214,255,0.07)';
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 860); c.lineTo(W, 860); c.stroke();
  // a tilted room: the corners do not meet
  c.strokeStyle = 'rgba(120,140,190,0.12)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(60, 180); c.lineTo(660, 150); c.lineTo(690, 900); c.lineTo(40, 880); c.closePath(); c.stroke();

  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = 120 + i * 165 + Math.sin(t * 0.7 + i) * 6;
    const y = 1010 - (i % 2) * 70;
    const h = 380 + (i % 3) * 50;
    const turn = clamp(o.turn - i * 0.18, 0, 1);
    c.save();
    c.globalAlpha = 0.5 + 0.2 * (i / n);
    figure(c, x, y, h, {
      pose: i === 1 ? 'bust' : 'stand', lean: Math.sin(t * 0.5 + i * 2) * 0.3 + turn * 0.6,
      eyes: 0.25 + (i === 2 ? 0.7 : 0), eyeCol: 'rgba(255,220,170,0.9)',
      rim: 'rgba(150,175,235,0.22)', col: '#05060c',
    });
    c.restore();
  }
  // floating clocks with times that do not exist
  const clocks = [
    { x: 160, y: 380, w: 150, rot: -0.2, txt: '03:71' },
    { x: 566, y: 360, w: 132, rot: 0.14, txt: '26:13' },
    { x: 360, y: 460, w: 120, rot: 0.02, txt: '99:99' },
  ];
  clocks.forEach((k, i) => {
    c.save();
    c.translate(k.x, k.y); c.rotate(k.rot + Math.sin(t * 0.8 + i) * 0.05);
    clockDigital(c, 0, 0, k.w, k.txt, { glitch: 0.6 + Math.sin(t * 9 + i) * 0.4, alpha: 0.9 });
    c.restore();
  });
  vignette(c, 0.68);
}

function handsShot(c, t, o = {}) {
  nightBG(c, 0.4);
  glow(c, 360, 700, 420, 'rgba(120,150,220,ALPHA)'.replace('ALPHA', 0.08));
  const hand = (x, y, s, solid, lag) => {
    c.save();
    c.translate(x, y); c.scale(s, s); c.rotate(-0.12 + lag * 0.06);
    c.fillStyle = solid ? '#6a5046' : 'rgba(150,170,215,0.14)';
    rr(c, -70, -40, 140, 150, 40); c.fill();                    // palm
    for (let i = 0; i < 4; i++) {                                // fingers
      const fx = -62 + i * 36;
      const len = 100 + hash(i * 3.3) * 22 + (solid ? 0 : lag * 18);
      rr(c, fx, -40 - len, 28, len + 24, 14); c.fill();
    }
    c.save(); c.rotate(-0.55); rr(c, -116, 4, 52, 30, 15); c.fill(); c.restore();  // thumb
    c.restore();
  };
  hand(430, 760, 1.9, false, 0.5 + Math.sin(t * 1.3) * 0.3);
  hand(360, 740, 1.9, true, 0);
  // two fingers that slide off the edge of the hand
  for (let i = 0; i < 2; i++) {
    const k = smooth(seg(t, o.liftAt || 34.0, (o.liftAt || 34.0) + 1.6));
    c.fillStyle = `rgba(106,80,70,${0.5 - i * 0.15})`;
    const x = 300 + i * 40 - k * 26, y = 610 - k * (60 + i * 30);
    rr(c, x, y, 22, 78, 11); c.fill();
  }
  vignette(c, 0.6);
}

function brain(c, x, y, s, t, mode = 'disrupt') {
  c.save();
  c.translate(x, y); c.scale(s, s);
  const glowCol = mode === 'sleep' ? 'rgba(120,200,255,ALPHA)' : 'rgba(226,80,63,ALPHA)';
  glow(c, 0, 0, 150, glowCol.replace('ALPHA', 0.16));
  c.fillStyle = '#241b2e';
  c.beginPath();
  c.ellipse(-26, -6, 62, 52, -0.12, 0, TAU);
  c.ellipse(30, 0, 58, 48, 0.14, 0, TAU);
  c.fill();
  c.fillStyle = '#31243c';
  c.beginPath(); c.ellipse(0, 30, 34, 18, 0, 0, TAU); c.fill();
  // folds
  c.strokeStyle = 'rgba(14,10,20,0.85)';
  c.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    c.arc(-60 + i * 15, -20 + (i % 3) * 14, 16 + hash(i * 3.1) * 10, 0.4, 2.4);
    c.stroke();
  }
  // network
  const N = 26, nodes = [];
  for (let i = 0; i < N; i++) {
    const a = hash(i * 4.7) * TAU, r = Math.sqrt(hash(i * 2.3)) * 0.85;
    nodes.push({ x: Math.cos(a) * r * 70, y: Math.sin(a) * r * 46 });
  }
  c.strokeStyle = 'rgba(200,214,245,0.16)';
  c.lineWidth = 1;
  for (let i = 0; i < N; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < N; j++) {
      const b = nodes[j];
      if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 900) {
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
    }
  }
  const sp = mode === 'chaos' ? 5.0 : mode === 'sleep' ? 0.9 : 2.2;
  for (let i = 0; i < N; i++) {
    const nd = nodes[i];
    const ph = (t * sp + hash(i * 7.9) * 10) % 1;
    const on = Math.sin(ph * TAU) > 0.2;
    c.fillStyle = on
      ? (mode === 'sleep' ? 'rgba(150,220,255,0.9)' : 'rgba(255,190,120,0.9)')
      : 'rgba(120,130,160,0.25)';
    c.beginPath(); c.arc(nd.x, nd.y, on ? 2.6 : 1.6, 0, TAU); c.fill();
    if (on) glow(c, nd.x, nd.y, 12, glowCol.replace('ALPHA', 0.5));
  }
  // sleep spindles: slow waves across the whole shape
  if (mode === 'sleep') {
    c.strokeStyle = 'rgba(140,210,255,0.35)';
    c.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const px = -70 + i * 3.5;
        const py = -24 + k * 24 + Math.sin(i * 0.4 + t * 3 - k) * 5;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.stroke();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------- scene 1
function eyeCloseup(c, t, u) {
  nightBG(c, 0.7);
  glow(c, 360, 430, 460, 'rgba(120,150,220,ALPHA)'.replace('ALPHA', 0.12));
  eyeMacro(c, 360, 470, 285, {
    look: Math.sin(u * 0.9) * 0.3,
    close: u > 2.6 ? smooth(seg(u, 2.6, 3.1)) * 0.0 : 0,
    red: 0.25 + 0.15 * Math.sin(u),
    reflect: '11:59',
    dilate: 0.05 + 0.04 * Math.sin(u * 2.4),
  });
  vignette(c, 0.62);
}

function scene1(t) {
  const u = t - SC[0];
  if (u < 3.3) {
    eyeCloseup(c, t, u);
  } else {
    bedroom(c, t, {
      u: u - 3.3,
      turnAt: 1.4,
      midnightAt: 0.5,
      clock: u > 3.9 ? '12:00' : '11:59',
      glitch: u > 4.6 && u < 4.85 ? 1.4 : 0,
    });
  }
  // one frame of black before the title card: the cut that resets the eye
  if (u > 6.42 && u < 6.52) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  }
}

// ---------------------------------------------------------------- scene 2
function scene2(t) {
  const u = t - SC[1];
  const L = SC[2] - SC[1];
  if (u < L * 0.30) {
    // the clock races from midnight to midnight
    nightBG(c, 0.7);
    const k = smooth(seg(u, 0.2, L * 0.26));
    const hours = Math.floor(k * 24);
    const mins = Math.floor((k * 24 * 60) % 60);
    const txt = `${String((12 + hours) % 24).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    glow(c, 360, 520, 420, 'rgba(242,203,122,ALPHA)'.replace('ALPHA', 0.16));
    clockDigital(c, 360, 540, 430, txt, { glitch: 1.2 * Math.sin(u * 30) * (1 - k), alpha: 1 });
    // speed streaks around the digits
    c.strokeStyle = 'rgba(242,203,122,0.18)';
    c.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = hash(i * 3.7) * TAU + u * 6;
      const r0 = 230 + hash(i * 6.1) * 90, r1 = r0 + 40 + 60 * (1 - k);
      c.beginPath();
      c.moveTo(360 + Math.cos(a) * r0, 540 + Math.sin(a) * r0 * 0.9);
      c.lineTo(360 + Math.cos(a) * r1, 540 + Math.sin(a) * r1 * 0.9);
      c.stroke();
    }
    vignette(c, 0.6);
  } else if (u < L * 0.63) {
    deskShot(c, t, {
      lean: 0.1 * Math.sin(u * 0.6),
      mugFall: u > L * 0.42 ? (u - L * 0.42) / 1.1 : 0,
    });
  } else {
    // the reaction test: the light comes, the hand answers late
    nightBG(c, 0.7);
    const local = u - L * 0.63;
    const flash = local > 0.30 && local < 0.56;
    c.fillStyle = '#070a12';
    rr(c, 80, 250, 560, 380, 14); c.fill();
    c.strokeStyle = 'rgba(143,214,255,0.14)';
    c.lineWidth = 2; rr(c, 80, 250, 560, 380, 14); c.stroke();
    if (flash) glow(c, 360, 430, 190, 'rgba(160,230,255,ALPHA)'.replace('ALPHA', 0.5));
    c.fillStyle = flash ? 'rgba(200,245,255,0.95)' : 'rgba(110,140,180,0.22)';
    c.beginPath(); c.arc(360, 430, 42, 0, TAU); c.fill();
    c.fillStyle = 'rgba(226,235,250,0.6)';
    c.font = '700 17px InterT, system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '2px';
    c.fillText('TAP WHEN THE LIGHT COMES', 360, 300);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    // the hand, arriving after the light has gone
    const reach = smooth(seg(local, 0.62, 1.15));
    c.save();
    c.translate(556, 690 + (1 - reach) * 170);
    c.scale(0.78, 0.78);
    c.fillStyle = '#4b362e';
    rr(c, -34, -40, 68, 120, 20); c.fill();
    for (let i = 0; i < 4; i++) { rr(c, -32 + i * 17, -96, 14, 64, 7); c.fill(); }
    c.restore();
    c.fillStyle = 'rgba(226,80,63,0.9)';
    c.font = '800 44px InterT, system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(reach > 0.9 ? '0.48 s' : '—', 250, 470);
    // the two bars, awake and at 24 hours
    const bar = (y, label, w, col) => {
      c.fillStyle = 'rgba(255,255,255,0.09)';
      rr(c, 120, y, 440, 24, 12); c.fill();
      c.fillStyle = col;
      rr(c, 120, y, 440 * w, 24, 12); c.fill();
      c.fillStyle = 'rgba(226,235,250,0.7)';
      c.font = '700 18px InterT, system-ui, sans-serif';
      c.textAlign = 'left';
      c.fillText(label, 120, y - 16);
    };
    bar(760, 'REACTION — AWAKE', 0.26, 'rgba(143,214,255,0.75)');
    bar(840, 'REACTION — 24 HOURS', 0.80, 'rgba(226,80,63,0.85)');
    brain(c, 360, 1000, 0.86, t, 'disrupt');
    vignette(c, 0.62);
  }
}

// ---------------------------------------------------------------- scene 3
function scene3(t) {
  const u = t - SC[2];
  const L = SC[3] - SC[2];
  if (u < L * 0.34) {
    const flicker = u > 0.6;
    const shadowA = u > 1.7 && u < 2.9 ? 1 : clamp(1 - Math.abs(u - 1.7) * 6, 0, 1) * 0.0;
    hallway(c, t, {
      flicker,
      shadow: u > 1.5 ? (u < 3.0 ? 0.9 : 0) : 0,
      shadowX: Math.sin(u * 2) * 6,
      stretch: u > 2.9 ? 6 : 0,
    });
    if (shadowA > 0) hallway(c, t, { shadow: shadowA, shadowX: 0 });
  } else if (u < L * 0.55) {
    // the wall clock spins, the corridor bends
    hallway(c, t, { stretch: 16, flicker: false, vx: Math.sin(u * 3) * 18 });
    c.save();
    c.translate(360, 520);
    c.rotate(Math.sin(u) * 0.05);
    c.fillStyle = 'rgba(8,10,18,0.94)';
    c.beginPath(); c.arc(0, 0, 120, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(226,235,250,0.35)';
    c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 118, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      c.strokeStyle = 'rgba(226,235,250,0.5)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 100, Math.sin(a) * 100);
      c.lineTo(Math.cos(a) * 110, Math.sin(a) * 110);
      c.stroke();
    }
    // hands, spinning far too fast
    const ma = u * 11, ha = u * 3.4;
    c.strokeStyle = 'rgba(242,203,122,0.9)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ma) * 62, Math.sin(ma) * 62); c.stroke();
    c.strokeStyle = 'rgba(244,236,221,0.95)'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ha) * 42, Math.sin(ha) * 42); c.stroke();
    c.restore();
  } else if (u < L * 0.79) {
    mirrorShot(c, t, { lag: 0.22 });
  } else {
    // snap zoom into the eye, red and vibrating
    nightBG(c, 0.4);
    const z = 1.25 + 0.35 * smooth(seg(u, L * 0.79, L));
    eyeMacro(c, 360, 500, 250 * z, {
      look: Math.sin(u * 7) * 0.2,
      red: 1,
      close: 0.08,
      iy: Math.sin(u * 13) * 2,
      dilate: 0.16,
    });
    c.fillStyle = `rgba(0,0,0,${0.12 + 0.08 * Math.sin(u * 22)})`;
    c.fillRect(0, 0, W, H);
    vignette(c, 0.72);
  }
}

// ---------------------------------------------------------------- scene 4
function scene4(t) {
  const u = t - SC[3];
  const L = SC[4] - SC[3];
  if (u < L * 0.30) {
    copiesRoom(c, t, { turn: smooth(seg(u, 1.6, 2.8)) });
  } else if (u < L * 0.58) {
    copiesRoom(c, t, { turn: 1 });
  } else if (u < L * 0.80) {
    handsShot(c, t, { lift: smooth(seg(u, L * 0.58, L * 0.74)) });
  } else {
    nightBG(c, 0.6);
    brain(c, 360, 520, 2.0, t, 'chaos');
    // the room loses its geometry around it
    c.strokeStyle = 'rgba(143,214,255,0.10)';
    c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + u * 0.5;
      c.beginPath();
      c.moveTo(360 + Math.cos(a) * 200, 520 + Math.sin(a) * 200);
      c.lineTo(360 + Math.cos(a + 0.4) * 600, 520 + Math.sin(a + 0.4) * 600);
      c.stroke();
    }
    vignette(c, 0.66);
  }
}

// ---------------------------------------------------------------- scene 5
function standRoom(c, t, o = {}) {
  nightBG(c, 0.6);
  // room corner
  c.strokeStyle = 'rgba(120,140,190,0.10)';
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 240); c.lineTo(720, 210); c.stroke();
  c.beginPath(); c.moveTo(0, 210); c.lineTo(140, 1280); c.stroke();
  c.beginPath(); c.moveTo(720, 180); c.lineTo(640, 1280); c.stroke();
  c.fillStyle = '#06070d';
  c.fillRect(0, 1010, W, 270);
  figure(c, 360, 1010, 470, {
    pose: 'stand', lean: o.lean || 0, eyes: 0.7, eyeCol: 'rgba(255,232,190,0.9)',
    rim: 'rgba(150,180,235,0.3)', col: '#05060b', alpha: 1,
  });
  if (o.eyeClose > 0.01) {
    // the eyelids come down over the scene, soft at the edge
    const k = o.eyeClose;
    const top = c.createLinearGradient(0, 0, 0, 420 * k);
    top.addColorStop(0, 'rgba(0,0,0,0.97)');
    top.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = top; c.fillRect(0, 0, W, 420 * k);
    const bot = c.createLinearGradient(0, H, 0, H - 380 * k);
    bot.addColorStop(0, 'rgba(0,0,0,0.97)');
    bot.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = bot; c.fillRect(0, H - 380 * k, W, 380 * k);
  }
  vignette(c, 0.64);
}

function scene5(t) {
  const u = t - SC[4];
  const L = SC[5] - SC[4];
  const freezeAt = L * 0.40;
  if (u < freezeAt) {
    standRoom(c, t, { eyeClose: smooth(seg(u, freezeAt - 1.1, freezeAt)) });
  } else if (u < freezeAt + 0.75) {
    // frozen: the same frame, desaturated and dust-hung, no movement at all
    standRoom(c, freezeAt, { eyeClose: 1 });
    c.fillStyle = 'rgba(120,170,235,0.10)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const x = hash(i * 3.3) * W, y = hash(i * 7.1) * H;
      c.fillStyle = 'rgba(200,220,255,0.35)';
      c.fillRect(x, y, 2, 2);
    }
  } else if (u < freezeAt + 1.35) {
    // blackout: nothing but the inner ring of an eye and a timer
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    glow(c, 360, 560, 320, 'rgba(120,160,220,ALPHA)'.replace('ALPHA', 0.08));
    c.strokeStyle = 'rgba(143,214,255,0.12)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(360, 560, 210, 0, TAU); c.stroke();
  } else {
    // snap awake: a white frame, then the room comes back wrong
    const k = u - (freezeAt + 1.35);
    c.fillStyle = `rgba(255,255,255,${Math.max(0, 0.5 - k * 2)})`;
    standRoom(c, t, { lean: 0.25 * Math.exp(-k * 3) });
    if (k < 0.12) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, 0, W, H); }
    // the brain slipping into sleep-like waves
    brain(c, 590, 300, 0.7, t, 'sleep');
  }
  vignette(c, 0.66);
}

// ---------------------------------------------------------------- scene 6
function scene6(t) {
  const u = t - SC[5];
  const back = smooth(seg(u, 1.4, 3.4));
  c.save();
  // the camera walks back through the door: the room shrinks into the frame
  const k = 1 - 0.16 * back;
  c.translate(W / 2, H * 0.52);
  c.scale(k, k);
  c.translate(-W / 2, -H * 0.52);
  bedroom(c, t, {
    u: 3.4, turnAt: 9, clock: '03:33',
    glitch: 0,
  });
  // the eyes close on the same frame that opened the film
  if (u > 1.1) {
    c.fillStyle = '#000';
    const lid = smooth(seg(u, 2.4, 4.2)) * 240;
    c.fillRect(0, 0, W, lid);
    c.fillRect(0, H - lid * 0.9, W, lid * 0.9);
  }
  c.restore();
  // the door closes over everything
  if (u > 3.9) {
    const d = smooth(seg(u, 3.9, 4.9));
    c.fillStyle = '#020308';
    c.fillRect(0, 0, W * (0.52 * d), H);
    c.fillRect(W - W * 0.52 * d, 0, W * 0.52 * d, H);
  }
  if (u > 4.9) {
    const d = smooth(seg(u, 4.9, 5.4));
    c.fillStyle = '#020308';
    c.fillRect(0, 0, W, H * d);
    c.fillRect(0, H - H * d, W, H * d);
    // the clock, alone in the dark
    if (d > 0.98) {
      glow(c, 360, 420, 260, 'rgba(242,203,122,ALPHA)'.replace('ALPHA', 0.12));
      clockDigital(c, 360, 420, 210, '03:33', { glow: 0.7, alpha: 0.95 });
    }
  }
}

// ---------------------------------------------------------------- text layer
function drawCaptions(t) {
  const c = tctx;
  const cap = CAPS.find(k => t >= k.t && t < k.e);
  if (!cap) return;
  const aIn = clamp((t - cap.t) / 0.14, 0, 1);
  const aOut = clamp((cap.e - t) / 0.18, 0, 1);
  const a = Math.min(aIn, aOut);
  const sc = c.createLinearGradient(0, H - 320, 0, H);
  sc.addColorStop(0, 'rgba(2,3,8,0)');
  sc.addColorStop(0.55, `rgba(2,3,8,${0.38 * a})`);
  sc.addColorStop(1, `rgba(2,3,8,${0.55 * a})`);
  c.fillStyle = sc; c.fillRect(0, H - 320, W, 320);
  c.save();
  c.globalAlpha = a;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = '800 33px InterT, system-ui, sans-serif';
  c.lineJoin = 'round';
  c.lineWidth = 8;
  c.strokeStyle = 'rgba(3,4,10,0.82)';
  c.fillStyle = '#fdf8ee';
  c.shadowColor = 'rgba(0,0,0,0.9)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 3;
  const lines = wrapText(c, cap.text, 630);
  let y = H - 120 - (lines.length - 1) * 42 - (1 - smooth(aIn)) * 10;
  for (const ln of lines) {
    c.strokeText(ln, W / 2, y);
    c.fillText(ln, W / 2, y);
    y += 42;
  }
  c.restore();
}

function wrapText(c, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawCards(t) {
  const c = tctx;
  c.clearRect(0, 0, W, H);
  for (const card of CARDS) {
    if (t < card.a || t >= card.b) continue;
    const inA = clamp((t - card.a) / 0.32, 0, 1);
    const outA = clamp((card.b - t) / 0.3, 0, 1);
    const a = Math.min(inA, outA);
    const rise = (1 - smooth(inA)) * 20;
    c.save();
    c.globalAlpha = a;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const top = card.hook ? (card.a > 40 ? 800 : card.a > 10 ? 690 : 820) : 150;
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(242,203,122,0.85)';
    c.fillRect(W / 2 - 26, top + rise, 52, 3);
    const big = card.hook ? 62 : 58;
    c.font = `800 ${big}px InterT, system-ui, sans-serif`;
    c.shadowColor = 'rgba(0,0,0,0.85)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 5;
    c.fillStyle = '#fdf8ee';
    const wrapped = [];
    for (const seg0 of String(card.t).split('\n')) wrapped.push(...wrapText(c, seg0, 600));
    let y = top + 72 + rise;
    for (const ln of wrapped) { c.fillText(ln, W / 2, y); y += big + 6; }
    c.font = '700 24px InterT, system-ui, sans-serif';
    c.fillStyle = 'rgba(222,232,250,0.78)';
    c.shadowBlur = 18;
    c.fillText(card.s, W / 2, y + 14);
    c.restore();
  }
}

// the awake counter in the corner, always one scene ahead of the story
function drawHUD(t) {
  const c = tctx;
  let hours = '00:00', label = 'AWAKE';
  if (t >= SC[4]) { hours = '84:00'; }
  else if (t >= SC[3]) { hours = '72:00'; }
  else if (t >= SC[2]) { hours = '48:00'; }
  else if (t >= SC[1]) { hours = '24:00'; }
  if (t > SC[5] + 1.2) { hours = '03:33'; label = 'CLOCK'; }
  const a = t < 0.1 ? t * 10 : 1;
  c.save();
  c.globalAlpha = 0.84 * a;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = '700 15px InterT, system-ui, sans-serif';
  c.fillStyle = 'rgba(150,170,210,0.9)';
  if ('letterSpacing' in c) c.letterSpacing = '2px';
  c.fillText(label, 34, 52);
  c.font = '800 28px InterT, system-ui, sans-serif';
  c.fillStyle = 'rgba(242,203,122,0.95)';
  c.fillText(hours, 34, 82);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  // a thin line that fills as the hours pass
  const p = clamp(t / DURATION, 0, 1);
  c.fillStyle = 'rgba(150,170,210,0.18)';
  c.fillRect(34, 100, 132, 2);
  c.fillStyle = 'rgba(242,203,122,0.55)';
  c.fillRect(34, 100, 132 * p, 2);
  c.restore();
}

// ---------------------------------------------------------------- timeline
// Each scene is cut into shots; every cut lands with a short punch so the film
// moves like a camera rather than a slideshow.
const SUB = [
  [0, 3.3],
  [0.30, 0.63],
  [0.34, 0.55, 0.79],
  [0.30, 0.58, 0.80],
  [0.40, 0.475, 0.511],
  [1.4],
];
function cutList() {
  const out = [0];
  SC.slice(1).forEach((s, i) => {
    out.push(s);
    const L = (SC[i + 1] ?? DURATION) - s;
    for (const f of SUB[i] || []) out.push(s + f * L);
  });
  out.push(DURATION);
  return out.sort((a, b) => a - b);
}
const CUTS = cutList();

function camAt(t) {
  let i = 0;
  for (let k = 0; k < CUTS.length; k++) if (t >= CUTS[k]) i = k;
  const a = CUTS[i], b = i + 1 < CUTS.length ? CUTS[i + 1] : DURATION;
  const u = clamp((t - a) / Math.max(0.001, b - a), 0, 1);
  const push = 1 + 0.028 * smooth(u);
  const punch = 1 + 0.040 * Math.exp(-(t - a) * 7);
  const shake = t > SC[4] && t < SC[4] + 1.2 ? Math.sin(t * 90) * 2 : 0;
  return [push * punch, Math.sin(t * 0.2) * 4 + shake, Math.cos(t * 0.24) * 3];
}

function renderAt(t) {
  ctx.clearRect(0, 0, W, H);
  const [k, dx, dy] = camAt(t);
  ctx.save();
  ctx.translate(W / 2 + dx, H / 2 + dy);
  ctx.scale(k, k);
  ctx.translate(-W / 2, -H / 2);
  if (t < SC[1]) scene1(t);
  else if (t < SC[2]) scene2(t);
  else if (t < SC[3]) scene3(t);
  else if (t < SC[4]) scene4(t);
  else if (t < SC[5]) scene5(t);
  else scene6(t);
  ctx.restore();
  drawHUD(t);
  drawCards(t);
  drawCaptions(t);
  return true;
}

window.DURATION = DURATION;
window.renderAt = renderAt;

window.ready = (async () => {
  try {
    await document.fonts.load('800 62px InterT');
    await document.fonts.load('700 27px InterT');
    await document.fonts.load('700 19px InterT');
  } catch (e) { }
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  renderAt(1.1);
  return true;
})();

const qs = new URLSearchParams(location.search);
if (qs.has('t')) window.ready.then(() => renderAt(parseFloat(qs.get('t'))));
else if (!qs.has('render')) {
  const fit = () => {
    const k = Math.min(window.innerWidth / W, window.innerHeight / H);
    document.getElementById('stage').style.transform = `scale(${k})`;
  };
  window.addEventListener('resize', fit); fit();
  const t0 = performance.now();
  const loop = () => {
    renderAt(((performance.now() - t0) / 1000) % DURATION);
    requestAnimationFrame(loop);
  };
  window.ready.then(loop);
}
