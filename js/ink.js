/* VSF website, option B — the ink on the home page (plain WebGL, one fragment shader).
 *
 * Navy ink blooms on paper and drifts like ink in water. The pointer stirs it. Then, as the
 * visitor scrolls, it gathers into the V|S hexagon, and finally floods outward until the
 * whole screen is navy, which carries straight into the dark section below.
 *
 * The scene knows nothing about scrolling. story-v2.js sets three numbers (0..1):
 *   bloom   the ink appearing on load
 *   gather  cloud → crisp hexagon outline
 *   flood   the navy spreading out from the mark
 * The crisp line and letters on top are an SVG (#ink-mark), so the end state is sharp
 * even though the ink is drawn at reduced resolution.
 */
window.Ink = (function () {
  "use strict";

  const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }";

  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uBloom, uGather, uFlood, uScale;
uniform vec2 uCenter, uMouse, uPool;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
// Signed distance to a pointy-top hexagon with circumradius r
float sdHex(vec2 p, float r){
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  float a = r * 0.866025404;          // apothem
  p = abs(p.yx);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * a, k.z * a), a);
  return length(p) * sign(p.y);
}

void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;   // y up, 1 unit = screen height
  vec2 c = p - uCenter;
  float t = uTime * 0.045;

  // Stir around the pointer
  vec2 dm = c - (uMouse - uCenter);
  float stir = exp(-dot(dm, dm) * 10.0) * (1.0 - uGather);
  vec2 swirl = vec2(-dm.y, dm.x) * stir * 1.4;

  // Domain-warped noise: the soft, folding look of ink in water
  vec2 cs = c / max(uScale, 0.05) * 0.24;
  vec2 q = vec2(fbm(cs * 2.0 + vec2(0.0, t)), fbm(cs * 2.0 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(cs * 2.4 + 3.6 * q + vec2(1.7, 9.2) + swirl + t * 0.7),
                fbm(cs * 2.4 + 3.6 * q + vec2(8.3, 2.8) - t * 0.6));
  float cloud = fbm(cs * 2.2 + 3.2 * r);

  // The ink lives in a soft pool around the mark, growing with bloom
  float pool = length(c / (uScale * uPool)) + 0.45 * (r.x - 0.5);
  float body = smoothstep(1.05 * uBloom + 0.02, 0.1 * uBloom, pool);
  float inkCloud = smoothstep(0.27, 0.62, cloud) * body;
  inkCloud = pow(inkCloud, 0.8);

  // Gather: the cloud tightens onto the hexagon outline
  float g = smoothstep(0.0, 1.0, uGather);
  float wob = (1.0 - g) * 0.06 * (r.y - 0.5);
  float d = sdHex(c + wob, uScale);
  float w = mix(0.07, 0.0016, g) * (uScale / 0.27);
  float outline = 1.0 - smoothstep(w, w + (0.004 + (1.0 - g) * 0.06) * (uScale / 0.27), abs(d));
  float ink = mix(inkCloud, outline * (0.6 + 0.4 * g), g);
  ink = max(ink, inkCloud * (1.0 - g) * (1.0 - g));
  ink = max(ink, smoothstep(0.55, 0.85, cloud) * (1.0 - smoothstep(0.0, w * 6.0, abs(d))) * g * (1.0 - g) * 2.0);

  // Flood: navy spreads out from the mark with a rippling edge
  float reach = uFlood * 2.4;
  float fl = smoothstep(-0.03, 0.03, reach - length(c) - 0.35 * (cloud - 0.5) * (1.0 - uFlood * 0.6));
  fl *= smoothstep(0.0, 0.04, uFlood);   // nothing floods until the flood starts
  ink = clamp(max(ink, fl), 0.0, 1.0);

  vec3 paper = vec3(0.957, 0.961, 0.973);
  vec3 navy  = vec3(0.094, 0.106, 0.180);
  vec3 deep  = vec3(0.180, 0.220, 0.420);
  vec3 gold  = vec3(0.804, 0.690, 0.537);

  // Thin ink reads slightly bluer, dense ink is the firm's navy
  vec3 inkCol = mix(deep, navy, smoothstep(0.3, 0.95, ink));
  vec3 col = mix(paper, inkCol, ink);
  // A faint gold sheen along the edges of the ink
  float edge = ink * (1.0 - ink) * 4.0;
  col = mix(col, gold, edge * 0.22 * (1.0 - fl) * smoothstep(0.45, 0.7, cloud));
  // Paper grain
  col += (hash(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}`;

  function supported() {
    try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && c.getContext("webgl")); } catch (_) { return false; }
  }

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function create(canvas, opts) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL unavailable");
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {};
    ["uRes", "uTime", "uBloom", "uGather", "uFlood", "uScale", "uCenter", "uMouse", "uPool"].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });

    // Ink is soft, so it is drawn at reduced resolution and scaled up by CSS
    const quality = 0.6;   // the same sharpness on phones as on desktop
    const target = { bloom: 0, gather: 0, flood: 0 };
    const now = { bloom: 0, gather: 0, flood: 0 };
    const mouse = { x: 9, y: 9, sx: 9, sy: 9 }; // far away until the pointer moves
    let center = { x: 0.3, y: 0, s: 0.27 };
    // How far the ink pool spreads around the mark: wide and short on phones, so it stays above the text
    let pool = opts.mobile ? [2.6, 1.2] : [1.85, 2.35];
    let active = true, raf = 0, last = performance.now(), start = last;

    window.addEventListener("pointermove", (e) => {
      const h = window.innerHeight;
      mouse.x = (e.clientX - window.innerWidth / 2) / h;
      mouse.y = -(e.clientY - h / 2) / h;
      if (mouse.sx > 5) { mouse.sx = mouse.x; mouse.sy = mouse.y; }
    }, { passive: true });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr * quality));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr * quality));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }

    function draw(time) {
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uBloom, now.bloom);
      gl.uniform1f(U.uGather, now.gather);
      gl.uniform1f(U.uFlood, now.flood);
      gl.uniform1f(U.uScale, center.s);
      gl.uniform2f(U.uCenter, center.x, center.y);
      gl.uniform2f(U.uMouse, mouse.sx, mouse.sy);
      gl.uniform2f(U.uPool, pool[0], pool[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (!active) return;
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const k = Math.min(1, dt * 5);
      for (const key of ["bloom", "gather", "flood"]) now[key] += (target[key] - now[key]) * k;
      mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2.5);
      mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2.5);
      draw((t - start) / 1000);
    }

    resize();
    raf = requestAnimationFrame(loop);

    return {
      set(values) { Object.assign(target, values); },
      jump(values) { Object.assign(target, values); Object.assign(now, values); },
      setCenter(x, y, s) { center = { x, y, s }; },
      setActive(v) { active = !!v; last = performance.now(); },
      renderStill(values) { Object.assign(target, values); Object.assign(now, values); resize(); draw(8); },
      resize,
    };
  }

  return { create, supported };
})();
