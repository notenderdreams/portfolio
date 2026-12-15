// Real-time ASCII video: one WebGL pass samples the video per character cell, picks a glyph
// from an atlas by luminance and tints it with the pixel colour. A downscaled, CSS-blurred copy
// on top gives the bloom. Optional sigil mask (from sigil-core) is carved into the grid.
(function () {
  const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const FRAG = `
precision mediump float;
uniform sampler2D uVideo, uAtlas, uMask;
uniform vec2 uRes, uCell, uMouse;
uniform vec3 uTint;
uniform float uBlack, uAspect, uTime, uN, uTotal, uGain, uGamma, uSat, uColor, uMaskMode, uGlitch, uBase, uLens;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(frag / uCell);
  vec2 cuv = (cell + 0.5) * uCell / uRes;

  // Glitch: a few rows slide sideways for a beat
  float slip = step(1.0 - uGlitch * 0.035, hash(vec2(cell.y, floor(uTime * 7.0))));
  vec2 suv = cuv + vec2(slip * (hash(vec2(cell.y, floor(uTime * 23.0))) - 0.5) * 0.12, 0.0);

  // object-fit: cover
  vec2 vuv = suv;
  if (uAspect > 1.0) vuv.y = 0.5 + (suv.y - 0.5) / uAspect;
  else vuv.x = 0.5 + (suv.x - 0.5) * uAspect;

  vec3 col = texture2D(uVideo, vuv).rgb;
  if (uGlitch > 0.0) {
    col.r = texture2D(uVideo, vuv + vec2(0.003 * uGlitch, 0.0)).r;
    col.b = texture2D(uVideo, vuv - vec2(0.003 * uGlitch, 0.0)).b;
  }
  float y = dot(col, vec3(0.299, 0.587, 0.114));
  float lum = clamp(pow(max(y - uBlack, 0.0) / (1.0 - uBlack), uGamma) * uGain, 0.0, 1.0);
  float idx = floor(lum * (uN - 0.001));

  vec3 c = mix(vec3(y), col, uSat) * (lum / max(y, 0.02));
  c = mix(uTint * lum, c, uColor);

  float m = texture2D(uMask, cuv).a;
  float sym = uTotal - uN;
  if (uMaskMode > 0.5 && m > 0.35) {
    if (uMaskMode < 1.5) {
      // carved bright: sigil cells use the glitch glyph set and burn near-white
      idx = uN + floor(hash(cell + floor(uTime * 5.0)) * sym);
      c = mix(c * 1.6, vec3(0.95, 0.93, 1.0), 0.7) * (0.85 + 0.3 * hash(cell + floor(uTime * 9.0)));
    } else {
      idx = 0.0; // carved negative: sigil is a hole in the picture
    }
  }

  if (uMaskMode > 0.5 && uMaskMode < 1.5 && m <= 0.35) c *= 0.5; // let the carved sigil lead
  float lens = 1.0 - clamp(distance(frag, uMouse) / uLens, 0.0, 1.0);
  if (lens > 0.0 && hash(cell + floor(uTime * 12.0)) < lens * 0.55) {
    idx = uN + floor(hash(cell * 1.7 + floor(uTime * 12.0)) * sym);
    c = mix(c, vec3(1.0), 0.6) + 0.2;
  }

  vec2 local = clamp(fract(frag / uCell), 0.02, 0.98);
  float g = texture2D(uAtlas, vec2((idx + local.x) / uTotal, local.y)).a;
  gl_FragColor = vec4(c * g + col * uBase, 1.0);
}`;

  const RAMPS = {
    ascii: ' .:-=+*#%@'.split(''),
    dense: " .'`^,:;!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$".split(''),
    braille: 'braille',
  };
  const SYMBOLS = '#%&@$01<>/\\|*+='.split('');
  const TW = 24, TH = 42; // atlas tile px

  // Braille density ramp: 0..8 dots, added in a scattered order so mid-tones read as texture
  const ORDER = [[0, 1], [1, 2], [0, 3], [1, 0], [0, 2], [1, 3], [0, 0], [1, 1]];

  function atlas(ramp) {
    const glyphs = ramp === 'braille' ? Array.from({ length: 9 }, (_, k) => k) : ramp;
    const all = [...glyphs, ...SYMBOLS];
    const c = document.createElement('canvas');
    c.width = all.length * TW; c.height = TH;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${Math.round(TH * 0.72)}px "JetBrains Mono", monospace`;
    all.forEach((ch, i) => {
      if (typeof ch === 'number') {
        for (let d = 0; d < ch; d++) {
          const [dx, dy] = ORDER[d];
          g.beginPath();
          g.arc(i * TW + TW * (0.3 + dx * 0.4), TH * (0.14 + dy * 0.24), TW * 0.11, 0, 7);
          g.fill();
        }
      } else g.fillText(ch, i * TW + TW / 2, TH / 2 + 1);
    });
    return { canvas: c, n: glyphs.length, total: all.length };
  }

  window.AsciiVideo = function (o) {
    const host = document.body;
    const cv = document.createElement('canvas');
    const bloom = document.createElement('canvas');
    cv.className = 'ascii-gl';
    bloom.className = 'ascii-bloom';
    bloom.style.filter = `blur(${o.glow ?? 6}px) brightness(${o.glowGain ?? 1.4}) saturate(1.3)`;
    bloom.style.opacity = o.glowOpacity ?? 0.85;
    host.prepend(bloom);
    host.prepend(cv);

    const video = document.createElement('video');
    Object.assign(video, { src: o.src, muted: true, loop: true, playsInline: true, autoplay: true, crossOrigin: 'anonymous' });
    video.play().catch(() => addEventListener('pointerdown', () => video.play(), { once: true }));

    const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(prog, n);

    const tex = (unit, name) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.uniform1i(U(name), unit);
      return t;
    };
    const upload = (unit, t, src) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    };
    const tVideo = tex(0, 'uVideo'), tAtlas = tex(1, 'uAtlas'), tMask = tex(2, 'uMask');

    let W, H, dpr, mx = -1e5, my = -1e5, last = 0;
    const [cw, ch] = o.cell || [7, 12];
    const tint = o.tint || [0.8, 0.95, 1];

    function build() {
      W = innerWidth; H = innerHeight;
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = W * dpr; cv.height = H * dpr;
      bloom.width = Math.ceil(W / 4); bloom.height = Math.ceil(H / 4);
      gl.viewport(0, 0, cv.width, cv.height);

      // Sigil mask at half res; sigil-core's compositions draw in CSS px
      const mk = document.createElement('canvas');
      mk.width = Math.ceil(W / 2); mk.height = Math.ceil(H / 2);
      if (o.sigil) {
        const g = mk.getContext('2d');
        g.scale(0.5, 0.5);
        g.fillStyle = '#fff';
        Sigil.seed(7);
        Sigil.weight = o.sigilWeight ?? 2.2;
        Sigil.compose[o.sigil](g, W, H);
        Sigil.weight = 1.5;
      }
      upload(2, tMask, mk);
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden || now - last < 33) return;
      last = now;
      if (video.readyState >= 2) upload(0, tVideo, video);
      const va = video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9;
      gl.uniform2f(U('uRes'), cv.width, cv.height);
      gl.uniform2f(U('uCell'), cw * dpr, ch * dpr);
      gl.uniform2f(U('uMouse'), mx * dpr, my * dpr);
      gl.uniform1f(U('uLens'), (o.lens ?? 150) * dpr);
      gl.uniform1f(U('uAspect'), W / H / va);
      gl.uniform1f(U('uTime'), now / 1000);
      gl.uniform1f(U('uGain'), o.gain ?? 1.5);
      gl.uniform1f(U('uGamma'), o.gamma ?? 0.85);
      gl.uniform1f(U('uBlack'), o.black ?? 0.14);
      gl.uniform1f(U('uSat'), o.sat ?? 1.6);
      gl.uniform1f(U('uColor'), o.color ?? 1);
      gl.uniform3f(U('uTint'), tint[0], tint[1], tint[2]);
      gl.uniform1f(U('uMaskMode'), o.sigil ? (o.carve === 'negative' ? 2 : 1) : 0);
      gl.uniform1f(U('uGlitch'), o.glitch ?? 0);
      gl.uniform1f(U('uBase'), o.base ?? 0.06);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (o.glow !== 0) {
        const b = bloom.getContext('2d');
        b.clearRect(0, 0, bloom.width, bloom.height);
        b.drawImage(cv, 0, 0, bloom.width, bloom.height);
      }
    }

    document.fonts.load(`${TH}px "JetBrains Mono"`).then(() => {
      const A = atlas(RAMPS[o.ramp || 'ascii']);
      upload(1, tAtlas, A.canvas);
      gl.uniform1f(U('uN'), A.n);
      gl.uniform1f(U('uTotal'), A.total);
      build();
      let rt = 0;
      addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
      addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
      document.addEventListener('pointerleave', () => (mx = my = -1e5));
      requestAnimationFrame(frame);
    });
  };
})();
