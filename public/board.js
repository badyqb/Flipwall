const GEOM = {
  tileW: 0.68, gapX: 0.11, gapY: 0.17,
  radius: 0.05, crease: 0.022, lip: 0.010,
  capHeight: 0.46, baseline: 0.73,
  stack1: 0.010, stack2: 0.030,
  fit: 0.88
};

const THEMES = {
  black: {
    face: '#1C1C1E', faceHi: '#232326', faceB: '#1A1A1C', faceLo: '#121213',
    housing: '#070708', crease: '#020202', lip: 'rgba(255,255,255,0.06)',
    stack: '#2B2B2E', pin: '#3A3A3D',
    glyph: '#EDE6D6', font: '"DM Mono"', weight: 500, capRatio: 0.70,
    frame: '#0F0F10', framePad: 0.5, frameRadius: 0.12,
    backdrop: ['#141518', '#0A0A0C'], shadow: 0.6,
    occl: 0.28, cast: 0.35, fallDark: 0.55, riseLight: 0.10, edge: '#4A4A4F',
  },
  solari: {
    face: '#2A2B2D', faceHi: '#313235', faceB: '#28292B', faceLo: '#1E1F21',
    housing: '#0C0D0E', crease: '#050506', lip: 'rgba(255,255,255,0.08)',
    stack: '#3B3C40', pin: '#55575C',
    glyph: '#F2B01E', font: '"Schibsted Grotesk"', weight: 700, capRatio: 0.72,
    frame: '#1C1D1F', framePad: 0.9, frameRadius: 0.06,
    backdrop: ['#303236', '#1B1C1F'], shadow: 0.5,
    occl: 0.30, cast: 0.35, fallDark: 0.50, riseLight: 0.10, edge: '#5A5C61',
  },
  white: {
    face: '#F0EDE6', faceHi: '#F7F5F0', faceB: '#ECE9E2', faceLo: '#DEDAD2',
    housing: '#B9B4AB', crease: '#7F7A72', lip: 'rgba(255,255,255,0.7)',
    stack: '#D3CEC5', pin: '#9C978F',
    glyph: '#18181B', font: '"DM Mono"', weight: 500, capRatio: 0.70,
    frame: '#E7E3DB', framePad: 0.5, frameRadius: 0.12,
    backdrop: ['#D5D1C9', '#C3BEB5'], shadow: 0.28,
    occl: 0.16, cast: 0.22, fallDark: 0.30, riseLight: 0.18, edge: '#FFFFFF',
  }
};

// Airport style: the same board with bold lettering, taller tiles and flat colours
const CLASSIC_GEOM = { ...GEOM };
const AIRPORT_GEOM = { tileW: 0.667, gapX: 0.08, gapY: 0.08, radius: 0.067, crease: 0.025, capHeight: 0.42, baseline: 0.71, fit: 0.95 };
const airport = (wall, top, bottom, crease, glyph) => ({
  ...THEMES.black, faceHi: top, faceB: bottom, crease, glyph, lip: 'transparent', stack: 'transparent',
  font: '"Figtree"', weight: 800, capRatio: 0.70, framePad: 0.02, backdrop: [wall, wall],
});
THEMES['airport-black'] = airport('#141414', '#303030', '#262626', '#000000', '#FFE9A8');
THEMES['airport-solari'] = airport('#0C0C0C', '#232323', '#1B1B1B', '#000000', '#FFC917');
THEMES['airport-white'] = airport('#D9D5CB', '#FFFFFF', '#F3F0E8', '#8F8B80', '#141414');

const FOLD = { step: 70, final: 160, settle: 90, maxSteps: 10 };

const CHARSET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-:/@#&()\'';

class Atlas {
  constructor() {
    this._cache = new Map();
  }

  key(ch, h, theme, half) {
    return `${ch}|${h}|${theme}|${half}`;
  }

  get(ch, h, theme, half) {
    const k = this.key(ch, h, theme, half);
    if (this._cache.has(k)) return this._cache.get(k);

    const W = Math.round(h * GEOM.tileW);
    const H = h;
    const oc = document.createElement('canvas');
    oc.width = W; oc.height = H;
    const cx = oc.getContext('2d');

    const T = THEMES[theme];
    const r = Math.round(h * GEOM.radius);

    // Pick face colour by half
    const faceColor = half === 'top' ? T.faceHi : T.faceB;

    // Draw tile face with rounded corners (clip to half)
    cx.save();
    if (half === 'top') {
      cx.rect(0, 0, W, H / 2);
    } else {
      cx.rect(0, H / 2, W, H / 2);
    }
    cx.clip();

    // Rounded rect face
    cx.beginPath();
    cx.roundRect(0, 0, W, H, r);
    cx.fillStyle = faceColor;
    cx.fill();

    // Subtle vertical gradient on face
    if (half === 'top') {
      const g = cx.createLinearGradient(0, 0, 0, H / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.04)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g;
      cx.fill();
    } else {
      const g = cx.createLinearGradient(0, H / 2, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0.0)');
      cx.fillStyle = g;
      cx.fill();
    }

    cx.restore();

    // Draw glyph
    if (ch.trim()) {
      const capH = h * GEOM.capHeight;
      const baseline = h * GEOM.baseline;
      const fontSize = capH / (T.capRatio || 0.70);
      cx.font = `${T.weight} ${fontSize}px ${T.font}, monospace`;
      cx.fillStyle = T.glyph;
      cx.textAlign = 'center';
      cx.textBaseline = 'alphabetic';

      cx.save();
      if (half === 'top') {
        cx.rect(0, 0, W, H / 2 - 0.5);
        cx.clip();
      } else {
        cx.rect(0, H / 2 + 0.5, W, H / 2);
        cx.clip();
      }
      cx.fillText(ch, W / 2, baseline);
      cx.restore();
    }

    this._cache.set(k, oc);
    return oc;
  }

  clear() { this._cache.clear(); }
}

/* ═══════════════════════════════════════════
   PHYSICS
═══════════════════════════════════════════ */

function thetaAt(t) {
  return Math.PI * Math.pow(Math.min(1, Math.max(0, t)), 1.35);
}

/* ═══════════════════════════════════════════
   BOARD RENDERER
═══════════════════════════════════════════ */

class Board {
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts; // { rows, cols, theme }
    this.atlas = new Atlas();
    this.cells = []; // [row][col] = { shown, target, flap: { from, to, t, phase } | null }
    this._raf = null;
    this._lastTime = null;
    this.paused = false;
    this._H = 0; // tile height in device pixels
    this._W = 0; // tile width in device pixels
    this._ox = 0; // board origin x
    this._oy = 0; // board origin y

