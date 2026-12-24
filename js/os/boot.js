/* v2 desktop: start-up, the boot animation and the open API that picks desktop or phone. */
(function () {
  "use strict";
  var OS = window.OS;
  var clamp = OS.clamp, isPhone = OS.isPhone, prefersReduced = OS.prefersReduced;

  var OPEN = (OS.OPEN = {});
  ["project", "about", "video"].forEach(function (k) {
    OPEN[k] = function () { return (isPhone() ? OS.MOB : OS.DESK)[k].apply(null, arguments); };
  });

  /* ============================================================ global keys */
  document.addEventListener("keydown", function (e) {
    var mod = e.metaKey || e.ctrlKey;
    if (mod && (e.key === "k" || e.key === "K")) { e.preventDefault(); OS.SPOT.isOpen() ? OS.SPOT.close() : OS.SPOT.open(); return; }
    if (OS.SPOT.isOpen()) return;
    if (e.key === "Escape") {
      if (OS.menuIsOpen()) { OS.closeMenu(); return; }
      if (isPhone()) { if (OS.SHEETS.length) { e.preventDefault(); OS.closeSheet(OS.SHEETS[OS.SHEETS.length - 1]); } return; }
      var inWin = document.activeElement && document.activeElement.closest && document.activeElement.closest(".win");
      var rec = inWin ? OS.WM.wins.get(inWin.getAttribute("data-key")) : OS.frontWindow();
      if (rec) {
        if (document.activeElement && document.activeElement.tagName === "VIDEO" && document.fullscreenElement) return;
        e.preventDefault(); OS.closeWindow(rec);
      }
    }
    if (mod && e.altKey === false && (e.key === "w" || e.key === "W") && !isPhone()) {
      var fr = OS.frontWindow(); if (fr) { e.preventDefault(); OS.closeWindow(fr); }
    }
  });

  /* ============================================================ deep links (spec 4a) */
  /* Returns true when the hash names something that opened. Unknown or malformed hashes do nothing. */
  function route(hash) {
    var raw = String(hash || "").replace(/^#/, "");
    if (!raw) return false;
    var m = /^search=(.*)$/.exec(raw);
    var val;
    try { val = decodeURIComponent(m ? m[1] : raw); } catch (e) { return false; }
    var routed = raw;
    // Clear the hash when the routed window or sheet closes, so a reload does not reopen it
    // and the same link works again. replaceState adds no step to the back button.
    function clearOnClose(rec) {
      if (!rec) return;
      rec.onClose = function () { if (location.hash.replace(/^#/, "") === routed) history.replaceState(null, "", location.pathname + location.search); };
    }
    function top() { return isPhone() ? OS.SHEETS[OS.SHEETS.length - 1] : OS.frontWindow(); }
    if (m) { OS.SPOT.open(val); history.replaceState(null, "", location.pathname + location.search); return true; }
    if (val === "about") OPEN.about(null);
    else if (OS.projById.has(val)) OPEN.project(val, null);
    else return false;
    clearOnClose(top());
    return true;
  }
  OS.route = route;

  // Skip link: move focus into the desktop without touching the hash (the hash is the router).
  var skip = document.querySelector(".skip-link");
  if (skip) skip.addEventListener("click", function (e) {
    e.preventDefault();
    var d = document.getElementById("desktop");
    var t = d && (d.querySelector(".desk-icon") || d);
    if (t) t.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", function () { route(location.hash); });

  /* ============================================================ desktop <-> phone handover */
  /* Crossing the phone breakpoint closes what is open on the side we leave and reopens the front item
     on the side we enter, through the same OPEN functions (so no view code is duplicated). Windows and
     sheets share keys. */
  function intent(key) {
    var m = /^([pv]):(.+)$/.exec(key);
    if (m) return [m[1] === "p" ? "project" : "video", m[2]];
    if (key === "about") return ["about"];
    return null;
  }
  OS.intent = intent;
  function reopen(it) {
    if (it) OPEN[it[0]](it[1], null);
  }
  // Only the active layer exists for assistive tech and the tab order.
  function syncLayers() {
    var p = isPhone(), mac = document.getElementById("mac"), ios = document.getElementById("ios");
    mac.hidden = p; ios.hidden = !p;
    if (p) mac.setAttribute("inert", ""); else mac.removeAttribute("inert");
    if (p) ios.removeAttribute("inert"); else ios.setAttribute("inert", "");
  }
  var wasPhone = isPhone();
  function handover() {
    var now = isPhone();
    if (now === wasPhone) return;
    wasPhone = now;
    var it = null;
    if (now) {
      var fw = OS.frontWindow();
      if (fw) it = intent(fw.key);
      // A window kind with no intent must not leave the user on a blank screen: land on the home screen and say so.
      if (fw && !it) OS.announce("Open windows were closed. You are on the home screen.");
      Array.from(OS.WM.wins.values()).forEach(function (r) { OS.closeWindow(r, true); });
    } else {
      var live = OS.SHEETS.filter(function (s) { return !s.closing; });
      var fs = live[live.length - 1];
      if (fs) it = intent(fs.key);
      live.slice().forEach(function (s) { OS.closeSheet(s, undefined, true); });
    }
    syncLayers();
    // The old side's opener is hidden or gone; blur so the reopened item takes focus cleanly.
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    OS.computeOffsets();
    reopen(it);
    // A sheet that came from a window returns focus to its app icon on the home screen.
    if (now && it && OS.SHEETS.length) {
      var top = OS.SHEETS[OS.SHEETS.length - 1];
      var title = top.title;
      var btn = Array.from(document.querySelectorAll(".ios-app")).filter(function (b) { return b.textContent === title; })[0] || document.querySelector(".ios-grid .ios-app");
      top.opener = btn;
    }
  }
  matchMedia("(max-width: 760px)").addEventListener("change", handover);

  /* ============================================================ boot */
  var booted = false;
  var routedAtBoot = false;
  function openAbout(replay) {
    if (isPhone() || /[?&]noabout/.test(location.search)) return;
    if (!replay && routedAtBoot) return;
    if (!OS.WM.wins.has("about")) OS.DESK.about(null);
  }
  function boot(replay) {
    var b = document.getElementById("boot");
    var seen = false;
    try { seen = sessionStorage.getItem("b-booted") === "1"; } catch (e) {}
    function finish() {
      if (booted && !replay) return;
      booted = true;
      b.classList.add("done");
      window.removeEventListener("keydown", finish, true);
      window.removeEventListener("pointerdown", finish, true);
      try { sessionStorage.setItem("b-booted", "1"); } catch (e) {}
      setTimeout(function () { openAbout(replay); }, replay ? 0 : 120);
    }
    if (!replay && (seen || prefersReduced() || /[?&]noboot/.test(location.search))) { b.classList.add("done"); b.style.display = "none"; booted = true; openAbout(false); return; }
    b.style.display = ""; b.classList.remove("done");
    var bar = b.querySelector(".boot-bar i"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
    window.addEventListener("keydown", finish, true);
    window.addEventListener("pointerdown", finish, true);
    setTimeout(finish, 640);
  }

  OS.boot = boot;

  /* ============================================================ init */
  function init() {
    syncLayers();
    OS.computeOffsets();
    OS.measureRest();
    window.addEventListener("resize", function () {
      if (!OS.dockIsMagnified()) OS.computeOffsets();
      OS.WM.wins.forEach(OS.fitToViewport);
    });
    routedAtBoot = route(location.hash);
    boot(false);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else init();

  // debug hooks for screenshots
  window.__os = { DESK: OS.DESK, MOB: OS.MOB, SPOT: OS.SPOT, viewProject: OS.viewProject, route: route, WM: OS.WM, closeAll: function () { Array.from(OS.WM.wins.values()).forEach(OS.closeWindow); } };
})();
