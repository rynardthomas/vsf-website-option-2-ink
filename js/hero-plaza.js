/* VSF full site — hero 3, "the plaza".
 * The honeycomb plaza (plaza.js) rises on load; scrolling past it lifts the camera and settles
 * the columns while the name fades. Started by core.js with the shared smooth scroll.
 */
window.Hero = (function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  function init({ still, mobile }) {
    let plaza = null;
    if (window.THREE && Plaza.supported()) {
      try { plaza = Plaza.create($("#plaza-canvas"), { mobile }); } catch (err) { console.error(err); }
    }
    if (!plaza) document.documentElement.classList.add("no-webgl");
    window.addEventListener("resize", () => plaza && plaza.resize());

    if (still) {
      if (plaza) { plaza.renderStill(); plaza.setActive(false); }
      return;
    }

    // Intro: the columns rise, then the mark and the name
    gsap.set([".plaza-mark", "#hero-title span", ".plaza-scroll"], { autoAlpha: 0, y: 18 });
    gsap.set("#dock", { autoAlpha: 0, y: 30 });
    if (plaza) plaza.rise();
    gsap.timeline({ delay: 0.5 })
      .to(".plaza-mark", { autoAlpha: 1, y: 0, duration: 1.0, ease: "power3.out" })
      .to("#hero-title span", { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.15, ease: "power3.out" }, "-=0.6")
      .to([".plaza-scroll", "#dock"], { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out" }, "-=0.4");

    const copy = $(".plaza-copy");
    ScrollTrigger.create({
      trigger: "#plaza", start: "top top", end: "bottom top",
      onUpdate: (self) => {
        if (plaza) plaza.setProgress(self.progress);
        copy.style.opacity = 1 - clamp01(self.progress * 1.8);
        copy.style.transform = `translateY(${-60 * self.progress}px)`;
      },
    });

    if (plaza && "IntersectionObserver" in window) {
      new IntersectionObserver((es) => es.forEach((e) => plaza.setActive(e.isIntersecting)), { rootMargin: "60px" }).observe($("#plaza"));
    }
  }

  return { init };
})();