    this._initCells();
    this._resize();
    if (!opts.width) window.addEventListener('resize', () => this._resize());
  }

  _initCells() {
    const { rows, cols } = this.opts;
    this.cells = [];
    for (let r = 0; r < rows; r++) {
      this.cells[r] = [];
      for (let c = 0; c < cols; c++) {
        this.cells[r][c] = { shown: ' ', target: ' ', flap: null, pace: 0.92 + Math.random() * 0.16 };
      }
    }
  }

  _resize() {
    const dpr = this.opts.width ? 1 : window.devicePixelRatio || 1;
    const W = this.opts.width || window.innerWidth;
    const H = this.opts.height || window.innerHeight;
    this._dpr = dpr;
    const { rows, cols } = this.opts;
    const pad = 1.5; // in tile-height units
    const uw = cols * GEOM.tileW + (cols - 1) * GEOM.gapX + 2 * GEOM.framePadH(this.opts.theme);
    const uh = rows + (rows - 1) * GEOM.gapY + 2 * GEOM.framePadV(this.opts.theme);
    let h = Math.floor(Math.min(W * GEOM.fit / uw, H * GEOM.fit / uh));
    h = Math.max(h, 24);
    this._H = h;
    this._W = Math.round(h * GEOM.tileW);

    const boardW = cols * this._W + (cols - 1) * Math.round(h * GEOM.gapX);
    const boardH = rows * h + (rows - 1) * Math.round(h * GEOM.gapY);
    this._ox = Math.round((W - boardW) / 2);
    this._oy = Math.round((H - boardH) / 2);

    this.canvas.width = W * dpr;
    this.canvas.height = H * dpr;
    this.canvas.style.width = W + 'px';
    this.canvas.style.height = H + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.atlas.clear();
    this._full = true;
    this._draw();
  }

  setTheme(theme) {
    this.opts.theme = theme;
    this.atlas.clear();
    this._resize();
  }

  // Set target text for all rows
  setRows(texts) {
    const { rows, cols } = this.opts;
    for (let r = 0; r < rows; r++) {
      const line = (texts[r] || '').toUpperCase().padEnd(cols, ' ').slice(0, cols);
      for (let c = 0; c < cols; c++) {
        const ch = CHARSET.includes(line[c]) ? line[c] : ' ';
        if (this.cells[r][c].target !== ch) {
          this.cells[r][c].target = ch;
          if (!this.cells[r][c].flap) {
            this._startFlap(r, c, 0);
          }
        }
      }
    }
  }

  _startFlap(row, col, stepDelay) {
    const cell = this.cells[row][col];
    if (cell.shown === cell.target) return;

    cell.was = cell.shown;
    const shownIdx = CHARSET.indexOf(cell.shown);
    const targetIdx = CHARSET.indexOf(cell.target);
    const si = shownIdx < 0 ? 0 : shownIdx;
    const ti = targetIdx < 0 ? 0 : targetIdx;
    const steps = ((ti - si) + CHARSET.length) % CHARSET.length || CHARSET.length;
    const stepsToAnimate = Math.min(steps, FOLD.maxSteps);
    const skipSteps = steps - stepsToAnimate;

    // Skip ahead if many steps
    if (skipSteps > 0) {
      const newIdx = (si + skipSteps) % CHARSET.length;
      cell.shown = CHARSET[newIdx];
    }

    cell.flap = {
      from: cell.shown,
      to: CHARSET[(CHARSET.indexOf(cell.shown) + 1) % CHARSET.length],
      t: 0,
      phase: 'animating',
      delay: stepDelay,
      remaining: stepsToAnimate - 1,
      col,
    };
  }

  _scheduleAll(texts) {
    const { rows, cols } = this.opts;
    for (let r = 0; r < rows; r++) {
      const line = (texts[r] || '').toUpperCase().padEnd(cols, ' ').slice(0, cols);
      for (let c = 0; c < cols; c++) {
        const ch = CHARSET.includes(line[c]) ? line[c] : ' ';
        this.cells[r][c].target = ch;
        if (this.cells[r][c].shown !== ch) {
          const delay = c * 22 + Math.random() * 30;
          this._startFlap(r, c, delay);
        } else if (this.cells[r][c].flap) {
          // Already on the right letter, but still turning for the message before: stop here
          this.cells[r][c].flap = null;
          this.cells[r][c].moved = true;
        }
      }
    }
  }

  showTexts(texts) {
    this._scheduleAll(texts);
    if (!this._raf) this._startLoop();
  }

  // Show text with no animation
  setNow(texts) {
    this.cells.forEach((row, r) => row.forEach((cell, c) => {
      const ch = (texts[r] || '').toUpperCase()[c] || ' ';
      cell.shown = cell.target = CHARSET.includes(ch) ? ch : ' ';
      cell.flap = null;
    }));
    this._full = true;
    this._draw();
  }

  _startLoop() {
    this._lastTime = performance.now();
    const loop = (now) => {
      this._raf = requestAnimationFrame(loop);
      if (!this.paused) {
        const dt = Math.min(now - this._lastTime, 100);
        this._lastTime = now;
        this._tick(dt);
      }
      this._draw();
      if (!this.cells.some(row => row.some(cell => cell.flap))) this.stopLoop();
    };
    this._raf = requestAnimationFrame(loop);
  }

  stopLoop() {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
  }

  _tick(dt) {
    const { rows, cols } = this.opts;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = this.cells[r][c];
        if (!cell.flap) continue;
        const fl = cell.flap;

        // Handle delay
        if (fl.delay > 0) { fl.delay -= dt; continue; }

        const isFinal = fl.remaining === 0;
        const dur = (isFinal ? FOLD.final : FOLD.step) * (THEMES[this.opts.theme].painter ? cell.pace : 1);
        fl.t += dt / dur;

        if (fl.t >= 1) {
          // Flip complete
          cell.shown = fl.to;

          if (fl.remaining > 0) {
            const nextTo = CHARSET[(CHARSET.indexOf(fl.to) + 1) % CHARSET.length];
            cell.flap = {
              from: fl.to, to: nextTo,
              t: 0, phase: 'animating',
              delay: 0,
              remaining: fl.remaining - 1,
              col: c,
            };
          } else {
            cell.flap = null;
          }
        }
      }
    }
  }

  _cellX(c) {
    return this._ox + c * (this._W + Math.round(this._H * GEOM.gapX));
  }

  _cellY(r) {
    return this._oy + r * (this._H + Math.round(this._H * GEOM.gapY));
  }

  _draw() {
    const ctx = this.ctx;
    const W = this.canvas.width / this._dpr;
    const H = this.canvas.height / this._dpr;
    const T = THEMES[this.opts.theme];
    if (T.painter) { T.painter.draw(this, T, W, H); return; }

    // Background
    if (T.backdrop && T.backdrop.length === 2) {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, T.backdrop[0]);
      bg.addColorStop(1, T.backdrop[1]);
      ctx.fillStyle = bg;
    } else {
      ctx.fillStyle = T.frame || '#0A0A0C';
    }
    ctx.fillRect(0, 0, W, H);

    const { rows, cols } = this.opts;
    const h = this._H;
    const w = this._W;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = this._cellX(c);
        const y = this._cellY(r);
        this._drawCell(ctx, x, y, w, h, r, c, T);
      }
    }
  }

  _drawCell(ctx, x, y, w, h, r, c, T) {
    const cell = this.cells[r][c];
    const fl = cell.flap;

    // Draw static bottom half (shown char)
    const botTop = this.atlas.get(cell.shown, h, this.opts.theme, 'bot');
    ctx.drawImage(botTop, x, y);

    // Draw static top half (shown char)
    const topHalf = this.atlas.get(cell.shown, h, this.opts.theme, 'top');
    ctx.drawImage(topHalf, x, y);

    if (!fl || fl.delay > 0) {
      this._drawCreaseAndDetails(ctx, x, y, w, h, T);
      return;
    }

    // Draw the flipping flap
    const theta = thetaAt(fl.t);
    const half = Math.PI / 2;

    if (theta < half) {
      // Top flap rotating from 0 → 90°: "from" char top half folding down
      const progress = theta / half; // 0..1
      const scaleY = Math.cos(theta);

      // Bottom half stays: drawn above (cell.shown bottom)
      // Top of "from" char, folding down (shrinking from top)
      const fromTop = this.atlas.get(fl.from, h, this.opts.theme, 'top');

      ctx.save();
      ctx.translate(x, y + h / 2);
      ctx.scale(1, scaleY);
      ctx.translate(0, -h / 2);
      ctx.drawImage(fromTop, 0, 0);
      ctx.restore();

      // Occlusion shadow on bottom half
      const occ = T.occl * progress;
      ctx.fillStyle = `rgba(0,0,0,${occ})`;
      ctx.fillRect(x, y + h / 2, w, h / 2);

    } else {
      // Top flap past 90°: "to" char top half revealed (scaling from bottom up)
      const progress = (theta - half) / half; // 0..1
      const scaleY = Math.cos(Math.PI - theta); // 0..1

      // Draw "to" char bottom half as the bottom
      const toBot = this.atlas.get(fl.to, h, this.opts.theme, 'bot');
      ctx.drawImage(toBot, x, y);

      // Draw "to" char top half, animating in from fold
      const toTop = this.atlas.get(fl.to, h, this.opts.theme, 'top');

      ctx.save();
      ctx.translate(x, y + h / 2);
      ctx.scale(1, scaleY);
      ctx.translate(0, -h / 2);
      ctx.drawImage(toTop, 0, 0);
      ctx.restore();

      // Fall shadow on top of bottom half
      const castAmt = T.cast * (1 - progress);
      ctx.fillStyle = `rgba(0,0,0,${castAmt})`;
      ctx.fillRect(x, y + h / 2, w, h / 2);

      // Flap itself may darken as it falls
      const darkAmt = T.fallDark * (1 - progress);
      ctx.fillStyle = `rgba(0,0,0,${darkAmt})`;
      ctx.save();
      ctx.translate(x, y + h / 2);
      ctx.scale(1, scaleY);
      ctx.translate(0, -h / 2);
      ctx.fillRect(0, 0, w, h / 2);
      ctx.restore();
    }

    this._drawCreaseAndDetails(ctx, x, y, w, h, T);
  }

  _drawCreaseAndDetails(ctx, x, y, w, h, T) {
    const creaseH = Math.max(1, Math.round(h * GEOM.crease));

    // Crease (dark line at midpoint)
    ctx.fillStyle = T.crease;
    ctx.fillRect(x, y + h / 2 - Math.floor(creaseH / 2), w, creaseH);

    // Lip highlight below crease
    const lipH = Math.max(1, Math.round(h * GEOM.lip));
    ctx.fillStyle = T.lip;
    ctx.fillRect(x, y + h / 2 + Math.ceil(creaseH / 2), w, lipH);

    // Stack edges (peeking flaps below tile)
    const s1 = Math.round(h * GEOM.stack1);
    const s2 = Math.round(h * GEOM.stack2);
    ctx.fillStyle = T.stack;
    ctx.fillRect(x, y + h + s1, w, 2);
    ctx.fillRect(x, y + h + s2, w, 2);
  }
}

