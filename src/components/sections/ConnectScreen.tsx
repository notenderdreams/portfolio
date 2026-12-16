import React, { useEffect, useRef } from 'react';
import { siteMetadata } from '../../data/metadata';

// Connect panel: two reaching hands, built from a palm, jointed fingers, a thumb and a forearm, then
// rasterised to shaded ASCII by lab/sigil-core.js.
// The hands grow in from the edges when the footer reveals, and the ASCII line under the ring swaps from
// "have an idea?" to "lets connect". Click copies the email and opens mail.

const IDLE = 0.04; // growth level while waiting: only the ring and the arm roots are drawn
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SigilT = any;

// 5x7 dot-matrix letters, drawn as ASCII: each lit pixel is a character, shaded by row top to bottom
const GLYPH: Record<string, string[]> = {
  'a': ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  'c': ['00000', '00000', '01110', '10001', '10000', '10001', '01110'],
  'd': ['00010', '00010', '01110', '10001', '10001', '10001', '01111'],
  'e': ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  'h': ['10000', '10000', '10110', '11001', '10001', '10001', '10001'],
  'i': ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  'l': ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  'n': ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  'o': ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  's': ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  't': ['00100', '00100', '11110', '00100', '00100', '00101', '00010'],
  'v': ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  '?': ['01110', '10001', '00010', '00100', '00100', '00000', '00100'],
};
const SHADE = ['+', '*', '#', '#', '%', '%', '@'];
const isWide = () => !matchMedia('(max-width: 700px)').matches; // wide: 2 chars per pixel, phones: 1

function art(text: string): string {
  const k = isWide() ? 2 : 1, rows: string[] = [];
  for (let r = 0; r < 7; r++) {
    let line = '';
    for (const ch of text) {
      const g = GLYPH[ch];
      for (let c = 0; c < 5; c++) line += g && g[r][c] === '1' ? SHADE[r].repeat(k) : ' '.repeat(k);
      line += ' '.repeat(k);
    }
    rows.push(line.trimEnd());
  }
  return rows.join('\n');
}

// fade the line out, swap the words, fade back in
function swapText(el: HTMLElement, to: string, timers: Set<number>) {
  el.classList.add('is-swap');
  const id = window.setTimeout(() => { el.textContent = art(to); el.classList.remove('is-swap'); timers.delete(id); }, 280);
  timers.add(id);
}

