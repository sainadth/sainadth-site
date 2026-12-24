/* v2 phone: the home screen, openSheet, closeSheet and drag-to-dismiss. */
(function () {
  "use strict";
  var OS = window.OS;
  var h = OS.h, nid = OS.nid, prefersReduced = OS.prefersReduced, originFrom = OS.originFrom;
  var PROJECTS = OS.PROJECTS, CONTACT = OS.CONTACT;
  var appIcon = OS.appIcon, projIcon = OS.projIcon, sysIcon = OS.sysIcon;
  var SPR_SHEET = OS.SPR_SHEET, SPR_SNAP = OS.SPR_SNAP, EASE_OUT = OS.EASE_OUT, EASE_DRAWER = OS.EASE_DRAWER;

  /* ============================================================ PHONE: sheets */
  var SHEETS = [];
  var sheetHost = document.getElementById("sheets");
  function setInert() {
    var home = document.querySelector(".ios-home"), dock = document.querySelector(".ios-dock");
    var any = SHEETS.length > 0;
    home.inert = any; dock.inert = any;
    SHEETS.forEach(function (s, i) { s.el.inert = i !== SHEETS.length - 1; });
  }
  function openSheet(key, view, from, after) {
    // One sheet per key: bring an open one to the front instead of stacking a second.
    var dup = SHEETS.filter(function (s) { return s.key === key && !s.closing; })[0];
    if (dup) {
      SHEETS.splice(SHEETS.indexOf(dup), 1); SHEETS.push(dup);
      sheetHost.append(dup.el);
      setInert();
      if (after) after(dup);
      dup.el.focus({ preventScroll: true });
      return dup;
    }
    var v = view();
    var titleId = nid("st");
    var el = h("section", { class: "sheet " + (v.cls && v.cls.indexOf("dark") > -1 ? "dark" : ""), role: "dialog", "aria-modal": "true", "aria-labelledby": titleId, tabindex: "-1" });
    var nested = SHEETS.length > 0;
    var prevTitle = nested ? SHEETS[SHEETS.length - 1].title : "";
    var back = nested ? h("button", { class: "back", type: "button", "aria-label": "Back to " + prevTitle, text: "‹ Back" }) : h("span");
    var done = h("button", { class: "done", type: "button", text: "Done" });
    var sTitle = h("h2", { id: titleId, text: v.title });
    v.onTitle = function (t) { sTitle.textContent = t; };
    var bar = h("header", { class: "sheet-bar" }, back, sTitle, done);
    var body = h("div", { class: "sheet-body" }, v.el);
    el.append(bar, body);
    sheetHost.append(el);
    var origin = originFrom(from);
    var rec = { key: key, el: el, view: v, from: from, origin: origin, title: v.title, opener: OS.realOpener(from || document.activeElement) };
    SHEETS.push(rec);
    setInert();
    if (prefersReduced()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease" });
    else if (origin && !nested) {
      var sx = origin.width / innerWidth, sy = origin.height / innerHeight;
      el.animate([{ transform: "translate(" + origin.left + "px," + origin.top + "px) scale(" + sx + "," + sy + ")", borderRadius: "120px" }, { transform: "none", borderRadius: "0px" }], { duration: SPR_SHEET.duration, easing: SPR_SHEET.easing });
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
    } else {
      el.animate([{ transform: "translateX(100%)" }, { transform: "none" }], { duration: 380, easing: EASE_DRAWER });
    }
    el.focus({ preventScroll: true });
    done.addEventListener("click", function () { closeSheet(rec); });
    back.addEventListener && back.addEventListener("click", function () { closeSheet(rec); });
    sheetDrag(rec, bar);
    if (after) after(rec);
    return rec;
  }
  /* instant: remove at once with no animation (used when the viewport leaves phone width). */
  function closeSheet(rec, fromY, instant) {
    if (!rec || rec.closing) return;
    rec.closing = true;
    if (rec.onClose) rec.onClose();
    if (rec.view.media) try { rec.view.media.pause(); } catch (e) {}
    var i = SHEETS.indexOf(rec); if (i > -1) SHEETS.splice(i, 1);
    setInert();
    var el = rec.el, anim;
    if (instant) { el.remove(); return; }
    var o = rec.from && rec.from.isConnected ? originFrom(rec.from) : null;
    var isNested = SHEETS.length > 0 && rec.from && SHEETS.some(function (s) { return s.el.contains(rec.from); });
    if (prefersReduced()) anim = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease" });
    else if (fromY != null) anim = el.animate([{ transform: "translateY(" + fromY + "px)" }, { transform: "translateY(100%)" }], { duration: 260, easing: EASE_OUT });
    else if (isNested) anim = el.animate([{ transform: "none" }, { transform: "translateX(100%)" }], { duration: 260, easing: EASE_DRAWER });
    else if (o) {
      var sx = o.width / innerWidth, sy = o.height / innerHeight;
      anim = el.animate([{ transform: "none", borderRadius: "0px", opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: "translate(" + o.left + "px," + o.top + "px) scale(" + sx + "," + sy + ")", borderRadius: "120px", opacity: 0 }], { duration: 320, easing: EASE_DRAWER });
    } else anim = el.animate([{ transform: "none" }, { transform: "translateY(100%)" }], { duration: 260, easing: EASE_OUT });
    anim.finished.then(function () { el.remove(); });
    focusAfterSheet(rec);
  }
  /* The opener when it is still on screen; else the sheet now on top; else the matching app icon or the first app. Never <body>. */
  function focusAfterSheet(rec) {
    var op = rec.opener;
    if (op && op.isConnected && op.getClientRects().length && !op.closest("[inert]")) { op.focus({ preventScroll: true }); return; }
    var top = SHEETS[SHEETS.length - 1];
    if (top) { top.el.focus({ preventScroll: true }); return; }
    var apps = Array.prototype.slice.call(document.querySelectorAll(".ios-app"));
    var b = apps.filter(function (a) { return a.getAttribute("aria-label") === rec.title; })[0] || document.querySelector(".ios-grid .ios-app");
    if (b) b.focus({ preventScroll: true });
  }
  function sheetDrag(rec, bar) {
    var id = null, sy = 0, st = 0, dy = 0;
    bar.addEventListener("pointerdown", function (e) {
      if (id !== null || e.target.closest("button")) return;
      id = e.pointerId; sy = e.clientY; st = performance.now(); dy = 0;
      bar.setPointerCapture(id);
    });
    bar.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      var raw = e.clientY - sy;
      dy = raw > 0 ? raw : -Math.pow(-raw, 0.6); // friction past the top
      rec.el.style.transform = "translateY(" + dy + "px)";
    });
    function end(e) {
      if (e.pointerId !== id) return;
      id = null;
      var vel = Math.abs(dy) / Math.max(1, performance.now() - st);
      rec.el.style.transform = "";
      if (dy > 120 || (dy > 20 && vel > 0.11)) closeSheet(rec, dy);
      else if (dy !== 0 && !prefersReduced()) rec.el.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: SPR_SNAP.duration, easing: SPR_SNAP.easing });
    }
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
  }

  var MOB = {
    project: function (pid, from) { var p = OS.projById.get(pid); if (p) return openSheet("p:" + pid, function () { return OS.viewProject(p, true); }, from); },
    about: function (from) { return openSheet("about", function () { return OS.viewAbout(true); }, from); },
    video: function (pid, from) { var p = OS.projById.get(pid); if (p && p.video) return openSheet("v:" + p.id, function () { return OS.viewVideo(p); }, from); }
  };

  /* ============================================================ phone home */
  (function buildPhone() {
    var w = document.getElementById("ios-widget");
    var A = window.ABOUT;
    w.append(h("div", { class: "w-top" }, h("span", { class: "w-mark", "aria-hidden": "true", text: "SP" }), h("div", null, h("h2", { text: "Sainadth Pagadala" }), h("p", { class: "w-role", text: A.intro }))),
      h("ul", null, h("li", { text: A.education }), h("li", { text: A.location })));
    var grid = document.getElementById("ios-grid");
    function app(label, icon, run) {
      // <wbr> at camel-case joins lets "CodeGuardian" wrap to two lines on a narrow phone instead of truncating.
      var name = h("span");
      label.split(/(?<=[a-z])(?=[A-Z])/).forEach(function (part, i) { if (i) name.append(h("wbr")); name.append(part); });
      var b = h("button", { class: "ios-app", type: "button", "aria-label": label }, h("span", { class: "ic" }, icon), name);
      b.addEventListener("click", function () { run(b); });
      return h("li", null, b);
    }
    PROJECTS.forEach(function (p) { grid.append(app(p.name, projIcon(p), function (b) { MOB.project(p.id, b); })); });
    grid.append(app("About", sysIcon("about"), function (b) { MOB.about(b); }));
    grid.append(app("GitHub", appIcon("#3a3a40", "#141416", "github"), function () { window.open(CONTACT[1].href, "_blank", "noopener"); }));
    var dock = document.getElementById("ios-dock");
    dock.append(app("Search", sysIcon("search"), function () { OS.SPOT.open(); }));
    dock.append(app("Email", sysIcon("mail"), function () { location.href = CONTACT[0].href; }));
    document.getElementById("ios-search").addEventListener("click", function () { OS.SPOT.open(); });
  })();

  OS.SHEETS = SHEETS;
  OS.openSheet = openSheet;
  OS.closeSheet = closeSheet;
  OS.MOB = MOB;
})();