GEOM.framePadH = GEOM.framePadV = theme => (THEMES[theme] || THEMES.black).framePad || 0.5;

/* ═══════════════════════════════════════════
   PITCH BLACK: tiles with weight, light and perspective
═══════════════════════════════════════════ */

const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

const REAL = {
  // Everything behind the flaps, painted once: wall, housing, wells and the shadows in them
  back(board, T, W, H) {
    const k = board._dpr, c = board._back = sheet(W * k, H * k), g = c.getContext('2d'), h = board._H, w = board._W, d = T.depth;
    g.scale(k, k);
    const wall = g.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, T.wall[0]);
    wall.addColorStop(1, T.wall[1]);
    g.fillStyle = wall;
    g.fillRect(0, 0, W, H);
    if (!d) return;
    board.cells.forEach((row, r) => row.forEach((_, i) => {
      const x = board._cellX(i), y = board._cellY(r), e = Math.min(h * 0.03, h * GEOM.gapX * 0.4), rad = h * 0.06;
      // Well cut into the housing: dark inside, light on its lower lip
      g.fillStyle = T.lip;
      g.beginPath(); g.roundRect(x - e, y - e + h * 0.012, w + e * 2, h + e * 2, rad); g.fill();
      g.fillStyle = T.well;
      g.beginPath(); g.roundRect(x - e, y - e, w + e * 2, h + e * 2, rad); g.fill();
      // Shadow the tile throws below itself
      g.save();
      g.shadowColor = `rgba(0,0,0,${0.45 + d * 0.2})`;
      g.shadowBlur = h * 0.05 * d * k;
      g.shadowOffsetY = h * 0.03 * d * k;
      g.fillStyle = '#000';
      g.beginPath(); g.roundRect(x, y, w, h, h * 0.045); g.fill();
      g.restore();
    }));
  },

  // One half of a tile, drawn at screen resolution and reused
  half(board, T, ch, lower) {
    const key = 'real' + ch + lower, cache = board.atlas._cache;
    if (cache.has(key)) return cache.get(key);
    const k = board._dpr, w = board._W * k, h = board._H * k, m = h / 2, r = h * 0.045, d = T.depth;
    const c = sheet(w, m), g = c.getContext('2d');
    g.translate(0, lower ? -m : 0);
    g.beginPath();
    g.roundRect(0, 0, w, h, r);
    // Notches where the axle sits
    const nw = w * 0.045, nh = h * 0.05;
    g.rect(0, m - nh, nw, nh * 2);
    g.rect(w - nw, m - nh, nw, nh * 2);
    g.clip('evenodd');
    const fade = (from, to, stops) => { const f = g.createLinearGradient(0, from, 0, to); stops.forEach(([at, colour]) => f.addColorStop(at, colour)); return f; };
    g.fillStyle = fade(lower ? m : 0, lower ? h : m, [[0, (lower ? T.low : T.up)[0]], [1, (lower ? T.low : T.up)[1]]]);
    g.fillRect(0, 0, w, h);
    // Light falls from above: strongly on the flap, lightly on the printed letter
    const s = d * T.shade, shadow = much => {
      g.fillStyle = lower
        ? fade(m, h, [[0, `rgba(0,0,0,${0.4 * much})`], [0.22, `rgba(0,0,0,${0.1 * much})`], [0.6, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${0.1 * much})`]])
        : fade(0, m, [[0, 'rgba(0,0,0,0)'], [0.4, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${0.16 * much})`]]);
      g.fillRect(0, 0, w, h);
    };
    if (d) shadow(s);
    if (ch !== ' ') {
      g.fillStyle = T.glyph;
      g.font = `${T.weight} ${h * GEOM.capHeight / T.capRatio}px ${T.font}, sans-serif`;
      g.textAlign = 'center';
      g.fillText(ch, w / 2, h * GEOM.baseline, w * 0.86);
    }
    if (d) {
      shadow(s * 0.35);
      // Bevelled sides
      const b = Math.max(1, h * 0.009 * d);
      g.fillStyle = `rgba(255,255,255,${0.07 * d})`;
      g.fillRect(0, 0, b, h);
      g.fillStyle = `rgba(0,0,0,${0.22 * s})`;
      g.fillRect(w - b, 0, b, h);
      if (lower) g.fillRect(0, h - b, w, b);
    }
    // Light catches the top edge of each flap
    g.fillStyle = T.rim;
    g.fillRect(0, lower ? m + h * 0.011 : 0, w, Math.max(1, h * (0.007 + d * 0.003)));
    // Gap between the halves
    const gap = h * (0.009 + d * 0.003);
    g.fillStyle = '#000';
    g.fillRect(0, m - gap, w, gap * 2);
    cache.set(key, c);
    return c;
  },

  // Fall under gravity; the last flap bounces once against the stop
  angle(t, last) {
    if (!last) return Math.PI * Math.pow(t, 1.7);
    if (t < 0.5) return Math.PI * Math.pow(t / 0.5, 1.9);
    const u = (t - 0.5) / 0.5;
    return Math.PI - 0.3 * Math.sin(Math.PI * Math.min(1, u / 0.62)) * (1 - u * 0.4) - (u > 0.62 ? 0.07 * Math.sin(Math.PI * (u - 0.62) / 0.38) : 0);
  },

  // A tilted flap, in thin strips so the free edge comes towards you
  flap(ctx, img, x, y, w, m, angle, down) {
    const cos = Math.abs(Math.cos(angle)), near = Math.sin(angle) * Math.min(0.1, GEOM.gapX / GEOM.tileW * 0.9), n = 7, sh = img.height / n;
    const edge = d => m * cos * d * (1 + near * d * 0.5);
    for (let i = 0; i < n; i++) {
      const a = edge(i / n), b = edge((i + 1) / n), grow = w * near * (i + 0.5) / n;
      if (b - a < 0.05) continue;
      const sy = down ? i * sh : img.height - (i + 1) * sh;
      ctx.drawImage(img, 0, sy, img.width, sh, x - grow / 2, down ? y + a : y - b, w + grow, b - a + 0.4);
    }
    return { reach: edge(1), grow: w * near };
  },

  cell(board, ctx, T, r, c) {
    const cell = board.cells[r][c], fl = cell.flap, w = board._W, h = board._H, m = h / 2;
    const x = board._cellX(c), y = board._cellY(r), mid = y + m;
    const gx = board._H * GEOM.gapX / 2, gy = board._H * GEOM.gapY / 2;
    const k = board._dpr, bx = Math.floor((x - gx) * k), by = Math.floor((y - gy) * k), bw = Math.ceil((w + gx * 2) * k), bh = Math.ceil((h + gy * 2) * k);
    ctx.drawImage(board._back, bx, by, bw, bh, bx / k, by / k, bw / k, bh / k);
    // Edges of the flaps waiting underneath
    const cards = 2 + T.depth, step = Math.min(h * 0.013, gy * 0.8 / cards);
    for (let i = cards; i > 0; i--) {
      ctx.fillStyle = T.under[Math.min(i, 2) - 1];
      ctx.fillRect(x + w * 0.012 * i, y + h - 1, w * (1 - 0.024 * i), step * i + 1);
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(x + w * 0.012 * i, y + h + step * i - Math.max(0.5, step * 0.4), w * (1 - 0.024 * i), Math.max(0.5, step * 0.4));
    }
    const moving = fl && fl.delay <= 0, a = moving ? this.angle(Math.min(1, fl.t), fl.remaining === 0) : 0;
    const up = moving ? fl.to : cell.shown;
    ctx.drawImage(this.half(board, T, up, 0), x, y, w, m);
    ctx.drawImage(this.half(board, T, cell.shown, 1), x, mid, w, m);
    if (moving) {
      const sin = Math.sin(a), falling = a < Math.PI / 2;
      // The flap behind comes out of shadow as the front one drops away
      if (falling) { ctx.fillStyle = `rgba(0,0,0,${(0.7 * (1 - a / (Math.PI / 2))).toFixed(3)})`; ctx.fillRect(x, y, w, m); }
      // Shadow thrown on the lower half, longest when the flap points at you
      const len = falling ? m * Math.min(1, sin * 1.1) : m;
      const s = ctx.createLinearGradient(0, mid, 0, mid + len);
      s.addColorStop(0, `rgba(0,0,0,${(0.8 * sin).toFixed(3)})`);
      s.addColorStop(1, `rgba(0,0,0,${(falling ? 0 : 0.55 * sin).toFixed(3)})`);
      ctx.fillStyle = s;
      ctx.fillRect(x, mid, w, len);
      const p = this.flap(ctx, this.half(board, T, falling ? fl.from : fl.to, falling ? 0 : 1), x, mid, w, m, a, !falling);
      const top = falling ? mid - p.reach : mid;
      // Light from above: a glint as it tips forward, then it turns away and goes dark
      const glint = falling ? Math.max(0, Math.sin(a * 2.6)) * 0.13 : 0;
      const dark = falling ? Math.pow(sin, 3) * 0.72 : sin * 0.8;
      ctx.beginPath();
      const tw = falling ? p.grow / 2 : 0, bw = falling ? 0 : p.grow / 2;
      ctx.moveTo(x - tw, top); ctx.lineTo(x + w + tw, top); ctx.lineTo(x + w + bw, top + p.reach); ctx.lineTo(x - bw, top + p.reach);
      ctx.fillStyle = glint > dark ? `rgba(255,255,255,${(glint - dark).toFixed(3)})` : `rgba(0,0,0,${(dark - glint).toFixed(3)})`;
      ctx.fill();
      // Thickness of the card, seen edge on
      const thick = Math.max(1, h * 0.016 * sin);
      ctx.fillStyle = T.edge;
      ctx.globalAlpha = sin;
      ctx.fillRect(x - p.grow / 2, falling ? top - thick / 2 : top + p.reach - thick / 2, w + p.grow, thick);
      ctx.globalAlpha = 1;
    }
    // Axle ends
    ctx.fillStyle = T.pin;
    ctx.fillRect(x + w * 0.008, mid - h * 0.022, w * 0.022, h * 0.044);
    ctx.fillRect(x + w * 0.97, mid - h * 0.022, w * 0.022, h * 0.044);
    // The lamp above the board reaches the bottom rows and corners less
    if (T.depth) {
      const { rows, cols } = board.opts, side = Math.abs((c + 0.5) / cols - 0.5) * 2;
      ctx.fillStyle = `rgba(0,0,0,${(T.depth * 0.045 * (r / rows + side * side * 0.8)).toFixed(3)})`;
      ctx.fillRect(x, y, w, h);
    }
  },
};

