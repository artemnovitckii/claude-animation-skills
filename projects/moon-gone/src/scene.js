// WHAT IF THE MOON DISAPPEARED OVERNIGHT? — 9:16, 58 s, five scenes, English VO.
// Everything is drawn in code on a 720x1280 canvas (upscaled to 1080x1920 at encode),
// then a text layer draws the short on-screen cards. window.renderAt(t) is deterministic.
const W = 720, H = 1280;
const sceneCanvas = document.getElementById('gl');
sceneCanvas.width = W; sceneCanvas.height = H;
const ctx = sceneCanvas.getContext('2d');
const textCanvas = document.getElementById('text');
textCanvas.width = W; textCanvas.height = H;
const tctx = textCanvas.getContext('2d');

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function rr(c, x, y, w, h, r = 0) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// ---------------------------------------------------------------- stars / space
const STARS = (() => {
  const r = mulberry32(11), out = [];
  for (let i = 0; i < 300; i++) {
    out.push({ x: r() * W, y: r() * H, r: 0.4 + r() * 1.5, a: 0.22 + r() * 0.68, p: r() * TAU, s: 0.35 + r() * 1.5 });
  }
  return out;
})();
const SPARK = [[92, 180, 1.1], [610, 300, 0.9], [520, 860, 0.8], [150, 1010, 0.7], [430, 120, 1.0]];

function drawStars(c, t, alpha = 1, yMax = H) {
  for (const s of STARS) {
    if (s.y > yMax) continue;
    const tw = 0.72 + 0.28 * Math.sin(t * s.s + s.p);
    c.fillStyle = `rgba(236,242,255,${s.a * alpha * tw})`;
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill();
  }
  for (const [x, y, k] of SPARK) {
    if (y > yMax) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.4 + x);
    c.strokeStyle = `rgba(200,222,255,${0.4 * alpha * tw * k})`;
    c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(x - 9 * k, y); c.lineTo(x + 9 * k, y); c.moveTo(x, y - 9 * k); c.lineTo(x, y + 9 * k); c.stroke();
  }
}

function spaceBG(c, t, o = {}) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, o.top || '#05081a');
  g.addColorStop(0.55, o.mid || '#0a0e28');
  g.addColorStop(1, o.bot || '#03040d');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [x, y, r, col] of (o.glow || [])) {
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (o.stars !== false) drawStars(c, t, o.starAlpha ?? 1);
}

// ---------------------------------------------------------------- moon
// The near side, laid out like the real one: the Oceanus Procellarum plain on the left,
// Imbrium above it, then Serenitatis, Tranquillitatis, Crisium and the southern maria.
const MARIA = [
  { x: -0.56, y: -0.06, r: 0.40 },
  { x: -0.32, y: -0.36, r: 0.26 },
  { x: -0.04, y: -0.28, r: 0.17 },
  { x: 0.16, y: -0.02, r: 0.19 },
  { x: 0.42, y: -0.30, r: 0.11 },
  { x: 0.34, y: 0.10, r: 0.13 },
  { x: -0.20, y: 0.34, r: 0.18 },
  { x: -0.44, y: 0.26, r: 0.11 },
  { x: 0.56, y: -0.08, r: 0.08 },
  { x: 0.42, y: 0.40, r: 0.09 },
  { x: 0.16, y: 0.74, r: 0.11 },
];

const moonLayer = document.createElement('canvas');
const mlCtx = moonLayer.getContext('2d');

// the young craters, the ones with ejecta rays that make the Moon read as the Moon
const RAYS = [
  { x: 0.03, y: 0.43, r: 0.044, n: 30, len: 0.62, k: 0.8 },
  { x: -0.17, y: -0.01, r: 0.040, n: 18, len: 0.40, k: 0.75 },
  { x: -0.33, y: -0.16, r: 0.026, n: 10, len: 0.26, k: 0.6 },
  { x: 0.31, y: -0.36, r: 0.020, n: 8, len: 0.20, k: 0.5 },
];

