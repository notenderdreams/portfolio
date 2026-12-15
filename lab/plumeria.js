// Plumeria (frangipani) parts for the sigil engine, ported from nour-docs/src/flower.js.
// Same idea as there: closed shapes knock out what lies under them, then draw only their edge,
// so overlapping parts never tangle once rasterised to braille. Sizes are in CSS px.
(function () {
  const S = window.Sigil;
  const PETAL = new Path2D('M0 0C-16-9-45-34-45-61-45-82-28-95-10-104-6-106-1-106 4-104 27-96 47-80 46-58 45-34 20-11 0 0Z');
  const LEAF = new Path2D('M0-8C-9-18-20-38-20-60C-20-80-10-93 0-100C10-93 20-80 20-60C20-38 9-18 0-8Z');
  const BUD = new Path2D('M0 0C-9-6-10-19 0-32 10-19 9-6 0 0Z');
  const VEINS = [[24, 11], [38, 16], [52, 19], [66, 19], [80, 14]];
  const rad = (d) => (d * Math.PI) / 180;

  // `w` is the screen width of the line; `k` the current scale, so it stays that width
  function edge(g, path, w, k) {
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fill(path);
    g.restore();
    g.lineWidth = w / k;
    g.stroke(path);
  }
  const stroke = (g, d, w, k) => { g.lineWidth = w / k; g.stroke(new Path2D(d)); };
  function stipple(g, n, r, at) {
    for (let i = 0; i < n; i++) {
      const [x, y] = at(S.rnd(), S.rnd());
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  }
  const pen = (g, x, y, deg, k, ky = k) => {
    g.save();
    g.strokeStyle = g.fillStyle; g.lineCap = 'round';
    g.translate(x, y); g.rotate(rad(deg)); g.scale(k, ky);
  };

  function petal(g, k, w, shade) {
    // a clear gap around each petal, cut from the ones beneath
    g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 7 / k; g.stroke(PETAL); g.restore();
    edge(g, PETAL, w, k);
    if (!shade) return;
    const r = 1.1 / k;
    // heavy at the foot and down the side that tucks under the next petal
    stipple(g, 70, r, (u, v) => [(u - 0.5) * 60 * v, -8 - 52 * v * v]);
    stipple(g, 60, r, (u, v) => [38 - 30 * v * v - 8 * u, -34 - 46 * u]);
  }

  // five petals, pinwheeled, seen a little from the side. `size` 1 = petals ~106px long
  function bloom(g, x, y, size, tiltDeg = 0, w = 2.4) {
    const shade = size > 0.45;
    pen(g, x, y, tiltDeg, size, size * 0.93);
    [-6, 66, 138, 210, 282, -6].forEach((turn, i) => {
      g.save();
      if (i === 5) {
        // the first petal comes round again over the last, closing the pinwheel
        g.rotate(rad(282)); g.scale(1.08, 1.08); g.clip(PETAL); g.scale(1 / 1.08, 1 / 1.08); g.rotate(rad(-282));
      }
      g.rotate(rad(turn));
      petal(g, size, w, shade);
      g.restore();
    });
    g.restore();
    // a crowded throat
    stipple(g, Math.round(260 * size * size), 1.2, (u, v) => {
      const reach = Math.pow(v, 0.7) * 31 * size;
      return [x + Math.cos(u * Math.PI * 2) * reach, y + Math.sin(u * Math.PI * 2) * reach];
    });
  }

  // spoon leaf on a short stalk; `len` px long
  function leaf(g, x, y, deg, len, w = 2) {
    const k = len / 100;
    pen(g, x, y, deg, k);
    stroke(g, 'M0 0L0-10', w * 1.2, k);
    edge(g, LEAF, w, k);
    stroke(g, 'M0-8L0-94', w * 0.9, k);
    if (len >= 60) for (const [up, hw] of VEINS) for (const s of [-1, 1])
      stroke(g, `M0 ${-up}Q${s * hw * 0.45} ${-up - 3} ${s * hw * 0.8} ${-up - 11}`, w * 0.65, k);
    g.restore();
  }

  // folded bud with its twist; `size` 1 = 32px tall
  function bud(g, x, y, deg, size, w = 2) {
    pen(g, x, y, deg, size);
    edge(g, BUD, w, size);
    stroke(g, 'M-4-3Q6-14 0-31', w * 0.8, size);
    g.restore();
  }

  Object.assign(S.geo, { bloom, leaf, bud });
})();
