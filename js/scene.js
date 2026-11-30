/* VSF website — the 3D scene behind the home page scroll story (Three.js r159, global THREE).
 *
 * Everything is built in code from the firm's own mark; there are no model files.
 *
 *   The frame      the V|S hexagon in brushed champagne gold, letters drawn as gold tubes
 *   The corridor   27 thinner hexagons behind it, one for each year since 1999
 *   The honeycomb  four hexagonal tiles at the end, one per practice area
 *   Dust           slow motes of light along the way
 *
 * The scene knows nothing about scrolling. story.js calls setProgress(0..1) and the scene
 * places the camera and objects for that point in the story, easing toward it every frame.
 */
window.Scene = (function () {
  "use strict";

  const T = () => window.THREE;

  // Shared geometry constants (scene units)
  const FRAME_R = 1.6;          // circumradius of the main hexagon
  const RING_GAP = 2.2;         // distance between the year rings
  const YEARS = 27;             // 2000 … 2026
  const CORRIDOR_START = -3;
  const CORRIDOR_END = CORRIDOR_START - (YEARS - 1) * RING_GAP;
  const HONEY_Z = CORRIDOR_END - 10;
  const TILE_R = 0.9;

  const COLORS = { ink: 0x181b2e, ink2: 0x1f2340, gold: 0xcdb089, goldSoft: 0xe7d6b8 };

  function supported() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (_) { return false; }
  }

  /* ---------- Geometry helpers ---------- */

  // Pointy-top hexagon, like the firm's mark
  function hexPoints(r) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 2 + i * (Math.PI / 3);
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return pts;
  }

  function hexShape(r) {
    const THREE = T();
    const s = new THREE.Shape();
    hexPoints(r).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return s;
  }

  function hexRing(outer, inner, depth, bevel) {
    const THREE = T();
    const shape = hexShape(outer);
    const hole = new THREE.Path();
    hexPoints(inner).forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
    hole.closePath();
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, -depth / 2);
    return g;
  }

  // The V|S letters, rebuilt as 3D tube paths from the firm's logo
  // (centre lines in the 120 × 138 logo space, from assets/brand/vsf-mark-geometry.json)
  const LETTERS = {
    v: [[19.2, 55.49], [29.94, 80.49], [40.68, 55.49]],
    bracket: [[72.06, 40.46], [61.14, 40.46], [61.14, 98.91]],
    sStart: [97.85, 59.84],
    sCurves: [
      [[96.17, 56.94], [93.27, 56.26], [90.52, 56.26]],
      [[86.09, 56.26], [83.58, 58.62], [83.58, 62.13]],
      [[83.58, 65.95], [86.71, 67.47], [90.52, 69.0]],
      [[94.95, 70.75], [97.92, 72.66], [97.92, 76.78]],
      [[97.92, 80.9], [94.64, 83.19], [90.37, 83.19]],
      [[86.86, 83.19], [84.19, 81.67], [82.81, 79.15]],
    ],
  };
  function letterGeometries(scale) {
    const THREE = T();
    const P = (x, y) => new THREE.Vector3((x - 60) * scale, -(y - 69) * scale, 0);
    const line = (pts) => {
      const path = new THREE.CurvePath();
      for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(P(...pts[i]), P(...pts[i + 1])));
      return path;
    };
    const s = new THREE.CurvePath();
    let from = LETTERS.sStart;
    LETTERS.sCurves.forEach(([c1, c2, to]) => {
      s.add(new THREE.CubicBezierCurve3(P(...from), P(...c1), P(...c2), P(...to)));
      from = to;
    });
    const r = 1.3 * scale;
    return [
      new THREE.TubeGeometry(line(LETTERS.v), 24, r, 8, false),
      new THREE.TubeGeometry(line(LETTERS.bracket), 24, r, 8, false),
      new THREE.TubeGeometry(s, 120, r, 8, false),
    ];
  }

  // A soft round sprite for the dust
  function dotTexture() {
    const THREE = T();
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,244,220,1)");
    g.addColorStop(0.35, "rgba(230,217,189,0.5)");
    g.addColorStop(1, "rgba(230,217,189,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // Line icons for the four practice tiles, drawn on canvas in champagne
  function iconTexture(id) {
    const THREE = T();
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const x = c.getContext("2d");
    x.strokeStyle = "#e7d6b8";
    x.lineWidth = 9;
    x.lineCap = "round";
    x.lineJoin = "round";
    x.translate(256, 256);
    const rect = (a, b, w, hh) => { x.beginPath(); x.rect(a, b, w, hh); x.stroke(); };
    if (id === "debt") { // a statement with a balance line and a paid mark
      rect(-80, -105, 160, 210);
      [-60, -30, 0].forEach((yy) => { x.beginPath(); x.moveTo(-50, yy); x.lineTo(50, yy); x.stroke(); });
      x.beginPath(); x.moveTo(-50, 52); x.lineTo(-12, 52); x.stroke();
      x.beginPath(); x.arc(32, 52, 26, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.moveTo(21, 53); x.lineTo(29, 62); x.lineTo(45, 42); x.stroke();
    } else if (id === "animal") { // a farm barn with its cross-braced door
      x.beginPath(); x.moveTo(-105, -10); x.lineTo(0, -100); x.lineTo(105, -10); x.lineTo(105, 100); x.lineTo(-105, 100); x.closePath(); x.stroke();
      rect(-40, 20, 80, 80);
      x.beginPath(); x.moveTo(-40, 20); x.lineTo(40, 100); x.moveTo(40, 20); x.lineTo(-40, 100); x.stroke();
      x.beginPath(); x.arc(0, -35, 18, 0, Math.PI * 2); x.stroke();
    } else if (id === "commercial") { // two agreements and a signature
      rect(-95, -100, 130, 170);
      x.fillStyle = "rgba(24,27,46,1)";
      x.fillRect(-35, -70, 130, 170);
      rect(-35, -70, 130, 170);
      [-40, -15, 10].forEach((yy) => { x.beginPath(); x.moveTo(-15, yy); x.lineTo(75, yy); x.stroke(); });
      x.beginPath(); x.moveTo(-15, 62); x.bezierCurveTo(5, 30, 15, 85, 35, 55); x.bezierCurveTo(45, 42, 55, 70, 75, 58); x.stroke();
    } else { // family: two adults and a child
      const person = (cx, cy, r, w) => {
        x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.arc(cx, cy + r * 3.3, w, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
      };
      person(-62, -55, 30, 62);
      person(62, -55, 30, 62);
      person(0, 10, 21, 42);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  // A small studio for the gold to reflect: dark navy room, warm softboxes, one cool strip.
  function environment(renderer) {
    const THREE = T();
    const env = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0c0e1a, side: THREE.BackSide }));
    env.add(room);
    const panel = (w, hh, pos, rgb) => {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb), side: THREE.DoubleSide });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), m);
      p.position.set(...pos);
      p.lookAt(0, 0, 0);
      env.add(p);
    };
    panel(9, 4, [0, 8, 3], [5.2, 4.4, 3.4]);    // warm key from above
    panel(12, 6, [1, 2, 9], [2.6, 2.2, 1.7]);   // broad warm fill behind the viewer (lights the frame's face)
    panel(2, 9, [-8, 1, 2], [1.1, 1.3, 2.0]);   // cool strip left
    panel(3, 7, [8, 0, -2], [3.2, 2.6, 1.9]);   // warm kicker right
    panel(8, 2, [0, -8, -4], [0.5, 0.45, 0.4]); // faint floor bounce
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(env, 0.035).texture;
    pm.dispose();
    return tex;
  }

  /* ---------- Easing and keyframes ---------- */

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const range = (p, a, b) => clamp01((p - a) / (b - a));
  const mix = (a, b, t) => a + (b - a) * t;

  function cameraPath(mobile) {
    const fx = mobile ? 0 : 1.75;       // the frame's x position (right of the headline on desktop)
    const hx = mobile ? 0 : fx + 1.1;   // honeycomb centre
    return {
      fx, hx,
      keys: [
        { p: 0.00, pos: [0, 0.12, mobile ? 9.4 : 6.2], look: [mobile ? 0 : 0.85, 0, 0], fov: mobile ? 46 : 35, shift: mobile ? 0.24 : 0 },
        { p: 0.16, pos: [mobile ? 0 : 0.3, 0.02, mobile ? 8.6 : 5.5], look: [mobile ? 0 : 1.0, 0, 0], fov: mobile ? 46 : 35, shift: mobile ? 0.24 : 0 },
        { p: 0.29, pos: [fx, 0, 0.9], look: [fx, 0, -12], fov: 48, shift: 0 },
        { p: 0.34, pos: [fx, 0, -2.0], look: [mobile ? fx : fx - 2.4, mobile ? 0 : -1.5, -14], fov: 54, shift: mobile ? 0.22 : 0 },
        { p: 0.63, pos: [fx, 0, CORRIDOR_END + 1.2], look: [mobile ? fx : fx - 2.4, mobile ? 0 : -1.5, CORRIDOR_END - 12], fov: 54, shift: mobile ? 0.22 : 0 },
        { p: 0.72, pos: [mobile ? hx : hx - 1.7, 0, HONEY_Z + (mobile ? 8.2 : 7.4)], look: [mobile ? hx : hx - 1.7, 0, HONEY_Z], fov: mobile ? 46 : 40, shift: mobile ? 0.3 : 0 },
        { p: 1.00, pos: [mobile ? hx : hx - 1.5, mobile ? 0 : 0.12, HONEY_Z + (mobile ? 7.8 : 7.0)], look: [mobile ? hx : hx - 1.6, 0, HONEY_Z], fov: mobile ? 46 : 40, shift: mobile ? 0.3 : 0 },
      ],
    };
  }

  function sample(keys, p) {
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i], b = keys[i + 1];
    const t = smooth(range(p, a.p, b.p));
    return {
      pos: a.pos.map((v, k) => mix(v, b.pos[k], t)),
      look: a.look.map((v, k) => mix(v, b.look[k], t)),
      fov: mix(a.fov, b.fov, t),
      shift: mix(a.shift, b.shift, t),
      zoom: mix(a.zoom || 1, b.zoom || 1, t),
    };
  }

  /* ---------- The scene ---------- */

  function create(canvas, opts) {
    const THREE = T();
    const mobile = !!opts.mobile;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));   // sharp on phone screens too
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.ink);
    scene.fog = new THREE.Fog(COLORS.ink, 7, 34);
    scene.environment = environment(renderer);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 120);
    const path = cameraPath(mobile);

    // Lights: the environment does most of the work; a key and a lamp that travels with us
    scene.add(new THREE.AmbientLight(0x404a80, 0.35));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.6);
    key.position.set(3, 5, 6);
    scene.add(key);
    const lamp = new THREE.PointLight(0xffe2b0, 0, 9, 1.6);
    scene.add(lamp);

    const gold = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.3, envMapIntensity: 1.5 });
    const goldThin = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 1, roughness: 0.38, envMapIntensity: 1.0 });

    /* The frame */
    const frame = new THREE.Group();
    const frameScale = mobile ? 0.66 : 0.8;
    frame.scale.setScalar(frameScale);
    frame.position.set(path.fx, 0, 0);
    const ring = new THREE.Mesh(hexRing(FRAME_R, FRAME_R - 0.085, 0.09, 0.012), gold);
    frame.add(ring);
    const letterMat = gold.clone();
    letterMat.transparent = true;
    const letters = new THREE.Group();
    letterGeometries(FRAME_R / 66).forEach((g) => letters.add(new THREE.Mesh(g, letterMat)));
    frame.add(letters);
    scene.add(frame);

    /* The corridor: one ring per year */
    const yearGeo = hexRing(FRAME_R, FRAME_R - 0.035, 0.035, 0);
    const corridor = new THREE.InstancedMesh(yearGeo, goldThin, YEARS);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sc = new THREE.Vector3();
    for (let i = 0; i < YEARS; i++) {
      e.set(0, 0, (i + 1) * 0.045);
      q.setFromEuler(e);
      sc.setScalar(frameScale);
      m4.compose(new THREE.Vector3(path.fx, 0, CORRIDOR_START - i * RING_GAP), q, sc);
      corridor.setMatrixAt(i, m4);
    }
    corridor.instanceMatrix.needsUpdate = true;
    scene.add(corridor);

    /* The honeycomb: four practice tiles */
    const honey = new THREE.Group();
    honey.position.set(path.hx, 0, HONEY_Z);
    if (mobile) honey.scale.setScalar(0.62);
    const w = Math.sqrt(3) * TILE_R * 1.07;
    const y = 1.5 * TILE_R * 1.07 / 2;
    const slots = [[-w / 2, y], [w / 2, y], [0, -y], [w, -y]].map(([a, b]) => [a - w / 4, b]);
    const tileGeo = new THREE.ExtrudeGeometry(hexShape(TILE_R), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 1 });
    tileGeo.translate(0, 0, -0.07);
    const edgeGeo = hexRing(TILE_R + 0.035, TILE_R - 0.01, 0.2, 0);
    const tiles = (opts.practices || []).map((p, i) => {
      const g = new THREE.Group();
      g.position.set(slots[i][0], slots[i][1], 0);
      const face = new THREE.MeshStandardMaterial({ color: COLORS.ink2, metalness: 0.35, roughness: 0.55 });
      g.add(new THREE.Mesh(tileGeo, face));
      const edgeMat = goldThin.clone();
      edgeMat.emissive = new THREE.Color(COLORS.gold);
      edgeMat.emissiveIntensity = 0;
      g.add(new THREE.Mesh(edgeGeo, edgeMat));
      const iconMat = new THREE.MeshBasicMaterial({ map: iconTexture(p.id), transparent: true, opacity: 0.5, depthWrite: false });
      const icon = new THREE.Mesh(new THREE.PlaneGeometry(TILE_R * 0.95, TILE_R * 0.95), iconMat);
      icon.position.z = 0.096;
      g.add(icon);
      honey.add(g);
      return { group: g, face, edgeMat, iconMat, lift: 0 };
    });
    scene.add(honey);

    /* Dust */
    const COUNT = mobile ? 380 : 900;
    const pos = new Float32Array(COUNT * 3);
    const speed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = path.fx + (Math.random() - 0.5) * 9;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 2] = 6 - Math.random() * (6 - HONEY_Z + 4);
      speed[i] = 0.04 + Math.random() * 0.12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: mobile ? 0.05 : 0.04, map: dotTexture(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: COLORS.goldSoft }));
    scene.add(dust);

    /* State */
    let target = 0, p = 0, active = true, raf = 0, last = performance.now();
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    let activeTile = 0;
    let lensShift = -1;
    const view = { w: 1, h: 1 };
    const look = new THREE.Vector3();

    if (!mobile) {
      window.addEventListener("pointermove", (ev) => {
        pointer.x = ev.clientX / window.innerWidth - 0.5;
        pointer.y = ev.clientY / window.innerHeight - 0.5;
      }, { passive: true });
    }

    function resize() {
      const wpx = canvas.clientWidth || window.innerWidth;
      const hpx = canvas.clientHeight || window.innerHeight;
      renderer.setSize(wpx, hpx, false);
      view.w = wpx; view.h = hpx;
      camera.aspect = wpx / hpx;
      lensShift = -1; // re-apply the lens shift for the new size on the next frame
      camera.updateProjectionMatrix();
    }

    function frameUpdate(dt, time) {
      p += (target - p) * Math.min(1, dt * 6); // ease toward the scroll position

      const c = sample(path.keys, p);
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
      const calm = 1 - range(p, 0.2, 0.3) + range(p, 0.72, 0.8); // parallax only while standing still
      camera.position.set(c.pos[0] + pointer.sx * 0.35 * calm, c.pos[1] - pointer.sy * 0.22 * calm, c.pos[2]);
      look.set(c.look[0], c.look[1], c.look[2]);
      camera.lookAt(look);
      // Lens shift (phones): lifts the picture into the top of the screen without moving the
      // camera off the corridor's axis, so the rings still line up behind the frame.
      if (Math.abs(camera.fov - c.fov) > 0.01 || Math.abs(lensShift - c.shift) > 0.001 || Math.abs(camera.zoom - c.zoom) > 0.001) {
        camera.fov = c.fov;
        camera.zoom = c.zoom;
        lensShift = c.shift;
        if (lensShift > 0.001) camera.setViewOffset(view.w, view.h, 0, view.h * lensShift, view.w, view.h); else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      }

      // The frame breathes in the hero, then turns square-on as we approach it
      const approach = smooth(range(p, 0.14, 0.27));
      frame.rotation.y = mix(-0.32 + Math.sin(time * 0.35) * 0.06, 0, approach);
      frame.rotation.x = mix(0.06 + Math.sin(time * 0.27) * 0.03, 0, approach);
      letterMat.opacity = 1 - smooth(range(p, 0.22, 0.28));
      letters.visible = letterMat.opacity > 0.01;

      // The lamp travels just ahead of the camera through the corridor
      lamp.position.set(camera.position.x + 0.4, camera.position.y + 0.5, camera.position.z - 2.5);
      lamp.intensity = 6 * smooth(range(p, 0.22, 0.32)) * (1 - smooth(range(p, 0.66, 0.74)));
      key.intensity = 1.6 + 1.2 * smooth(range(p, 0.68, 0.78));

      corridor.visible = p < 0.7;   // the last rings would otherwise cross the practice captions

      // Practice tiles: the active one lifts and its edge lights up
      const tp = range(p, 0.72, 1);
      activeTile = Math.min(tiles.length - 1, Math.floor(tp * tiles.length * 0.999));
      const reveal = smooth(range(p, 0.6, 0.74));
      tiles.forEach((t, i) => {
        const on = i === activeTile && p > 0.7 ? 1 : 0;
        t.lift += (on - t.lift) * Math.min(1, dt * 5);
        t.group.position.z = mix(-1.5, 0, reveal) + t.lift * 0.42;
        t.group.rotation.x = (1 - reveal) * 0.5;
        t.edgeMat.emissiveIntensity = t.lift * 0.55;
        t.iconMat.opacity = (0.28 + t.lift * 0.72) * reveal;
        t.group.scale.setScalar(1 + t.lift * 0.05);
      });
      honey.rotation.y = mobile ? 0 : -0.12 + pointer.sx * 0.12 * calm;
      honey.rotation.x = mobile ? 0 : 0.06 - pointer.sy * 0.08 * calm;

      // Dust drifts upward and wraps
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        arr[i * 3 + 1] += speed[i] * dt;
        if (arr[i * 3 + 1] > 3) arr[i * 3 + 1] = -3;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!active) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frameUpdate(dt, now / 1000);
      renderer.render(scene, camera);
    }

    resize();
    frameUpdate(1, 0);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);

    /**
     * Phones: fit the hexagon (hero) and the honeycomb (practices) into the free space above
     * their captions, so the 3D never sits behind text. Areas are [top, bottom] in canvas pixels.
     * The lens shift moves the picture up or down; the zoom makes it fit the height.
     */
    function fitPhone(areas) {
      if (!mobile) return;
      const H = view.h;
      const fit = ([top, bottom], objH, dist, fov) => {
        const px = (objH / (2 * dist * Math.tan((fov * Math.PI) / 360))) * H;
        return { shift: (H / 2 - (top + bottom) / 2) / H, zoom: Math.min(1.25, Math.max(0.35, ((bottom - top) * 0.88) / px)) };
      };
      const k = path.keys;
      const heroFit = fit(areas.hero, 2 * FRAME_R * frameScale * 1.08, (k[0].pos[2] + k[1].pos[2]) / 2, k[0].fov);
      const honeyFit = fit(areas.honey, 2 * (0.75 * TILE_R * 1.07 + TILE_R) * honey.scale.y * 1.08, (k[5].pos[2] + k[6].pos[2]) / 2 - HONEY_Z - 0.4, k[5].fov);
      [0, 1].forEach((i) => Object.assign(k[i], heroFit));
      [5, 6].forEach((i) => Object.assign(k[i], honeyFit));
      lensShift = -1;
    }

    return {
      fitPhone,
      setProgress(v) { target = clamp01(v); },
      jump(v) { target = p = clamp01(v); },
      setActive(v) { active = !!v; last = performance.now(); },
      activeTile: () => activeTile,
      resize,
      renderStill() { frameUpdate(1, 0); renderer.render(scene, camera); },
      stop() { cancelAnimationFrame(raf); },
    };
  }

  return { create, supported };
})();