function drawMoon(c, x, y, R, o = {}) {
  const alpha = o.alpha ?? 1;
  const lit = o.lit ?? 1;
  if (alpha <= 0.002) return;
  c.save();
  c.globalAlpha *= alpha;
  if (o.glow) {
    const g = c.createRadialGradient(x, y, R * 0.9, x, y, R * 2.0);
    g.addColorStop(0, `rgba(206,224,255,${0.26 * o.glow})`);
    g.addColorStop(0.4, `rgba(150,180,255,${0.1 * o.glow})`);
    g.addColorStop(1, 'rgba(110,140,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 2.0, 0, TAU); c.fill();
  }
  c.save();
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
  const base = c.createRadialGradient(x + R * 0.4, y - R * 0.42, R * 0.08, x, y, R * 1.15);
  base.addColorStop(0, '#efe9d9');
  base.addColorStop(0.45, '#d3ccba');
  base.addColorStop(1, '#b0a897');
  c.fillStyle = base; c.fillRect(x - R, y - R, R * 2, R * 2);
  // --- maria: composited offscreen and blurred once, so the plains merge into one
  // dark surface with soft edges instead of a stack of overlapping stickers ---
  const OS = Math.ceil(R * 2.2);
  if (moonLayer.width !== OS) { moonLayer.width = OS; moonLayer.height = OS; }
  mlCtx.clearRect(0, 0, OS, OS);
  mlCtx.save();
  mlCtx.translate(OS / 2, OS / 2);
  mlCtx.beginPath(); mlCtx.arc(0, 0, R * 0.999, 0, TAU); mlCtx.clip();
  mlCtx.fillStyle = 'rgb(86,88,99)';
  for (let i = 0; i < MARIA.length; i++) {
    const m = MARIA[i], mr0 = m.r * R;
    mlCtx.beginPath();
    for (let k = 0; k <= 18; k++) {
      const ang = (k / 18) * TAU;
      const wob = 0.80 + 0.20 * hash(i * 21 + k * 4.13)
        + 0.12 * Math.sin(ang * 3 + i * 1.7) + 0.07 * Math.sin(ang * 5 + i * 2.9);
      const rot = i * 0.7, ca = Math.cos(rot), sa = Math.sin(rot);
      const ux = Math.cos(ang) * mr0 * wob * 1.18, uy = Math.sin(ang) * mr0 * wob * 0.86;
      const px = m.x * R + ux * ca - uy * sa;
      const py = m.y * R + ux * sa + uy * ca;
      k ? mlCtx.lineTo(px, py) : mlCtx.moveTo(px, py);
    }
    mlCtx.closePath(); mlCtx.fill();
  }
  mlCtx.restore();
  c.save();
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
  const disc = c.globalAlpha;
  c.filter = `blur(${Math.max(1.2, R * 0.018)}px)`;
  c.globalAlpha = disc * 0.66;
  c.drawImage(moonLayer, x - OS / 2, y - OS / 2);
  c.filter = 'none';
  c.globalAlpha = disc;
  // basalt mottling on top, so a plain is not a flat tone
  for (let i = 0; i < 26; i++) {
    const m = MARIA[i % MARIA.length];
    const a2 = hash(i * 13.3) * TAU, rad2 = hash(i * 7.1) * 0.7;
    const ex = x + m.x * R + Math.cos(a2) * rad2 * m.r * R * 0.7;
    const ey = y + m.y * R + Math.sin(a2) * rad2 * m.r * R * 0.6;
    const er = m.r * R * (0.12 + hash(i * 3.3) * 0.28);
    c.fillStyle = hash(i * 5.3) > 0.5 ? 'rgba(92,95,105,0.10)' : 'rgba(158,159,164,0.07)';
    c.beginPath(); c.ellipse(ex, ey, er, er * 0.72, a2, 0, TAU); c.fill();
  }
  // wrinkle ridges: the low dorsa that cross the maria
  for (let i = 0; i < 16; i++) {
    const m = MARIA[i % MARIA.length];
    const cx0 = x + m.x * R, cy0 = y + m.y * R;
    const a0 = hash(i * 4.7) * TAU, rr = m.r * R * (0.25 + hash(i * 2.9) * 0.55);
    c.strokeStyle = `rgba(214,214,214,${0.05 + hash(i * 6.1) * 0.05})`;
    c.lineWidth = 1.6 + hash(i * 8.3) * 1.4;
    c.beginPath();
    c.arc(cx0 + (hash(i * 1.9) - 0.5) * m.r * R, cy0 + (hash(i * 3.1) - 0.5) * m.r * R,
      rr, a0, a0 + 0.8 + hash(i) * 1.2);
    c.stroke();
  }
  c.restore();
  // regolith grain, fine and sparse
  for (let i = 0; i < 340; i++) {
    const px = x + (hash(i * 1.3) - 0.5) * R * 2;
    const py = y + (hash(i * 3.7) - 0.5) * R * 2;
    const dx = px - x, dy = py - y;
    if (dx * dx + dy * dy > R * R * 0.99) continue;
    const bright = hash(i * 9.1) > 0.52;
    c.fillStyle = bright ? `rgba(255,253,244,${0.04 + hash(i * 2.1) * 0.10})` : `rgba(96,94,88,${0.03 + hash(i * 4.4) * 0.08})`;
    c.fillRect(px, py, 0.7 + hash(i * 6.2) * 1.5, 0.7 + hash(i * 5.5) * 1.3);
  }
  // --- craters: every one a bowl with a lit rim and a shadow inside, light from upper right ---
  const LW = -0.66;                       // direction the sunlight comes from
  for (let i = 0; i < 210; i++) {
    const a = hash(i * 1.7) * TAU;
    const rad = Math.sqrt(hash(i * 2.9)) * 0.98;
    const crR = R * (0.006 + Math.pow(hash(i * 4.3), 2.6) * 0.048);
    const cx = x + Math.cos(a) * rad * R, cy = y + Math.sin(a) * rad * R;
    const la = LW + (hash(i * 2.2) - 0.5) * 0.5;
    // the bowl, slightly darker than the ground it sits in
    c.fillStyle = `rgba(96,94,88,${0.06 + hash(i * 6.1) * 0.10})`;
    c.beginPath(); c.arc(cx, cy, crR * 0.95, 0, TAU); c.fill();
    // the far wall, away from the Sun, falls into shadow on the upper-right
    c.strokeStyle = `rgba(48,46,42,${0.07 + hash(i * 3.1) * 0.12})`;
    c.lineWidth = Math.max(0.5, crR * 0.34);
    c.beginPath(); c.arc(cx, cy, crR * 0.84, la - 1.15, la + 1.15); c.stroke();
    // the near wall, facing the Sun, lights up on the lower-left
    c.strokeStyle = `rgba(255,252,242,${0.07 + hash(i * 8.7) * 0.14})`;
    c.lineWidth = Math.max(0.5, crR * 0.30);
    c.beginPath(); c.arc(cx, cy, crR * 0.86, la + Math.PI - 1.15, la + Math.PI + 1.15); c.stroke();
    if (crR > R * 0.020) {
      // a bright ejecta blanket, and a peak in the middle of the big ones
      const eg = c.createRadialGradient(cx, cy, crR * 0.9, cx, cy, crR * 2.0);
      eg.addColorStop(0, 'rgba(255,250,238,0.10)');
      eg.addColorStop(1, 'rgba(255,250,238,0)');
      c.fillStyle = eg;
      c.beginPath(); c.arc(cx, cy, crR * 2.0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,252,244,0.22)';
      c.beginPath(); c.arc(cx + Math.cos(la + Math.PI) * crR * 0.12, cy + Math.sin(la + Math.PI) * crR * 0.12, crR * 0.14, 0, TAU); c.fill();
    }
  }
  // --- the ray craters: bright young scars with ejecta streaking across the highlands ---
  for (const ry of RAYS) {
    const rcx = x + ry.x * R, rcy = y + ry.y * R, rr = ry.r * R;
    for (let i = 0; i < ry.n; i++) {
      const a = (i / ry.n) * TAU + hash(i * 3.7) * 0.25;
      const l = R * ry.len * (0.28 + hash(i * 5.3 + 1) * 0.72);
      const g2 = c.createLinearGradient(rcx, rcy, rcx + Math.cos(a) * l, rcy + Math.sin(a) * l);
      g2.addColorStop(0, `rgba(255,252,242,${0.20 * ry.k})`);
      g2.addColorStop(0.5, `rgba(255,252,242,${0.06 * ry.k})`);
      g2.addColorStop(1, 'rgba(255,252,242,0)');
      c.strokeStyle = g2;
      c.lineWidth = 1 + hash(i * 2.1) * 2.4;
      c.beginPath(); c.moveTo(rcx, rcy); c.lineTo(rcx + Math.cos(a) * l, rcy + Math.sin(a) * l); c.stroke();
    }
    c.fillStyle = `rgba(255,253,246,${0.5 * ry.k})`;
    c.beginPath(); c.arc(rcx, rcy, rr, 0, TAU); c.fill();
    c.strokeStyle = `rgba(60,58,54,${0.22 * ry.k})`;
    c.lineWidth = Math.max(0.8, rr * 0.3);
    c.beginPath(); c.arc(rcx, rcy, rr * 0.9, LW + Math.PI - 1.2, LW + Math.PI + 1.2); c.stroke();
  }

  // the rim falls into shadow all the way round the disc
  const limbDark = c.createRadialGradient(x - R * 0.08, y - R * 0.1, R * 0.52, x, y, R);
  limbDark.addColorStop(0, 'rgba(58,54,46,0)');
  limbDark.addColorStop(1, 'rgba(46,42,36,0.42)');
  c.fillStyle = limbDark; c.fillRect(x - R, y - R, R * 2, R * 2);

  const sh = c.createLinearGradient(x - R, y - R * 0.3, x + R * 0.5, y + R * 0.3);
  sh.addColorStop(0, `rgba(4,7,18,${0.84 * (1.05 - lit)})`);
  sh.addColorStop(0.42, `rgba(4,7,18,${0.16 * (1.05 - lit)})`);
  sh.addColorStop(0.75, 'rgba(4,7,18,0)');
  c.fillStyle = sh; c.fillRect(x - R, y - R, R * 2, R * 2);
  c.restore();
  c.strokeStyle = 'rgba(232,240,255,0.28)';
  c.lineWidth = 1.2;
  c.beginPath(); c.arc(x, y, R - 0.6, 0, TAU); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- earth
const RAD = Math.PI / 180;

// Orthographic projection: a lat/lon on the globe becomes a point on the disc, so the
// continents bend and foreshorten towards the limb instead of sliding across it flat.
function projPt(lat, lon, spin, tilt) {
  const la = lat * RAD, lo = lon * RAD + spin;
  const cl = Math.cos(la);
  let ux = cl * Math.sin(lo), uy = Math.sin(la), uz = cl * Math.cos(lo);
  if (uz < 0.05) {
    const k = 0.99875 / Math.max(1e-4, Math.hypot(ux, uy));
    ux *= k; uy *= k;
  }
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  return [ux * ct - uy * st, -(ux * st + uy * ct)];
}

const LAND = [
  { c: '#2f6b47', p: [[71, -158], [72, -118], [62, -78], [47, -58], [31, -79], [25, -97], [18, -95], [21, -107], [33, -118], [51, -128], [61, -146]] },
  { c: '#2c6a44', p: [[12, -72], [9, -60], [1, -50], [-8, -35], [-23, -41], [-35, -54], [-53, -70], [-43, -75], [-20, -70], [-4, -80]] },
  { c: '#5f6a35', p: [[36, -6], [33, 10], [30, 32], [12, 44], [1, 42], [-12, 40], [-26, 32], [-34, 19], [-22, 14], [-6, 10], [5, 0], [14, -16], [25, -13]] },
  { c: '#2d6644', p: [[71, 9], [69, 40], [56, 41], [46, 30], [40, 26], [36, 14], [44, 2], [51, -4], [59, 4], [65, -2]] },
  { c: '#4f6e3c', p: [[73, 58], [73, 140], [61, 162], [48, 141], [41, 130], [29, 120], [21, 110], [9, 104], [7, 78], [22, 68], [31, 60], [43, 44], [56, 40], [66, 40]] },
  { c: '#6a6a38', p: [[-11, 132], [-18, 146], [-28, 153], [-38, 146], [-34, 116], [-22, 114]] },
  { c: '#2e6a46', p: [[83, -40], [79, -20], [68, -24], [60, -44], [70, -57], [79, -61]] },
  { c: '#2f6b47', p: [[-13, 48], [-20, 50], [-25, 46], [-19, 43]] },
  { c: '#316c46', p: [[31, 130], [36, 140], [34, 141], [30, 132]] },
  { c: '#2f6b47', p: [[59, -3], [55, -6], [51, -4], [53, 0]] },
];

// dust, steppe and desert: patches of another colour so the land is not one flat green
const DUST = [
  { c: 'rgba(152,126,74,0.55)', p: [[30, -4], [30, 10], [22, 32], [14, 38], [12, 24], [18, 6]] },
  { c: 'rgba(162,134,80,0.5)', p: [[43, 55], [40, 80], [32, 96], [28, 80], [32, 60]] },
  { c: 'rgba(148,122,74,0.45)', p: [[-24, 130], [-27, 142], [-32, 140], [-28, 126]] },
  { c: 'rgba(152,132,88,0.4)', p: [[38, -110], [36, -98], [28, -104], [30, -115]] },
];

// cloud bands, in lat/lon, so they wrap with the planet
const CLOUDS = (() => {
  const r = mulberry32(31), a = [];
  for (const lat of [62, 46, 22, -2, -26, -50, -64]) {
    const n = 4 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      a.push({ lat: lat + (r() - 0.5) * 10, lon: r() * 360, w: 10 + r() * 30, a: 0.1 + r() * 0.18 });
    }
  }
  return a;
})();

// a polar cap with an irregular edge, drawn along a projected parallel
function polarCap(c, x, y, R, spin, tilt, capLat, north, alpha) {
  if (alpha <= 0.02) return;
  c.save();
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
  const side = north ? -1 : 1;
  c.beginPath();
  c.moveTo(x - R, y + side * R);
  for (let lon = -94; lon <= 94; lon += 3) {
    const lat = capLat + (north ? 1 : -1) * (2.4 * Math.sin(lon * 0.06 + 0.7) + 1.5 * Math.sin(lon * 0.17 + 2.1));
    const q = projPt(clamp(lat, -89, 89), lon, spin, tilt);
    c.lineTo(x + q[0] * R, y + q[1] * R);
  }
  c.lineTo(x + R, y + side * R);
  c.closePath();
  const g = c.createLinearGradient(0, y + side * R, 0, y + side * R * 0.28);
  g.addColorStop(0, `rgba(246,251,255,${0.95 * alpha})`);
  g.addColorStop(0.62, `rgba(224,239,252,${0.72 * alpha})`);
  g.addColorStop(1, 'rgba(212,231,248,0)');
  c.fillStyle = g;
  c.fill();
  c.restore();
}

function closedCurve(c, pts, cx, cy, sx, sy) {
  const p = pts.map(([u, v]) => [cx + u * sx, cy + v * sy]);
  const n = p.length;
  c.beginPath();
  const mx = (p[0][0] + p[n - 1][0]) / 2, my = (p[0][1] + p[n - 1][1]) / 2;
  c.moveTo(mx, my);
  for (let i = 0; i < n; i++) {
    const cur = p[i], nxt = p[(i + 1) % n];
    c.quadraticCurveTo(cur[0], cur[1], (cur[0] + nxt[0]) / 2, (cur[1] + nxt[1]) / 2);
  }
  c.closePath();
}

function drawEarth(c, x, y, R, t, o = {}) {
  const spin = o.spin ?? 0;
  const tilt = o.tilt ?? 0;
  const lit = o.lit ?? 1;
  const ice = o.ice ?? 1;
  const night = o.night ?? 0.9;
  const cloudPhase = o.cloud ?? spin;
  // atmosphere bloom
  const halo = c.createRadialGradient(x, y, R * 0.97, x, y, R * 1.13);
  halo.addColorStop(0, 'rgba(96,176,255,0.22)');
  halo.addColorStop(0.55, 'rgba(70,140,255,0.07)');
  halo.addColorStop(1, 'rgba(60,120,255,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(x, y, R * 1.13, 0, TAU); c.fill();

  c.save();
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip();
  const og = c.createRadialGradient(x + R * 0.34, y - R * 0.36, R * 0.1, x, y, R * 1.12);
  og.addColorStop(0, '#2a76b4');
  og.addColorStop(0.52, '#0d3d6d');
  og.addColorStop(1, '#061d33');
  c.fillStyle = og; c.fillRect(x - R, y - R, R * 2, R * 2);
  // a broad sheen on the lit ocean: water is not a flat gradient
  const sheen = c.createRadialGradient(x + R * 0.26, y - R * 0.3, 0, x + R * 0.26, y - R * 0.3, R * 0.86);
  sheen.addColorStop(0, 'rgba(176,220,255,0.16)');
  sheen.addColorStop(1, 'rgba(176,220,255,0)');
  c.fillStyle = sheen; c.fillRect(x - R, y - R, R * 2, R * 2);

  // continents: projected, foreshortened at the limb, with a thin coastal light
  const poly = (pts) => {
    const sp = pts.map(([lat, lon]) => {
      const q = projPt(lat, lon, spin, tilt);
      return [x + q[0] * R, y + q[1] * R];
    });
    const n = sp.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(sp[n - 1], sp[0]);
    c.beginPath();
    c.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const cur = sp[i], nxt = sp[(i + 1) % n];
      const m = mid(cur, nxt);
      c.quadraticCurveTo(cur[0], cur[1], m[0], m[1]);
    }
    c.closePath();
  };
  for (const l of LAND) {
    poly(l.p);
    c.fillStyle = l.c; c.fill();
    c.strokeStyle = 'rgba(232,246,255,0.16)';
    c.lineWidth = 1.1;
    c.stroke();
  }
  for (const l of DUST) {
    poly(l.p);
    c.fillStyle = l.c; c.fill();
  }

  // polar caps, along a real parallel of latitude, with an irregular edge
  const capA = clamp(ice, 0, 1.3);
  polarCap(c, x, y, R, spin, tilt, 90 - 26 * capA, true, capA);
  polarCap(c, x, y, R, spin, tilt, -(90 - 24 * capA), false, capA);

  // cloud bands: puffs that shrink and bunch up towards the limb like real weather
  c.filter = 'blur(2.6px)';
  for (const cl of CLOUDS) {
    const lonShift = ((cl.lon + spin / RAD + 540) % 360) - 180;
    if (Math.abs(lonShift) > 84) continue;
    const a0 = projPt(cl.lat, cl.lon - cl.w / 2, spin, tilt);
    const a1 = projPt(cl.lat, cl.lon + cl.w / 2, spin, tilt);
    const cx = x + (a0[0] + a1[0]) / 2 * R;
    const cy = y + (a0[1] + a1[1]) / 2 * R;
    const rx = Math.hypot(a0[0] - a1[0], a0[1] - a1[1]) / 2 * R;
    const ry = Math.max(1.6, rx * 0.26);
    c.fillStyle = `rgba(255,255,255,${cl.a * 0.85})`;
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,255,255,${cl.a * 0.5})`;
    c.beginPath(); c.ellipse(cx - rx * 0.28, cy - ry * 0.22, rx * 0.72, ry * 0.66, 0, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,255,255,${cl.a * 0.3})`;
    c.beginPath(); c.ellipse(cx + rx * 0.3, cy + ry * 0.2, rx * 0.5, ry * 0.5, 0, 0, TAU); c.fill();
  }
  c.filter = 'none';

  // night side
  const sh = c.createLinearGradient(x - R * 1.05, y - R * 0.25, x + R * 0.45, y + R * 0.25);
  sh.addColorStop(0, `rgba(2,5,14,${0.94 * night})`);
  sh.addColorStop(0.4, `rgba(2,5,14,${0.5 * night})`);
  sh.addColorStop(0.72, 'rgba(2,5,14,0)');
  c.fillStyle = sh; c.fillRect(x - R, y - R, R * 2, R * 2);

  // city lights on the night side, only where there is land under them
  for (let i = 0; i < 30; i++) {
    const lat = -52 + hash(i * 3.1) * 104;
    const lon = -78 + hash(i * 7.7) * 156;
    const p = projPt(lat, lon, spin, tilt);
    if (p[0] > -0.08) continue;
    const near = Math.min(1, Math.abs(p[0]) * 2.4);
    const gl = 0.5 + hash(i * 1.7) * 0.5;
    c.fillStyle = `rgba(255,206,138,${(0.25 + 0.5 * near) * gl * night})`;
    c.beginPath(); c.arc(x + p[0] * R, y + p[1] * R, 0.9 + hash(i) * 1.1, 0, TAU); c.fill();
  }

  // limb: the ocean darkens and the air thickens at the edge of the disc
  const limb = c.createRadialGradient(x, y, R * 0.62, x, y, R);
  limb.addColorStop(0, 'rgba(4,12,28,0)');
  limb.addColorStop(0.82, 'rgba(4,12,28,0.14)');
  limb.addColorStop(1, 'rgba(3,9,22,0.42)');
  c.fillStyle = limb; c.fillRect(x - R, y - R, R * 2, R * 2);
  c.restore();

  c.strokeStyle = 'rgba(150,205,255,0.55)';
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(x, y, R - 0.8, 0, TAU); c.stroke();
}