/* ═══════════════════════════════════════════
   DOTS: the whole screen is one grid of round lights
═══════════════════════════════════════════ */

// 5 columns per letter, lowest bit is the top dot
const DOT_FONT = {
  "'": '0000070000',
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A',
  H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F',
  O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F',
  V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543',
  0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930',
  7: '0171090503', 8: '3649494936', 9: '064949291E',
  '.': '0060600000', ',': '0050300000', '!': '00005F0000', '?': '0201510906', '-': '0808080808', ':': '0036360000',
  '/': '2010080402', '@': '324979413E', '#': '147F147F14', '&': '3649562050', '(': '001C224100', ')': '0041221C00',
};

const DOTS = {
  layout(board, T, W, H) {
    const { rows, cols } = board.opts, k = board._dpr, step = 5 + T.gap;
    const edge = Math.round(cols * step * T.margin), high = rows * (T.margin ? 9 : 8) + 3 + edge * 0.7;
    const p = Math.floor(Math.min(W * k / (cols * step + 5 + edge), H * k / high)), across = Math.ceil(W * k / p) + 1, down = Math.ceil(H * k / p) + 1;
    const line = Math.min(T.line, Math.floor((H * k / p - 3 - edge * 0.7) / rows));
    const x0 = Math.round((W * k - (cols * step - T.gap) * p) / 2), y0 = Math.round((H * k - (rows * line - (line - 7)) * p) / 2);
    return { p, across, down, line, step, x0, y0 };
  },

  // One flat dot
  dot(g, x, y, p, T, colour) {
    g.fillStyle = colour || T.unlit;
    g.beginPath();
    g.arc(x, y, p * T.size * (colour ? 1 : 0.72), 0, 7);
    g.fill();
  },

  letter(board, T, ch, colour) {
    const key = 'dot' + ch + colour, cache = board.atlas._cache, p = board._dots.p;
    if (cache.has(key)) return cache.get(key);
    const c = sheet(p * 5, p * 7), g = c.getContext('2d'), code = DOT_FONT[ch] || '0000000000';
    g.fillStyle = T.wall;
    g.fillRect(0, 0, c.width, c.height);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 7; y++) {
      const lit = parseInt(code.substr(x * 2, 2), 16) >> y & 1;
      this.dot(g, (x + 0.5) * p, (y + 0.5) * p, p, T, lit ? colour : '');
    }
    cache.set(key, c);
    return c;
  },

  field(board, ctx, T, W, H) {
    const d = board._dots = this.layout(board, T, W, H), p = d.p;
    const ox = (d.x0 % p) - p, oy = (d.y0 % p) - p;
    ctx.fillStyle = T.wall;
    ctx.fillRect(0, 0, W * board._dpr, H * board._dpr);
    const tile = sheet(p, p);
    this.dot(tile.getContext('2d'), p / 2, p / 2, p, T, '');
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, (d.across + 2) * p, (d.down + 2) * p);
    ctx.restore();
  },

  // Rows of dots turn over from top to bottom, with a red front just before they settle
  cell(board, ctx, T, r, c) {
    const cell = board.cells[r][c], fl = cell.flap, { p, line, step, x0, y0 } = board._dots;
    const x = x0 + c * step * p, y = y0 + r * line * p;
    if (!fl || fl.delay > 0) { ctx.drawImage(this.letter(board, T, cell.shown, T.ink), x, y); return; }
    const colour = n => n < 0 || n > 2 ? T.ink : T.accent;
    const from = this.letter(board, T, fl.from, colour(fl.remaining + 1)), to = this.letter(board, T, fl.to, colour(fl.remaining || -1));
    const at = Math.min(6.999, fl.t * 7), row = Math.floor(at), turn = Math.cos((at - row) * Math.PI), tall = Math.abs(turn) * p;
    if (row) ctx.drawImage(to, 0, 0, p * 5, row * p, x, y, p * 5, row * p);
    ctx.fillStyle = T.wall;
    ctx.fillRect(x, y + row * p, p * 5, p);
    if (tall > 0.5) ctx.drawImage(turn > 0 ? from : to, 0, row * p, p * 5, p, x, y + row * p + (p - tall) / 2, p * 5, tall);
    if (row < 6) ctx.drawImage(from, 0, (row + 1) * p, p * 5, (6 - row) * p, x, y + (row + 1) * p, p * 5, (6 - row) * p);
  },
};

