/* VSF full site — hero 1, "the gold hexagon".
 *
 * The 3D scene (scene.js) behind a tall pinned section. One ScrollTrigger turns the scroll
 * position into progress (0..1); the scene eases toward it and three captions fade in and out:
 *
 *   0.00 – 0.16   "Steady counsel since 1999." The gold V|S hexagon turns slowly
 *   0.16 – 0.32   The camera pushes through the hexagon
 *   0.32 – 0.64   Through the years: one ring per year, the count runs 1999 → 2026
 *   0.64 – 1.00   Four practices: the honeycomb, one tile lit per practice
 */
window.Hero = (function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const range = (p, a, b) => clamp01((p - a) / (b - a));

  let scene = null;

  function init({ lenis, still, mobile }) {
    if (window.THREE && Scene.supported()) {
      try { scene = Scene.create($("#scene"), { mobile, practices: VSF.practices }); } catch (err) { console.error(err); scene = null; }
    }
    if (!scene) document.documentElement.classList.add("no-webgl");
    const refit = () => { if (scene) { scene.resize(); if (mobile) fitPhone(); } };
    window.addEventListener("resize", refit);
    if (mobile && scene) { fitPhone(); (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitPhone); }

    if (still) {
      if (scene) { scene.renderStill(); scene.setActive(false); }
      finishIntro(lenis);
      return;
    }
    intro(lenis);
    story();
    if (scene && "IntersectionObserver" in window) {
      new IntersectionObserver((es) => es.forEach((e) => scene.setActive(e.isIntersecting)), { rootMargin: "100px" }).observe($("#story"));
    }
  }

  /* Phones: give the 3D the free space above each caption, so it never sits behind text.
     Measured in the stage's own pixels; captions are measured without their scroll offsets. */
  function fitPhone() {
    const story = $("#story"), top = $(".topbar");
    const storyTop = story.getBoundingClientRect().top + window.scrollY;
    const below = top ? top.offsetTop + top.offsetHeight - storyTop : 0;   // the top bar covers the stage at first
    const capTop = (sel) => { const cap = $(sel); const wrap = cap.querySelector(".wrap"); return cap.offsetTop + wrap.offsetTop; };
    const gap = 18;
    scene.fitPhone({
      hero: [Math.max(12, below + 10), capTop("#cap-hero") - gap],
      honey: [14, capTop(".cap-practices") - gap],   // the top bar has scrolled away by the last chapter
    });
  }

  /* The logo draws itself, the curtain lifts, the headline rises */
  function intro(lenis) {
    const curtain = $("#intro");
    const paths = $$(".intro-mark path");
    const split = new SplitText("#hero-title", { type: "lines", linesClass: "line" });
    split.lines.forEach((line) => { const inner = document.createElement("span"); inner.style.display = "block"; while (line.firstChild) inner.append(line.firstChild); line.append(inner); });
    const inners = split.lines.map((l) => l.firstChild);
    paths.forEach((p) => { const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; });
    gsap.set(inners, { yPercent: 105 });
    gsap.set([".hero-lede", ".hero-actions", ".scroll-hint"], { autoAlpha: 0, y: 18 });
    if (lenis) lenis.stop();
    gsap.timeline({ defaults: { ease: "power3.inOut" }, onComplete: () => finishIntro(lenis) })
      .to(paths[0], { strokeDashoffset: 0, duration: 1.1 })
      .to(paths.slice(1), { strokeDashoffset: 0, duration: 0.7, stagger: 0.12 }, "-=0.35")
      .to(curtain, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "power4.inOut" }, "+=0.25")
      .to(inners, { yPercent: 0, duration: 1.0, stagger: 0.1, ease: "power4.out" }, "-=0.35")
      .to([".hero-lede", ".hero-actions", ".scroll-hint"], { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: "power2.out" }, "-=0.6");
  }

  function finishIntro(lenis) {
    const el = $("#intro");
    if (el) el.style.display = "none";
    if (lenis) lenis.start();
  }

  function story() {
    const hero = $("#cap-hero"), years = $(".cap-years"), practices = $(".cap-practices");
    const yearEl = $("#year"), items = $$("#milestones li"), plist = $$("#practice-list li"), bar = $("#story-bar");
    let lastYear = 0, lastTile = -1;
    const show = (el, o, dy) => {
      el.style.opacity = o;
      el.style.visibility = o > 0.01 ? "visible" : "hidden";
      el.style.transform = dy ? `translateY(${dy}px)` : "";
    };

    function update(p) {
      if (scene) scene.setProgress(p);
      bar.style.transform = `scaleX(${p})`;
      const heroOut = range(p, 0.07, 0.15);
      show(hero, 1 - heroOut, -40 * heroOut);

      const yIn = range(p, 0.3, 0.35), yOut = range(p, 0.62, 0.67);
      show(years, Math.min(yIn, 1 - yOut), 30 * (1 - yIn) - 30 * yOut);
      const year = 1999 + Math.round(27 * range(p, 0.34, 0.62));
      if (year !== lastYear) {
        lastYear = year;
        yearEl.textContent = year;
        let current = null;
        items.forEach((li) => { if (Number(li.dataset.year) <= year) current = li; });
        items.forEach((li) => li.classList.toggle("on", li === current));
      }

      const pIn = range(p, 0.69, 0.75);
      show(practices, pIn, 30 * (1 - pIn));
      const tile = Math.min(3, Math.floor(range(p, 0.72, 1) * 4 * 0.999));
      if (tile !== lastTile) { lastTile = tile; plist.forEach((li, i) => li.classList.toggle("active", i === tile)); }
    }

    ScrollTrigger.create({
      trigger: "#story", start: "top top", end: "bottom bottom",
      onUpdate: (self) => update(self.progress),
      onRefresh: (self) => update(self.progress),
    });
    update(0);
  }

  return { init };
})();
