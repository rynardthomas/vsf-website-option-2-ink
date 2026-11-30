/* VSF website, option C — the hero: an aerial view of a honeycomb plaza (Three.js r159, global THREE).
 *
 * Hundreds of hexagonal stone columns, the shape of the firm's mark, seen from above in
 * late-afternoon sun. Long shadows, gold light on the column tops, a few gold columns and a
 * walkway cutting across. Everything is built in code; there are no photos or model files.
 *
 *   intro      the columns rise out of the plaza on load
 *   progress   0..1 as the visitor scrolls past the hero: the camera rises and the columns settle
 */
window.Plaza = (function () {
  "use strict";

  const COLORS = { ink: 0x181b2e, gold: 0xcdb089 };

  function supported() {
    try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (_) { return false; }
  }

  // Smooth value noise for the column heights (deterministic, so the plaza looks the same each visit)
  function noise2(x, y) {
    const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => 0.6 * noise2(x, y) + 0.3 * noise2(x * 2.1, y * 2.1) + 0.1 * noise2(x * 4.3, y * 4.3);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rand = (i) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

  // A small studio for the gold columns to reflect
  function environment(renderer) {
    const THREE = window.THREE;
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x0c0e1a, side: THREE.BackSide })));
    const panel = (w, h, pos, rgb) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb), side: THREE.DoubleSide }));
      p.position.set(...pos); p.lookAt(0, 0, 0); env.add(p);
    };
    panel(10, 3, [-8, 3, -4], [5, 3.8, 2.4]);   // the low sun
    panel(12, 8, [0, 9, 2], [0.6, 0.7, 1.1]);   // the evening sky
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(env, 0.04).texture;
    pm.dispose();
    return tex;
  }

  function create(canvas, opts) {
    const THREE = window.THREE;
    const mobile = !!opts.mobile;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));   // sharp on phone screens too
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.ink);
    scene.fog = new THREE.Fog(COLORS.ink, 22, 52);
    scene.environment = environment(renderer);

    const camera = new THREE.PerspectiveCamera(mobile ? 42 : 30, 1, 0.1, 120);

    // Light: a low, warm sun from the back left throws long shadows toward the viewer
    scene.add(new THREE.HemisphereLight(0x8090d8, 0x0c0e1a, 0.45));
    const sun = new THREE.DirectionalLight(0xffd4a0, 4.2);
    sun.position.set(-16, 9.5, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 70 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    // Ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x141729, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    /* The plaza: pointy-top hexagonal columns on an axial grid */
    const R = 0.6, GAP = 0.07, cell = R + GAP;
    const COLS = mobile ? 22 : 36, ROWS = mobile ? 34 : 28;
    const cells = [];
    for (let r = 0; r < ROWS; r++) {
      for (let q = 0; q < COLS; q++) {
        const x = Math.sqrt(3) * cell * (q - COLS / 2 + (r % 2) * 0.5);
        const z = 1.5 * cell * (r - ROWS / 2);
        cells.push({ x, z });
      }
    }
    cells.forEach((c, i) => {
      const n = fbm(c.x * 0.16 + 3.1, c.z * 0.16 + 7.7);
      const walk = Math.abs(c.z - 0.42 * c.x - 3.2) < 1.15;              // a walkway cutting across
      const calm = smooth(2.5, 9, Math.hypot(c.x * 0.8, c.z * 1.2));      // keep the middle low, behind the headline
      let h = 0.06 + 0.1 * n;
      let tall = false;
      if (!walk && n > 0.52) { h = 0.5 + 4.6 * Math.pow((n - 0.52) / 0.48, 1.2) * (0.3 + 0.7 * calm); tall = h > 0.7; }
      if (walk) h = 0.03;
      c.h = h;
      c.tall = tall;
      c.gold = tall && rand(i) > 0.86;
      c.rose = !tall && !walk && rand(i + 7) > 0.975;
      c.walk = walk;
      c.phase = rand(i + 3) * Math.PI * 2;
      c.delay = Math.min(1, Math.hypot(c.x, c.z) / 22) * 0.6 + rand(i + 11) * 0.15;
    });

    const geo = new THREE.CylinderGeometry(R, R, 1, 6, 1);
    geo.translate(0, 0.5, 0);
    const stone = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.06, envMapIntensity: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: COLORS.gold, metalness: 0.92, roughness: 0.3, envMapIntensity: 1.3 });
    const stoneCells = cells.filter((c) => !c.gold), goldCells = cells.filter((c) => c.gold);
    const stoneMesh = new THREE.InstancedMesh(geo, stone, stoneCells.length);
    const goldMesh = new THREE.InstancedMesh(geo, goldMat, Math.max(1, goldCells.length));
    [stoneMesh, goldMesh].forEach((m) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
    const col = new THREE.Color();
    stoneCells.forEach((c, i) => {
      if (c.rose) col.setHex(0x8f5f50);
      else if (c.walk) col.setHex(0x3a4068);
      else col.setHex(c.tall ? 0x2a2f52 : 0x222743).offsetHSL(0, 0, (rand(i + 5) - 0.5) * 0.04);
      stoneMesh.setColorAt(i, col);
    });
    stoneMesh.instanceColor.needsUpdate = true;
    if (!goldCells.length) goldMesh.count = 0;

    const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
    function place(mesh, list, intro, settle, time) {
      list.forEach((c, i) => {
        const rise = smooth(c.delay, c.delay + 0.5, intro);
        const breathe = c.tall ? 1 + 0.06 * Math.sin(time * 0.5 + c.phase) : 1;
        const h = Math.max(0.01, c.h * rise * breathe * (1 - 0.85 * settle * (c.tall ? 1 : 0.3)));
        pos.set(c.x, 0, c.z);
        scl.set(1, h, 1);
        m4.compose(pos, quat, scl);
        mesh.setMatrixAt(i, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }

    /* State */
    let target = 0, p = 0, intro = 0, introTarget = 0, active = true, raf = 0, last = performance.now();
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const look = new THREE.Vector3();
    if (!mobile) window.addEventListener("pointermove", (e) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });

    function resize() {
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function update(dt, time) {
      p += (target - p) * Math.min(1, dt * 6);
      intro += (introTarget - intro) * Math.min(1, dt * 1.6);
      pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 2);
      pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 2);
      const drift = time * 0.06;
      // From an oblique aerial view to straight down as the visitor scrolls on
      const y = (mobile ? 30 : 21) + 10 * p;
      const z = (mobile ? 11 : 15) * (1 - 0.8 * p);
      camera.position.set(Math.sin(drift) * 1.6 + pointer.sx * 1.2, y - pointer.sy * 0.8, z + Math.cos(drift) * 0.8);
      look.set(Math.sin(drift) * 1.6, 0, -2 * (1 - p));
      camera.lookAt(look);
      place(stoneMesh, stoneCells, intro, p, time);
      if (goldCells.length) place(goldMesh, goldCells, intro, p, time);
    }

    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (!active) return;
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      update(dt, t / 1000);
      renderer.render(scene, camera);
    }

    resize();
    update(0, 0);
    raf = requestAnimationFrame(loop);

    return {
      setProgress(v) { target = Math.min(1, Math.max(0, v)); },
      rise() { introTarget = 1.25; },
      setActive(v) { active = !!v; last = performance.now(); },
      renderStill() { introTarget = intro = 1.25; update(1, 2); renderer.render(scene, camera); },
      resize,
    };
  }

  return { create, supported };
})();
