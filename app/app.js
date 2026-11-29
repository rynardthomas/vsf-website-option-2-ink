/* VSF Office — the staff app (concept).
 *
 * Plain JavaScript, no build step. Every screen is a function that returns DOM nodes built
 * with h(); text always goes in as text nodes, so nothing typed on the website or in the app
 * can run as code. All data goes through VSFLive (assets/live.js), which applies the access
 * rules: the app only ever asks for what the signed-in person may see.
 *
 * Screens (hash routes): #today #leave #requests #payslips #people, and for HR and directors
 * #attendance #enquiries.
 */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const USER_KEY = "vsf-demo-user";

  /* ---------- DOM helpers ---------- */

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat(Infinity).forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k))); });
    return el;
  }

  const ICONS = {
    today: "M4 10h16M8 3v4M16 3v4M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z",
    leave: "M3 20h18M6 20V9l6-5 6 5v11M10 20v-6h4v6",
    requests: "M7 4h10a1 1 0 0 1 1 1v15l-3-2-3 2-3-2-3 2V5a1 1 0 0 1 1-1zM9 9h6M9 13h4",
    payslips: "M4 7h16v11H4zM4 11h16M8 15h3",
    people: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 11a2.5 2.5 0 1 0 0-5M18 14c2 .6 3 2.2 3 5",
    attendance: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l3 2M9 2h6",
    enquiries: "M4 5h16v11H8l-4 4zM8 9h8M8 12h5",
    cake: "M4 20h16M5 20v-7h14v7M8 13V10M12 13V10M16 13V10M8 7.5v-.5M12 7.5v-.5M16 7.5v-.5",
    lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  };
  function icon(name) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", ICONS[name] || "");
    svg.append(p);
    return svg;
  }
  function mono() {
    const span = h("span", { class: "mono", "aria-hidden": "true" });
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 120 138");
    svg.setAttribute("fill", "none");
    // The firm's V|S mark (assets/brand/vsf-mark-geometry.json), weighted for small sizes
    const paths = [
      ["M60 3L117.16 36L117.16 102L60 135L2.84 102L2.84 36Z", 5],
      ["M19.2 55.49L29.94 80.49L40.68 55.49", 5.5], ["M72.06 40.46H61.14V98.91", 5.5],
      ["M97.85 59.84C96.17 56.94 93.27 56.26 90.52 56.26C86.09 56.26 83.58 58.62 83.58 62.13C83.58 65.95 86.71 67.47 90.52 69C94.95 70.75 97.92 72.66 97.92 76.78C97.92 80.9 94.64 83.19 90.37 83.19C86.86 83.19 84.19 81.67 82.81 79.15", 5.5],
    ];
    paths.forEach(([d, w]) => { const p = document.createElementNS(ns, "path"); p.setAttribute("d", d); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", w); p.setAttribute("stroke-linecap", "butt"); svg.append(p); });
    span.append(svg);
    return span;
  }

  /* ---------- Formatting ---------- */

  const person = (id) => VSF.staff.find((s) => s.id === id);
  const initials = (name) => name.split(" ").filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 3);
  const avatar = (p, cls) => h("span", { class: "avatar" + (cls ? " " + cls : ""), "aria-hidden": "true" }, initials(p.name));
  const today = () => VSFLive.isoDate(new Date());
  const asDate = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const dayMonth = (iso) => asDate(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
  const fullDate = (iso) => asDate(iso).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
  const range = (a, b) => (a === b ? fullDate(a) : dayMonth(a) + " to " + dayMonth(b));
  const when = (iso) => { const d = new Date(iso); return d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false }); };
  const rand = (n) => "R " + Math.round(n).toLocaleString("en-ZA").replace(/,/g, " ");
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const leaveName = (id) => (VSF.leaveTypes.find((t) => t.id === id) || { name: "Leave" }).name;
  function yearsOfService(start) {
    const s = asDate(start), n = new Date();
    let y = n.getFullYear() - s.getFullYear();
    if (n.getMonth() < s.getMonth() || (n.getMonth() === s.getMonth() && n.getDate() < s.getDate())) y--;
    return Math.max(0, y);
  }
  function daysUntil(mmdd) {
    const n = new Date(); n.setHours(0, 0, 0, 0);
    const [m, d] = mmdd.split("-").map(Number);
    let t = new Date(n.getFullYear(), m - 1, d);
    if (t < n) t = new Date(n.getFullYear() + 1, m - 1, d);
    return Math.round((t - n) / 86400000);
  }
  const birthdayLabel = (mmdd) => { const [m, d] = mmdd.split("-").map(Number); return new Date(2000, m - 1, d).toLocaleDateString("en-ZA", { day: "numeric", month: "long" }); };
  const greeting = () => { const hr = new Date().getHours(); return hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"; };
  const statusPill = (s) => h("span", { class: "pill " + ({ Approved: "ok", Declined: "bad", Pending: "warn", "With HR": "rose", Open: "warn", Done: "ok", New: "rose", Contacted: "warn", "Consultation booked": "ok", Closed: "ink" }[s] || "") }, s);

  /* ---------- State ---------- */

  const state = { user: null, route: "today", leaveTab: "mine", flash: null, pendingRender: false, lastSpecial: null };
  const DEMO_PEOPLE = ["E005", "E007", "E004", "E001"];

  function loadUser() {
    try { const id = localStorage.getItem(USER_KEY); return id ? person(id) || null : null; } catch (_) { return null; }
  }
  function setUser(p) {
    state.user = p;
    try { p ? localStorage.setItem(USER_KEY, p.id) : localStorage.removeItem(USER_KEY); } catch (_) { /* this tab only */ }
    state.leaveTab = "mine";
    render();
  }
  const manager = () => VSFLive.isManager(state.user);

  /* ---------- Toasts ---------- */

  function toast(text) {
    const t = h("div", { class: "toast" }, text);
    $("#toasts").append(t);
    setTimeout(() => t.remove(), 5200);
  }

  /* ---------- Sign in ---------- */

  function signIn() {
    const hexes = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    hexes.setAttribute("viewBox", "0 0 400 400");
    hexes.setAttribute("class", "hexes");
    hexes.setAttribute("aria-hidden", "true");
    [[120, 120], [240, 120], [180, 224], [300, 224], [240, 328]].forEach(([cx, cy]) => {
      const pts = [0, 1, 2, 3, 4, 5].map((i) => { const a = Math.PI / 2 + i * Math.PI / 3; return (cx + 66 * Math.cos(a)).toFixed(1) + "," + (cy + 66 * Math.sin(a)).toFixed(1); }).join(" ");
      const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      poly.setAttribute("points", pts); poly.setAttribute("fill", "none"); poly.setAttribute("stroke", "currentColor"); poly.setAttribute("stroke-width", "1");
      hexes.append(poly);
    });
    return h("div", { class: "signin" },
      h("section", { class: "signin-art" },
        h("img", { class: "signin-mark", src: "../assets/brand/vsf-mark-gold.svg", alt: "", width: "72", height: "83" }),
        h("div", {}, h("h1", {}, "The office, in one place."), h("p", {}, "Leave, payslips, HR requests and new client enquiries for everyone at Van der Merwe + Saayman-Fourie.")),
        hexes),
      h("section", { class: "signin-form" },
        h("div", { class: "box" },
          h("h2", {}, "Sign in to VSF Office"),
          h("form", { class: "form", onsubmit: (e) => { e.preventDefault(); toast("In the live app a six-digit code is emailed to you. For the demo, choose a person below."); } },
            h("div", { class: "field" }, h("label", { for: "email" }, "Work email"), h("input", { id: "email", type: "email", autocomplete: "email", placeholder: "name@svsattorneys.co.za" })),
            h("button", { class: "btn btn-ink", type: "submit" }, "Email me a sign-in code")),
          h("p", { class: "divider" }, "For the demo, sign in as"),
          h("div", { class: "personas" }, DEMO_PEOPLE.map((id) => {
            const p = person(id);
            const role = p.role === "hr" ? "HR: sees leave, requests, attendance and enquiries" : p.role === "director" ? "Director: approves leave, sees enquiries" : "Staff: sees only their own leave, payslips and requests";
            return h("button", { class: "persona", type: "button", onclick: () => setUser(p) }, avatar(p), h("div", {}, h("b", {}, p.name + ", " + p.title), h("span", {}, role)));
          })))));
  }

  /* ---------- Shell ---------- */

  function navItems() {
    const items = [
      ["today", "Today"], ["leave", "Leave"], ["payslips", "Payslips"], ["requests", "HR requests"], ["people", "People"],
    ];
    if (manager()) items.push(["attendance", "Attendance"], ["enquiries", "Enquiries"]);
    return items;
  }

  function counts() {
    if (!manager()) return {};
    const leave = VSFLive.listLeave(state.user, "all").filter((r) => (r.status === "Pending" || r.status === "With HR") && r.personId !== state.user.id).length;
    const hr = VSFLive.listHr(state.user, "all").filter((r) => r.status === "Open").length;
    const enq = VSFLive.listEnquiries(state.user).filter((e) => e.status === "New").length;
    return { leave, requests: hr, enquiries: enq };
  }

  const TITLES = { today: "Today", leave: "Leave", payslips: "Payslips", requests: "HR requests", people: "People", attendance: "Attendance", enquiries: "Website enquiries" };

  function shell() {
    const c = counts();
    const nav = h("nav", { "aria-label": "Main" }, navItems().map(([id, label], i) => [
      manager() && id === "attendance" ? h("p", { class: "side-group" }, "Office") : null,
      h("a", { href: "#" + id, "aria-current": state.route === id ? "page" : null }, icon(id), h("span", {}, label), c[id] ? h("span", { class: "badge", "aria-label": c[id] + " waiting" }, c[id]) : null),
    ]));
    const u = state.user;
    const switcher = h("select", { "aria-label": "Switch demo person", onchange: (e) => e.target.value === "out" ? setUser(null) : setUser(person(e.target.value)) },
      VSF.staff.filter((p) => DEMO_PEOPLE.includes(p.id) || p.id === u.id).map((p) => h("option", { value: p.id, selected: p.id === u.id ? true : null }, p.name)),
      h("option", { value: "out" }, "Sign out"));
    return h("div", { class: "shell" },
      h("aside", { class: "side" },
        h("a", { class: "side-brand", href: "#today" }, mono(), h("div", {}, h("b", {}, "VSF Office"), h("span", {}, "Van der Merwe + Saayman-Fourie"))),
        nav,
        h("div", { class: "side-foot" },
          h("a", { href: "../index.html", target: "_blank", rel: "noopener" }, "Open the website"),
          h("button", { class: "reset-btn", type: "button", onclick: resetDemo }, "Reset demo"))),
      h("div", { class: "main" },
        h("header", { class: "topbar" }, h("h1", {}, TITLES[state.route]), h("div", { class: "who" }, avatar(u), h("span", {}, u.title), switcher)),
        h("main", { class: "view", id: "view" }, view(), h("button", { class: "reset-btn mobile-reset", type: "button", onclick: resetDemo }, "Reset demo"))));
  }

  function resetDemo() {
    VSFLive.reset();
    toast("Demo reset. Leave, requests, enquiries and clock-ins are back to the start.");
  }

  function view() {
    const r = state.route;
    if ((r === "attendance" || r === "enquiries") && !manager()) return h("div", { class: "notice info" }, "This page is for HR and the directors.");
    return ({ today: viewToday, leave: viewLeave, payslips: viewPayslips, requests: viewRequests, people: viewPeople, attendance: viewAttendance, enquiries: viewEnquiries }[r] || viewToday)();
  }

  /* ---------- Today ---------- */

  function viewToday() {
    const u = state.user;
    const rec = VSFLive.clockToday(u);
    const now = new Date();
    const timeEl = h("p", { class: "clock-time", id: "clock-time" }, now.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false }));
    let stateText, action;
    if (!rec) { stateText = "You have not clocked in yet. The day starts at " + VSFLive.START_OF_DAY + "."; action = h("button", { class: "btn btn-gold", type: "button", onclick: () => { const r = VSFLive.clock(u, "in"); toast(r.late ? "Clocked in at " + r.in + ". That counts as a late arrival." : "Clocked in at " + r.in + ". Have a good day."); } }, "Clock in"); }
    else if (!rec.out) { stateText = "In since " + rec.in + (rec.late ? ", after " + VSFLive.START_OF_DAY : ", on time") + "."; action = h("button", { class: "btn btn-line", type: "button", onclick: () => { const r = VSFLive.clock(u, "out"); toast("Clocked out at " + r.out + "."); } }, "Clock out"); }
    else { stateText = "In at " + rec.in + ", out at " + rec.out + "."; action = h("span", { class: "pill ok" }, "Day complete"); }

    const bal = VSFLive.balances(u);
    const annual = bal.find((b) => b.type === "annual");

    return h("div", {},
      h("div", { class: "hello" }, h("h2", {}, greeting() + ", " + u.name.split(" ")[0] + "."), h("p", { class: "muted" }, now.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" }))),
      manager() ? attention() : null,
      h("div", { class: "grid g-main" },
        h("div", { class: "stack" },
          h("section", { class: "card card-ink clock-card", "aria-label": "Clock in" }, h("div", {}, timeEl, h("p", { class: "clock-state" }, stateText)), action),
          h("section", { class: "card" }, h("h2", {}, "Your leave"),
            h("div", { class: "grid g-2" }, bal.slice(0, 2).map(balance)),
            h("div", { class: "row", style: "margin-top:18px" }, h("a", { class: "btn btn-ink", href: "#leave" }, "Ask for leave"), h("span", { class: "hint" }, annual.left + " annual days left this cycle"))),
          h("section", { class: "card" }, h("h2", {}, "From the office"), h("ul", { class: "list" }, VSF.announcements.map((a) => h("li", {}, h("div", { class: "grow" }, h("p", { class: "title" }, a.title), h("p", { class: "sub" }, a.body))))))),
        h("div", { class: "stack" }, celebrations(), awayToday())));
  }

  function attention() {
    const c = counts();
    const late = VSFLive.attendance(state.user).filter((a) => a.late).length;
    const tile = (href, n, label) => h("a", { href }, h("b", { class: n ? "hot" : null }, String(n)), h("span", {}, label));
    return h("div", { class: "attention", role: "group", "aria-label": "Needs your attention" },
      tile("#leave", c.leave, "leave requests waiting"),
      tile("#requests", c.requests, "open HR requests"),
      tile("#enquiries", c.enquiries, "new website enquiries"),
      tile("#attendance", late, "late arrivals today"));
  }

  function celebrations() {
    const items = [];
    VSF.staff.forEach((p) => {
      const d = daysUntil(p.birthday);
      if (d <= 14) items.push({ d, node: h("li", {}, h("span", { class: "mark" }, icon("cake")), h("div", { class: "grow" }, h("p", { class: "title" }, p.name), h("p", { class: "sub" }, d === 0 ? "Birthday today" : "Birthday " + (d === 1 ? "tomorrow" : "on " + birthdayLabel(p.birthday))))) });
      const sd = daysUntil(p.start.slice(5));
      const yrs = yearsOfService(p.start) + (sd === 0 ? 0 : 1);
      if (sd <= 21 && yrs > 0) items.push({ d: sd, node: h("li", {}, h("span", { class: "mark years" }, String(yrs)), h("div", { class: "grow" }, h("p", { class: "title" }, p.name), h("p", { class: "sub" }, plural(yrs, "year") + " at the firm " + (sd === 0 ? "today" : "on " + birthdayLabel(p.start.slice(5)))))) });
    });
    items.sort((a, b) => a.d - b.d);
    return h("section", { class: "card celebrate" }, h("h2", {}, "Celebrations"), items.length ? h("ul", { class: "list" }, items.slice(0, 7).map((i) => i.node)) : h("p", { class: "empty" }, "No birthdays or work anniversaries in the next two weeks."));
  }

  function awayToday() {
    const away = VSFLive.awayOn(state.user);
    return h("section", { class: "card" }, h("h2", {}, "Away today", h("span", { class: "count" }, away.length)),
      away.length ? h("ul", { class: "list" }, away.map((a) => { const p = person(a.personId); return h("li", {}, avatar(p), h("div", { class: "grow" }, h("p", { class: "title" }, p.name), h("p", { class: "sub" }, "Back after " + dayMonth(a.to) + (a.sample ? " (sample)" : "")))); }))
        : h("p", { class: "empty" }, "Everyone is in today."));
  }

  function balance(b) {
    const pct = (n) => (100 * n / b.allowance).toFixed(1) + "%";
    return h("div", { class: "bal" },
      h("div", { class: "bal-top" }, h("span", { class: "bal-name" }, b.name), h("span", { class: "bal-left num" }, String(b.left), h("small", {}, "of " + b.allowance + " left"))),
      h("div", { class: "meter", role: "img", "aria-label": `${b.used} used, ${b.pending} waiting for approval, ${b.left} left` }, h("i", { style: "width:" + pct(b.used) }), h("i", { class: "pending", style: "width:" + pct(b.pending) })),
      h("p", { class: "hint" }, b.used + " used" + (b.pending ? ", " + b.pending + " waiting for approval" : "") + ". " + b.note + "."));
  }

  /* ---------- Leave ---------- */

  function viewLeave() {
    const tabs = manager() ? h("div", { class: "tabs", role: "tablist" },
      tab("mine", "My leave"),
      tab("team", "Team requests" + (counts().leave ? " (" + counts().leave + ")" : ""))) : null;
    return h("div", {}, tabs, state.leaveTab === "team" && manager() ? teamLeave() : myLeave());
  }
  function tab(id, label) {
    return h("button", { role: "tab", "aria-selected": String(state.leaveTab === id), onclick: () => { state.leaveTab = id; render(); } }, label);
  }

  function myLeave() {
    const u = state.user;
    const out = h("div", { id: "leave-result" });
    const days = h("p", { class: "hint", id: "leave-days" }, "Choose your dates to see how many working days this uses.");
    const min = today();
    const form = h("form", { class: "form", id: "leave-form", novalidate: true },
      h("div", { class: "field" }, h("label", { for: "lv-type" }, "Type of leave"), h("select", { id: "lv-type", name: "type" }, VSF.leaveTypes.map((t) => h("option", { value: t.id }, t.name)))),
      h("div", { class: "field-row" },
        h("div", { class: "field" }, h("label", { for: "lv-from" }, "First day"), h("input", { id: "lv-from", name: "from", type: "date", min })),
        h("div", { class: "field" }, h("label", { for: "lv-to" }, "Last day"), h("input", { id: "lv-to", name: "to", type: "date", min }))),
      days,
      h("div", { class: "field" }, h("label", { for: "lv-note" }, "Note for HR (optional)"), h("textarea", { id: "lv-note", name: "note", rows: 2, maxlength: 400 })),
      h("button", { class: "btn btn-ink", type: "submit" }, "Send leave request"),
      out);

    const recount = () => {
      const f = form.elements;
      if (f.from.value && f.to.value && f.to.value < f.from.value) f.to.value = f.from.value;
      const n = VSFLive.workingDays(f.from.value, f.to.value);
      days.textContent = f.from.value && f.to.value ? (n ? "That is " + plural(n, "working day") + " (weekends and public holidays are not counted)." : "No working days in that range.") : "Choose your dates to see how many working days this uses.";
    };
    form.addEventListener("input", recount);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = form.elements;
      const input = { type: f.type.value, from: f.from.value, to: f.to.value, note: f.note.value };
      const res = VSFLive.requestLeave(u, input);
      out.replaceChildren();
      if (res.ok) { toast("Leave request sent: " + plural(res.request.days, "day") + ", " + range(res.request.from, res.request.to) + "."); return; }
      if (!res.needsSpecial) { out.append(h("div", { class: "notice bad", role: "alert" }, res.error)); return; }
      // Not enough days left: the request is blocked, and a special request to HR is offered instead
      const reason = h("textarea", { id: "sp-reason", rows: 3, maxlength: 600, "aria-label": "Why you need this leave" });
      out.append(h("div", { class: "notice bad", role: "alert" },
        h("h3", {}, "Not enough leave left"),
        h("p", {}, res.error + " The request has not been sent."),
        h("p", {}, "If you still need this time off, you can ask HR for special leave. Tell them briefly why."),
        reason,
        h("div", { class: "row" }, h("button", { class: "btn btn-ink", type: "button", id: "sp-send", onclick: () => {
          const r = VSFLive.requestSpecial(u, { ...input, reason: reason.value });
          if (!r.ok) { toast(r.error); reason.focus(); return; }
          toast("Special leave request sent to HR.");
        } }, "Send special request to HR"))));
      reason.focus();
    });

    const mine = VSFLive.listLeave(u);
    return h("div", { class: "stack" },
      h("div", { class: "grid g-4" }, VSFLive.balances(u).map((b) => h("section", { class: "card" }, balance(b)))),
      h("div", { class: "grid g-main" },
        h("section", { class: "card" }, h("h2", {}, "Ask for leave"), form),
        h("section", { class: "card" }, h("h2", {}, "Your requests", h("span", { class: "count" }, mine.length)),
          mine.length ? h("ul", { class: "list" }, mine.map((r) => h("li", {}, h("div", { class: "grow" }, h("p", { class: "title" }, leaveName(r.type) + (r.special ? ", special request" : "")), h("p", { class: "sub" }, range(r.from, r.to) + ", " + plural(r.days, "working day"))), statusPill(r.status))))
            : h("p", { class: "empty" }, "No requests yet. Your requests and their status will show here."))));
  }

  function teamLeave() {
    const u = state.user;
    const all = VSFLive.listLeave(u, "all");
    const waiting = all.filter((r) => (r.status === "Pending" || r.status === "With HR") && r.personId !== u.id);
    const done = all.filter((r) => r.status === "Approved" || r.status === "Declined").slice(0, 10);
    const row = (r, actions) => {
      const p = person(r.personId);
      return h("li", {}, avatar(p),
        h("div", { class: "grow" }, h("p", { class: "title" }, p.name + ": " + leaveName(r.type) + (r.special ? ", special request" : "")), h("p", { class: "sub" }, range(r.from, r.to) + ", " + plural(r.days, "working day") + (r.note ? ". “" + r.note + "”" : ""))),
        actions ? h("div", { class: "row" },
          h("button", { class: "btn btn-ok btn-sm", type: "button", onclick: () => { VSFLive.decideLeave(u, r.id, "Approved"); toast("Approved " + p.name.split(" ")[0] + "'s leave."); } }, "Approve"),
          h("button", { class: "btn btn-bad btn-sm", type: "button", onclick: () => { VSFLive.decideLeave(u, r.id, "Declined"); toast("Declined " + p.name.split(" ")[0] + "'s leave."); } }, "Decline"))
          : statusPill(r.status));
    };
    return h("div", { class: "grid g-main" },
      h("section", { class: "card" }, h("h2", {}, "Waiting for a decision", h("span", { class: "count" }, waiting.length)),
        waiting.length ? h("ul", { class: "list", id: "team-waiting" }, waiting.map((r) => row(r, true))) : h("p", { class: "empty" }, "Nothing waiting. New requests appear here as soon as they are sent.")),
      h("section", { class: "card" }, h("h2", {}, "Recently decided"),
        done.length ? h("ul", { class: "list" }, done.map((r) => row(r, false))) : h("p", { class: "empty" }, "Decisions you and HR make will be listed here.")));
  }

  /* ---------- HR requests ---------- */

  function viewRequests() {
    const u = state.user;
    const note = h("textarea", { id: "hr-note", rows: 3, maxlength: 600 });
    const type = h("select", { id: "hr-type" }, VSF.hrRequestTypes.map((t) => h("option", {}, t)));
    const form = h("form", { class: "form", onsubmit: (e) => {
      e.preventDefault();
      const r = VSFLive.addHr(u, { type: type.value, note: note.value });
      if (!r.ok) { toast(r.error); note.focus(); return; }
      toast("Request sent to HR: " + r.request.type + ".");
    } },
      h("div", { class: "field" }, h("label", { for: "hr-type" }, "What do you need?"), type),
      h("div", { class: "field" }, h("label", { for: "hr-note" }, "Details"), note),
      h("button", { class: "btn btn-ink", type: "submit" }, "Send to HR"));
    const mine = VSFLive.listHr(u);
    const left = h("div", { class: "stack" },
      h("section", { class: "card" }, h("h2", {}, "Ask HR"), form),
      h("section", { class: "card" }, h("h2", {}, "Your requests", h("span", { class: "count" }, mine.length)),
        mine.length ? h("ul", { class: "list" }, mine.map((r) => h("li", {}, h("div", { class: "grow" }, h("p", { class: "title" }, r.type), h("p", { class: "sub" }, when(r.at) + (r.note ? ". " + r.note : ""))), statusPill(r.status)))) : h("p", { class: "empty" }, "Nothing sent yet.")));
    if (!manager()) return left;
    const open = VSFLive.listHr(u, "all").filter((r) => r.status === "Open");
    return h("div", { class: "grid g-2" }, left,
      h("section", { class: "card" }, h("h2", {}, "Open requests from staff", h("span", { class: "count" }, open.length)),
        open.length ? h("ul", { class: "list" }, open.map((r) => { const p = person(r.personId); return h("li", {}, avatar(p), h("div", { class: "grow" }, h("p", { class: "title" }, p.name + ": " + r.type), h("p", { class: "sub" }, when(r.at) + (r.note ? ". " + r.note : ""))), h("button", { class: "btn btn-line btn-sm", type: "button", onclick: () => { VSFLive.resolveHr(u, r.id); toast("Marked done."); } }, "Mark done")); }))
          : h("p", { class: "empty" }, "No open requests.")));
  }

  /* ---------- Payslips ---------- */

  function viewPayslips() {
    const u = state.user;
    const slips = VSFLive.myPayslips(u);
    const mine = h("section", { class: "card" }, h("h2", {}, "Your payslips"),
      h("ul", { class: "list" }, slips.map((s) => h("li", {}, h("div", { class: "grow" }, h("p", { class: "title" }, s.label), h("p", { class: "sub" }, "Paid on the 25th")), h("button", { class: "btn btn-line btn-sm", type: "button", onclick: () => openSlip(s) }, "View payslip")))),
      h("p", { class: "lock" }, icon("lock"), "Only you can open your payslips. HR uploads them but cannot see what is on them, and nobody else in the firm can."));
    if (!manager()) return h("div", { class: "grid g-main" }, mine, h("div"));
    const runs = VSFLive.payruns(u);
    const ym = today().slice(0, 7);
    const already = runs.some((r) => r.month === ym);
    return h("div", { class: "grid g-2" }, mine,
      h("section", { class: "card" }, h("h2", {}, "Payroll runs"),
        h("p", { class: "hint", style: "margin-bottom:16px" }, "Upload the month's payslip file from the payroll system. Each person's slip is matched to them by employee number and only they can open it."),
        h("button", { class: "btn btn-ink", type: "button", disabled: already ? true : null, onclick: () => { const r = VSFLive.uploadPayrun(u, ym); toast(r.ok ? "Uploaded " + r.run.label + " payslips for " + r.run.count + " people." : r.error); } }, already ? VSFLive.monthLabel(ym) + " uploaded" : "Upload " + VSFLive.monthLabel(ym) + " payslips"),
        h("ul", { class: "list", style: "margin-top:20px" }, runs.map((r) => h("li", {}, h("div", { class: "grow" }, h("p", { class: "title" }, r.label), h("p", { class: "sub" }, plural(r.count, "payslip") + " delivered")), h("span", { class: "pill ok" }, "Sent"))))));
  }

  function openSlip(s) {
    const u = state.user;
    const dlg = h("dialog", { "aria-label": "Payslip for " + s.label },
      h("div", { class: "slip" },
        h("div", { class: "slip-head" }, h("div", {}, h("h3", {}, s.label), h("p", {}, u.name + ", " + u.id)), mono()),
        h("div", { class: "slip-body" },
          h("div", { class: "slip-line" }, h("span", {}, "Basic salary"), h("span", { class: "num" }, rand(s.gross))),
          s.lines.map(([k, v]) => h("div", { class: "slip-line" }, h("span", {}, k), h("span", { class: "num" }, "− " + rand(v)))),
          h("div", { class: "slip-line total" }, h("span", {}, "Net pay"), h("span", { class: "num" }, rand(s.net))),
          h("p", { class: "hint" }, "Sample figures for the demo."))),
      h("button", { class: "dialog-close", type: "button", onclick: () => dlg.close() }, "Close"));
    dlg.addEventListener("close", () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }

  /* ---------- People ---------- */

  function viewPeople() {
    const q = h("input", { type: "search", placeholder: "Search by name or role", "aria-label": "Search people" });
    const dept = h("select", { "aria-label": "Department" }, h("option", { value: "" }, "All departments"), VSF.departments.map((d) => h("option", {}, d)));
    const grid = h("div", { class: "grid g-3" });
    const draw = () => {
      const t = q.value.trim().toLowerCase();
      const list = VSF.staff.filter((p) => (!dept.value || p.dept === dept.value) && (!t || (p.name + " " + p.title).toLowerCase().includes(t)));
      grid.replaceChildren(...list.map((p) => h("article", { class: "card person-card" }, avatar(p, "lg"),
        h("div", {}, h("h3", {}, p.name), h("p", { class: "title" }, p.title + ", " + p.dept),
          h("dl", {},
            h("dt", {}, "Extension"), h("dd", {}, p.ext),
            h("dt", {}, "Birthday"), h("dd", {}, birthdayLabel(p.birthday)),
            h("dt", {}, "With us"), h("dd", {}, yearsOfService(p.start) ? plural(yearsOfService(p.start), "year") : "Less than a year"),
            manager() ? [h("dt", {}, "Started"), h("dd", {}, asDate(p.start).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }))] : null)))));
      if (!list.length) grid.append(h("p", { class: "empty" }, "Nobody matches that search."));
    };
    q.addEventListener("input", draw);
    dept.addEventListener("change", draw);
    draw();
    return h("div", {}, h("div", { class: "people-tools" }, q, dept), grid);
  }

  /* ---------- Attendance ---------- */

  function viewAttendance() {
    const rows = VSFLive.attendance(state.user);
    const late = rows.filter((r) => r.late), absent = rows.filter((r) => !r.in && !r.onLeave), inOk = rows.filter((r) => r.in && !r.late);
    const tile = (n, label, hot) => h("a", { href: "#attendance" }, h("b", { class: hot && n ? "hot" : null }, String(n)), h("span", {}, label));
    return h("div", { class: "stack" },
      h("div", { class: "attention" }, tile(inOk.length, "in on time"), tile(late.length, "in after " + VSFLive.START_OF_DAY, true), tile(absent.length, "not clocked in"), tile(rows.filter((r) => r.onLeave).length, "on leave")),
      h("section", { class: "card" }, h("h2", {}, "Today, " + new Date().toLocaleDateString("en-ZA", { day: "numeric", month: "long" })),
        h("div", { class: "table-wrap" }, h("table", { class: "table" },
          h("thead", {}, h("tr", {}, h("th", {}, "Person"), h("th", {}, "Department"), h("th", {}, "In"), h("th", {}, "Out"), h("th", {}, "Status"))),
          h("tbody", {}, rows.sort((a, b) => (a.in || "99").localeCompare(b.in || "99")).map((r) => h("tr", {},
            h("td", {}, h("span", { class: "person" }, avatar(r.person), r.person.name)),
            h("td", {}, r.person.dept),
            h("td", { class: "num" }, r.in || "—"),
            h("td", { class: "num" }, r.out || "—"),
            h("td", {}, r.onLeave ? h("span", { class: "pill ink" }, "On leave") : !r.in ? h("span", { class: "pill" }, "Not in") : r.late ? h("span", { class: "pill warn" }, "Late") : h("span", { class: "pill ok" }, "On time"))))))),
        h("p", { class: "hint", style: "margin-top:14px" }, "Clock-ins made in the app show here straight away. The rest of the morning is sample data for the demo.")));
  }

  /* ---------- Enquiries ---------- */

  function viewEnquiries() {
    const u = state.user;
    const list = VSFLive.listEnquiries(u);
    const directors = VSF.staff.filter((p) => p.role === "director");
    return h("div", { class: "grid g-main" },
      h("section", { class: "card" }, h("h2", {}, "Consultation requests from the website", h("span", { class: "count" }, list.length)),
        list.length ? h("div", { id: "enquiry-list" }, list.map((e) => h("article", { class: "enq" + (state.flash === e.id ? " flash" : ""), "data-id": e.id },
          h("div", {}, h("p", { class: "name" }, e.name), h("p", { class: "muted" }, [e.matter, e.phone, e.email, e.when ? "Best time: " + e.when.toLowerCase() : ""].filter(Boolean).join(". ")), h("p", { class: "hint" }, "Received " + when(e.at))),
          h("div", { class: "ctl" },
            h("select", { "aria-label": "Assign " + e.name, onchange: (ev) => VSFLive.updateEnquiry(u, e.id, { assignee: ev.target.value }) },
              h("option", { value: "" }, "Unassigned"), directors.map((d) => h("option", { value: d.name, selected: e.assignee === d.name ? true : null }, d.name))),
            h("select", { "aria-label": "Status for " + e.name, onchange: (ev) => VSFLive.updateEnquiry(u, e.id, { status: ev.target.value }) },
              ["New", "Contacted", "Consultation booked", "Closed"].map((s) => h("option", { selected: e.status === s ? true : null }, s)))),
          e.note ? h("p", { class: "note" }, e.note) : null)))
          : h("p", { class: "empty" }, "No enquiries yet. When someone sends the Book a consultation form on the website, it lands here straight away.")),
      h("section", { class: "card" }, h("h2", {}, "How this works"),
        h("p", { class: "hint" }, "The form on the website sends straight to this list, so nothing waits in an inbox. Assign each request to a director and move it along as you call the client back. Only HR and the directors can see enquiries.")));
  }

  /* ---------- Render and live updates ---------- */

  function render() {
    const app = $("#app");
    if (!state.user) { app.replaceChildren(signIn()); return; }
    const hash = (location.hash || "#today").slice(1);
    state.route = TITLES[hash] ? hash : "today";
    app.replaceChildren(shell());
    state.flash = null;
  }

  // Don't redraw underneath someone who is typing; redraw when they leave the field.
  function renderSoon() {
    const a = document.activeElement;
    if (a && a.closest && a.closest("#view") && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== "button") {
      state.pendingRender = true;
      return;
    }
    render();
  }
  document.addEventListener("focusout", () => { if (state.pendingRender) { state.pendingRender = false; setTimeout(render, 0); } });

  VSFLive.on((change) => {
    const u = state.user;
    if (!u) return;
    try {
      if (change.type === "enquiry" && manager()) {
        const e = VSFLive.listEnquiries(u).find((x) => x.id === change.enquiryId);
        if (e) { toast("New consultation request from " + e.name + " (" + e.matter.toLowerCase() + ")."); state.flash = e.id; }
      }
      if (change.type === "leave" && manager()) {
        const r = VSFLive.listLeave(u, "all").find((x) => x.id === change.leaveId);
        if (r && r.personId !== u.id) toast(person(r.personId).name + (r.special ? " sent a special leave request." : " asked for " + plural(r.days, "day") + " of leave."));
      }
      if (change.type === "leave-decision" && change.personId === u.id) {
        const r = VSFLive.listLeave(u).find((x) => x.id === change.leaveId);
        if (r) toast("Your " + leaveName(r.type).toLowerCase() + " for " + range(r.from, r.to) + " was " + r.status.toLowerCase() + ".");
      }
      if (change.type === "hr-done" && change.personId === u.id) toast("HR has finished one of your requests.");
      if (change.type === "payrun") toast("Your payslip for " + VSFLive.monthLabel(change.month) + " is ready.");
    } catch (err) { console.error(err); }
    renderSoon();
  });

  window.addEventListener("hashchange", render);
  setInterval(() => { const t = $("#clock-time"); if (t) t.textContent = new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false }); }, 15000);

  state.user = loadUser();
  render();
})();
