/* v2 desktop: the window manager. openWindow, closeWindow, frontWindow, drag, zoom, minimise. */
(function () {
  "use strict";
  var OS = window.OS;
  var h = OS.h, clamp = OS.clamp, nid = OS.nid, announce = OS.announce, prefersReduced = OS.prefersReduced;
  var rectOf = OS.rectOf, originFrom = OS.originFrom;
  var SPR_WIN = OS.SPR_WIN, SPR_SNAP = OS.SPR_SNAP, EASE_OUT = OS.EASE_OUT, EASE_DRAWER = OS.EASE_DRAWER;

  /* ============================================================ DESKTOP: window manager */
  var WM = { wins: new Map(), z: 20 };
  var host = document.getElementById("windows");

  // Viewport size is cached and refreshed on resize, so drag and keyboard moves never read layout.
  var VP = { w: innerWidth, h: innerHeight };
  window.addEventListener("resize", function () { VP.w = innerWidth; VP.h = innerHeight; });

  function workArea() {
    var top = 28 + 12, bottom = VP.h - 96, left = 16, right = VP.w - 136;
    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  /* Keep the title bar fully on screen: below the menu bar, above the Dock, inside the sides. */
  var TB_H = 46;
  function clampPos(x, y, w) {
    // Positions are relative to #windows, which starts below the 28 px menu bar.
    return {
      x: clamp(x, 0, Math.max(0, VP.w - w)),
      y: clamp(y, 0, Math.max(0, VP.h - 96 - 28 - TB_H))
    };
  }

  // Focus lands on the dialog itself (named by its title through aria-labelledby), not on the title bar.
  function shown(el) { return !!el && el.isConnected && el.getClientRects().length > 0; }
  function focusInto(rec) { rec.el.focus({ preventScroll: true }); }
  // A window opened without a click (About at boot, a deep link) has no opener: <body> is not one.
  function realOpener(el) { return el && el !== document.body && el !== document.documentElement ? el : null; }

  function frontWindow() {
    var best = null;
    WM.wins.forEach(function (r) { if (!r.el.hidden && (!best || +r.el.style.zIndex > +best.el.style.zIndex)) best = r; });
    return best;
  }
  function bringFront(rec) {
    if (!rec) return;
    if (+rec.el.style.zIndex !== WM.z) rec.el.style.zIndex = ++WM.z;
    WM.wins.forEach(function (r) { r.el.classList.toggle("front", r === rec); });
  }

  function lightsHtml(kind) {
    var g = { close: '<path d="M2 2l4 4M6 2L2 6" stroke="#4d0000" stroke-width="1.2" stroke-linecap="round"/>', min: '<path d="M1.5 4h5" stroke="#5a3a00" stroke-width="1.3" stroke-linecap="round"/>', zoom: '<path d="M2 5.6V2h3.6zM6 2.4V6H2.4z" fill="#0a4a00"/>' };
    return '<svg viewBox="0 0 8 8" aria-hidden="true">' + g[kind] + "</svg>";
  }

  function rectOf(el) {
    if (!el || !el.getBoundingClientRect || !el.isConnected) return null;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return r;
  }

  function animateIn(el, x, y, w, hh, origin) {
    if (prefersReduced()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease" }); return; }
    var from;
    if (origin) {
      var sx = Math.max(origin.width / w, 0.04), sy = Math.max(origin.height / hh, 0.04);
      from = "translate(" + (origin.left - x) + "px," + (origin.top - y) + "px) scale(" + sx + "," + sy + ")";
    } else {
      from = "translate(" + (w * 0.04) + "px," + (hh * 0.04 + 10) + "px) scale(.92)";
    }
    el.animate([{ transform: from }, { transform: "none" }], { duration: SPR_WIN.duration, easing: SPR_WIN.easing });
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: origin ? 160 : 180, easing: "ease-out" });
  }

  function animateOut(el, target) {
    if (prefersReduced()) return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease" }).finished;
    var x = el._x, y = el._y, w = el.offsetWidth, hh = el.offsetHeight;
    if (target) {
      var sx = Math.max(target.width / w, 0.04), sy = Math.max(target.height / hh, 0.04);
      var to = "translate(" + (target.left - x) + "px," + (target.top - y) + "px) scale(" + sx + "," + sy + ")";
      return el.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.65 }, { transform: to, opacity: 0 }], { duration: 300, easing: EASE_DRAWER }).finished;
    }
    return el.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + (w * 0.02) + "px," + (hh * 0.02 + 4) + "px) scale(.96)", opacity: 0 }], { duration: 150, easing: EASE_OUT }).finished;
  }

  function setPos(el, x, y) { el._x = x; el._y = y; el.style.translate = Math.round(x) + "px " + Math.round(y) + "px"; }

  function openWindow(key, view, opts) {
    opts = opts || {};
    var rec = WM.wins.get(key);
    if (rec) {
      if (rec.el.hidden) {
        rec.el.hidden = false;
        animateIn(rec.el, rec.el._x, rec.el._y, rec.el.offsetWidth, rec.el.offsetHeight, opts.origin || dockRect(rec.dock));
      }
      bringFront(rec);
      if (opts.after) opts.after(rec);
      focusInto(rec);
      return rec;
    }
    var v = view();
    var titleId = nid("wt");
    var el = h("section", { class: "win " + (v.cls || ""), role: "dialog", "aria-labelledby": titleId, tabindex: "-1", "data-key": key });
    var lights = h("div", { class: "lights" });
    var bClose = h("button", { class: "light close", type: "button", "aria-label": "Close " + v.title, html: lightsHtml("close") });
    var bMin = h("button", { class: "light min", type: "button", "aria-label": "Minimize to the dock", html: lightsHtml("min") });
    var bZoom = h("button", { class: "light zoom", type: "button", "aria-label": "Zoom", html: lightsHtml("zoom") });
    lights.append(bClose, bMin, bZoom);
    var hintId = nid("wh");
    var title = h("h2", { class: "tb-title", id: titleId, text: v.title });
    var hint = h("span", { id: hintId, hidden: true, text: "Use the arrow keys to move the window. Hold Shift for larger steps." });
    var tb = h("header", { class: "tb", tabindex: "0", role: "group", "aria-label": "Move window", "aria-describedby": hintId }, lights, title, h("div", { class: "tb-tools" }, v.tools || []));
    tb.append(hint);
    el.append(tb, v.el);
    var wa = workArea();
    var w = Math.min(opts.w || v.w || 800, wa.w), hh = Math.min(opts.h || v.h || 560, wa.h);
    setSize(el, w, hh);
    var x, y;
    if (opts.x != null) { x = opts.x; y = opts.y; }
    else {
      var off = (WM.wins.size % 6) * 32;
      x = wa.x + (wa.w - w) / 2 - 60 + off;
      y = wa.y + Math.max(0, (wa.h - hh) / 2 - 30) + off * 0.8;
    }
    var cp = clampPos(x, y, w); x = cp.x; y = cp.y;
    // y is relative to #windows, 28 px below the viewport top: keep the bottom edge above the Dock.
    y = Math.min(y, Math.max(0, VP.h - 96 - 28 - hh));
    setPos(el, x, y);
    host.append(el);
    rec = { key: key, el: el, view: v, opener: realOpener(opts.opener || document.activeElement), dock: opts.dock || null, title: title };
    v.onTitle = function (t) { title.textContent = t; };
    WM.wins.set(key, rec);
    bringFront(rec);
    animateIn(el, x, y, w, hh, opts.origin || null);
    focusInto(rec);
    OS.setRunning(rec.dock, true);
    announce("Opened " + v.title);

    el.addEventListener("pointerdown", function () { bringFront(rec); }, true);
    el.addEventListener("focusin", function (e) { bringFront(rec); rec.lastFocus = e.target; });
    bClose.addEventListener("click", function () { closeWindow(rec); });
    bMin.addEventListener("click", function () { minimize(rec); });
    bZoom.addEventListener("click", function () { zoom(rec); });
    tb.addEventListener("dblclick", function (e) { if (!e.target.closest("button,input,a")) zoom(rec); });
    drag(rec, tb);
    if (opts.after) opts.after(rec);
    return rec;
  }

  function drag(rec, handle) {
    var sx, sy, ox, oy, id = null, tx = 0, ty = 0, frame = 0;
    function apply() {
      frame = 0;
      var p = clampPos(tx, ty, rec.el._w);
      setPos(rec.el, p.x, p.y);
    }
    handle.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || id !== null || e.target.closest("button,input,a")) return;
      id = e.pointerId; sx = e.clientX; sy = e.clientY; ox = rec.el._x; oy = rec.el._y; tx = ox; ty = oy;
      handle.setPointerCapture(id);
      rec.el.classList.add("dragging");
    });
    handle.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      tx = ox + e.clientX - sx; ty = oy + e.clientY - sy;       // store the target only
      if (!frame) frame = requestAnimationFrame(apply);          // one clamp and write per frame
    });
    function end(e) {
      if (e.pointerId !== id) return;
      if (frame) { cancelAnimationFrame(frame); apply(); }       // land on the last target
      id = null; rec.el.classList.remove("dragging"); rec.zoomed = null;
    }
    handle.addEventListener("keydown", function (e) {
      if (e.target !== handle) return;
      var dx = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, dy = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (!dx && !dy || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault(); e.stopPropagation();
      var step = e.shiftKey ? 64 : 16;
      var p = clampPos(rec.el._x + dx * step, rec.el._y + dy * step, rec.el._w);
      setPos(rec.el, p.x, p.y); rec.zoomed = null;
    });
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  // Zoomed geometry, relative to #windows (which starts below the 28 px menu bar): the work area, full width up to the Dock gutter.
  function zoomRect() {
    var wa = workArea();
    return { x: wa.x, y: wa.y - 28, w: wa.w + 104, h: wa.h };
  }
  function setSize(el, w, hh) { el.style.width = w + "px"; el.style.height = hh + "px"; el._w = w; el._h = hh; }

  function zoom(rec) {
    var el = rec.el;
    var before = { x: el._x, y: el._y, w: el._w, h: el.offsetHeight };
    var restoring = !!rec.zoomed;
    var next = restoring ? keepInside(rec.zoomed) : zoomRect();
    rec.zoomed = restoring ? null : before;
    setSize(el, next.w, next.h); setPos(el, next.x, next.y);
    if (prefersReduced()) return;
    var t = "translate(" + (before.x - next.x) + "px," + (before.y - next.y) + "px) scale(" + before.w / next.w + "," + before.h / next.h + ")";
    el.animate([{ transform: t }, { transform: "none" }], { duration: SPR_SNAP.duration, easing: SPR_SNAP.easing });
  }

  /* After a resize: a zoomed window takes the new zoomed geometry; any other is capped to the work area
     and kept inside the viewport (title bar clamped as for a drag, bottom edge above the viewport's). */
  function keepInside(g) {
    var wa = workArea();
    var w = Math.min(g.w, wa.w), hh = Math.min(g.h, wa.h), p = clampPos(g.x, g.y, w);
    return { x: p.x, y: Math.min(p.y, Math.max(0, VP.h - 28 - hh)), w: w, h: hh };
  }
  function fitToViewport(rec) {
    var el = rec.el;
    var g = rec.zoomed ? zoomRect() : keepInside({ x: el._x, y: el._y, w: el._w, h: el._h });
    if (g.w !== el._w || g.h !== el._h) setSize(el, g.w, g.h);
    setPos(el, g.x, g.y);
  }

  function minimize(rec) {
    var target = dockRect(rec.dock);
    pauseMedia(rec);
    animateOut(rec.el, target).then(function () { rec.el.hidden = true; focusAfterClose(rec); });
  }

  function pauseMedia(rec) { if (rec.view.media) try { rec.view.media.pause(); } catch (e) {} }

  /* instant: remove at once with no animation or announcement (used when the viewport crosses to phone width). */
  function closeWindow(key, instant) {
    var rec = typeof key === "string" ? WM.wins.get(key) : key;
    if (!rec || rec.closing) return;
    rec.closing = true;
    if (rec.onClose) rec.onClose();
    pauseMedia(rec);
    WM.wins.delete(rec.key);
    if (rec.dock && !Array.from(WM.wins.values()).some(function (r) { return r.dock === rec.dock; })) OS.setRunning(rec.dock, false);
    if (instant) { rec.el.remove(); return; }
    animateOut(rec.el, null).then(function () { rec.el.remove(); });
    focusAfterClose(rec);
    announce("Closed " + rec.view.title);
  }
  /* Focus goes to the opener when it is still on screen and not behind another window's content; otherwise
     to the next front window (where it last was), and only then to the Dock. Never to <body>. */
  function focusAfterClose(rec) {
    var nf = frontWindow();
    if (nf === rec) nf = null;
    var op = rec.opener;
    var opOk = !!realOpener(op) && shown(op) && !rec.el.contains(op);
    if (nf) bringFront(nf);
    if (opOk && (!nf || nf.el.contains(op))) { op.focus({ preventScroll: true }); return; }
    if (nf) {
      var lf = nf.lastFocus;
      if (lf && shown(lf) && nf.el.contains(lf)) lf.focus({ preventScroll: true }); else focusInto(nf);
      return;
    }
    if (opOk) { op.focus({ preventScroll: true }); return; }
    var d = document.querySelector("#dock-items button"); if (d) d.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------ desktop open API */
  function dockRect(key) {
    if (!key) return null;
    var b = document.querySelector('#dock-items [data-key="' + key + '"] button');
    return rectOf(b);
  }
  var DESK = {
    project: function (pid, from) {
      var p = OS.projById.get(pid); if (!p) return;
      return openWindow("p:" + pid, function () { return OS.viewProject(p, false); }, { origin: originFrom(from) || dockRect(pid), dock: pid, opener: from });
    },
    about: function (from, pos) {
      return openWindow("about", function () { return OS.viewAbout(false); }, Object.assign({ origin: originFrom(from), dock: "about", opener: from }, pos || {}));
    },
    video: function (pid, from) {
      var p = OS.projById.get(pid);
      if (!p || !p.video) return;
      return openWindow("v:" + p.id, function () { return OS.viewVideo(p); }, { origin: rectOf(from && from.querySelector ? from.querySelector(".poster") || from : from), opener: from, dock: p.id });
    }
  };

  OS.WM = WM;
  OS.workArea = workArea;
  OS.frontWindow = frontWindow;
  OS.realOpener = realOpener;
  OS.bringFront = bringFront;
  OS.animateIn = animateIn;
  OS.setPos = setPos;
  OS.clampPos = clampPos;
  OS.openWindow = openWindow;
  OS.closeWindow = closeWindow;
  OS.zoom = zoom;
  OS.fitToViewport = fitToViewport;
  OS.minimize = minimize;
  OS.dockRect = dockRect;
  OS.DESK = DESK;
})();