export const ConnectScreen: React.FC = () => {
  const boxRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLPreElement>(null);
  const stage = useRef<'idle' | 'connected'>('idle');
  const timers = useRef(new Set<number>());

  const setStage = (next: 'idle' | 'connected') => {
    if (stage.current === next) return;
    stage.current = next;
    const line = lineRef.current;
    if (line) swapText(line, next === 'connected' ? 'lets connect' : 'have an idea?', timers.current);
  };

  const onClick = () => {
    setStage('connected');
    if (navigator.clipboard) void navigator.clipboard.writeText(siteMetadata.email);
    window.location.href = `mailto:${siteMetadata.email}`;
  };

  // footer reveal drives the connection; leaving the viewport resets it
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const showText = () => { if (lineRef.current) lineRef.current.textContent = art(stage.current === 'connected' ? 'lets connect' : 'have an idea?'); };
    showText();
    const mq = matchMedia('(max-width: 700px)');
    mq.addEventListener('change', showText);
    const onReveal = (e: Event) => { if ((e as CustomEvent<{ revealed: boolean }>).detail?.revealed) setStage('connected'); };
    window.addEventListener('footerReveal', onReveal);
    if (document.querySelector('.editorial-footer-section')?.classList.contains('is-revealed')) setStage('connected');
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setStage('idle'); });
    io.observe(box);
    const t = timers.current;
    return () => { window.removeEventListener('footerReveal', onReveal); io.disconnect(); mq.removeEventListener('change', showText); t.forEach(clearTimeout); };
  }, []);

  useEffect(() => {
    let dead = false;
    (async () => {
      // @ts-ignore plain JS engine, no types
      await import('../../../lab/sigil-core.js');
      if (dead) return;
      const Sigil = (window as unknown as { Sigil: SigilT }).Sigil;
      
    // A normal hand, built the way an artist would: a palm, four jointed fingers with a relaxed curl, a thumb
  // and a forearm, all unioned into one silhouette; the ASCII 'lines' mode then traces its outline.
  // Local space: wrist at the origin, the hand points along +x, unit 1 = palm length.
  const FINGERS: { y: number; len: number; sp: number; curl: number[] }[] = [ // base y, length, spread (deg), curl per joint (deg, turning toward +y)
    { y: -0.36, len: 0.80, sp: -7, curl: [2, 5, 4] },    // index: nearly straight, it is the one reaching
    { y: -0.12, len: 0.88, sp: -2, curl: [9, 14, 12] },  // middle
    { y: 0.13, len: 0.80, sp: 3, curl: [12, 18, 14] },   // ring
    { y: 0.37, len: 0.62, sp: 9, curl: [14, 20, 16] },   // little
  ];
  const SEG = [0.44, 0.30, 0.26], D2R = Math.PI / 180;
  const fingerPts = (bx: number, by: number, len: number, ang: number, curl: number[], flip = 1) => {
    const pts: number[][] = [[bx, by]]; let x = bx, y = by, a = ang * D2R;
    SEG.forEach((r, j) => { a += flip * curl[j] * D2R; x += Math.cos(a) * len * r; y += Math.sin(a) * len * r; pts.push([x, y]); });
    return pts;
  };
  const buildHand = (u: number, F: number) => {
    const w = Math.ceil(u * (F + 2.1)), h = Math.ceil(u * 2.4), ox = u * (F + 0.1), oy = u * 1.2;
    const mk = (): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g2 = c.getContext('2d')!; g2.translate(ox, oy); g2.scale(u, u); return [c, g2]; };
    const [S, sg] = mk();
    sg.fillStyle = sg.strokeStyle = '#fff'; sg.lineCap = sg.lineJoin = 'round';
    // forearm + palm
    sg.beginPath(); sg.moveTo(0, -0.27); sg.lineTo(-F, -0.33); sg.lineTo(-F, 0.33); sg.lineTo(0, 0.27); sg.closePath(); sg.fill();
    sg.beginPath(); sg.moveTo(-0.05, -0.33); sg.bezierCurveTo(0.3, -0.42, 0.7, -0.5, 0.95, -0.46); sg.lineTo(0.95, 0.46);
    sg.bezierCurveTo(0.7, 0.51, 0.3, 0.44, -0.05, 0.33); sg.closePath(); sg.fill();
    // fingers: tapered, three segments each
    const stroke = (pts: number[][], w0: number, w1: number) => { for (let i = 0; i < pts.length - 1; i++) { sg.lineWidth = w0 + (w1 - w0) * (i / (pts.length - 1)); sg.beginPath(); sg.moveTo(pts[i][0], pts[i][1]); sg.lineTo(pts[i + 1][0], pts[i + 1][1]); sg.stroke(); } };
    const fps = FINGERS.map((f) => fingerPts(0.92, f.y, f.len, f.sp, f.curl));
    fps.forEach((pts) => stroke(pts, 0.2, 0.14));
    // thumb: rises off the palm toward the reaching direction
    const th = fingerPts(0.2, -0.36, 0.56, -34, [-6, -8, -6], 1);
    stroke(th, 0.22, 0.15);
    {
      // filled hand: cut thin creases at the joints so the fingers separate, then light it from above
      const r2 = Math.max(2, u * 0.03);
      sg.save(); sg.globalCompositeOperation = 'destination-out'; sg.lineWidth = r2 / u;
      fps.forEach((pts) => { for (const j of [1, 2]) { const p = pts[j], q = pts[j + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
        sg.beginPath(); sg.moveTo(p[0] - Math.cos(a) * 0.1, p[1] - Math.sin(a) * 0.1); sg.lineTo(p[0] + Math.cos(a) * 0.1, p[1] + Math.sin(a) * 0.1); sg.stroke(); } });
      sg.beginPath(); sg.moveTo(0.9, -0.42); sg.quadraticCurveTo(0.96, 0, 0.9, 0.42); sg.stroke();
      sg.restore();
      sg.save(); sg.globalCompositeOperation = 'source-atop'; sg.setTransform(1, 0, 0, 1, 0, 0);
      const gr = sg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
      sg.fillStyle = gr; sg.fillRect(0, 0, w, h); sg.restore();
      // the forearm fades out toward the panel edge
      sg.save(); sg.globalCompositeOperation = 'destination-in'; sg.setTransform(1, 0, 0, 1, 0, 0);
      const fade = sg.createLinearGradient(0, 0, w, 0); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(ox / w, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
      sg.fillStyle = fade; sg.fillRect(0, 0, w, h); sg.restore();
      return S;
    }
    return S;
  };
  Sigil.compose.connect = (g: CanvasRenderingContext2D, W: number, H: number) => {
    const u = Math.min(W * (W < 700 ? 0.19 : 0.15), H * 0.38), cy = H * 0.4, tipGap = Math.max(10, W * 0.035), reach = 1.85 * u; // wrist -> middle fingertip
    const wxL = W / 2 - tipGap - reach, F = wxL / u + 0.3;               // forearm runs off the panel edge
    const hand = buildHand(u, F), ox = u * (F + 0.1), oy = u * 1.2;
    const wxR = W - wxL;
    g.save(); g.translate(wxL, cy + u * 0.05); g.rotate(-0.07); g.drawImage(hand, -ox, -oy); g.restore();
    g.save(); g.translate(wxR, cy + u * 0.05); g.rotate(0.07); g.scale(-1, 1); g.drawImage(hand, -ox, -oy); g.restore();
    // the line of text sits under the hands, between the fingertips
    boxRef.current?.style.setProperty('--ring-bottom', `${cy + u * 1.05}px`);
    return [[0, cy], [W, cy]];
  };

      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || /still/.test(location.search);
      let level = reduced ? 1 : IDLE, last = performance.now();
      if (reduced && lineRef.current) { stage.current = 'connected'; lineRef.current.textContent = art('lets connect'); }
      await document.fonts?.ready;
      if (dead) return;
      Sigil.run({
        canvas: '#connect-sigil', mode: 'ramp', compose: 'connect', intro: 'grow', cell: (small: boolean) => (small ? [4, 8] : [5, 9]),
        lens: 'repel', lensR: 90, base: 0.92, flicker: 5, maxDpr: 2,
        reveal: () => {
          const now = performance.now(), dt = now - last;
          last = now;
          if (reduced) return 1;
          const target = stage.current === 'connected' ? 1 : IDLE;
          level = target > level ? Math.min(target, level + dt / 3200) : Math.max(target, level - dt / 1200);
          return level;
        },
      });
    })();
    return () => { dead = true; };
  }, []);

  return (
    <div
      ref={boxRef}
      className="connect-screen"
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label="Connect: click to copy my email and open mail"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
    >
      <canvas id="connect-sigil" className="connect-canvas" aria-hidden="true" />
      <div className="connect-text">
        <pre className="connect-line connect-art" ref={lineRef} aria-hidden="true" />
      </div>
    </div>
  );
};
