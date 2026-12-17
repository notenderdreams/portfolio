// Sigil lab engine: procedural cybersigil geometry → ASCII/braille raster → animated canvas.
// Classic script (not a module) so the lab pages open straight from disk over file://.
(function () {
  const S = (window.Sigil = {});

  // ---- seeded rng ---------------------------------------------------------
  let seed = 7;
  S.seed = (v) => (seed = v);
  const rnd = (S.rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646);

  // ---- geometry: everything is a filled ribbon ------------------------------
  S.weight = 1.5;
  function ribbon(g, pts, w, profile) {
    w *= S.weight;
    const L = [], R = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const hw = w * profile(i / (pts.length - 1));
      L.push([pts[i][0] - (dy / len) * hw, pts[i][1] + (dx / len) * hw]);
      R.push([pts[i][0] + (dy / len) * hw, pts[i][1] - (dx / len) * hw]);
    }
    g.beginPath();
    g.moveTo(L[0][0], L[0][1]);
    for (const p of L) g.lineTo(p[0], p[1]);
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath();
    g.fill();
  }

  const line = (ax, ay, bx, by, n = 120) =>
    Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);

  // Concave spike, widest at `peak`, needle-sharp ends; `lump` = organic swelling
  function needle(g, ax, ay, bx, by, w, peak = 0.5, lump = 0) {
    const ph = rnd() * 9;
    ribbon(g, line(ax, ay, bx, by), w, (t) => {
      const p = t < peak ? t / peak : (1 - t) / (1 - peak);
      return Math.pow(p, 2.4) * (1 + lump * Math.sin(t * 40 + ph) * Math.sin(t * 13));
    });
  }

  // Four-point flare
  function star(g, x, y, rx, ry, w) {
    needle(g, x - rx, y, x + rx, y, w);
    needle(g, x, y - ry, x, y + ry, w);
    const d = Math.min(rx, ry) * 0.18;
    needle(g, x - d, y - d, x + d, y + d, w * 0.5);
    needle(g, x - d, y + d, x + d, y - d, w * 0.5);
  }

  function crescent(g, cx, cy, r, a0, a1, w, sx = 1) {
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const a = a0 + ((a1 - a0) * i) / 80;
      pts.push([cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r]);
    }
    ribbon(g, pts, w, (t) => Math.pow(Math.sin(Math.PI * t), 1.3));
  }

  // Curve that tightens into a curl; thorns hook off it, some become sub-vines
  function vine(g, x, y, ang, len, w, turn, o = {}) {
    const thorns = o.thorns ?? true, depth = o.depth ?? 0, curl = o.curl ?? 0.09;
    const pts = [[x, y]];
    const steps = 110, step = len / steps;
    let a = ang;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      a += turn * (0.004 + t * t * curl);
      x += Math.cos(a) * step * (1 - t * 0.55);
      y += Math.sin(a) * step * (1 - t * 0.55);
      pts.push([x, y]);
      if (thorns && i % 16 === 8 && t < 0.8) {
        const side = (i / 16) % 2 > 0.5 ? 1 : -1;
        const ta = a + side * (0.9 + rnd() * 0.5);
        const tl = len * (0.07 + rnd() * 0.06) * (1 - t);
        if (depth < 1 && rnd() < 0.35) {
          vine(g, x, y, ta, len * 0.35, w * 0.6, -side * turn, { depth: depth + 1 });
        } else {
          const tp = [];
          for (let k = 0; k <= 14; k++) {
            const kk = k / 14, aa = ta - side * kk * kk * 1.4;
            tp.push([x + Math.cos(aa) * tl * kk, y + Math.sin(aa) * tl * kk]);
          }
          ribbon(g, tp, w * 0.9, (t2) => 1 - t2);
        }
      }
    }
    ribbon(g, pts, w, (t) => Math.pow(1 - t, 0.8) * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 3))));
  }

  S.geo = { ribbon, line, needle, star, crescent, vine };

  // ---- compositions -----------------------------------------------------------
  // Hero stage covers the middle ~60rem, so every piece reaches the flanks, top or bottom.
  function sigil(g, x, y, s, flip) {
    needle(g, x, y - s * 1.25, x, y + s * 1.35, s * 0.022, 0.42, 0.6);
    needle(g, x + flip * s * 0.16, y - s * 0.75, x + flip * s * 0.16, y + s * 0.6, s * 0.009, 0.35, 0.3);
    needle(g, x - flip * s * 0.72, y - s * 0.3, x + flip * s * 0.6, y - s * 0.3, s * 0.016, flip > 0 ? 0.55 : 0.45, 0.4);
    star(g, x + flip * s * 0.16, y - s * 0.3, s * 0.08, s * 0.14, s * 0.012);
    crescent(g, x - flip * s * 0.06, y + s * 0.12, s * 0.34, flip > 0 ? 2.3 : 0.84, flip > 0 ? 4.2 : -1.06, s * 0.03);
    crescent(g, x + flip * s * 0.1, y - s * 0.02, s * 0.22, flip > 0 ? -0.5 : 3.64, flip > 0 ? 1.1 : 2.04, s * 0.018);
    vine(g, x, y - s * 0.36, -Math.PI / 2 + flip * 0.5, s * 0.55, s * 0.016, flip);
    vine(g, x + flip * s * 0.03, y - s * 0.2, flip > 0 ? 0.2 : Math.PI - 0.2, s * 0.5, s * 0.015, -flip);
    vine(g, x, y + s * 0.15, Math.PI / 2 + flip * 0.9, s * 0.6, s * 0.016, -flip);
    vine(g, x, y + s * 0.4, Math.PI / 2 - flip * 0.6, s * 0.7, s * 0.014, flip);
    // thorn knot around the crossing
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      vine(g, x + Math.cos(a) * s * 0.05, y - s * 0.3 + Math.sin(a) * s * 0.09, a, s * (0.18 + rnd() * 0.14), s * 0.012, i % 2 ? flip : -flip);
    }
  }

  // Image-2 style: tall double spine, crossbar, scythe crescents, thorn knot
  function cross(g, x, y, s) {
    needle(g, x, y - s * 1.3, x, y + s * 1.3, s * 0.024, 0.4, 0.7);
    needle(g, x + s * 0.2, y - s * 0.95, x + s * 0.2, y + s * 0.7, s * 0.01, 0.4, 0.4);
    needle(g, x - s * 1.1, y - s * 0.42, x + s * 0.5, y - s * 0.42, s * 0.018, 0.68, 0.5);
    needle(g, x + s * 0.05, y - s * 0.28, x + s * 0.62, y - s * 0.28, s * 0.01, 0.4, 0.3);
    star(g, x, y - s * 0.42, s * 0.1, s * 0.16, s * 0.014);
    crescent(g, x - s * 0.02, y + s * 0.32, s * 0.5, 2.1, 3.7, s * 0.03);
    crescent(g, x + s * 0.3, y + s * 0.35, s * 0.62, 1.75, 2.85, s * 0.028);
    crescent(g, x + s * 0.28, y + s * 0.02, s * 0.24, -0.4, 1.3, s * 0.02);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      vine(g, x + s * 0.2 + Math.cos(a) * s * 0.06, y - s * 0.32 + Math.sin(a) * s * 0.12, a, s * (0.28 + rnd() * 0.18), s * 0.013, i % 2 ? 1 : -1);
    }
    vine(g, x, y + s * 0.1, Math.PI * 0.75, s * 0.5, s * 0.016, 1);
  }

  // Image-1 style: calligraphic swash, no thorns, flare star on a hairline
  function swash(g, x, y, s, flip = 1) {
    const f = (v) => x + flip * v;
    const fa = (a) => (flip > 0 ? a : Math.PI - a);
    crescent(g, f(s * 0.35), y - s * 0.95, s * 0.6, flip > 0 ? 3.3 : 0.16, flip > 0 ? 5.6 : -2.18, s * 0.02, 1.7);
    vine(g, f(0), y - s * 0.8, fa(-0.2), s * 0.7, s * 0.016, flip, { thorns: false, curl: 0.12 });
    vine(g, f(0.05 * s), y - s * 0.75, fa(Math.PI + 0.3), s * 0.6, s * 0.014, -flip, { thorns: false, curl: 0.1 });
    for (let i = 0; i < 5; i++) {
      const yy = y - s * 0.6 + i * s * 0.3, side = i % 2 ? 1 : -1;
      crescent(g, f(side * s * 0.08), yy, s * (0.16 + rnd() * 0.08), side > 0 ? -1.2 : 1.9, side > 0 ? 1.6 : 4.6, s * 0.022, 0.75);
      vine(g, f(0), yy, fa(side > 0 ? 0.4 : Math.PI - 0.4), s * (0.3 + rnd() * 0.15), s * 0.012, side * flip, { thorns: false, curl: 0.14 });
    }
    crescent(g, f(s * 0.12), y + s * 0.75, s * 0.45, flip > 0 ? 1.2 : 1.94, flip > 0 ? 3.6 : -0.46, s * 0.024, 0.9);
    needle(g, f(0), y - s * 0.28, f(s * 1.05), y - s * 0.28, s * 0.01, 0.15);
    star(g, f(s * 0.88), y - s * 0.28, s * 0.13, s * 0.3, s * 0.012);
  }

  Object.assign(S.geo, { sigil, cross, swash });

  S.compose = {
    twin(g, W, H) {
      if (H > W) return sigil(g, W * 0.5, H * 0.5, W * 0.62, 1), [W * 0.5, H * 0.5];
      const s = Math.min(H * 0.48, W * 0.3);
      sigil(g, W * 0.15, H * 0.48, s, 1);
      sigil(g, W * 0.86, H * 0.56, s * 0.82, -1);
      star(g, W * 0.5, H * 0.08, W * 0.2, H * 0.05, 2.2);
      return [W * 0.15, H * 0.48];
    },
    cross(g, W, H) {
      const s = H > W ? W * 0.6 : H * 0.42;
      const x = H > W ? W * 0.45 : W * 0.84;
      cross(g, x, H * 0.52, s);
      needle(g, 0, H * 0.1, W, H * 0.1, 1.6, 0.84);
      return [x, H * 0.52];
    },
    mirror(g, W, H) {
      const cx = W / 2, s = H > W ? W * 0.45 : H * 0.5;
      const half = () => {
        seed = 31;
        needle(g, cx, -H * 0.05, cx, H * 1.05, s * 0.03, 0.47, 0.6);
        needle(g, cx + s * 1.7, H * 0.22, cx, H * 0.22, s * 0.014, 0.9, 0.4);
        needle(g, cx + s * 1.25, H * 0.82, cx, H * 0.82, s * 0.01, 0.9, 0.3);
        crescent(g, cx + s * 1.15, H * 0.5, s * 0.55, 2.2, 4.0, s * 0.03);
        crescent(g, cx + s * 1.45, H * 0.5, s * 0.4, -1.3, 1.3, s * 0.022);
        star(g, cx + s * 1.45, H * 0.22, s * 0.12, s * 0.25, s * 0.012);
        vine(g, cx + s * 1.18, H * 0.38, -0.7, s * 0.55, s * 0.016, -1);
        vine(g, cx + s * 1.18, H * 0.62, 0.9, s * 0.6, s * 0.016, 1);
        vine(g, cx + s * 0.95, H * 0.22, -1.9, s * 0.4, s * 0.012, 1);
        vine(g, cx + s * 1.6, H * 0.7, 1.3, s * 0.5, s * 0.014, -1);
      };
      half();
      g.save(); g.translate(2 * cx, 0); g.scale(-1, 1); half(); g.restore();
      return [cx, H * 0.5];
    },
    swash(g, W, H) {
      if (H > W) return swash(g, W * 0.25, H * 0.5, W * 0.6), [W * 0.25, H * 0.5];
      const s = H * 0.42;
      swash(g, W * 0.1, H * 0.5, s, 1);
      seed = 11;
      swash(g, W * 0.9, H * 0.55, s * 0.8, -1);
      return [W * 0.1, H * 0.5];
    },
    // One sigil centred in its own canvas (for section panels, not the hero)
    solo(g, W, H) {
      sigil(g, W * 0.5, H * 0.52, Math.min(W * 0.5, H * 0.34), 1);
      return [W * 0.5, H * 0.52];
    },
    crossSolo(g, W, H) {
      cross(g, W * 0.4, H * 0.5, Math.min(W * 0.48, H * 0.34));
      return [W * 0.4, H * 0.5];
    },
    swashSolo(g, W, H) {
      const s = Math.min(W * 0.42, H * 0.3);
      swash(g, W * 0.3, H * 0.58, s, 1);
      return [W * 0.3, H * 0.58];
    },
    constellation(g, W, H) {
      for (const y of [0.09, 0.91]) needle(g, 0, H * y, W, H * y, 1.4, rnd() * 0.6 + 0.2);
      for (const x of [0.07, 0.93]) needle(g, W * x, 0, W * x, H, 1.4, rnd() * 0.6 + 0.2);
      const pts = [[0.07, 0.3, 1], [0.93, 0.7, 1], [0.12, 0.82, 0.5], [0.88, 0.2, 0.6], [0.5, 0.09, 0.8], [0.5, 0.91, 0.5], [0.2, 0.12, 0.35], [0.8, 0.92, 0.35], [0.04, 0.6, 0.3], [0.96, 0.42, 0.3]];
      for (const [x, y, k] of pts) {
        const m = Math.min(W, H);
        star(g, W * x, H * y, m * 0.16 * k, m * 0.3 * k, 1.5 + 2.5 * k);
        if (k > 0.55) crescent(g, W * x, H * y, m * 0.12 * k, -0.6, 1.9, 2.5 * k);
      }
      return [W * 0.07, H * 0.3];
    },
  };

  // ---- raster → cells ------------------------------------------------------------
  const BIT = [[0x01, 0x02, 0x04, 0x40], [0x08, 0x10, 0x20, 0x80]];
  const RAMP = ' .:-=+*#%@';
  const WALL =
    '0x7ffd3a1c mov rax,[rbp-8] push rdi call _start xor eax,eax syscall ret jmp .L2 cmp rsi,rdx ' +
    'vfmadd231ps ymm0,ymm1,ymm2 grain(g,dt) envelope.adsr cvt ACES rec709 lut3d bnd.uv tri.idx ';

  function cells(o, W, H, cw, ch) {
    const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
    const [sx, sy] = o.mode === 'lines' ? [4, 6] : [2, 4];
    const gw = cols * sx, gh = rows * sy;
    const off = document.createElement('canvas');
    off.width = gw; off.height = gh;
    const og = off.getContext('2d', { willReadFrequently: true });
    og.setTransform(sx / cw, 0, 0, sy / ch, 0, 0);
    og.fillStyle = '#fff';
    if (o.glow) { og.shadowColor = '#fff'; og.shadowBlur = o.glow; }
    seed = 7;
    const origin = S.compose[o.compose](og, W, H);
    const px = og.getImageData(0, 0, gw, gh).data;
    const A = (i, j) => (i >= 0 && j >= 0 && i < gw && j < gh ? px[(j * gw + i) * 4 + 3] / 255 : 0);

    seed = 99;
    const chars = new Array(cols * rows).fill(''), vals = new Float32Array(cols * rows), dots = new Uint8Array(cols * rows);
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
      const k = cy * cols + cx;
      let sum = 0, n = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0, bits = 0;
      for (let dx = 0; dx < sx; dx++) for (let dy = 0; dy < sy; dy++) {
        const i = cx * sx + dx, j = cy * sy + dy, a = A(i, j);
        sum += a;
        if (o.mode === 'braille' && a > 0.35) {
          const edge = A(i - 1, j) < 0.35 || A(i + 1, j) < 0.35 || A(i, j - 1) < 0.35 || A(i, j + 1) < 0.35;
          if (edge || rnd() < (o.dither ?? 0.3)) bits |= BIT[dx][dy];
        }
        if (o.mode === 'lines' && a > 0.4) {
          const X = (dx / sx) * cw, Y = (dy / sy) * ch;
          n++; mx += X; my += Y; xx += X * X; yy += Y * Y; xy += X * Y;
        }
      }
      const cov = sum / (sx * sy);
      if (o.mode === 'braille' && bits) {
        chars[k] = String.fromCharCode(0x2800 + bits);
        dots[k] = bits;
        let c = 0; for (let b = bits; b; b >>= 1) c += b & 1;
        vals[k] = 0.55 + c / 16;
      } else if (o.mode === 'ramp' && cov > 0.025) {
        chars[k] = RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(Math.pow(cov, 0.6) * (RAMP.length - 2)))];
        vals[k] = 0.25 + 0.75 * Math.pow(cov, 0.5);
      } else if (o.mode === 'lines' && n > 1) {
        mx /= n; my /= n;
        const cxx = xx / n - mx * mx, cyy = yy / n - my * my, cxy = xy / n - mx * my;
        const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy); // stroke direction, y down
        const aniso = Math.hypot(cxx - cyy, 2 * cxy) / (cxx + cyy + 1e-6);
        const deg = ((ang * 180) / Math.PI + 180) % 180;
        let c;
        if (cov > 0.7) c = '#';
        else if (n < 3) c = my < ch * 0.4 ? "'" : my > ch * 0.6 ? '.' : '-';
        else if (aniso < 0.3) c = cov > 0.35 ? '*' : '+';
        else if (deg < 22 || deg > 158) c = my > ch * 0.65 ? '_' : my < ch * 0.3 ? '¯' : '-';
        else if (deg < 68) c = '\\';
        else if (deg < 112) c = '|';
        else c = '/';
        chars[k] = c;
        vals[k] = 0.45 + 0.55 * Math.min(1, cov * 2);
      } else if (o.mode === 'wall') {
        chars[k] = WALL[(cy * 37 + cx) % WALL.length];
        vals[k] = cov > 0.03 ? 0.35 + 0.65 * Math.pow(cov, 0.45) : 0.055;
      }
    }
    return { cols, rows, chars, vals, dots, origin };
  }

  // ---- runtime ----------------------------------------------------------------------
  const GLITCH = '#%&*+=<>/\\|01$@';
  const DUST = '.·:';
  const EMBER = ".'`·*+";
  const pick = (s) => s[(Math.random() * s.length) | 0];

  S.run = function (o) {
    const canvas = document.querySelector(o.canvas || '.sigil-field');
    const ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const FONT = o.font || '"JetBrains Mono", "Apple Braille", "Segoe UI Symbol", monospace';
    const ink = o.ink || '#e9e6f2';
    let W, H, cw, ch, dpr, C, layer, tint = [], active = [], thresh, gd, gmax = 1;
    let mx = -1e4, my = -1e4, start = 0, last = 0, onScreen = true;
    const flicker = new Map(), embers = [];
    // Keep the dot radius proportional to cell spacing so fine cells stay dotted, not merged.
    const dotR = () => Math.min(Math.max(0.7, cw * 0.12), cw * 0.175);

    function paint(color) {
      const c = document.createElement('canvas');
      c.width = W * dpr; c.height = H * dpr;
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.font = `${ch - 1}px ${FONT}`;
      g.textBaseline = 'top';
      g.fillStyle = color;
      // Braille is drawn as dots directly: fallback braille fonts vary wildly in size.
      const r = dotR();
      for (let k = 0; k < C.chars.length; k++) {
        if (!C.chars[k]) continue;
        const x = (k % C.cols) * cw, y = Math.floor(k / C.cols) * ch;
        g.globalAlpha = Math.min(1, C.vals[k]);
        if (!C.dots[k]) { g.fillText(C.chars[k], x, y); continue; }
        for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 4; dy++)
          if (C.dots[k] & BIT[dx][dy]) g.fillRect(x + ((dx + 0.5) * cw) / 2 - r, y + ((dy + 0.5) * ch) / 4 - r, r * 2, r * 2);
      }
      return c;
    }

    // 'grow' intro: each cell's distance along the drawn strokes from the origin (cells hop small gaps),
    // so the reveal crawls up the hairline and out along every vine, tip last.
    function growth() {
      const d = new Float64Array(C.chars.length).fill(Infinity), R = 3;
      const X = (k) => (k % C.cols) * cw + cw / 2, Y = (k) => Math.floor(k / C.cols) * ch + ch / 2;
      // compose() may return one origin [x, y] or several [[x, y], ...]: growth then starts from all of them
      const origins = Array.isArray(C.origin[0]) ? C.origin : [C.origin], byPos = new Map(active.map((k) => [k, 1]));
      const near = (k) => Math.min(...origins.map(([ox, oy]) => Math.hypot(X(k) - ox, Y(k) - oy)));
      // Dijkstra with a binary heap of [dist, cell]; each cell is settled once
      const heap = [];
      const push = (v) => { heap.push(v); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      for (const k of active) { const e = near(k); if (e < 4 * cw) { d[k] = e; push([e, k]); } }
      while (heap.length) {
        const [dk, k] = pop();
        if (dk > d[k]) continue;
        const cx = k % C.cols, cy = (k / C.cols) | 0;
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          if (!dx && !dy) continue;
          const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= C.cols) continue;
          const j = y * C.cols + x; if (!byPos.has(j)) continue;
          const nd = dk + Math.hypot(dx * cw, dy * ch);
          if (nd < d[j]) { d[j] = nd; push([nd, j]); }
        }
      }
      gmax = 1;
      for (const k of active) { if (d[k] === Infinity) d[k] = near(k); gmax = Math.max(gmax, d[k]); }
      return d;
    }

    function build() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(devicePixelRatio || 1, o.maxDpr || 2); // tall canvases cap this to save memory
      const small = W < 700;
      [cw, ch] = o.cell ? o.cell(small) : small ? [5, 10] : [7, 13];
      C = cells(o, W, H, cw, ch);
      active = [];
      for (let k = 0; k < C.chars.length; k++) if (C.chars[k] && C.vals[k] > 0.1) active.push(k);
      thresh = new Float32Array(C.chars.length).map(() => Math.random());
      gd = o.intro === 'grow' ? growth() : null;
      layer = paint(ink);
      tint = o.aberration ? [paint('#ff2a4a'), paint('#2affea')] : [];
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${ch - 1}px ${FONT}`;
      ctx.textBaseline = 'top';
    }

    function glyph(k, c, a, clear = true, ox = 0, oy = 0) {
      const x = (k % C.cols) * cw, y = Math.floor(k / C.cols) * ch;
      if (clear) ctx.clearRect(x, y, cw, ch);
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      // Draw the original Braille as dots and render glitch replacements as text.
      if (C.dots[k] && c === C.chars[k]) {
        ctx.fillStyle = ink;
        const r = dotR();
        for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 4; dy++)
          if (C.dots[k] & BIT[dx][dy]) ctx.fillRect(x + ((dx + 0.5) * cw) / 2 - r + ox, y + ((dy + 0.5) * ch) / 4 - r + oy, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#f4f1ff';
        ctx.fillText(c, x + ox, y + oy);
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      const t = now / 1000;
      if (!start) start = /still/.test(location.search) ? now - 1e6 : now; // ?still = skip intro
      // o.reveal() lets the page drive the reveal (e.g. scroll progress) instead of the clock
      const intro = o.reveal ? o.reveal() : reduced ? 1 : Math.min(1, (now - start) / (o.introMs || 2600));
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);

      let base = o.base ?? 0.62;
      if (o.breathe) base *= 0.72 + 0.28 * Math.sin(t * 0.9);
      ctx.globalAlpha = base;
      ctx.drawImage(layer, 0, 0, W, H);

      if (tint.length) {
        const burst = Math.sin(t * 0.7) > 0.93 || Math.random() < 0.02;
        const off = burst ? 3 + Math.random() * 6 : 1.2;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = burst ? 0.35 : 0.14;
        ctx.drawImage(tint[0], -off, 0, W, H);
        ctx.drawImage(tint[1], off, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;

      if (o.sweep !== false) {
        ctx.globalCompositeOperation = 'source-atop';
        const sx = (((t * 0.08) % 1.6) - 0.3) * (W + H);
        const sw = ctx.createLinearGradient(sx - 260, 0, sx + 260, H * 0.4);
        sw.addColorStop(0, 'rgba(255,255,255,0)');
        sw.addColorStop(0.5, 'rgba(255,255,255,0.55)');
        sw.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sw;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }

      const nf = o.flicker ?? 6;
      for (let n = 0; n < nf && active.length; n++) flicker.set(active[(Math.random() * active.length) | 0], 3 + ((Math.random() * 6) | 0));
      for (const [k, left] of flicker) {
        glyph(k, pick(GLITCH), 0.9);
        left <= 1 ? flicker.delete(k) : flicker.set(k, left - 1);
      }

      if (o.embers) {
        if (embers.length < 90 && active.length) for (let n = 0; n < 2; n++) {
          const k = active[(Math.random() * active.length) | 0];
          embers.push({ x: (k % C.cols) * cw, y: Math.floor(k / C.cols) * ch, vx: (Math.random() - 0.5) * 0.3, vy: -0.25 - Math.random() * 0.6, life: 1, c: pick(EMBER) });
        }
        ctx.fillStyle = '#f4f1ff';
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i];
          e.x += e.vx + Math.sin(t * 2 + e.y * 0.02) * 0.25; e.y += e.vy; e.life -= 0.006;
          if (e.life <= 0) { embers.splice(i, 1); continue; }
          ctx.globalAlpha = e.life * 0.7;
          ctx.fillText(e.c, e.x, e.y);
        }
        ctx.globalAlpha = 1;
      }

      if (mx > -1e3 && o.lens !== 'none') {
        const R = o.lensR || 150;
        const c0 = Math.max(0, ((mx - R) / cw) | 0), c1 = Math.min(C.cols - 1, ((mx + R) / cw) | 0);
        const r0 = Math.max(0, ((my - R) / ch) | 0), r1 = Math.min(C.rows - 1, ((my + R) / ch) | 0);
        for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
          const px = cx * cw + cw / 2, py = cy * ch + ch / 2;
          const d = Math.hypot(px - mx, py - my) / R;
          if (d >= 1) continue;
          const k = cy * C.cols + cx, f = 1 - d, c = C.chars[k];
          if (o.lens === 'repel') {
            if (!c || C.vals[k] < 0.1) continue;
            // smoothstep falloff to zero at the lens edge, matching base alpha where it meets
            const ease = f * f * (3 - 2 * f);
            const push = ease * 20;
            const a = Math.min(1, base * Math.min(1, C.vals[k]) * (1 + 0.25 * ease));
            glyph(k, c, a, true, ((px - mx) / (d * R + 1)) * push, ((py - my) / (d * R + 1)) * push);
          } else if (o.lens === 'reveal') {
            if (c && C.vals[k] > 0.1) glyph(k, c, C.vals[k] * f * 1.4, false);
          } else if (c && C.vals[k] > 0.1) {
            if (Math.random() < f * 0.5) glyph(k, pick(GLITCH), 0.4 + f * 0.6);
          } else if ((cx * 7 + cy * 13) % 5 === 0) {
            glyph(k, DUST[(cx + cy) % 3], f * 0.22, false);
          }
        }
      }

      if (intro < 1) {
        const mode = o.intro || 'radial';
        if (mode === 'grow') {
          const ease = 1 - Math.pow(1 - intro, 3);
          const front = ease * (gmax + 60), tail = 48;
          for (const k of active) {
            const behind = front - gd[k];
            if (behind < 0) { ctx.clearRect((k % C.cols) * cw, ((k / C.cols) | 0) * ch, cw, ch); continue; }
            // just behind the tip the stroke is still thin and patchy; it fills in as the tip moves on
            if (behind < tail && thresh[k] > behind / tail) ctx.clearRect((k % C.cols) * cw, ((k / C.cols) | 0) * ch, cw, ch);
            else if (behind < 10) {
              ctx.fillStyle = '#fff';
              ctx.beginPath();
              ctx.arc((k % C.cols) * cw + cw / 2, ((k / C.cols) | 0) * ch + ch / 2, 1.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (mode === 'decode') {
          for (const k of active) if (thresh[k] > intro) glyph(k, pick(GLITCH), 0.5);
        } else if (mode === 'scan') {
          const yb = intro * H;
          ctx.globalCompositeOperation = 'destination-in';
          const m = ctx.createLinearGradient(0, yb - 60, 0, yb + 1);
          m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = m; ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'source-over';
          const row = Math.floor(yb / ch);
          // the pen tip: only sigil cells on the frontier row glitch
          for (let cx = 0; cx < C.cols; cx++) if (C.chars[row * C.cols + cx] && Math.random() < 0.6) glyph(row * C.cols + cx, pick(GLITCH), 0.95);
        } else {
          const [ox, oy] = C.origin, reach = intro * Math.hypot(W, H);
          ctx.globalCompositeOperation = 'destination-in';
          const m = ctx.createRadialGradient(ox, oy, Math.max(0, reach - 120), ox, oy, reach + 1);
          m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = m; ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    }

    function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden || !onScreen || now - last < 33) return;
      last = now;
      frame(now);
    }

    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      build();
      let rt = 0;
      new ResizeObserver(() => {
        clearTimeout(rt);
        rt = setTimeout(() => {
          build();
          if (reduced) frame(performance.now());
        }, 150);
      }).observe(canvas);
      new IntersectionObserver(([e]) => (onScreen = e.isIntersecting)).observe(canvas);
      addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top;
      }, { passive: true });
      document.addEventListener('pointerleave', () => (mx = my = -1e4));
      addEventListener('keydown', (e) => e.key === 'r' && (start = 0));
      reduced ? frame(performance.now()) : requestAnimationFrame(loop);
    });
  };

  // ---- lab chrome: fake header / stage / meta + nav, so composition reads like the real hero ---
  const VERSIONS = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v12'];
  S.chrome = function (name, note) {
    const cur = location.pathname.split('/').pop().replace('.html', '');
    const i = VERSIONS.indexOf(cur);
    const prev = VERSIONS[(i + VERSIONS.length - 1) % VERSIONS.length], next = VERSIONS[(i + 1) % VERSIONS.length];
    document.body.insertAdjacentHTML('beforeend', `
      <canvas class="sigil-field"></canvas>
      <div class="vignette"></div>
      <header class="hdr"><span>notenderdreams</span><nav><a>about</a><a>works</a><a>toolbox</a><a>contact</a></nav></header>
      <div class="stage"><div class="flank"></div><div class="letterbox"><span>workbench sits here</span></div><div class="flank"></div></div>
      <div class="meta"><span>DHAKA, BD</span><span>12 15 26</span><span>—</span></div>
      <aside class="tag"><b>${cur} · ${name}</b><p>${note}</p>
        <p class="keys"><a href="${prev}.html">← ${prev}</a> · <a href="index.html">all</a> · <a href="${next}.html">${next} →</a>
        <br>H hide stage · R replay intro</p></aside>`);
    addEventListener('keydown', (e) => {
      if (e.key === 'h') document.body.classList.toggle('bare');
      if (e.key === 'ArrowRight') location.href = next + '.html';
      if (e.key === 'ArrowLeft') location.href = prev + '.html';
    });
  };
})();
