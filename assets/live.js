/* VSFLive — the data layer shared by the website and the staff app.
 *
 * In the concept both run from files on one computer, so they share one record in the
 * browser's local storage and hear each other's changes straight away (BroadcastChannel,
 * with the storage event as a fallback).
 *
 * In production this file is replaced by the database (Supabase: Postgres with row-level
 * security). The functions here already take the signed-in person as their first argument and
 * apply the same rules the database will enforce, so the app code does not change:
 *
 *   enquiries   website form → staff app.  Only HR and directors may read them.
 *   leave       each person reads their own; HR and directors read everyone's and decide.
 *   hr          HR requests: own only; HR and directors see all.
 *   payslips    each person reads ONLY their own. HR uploads a run but never sees the figures.
 *   clock       clock-in and clock-out; HR and directors see attendance and late arrivals.
 */
window.VSFLive = (function () {
  "use strict";

  const KEY = "vsf-live-v1";
  const CHANNEL = "vsf-live";
  const START_OF_DAY = "08:00"; // clocking in after this counts as late
  const listeners = new Set();
  let channel = null;

  /* ---------- Storage ---------- */

  const empty = () => ({ enquiries: [], leave: [], hr: [], clock: {}, payruns: [] });

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || "null") || empty();
      const base = empty();
      for (const k of Object.keys(base)) if (data[k] == null) data[k] = base[k];
      return data;
    } catch (_) {
      return empty(); // storage blocked: the concept still works in this tab, just unlinked
    }
  }

  function write(data, change) {
    change.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    data.last = change;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) { /* this tab only */ }
    if (channel) channel.postMessage(change);
    notify(change);
  }

  const seen = new Set(); // a change can arrive by both routes
  function notify(change) {
    if (!change || (change.id && seen.has(change.id))) return;
    if (change.id) seen.add(change.id);
    listeners.forEach((fn) => { try { fn(change); } catch (err) { console.error(err); } });
  }

  /* ---------- Helpers ---------- */

  const uid = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const isManager = (user) => !!user && (user.role === "hr" || user.role === "director");
  const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

  function deny(what) {
    const err = new Error("Not allowed: " + what);
    err.code = "forbidden";
    throw err;
  }

  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hhmm = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
  const parseDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };

  /** Working days between two dates (inclusive), skipping weekends and public holidays. */
  function workingDays(from, to) {
    if (!from || !to) return 0;
    let d = parseDate(from);
    const end = parseDate(to);
    if (end < d) return 0;
    let n = 0;
    while (d <= end) {
      const day = d.getDay();
      if (day !== 0 && day !== 6 && !VSF.holidays[isoDate(d)]) n++;
      d.setDate(d.getDate() + 1);
    }
    return n;
  }

  /* ---------- Enquiries (website → staff app) ---------- */

  const MATTERS = ["Debt recovery", "Animal law", "Commercial law", "Family law", "Not sure yet"];

  /** Called by the public website. Validates and stores a consultation request. */
  function addEnquiry(input) {
    const e = {
      id: uid("enq"),
      at: new Date().toISOString(),
      name: clean(input.name, 80),
      phone: clean(input.phone, 30),
      email: clean(input.email, 120),
      matter: MATTERS.includes(input.matter) ? input.matter : "Not sure yet",
      when: clean(input.when, 40),
      note: clean(input.note, 800),
      consent: !!input.consent,
      status: "New",
      assignee: "",
    };
    if (!e.name) throw new Error("Please add your name.");
    if (!e.phone && !e.email) throw new Error("Please add a phone number or email address so we can reply.");
    if (e.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email)) throw new Error("That email address looks incomplete.");
    if (!e.consent) throw new Error("Please agree that we may use your details to reply.");
    const data = read();
    data.enquiries.unshift(e);
    data.enquiries = data.enquiries.slice(0, 50);
    write(data, { type: "enquiry", enquiryId: e.id });
    return e;
  }

  function listEnquiries(user) {
    if (!isManager(user)) deny("enquiries");
    return read().enquiries;
  }

  function updateEnquiry(user, id, patch) {
    if (!isManager(user)) deny("enquiries");
    const data = read();
    const e = data.enquiries.find((x) => x.id === id);
    if (!e) return null;
    if (["New", "Contacted", "Consultation booked", "Closed"].includes(patch.status)) e.status = patch.status;
    if (patch.assignee != null) e.assignee = clean(patch.assignee, 80);
    write(data, { type: "enquiry-update", enquiryId: id });
    return e;
  }

  /* ---------- Leave ---------- */

  function balances(user, personId) {
    const id = personId || user.id;
    if (id !== user.id && !isManager(user)) deny("someone else's leave");
    const person = VSF.staff.find((s) => s.id === id);
    const reqs = read().leave.filter((r) => r.personId === id);
    return VSF.leaveTypes.map((t) => {
      const approved = reqs.filter((r) => r.type === t.id && r.status === "Approved").reduce((a, r) => a + r.days, 0);
      const pending = reqs.filter((r) => r.type === t.id && r.status === "Pending").reduce((a, r) => a + r.days, 0);
      const used = (person.used[t.id] || 0) + approved;
      return { type: t.id, name: t.name, note: t.note, allowance: t.perYear, used, pending, left: Math.max(0, t.perYear - used - pending) };
    });
  }

  /**
   * Ask for leave. If there are not enough days left the request is blocked and the result
   * says so (needsSpecial: true) — the person can then send a special request to HR instead.
   */
  function requestLeave(user, input) {
    const type = VSF.leaveTypes.find((t) => t.id === input.type);
    if (!type) return { ok: false, error: "Choose a type of leave." };
    if (!input.from || !input.to) return { ok: false, error: "Choose the first and last day." };
    if (input.to < input.from) return { ok: false, error: "The last day is before the first day." };
    const days = workingDays(input.from, input.to);
    if (days === 0) return { ok: false, error: "Those dates are all weekends or public holidays, so no leave is needed." };
    const bal = balances(user).find((b) => b.type === type.id);
    if (days > bal.left) {
      return { ok: false, needsSpecial: true, days, left: bal.left, error: `This needs ${days} working day${days === 1 ? "" : "s"}, and you have ${bal.left} ${type.name.toLowerCase()} day${bal.left === 1 ? "" : "s"} left.` };
    }
    const r = { id: uid("lv"), personId: user.id, type: type.id, from: input.from, to: input.to, days, note: clean(input.note, 400), status: "Pending", special: false, at: new Date().toISOString() };
    const data = read();
    data.leave.unshift(r);
    write(data, { type: "leave", leaveId: r.id });
    return { ok: true, request: r };
  }

  /** A request beyond the balance. It does not touch the balance; it goes to HR to decide. */
  function requestSpecial(user, input) {
    const reason = clean(input.reason, 600);
    if (!reason) return { ok: false, error: "Tell HR briefly why you need this leave." };
    const days = workingDays(input.from, input.to);
    const r = { id: uid("sp"), personId: user.id, type: input.type, from: input.from, to: input.to, days, note: reason, status: "With HR", special: true, at: new Date().toISOString() };
    const data = read();
    data.leave.unshift(r);
    write(data, { type: "leave", leaveId: r.id, special: true });
    return { ok: true, request: r };
  }

  function listLeave(user, scope) {
    const all = read().leave;
    if (scope === "all") {
      if (!isManager(user)) deny("everyone's leave");
      return all;
    }
    return all.filter((r) => r.personId === user.id);
  }

  /**
   * Who is away on a given day. Everyone may see this, so it returns names and dates only,
   * never the type of leave or the reason. Includes one sample absence for the demo.
   */
  function awayOn(user, date) {
    if (!user) deny("away list");
    const day = date || isoDate(new Date());
    const real = read().leave
      .filter((r) => r.status === "Approved" && r.from <= day && r.to >= day)
      .map((r) => ({ personId: r.personId, from: r.from, to: r.to }));
    const d = parseDate(day);
    const end = new Date(d); end.setDate(d.getDate() + 2);
    const sample = { personId: "E010", from: day, to: isoDate(end), sample: true };
    return real.some((r) => r.personId === sample.personId) ? real : [...real, sample];
  }

  function decideLeave(user, id, decision) {
    if (!isManager(user)) deny("deciding leave");
    const data = read();
    const r = data.leave.find((x) => x.id === id);
    if (!r) return null;
    if (r.personId === user.id) deny("deciding your own leave");
    if (!["Approved", "Declined"].includes(decision)) return null;
    r.status = decision;
    r.decidedBy = user.id;
    write(data, { type: "leave-decision", leaveId: id, personId: r.personId, decision });
    return r;
  }

  /* ---------- Clock-in ---------- */

  function clockToday(user) {
    const day = read().clock[isoDate(new Date())] || {};
    return day[user.id] || null;
  }

  function clock(user, direction) {
    const data = read();
    const key = isoDate(new Date());
    data.clock[key] = data.clock[key] || {};
    const rec = data.clock[key][user.id] || {};
    const now = hhmm(new Date());
    if (direction === "in" && !rec.in) { rec.in = now; rec.late = now > START_OF_DAY; }
    if (direction === "out" && rec.in) rec.out = now;
    data.clock[key][user.id] = rec;
    write(data, { type: "clock", personId: user.id, direction });
    return rec;
  }

  /** Today's attendance for HR: real clock-ins from the app, plus a sample morning for the rest. */
  function attendance(user) {
    if (!isManager(user)) deny("attendance");
    const key = isoDate(new Date());
    const real = read().clock[key] || {};
    const seed = Number(key.replace(/-/g, "")) % 97;
    const away = new Set(awayOn(user, key).map((a) => a.personId));
    return VSF.staff.map((s, i) => {
      if (real[s.id]) return { person: s, ...real[s.id], sample: false };
      if (away.has(s.id)) return { person: s, in: null, onLeave: true, sample: true };
      const r = (seed * (i + 3) * 31) % 100;
      if (r < 8) return { person: s, in: null, absent: true, sample: true };
      const mins = 7 * 60 + 22 + (r % 48);
      const t = pad(Math.floor(mins / 60)) + ":" + pad(mins % 60);
      return { person: s, in: t, late: t > START_OF_DAY, sample: true };
    });
  }

  /* ---------- HR requests ---------- */

  function addHr(user, input) {
    const type = VSF.hrRequestTypes.includes(input.type) ? input.type : "Something else";
    const note = clean(input.note, 600);
    if (!note && type === "Something else") return { ok: false, error: "Add a short description so HR knows what you need." };
    const r = { id: uid("hr"), personId: user.id, type, note, status: "Open", at: new Date().toISOString() };
    const data = read();
    data.hr.unshift(r);
    write(data, { type: "hr", hrId: r.id });
    return { ok: true, request: r };
  }

  function listHr(user, scope) {
    const all = read().hr;
    if (scope === "all") {
      if (!isManager(user)) deny("everyone's HR requests");
      return all;
    }
    return all.filter((r) => r.personId === user.id);
  }

  function resolveHr(user, id) {
    if (!isManager(user)) deny("resolving HR requests");
    const data = read();
    const r = data.hr.find((x) => x.id === id);
    if (!r) return null;
    r.status = "Done";
    write(data, { type: "hr-done", hrId: id, personId: r.personId });
    return r;
  }

  /* ---------- Payslips ---------- */

  const monthLabel = (ym) => { const [y, m] = ym.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("en-ZA", { month: "long", year: "numeric" }); };

  function lastMonths(n) {
    const out = [];
    const d = new Date();
    d.setDate(1);
    for (let i = 1; i <= n; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(x.getFullYear() + "-" + pad(x.getMonth() + 1)); }
    return out;
  }

  /** A person's payslip, worked out from the sample salary (PAYE, UIF). Fictional figures. */
  function slip(personId, ym) {
    const gross = VSF.pay[personId];
    const uif = Math.min(gross * 0.01, 177.12);
    const paye = Math.max(0, (gross - 7800) * 0.26);
    const medical = 2150;
    return { month: ym, label: monthLabel(ym), gross, lines: [["PAYE", paye], ["UIF", uif], ["Medical aid", medical]], net: gross - paye - uif - medical };
  }

  /** Only ever the signed-in person's own payslips. There is no way to ask for someone else's. */
  function myPayslips(user) {
    const months = new Set(lastMonths(3));
    read().payruns.forEach((r) => months.add(r.month));
    return Array.from(months).sort().reverse().map((ym) => slip(user.id, ym));
  }

  /** HR uploads a payroll run. HR sees that it went out and to how many people, never the amounts. */
  function uploadPayrun(user, ym) {
    if (!isManager(user)) deny("uploading payslips");
    const data = read();
    if (data.payruns.some((r) => r.month === ym)) return { ok: false, error: `${monthLabel(ym)} has already been uploaded.` };
    const run = { month: ym, label: monthLabel(ym), count: VSF.staff.length, by: user.id, at: new Date().toISOString() };
    data.payruns.unshift(run);
    write(data, { type: "payrun", month: ym });
    return { ok: true, run };
  }

  function payruns(user) {
    if (!isManager(user)) deny("payroll runs");
    const seeded = lastMonths(3).map((m) => ({ month: m, label: monthLabel(m), count: VSF.staff.length, by: "E004", seeded: true }));
    return [...read().payruns, ...seeded];
  }

  /* ---------- Subscriptions ---------- */

  function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function reset() { write(empty(), { type: "reset" }); }

  try { channel = new BroadcastChannel(CHANNEL); channel.onmessage = (e) => notify(e.data); } catch (_) { /* storage event below */ }
  window.addEventListener("storage", (e) => { if (e.key === KEY) notify(read().last || { type: "reset" }); });

  return {
    MATTERS, START_OF_DAY, isManager, workingDays, isoDate, monthLabel,
    addEnquiry, listEnquiries, updateEnquiry,
    balances, requestLeave, requestSpecial, listLeave, decideLeave, awayOn,
    clock, clockToday, attendance,
    addHr, listHr, resolveHr,
    myPayslips, uploadPayrun, payruns,
    on, reset,
  };
})();