// Both new styles repaint only the tiles that move
// Flip discs, like a bus destination sign: matt painted discs with a small notch, each in its own hole
const DISCS = {
  ...DOTS,

  dot(g, x, y, p, T, colour) {
    const r = p * Math.min(0.47, T.size + 0.04), d = T.depth, circle = (cx, cy, cr) => { g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill(); };
    g.fillStyle = T.hole;
    circle(x, y, r + p * 0.03);
    if (colour && d) {
      g.fillStyle = `rgba(0,0,0,${0.2 + d * 0.14})`;
      circle(x + p * 0.02 * d, y + p * 0.035 * d, r);
    }
    g.fillStyle = colour || T.unlit;
    circle(x, y, r);
    if (d) {
      // The disc sits at a slight angle, so one half is a touch darker
      g.fillStyle = `rgba(0,0,0,${colour ? 0.05 * d : 0.12 * d})`;
      g.beginPath();
      g.arc(x, y, r, -Math.PI / 4, Math.PI * 0.75);
      g.fill();
    }
    g.fillStyle = T.hole;
    circle(x + r * 0.74, y + r * 0.74, r * 0.24);
  },
};

// LEDs, like a train sign: a hot centre, and light spilling onto the panel around it
const LEDS = {
  ...DOTS,

  dot(g, x, y, p, T) {
    const r = p * T.size * 0.86, lens = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
    lens.addColorStop(0, T.lens);
    lens.addColorStop(1, T.unlit);
    g.fillStyle = lens;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  },

  glow(g, x, y, p, T) {
    const far = p * 1.02, much = 0.34 + T.depth * 0.09, halo = g.createRadialGradient(x, y, p * 0.25, x, y, far);
    halo.addColorStop(0, `rgba(${T.glow},${much})`);
    halo.addColorStop(0.35, `rgba(${T.glow},${much * 0.4})`);
    halo.addColorStop(0.7, `rgba(${T.glow},${much * 0.11})`);
    halo.addColorStop(1, `rgba(${T.glow},0)`);
    g.fillStyle = halo;
    g.fillRect(x - far, y - far, far * 2, far * 2);
  },

  lamp(g, x, y, p, T) {
    const r = p * T.size, light = g.createRadialGradient(x, y, 0, x, y, r);
    [0, 0.32, 0.68, 1].forEach((at, i) => light.addColorStop(at, T.lamp[i]));
    g.fillStyle = light;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  },

  // A letter with half a dot of panel around it, so its glow meets the next letter's
  letter(board, T, ch) {
    const key = 'led' + ch, cache = board.atlas._cache, p = board._dots.p, half = Math.floor(p / 2);
    if (cache.has(key)) return cache.get(key);
    const c = sheet(p * 6, p * 8), g = c.getContext('2d'), code = DOT_FONT[ch] || '0000000000', lit = [];
    g.fillStyle = T.wall;
    g.fillRect(0, 0, p * 6, p * 8);
    for (let x = -1; x < 6; x++) for (let y = -1; y < 8; y++) {
      const at = [half + (x + 0.5) * p, half + (y + 0.5) * p];
      if (x >= 0 && x < 5 && y >= 0 && y < 7 && parseInt(code.substr(x * 2, 2), 16) >> y & 1) lit.push(at);
      else this.dot(g, ...at, p, T);
    }
    g.globalCompositeOperation = 'lighter';
    lit.forEach(at => this.glow(g, ...at, p, T));
    g.globalCompositeOperation = 'source-over';
    lit.forEach(at => this.lamp(g, ...at, p, T));
    cache.set(key, c);
    return c;
  },

  // Lights do not turn over. Each new letter switches on column by column
  cell(board, ctx, T, r, c) {
    const cell = board.cells[r][c], fl = cell.flap, { p, line, step, x0, y0 } = board._dots, half = Math.floor(p / 2);
    const x = x0 + c * step * p - half, y = y0 + r * line * p - half, w = p * 6, h = p * 8;
    if (!fl || fl.delay > 0) { ctx.drawImage(this.letter(board, T, cell.shown), x, y); return; }
    const done = Math.min(6, Math.floor(fl.t * 7)) * p;
    if (done) ctx.drawImage(this.letter(board, T, fl.to), 0, 0, done, h, x, y, done, h);
    if (done < w) ctx.drawImage(this.letter(board, T, fl.from), done, 0, w - done, h, x + done, y, w - done, h);
  },
};