// ---------------------------------------------------------------- small pieces
function pill(c, x, y, text, o = {}) {
  const size = o.size ?? 19;
  c.save();
  c.font = `800 ${size}px InterT, system-ui, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * 1.5;
  c.globalAlpha *= o.alpha ?? 1;
  rr(c, x - w / 2, y - size * 0.85, w, size * 1.7, size * 0.85);
  c.fillStyle = o.bg || 'rgba(244,206,110,0.95)';
  c.fill();
  c.fillStyle = o.fg || '#141018';
  c.fillText(text, x, y + 1);
  c.restore();
}

function drawSun(c, x, y, R, t, o = {}) {
  const rays = o.rays ?? 1;
  const bloomK = o.bloom ?? 1;
  const bloom = c.createRadialGradient(x, y, R * 0.4, x, y, R * 4.4);
  bloom.addColorStop(0, `rgba(255,250,228,${0.95 * bloomK})`);
  bloom.addColorStop(0.16, `rgba(255,214,132,${0.5 * bloomK})`);
  bloom.addColorStop(0.45, `rgba(255,166,70,${0.16 * bloomK})`);
  bloom.addColorStop(1, 'rgba(255,140,50,0)');
  c.fillStyle = bloom; c.fillRect(x - R * 4.4, y - R * 4.4, R * 8.8, R * 8.8);

  if (rays > 0) {
    c.save();
    c.translate(x, y);
    c.rotate(t * 0.04);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      const len = R * (2.5 + hash(i) * 2.4) * (0.55 + 0.45 * Math.sin(t * 0.7 + i));
      c.strokeStyle = `rgba(255,196,110,${0.028 * rays})`;
      c.lineWidth = 3 + hash(i + 9) * 7;
      c.beginPath(); c.moveTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9);
      c.lineTo(Math.cos(a) * len, Math.sin(a) * len); c.stroke();
    }
    c.restore();
  }
  const d = c.createRadialGradient(x - R * 0.22, y - R * 0.26, 0, x, y, R);
  d.addColorStop(0, '#fffdf3');
  d.addColorStop(0.55, '#ffe9a4');
  d.addColorStop(1, '#ffcb5c');
  c.fillStyle = d; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
}

function drawFir(c, x, baseY, h, col) {
  c.fillStyle = col;
  c.fillRect(x - h * 0.035, baseY - h * 0.18, h * 0.07, h * 0.18);
  for (let i = 0; i < 4; i++) {
    const top = baseY - h * (0.24 + i * 0.2);
    const w = h * (0.36 - i * 0.055);
    c.beginPath();
    c.moveTo(x, top - h * 0.26);
    c.lineTo(x - w, top + h * 0.1);
    c.lineTo(x + w, top + h * 0.1);
    c.closePath();
    c.fill();
  }
}

function drawOwl(c, x, y, s, t, blinkSeed = 0) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // body
  c.fillStyle = '#3b3229';
  c.beginPath(); c.ellipse(0, 16, 27, 36, 0, 0, TAU); c.fill();
  // wing feathers
  c.fillStyle = '#332b23';
  for (const sx of [-1, 1]) {
    c.beginPath(); c.ellipse(sx * 22, 22, 8, 24, sx * 0.2, 0, TAU); c.fill();
  }
  // head
  c.fillStyle = '#443a30';
  c.beginPath(); c.arc(0, -28, 25, 0, TAU); c.fill();
  // ear tufts
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.moveTo(sx * 8, -46); c.lineTo(sx * 22, -62); c.lineTo(sx * 21, -40);
    c.closePath(); c.fill();
  }
  // facial disk
  c.fillStyle = '#7d6851';
  for (const sx of [-1, 1]) {
    c.beginPath(); c.arc(sx * 10, -27, 15, 0, TAU); c.fill();
  }
  // eyes
  const blink = Math.sin(t * 1.7 + blinkSeed) > 0.965 ? 0.12 : 1;
  for (const sx of [-1, 1]) {
    c.fillStyle = '#f0b32c';
    c.beginPath(); c.ellipse(sx * 10, -28, 8.5, 8.5 * blink, 0, 0, TAU); c.fill();
    c.fillStyle = '#100c08';
    c.beginPath(); c.ellipse(sx * 10, -28, 4.2, 4.2 * blink, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath(); c.arc(sx * 10 - 2.6, -31, 1.7 * blink, 0, TAU); c.fill();
  }
  // beak
  c.fillStyle = '#c9a05c';
  c.beginPath(); c.moveTo(0, -22); c.lineTo(-4, -14); c.lineTo(4, -14); c.closePath(); c.fill();
  // chest marks
  c.strokeStyle = 'rgba(120,100,78,0.5)';
  c.lineWidth = 1.7;
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.arc(0, 2 + i * 9, 13 - i * 2, 0.35, Math.PI - 0.35); c.stroke();
  }
  // feather edges on the wings, and the tail
  c.strokeStyle = 'rgba(92,76,58,0.55)';
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(sx * 22, 12 + i * 10, 9, sx > 0 ? -0.4 : Math.PI - 0.9, sx > 0 ? 0.9 : Math.PI + 0.4);
      c.stroke();
    }
  }
  c.fillStyle = '#3a3129';
  c.beginPath(); c.moveTo(-10, 44); c.lineTo(0, 58); c.lineTo(10, 44); c.closePath(); c.fill();
  // talons on the branch
  c.strokeStyle = '#8a7550';
  c.lineWidth = 2.4;
  for (const sx of [-1, 1]) {
    c.beginPath(); c.moveTo(sx * 7, 48); c.quadraticCurveTo(sx * 12, 56, sx * 8, 60); c.stroke();
  }
  c.restore();
}

function drawTurtle(c, x, y, s, phase, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  const flap = Math.sin(phase) * 0.3;
  const fin = (fx, fy, ang, len) => {
    c.save(); c.translate(fx, fy); c.rotate(ang);
    c.beginPath();
    c.moveTo(0, -5); c.quadraticCurveTo(len * 0.7, -4, len, 0); c.quadraticCurveTo(len * 0.7, 4, 0, 5);
    c.closePath(); c.fill();
    c.restore();
  };
  // flippers
  c.fillStyle = '#4a443a';
  fin(4, -9, -1.5 - flap, 16);
  fin(4, 9, 1.5 + flap, 16);
  fin(-8, -8, -2.5 + flap, 12);
  fin(-8, 8, 2.5 - flap, 12);
  // shell: a carapace divided into scutes, not a wheel with spokes
  const g = c.createRadialGradient(-4, -5, 2, 0, 0, 19);
  g.addColorStop(0, '#6c6452');
  g.addColorStop(1, '#2f2c25');
  c.fillStyle = g;
  c.beginPath(); c.ellipse(0, 0, 16, 12, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(26,24,19,0.55)';
  c.lineWidth = 1.1;
  for (const [cx0, cy0, rx0, ry0] of [[0, 0, 7, 5], [-8.5, -3.5, 5, 3.6], [8.5, -3.5, 5, 3.6], [-8.5, 4, 5, 3.6], [8.5, 4, 5, 3.6], [0, -8, 5, 3.2], [0, 8, 5, 3.2]]) {
    c.beginPath(); c.ellipse(cx0, cy0, rx0, ry0, 0, 0, TAU); c.stroke();
  }
  c.strokeStyle = 'rgba(255,250,235,0.10)';
  c.lineWidth = 1.4;
  c.beginPath(); c.ellipse(-1.5, -1.5, 13, 9.5, 0, Math.PI * 1.1, Math.PI * 1.75); c.stroke();
  // head
  c.fillStyle = '#514b3d';
  c.beginPath(); c.ellipse(19, 0, 7.5, 5.6, 0, 0, TAU); c.fill();
  c.fillStyle = '#0b0906';
  c.beginPath(); c.arc(23, -1.6, 1.5, 0, TAU); c.fill();
  c.restore();
}

function drawPerson(c, x, baseY, h, t) {
  const s = h / 100;
  c.save();
  c.translate(x, baseY);
  c.scale(s, s);
  c.fillStyle = '#04060b';
  // legs
  rr(c, -10, -36, 9, 38, 3); c.fill();
  rr(c, 2, -36, 9, 38, 3); c.fill();
  // torso
  rr(c, -12, -72, 25, 40, 7); c.fill();
  // shoulders and neck
  rr(c, -14, -74, 29, 12, 5); c.fill();
  c.fillRect(-3, -78, 8, 8);
  // head, tilted up to the sky
  c.beginPath(); c.ellipse(2, -86, 9.2, 10.4, 0.12, 0, TAU); c.fill();
  // raised arm, reaching up and out towards where the Moon was
  c.save();
  c.translate(8, -68);
  c.rotate(-0.86 + Math.sin(t * 0.9) * 0.035);
  rr(c, -2, -4.2, 40, 8.4, 4.2); c.fill();
  c.beginPath(); c.arc(40, 0, 5.2, 0, TAU); c.fill();
  c.restore();
  // other arm hanging
  c.save();
  c.translate(-11, -66);
  c.rotate(0.16);
  rr(c, -4, 0, 8.5, 34, 4); c.fill();
  c.restore();
  c.restore();
}

// ---------------------------------------------------------------- scene 1: the city, the moon gone
const CITY = (() => {
  const r = mulberry32(21), a = [];
  let x = -40;
  while (x < W + 80) {
    const w = 24 + r() * 68;
    const h = 44 + Math.pow(r(), 1.6) * 300;
    a.push({
      x, w, h, seed: Math.floor(r() * 9999),
      lights: r() > 0.16, cool: r() > 0.74, roof: r(),
      tank: r() > 0.62, sign: r() > 0.86,
    });
    x += w + 3 + r() * 13;
  }
  return a;
})();

function cityRow(c, baseY, alpha, scale, t, tone = 0) {
  c.save();
  c.globalAlpha *= alpha;
  const unit = Math.max(0.55, scale);
  for (const b of CITY) {
    const h = b.h * scale;
    const x = b.x * scale + (1 - scale) * W * 0.5;
    const w = b.w * scale;
    // facades are not one flat colour: a dark gradient, lit a little on the moon side
    const fg = c.createLinearGradient(x, 0, x + w, 0);
    fg.addColorStop(0, tone ? '#0a1018' : '#080c15');
    fg.addColorStop(1, tone ? '#050810' : '#05070d');
    c.fillStyle = fg;
    c.fillRect(x, baseY - h, w, h + 2);
    c.fillStyle = 'rgba(140,170,220,0.05)';
    c.fillRect(x, baseY - h, 1.2 * unit, h);

    if (b.lights) {
      const stepX = 9 * unit, stepY = 13 * unit;
      const cols = Math.max(1, Math.floor((w - 6 * unit) / stepX));
      const rows = Math.max(2, Math.floor((h - 12 * unit) / stepY));
      const warm = b.cool ? '169,201,255' : '255,206,138';
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          if (hash(b.seed + i * 7.3 + j * 3.1) < 0.46) continue;
          const flick = hash(b.seed + i + j * 13) > 0.945 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 5 + i * 2 + j)) : 1;
          const a = (0.32 + hash(b.seed + i * 2 + j) * 0.6) * flick;
          const wx = x + 3.5 * unit + i * stepX;
          const wy = baseY - h + 6 * unit + j * stepY;
          c.fillStyle = `rgba(${warm},${a})`;
          c.fillRect(wx, wy, 4.4 * unit, 5.4 * unit);
          if (a > 0.5) {
            const gl = c.createLinearGradient(wx, wy, wx, wy + 18 * unit);
            gl.addColorStop(0, `rgba(${warm},${a * 0.16})`);
            gl.addColorStop(1, `rgba(${warm},0)`);
            c.fillStyle = gl;
            c.fillRect(wx, wy, 4.4 * unit, 18 * unit);
          }
        }
      }
    }

    // rooftop clutter: parapet, water tank, antenna with its red light
    c.fillStyle = tone ? '#0a1018' : '#080c15';
    c.fillRect(x - 1 * unit, baseY - h - 3 * unit, w + 2 * unit, 3 * unit);
    if (b.tank && w > 30 * unit) {
      const tx = x + w * 0.26, tw = 13 * unit, th = 15 * unit;
      c.fillRect(tx, baseY - h - th - 4 * unit, 2 * unit, 4 * unit);
      c.fillRect(tx + tw - 2 * unit, baseY - h - th - 4 * unit, 2 * unit, 4 * unit);
      c.beginPath();
      c.ellipse(tx + tw / 2, baseY - h - th - 4 * unit, tw / 2, th / 2, 0, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(150,180,230,0.06)';
      c.beginPath();
      c.ellipse(tx + tw / 2 - tw * 0.18, baseY - h - th - 5 * unit, tw * 0.26, th * 0.34, -0.3, 0, TAU);
      c.fill();
      c.fillStyle = tone ? '#0a1018' : '#080c15';
    }
    if (h > 150 * unit) {
      const ax0 = x + w * 0.68;
      c.fillStyle = tone ? '#0a1018' : '#080c15';
      c.fillRect(ax0, baseY - h - 26 * unit, 1.5 * unit, 26 * unit);
      c.fillRect(ax0 - 4 * unit, baseY - h - 18 * unit, 9 * unit, 1.2 * unit);
      const blink = 0.55 + 0.45 * Math.sin(t * 2.2 + b.seed);
      c.fillStyle = `rgba(255,96,72,${0.5 * blink})`;
      c.beginPath(); c.arc(ax0 + 0.8 * unit, baseY - h - 27 * unit, 1.6 * unit, 0, TAU); c.fill();
    }
    if (b.sign && w > 44 * unit && h > 120 * unit) {
      const sx = x + w * 0.58, sy = baseY - h + 14 * unit, sw = w * 0.3, sh = h * 0.34;
      const sg = c.createLinearGradient(sx, sy, sx + sw, sy);
      sg.addColorStop(0, 'rgba(255,120,150,0.10)');
      sg.addColorStop(1, 'rgba(150,190,255,0.06)');
      c.fillStyle = sg;
      c.fillRect(sx, sy, sw, sh);
      c.strokeStyle = 'rgba(255,190,150,0.16)';
      c.lineWidth = 1 * unit;
      c.strokeRect(sx, sy, sw, sh);
    }
  }
  c.restore();
}

function scene1(t) {
  const pull = smooth(seg(t, 0, 3.7));
  const TG = 3.85;                      // the moon goes
  const fade = clamp((t - TG) / 0.5, 0, 1);
  const moonA = 1 - fade;
  const shake = t > TG ? Math.exp(-(t - TG) * 3.4) : 0;
  const mx = mix(360, 352, pull);
  const my = mix(300, 316, pull);
  const mr = mix(172, 136, pull);
  const cityBase = mix(1310, 1035, pull);

  ctx.save();
  if (shake > 0.01) ctx.translate(Math.sin((t - TG) * 71) * 10 * shake, Math.cos((t - TG) * 47) * 7 * shake);

  spaceBG(ctx, t, {
    top: '#05060f', mid: '#0a1122', bot: '#161b2a',
    glow: [[W * 0.5, cityBase - 90, 420, 'rgba(72,96,170,0.18)'], [W * 0.74, cityBase, 300, 'rgba(255,158,86,0.10)']],
    starAlpha: 0.55,
  });

  // thin night clouds
  for (let i = 0; i < 5; i++) {
    const cy = 560 + i * 78;
    const cx = ((i * 190 + t * 9) % (W + 400)) - 200;
    const g = ctx.createLinearGradient(0, cy - 16, 0, cy + 16);
    g.addColorStop(0, 'rgba(120,140,190,0)');
    g.addColorStop(0.5, `rgba(118,138,190,${0.1 - i * 0.012})`);
    g.addColorStop(1, 'rgba(80,100,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, 190 + i * 24, 12 + i * 2, 0, 0, TAU); ctx.fill();
  }

  // the moon, with its light on the haze
  if (moonA > 0.002) {
    const lg = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 5.2);
    lg.addColorStop(0, `rgba(206,224,255,${0.22 * moonA})`);
    lg.addColorStop(0.35, `rgba(158,184,240,${0.07 * moonA})`);
    lg.addColorStop(1, 'rgba(120,150,220,0)');
    ctx.fillStyle = lg; ctx.fillRect(mx - mr * 5.2, my - mr * 5.2, mr * 10.4, mr * 10.4);
    drawMoon(ctx, mx, my, mr, { glow: 0.9 * moonA, alpha: moonA });
  }

  // the ripple of the disappearance
  if (t >= TG && t < TG + 0.7) {
    const u = (t - TG) / 0.7;
    const fg = ctx.createRadialGradient(mx, my, 0, mx, my, mr * (1.1 + u * 1.4));
    fg.addColorStop(0, `rgba(228,240,255,${(1 - u) * 0.5})`);
    fg.addColorStop(0.55, `rgba(178,206,255,${(1 - u) * 0.16})`);
    fg.addColorStop(1, 'rgba(150,185,255,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(mx, my, mr * (1.1 + u * 1.4), 0, TAU); ctx.fill();
  }

  // skyline: three depths, each one paler and softer than the next
  cityRow(ctx, cityBase - 58, 0.32, 0.7, t, 1);
  cityRow(ctx, cityBase - 24, 0.6, 0.86, t, 1);
  cityRow(ctx, cityBase, 1, 1, t, 0);

  // the glow the city throws up into its own haze
  const haze = ctx.createLinearGradient(0, cityBase - 240, 0, cityBase + 6);
  haze.addColorStop(0, 'rgba(255,170,96,0)');
  haze.addColorStop(0.7, 'rgba(255,168,96,0.07)');
  haze.addColorStop(1, 'rgba(255,188,120,0.14)');
  ctx.fillStyle = haze; ctx.fillRect(0, cityBase - 240, W, 246);

  // street level: a warm line of shopfronts and headlights under the towers
  const street = ctx.createLinearGradient(0, cityBase + 2, 0, cityBase + 30);
  street.addColorStop(0, 'rgba(255,196,130,0.24)');
  street.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = street; ctx.fillRect(0, cityBase + 2, W, 30);

  // foreground roof: parapet, railing, a tank, and the person watching
  ctx.fillStyle = '#04060b';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 1130); ctx.lineTo(196, 1130); ctx.lineTo(196, 1172);
  ctx.lineTo(262, 1172); ctx.lineTo(262, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 1122, 262, 10);
  ctx.fillStyle = 'rgba(150,180,225,0.10)';
  ctx.fillRect(0, 1122, 262, 1.4);
  // railing posts along the parapet
  ctx.fillStyle = '#050810';
  for (let i = 0; i < 9; i++) ctx.fillRect(18 + i * 27, 1092, 2.4, 32);
  ctx.fillRect(14, 1090, 232, 2.2);
  // a rooftop tank, so the silhouette is a place and not a shelf
  ctx.fillStyle = '#050810';
  ctx.fillRect(286, 1122, 100, 8);
  // a mast on the roof, the only vertical in the foreground
  ctx.fillRect(392, 1048, 3, 82);
  ctx.fillRect(384, 1046, 20, 3);
  ctx.fillRect(380, 1072, 28, 2);
  drawPerson(ctx, 132, 1138, 132, t);

  // the emptiness: the patch of sky where the moon was is just sky
  ctx.restore();
}

// ---------------------------------------------------------------- scene 2: the darker night
function scene2(t) {
  // 7.8-12.2 forest, 12.2-15.4 turtle, 15.4-19.2 milky way
  if (t < 12.2) return forestNight(t);
  if (t < 15.4) return turtleBeach(t);
  return milkyWay(t);
}

function forestNight(t) {
  const lt = t - 7.8;
  const pan = lt * 4.2;
  spaceBG(ctx, t, { top: '#03050c', mid: '#050a14', bot: '#05070c', starAlpha: 0.5, glow: [[W * 0.3, 300, 300, 'rgba(50,80,140,0.10)']] });
  // treeline: two rows of many small firs read as a forest, one row of big ones does not
  for (let i = 0; i < 16; i++) {
    drawFir(ctx, i * 56 - pan * 0.22 - 20, 772 + (i % 4) * 14, 140 + (i % 5) * 26, 'rgba(10,17,22,0.75)');
  }
  for (let i = 0; i < 12; i++) {
    drawFir(ctx, i * 78 - pan * 0.4 + 6, 862 + (i % 3) * 18, 210 + (i % 4) * 34, 'rgba(7,13,17,0.9)');
  }
  // moonless ground
  const gr = ctx.createLinearGradient(0, 1000, 0, H);
  gr.addColorStop(0, '#070d10'); gr.addColorStop(1, '#03060a');
  ctx.fillStyle = gr; ctx.fillRect(0, 1000, W, H - 1000);

  // near trees
  for (let i = 0; i < 4; i++) {
    drawFir(ctx, [-30, 40, 620, 720][i] - pan * 0.7, 1190 + (i % 2) * 30, 300 + (i % 3) * 46, '#050a0e');
  }
  // a branch, and the owl on it: a little rim light so both read against the black
  ctx.strokeStyle = '#0b1218';
  ctx.lineWidth = 19;
  ctx.beginPath(); ctx.moveTo(170, 782); ctx.quadraticCurveTo(430, 706, 668, 764); ctx.stroke();
  ctx.strokeStyle = 'rgba(126,158,190,0.18)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(186, 770); ctx.quadraticCurveTo(430, 697, 652, 751); ctx.stroke();
  ctx.strokeStyle = '#0b1218';
  ctx.lineWidth = 5;
  for (const [bx, by, tx, ty] of [[560, 730, 600, 690], [596, 736, 636, 706]]) {
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 14, by - 20, tx, ty); ctx.stroke();
  }
  // canopy overhead, and a few blades of grass at the feet
  ctx.fillStyle = '#02050a';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(i * 104 + 20, -34 + (i % 3) * 14, 96, 74, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(28,44,54,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const gx = (i * 53) % W;
    const gy = 1190 + (i % 5) * 16;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (i % 3) - 1, gy - 22 - (i % 4) * 7); ctx.stroke();
  }

  // a big trunk at the edge, close enough to see the bark
  ctx.fillStyle = '#0e151d';
  ctx.beginPath();
  ctx.moveTo(-40, H); ctx.lineTo(-40, 320);
  ctx.quadraticCurveTo(52, 540, 44, 780);
  ctx.quadraticCurveTo(38, 1020, 78, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,180,205,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    const bx = -20 + (i % 6) * 12;
    const by = 400 + Math.floor(i / 6) * 120;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 3, by + 70); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(130,160,185,0.13)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const bx = 2 + (i % 3) * 12, by = 360 + i * 58;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 16, by + 38, bx + 5, by + 86); ctx.stroke();
  }
  // the trunk's lit edge, so it separates from the night behind it
  ctx.strokeStyle = 'rgba(150,180,205,0.16)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(44, 780); ctx.quadraticCurveTo(52, 540, 0, 320); ctx.stroke();

  // ground mist, so the trees do not stand on a black field
  const mist = ctx.createLinearGradient(0, 900, 0, 1120);
  mist.addColorStop(0, 'rgba(70,96,120,0)');
  mist.addColorStop(0.55, 'rgba(70,96,120,0.07)');
  mist.addColorStop(1, 'rgba(40,58,74,0)');
  ctx.fillStyle = mist; ctx.fillRect(0, 900, W, 220);

  // ferns and low growth along the bottom
  ctx.strokeStyle = 'rgba(14,24,30,0.95)';
  for (let i = 0; i < 26; i++) {
    const fx = (i * 47 + 12) % W;
    const fy = 1160 + (i % 6) * 20;
    const len = 46 + (i % 5) * 20;
    ctx.lineWidth = 2.2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + k * 12, fy - len * 0.6, fx + k * 22, fy - len);
      ctx.stroke();
    }
  }

  // fireflies: the only movement in the frame
  for (let i = 0; i < 16; i++) {
    const fx = 60 + hash(i * 4.1) * 600 + Math.sin(t * 0.6 + i) * 16;
    const fy = 860 + hash(i * 8.3) * 280 + Math.cos(t * 0.5 + i * 1.7) * 12;
    const a = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.1 + i * 2.3));
    const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 12);
    fg.addColorStop(0, `rgba(196,236,150,${a * 0.55})`);
    fg.addColorStop(1, 'rgba(150,210,110,0)');
    ctx.fillStyle = fg; ctx.fillRect(fx - 12, fy - 12, 24, 24);
    ctx.fillStyle = `rgba(230,255,190,${a})`;
    ctx.beginPath(); ctx.arc(fx, fy, 1.5, 0, TAU); ctx.fill();
  }

  // the owl's eyes are the only other light
  const og = ctx.createRadialGradient(470, 690, 0, 470, 690, 120);
  og.addColorStop(0, 'rgba(240,190,80,0.16)');
  og.addColorStop(1, 'rgba(240,190,80,0)');
  ctx.fillStyle = og; ctx.fillRect(350, 570, 240, 240);
  drawOwl(ctx, 470, 700, 1.16, t);
}

function turtleBeach(t) {
  const lt = t - 12.2;
  spaceBG(ctx, t, { top: '#04060f', mid: '#070d1c', bot: '#0a0f18', starAlpha: 0.9 });
  // sea
  const sea = ctx.createLinearGradient(0, 620, 0, 760);
  sea.addColorStop(0, '#071522'); sea.addColorStop(1, '#0a1c2a');
  ctx.fillStyle = sea; ctx.fillRect(0, 620, W, 200);
  // the sea catches the town: a shimmer under the lights, and a soft horizon
  const horiz = ctx.createLinearGradient(0, 604, 0, 700);
  horiz.addColorStop(0, 'rgba(120,150,190,0.16)');
  horiz.addColorStop(0.4, 'rgba(255,190,120,0.06)');
  horiz.addColorStop(1, 'rgba(20,40,60,0)');
  ctx.fillStyle = horiz; ctx.fillRect(0, 604, W, 96);
  for (let i = 0; i < 11; i++) {
    const lx = 424 + i * 26;
    const g = ctx.createLinearGradient(0, 622, 0, 700);
    g.addColorStop(0, 'rgba(255,196,130,0.20)');
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 1.8, 622, 3.6, 42 + (i % 3) * 14);
  }
  // gentle swell, not hills
  ctx.strokeStyle = 'rgba(150,190,210,0.12)';
  for (let i = 0; i < 5; i++) {
    const y = 650 + i * 14;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 20) {
      const yy = y + Math.sin(x * 0.02 + t * 1.2 + i) * 1.8;
      x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }
  // the foam edge where the water gives up
  ctx.strokeStyle = 'rgba(198,220,232,0.4)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 12) {
    const yy = 688 + Math.sin(x * 0.03 + t * 0.9) * 2.4;
    x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
  }
  ctx.stroke();
  // the coast road: a dark strip of land, houses, and the lights that draw hatchlings inland
  ctx.fillStyle = '#050a10';
  ctx.beginPath();
  ctx.moveTo(380, 622); ctx.lineTo(380, 600);
  for (let x = 380; x <= W; x += 40) ctx.lineTo(x, 596 - Math.abs(Math.sin(x * 0.03)) * 10);
  ctx.lineTo(W, 622); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const hx = 420 + i * 44, hh = 16 + (i % 3) * 9;
    ctx.fillStyle = '#060b12';
    ctx.fillRect(hx, 600 - hh, 30, hh + 12);
    ctx.beginPath();
    ctx.moveTo(hx - 3, 600 - hh); ctx.lineTo(hx + 15, 600 - hh - 11); ctx.lineTo(hx + 33, 600 - hh);
    ctx.closePath(); ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,196,120,0.8)';
      ctx.fillRect(hx + 7, 600 - hh + 7, 6, 5);
      ctx.fillRect(hx + 18, 600 - hh + 7, 6, 5);
      ctx.fillStyle = '#060b12';
    }
  }
  // a water tower and two palms, so the strip has a horizon of its own
  ctx.fillStyle = '#060b12';
  ctx.fillRect(392, 546, 5, 54);
  ctx.fillRect(406, 546, 5, 54);
  ctx.beginPath(); ctx.ellipse(401, 540, 13, 9, 0, 0, TAU); ctx.fill();
  for (const [px, ph] of [[660, 96], [700, 78]]) {
    ctx.strokeStyle = '#060b12';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, 604); ctx.quadraticCurveTo(px + 4, 604 - ph * 0.6, px + 10, 604 - ph); ctx.stroke();
    ctx.lineWidth = 2.4;
    for (let k = 0; k < 5; k++) {
      const a = -2.6 + k * 0.42;
      ctx.beginPath();
      ctx.moveTo(px + 10, 604 - ph);
      ctx.quadraticCurveTo(px + 10 + Math.cos(a) * 22, 604 - ph + Math.sin(a) * 16, px + 10 + Math.cos(a) * 38, 604 - ph + Math.sin(a) * 26 + 10);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 11; i++) {
    const lx = 424 + i * 26, ly = 606 - (i % 3) * 2;
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 20);
    g.addColorStop(0, 'rgba(255,196,120,0.5)');
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g; ctx.fillRect(lx - 20, ly - 20, 40, 40);
    ctx.fillStyle = '#ffe3b0';
    ctx.beginPath(); ctx.arc(lx, ly, 2, 0, TAU); ctx.fill();
  }
  // their reflection on the water: broken, faint, moving
  ctx.save();
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 11; i++) {
    const lx = 424 + i * 26 + Math.sin(t * 1.3 + i) * 2;
    const g = ctx.createLinearGradient(0, 626, 0, 686);
    g.addColorStop(0, 'rgba(255,190,120,0.18)');
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g;
    for (let k = 0; k < 4; k++) ctx.fillRect(lx - 1.4, 630 + k * 14, 2.8, 7);
  }
  ctx.restore();
  // sand, with the sheen of a beach that is never really dry any more
  const sand = ctx.createLinearGradient(0, 690, 0, H);
  sand.addColorStop(0, '#262b33'); sand.addColorStop(0.35, '#1c2127'); sand.addColorStop(1, '#0d1014');
  ctx.fillStyle = sand; ctx.fillRect(0, 690, W, H - 690);
  ctx.strokeStyle = 'rgba(150,164,176,0.10)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const y = 748 + i * 32;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.013 + i * 1.7) * 6;
      x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }
  // grains and shells, so the sand is a surface and not a gradient
  for (let i = 0; i < 420; i++) {
    const gx = hash(i * 1.7) * W, gy = 710 + hash(i * 3.3) * 560;
    const lum = 120 + hash(i * 5.1) * 90;
    ctx.fillStyle = `rgba(${lum},${lum + 6},${lum + 14},${0.04 + hash(i * 7.9) * 0.12})`;
    ctx.fillRect(gx, gy, 1 + hash(i * 2.3) * 2.2, 1 + hash(i * 4.7) * 1.8);
  }
  for (let i = 0; i < 9; i++) {
    const sx = hash(i * 11.3) * W, sy = 780 + hash(i * 13.7) * 460;
    ctx.fillStyle = 'rgba(214,206,190,0.22)';
    ctx.beginPath(); ctx.ellipse(sx, sy, 3.4, 2.2, hash(i) * 3, 0, TAU); ctx.fill();
  }
  // a couple of rocks on the wet sand
  ctx.fillStyle = '#11151a';
  for (const [rx, ry, rs] of [[96, 1080, 34], [150, 1114, 20], [600, 1160, 40]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, rs, rs * 0.55, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(150,170,186,0.10)';
    ctx.beginPath(); ctx.ellipse(rx - rs * 0.2, ry - rs * 0.24, rs * 0.62, rs * 0.16, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#11151a';
  }
  // the hatchling heads for the water, away from the lights
  const prog = smooth(seg(lt, 0.2, 3.0));
  const tx = 300 - prog * 26, ty = 980 - prog * 190;
  // tracks in the sand, left behind it
  for (const sx of [-17, 17]) {
    for (let i = 0; i < 9; i++) {
      const yy = ty + 44 + i * 22;
      if (yy > 1180) break;
      ctx.fillStyle = `rgba(96,102,108,${0.3 - i * 0.022})`;
      ctx.beginPath();
      ctx.ellipse(tx + sx + Math.sin(i * 1.5) * 4, yy, 4.5, 2.4, 0.2, 0, TAU);
      ctx.fill();
    }
  }
  drawTurtle(ctx, tx, ty, 2.9, t * 3.4, -Math.PI / 2 + 0.12);
}

const MW = (() => {
  const r = mulberry32(77), out = [];
  for (let i = 0; i < 420; i++) {
    const u = r();
    out.push({ x: u * 1500 - 380, y: r() * 260 - 130, a: 0.1 + r() * 0.5, s: 0.4 + r() * 1.1 });
  }
  return out;
})();

function milkyWay(t) {
  spaceBG(ctx, t, { top: '#04050f', mid: '#050816', bot: '#060710', starAlpha: 0.45 });
  ctx.save();
  ctx.translate(360, 620);
  ctx.rotate(-0.62);
  const band = ctx.createLinearGradient(0, -240, 0, 240);
  band.addColorStop(0, 'rgba(150,170,220,0)');
  band.addColorStop(0.34, 'rgba(168,190,232,0.1)');
  band.addColorStop(0.48, 'rgba(206,220,255,0.22)');
  band.addColorStop(0.54, 'rgba(226,236,255,0.28)');
  band.addColorStop(0.64, 'rgba(170,190,230,0.12)');
  band.addColorStop(1, 'rgba(150,170,220,0)');
  ctx.fillStyle = band; ctx.fillRect(-900, -240, 1800, 480);
  // the galactic core, hot and slightly warm
  const core = ctx.createRadialGradient(-120, 30, 0, -120, 30, 320);
  core.addColorStop(0, 'rgba(255,244,214,0.20)');
  core.addColorStop(0.4, 'rgba(238,226,210,0.09)');
  core.addColorStop(1, 'rgba(210,210,230,0)');
  ctx.fillStyle = core; ctx.fillRect(-460, -300, 700, 660);
  for (const s of MW) {
    ctx.fillStyle = `rgba(226,236,255,${s.a * 0.85})`;
    ctx.beginPath(); ctx.arc(s.x, s.y * 0.75, s.s, 0, TAU); ctx.fill();
  }
  // dust lanes: soft dark streaks through the band, not hard ellipses
  for (let i = 0; i < 3; i++) {
    const dg = ctx.createLinearGradient(0, -26 + i * 22, 0, 8 + i * 22);
    dg.addColorStop(0, 'rgba(6,8,18,0)');
    dg.addColorStop(0.5, `rgba(6,8,18,${0.16 + i * 0.05})`);
    dg.addColorStop(1, 'rgba(6,8,18,0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(-820, i * 26 - 30);
    ctx.bezierCurveTo(-400, i * 30 - 60, 200, i * 26 + 46, 860, i * 22 - 10);
    ctx.lineTo(860, i * 22 + 22);
    ctx.bezierCurveTo(200, i * 26 + 82, -400, i * 30 - 20, -820, i * 26 + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // rural silhouette, no lights at all: hills, a roof, a tree line
  ctx.fillStyle = '#03050a';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 1086);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 1086 - Math.abs(Math.sin(x * 0.009 + 1.2)) * 54 - Math.abs(Math.sin(x * 0.027)) * 14);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // a barn with its two roof slopes
  ctx.beginPath();
  ctx.moveTo(468, 1062); ctx.lineTo(468, 1016); ctx.lineTo(506, 992);
  ctx.lineTo(544, 1016); ctx.lineTo(544, 1062); ctx.closePath(); ctx.fill();
  ctx.fillRect(556, 1024, 16, 38);
  for (let i = 0; i < 5; i++) drawFir(ctx, 60 + i * 150, 1092, 170 + (i % 3) * 54, '#03050a');
  // grass along the ridge, the only foreground
  ctx.strokeStyle = 'rgba(10,18,26,0.9)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 120; i++) {
    const gx = hash(i * 2.9) * W, gy = 1140 + hash(i * 5.5) * 130;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (hash(i) - 0.5) * 6, gy - 10 - hash(i * 3.1) * 16); ctx.stroke();
  }
}

// ---------------------------------------------------------------- scene 3: the tides
function scene3(t) {
  if (t < 24.6) return tidesDiagram(t);
  return tideCoast(t);
}

function tidesDiagram(t) {
  const lt = t - 19.2;
  spaceBG(ctx, t, {
    top: '#05071c', mid: '#080d26', bot: '#040510',
    glow: [[610, 300, 380, 'rgba(255,170,70,0.10)'], [250, 650, 380, 'rgba(50,120,210,0.12)']],
  });
  const ex = 245, ey = 790, ER = 162;
  const moonGone = 23.95;
  const mFade = clamp((t - moonGone) / 0.55, 0, 1);
  const sunSide = -0.25;                          // the Sun sits up-right
  const bulgeToMoon = Math.atan2(690 - ey, 552 - ex);
  const bulgeToSun = Math.atan2(430 - ey, 704 - ex);
  const flip = smooth(seg(t, moonGone, moonGone + 1.5));
  const bulgeAng = mix(bulgeToMoon, bulgeToSun, flip);
  const bulgeAmt = mix(0.16, 0.05, flip);

  // the Sun, still there
  drawSun(ctx, 704, 430, 72, t, { rays: 0.9 });

  // ocean bulges: the whole planet is stretched along the tide axis
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(bulgeAng);
  ctx.scale(1 + bulgeAmt * 0.95, 1 + bulgeAmt * 0.05);
  ctx.restore();

  drawEarth(ctx, ex, ey, ER, t, { spin: 0.52, cloud: 0.52, tilt: 0.18, night: 1.0, ice: 1.0, lit: 0.4 });

  // the Moon
  const mAlpha = 1 - mFade;
  if (mAlpha > 0.002) {
    drawMoon(ctx, 552, 690, 42, { glow: 0.8 * mAlpha, alpha: mAlpha });
    pill(ctx, 552, 624, 'MOON', { alpha: mAlpha, bg: 'rgba(232,224,200,0.92)' });
  }
  if (mFade >= 1) pill(ctx, 552, 632, 'NO MOON', { alpha: 0.55, bg: 'rgba(120,140,180,0.22)', fg: '#dfe9ff' });
  pill(ctx, 640, 344, 'SUN', { bg: 'rgba(255,206,110,0.95)' });

  // the ocean envelope: a dashed ellipse along the tide axis, with arrows at both ends
  if (t < moonGone + 0.6) {
    const ea = (1 - mFade);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(bulgeAng);
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = `rgba(158,208,255,${0.38 * ea})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, ER * 1.18, ER * 1.03, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const s of [-1, 1]) {
      const ax0 = s * ER * 1.2;
      ctx.strokeStyle = `rgba(190,226,255,${0.6 * ea})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ax0 - s * 12, -10); ctx.lineTo(ax0, 0); ctx.lineTo(ax0 - s * 12, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  // the tidal pull, drawn as a thin line of force
  const pullA = (1 - mFade) * (0.55 + 0.15 * Math.sin(t * 2));
  ctx.save();
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = `rgba(150,200,255,${pullA})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ex + ER * 1.12, ey - 46);
  ctx.lineTo(552 - 46, 690 + 10);
  ctx.stroke();
  ctx.restore();

  // a small caption inside the diagram
  if (t > 19.6) {
    const a = clamp((t - 19.6) / 0.5, 0, 1) * (1 - clamp((t - 23.95) / 0.4, 0, 1));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '700 20px InterT, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200,220,255,0.72)';
    ctx.textAlign = 'center';
    ctx.fillText('LUNAR TIDES', 168, 1002);
    // a short leader from the words up to the western water lobe
    const lobeX = ex - ER * (1 + bulgeAmt * 0.95) + 2;
    ctx.strokeStyle = 'rgba(160,205,255,0.4)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(150, 968); ctx.quadraticCurveTo(lobeX + 6, ey + 110, lobeX, ey + 30);
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,205,255,0.75)';
    ctx.beginPath(); ctx.arc(lobeX, ey + 30, 2.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // a short piece of the Moon's orbit, only where it helps the diagram
  ctx.save();
  ctx.setLineDash([3, 11]);
  ctx.strokeStyle = 'rgba(180,200,240,0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(ex, ey, Math.hypot(552 - ex, 690 - ey), -0.95, 0.35);
  ctx.stroke();
  ctx.restore();
  if (t > 24.2) {
    const a = clamp((t - 24.2) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '700 20px InterT, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,214,150,0.8)';
    ctx.textAlign = 'center';
    ctx.fillText('SOLAR TIDES ONLY', 320, 1040);
    ctx.restore();
  }
}

function tideCoast(t) {
  const lt = t - 24.6;
  const sink = smooth(seg(lt, 0.1, 2.6));
  const horizon = 660;

  // night sky, with the stars nobody is looking at any more
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 10);
  sky.addColorStop(0, '#06081a');
  sky.addColorStop(0.55, '#0b1024');
  sky.addColorStop(1, '#1a2138');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 10);
  drawStars(ctx, t, 0.7, horizon - 10);

  // sea
  const seaTop = horizon - 6;
  const sea = ctx.createLinearGradient(0, seaTop, 0, H);
  sea.addColorStop(0, '#152b3f');
  sea.addColorStop(0.35, '#102333');
  sea.addColorStop(1, '#0a151e');
  ctx.fillStyle = sea; ctx.fillRect(0, seaTop, W, H - seaTop);
  // haze on the waterline, and a few glints on the swell
  const seaHaze = ctx.createLinearGradient(0, seaTop - 40, 0, seaTop + 60);
  seaHaze.addColorStop(0, 'rgba(120,150,190,0)');
  seaHaze.addColorStop(0.5, 'rgba(130,160,200,0.10)');
  seaHaze.addColorStop(1, 'rgba(90,120,160,0)');
  ctx.fillStyle = seaHaze; ctx.fillRect(0, seaTop - 40, W, 100);
  for (let i = 0; i < 70; i++) {
    const gx = hash(i * 3.9) * W, gy = seaTop + 20 + hash(i * 5.7) * (906 - seaTop - 40);
    ctx.fillStyle = `rgba(180,205,228,${0.03 + hash(i) * 0.09})`;
    ctx.fillRect(gx, gy, 6 + hash(i * 2.2) * 26, 1.2);
  }

  // distant headland, with a lighthouse and grass on the ridge
  ctx.fillStyle = '#070c14';
  ctx.beginPath();
  ctx.moveTo(-20, seaTop + 4);
  ctx.lineTo(34, seaTop - 46);
  ctx.lineTo(82, seaTop - 96);
  ctx.lineTo(150, seaTop - 74);
  ctx.lineTo(196, seaTop - 50);
  ctx.lineTo(286, seaTop + 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,18,28,0.95)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 54; i++) {
    const gx = hash(i * 3.7) * 300 - 10;
    const gy = seaTop - 20 - Math.abs(Math.sin(gx * 0.02 + 0.6)) * 66;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + (hash(i) - 0.5) * 5, gy - 6 - hash(i * 2.1) * 9); ctx.stroke();
  }
  // the lighthouse: the one light on the coast that is not a mistake
  ctx.fillStyle = '#0a1018';
  ctx.beginPath();
  ctx.moveTo(78, seaTop - 96); ctx.lineTo(92, seaTop - 96);
  ctx.lineTo(96, seaTop - 128); ctx.lineTo(74, seaTop - 128); ctx.closePath(); ctx.fill();
  ctx.fillRect(71, seaTop - 132, 28, 5);
  ctx.fillStyle = 'rgba(255,226,170,0.9)';
  ctx.fillRect(79, seaTop - 139, 13, 8);
  const beam = ctx.createLinearGradient(96, seaTop - 135, 380, seaTop - 190);
  beam.addColorStop(0, 'rgba(255,224,170,0.22)');
  beam.addColorStop(1, 'rgba(255,224,170,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(92, seaTop - 139); ctx.lineTo(380, seaTop - 214); ctx.lineTo(380, seaTop - 170); ctx.lineTo(92, seaTop - 131);
  ctx.closePath(); ctx.fill();
  const lampGlow = ctx.createRadialGradient(85, seaTop - 135, 0, 85, seaTop - 135, 42);
  lampGlow.addColorStop(0, 'rgba(255,226,170,0.35)');
  lampGlow.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = lampGlow; ctx.fillRect(43, seaTop - 177, 84, 84);
  // two gulls, far out
  ctx.strokeStyle = 'rgba(190,206,224,0.28)';
  ctx.lineWidth = 2;
  for (const [bx, by, bs] of [[420, 420, 1], [466, 392, 0.7]]) {
    ctx.beginPath();
    ctx.moveTo(bx - 9 * bs, by);
    ctx.quadraticCurveTo(bx - 4 * bs, by - 5 * bs, bx, by);
    ctx.quadraticCurveTo(bx + 4 * bs, by - 5 * bs, bx + 9 * bs, by);
    ctx.stroke();
  }

  // the sea used to reach the old line; now it stops short of it
  const oldY = 906, newY = 812;
  const waterY = mix(oldY, newY, sink);

  // dry sand, from the waterline to the camera
  const sand = ctx.createLinearGradient(0, newY, 0, H);
  sand.addColorStop(0, '#3d372c');
  sand.addColorStop(0.22, '#2e2a22');
  sand.addColorStop(1, '#16140f');
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.moveTo(0, waterY); ctx.lineTo(W, waterY); ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();
  // dunes and wind lines
  ctx.strokeStyle = 'rgba(226,214,186,0.055)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i++) {
    const y = waterY + 40 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const yy = y + Math.sin(x * 0.012 + i * 1.6) * 7;
      x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }

  // the sand the high tide used to cover: still dark, still wet
  const wet = ctx.createLinearGradient(0, waterY, 0, Math.max(waterY + 1, oldY));
  wet.addColorStop(0, 'rgba(96,116,126,0.34)');
  wet.addColorStop(1, 'rgba(70,88,98,0.10)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, waterY, W, Math.max(0, oldY - waterY));

  // foam edge at the new high-water line
  ctx.strokeStyle = 'rgba(202,224,236,0.55)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const yy = waterY + Math.sin(x * 0.03 + t * 1.6) * 3.4 + Math.sin(x * 0.011 - t) * 2;
    x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
  }
  ctx.stroke();

  // the old waterline, a dashed scar on the sand
  ctx.save();
  ctx.setLineDash([9, 10]);
  ctx.strokeStyle = 'rgba(230,240,255,0.32)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, oldY); ctx.lineTo(W, oldY); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = '700 19px InterT, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(216,230,246,0.55)';
  ctx.fillText('BEFORE', W - 34, oldY - 16);
  ctx.fillStyle = 'rgba(226,238,252,0.85)';
  ctx.fillText('NOW', W - 34, waterY - 16);
  ctx.restore();

  // dune shadows, so the beach has depth and not just a colour
  for (const [dx0, dy0, dw, da] of [[-40, 1120, 420, 0.28], [W + 40, 1210, 460, 0.22]]) {
    const dg = ctx.createRadialGradient(dx0, dy0, 0, dx0, dy0, dw);
    dg.addColorStop(0, `rgba(0,0,0,${da})`);
    dg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dg; ctx.fillRect(dx0 - dw, dy0 - dw, dw * 2, dw * 2);
  }
  // a couple of rocks left high and dry, with a lit top edge
  for (const [rx, ry, rs] of [[92, 1010, 40], [156, 1058, 24], [612, 1180, 46]]) {
    ctx.fillStyle = '#121417';
    ctx.beginPath(); ctx.ellipse(rx, ry, rs, rs * 0.55, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(160,178,192,0.10)';
    ctx.beginPath(); ctx.ellipse(rx - rs * 0.2, ry - rs * 0.26, rs * 0.6, rs * 0.16, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(190,208,224,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(rx, ry, rs * 0.96, rs * 0.5, 0.1, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }

  // weak surf, no longer reaching the old mark
  ctx.strokeStyle = 'rgba(170,196,214,0.12)';
  for (let i = 0; i < 5; i++) {
    ctx.lineWidth = 1.4;
    const y = waterY - 26 - i * 20;
    if (y < seaTop + 24) break;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 18) {
      const yy = y + Math.sin(x * 0.018 + i * 1.4 + t * 0.8) * (1.6 + i * 0.6);
      x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- scene 4: the axis
function scene4(t) {
  const lt = t - 30.4;
  spaceBG(ctx, t, {
    top: '#05071a', mid: '#090e26', bot: '#04050f',
    glow: [[650, 330, 420, 'rgba(255,170,80,0.10)'], [360, 700, 460, 'rgba(50,110,200,0.12)']],
  });
  drawSun(ctx, 676, 300, 70, t, { rays: 0.7 });

  const R = 190, cx = 360, cy = 740;
  // wobble: later, the tilt swings much further
  const wob = smooth(seg(t, 36.2, 37.0));
  const amp = 18 * wob;
  const tilt = 23.5 + amp * Math.sin((t - 36.2) * 1.5) * (0.35 + 0.65 * wob);
  const rad = tilt * Math.PI / 180;
  const ice = clamp(1 + 0.35 * Math.sin((t - 36.2) * 1.5) * wob, 0.6, 1.25);

  // axis behind the planet
  const ax = Math.sin(rad), ay = -Math.cos(rad);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,221,150,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - ax * (R + 104), cy - ay * (R + 104));
  ctx.lineTo(cx + ax * (R + 104), cy + ay * (R + 104));
  ctx.stroke();
  ctx.restore();

  // the reference vertical, behind the planet
  ctx.save();
  ctx.setLineDash([6, 10]);
  ctx.strokeStyle = 'rgba(180,200,240,0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(cx, cy - R - 118); ctx.lineTo(cx, cy + R + 118); ctx.stroke();
  ctx.restore();

  drawEarth(ctx, cx, cy, R, t, { spin: 0.55 + lt * 0.028, cloud: 0.55, tilt: rad, night: 0.85, ice, lit: 0.55 });

  // pole caps on the axis
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath(); ctx.arc(cx + ax * s * (R + 12), cy + ay * s * (R + 12), 4.5, 0, TAU); ctx.fill();
  }

  // the angle, measured where the axis leaves the planet
  // the number
  pill(ctx, cx + 74, cy - (R + 116), `${Math.abs(tilt).toFixed(1)}°`, { bg: 'rgba(255,214,140,0.95)', size: 24 });
  ctx.save();
  ctx.font = '700 17px InterT, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(216,228,246,0.6)';
  ctx.textAlign = 'center';
  ctx.fillText('AXIAL TILT', cx + 74, cy - (R + 150));
  ctx.restore();

  // timeline: it starts moving when the Moon is not there to steady it
  const ty = 1136;
  const prog = smooth(seg(t, 36.2, 41.0));
  ctx.save();
  ctx.strokeStyle = 'rgba(150,175,215,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, ty); ctx.lineTo(640, ty); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,206,130,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(80, ty); ctx.lineTo(80 + 560 * prog, ty); ctx.stroke();
  for (let i = 0; i <= 20; i++) {
    const x = 80 + i * 28;
    const on = i / 20 <= prog;
    ctx.strokeStyle = on ? 'rgba(255,206,130,0.8)' : 'rgba(150,175,215,0.2)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, ty - 6); ctx.lineTo(x, ty + 6); ctx.stroke();
  }
  const labelA = clamp((t - 36.2) / 0.6, 0, 1);
  ctx.globalAlpha = labelA;
  ctx.font = '700 21px InterT, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(230,238,252,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('MILLIONS OF YEARS', 360, ty + 46);
  ctx.restore();

}

// ---------------------------------------------------------------- scene 5: the eclipse, then the empty sky
function scene5(t) {
  if (t < 47.0) return eclipse(t);
  return earthAlone(t);
}

function eclipse(t) {
  const lt = t - 41.2;
  spaceBG(ctx, t, { top: '#03040a', mid: '#050713', bot: '#020309', starAlpha: 0.7 });
  const sx = 360, sy = 620, SR = 168;
  // the Moon slides across the Sun
  const enter = smooth(seg(lt, 0.1, 2.6));
  const mx = mix(sx + SR * 2.7, sx, enter);
  const gone = clamp((t - 45.6) / 0.55, 0, 1);
  const moonA = 1 - gone;

  // the photosphere, dimmed while the Moon is in front of it
  drawSun(ctx, sx, sy, SR, t, { rays: 0, bloom: 0.2 + 0.55 * gone });

  // corona: cool white, only while the Moon hides the disc
  if (enter > 0.55 && moonA > 0) {
    const ca = clamp((enter - 0.55) / 0.35, 0, 1) * moonA;
    const cg = ctx.createRadialGradient(sx, sy, SR * 0.99, sx, sy, SR * 1.6);
    cg.addColorStop(0, `rgba(255,255,255,${0.5 * ca})`);
    cg.addColorStop(0.22, `rgba(224,238,255,${0.16 * ca})`);
    cg.addColorStop(1, 'rgba(186,214,255,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(sx, sy, SR * 1.6, 0, TAU); ctx.fill();
    // one thin photosphere ring, then the corona itself as a soft falloff
    ctx.strokeStyle = `rgba(255,255,252,${0.9 * ca})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(sx, sy, SR * 1.012, 0, TAU); ctx.stroke();
    const halo2 = ctx.createRadialGradient(sx, sy, SR * 1.0, sx, sy, SR * 1.5);
    halo2.addColorStop(0, `rgba(255,255,255,${0.34 * ca})`);
    halo2.addColorStop(0.12, `rgba(230,240,255,${0.16 * ca})`);
    halo2.addColorStop(0.45, `rgba(190,212,250,${0.06 * ca})`);
    halo2.addColorStop(1, 'rgba(170,196,245,0)');
    ctx.fillStyle = halo2; ctx.beginPath(); ctx.arc(sx, sy, SR * 1.5, 0, TAU); ctx.fill();
    // prominences: little pink loops at the limb
    for (let i = 0; i < 11; i++) {
      const a = hash(i * 4.7) * TAU;
      const h = SR * (0.012 + hash(i * 2.3) * 0.05);
      const w = SR * (0.02 + hash(i * 5.9) * 0.04);
      ctx.strokeStyle = `rgba(255,140,120,${(0.25 + hash(i) * 0.35) * ca})`;
      ctx.lineWidth = 2.4 + hash(i * 3.1) * 2;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * SR * 1.02, sy + Math.sin(a) * SR * 1.02, w, a - Math.PI * 0.8, a + Math.PI * 0.8);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,150,130,${0.2 * ca})`;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * (SR * 1.02 + h * 0.4), sy + Math.sin(a) * (SR * 1.02 + h * 0.4), h, 0, TAU);
      ctx.fill();
    }
  }

  // the Moon's disc, black against the Sun
  if (moonA > 0.002) {
    ctx.save();
    ctx.globalAlpha = moonA;
    ctx.fillStyle = '#05060c';
    ctx.beginPath(); ctx.arc(mx, sy - 4, SR * 1.02, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,132,0.34)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(mx, sy - 4, SR * 1.032, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,186,160,0.22)';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(mx, sy - 4, SR * 1.045, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,170,210,0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(mx, sy - 4, SR * 1.06, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // the diamond ring, for the instant the last of the photosphere is still out
  if (enter > 0.86 && enter < 1) {
    const k = (enter - 0.86) / 0.14;
    const dx = sx - SR * 1.0, dy = sy - 4;
    const dg = ctx.createRadialGradient(dx, dy, 0, dx, dy, 60);
    dg.addColorStop(0, `rgba(255,255,250,${0.85 * (1 - k)})`);
    dg.addColorStop(0.3, `rgba(255,244,214,${0.4 * (1 - k)})`);
    dg.addColorStop(1, 'rgba(255,230,180,0)');
    ctx.fillStyle = dg; ctx.fillRect(dx - 60, dy - 60, 120, 120);
    ctx.strokeStyle = `rgba(255,255,252,${0.7 * (1 - k)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(dx - 22, dy); ctx.lineTo(dx + 22, dy);
    ctx.moveTo(dx, dy - 22); ctx.lineTo(dx, dy + 22);
    ctx.stroke();
  }

  // the moment it is gone: the Sun, complete, and nothing crossing it
  if (gone > 0) {
    ctx.save();
    ctx.globalAlpha = gone * 0.6;
    ctx.strokeStyle = 'rgba(255,238,190,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, sy, SR * (1.06 + gone * 0.4), 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

function earthAlone(t) {
  const lt = t - 47.0;
  const shrink = smooth(seg(lt, 0, 5.0));
  const R = mix(150, 46, shrink);
  spaceBG(ctx, t, {
    top: '#03040c', mid: '#050713', bot: '#020309', starAlpha: 1,
    glow: [[360, 640, 420, 'rgba(50,110,200,0.12)']],
  });
  // the air around it, the only thing that says this is a living world
  const air = ctx.createRadialGradient(360, 640, R * 0.99, 360, 640, R * 1.22);
  air.addColorStop(0, 'rgba(120,190,255,0.22)');
  air.addColorStop(0.35, 'rgba(100,170,255,0.08)');
  air.addColorStop(1, 'rgba(90,150,255,0)');
  ctx.fillStyle = air; ctx.beginPath(); ctx.arc(360, 640, R * 1.22, 0, TAU); ctx.fill();
  drawEarth(ctx, 360 + Math.sin(t * 0.2) * 4, 640, R, t, { spin: -0.3 - lt * 0.012, cloud: -0.3, night: 0.8, ice: 1, lit: 0.5 });
  // and no moon anywhere in the sky
}

// ---------------------------------------------------------------- on-screen cards
const CARDS = [
  { a: 0.10, b: 3.30, t: 'WHAT IF THE MOON\nJUST VANISHED?', s: 'One night. Every consequence.', hook: 1 },
  { a: 4.60, b: 7.60, t: 'THE MOON IS GONE.', s: 'No warning. No explanation.' },
  { a: 8.60, b: 11.90, t: 'NO MORE MOONLIGHT.', s: 'A much darker night sky.' },
  { a: 19.70, b: 23.70, t: 'THE TIDES WOULD CHANGE.', s: 'The Sun would still create tides.' },
  { a: 30.90, b: 34.90, t: 'EARTH LOSES ITS STABILIZER.', s: 'Its tilt could swing far more.' },
  { a: 53.40, b: 58.00, t: 'A WORLD WITHOUT\nTHE MOON.', s: 'Follow for the next what if.' },
];

// Burned-in captions: the voice-over word for word, with the measured end of each line.
const CAPS = [
  { t: 0.60, e: 3.70, text: 'Imagine looking up tonight... and the Moon is gone.' },
  { t: 4.40, e: 7.20, text: 'No explosion. No warning. Just gone.' },
  { t: 8.00, e: 13.75, text: "The first thing you'd notice? Darkness. Moonlight is gone, and the nights get much darker." },
  { t: 13.80, e: 19.40, text: 'Millions of animals that navigate or hunt by moonlight would face a sudden change.' },
  { t: 19.60, e: 24.10, text: "But here's where it gets serious. The Moon drives most of Earth's tides." },
  { t: 24.90, e: 30.50, text: 'Without its gravity, lunar tides would disappear, leaving the Sun as the main driver.' },
  { t: 30.70, e: 35.70, text: "And there's something even bigger. The Moon helps stabilise Earth's tilted axis." },
  { t: 35.90, e: 41.20, text: 'Without it, that tilt could swing much more over millions of years, changing the climate.' },
  { t: 41.50, e: 45.85, text: 'And without the Moon, total solar eclipses would become impossible.' },
  { t: 45.90, e: 49.10, text: 'That giant shadow crossing the Sun? Gone forever.' },
  { t: 49.50, e: 55.30, text: "The Moon isn't just something beautiful in our sky. It's part of what makes Earth the planet we know." },
];

function drawCaptions(t) {
  const c = tctx;
  const cap = CAPS.find(k => t >= k.t && t < k.e);
  if (!cap) return;
  const aIn = clamp((t - cap.t) / 0.16, 0, 1);
  const aOut = clamp((cap.e - t) / 0.2, 0, 1);
  const a = Math.min(aIn, aOut);
  // a scrim under the words, so they hold over sand, sea or sky
  const sc = c.createLinearGradient(0, H - 330, 0, H);
  sc.addColorStop(0, 'rgba(3,5,10,0)');
  sc.addColorStop(0.55, `rgba(3,5,10,${0.34 * a})`);
  sc.addColorStop(1, `rgba(3,5,10,${0.5 * a})`);
  c.fillStyle = sc;
  c.fillRect(0, H - 330, W, 330);
  c.save();
  c.globalAlpha = a;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = '800 32px InterT, system-ui, sans-serif';
  c.lineJoin = 'round';
  c.lineWidth = 8;
  c.strokeStyle = 'rgba(4,6,12,0.8)';
  c.fillStyle = '#fdf8ee';
  c.shadowColor = 'rgba(0,0,0,0.9)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 3;
  const lines = wrapText(c, cap.text, 630);
  let y = H - 120 - (lines.length - 1) * 42 - (1 - smooth(aIn)) * 12;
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
    const inA = clamp((t - card.a) / 0.34, 0, 1);
    const outA = clamp((card.b - t) / 0.3, 0, 1);
    const a = Math.min(inA, outA);
    const rise = (1 - smooth(inA)) * 22;
    c.save();
    c.globalAlpha = a;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    // a thin warm rule above the card, so it reads as a designed title, not a caption
    c.shadowBlur = 0;
    c.fillStyle = 'rgba(242,203,122,0.85)';
    const top = card.hook ? 520 : 150;
    c.fillRect(W / 2 - 26, top + rise, 52, 3);
    const lines = String(card.t).split('\n');
    const big = card.hook ? 66 : 60;
    c.font = `800 ${big}px InterT, system-ui, sans-serif`;
    c.shadowColor = 'rgba(0,0,0,0.85)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 5;
    c.fillStyle = '#fdf8ee';
    const wrapped = [];
    for (const seg0 of lines) wrapped.push(...wrapText(c, seg0, 604));
    let y = top + 76 + rise;
    for (const ln of wrapped) { c.fillText(ln, W / 2, y); y += big + 6; }
    c.font = '700 25px InterT, system-ui, sans-serif';
    c.fillStyle = 'rgba(226,235,250,0.8)';
    c.shadowBlur = 18;
    if ('letterSpacing' in c) c.letterSpacing = '0.4px';
    c.fillText(card.s, W / 2, y + 12);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.restore();
  }
}

// ---------------------------------------------------------------- timeline
const DURATION = 58;

// Every shot gets a slow push in and a breath of handheld drift; each cut lands with a
// short punch, so the film moves like a camera instead of a slideshow.
const CUTS = [0, 7.8, 12.2, 15.4, 19.2, 24.6, 30.4, 41.2, 47.0, 53.4];
function camAt(t) {
  let i = 0;
  for (let k = 0; k < CUTS.length; k++) if (t >= CUTS[k]) i = k;
  const a = CUTS[i], b = i + 1 < CUTS.length ? CUTS[i + 1] : DURATION;
  const u = clamp((t - a) / Math.max(0.001, b - a), 0, 1);
  const push = 1 + 0.03 * smooth(u);
  const punch = 1 + 0.045 * Math.exp(-(t - a) * 6.5);
  return [push * punch, Math.sin(t * 0.19) * 5, Math.cos(t * 0.23) * 4];
}

function renderAt(t) {
  ctx.clearRect(0, 0, W, H);
  const [k, dx, dy] = camAt(t);
  ctx.save();
  ctx.translate(W / 2 + dx, H / 2 + dy);
  ctx.scale(k, k);
  ctx.translate(-W / 2, -H / 2);
  // the scenes sit on their own cuts; the text layer stays crisp and unzoomed
  if (t < 7.8) scene1(t);
  else if (t < 19.2) scene2(t);
  else if (t < 30.4) scene3(t);
  else if (t < 41.2) scene4(t);
  else scene5(t);
  ctx.restore();
  drawCards(t);
  drawCaptions(t);
  window.__last = t;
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
  renderAt(1.0);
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
