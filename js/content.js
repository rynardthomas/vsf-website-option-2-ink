/* VSF full site — page content, rendered from assets/data.js.
 * Content is rendered from assets/data.js with DOM methods (never innerHTML with data),
 * so nothing a visitor types can run as code.
 */
window.Site = (function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);

  /** Small element builder: h("p", { class: "x" }, "text", child, ...) */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat(Infinity).forEach((k) => { if (k != null) el.append(k.nodeType ? k : document.createTextNode(String(k))); });
    return el;
  }

  const practiceName = (id) => (VSF.practices.find((p) => p.id === id) || {}).name || "";

  /* ---------- Header ---------- */
  function header() {
    const head = $("#header");
    if (!head) return;
    const onScroll = () => head.classList.toggle("scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const btn = $("#menu-btn");
    const nav = $("#mobile-nav");
    if (btn && nav) {
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        btn.textContent = open ? "Menu" : "Close";
        nav.hidden = open;
        head.classList.toggle("scrolled", !open || window.scrollY > 40);
      });
      nav.addEventListener("click", (e) => { if (e.target.closest("a")) btn.click(); });
    }
  }

  /* ---------- Home page content ---------- */
  function milestones() {
    const list = $("#milestones");
    if (!list) return;
    VSF.milestones.forEach((m) => list.append(h("li", { "data-year": m.year }, h("b", {}, String(m.year)), m.text)));
  }

  function practiceList() {
    const list = $("#practice-list");
    if (!list) return;
    VSF.practices.forEach((p, i) => list.append(
      h("li", { "data-i": i, class: i === 0 ? "active" : null },
        h("a", { href: "practice.html?area=" + p.id },
          h("span", { class: "p-name" }, p.name),
          h("span", { class: "p-line" }, p.line),
          h("span", { class: "p-more" }, "Read about " + p.name.toLowerCase())))
    ));
  }

  // Option B: the practice areas as large rows on navy
  function practiceRows() {
    const list = $("#practice-rows");
    if (!list) return;
    VSF.practices.forEach((p) => list.append(
      h("li", {},
        h("a", { href: "practice.html?area=" + p.id },
          h("span", { class: "row-name" }, p.name),
          h("span", { class: "row-line" }, p.line),
          h("span", { class: "row-more" }, "Read about " + p.name.toLowerCase())))
    ));
  }

  // Option C: practice areas as tiles on the gold field, ending in a hexagon call to action
  function practiceTiles() {
    const grid = $("#practice-tiles");
    if (!grid) return;
    VSF.practices.forEach((p) => grid.append(
      h("a", { class: "tile", href: "practice.html?area=" + p.id },
        h("span", { class: "tile-title" }, p.name),
        h("span", { class: "tile-line" }, p.line),
        h("span", { class: "tile-more" }, "Read more"))
    ));
    grid.append(h("a", { class: "tile tile-hex", href: document.getElementById("contact") ? "#contact" : "contact.html#contact" },
      h("span", { class: "tile-hex-shape", "aria-hidden": "true" }),
      h("span", { class: "tile-hex-text" }, "Not sure where your matter fits?", h("b", {}, "Book a consultation"))));
  }

  // Option C: insights as tiles, ending in a hexagon tile
  function insightTiles() {
    const grid = $("#insight-tiles");
    if (!grid) return;
    VSF.insights.forEach((a) => grid.append(
      h("a", { class: "tile tile-light", href: "practice.html?area=" + a.area },
        h("span", { class: "tile-kicker" }, practiceName(a.area), a.sample ? h("span", { class: "tag-sample" }, "Sample") : null),
        h("span", { class: "tile-title" }, a.title),
        h("span", { class: "tile-line" }, a.by + ", " + a.minutes + " minute read"))
    ));
    const all = grid.dataset.more !== "contact";
    grid.append(h("a", { class: "tile tile-hex tile-hex-ink", href: all ? "insights.html" : "contact.html#contact" },
      h("span", { class: "tile-hex-shape", "aria-hidden": "true" }),
      h("span", { class: "tile-hex-text" }, all ? "All insights" : "Ask us a question")));
  }

  // The firm page: the firm's years, set large
  function yearsList() {
    const list = $("#years-list");
    if (!list) return;
    VSF.milestones.forEach((m) => list.append(h("li", {}, h("b", {}, String(m.year)), h("p", {}, m.text))));
  }

  function directors() {
    const grid = $("#director-grid");
    if (!grid) return;
    VSF.directors.forEach((d) => grid.append(
      h("article", { class: "director" },
        h("div", { class: "portrait", role: "img", "aria-label": "Portrait of " + d.name + " to follow" },
          h("span", { class: "portrait-initials", "aria-hidden": "true" }, d.initials),
          h("span", { class: "portrait-note", "aria-hidden": "true" }, "Portrait to follow")),
        h("div", {},
          h("h3", {}, d.name),
          h("p", { class: "quals" }, d.quals),
          h("p", { class: "role" }, d.role),
          h("p", {}, d.note)))
    ));
  }

  function insights() {
    const grid = $("#insight-grid");
    if (!grid) return;
    VSF.insights.forEach((a) => grid.append(
      h("a", { class: "insight", href: "practice.html?area=" + a.area },
        h("span", { class: "area" }, practiceName(a.area), a.sample ? h("span", { class: "tag-sample" }, "Sample") : null),
        h("h3", {}, a.title),
        h("p", {}, a.blurb),
        h("span", { class: "meta" }, a.by + ", " + a.minutes + " minute read"))
    ));
  }

  /* ---------- Consultation form → staff app ---------- */
  function consultForm(preset) {
    const form = $("#consult-form");
    if (!form) return;
    if (preset) { const sel = $("#f-matter"); if (sel) sel.value = preset; }
    const err = $("#form-error");
    const done = $("#form-done");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(form);
      try {
        VSFLive.addEnquiry({
          name: f.get("name"), phone: f.get("phone"), email: f.get("email"),
          matter: f.get("matter"), when: f.get("when"), note: f.get("note"), consent: f.get("consent") === "on",
        });
        err.hidden = true;
        done.hidden = false;
        done.focus();
        form.reset();
        setTimeout(() => { done.hidden = true; }, 7000);
      } catch (ex) {
        err.textContent = ex.message;
        err.hidden = false;
      }
    });
  }

  /* ---------- Practice page ---------- */
  function practicePage() {
    const root = $("#practice-root");
    if (!root) return;
    const id = new URLSearchParams(location.search).get("area");
    const p = VSF.practices.find((x) => x.id === id) || VSF.practices[0];
    document.title = p.name + " | Van der Merwe + Saayman-Fourie Attorneys (concept)";
    $("#p-title").textContent = p.name;
    $("#p-crumb").textContent = p.name;
    $("#p-lede").textContent = p.line;
    $("#p-intro").textContent = p.intro;
    $("#p-who").textContent = p.who;
    $("#p-cta").textContent = "Book a consultation";
    const list = $("#p-helps");
    p.helps.forEach((x) => list.append(h("li", {}, x)));
    const faq = $("#p-faq");
    p.faq.forEach(([q, a]) => faq.append(h("details", {}, h("summary", {}, q), h("p", {}, a))));
    const others = $("#p-others");
    VSF.practices.filter((x) => x.id !== p.id).forEach((x) => others.append(
      h("a", { class: "tile", href: "practice.html?area=" + x.id },
        h("span", { class: "tile-title" }, x.name), h("span", { class: "tile-line" }, x.line), h("span", { class: "tile-more" }, "Read more"))));
    const related = $("#p-insights");
    if (related) {
      const list = VSF.insights.filter((a) => a.area === p.id);
      if (!list.length) related.closest("section").hidden = true;
      list.forEach((a) => related.append(h("div", { class: "tile tile-light tile-static" },
        h("span", { class: "tile-kicker" }, p.name, a.sample ? h("span", { class: "tag-sample" }, "Sample") : null),
        h("span", { class: "tile-title" }, a.title), h("span", { class: "tile-line" }, a.blurb + " " + a.by + ", " + a.minutes + " minute read"))));
      related.append(h("a", { class: "tile tile-hex tile-hex-ink", href: "insights.html" },
        h("span", { class: "tile-hex-shape", "aria-hidden": "true" }), h("span", { class: "tile-hex-text" }, "All insights")));
    }
    consultForm(p.name);
  }

  function init() {
    header();
    milestones();
    practiceList();
    practiceRows();
    practiceTiles();
    insightTiles();
    yearsList();
    directors();
    insights();
    if ($("#practice-root")) practicePage(); else consultForm();
  }

  document.addEventListener("DOMContentLoaded", init);
  return { h };
})();
