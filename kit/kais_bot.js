/* KAIS Bot — Deterministic, HyperFrames/GSAP-seekable Vanilla JS SVG Presenter.
 * Ported from KAISBot + BotArt with:
 *   - Default position: bottom-right, flexible waypoint movement
 *   - Dual-boot jet flames + smoke puffs whenever moving
 *   - Smooth hand/arm/elbow interpolation across gestures (idle, wave, point, point-left, point-up, talk, fly)
 *   - Lip-sync driven by VO 30fps RMS amplitude envelope + viseme cues
 *   - Default expression: 'happy' (ceria), dynamically switching via script cues
 */
(function (global) {
  'use strict';

  const INK = '#241b1d';
  const ORANGE = '#ff930e';
  const REST_POSE = {
    headAngle: 0, headY: 0, bodyY: 0,
    rightArm: 22, leftArm: 24, rightElbow: 0, leftElbow: 0,
    rightHand: 'rest', leftHand: 'rest', blinkLeft: 0, blinkRight: 0,
  };
  const MOUTH_SHAPE = {
    closed: [31, 2, 0], A: [46, 38, 0], E: [50, 23, 0], I: [38, 10, 0],
    O: [27, 32, 1], U: [28, 20, 0.8], MBP: [33, 3, 0], FV: [39, 8, 0],
    SSH: [42, 20, 0], TDN: [34, 13, 0], LR: [35, 16, 0],
  };

  // Named anchor presets in percentage of canvas (center of bot box)
  const POS_PRESETS = {
    'bottom-right': [82, 82],
    'bottom-left': [18, 82],
    'bottom-center': [50, 84],
    'center-right': [82, 54],
    'center-left': [18, 54],
    'top-right': [82, 24],
    'top-left': [18, 24],
    'center': [50, 56],
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smoothstep(x) { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function resolvePos(pos) {
    if (Array.isArray(pos) && pos.length >= 2) return [Number(pos[0]), Number(pos[1])];
    if (typeof pos === 'string' && POS_PRESETS[pos]) return POS_PRESETS[pos];
    return POS_PRESETS['bottom-right'];
  }

  function outlineAttrs(extraWidth) {
    return `stroke="${INK}" stroke-width="${extraWidth || 5}" stroke-linejoin="round" stroke-linecap="round"`;
  }

  function handArt(kind, ref) {
    if (kind === 'point') {
      return `<path d="M-21 109 C-33 122-27 143-12 148 C-1 153 14 145 15 134 L15 155 Q15 172 24 171 Q32 170 31 157 L30 121 Q29 108 19 103 Z" fill="${ref('white')}" ${outlineAttrs()}/>`;
    }
    if (kind === 'palm') {
      return `<g>
        <path d="M-22 108 Q-29 113-32 128 Q-35 142-25 141 L-15 133 L-17 155 Q-17 166-10 167 Q-3 168-2 157 L0 147 L2 163 Q4 172 11 170 Q18 168 16 159 L15 145 L20 158 Q23 165 29 162 Q35 158 31 148 L27 137 Q33 147 39 143 Q44 139 38 129 Q31 108 17 104 Z" fill="${ref('white')}" ${outlineAttrs()}/>
        <path d="M-15 133 Q-6 127 1 136 M-7 119 Q7 113 23 119" fill="none" stroke="#c8b5be" stroke-width="3.5" stroke-linecap="round"/>
      </g>`;
    }
    return `<g>
      <path d="M-19 105 Q-33 112-28 131 Q-20 152 2 150 Q23 147 26 130 Q32 112 18 105 Z" fill="${ref('white')}" ${outlineAttrs()}/>
      <path d="M-20 125 Q-11 116 1 128 M-15 135 Q-5 130-1 140 M0 133 Q10 129 15 137" fill="none" stroke="#a5929c" stroke-width="3.5" stroke-linecap="round"/>
    </g>`;
  }

  function armArt(side, rotation, elbow, hand, ref) {
    const id = side === -1 ? 'right-arm' : 'left-arm';
    const fid = side === -1 ? 'right-forearm' : 'left-forearm';
    const hid = side === -1 ? 'right-hand' : 'left-hand';
    return `<g id="${id}" transform="translate(${300 + side * 98} 410) scale(${-side} 1) rotate(${rotation.toFixed(2)})">
      <rect x="-21" y="14" width="42" height="65" rx="17" fill="${ref('rubber')}" ${outlineAttrs()}/>
      <path d="M-17 43 H17 M-15 52 H15" stroke="#716066" stroke-width="3" opacity=".8"/>
      <g id="${fid}" transform="rotate(${elbow.toFixed(2)} 0 55)">
        <path d="M-25 59 Q0 49 24 59 L30 89 Q29 107 15 112 L-13 112 Q-30 106-31 89Z" fill="${ref('white')}" ${outlineAttrs()}/>
        <path d="M-26 69 Q-8 77-13 105 L-23 100 Q-31 92-26 69Z" fill="${ref('orange')}"/>
        <path d="M-17 101 Q1 109 18 102 L18 113 Q0 120-17 113Z" fill="${ref('rubber')}" ${outlineAttrs()}/>
        <g id="${hid}">${handArt(hand, ref)}</g>
      </g>
      <ellipse rx="30" ry="28" fill="${ref('orange')}" ${outlineAttrs()}/>
      <path d="M-17-14 Q-7-21 7-16" fill="none" stroke="#ffe7a9" stroke-width="6" stroke-linecap="round"/>
    </g>`;
  }

  function legArt(side, ref) {
    const id = side === -1 ? 'right-leg' : 'left-leg';
    return `<g id="${id}" transform="translate(${300 + side * 62} 526) scale(${side} 1) rotate(-5)">
      <path d="M-25-7 H25 L32 59 Q8 74-29 60Z" fill="${ref('rubber')}" ${outlineAttrs()}/>
      <path d="M-12 6 L-10 56 M2 5 L5 55" stroke="#716066" stroke-width="4" opacity=".65"/>
      <path d="M-28 51 Q-3 64 30 51 Q54 67 65 115 L-38 119 Q-43 81-28 51Z" fill="${ref('white')}" ${outlineAttrs()}/>
      <path d="M-40 118 Q-38 91-13 91 Q18 92 40 112 Q60 106 67 117 L72 143 Q65 161-25 154 Q-48 152-40 118Z" fill="${ref('white')}" ${outlineAttrs()}/>
      <path d="M-42 135 Q-33 126-17 135 Q-6 140 13 140 Q28 139 43 127 Q59 123 69 129 L72 146 Q60 160-24 155 Q-41 153-42 135Z" fill="${ref('orange')}" ${outlineAttrs()}/>
      <path d="M-43 146 Q5 161 72 146 L69 157 Q60 170-24 166 Q-44 163-43 146Z" fill="${ref('rubber')}" ${outlineAttrs()}/>
      <path d="M44 135 Q54 130 61 133" stroke="#fff1bf" stroke-width="4" stroke-linecap="round"/>
    </g>`;
  }

  function jetThrusterArt(side, thrust, time, ref) {
    if (thrust <= 0.02) return '';
    // Boot sole centers in viewBox (0 0 600 840)
    const cx = 300 + side * 72;
    const cy = 692;
    const flicker = 0.85 + 0.28 * Math.sin(time * 42 + side * 1.9);
    const outerH = (58 + 38 * thrust) * flicker;
    const innerH = outerH * 0.58;
    const outerW = 24 + 10 * thrust;
    const innerW = outerW * 0.52;

    // 4 deterministic smoke puffs drifting downward/outward
    let smoke = '';
    for (let i = 0; i < 4; i++) {
      const phase = ((time * 2.6 + i * 0.25 + (side === 1 ? 0.12 : 0)) % 1);
      const sy = cy + 28 + phase * 110;
      const sx = cx + side * (phase * 18) + Math.sin(phase * 7 + i * 2) * 14;
      const r = (10 + phase * 28) * Math.min(1, thrust * 1.2);
      const op = (1 - phase) * 0.52 * thrust;
      smoke += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r.toFixed(1)}" fill="${ref('smoke')}" opacity="${op.toFixed(3)}"/>`;
    }

    const outerPath = `M ${cx - outerW} ${cy} Q ${cx - outerW * 0.55} ${cy + outerH * 0.65} ${cx} ${cy + outerH} Q ${cx + outerW * 0.55} ${cy + outerH * 0.65} ${cx + outerW} ${cy} Z`;
    const innerPath = `M ${cx - innerW} ${cy} Q ${cx - innerW * 0.4} ${cy + innerH * 0.65} ${cx} ${cy + innerH} Q ${cx + innerW * 0.4} ${cy + innerH * 0.65} ${cx + innerW} ${cy} Z`;
    return `<g opacity="${clamp(thrust * 1.25, 0, 1).toFixed(3)}">
      ${smoke}
      <path d="${outerPath}" fill="${ref('flame')}" opacity="0.95"/>
      <path d="${innerPath}" fill="#fff9db" opacity="0.95"/>
    </g>`;
  }

  function earArt(side, ref) {
    const id = side === -1 ? 'right-headphone' : 'left-headphone';
    return `<g id="${id}" transform="translate(${300 + side * 173} 263) rotate(${side * 8})">
      <ellipse rx="30" ry="65" fill="${ref('rubber')}" ${outlineAttrs()}/>
      <ellipse cx="${side * 11}" rx="25" ry="61" fill="${ref('orange')}" ${outlineAttrs()}/>
      <ellipse cx="${side * 15}" rx="14" ry="45" fill="${ref('ear')}" stroke="#ffca5d" stroke-width="5"/>
      <path d="M ${side * 16} -40 Q ${side * 32} -9 ${side * 19} 28" fill="none" stroke="#fff1b8" stroke-width="4" stroke-linecap="round"/>
    </g>`;
  }

  function eyeArt(side, pose, expression, ref) {
    const blink = side === -1 ? pose.blinkRight : pose.blinkLeft;
    const squeeze = Math.max(0.045, 1 - blink * 0.96);
    const enthusiastic = expression === 'enthusiastic';
    const smile = expression === 'happy' || enthusiastic || expression === 'laughing';
    const eyeY = 258 + (expression === 'confused' ? side * 5 : 0);
    const closed = expression === 'laughing' || blink > 0.79;
    const eyeScale = enthusiastic ? 1.09 : expression === 'surprised' ? 1.13 : expression === 'serious' ? 0.89 : 1;
    const brow = expression === 'serious'
      ? `M-24 ${-49 - side * 9} Q-3 -47 23 ${-49 + side * 9}`
      : expression === 'confused'
        ? `M-24 -47 Q-4 ${-60 + side * 10} 23 -46`
        : smile
          ? (enthusiastic ? 'M-24 -51 Q0 -79 24 -51' : 'M-23 -48 Q0 -70 23 -48')
          : `M-23 -48 Q0 ${expression === 'surprised' ? -77 : -66} 23 -47`;
    const inner = closed
      ? `<path d="${smile ? 'M-25 6 Q0-29 25 6' : 'M-22 2 Q0 13 22 2'}" fill="none" stroke="${ref('eye')}" stroke-width="10" stroke-linecap="round"/>`
      : `<g transform="scale(${eyeScale.toFixed(3)} ${(squeeze * eyeScale).toFixed(3)})">
          <ellipse rx="35" ry="43" fill="#f87208" opacity=".12"/>
          <ellipse rx="31" ry="40" fill="${ref('eye')}" stroke="#ff9c17" stroke-width="1.5"/>
          <ellipse cx="${expression === 'confused' ? 3 : 1}" cy="-3" rx="18" ry="29" fill="${ref('pupil')}"/>
          <ellipse cx="8" cy="-16" rx="8" ry="9" fill="#fff9ec"/>
          <circle cx="-9" cy="17" r="${enthusiastic ? 6 : 4}" fill="#ffc46a" opacity=".9"/>
        </g>`;
    return `<g id="${side === -1 ? 'right-eye' : 'left-eye'}" transform="translate(${300 + side * 73} ${eyeY})">
      <path d="${brow}" stroke="${ORANGE}" stroke-width="9" stroke-linecap="round" fill="none"/>
      ${inner}
    </g>`;
  }

  function renderBotSVG(uid, pose, expression, viseme, amplitude, thrust, time) {
    const ref = (name) => `url(#${uid}-${name})`;
    const speaking = viseme !== undefined || amplitude !== undefined;
    const enthusiastic = expression === 'enthusiastic';
    const smile = expression === 'happy' || enthusiastic || expression === 'laughing';

    let baseWidth, baseHeight, round;
    if (viseme && MOUTH_SHAPE[viseme]) {
      [baseWidth, baseHeight, round] = MOUTH_SHAPE[viseme];
    } else if (speaking) {
      const amp = clamp(amplitude || 0, 0, 1);
      if (amp <= 0.04) {
        // Silence while audio track is active -> closed smile, not open mouth!
        baseWidth = smile ? 44 : 29;
        baseHeight = 3;
        round = 0;
      } else {
        baseWidth = 34 + amp * 16;
        baseHeight = 4 + amp * 40;
        round = 0;
      }
    } else if (expression === 'surprised') {
      [baseWidth, baseHeight, round] = MOUTH_SHAPE.O;
    } else if (expression === 'laughing') {
      [baseWidth, baseHeight, round] = [53, 43, 0];
    } else if (smile) {
      [baseWidth, baseHeight, round] = enthusiastic ? [53, 36, 0] : [48, 30, 0];
    } else {
      [baseWidth, baseHeight, round] = [29, 3, 0];
    }

    const mouthWidth = baseWidth * 1.23;
    const mouthHeight = baseHeight * (speaking ? 1.16 : 1);
    const mouthY = 312;
    const smileCurve = smile ? 14 : 8;
    const mouthPath = `M ${(300 - mouthWidth / 2).toFixed(1)} ${mouthY} Q 300 ${mouthY + smileCurve} ${(300 + mouthWidth / 2).toFixed(1)} ${mouthY} C ${(300 + mouthWidth / 2 - 1).toFixed(1)} ${(mouthY + mouthHeight * 1.27).toFixed(1)} ${(300 - mouthWidth / 2 + 1).toFixed(1)} ${(mouthY + mouthHeight * 1.27).toFixed(1)} ${(300 - mouthWidth / 2).toFixed(1)} ${mouthY} Z`;

    let mouthMarkup;
    if (mouthHeight < 6) {
      const d = (expression === 'confused' && !speaking)
        ? 'M286 321 Q297 311 313 317'
        : `M${(300 - mouthWidth / 2).toFixed(1)} 316 Q300 ${smile ? 332 : 323} ${(300 + mouthWidth / 2).toFixed(1)} 316`;
      mouthMarkup = `<path d="${d}" fill="none" stroke="#ff9a26" stroke-width="4.5" stroke-linecap="round"/>`;
    } else if (round > 0) {
      mouthMarkup = `<ellipse cx="300" cy="${(mouthY + mouthHeight * 0.37).toFixed(1)}" rx="${(mouthWidth / 2).toFixed(1)}" ry="${(mouthHeight * 0.48).toFixed(1)}" fill="#8d3214" stroke="#ffb94c" stroke-width="3.5"/>`;
    } else {
      const teeth = mouthHeight > 11
        ? `<path d="M ${(300 - mouthWidth / 2).toFixed(1)} ${mouthY - 3} H ${(300 + mouthWidth / 2).toFixed(1)} V ${mouthY + 5} Q 300 ${mouthY + 12} ${(300 - mouthWidth / 2).toFixed(1)} ${mouthY + 5}Z" fill="#fff1d6"/>`
        : '';
      mouthMarkup = `<g>
        <path d="${mouthPath}" fill="#743016" stroke="#ffd385" stroke-width="3.5"/>
        <g clip-path="${ref('mouth-clip')}">
          <ellipse cx="302" cy="${(mouthY + mouthHeight * 0.84).toFixed(1)}" rx="${(mouthWidth * 0.49).toFixed(1)}" ry="${(mouthHeight * 0.43).toFixed(1)}" fill="#ff7442"/>
          ${teeth}
        </g>
      </g>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 840" width="100%" height="100%" role="img" aria-label="KAIS Bot">
      <defs>
        <linearGradient id="${uid}-white" x1="18%" y1="2%" x2="83%" y2="93%">
          <stop stop-color="#fffdfb"/><stop offset=".42" stop-color="#f8f2f2"/><stop offset=".78" stop-color="#e3d5db"/><stop offset="1" stop-color="#bba7b4"/>
        </linearGradient>
        <linearGradient id="${uid}-orange" x1="22%" y1="0%" x2="80%" y2="95%">
          <stop stop-color="#ffce45"/><stop offset=".45" stop-color="#ff970d"/><stop offset="1" stop-color="#ee5907"/>
        </linearGradient>
        <linearGradient id="${uid}-eye" x1="40%" y1="0%" x2="60%" y2="100%">
          <stop stop-color="#ffbc24"/><stop offset=".4" stop-color="#ff8510"/><stop offset=".7" stop-color="#fa7106"/><stop offset="1" stop-color="#ffda42"/>
        </linearGradient>
        <linearGradient id="${uid}-pupil" x2="0%" y2="100%"><stop stop-color="#281309"/><stop offset=".6" stop-color="#411b06"/><stop offset="1" stop-color="#980f00"/></linearGradient>
        <linearGradient id="${uid}-rubber" x1="0" y1="0" x2="100%" y2="96%"><stop stop-color="#42353b"/><stop offset=".5" stop-color="#2b252a"/><stop offset="1" stop-color="#1b171a"/></linearGradient>
        <linearGradient id="${uid}-screen" x1="15%" y1="0%" x2="80%" y2="100%"><stop stop-color="#423333"/><stop offset=".42" stop-color="#231a19"/><stop offset="1" stop-color="#160f0e"/></linearGradient>
        <radialGradient id="${uid}-ear"><stop stop-color="#341a0a"/><stop offset=".59" stop-color="#6f2c08"/><stop offset=".84" stop-color="#f57308"/><stop offset="1" stop-color="#ffb431"/></radialGradient>
        <linearGradient id="${uid}-flame" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#fff7b2"/><stop offset=".35" stop-color="#ffae1a"/><stop offset="1" stop-color="#ef4444"/></linearGradient>
        <radialGradient id="${uid}-smoke"><stop stop-color="#f1f5f9" stop-opacity=".9"/><stop offset="1" stop-color="#94a3b8" stop-opacity="0"/></radialGradient>
        <clipPath id="${uid}-mouth-clip"><path d="${mouthPath}"/></clipPath>
      </defs>
      <g id="thrusters">${jetThrusterArt(-1, thrust, time, ref)}${jetThrusterArt(1, thrust, time, ref)}</g>
      <g id="legs">${legArt(-1, ref)}${legArt(1, ref)}</g>
      <g id="upper-body" transform="translate(0 ${pose.bodyY.toFixed(2)})">
        <g id="arms">${armArt(-1, pose.rightArm, pose.rightElbow, pose.rightHand, ref)}${armArt(1, pose.leftArm, pose.leftElbow, pose.leftHand, ref)}</g>
        <g id="torso">
          <path d="M217 391 Q300 366 383 391 Q412 413 408 482 Q404 537 356 552 Q300 568 244 552 Q197 538 192 482 Q188 413 217 391 Z" fill="${ref('white')}" ${outlineAttrs()}/>
          <path d="M199 476 Q226 469 247 492 Q259 506 269 548 Q213 537 202 509Z M401 476 Q374 469 353 492 Q341 506 331 548 Q387 537 398 509Z" fill="${ref('orange')}"/>
          <path d="M227 440 Q223 501 249 540 M373 440 Q377 501 351 540" stroke="#bcabb4" stroke-width="4.5" fill="none" opacity=".7"/>
          <path d="M247 545 Q300 559 353 545" fill="none" stroke="#fffaf9" stroke-width="4" stroke-linecap="round"/>
          <g id="kais-chip">
            <rect x="253" y="431" width="94" height="77" rx="17" fill="${ref('rubber')}" ${outlineAttrs()}/>
            <rect x="265" y="442" width="70" height="55" rx="12" fill="${ref('orange')}" stroke="#ffae31" stroke-width="2"/>
            <path d="M283 436V427 M300 436V427 M317 436V427 M283 502V511 M300 502V511 M317 502V511 M256 457H247 M256 480H247 M344 457H353 M344 480H353" stroke="#ff9e18" stroke-width="4" stroke-linecap="round"/>
            <text x="300" y="478" fill="white" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24">KAIS</text>
          </g>
          <ellipse cx="300" cy="386" rx="48" ry="16" fill="${ref('rubber')}" ${outlineAttrs()}/>
        </g>
        <g id="head" transform="translate(0 ${pose.headY.toFixed(2)}) rotate(${pose.headAngle.toFixed(2)} 300 370)">
          <g id="antenna">
            <path d="M355 114 L405 56 L418 68 L372 125 Z" fill="${ref('rubber')}" ${outlineAttrs()}/>
            <path d="M365 114 L408 64" stroke="#817078" stroke-width="4" stroke-linecap="round"/>
            <circle cx="419" cy="51" r="26" fill="${ref('orange')}" ${outlineAttrs()}/>
            <ellipse cx="413" cy="41" rx="8" ry="5.5" transform="rotate(-18 413 41)" fill="#ffe9a0"/>
          </g>
          ${earArt(-1, ref)}${earArt(1, ref)}
          <g id="head-shell">
            <path d="M300 84 C396 83 463 142 477 225 C492 300 473 353 428 374 C392 391 208 391 172 374 C127 353 108 300 123 225 C137 142 204 83 300 84Z" fill="${ref('white')}" ${outlineAttrs(7)}/>
            <path d="M143 229 C151 160 203 101 270 97 M331 97 C395 106 450 161 458 228 M138 306 Q144 350 185 368 Q222 380 292 380" fill="none" stroke="#fffdfd" stroke-width="6" stroke-linecap="round"/>
            <path d="M198 117 Q181 129 173 155 M404 119 Q420 133 428 156" fill="none" stroke="#cbbbca" stroke-width="3"/>
            <path d="M263 89 Q300 82 342 90 L330 116 Q325 124 319 124 H266 Q255 123 255 114Z" fill="${ref('orange')}" stroke="#b84309" stroke-width="3" stroke-linejoin="round"/>
            <path d="M265 96 Q296 90 327 96" fill="none" stroke="#ffdb79" stroke-width="4" stroke-linecap="round"/>
          </g>
          <path id="face-screen" d="M171 185 C189 164 225 150 251 159 Q300 175 349 159 C378 151 411 164 429 185 C454 214 469 292 439 330 C415 366 185 366 161 330 C131 292 146 214 171 185Z" fill="${ref('screen')}" stroke="#a4919c" stroke-width="9"/>
          <path d="M171 185 C189 164 225 150 251 159 Q300 175 349 159 C378 151 411 164 429 185 C454 214 469 292 439 330 C415 366 185 366 161 330 C131 292 146 214 171 185Z" fill="none" stroke="${INK}" stroke-width="4"/>
          <path d="M170 217 Q178 195 198 186" fill="none" stroke="#fff" opacity=".27" stroke-width="7" stroke-linecap="round"/>
          <g id="eyes">${eyeArt(-1, pose, expression, ref)}${eyeArt(1, pose, expression, ref)}</g>
          <path id="cheeks" d="M175 300 l-5 9 m15-8-5 9 m15-8-5 9 M412 302 l-5 9 m15-10-5 9 m15-10-5 9" fill="none" stroke="#ff7710" stroke-width="4.5" stroke-linecap="round" opacity="${smile ? 0.92 : 0.49}"/>
          <g id="mouth">${mouthMarkup}</g>
        </g>
      </g>
    </svg>`;
  }

  function computeGestureOffsets(gesture, time, local, speakingBob) {
    const ease = smoothstep(local / 0.34);
    const out = { rightArm: 0, leftArm: 0, rightElbow: 0, leftElbow: 0, headAngle: 0, rightHand: 'rest', leftHand: 'rest' };
    if (gesture === 'wave') {
      out.rightArm = ease * (87 + 6 * Math.sin(local * 13));
      out.rightElbow = ease * (31 + 14 * Math.sin(local * 13 + 0.75));
      out.rightHand = 'palm';
    } else if (gesture === 'point') {
      out.leftArm = ease * (49 + 2.2 * Math.sin(local * 5));
      out.leftElbow = ease * 9;
      out.leftHand = 'point';
    } else if (gesture === 'point-left') {
      out.rightArm = ease * (51 + 2.2 * Math.sin(local * 5));
      out.rightElbow = ease * 9;
      out.rightHand = 'point';
    } else if (gesture === 'point-up') {
      out.rightArm = ease * (75 + 4 * Math.sin(time * 5));
      out.rightElbow = ease * 32;
      out.rightHand = 'point';
      out.headAngle = -ease * 7;
    } else if (gesture === 'talk') {
      out.rightArm = 22 + 13 * Math.sin(time * 4.5) + speakingBob * 17;
      out.rightElbow = 11 + 9 * Math.sin(time * 5.3);
      out.rightHand = 'palm';
      out.leftArm = 22 + 14 * Math.sin(time * 4.5 + Math.PI) + speakingBob * 13;
      out.leftElbow = ease * (7 + 5 * Math.sin(local * 5 + 0.4));
      out.leftHand = 'palm';
    } else if (gesture === 'fly') {
      out.rightArm = 40 + 11 * Math.sin(time * 10);
      out.leftArm = 37 - 11 * Math.sin(time * 10);
      out.rightHand = 'palm';
      out.leftHand = 'palm';
    }
    return out;
  }

  function mountKAISBot(container, cfg) {
    const uid = 'kais-bot-svg';
    const W = cfg.canvasWidth || 1080;
    const H = cfg.canvasHeight || 1920;
    const minSide = Math.min(W, H);
    const botW = Math.round(minSide * (cfg.scale || 0.30));
    const botH = Math.round(botW * (840 / 600));

    const el = document.createElement('div');
    el.id = 'kais-bot-sprite';
    el.style.cssText = `position:absolute;width:${botW}px;height:${botH}px;pointer-events:none;z-index:999;transform-origin:center center;filter:drop-shadow(0 18px 28px rgba(0,0,0,.35));`;
    container.appendChild(el);

    const defaultPos = resolvePos(cfg.position || 'bottom-right');
    const defaultExpr = cfg.default_expression || 'happy';
    const cues = Array.isArray(cfg.cues) ? cfg.cues.slice().sort((a, b) => (a.t || 0) - (b.t || 0)) : [];
    const moves = Array.isArray(cfg.moves) ? cfg.moves.slice().sort((a, b) => (a.t || 0) - (b.t || 0)) : [];
    const amps = Array.isArray(cfg.amplitudes) ? cfg.amplitudes : null;
    const sampleFps = cfg.sampleFps || 30;
    const visemes = Array.isArray(cfg.visemes) ? cfg.visemes : null;

    function evalMovement(time) {
      let x = defaultPos[0], y = defaultPos[1];
      let vx = 0, vy = 0, thrust = 0;
      let curPos = defaultPos;
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const t0 = Number(m.t || 0);
        const dur = Math.max(0.25, Number(m.dur || 0.85));
        const target = resolvePos(m.to);
        if (time < t0) break;
        if (time >= t0 + dur) {
          curPos = target;
          x = target[0]; y = target[1];
        } else {
          const p = (time - t0) / dur;
          const s = smoothstep(p);
          x = lerp(curPos[0], target[0], s);
          y = lerp(curPos[1], target[1], s) - Math.sin(p * Math.PI) * 3.5; // slight arc lift
          vx = (target[0] - curPos[0]) / dur;
          vy = (target[1] - curPos[1]) / dur;
          // Jet flame peaks smoothly during travel
          thrust = Math.sin(p * Math.PI);
          return { x, y, vx, vy, thrust, moving: true };
        }
      }
      return { x, y, vx: 0, vy: 0, thrust: 0, moving: false };
    }

    function renderAt(time) {
      const mv = evalMovement(time);

      // Active cue for expression, gesture, headMovement
      let activeCue = { t: 0, expression: defaultExpr, gesture: 'talk', head: 'idle' };
      let prevCue = activeCue;
      for (let i = 0; i < cues.length; i++) {
        if (time >= (cues[i].t || 0)) {
          prevCue = activeCue;
          activeCue = {
            t: cues[i].t || 0,
            expression: cues[i].expression || activeCue.expression,
            gesture: cues[i].gesture || activeCue.gesture,
            head: cues[i].head || 'idle',
          };
        } else {
          break;
        }
      }

      // Audio lip-sync
      let amplitude;
      let viseme;
      let isSpeaking = false;
      if (amps && amps.length > 0) {
        const sample = time * sampleFps;
        const lo = Math.floor(sample);
        if (lo >= 0 && lo < amps.length) {
          const mix = sample - lo;
          const a0 = amps[lo] || 0;
          const a1 = amps[Math.min(amps.length - 1, lo + 1)] || 0;
          amplitude = clamp(a0 * (1 - mix) + a1 * mix, 0, 1);
          isSpeaking = amplitude > 0.05;
        }
      }
      if (visemes && visemes.length > 0) {
        const hit = visemes.find((c) => time >= c.start && time < c.end);
        if (hit) {
          viseme = hit.viseme;
          if (viseme !== 'closed') isSpeaking = true;
        }
      }

      const effectiveGesture = mv.moving ? 'fly' : (isSpeaking ? (activeCue.gesture || 'talk') : (activeCue.gesture === 'talk' ? 'idle' : activeCue.gesture));
      const local = Math.max(0, time - activeCue.t);
      const blend = smoothstep(local / 0.35);

      const blinkDist = Math.abs(((time + 0.75) % 2.92) - 1.46);
      const blinkAmount = Math.max(0, 1 - blinkDist / 0.123);
      const headIdle = Math.sin(time * 3.1);
      const speakingBob = isSpeaking ? (amplitude || 0.55) : 0;

      const curOff = computeGestureOffsets(effectiveGesture, time, local, speakingBob);
      const prevOff = computeGestureOffsets(prevCue.gesture || 'idle', time, 1.0, speakingBob);

      const pose = {
        ...REST_POSE,
        bodyY: 1.8 * Math.sin(time * 3.4) - speakingBob * 2 - mv.thrust * 6,
        headY: 3 * headIdle - speakingBob * 5,
        headAngle: 2.2 * headIdle + lerp(prevOff.headAngle, curOff.headAngle, blend) + (activeCue.head === 'tilt' ? blend * 9 : 0),
        rightArm: REST_POSE.rightArm + 3 * Math.sin(time * 3.7) + lerp(prevOff.rightArm, curOff.rightArm, blend),
        leftArm: REST_POSE.leftArm + 3 * Math.cos(time * 3.1) + lerp(prevOff.leftArm, curOff.leftArm, blend),
        rightElbow: lerp(prevOff.rightElbow, curOff.rightElbow, blend),
        leftElbow: lerp(prevOff.leftElbow, curOff.leftElbow, blend),
        rightHand: curOff.rightHand,
        leftHand: curOff.leftHand,
        blinkLeft: blinkAmount,
        blinkRight: blinkAmount,
      };
      if (activeCue.head === 'nod') {
        pose.headY += blend * (1 - Math.cos(local * 11)) * 6;
      }

      const px = (mv.x / 100) * W - botW / 2;
      const py = (mv.y / 100) * H - botH / 2;
      const tiltDeg = mv.moving ? clamp(mv.vx * 0.28, -14, 14) : 0;
      el.style.left = `${px.toFixed(1)}px`;
      el.style.top = `${py.toFixed(1)}px`;
      el.style.transform = `rotate(${tiltDeg.toFixed(2)}deg)`;
      const hasAudioTrack = (amps && amps.length > 0) || (visemes && visemes.length > 0);
      el.innerHTML = renderBotSVG(uid, pose, activeCue.expression || defaultExpr, viseme, hasAudioTrack ? (amplitude || 0) : undefined, mv.thrust, time);
    }

    renderAt(0);
    return { renderAt, element: el };
  }

  global.KAISBot = { mount: mountKAISBot, POS_PRESETS };
})(window);
