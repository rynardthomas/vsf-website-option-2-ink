/* VSF full site — behaviour shared by every page.
 *
 *   Smooth scroll   Lenis on wheel and trackpad (touch stays native)
 *   Dock and menu   the floating bar at the bottom and the full-screen menu it opens
 *   In-page links   glide to their section; links to the form focus its first field
 *   Values          the pinned section where hexagon pieces rearrange (home and the firm)
 *   Hero            if the page has one (window.Hero), it starts here with the same scroll
 *
 * With "reduce motion" switched on, or if the animation library is missing, the page is a
 * plain, still page: no pinning, no smooth scroll, every value readable.
 */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  let lenis = null;

  function init() {
    const root = document.documentElement;
    root.classList.add("js");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canAnimate = !!(window.gsap && window.ScrollTrigger);
    const mobile = matchMedia("(max-width: 760px)").matches;
    const still = reduced || !canAnimate;

    if (still) root.classList.add("static-site", "static-hero");
    else {
      gsap.registerPlugin(ScrollTrigger);
      if (window.SplitText) gsap.registerPlugin(SplitText);
      lenis = smoothScroll();
    }

    dock();
    links();
    if (window.Hero) {
      try { window.Hero.init({ lenis, still, mobile }); } catch (err) { console.error(err); }
    }
    if (!still && $("#values")) values();
  }

  /* ---------- Smooth scroll ---------- */
  function smoothScroll() {
    if (!window.Lenis) return null;
    const l = new Lenis({ lerp: 0.1, smoothWheel: true });
    l.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => l.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    return l;
  }

  function goTo(id) {
    const el = document.querySelector(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 20;
    if (lenis) lenis.scrollTo(top, { duration: 1.4 }); else window.scrollTo({ top });
    if (id === "#contact") setTimeout(() => { const f = $("#f-name"); if (f) f.focus({ preventScroll: true }); }, lenis ? 1500 : 50);
  }

  /* ---------- Dock and menu ---------- */
  function dock() {
    const btn = $("#dock-menu"), menu = $("#menu"), label = $(".dock-label");
    if (!btn || !menu) return;
    const open = (on) => {
      btn.setAttribute("aria-expanded", String(on));
      label.textContent = on ? "Close" : "Menu";
      menu.hidden = !on;
      document.body.classList.toggle("menu-open", on);
      if (lenis) on ? lenis.stop() : lenis.start();
      if (on) { const first = $(".menu-links a"); if (first) first.focus(); } else btn.focus({ preventScroll: true });
    };
    btn.addEventListener("click", () => open(btn.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) open(false); });
    menu.addEventListener("click", (e) => { if (e.target.closest("a") && !e.target.closest('a[href^="#"]')) open(false); });
    window.__closeMenu = () => { if (!menu.hidden) open(false); };
  }

  /* ---------- In-page links ---------- */
  function links() {
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2 || !document.querySelector(id)) return;
      e.preventDefault();
      if (window.__closeMenu) window.__closeMenu();
      setTimeout(() => goTo(id), 40);
    }));
    // Arriving from another page with #contact: focus the form once the page has settled
    if (location.hash === "#contact") setTimeout(() => goTo("#contact"), 300);
  }

  /* ---------- Values: pinned, three steps, hexagon pieces rearrange ----------
   *   integrity — the halves join into one whole inside the navy hexagon
   *   consistency — three equal hexagons in a steady rhythm
   *   personal attention — the halves open around a small hexagon at the centre */
  const STATES = [
    { a: { x: 0, y: 0, s: 1, r: 0 }, b: { x: 0, y: 0, s: 0.62, r: 0 }, c: { x: 0, y: 0, s: 0.62, r: 0 }, d: { x: 0, y: 0, s: 1.14, r: 0 } },
    { a: { x: -112, y: 64, s: 0.46, r: 0 }, b: { x: 0, y: 0, s: 0.46, r: 0 }, c: { x: 0, y: 0, s: 0.46, r: 0 }, d: { x: 112, y: -64, s: 0.46, r: 0 } },
    { a: { x: 0, y: 0, s: 0.3, r: 0 }, b: { x: -46, y: 0, s: 0.82, r: -8 }, c: { x: 46, y: 0, s: 0.82, r: 8 }, d: { x: 0, y: 0, s: 1.2, r: 30 } },
  ];

  function values() {
    const pieces = { a: "#vp-a", b: "#vp-b", c: "#vp-c", d: "#vp-d" };
    const slides = $$(".value");
    const bars = $$(".values-progress i");
    const num = $("#values-n");
    const apply = (state) => Object.entries(pieces).forEach(([k, sel]) => {
      const s = state[k];
      $(sel).setAttribute("transform", `translate(${s.x} ${s.y}) rotate(${s.r} 200 200) translate(200 200) scale(${s.s}) translate(-200 -200)`);
    });
    const mix = (A, B, t) => {
      const out = {};
      for (const k of Object.keys(A)) out[k] = { x: A[k].x + (B[k].x - A[k].x) * t, y: A[k].y + (B[k].y - A[k].y) * t, s: A[k].s + (B[k].s - A[k].s) * t, r: A[k].r + (B[k].r - A[k].r) * t };
      return out;
    };
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let current = -1;
    apply(STATES[0]);

    ScrollTrigger.create({
      trigger: "#values", start: "top top", end: "bottom bottom",
      onUpdate: (self) => {
        const p = self.progress * 3;
        const i = Math.min(2, Math.floor(p));
        const within = p - i;
        const t = i < 2 ? ease(clamp01((within - 0.66) / 0.34)) : 0;   // hold, then move in the last third
        apply(mix(STATES[i], STATES[Math.min(2, i + 1)], t));
        bars.forEach((b, k) => { b.style.transform = `scaleX(${k < i ? 1 : k === i ? clamp01(within) : 0})`; });
        if (i !== current) {
          current = i;
          slides.forEach((s, k) => s.classList.toggle("is-on", k === i));
          num.textContent = i + 1;
        }
      },
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