// Toy bricks pressed onto a studded baseplate, on the same grid as the dots
const BRICKS = {
  ...DOTS,

  // Black plastic only catches a little light. Bright edges on it add up to grey on a TV
  shine: colour => Math.min(1, 0.16 + [1, 3, 5].reduce((sum, i) => sum + parseInt(colour.substr(i, 2), 16), 0) / 240),

  // A matte round stud: one soft shadow to the lower right, a thin light rim to the upper left
  stud(g, x, y, p, colour, d) {
    const r = p * 0.31, off = p * (0.05 + d * 0.014), dark = 0.2 + d * 0.055;
    const shade = g.createRadialGradient(x + off, y + off * 1.15, r * 0.7, x + off, y + off * 1.15, r * 1.32);
    shade.addColorStop(0, `rgba(0,0,0,${dark})`);
    shade.addColorStop(0.45, `rgba(0,0,0,${dark * 0.7})`);
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade;
    g.fillRect(x - p / 2, y - p / 2, p, p);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = colour;
    g.fill();
    const shine = this.shine(colour);
    g.fillStyle = `rgba(255,255,255,${0.07 * shine})`;
    g.fill();
    const rim = g.createLinearGradient(x - r * 0.75, y - r * 0.75, x + r * 0.75, y + r * 0.75);
    rim.addColorStop(0, `rgba(255,255,255,${0.6 * shine})`);
    rim.addColorStop(0.42, 'rgba(255,255,255,0)');
    rim.addColorStop(0.6, 'rgba(0,0,0,0)');
    rim.addColorStop(1, 'rgba(0,0,0,.2)');
    g.strokeStyle = rim;
    g.lineWidth = Math.max(0.8, p * 0.055);
    g.beginPath();
    g.arc(x, y, r - g.lineWidth / 2, 0, 7);
    g.stroke();
  },

  // Body of a brick with its studs. The seams are light above and left, dark below and right
  body(g, x, y, n, p, colour, d) {
    const e = Math.max(1, Math.round(p * 0.045)), w = n * p;
    g.fillStyle = colour;
    g.fillRect(x, y, w, p);
    g.fillStyle = `rgba(255,255,255,${0.24 * this.shine(colour)})`;
    g.fillRect(x, y, w, e);
    g.fillRect(x, y, e, p);
    g.fillStyle = 'rgba(0,0,0,.16)';
    g.fillRect(x, y + p - e, w, e);
    g.fillRect(x + w - e, y, e, p);
    for (let i = 0; i < n; i++) this.stud(g, x + (i + 0.5) * p, y + p / 2, p, colour, d);
  },

  // The wall is bricks too, one stud each.
  field(board, ctx, T, W, H) {
    const d = board._dots = this.layout(board, T, W, H), p = d.p, stud = sheet(p, p);
    const back = board._back = sheet(W * board._dpr, H * board._dpr), g = back.getContext('2d');
    this.body(stud.getContext('2d'), 0, 0, 1, p, T.wall, T.depth);
    g.translate(d.x0 % p, d.y0 % p);
    g.fillStyle = g.createPattern(stud, 'repeat');
    g.fillRect(-p, -p, back.width + p * 2, back.height + p * 2);
    ctx.drawImage(back, 0, 0);
  },

  // A letter brick, 1 to 5 studs long, raised off the wall. No two are quite the same shade
  brick(ctx, x, y, n, p, colour, d, cache) {
    const tone = (Math.round(x / p) * 7 + Math.round(y / p) * 5 + n * 3) % 5, key = ['brick', n, colour, tone].join();
    if (!cache.has(key)) {
      const c = sheet((n + 1) * p, p * 2), g = c.getContext('2d'), off = p * (0.04 + d * 0.035);
      for (let i = 4; i > 0; i--) {
        g.fillStyle = `rgba(0,0,0,${0.045 + d * 0.018})`;
        g.beginPath();
        g.roundRect(off * 0.5, off * 0.5, n * p + off * i * 0.42, p + off * i * 0.48, p * 0.1);
        g.fill();
      }
      this.body(g, 0, 0, n, p, colour, d);
      g.fillStyle = tone > 2 ? `rgba(255,255,255,${(tone - 2) * 0.02})` : `rgba(0,0,0,${(2 - tone) * 0.018})`;
      g.fillRect(0, 0, n * p, p);
      cache.set(key, c);
    }
    ctx.drawImage(cache.get(key), x, y);
  },

  // Bricks in each of the 7 rows of a letter, as [start, length]
  rows: ch => Array.from({ length: 7 }, (_, y) => {
    const code = DOT_FONT[ch] || '0000000000', runs = [];
    for (let x = 0, n = 0; x <= 5; x++) {
      if (x < 5 && parseInt(code.substr(x * 2, 2), 16) >> y & 1) n++;
      else if (n) { runs.push([x - n, n]); n = 0; }
    }
    return runs;
  }),

  // The old letter comes off from the top, then the new one is stacked from the bottom
  cell(board, ctx, T, r, c) {
    const cell = board.cells[r][c], fl = cell.flap, { p, line, step, x0, y0 } = board._dots, cache = board.atlas._cache;
    const waiting = fl && fl.delay > 0, t = fl && !waiting ? fl.t : 1, colour = T.bricks[(c + r * 2) % T.bricks.length];
    const lay = (ch, y, lift) => this.rows(ch)[y].forEach(([from, n]) => this.brick(ctx, from * p, (y - lift) * p, n, p, colour, T.depth, cache));
    const px = x0 + c * step * p, py = y0 + r * line * p;
    ctx.save();
    ctx.translate(px, py);
    ctx.beginPath();
    ctx.rect(0, 0, p * 6, p * 8);
    ctx.clip();
    ctx.drawImage(board._back, px, py, p * 6, p * 8, 0, 0, p * 6, p * 8);
    if (t < 0.3) for (let y = Math.floor(t / 0.3 * 7); y < 7; y++) lay(cell.was, y, 0);
    else for (let y = 0; y < 7; y++) {
      const fall = Math.min(1, (t - 0.3 - (6 - y) * 0.07) / 0.28);
      if (fall > 0) lay(waiting ? cell.was : fl ? fl.to : cell.shown, y, (1 - fall * fall) * (y + 1));
    }
    ctx.restore();
  },
};

