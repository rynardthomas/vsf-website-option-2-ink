/* VSF full site — hero 2, "ink to signature".
 *
 * Navy ink (ink.js) blooms on paper beside the headline. One ScrollTrigger turns the scroll
 * position in the tall #story section into progress (0..1):
 *
 *   0.00 – 0.20   Hero on paper: the pointer stirs the ink
 *   0.15 – 0.60   The ink gathers into the hexagon; the line and the letters write themselves
 *   0.33 – 0.66   "Twenty-seven years of steady, personal counsel." with three facts
 *   0.64 – 0.86   The ink floods the page navy and the mark turns gold
 *   0.80 – 1.00   "Consistency is the only currency."
 */
window.Hero = (function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const range = (p, a, b) => clamp01((p - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const isPhone = () => matchMedia("(max-width: 760px)").matches;

  let ink = null;
  const layout = { x: 0.45, y: 0, s: 0.27 };

  function init({ still }) {
    if (window.Ink && Ink.supported()) {
      try { ink = Ink.create($("#ink"), { mobile: isPhone() }); } catch (err) { console.error(err); ink = null; }
    }
    if (!ink) document.documentElement.classList.add("no-webgl");
    placeMark();
    window.addEventListener("resize", () => { placeMark(); if (ink) ink.resize(); });
    if (document.fonts) document.fonts.ready.then(placeMark);

    if (still) {
      if (ink) { ink.renderStill({ bloom: 1, gather: 1, flood: 0 }); ink.setActive(false); }
      return;
    }
    const paths = prepareMark();
    intro();
    story(paths);
    if (ink && "IntersectionObserver" in window) {
      new IntersectionObserver((es) => es.forEach((e) => ink.setActive(e.isIntersecting)), { rootMargin: "80px" }).observe($("#story"));
    }
  }

  /* Where the ink and the mark sit, in units of screen height from the centre (y up).
     Desktop: to the right of the text. Phones: in the free space above the captions, so the
     ink never runs behind text: first above the headline, then (as it gathers) above the facts. */
  const phoneLayout = { hero: null, mark: null };

  function placeMark() {
    const stage = $(".ink-stage");
    const W = stage.clientWidth, H = stage.clientHeight;
    if (isPhone()) {
      const story = $("#story"), top = $(".topbar");
      const below = top ? top.offsetTop + top.offsetHeight - (story.getBoundingClientRect().top + window.scrollY) : 0;
      const capTop = (sel) => { const cap = $(sel); return cap.offsetTop + cap.querySelector(".wrap").offsetTop; };
      const area = (a, b, poolY) => {
        const span = Math.max(40, b - a);
        const s = Math.min(0.16, span / (2 * poolY * H));
        return { x: 0, y: (H / 2 - (a + b) / 2) / H, s };
      };
      phoneLayout.hero = area(Math.max(12, below + 8), capTop("#cap-hero") - 16, 1.25);
      phoneLayout.mark = area(18, capTop("#cap-firm") - 22, 1.05);
      Object.assign(layout, phoneLayout.mark);
    } else {
      phoneLayout.hero = phoneLayout.mark = null;
      Object.assign(layout, { x: Math.min(0.5, W / H / 2 - 0.36), y: 0.02, s: 0.27 });
    }
    setInkCenter(0);
    const mark = $("#ink-mark");
    const h = 2 * layout.s * H * (138 / 132);   // the hexagon spans 132 of the logo's 138 units
    const w = h * (120 / 138);
    Object.assign(mark.style, { width: w + "px", height: h + "px", left: W / 2 + layout.x * H - w / 2 + "px", top: H / 2 - layout.y * H - h / 2 + "px" });
  }

  // t: 0 = hero position, 1 = mark position (phones only; desktop keeps one position)
  function setInkCenter(t) {
    if (!ink) return;
    if (!phoneLayout.hero) { ink.setCenter(layout.x, layout.y, layout.s); return; }
    const a = phoneLayout.hero, b = phoneLayout.mark;
    ink.setCenter(0, a.y + (b.y - a.y) * t, a.s + (b.s - a.s) * t);
  }

  function prepareMark() {
    return $$("#ink-mark path").map((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      return { p, len };
    });
  }

  function intro() {
    const split = new SplitText("#hero-title", { type: "lines", linesClass: "line" });
    split.lines.forEach((line) => { const inner = document.createElement("span"); inner.style.display = "block"; while (line.firstChild) inner.append(line.firstChild); line.append(inner); });
    const inners = split.lines.map((l) => l.firstChild);
    gsap.set(inners, { yPercent: 110 });
    gsap.set([".v2-lede", ".ink-hero .hero-actions"], { autoAlpha: 0, y: 16 });
    const bloom = { v: 0 };
    gsap.timeline({ delay: 0.15 })
      .to(bloom, { v: 1, duration: 2.8, ease: "power2.out", onUpdate: () => ink && ink.set({ bloom: bloom.v }) }, 0)
      .to(inners, { yPercent: 0, duration: 1.1, stagger: 0.09, ease: "power4.out" }, 0.35)
      .to([".v2-lede", ".ink-hero .hero-actions"], { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.1, ease: "power2.out" }, 0.9);
  }

  function story(paths) {
    const hero = $("#cap-hero"), firm = $("#cap-firm"), motto = $("#cap-motto"), mark = $("#ink-mark");
    const facts = $$(".firm-facts > div");
    const top = $(".topbar");
    const show = (el, o, dy) => {
      el.style.opacity = o;
      el.style.visibility = o > 0.01 ? "visible" : "hidden";
      el.style.transform = dy ? `translateY(${dy}px)` : "";
    };

    function update(p) {
      const gather = smooth(range(p, 0.15, 0.5));
      const flood = range(p, 0.64, 0.86);
      if (ink) ink.set({ gather, flood });
      setInkCenter(smooth(range(p, 0.12, 0.32)));
      paths.forEach(({ p: path, len }, i) => {
        const t = i === 0 ? range(p, 0.36, 0.52) : range(p, 0.46 + i * 0.03, 0.56 + i * 0.03);
        path.style.strokeDashoffset = len * (1 - t);
      });
      mark.style.color = flood > 0.35 ? "var(--champagne)" : "var(--ink)";
      mark.style.opacity = ink ? (gather > 0.6 ? 1 : 0) : 1;
      show(hero, 1 - range(p, 0.1, 0.2), -36 * range(p, 0.1, 0.2));
      const fIn = range(p, 0.33, 0.4), fOut = range(p, 0.6, 0.66);
      show(firm, Math.min(fIn, 1 - fOut), 24 * (1 - fIn) - 24 * fOut);
      facts.forEach((f, i) => { const o = range(p, 0.37 + i * 0.04, 0.42 + i * 0.04); f.style.opacity = o; f.style.transform = `translateY(${12 * (1 - o)}px)`; });
      show(motto, range(p, 0.8, 0.88), 20 * (1 - range(p, 0.8, 0.88)));
      // The top bar sits on paper at first, on navy once the ink floods
      if (top) top.classList.toggle("on-light", flood < 0.5);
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