const painter = (kind, start) => ({
  draw(board, T, W, H) {
    const ctx = board.ctx, all = board._full;
    ctx.save();
    if (kind !== REAL) ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (all) start(board, ctx, T, W, H);
    board.cells.forEach((row, r) => row.forEach((cell, c) => {
      const moving = Boolean(cell.flap && cell.flap.delay <= 0);
      if (all || moving || cell.moved) kind.cell(board, ctx, T, r, c);
      cell.moved = moving;
    }));
    board._full = false;
    ctx.restore();
  },
});
const realPainter = painter(REAL, (board, ctx, T, W, H) => { REAL.back(board, T, W, H); ctx.drawImage(board._back, 0, 0, W, H); });
const dotPainter = painter(DOTS, (board, ctx, T, W, H) => DOTS.field(board, ctx, T, W, H));
const discPainter = painter(DISCS, (board, ctx, T, W, H) => DISCS.field(board, ctx, T, W, H));
const ledPainter = painter(LEDS, (board, ctx, T, W, H) => LEDS.field(board, ctx, T, W, H));
const brickPainter = painter(BRICKS, (board, ctx, T, W, H) => BRICKS.field(board, ctx, T, W, H));

const real = o => ({ painter: realPainter, framePad: 0.02, depth: 0, shade: 1, well: '#000', lip: 'rgba(255,255,255,.09)', edge: '#77777a', pin: '#4a4a4d', rim: 'rgba(255,255,255,.22)', under: ['#2b2b2e', '#1b1b1d'], ...o });
const dark = { wall: ['#000', '#000'], up: ['#37373b', '#1f1f21'], low: ['#0d0d0e', '#1c1c1e'], font: '"Schibsted Grotesk"', weight: 700, capRatio: 0.72 };
const pale = { shade: 0.35, edge: '#fff', pin: '#77736b', rim: 'rgba(255,255,255,.8)', under: ['#b9b5ab', '#8f8c85'] };
THEMES['pitch-black'] = real({ ...dark, glyph: '#ffffff' });
THEMES['pitch-solari'] = real({ ...dark, glyph: '#ffb81c' });
THEMES['pitch-white'] = real({ ...dark, ...pale, up: ['#f4f1ea', '#e6e2d9'], low: ['#dcd8ce', '#efece4'], glyph: '#111' });

// Classic and Airport keep their own drawing when flat. With depth they are drawn like Pitch, in their own colours
for (const name of ['black', 'solari', 'white', 'airport-black', 'airport-solari', 'airport-white']) {
  const T = THEMES[name], light = name.endsWith('white');
  THEMES['deep-' + name] = real({ ...(light ? pale : {}), wall: T.backdrop, up: [T.faceHi, T.faceHi], low: [T.faceB, T.faceB], glyph: T.glyph, font: T.font, weight: T.weight, capRatio: T.capRatio, framePad: T.framePad,
    lip: light ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.1)', well: light ? '#6f6b63' : '#020203' });
}

// Dots: flat, or flip discs like a bus sign once they have depth. Amber is always glowing LEDs
const grid = { framePad: 0.02, depth: 0, gap: 1, line: 13, margin: 0 };
THEMES['dots-solari'] = { ...grid, painter: ledPainter, size: 0.42, wall: '#0a0705', unlit: '#1b110a', lens: '#33210f', glow: '255,105,4', lamp: ['#fff6cf', '#ffd766', '#ffa318', '#ee7200'] };
const flat = (wall, unlit, ink) => ({ ...grid, painter: dotPainter, size: 0.42, wall, unlit, ink, accent: '#ff2a1f' });
THEMES['dots-black'] = flat('#000000', '#1f1f1f', '#ffffff');
THEMES['dots-white'] = flat('#e9e9e7', '#cfcfcb', '#0b0b0b');
const disc = (wall, hole, unlit, ink) => ({ ...grid, painter: discPainter, size: 0.42, wall, hole, unlit, ink, accent: '#ff2a1f' });
THEMES['deep-dots-black'] = disc('#0c0c0d', '#030303', '#18181a', '#f7f6f0');
THEMES['deep-dots-white'] = disc('#e4e3dd', '#bdbcb5', '#d7d6cf', '#141414');

// Letter colours for a dark, a cream and an amber wall
const BRICK_SETS = {
  toybox: [['#ff2f2a', '#ffd000', '#1f94ff', '#22c04a', '#ff8412', '#ffffff'], ['#e3120f', '#0868e0', '#0f9a35', '#ff7300', '#7a2cc0', '#17181b'], ['#d90d12', '#0757cf', '#087a2c', '#17181b', '#7424b4']],
  pastel: [['#ffb3c1', '#a9dcf5', '#fff0a8', '#b9e6c0', '#d6c2f2'], ['#e8809a', '#58aed6', '#e0a63a', '#62b27a', '#9d7dd6'], ['#c2456a', '#2579a8', '#2f7d49', '#7048b5']],
  mono: [['#ffffff'], ['#17181b'], ['#17181b']],
  red: [['#ff2f2a'], ['#e3120f'], ['#d90d12']],
};
const bricks = (wall, ground) => ({ ...grid, painter: brickPainter, wall, ground });
THEMES['bricks-black'] = bricks('#0a0a0b', 0);
THEMES['bricks-solari'] = bricks('#ffc400', 2);
THEMES['bricks-white'] = bricks('#fff2cc', 1);

const STYLES = {
  classic: { geom: CLASSIC_GEOM, fold: { step: 70, final: 160, maxSteps: 10 } },
  airport: { geom: AIRPORT_GEOM, fold: { step: 70, final: 160, maxSteps: 10 } },
  pitch: { geom: { ...CLASSIC_GEOM, tileW: 0.7, gapX: 0.07, gapY: 0.08, fit: 0.97, capHeight: 0.62, baseline: 0.81 }, fold: { step: 88, final: 420, maxSteps: 12 } },
  dots: { geom: CLASSIC_GEOM, fold: { step: 70, final: 110, maxSteps: 8 } },
  bricks: { geom: CLASSIC_GEOM, fold: { step: 900, final: 900, maxSteps: 1 } },
};

const DEPTHS = { flat: 0, soft: 1, deep: 2 };
// Space around the board: how much of the screen the tiles may fill, or the extra studs beside the letters
const PADS = { none: { fit: 0.97, margin: 0 }, medium: { fit: 0.84, margin: 0.17 }, large: { fit: 0.7, margin: 0.42 } };
const SPACES = { tight: 0.45, normal: 1, wide: 1.9 };

// Sets sizes and timing for a style, and returns the name of its colours
function look(config) {
  const style = STYLES[config.style] ? config.style : 'classic', { geom, fold } = STYLES[style], dotted = style === 'dots' || style === 'bricks';
  const depth = DEPTHS[config.depth] || 0, space = SPACES[config.space] || 1, pad = PADS[config.pad] || PADS.medium;
  // Pure black behind the tiles, for the two styles that have a wall of their own
  const black = config.ground === 'black' && (style === 'classic' || style === 'airport');
  Object.assign(GEOM, geom, { gapX: geom.gapX * space, gapY: geom.gapY * space });
  // Classic was made with this space around it. Medium gives the other tile styles the same
  if (style !== 'classic' || pad !== PADS.medium) GEOM.fit = pad.fit;
  Object.assign(FOLD, fold);
  if (depth && !dotted) Object.assign(FOLD, STYLES.pitch.fold);
  const name = (style === 'classic' ? '' : style + '-') + config.theme;
  if (style === 'classic' && !depth && space === 1 && pad === PADS.medium && !black) return name;
  // Build the variant once, then reuse it by name
  const key = [name, depth, space, pad.fit, black, style === 'bricks' ? config.bricks : ''].join();
  if (!THEMES[key]) {
    const base = THEMES[depth && THEMES['deep-' + name] ? 'deep-' + name : name], T = THEMES[key] = { ...base, depth };
    if (pad !== PADS.medium) T.framePad = 0.02;
    if (black) Object.assign(T, { backdrop: ['#000', '#000'], frame: '#000', wall: ['#000', '#000'], lip: base.painter ? 'rgba(255,255,255,.12)' : base.lip });
    if (dotted) Object.assign(T, { gap: space > 1 ? 2 : 1, line: space < 1 ? 10 : 13, margin: pad.margin });
    if (style === 'dots') T.size = { tight: 0.46, wide: 0.36 }[config.space] || 0.42;
    if (style === 'bricks') T.bricks = (BRICK_SETS[config.bricks] || BRICK_SETS.toybox)[base.ground];
  }
  return key;
}

const boardFonts = () => Promise.race([
  Promise.all(["500 40px 'DM Mono'", "700 40px 'Schibsted Grotesk'", '800 40px Figtree'].map(f => document.fonts.load(f))),
  new Promise(done => setTimeout(done, 2500)),
]).catch(() => {});
