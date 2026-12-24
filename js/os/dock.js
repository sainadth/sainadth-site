/* v2 desktop: the Dock (render, magnification, launch bounce), plus the rest of the desktop
   chrome that sits around the windows: desktop icons, the menu bar and its clock. */
(function () {
  "use strict";
  var OS = window.OS;
  var h = OS.h, prefersReduced = OS.prefersReduced, rectOf = OS.rectOf;
  var PROJECTS = OS.PROJECTS, CONTACT = OS.CONTACT;
  var projIcon = OS.projIcon, sysIcon = OS.sysIcon;

  /* ============================================================ DOCK with magnification */
  var DOCK_DEF = PROJECTS.map(function (p) { return { key: p.id, name: p.name, icon: function () { return projIcon(p); }, run: function (b) { OS.OPEN.project(p.id, b); } }; })
    .concat([{ sep: true },
      { key: "about", name: "About this developer", icon: function () { return sysIcon("about"); }, run: function (b) { OS.OPEN.about(b); } },
      { key: "search", name: "Search  ⌘K", icon: function () { return sysIcon("search"); }, run: function () { OS.SPOT.open(); } }]);

  var dockEl = document.getElementById("dock");
  var dockUl = document.getElementById("dock-items");
  var dockItems = [];
  DOCK_DEF.forEach(function (d) {
    if (d.sep) { dockUl.append(h("li", { class: "dock-sep", "aria-hidden": "true" })); return; }
    var btn = h("button", { type: "button", "aria-label": d.name.replace("  ⌘K", "") }, h("span", { class: "bounce" }, d.icon()));
    var li = h("li", { class: "dock-item", "data-key": d.key }, btn, h("span", { class: "dock-tip", "aria-hidden": "true", text: d.name }), h("span", { class: "run", "aria-hidden": "true" }));
    btn.addEventListener("click", function () {
      var running = li.classList.contains("running");
      var anyHidden = Array.from(OS.WM.wins.values()).some(function (r) { return r.dock === d.key && r.el.hidden; });
      if (!running && d.key !== "search" && !prefersReduced()) bounce(btn.firstChild);
      if (anyHidden) {
        OS.WM.wins.forEach(function (r) { if (r.dock === d.key && r.el.hidden) { r.el.hidden = false; OS.animateIn(r.el, r.el._x, r.el._y, r.el.offsetWidth, r.el.offsetHeight, rectOf(btn)); OS.bringFront(r); r.el.focus(); } });
        return;
      }
      setTimeout(function () { d.run(btn); }, running || prefersReduced() ? 0 : 110);
    });
    dockUl.append(li);
    dockItems.push({ li: li, btn: btn, tip: li.querySelector(".dock-tip"), cur: 54, vel: 0, rest: 0 });
  });
  function setRunning(key, on) {
    if (!key) return;
    var li = dockUl.querySelector('[data-key="' + key + '"]');
    if (li) li.classList.toggle("running", on);
  }
  function bounce(el) {
    el.animate([
      { transform: "translateY(0)", easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      { transform: "translateY(-26px)", offset: 0.32, easing: "cubic-bezier(0.6, 0, 0.8, 0.45)" },
      { transform: "translateY(0)", offset: 0.6, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      { transform: "translateY(-9px)", offset: 0.78, easing: "cubic-bezier(0.6, 0, 0.8, 0.45)" },
      { transform: "translateY(0)" }
    ], { duration: 700 });
  }

  /* Magnification animates transforms only. Each <li> keeps its resting layout box, so nothing reflows:
     the icon button scales from its bottom centre, the <li> translates sideways so neighbours spread
     without overlapping, the tooltip lifts with the icon, and the glass pill widens by scaleX. */
  var BASE = 54, MAXS = 96, RANGE = 210, mouseX = null, raf = 0;
  var dockBg = dockEl.querySelector(".dock-bg");
  var restW = 0;
  function measureRest() {
    var ur = dockUl.getBoundingClientRect();   // the list itself is never transformed
    restW = dockEl.offsetWidth;
    dockItems.forEach(function (it) { it.rest = ur.left + it.li.offsetLeft + it.li.offsetWidth / 2; });
  }
  function dockTick() {
    var moving = false, total = 0;
    dockItems.forEach(function (it) {
      var t = BASE;
      if (mouseX !== null) {
        var d = Math.abs(mouseX - it.rest);
        if (d < RANGE) t = BASE + (MAXS - BASE) * (Math.cos((d / RANGE) * Math.PI) + 1) / 2;
      }
      it.vel = (it.vel + (t - it.cur) * 0.24) * 0.6;
      it.cur += it.vel;
      if (Math.abs(t - it.cur) > 0.1 || Math.abs(it.vel) > 0.1) moving = true; else it.cur = t;
      total += it.cur - BASE;
    });
    var before = 0;
    dockItems.forEach(function (it) {
      var extra = it.cur - BASE;
      var dx = before + extra / 2 - total / 2;     // the pill grows around its centre, as the flex row did
      before += extra;
      it.li.style.translate = dx.toFixed(2) + "px 0";
      it.btn.style.transform = extra ? "scale(" + (it.cur / BASE).toFixed(4) + ")" : "";
      it.tip.style.translate = "0 " + (-extra).toFixed(2) + "px";
    });
    if (dockBg) dockBg.style.transform = total > 0.05 ? "scaleX(" + ((restW + total) / restW).toFixed(4) + ")" : "";
    raf = moving ? requestAnimationFrame(dockTick) : 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(dockTick); }
  dockEl.addEventListener("pointermove", function (e) {
    if (prefersReduced() || e.pointerType !== "mouse") return;
    if (mouseX === null) measureRest();
    mouseX = e.clientX; kick();
  });
  dockEl.addEventListener("pointerleave", function () { if (mouseX === null) return; mouseX = null; kick(); });
  function computeOffsets() { measureRest(); }

  /* ============================================================ desktop icons */
  var deskNav = document.getElementById("desk-icons");
  PROJECTS.forEach(function (p) {
    var b = h("button", { class: "desk-icon", type: "button", "aria-label": p.name }, projIcon(p), h("span", { text: p.name }));
    b.addEventListener("click", function () { selectDesk(b); OS.OPEN.project(p.id, b); });
    deskNav.append(b);
  });
  function selectDesk(b) { deskNav.querySelectorAll(".desk-icon").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); }
  document.getElementById("desktop").addEventListener("pointerdown", function (e) { if (e.target === e.currentTarget || e.target.id === "windows") selectDesk(null); });
  // Two columns: left and right move by one icon, up and down by one row.
  var STEP = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 };
  deskNav.addEventListener("keydown", function (e) {
    if (!(e.key in STEP)) return;
    var bs = Array.from(deskNav.querySelectorAll("button")), i = bs.indexOf(document.activeElement);
    if (i < 0) return; e.preventDefault();
    var n = i + STEP[e.key];
    if (n >= 0 && n < bs.length) bs[n].focus();
  });

  /* ============================================================ menu bar */
  var MENUS = [
    { label: "Sainadth Pagadala", cls: "app", items: function () {
      return [{ t: "About this developer", run: function () { OS.DESK.about(); } }, "sep",
        { t: "Search everything", k: "⌘K", run: function () { OS.SPOT.open(); } }, "sep",
        { t: "Close front window", k: "esc", run: function () { OS.closeWindow(OS.frontWindow()); } },
        { t: "Replay the start-up", run: function () { OS.boot(true); } }];
    } },
    { label: "Projects", items: function () {
      return PROJECTS.map(function (p) { return { t: p.name, dot: p.c1, run: function () { OS.DESK.project(p.id); } }; });
    } },
    { label: "Contact", items: function () {
      return CONTACT.map(function (c) { return { t: c.t, k: c.k, href: c.href }; });
    } }
  ];
  var mbLeft = document.getElementById("mb-menus");
  var menuBtns = [], openMenu = null;
  MENUS.forEach(function (m, i) {
    var b = h("button", { class: "mb-item " + (m.cls || ""), type: "button", role: "menuitem", "aria-haspopup": "menu", "aria-expanded": "false", text: m.label });
    b._i = i;
    b.addEventListener("click", function () { if (openMenu && openMenu.i === i) closeMenu(); else showMenu(i, false); });
    b.addEventListener("pointerenter", function () { if (openMenu && openMenu.i !== i) showMenu(i, false); });
    b.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); showMenu(i, true); }
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var n = menuBtns[(i + (e.key === "ArrowRight" ? 1 : -1) + menuBtns.length) % menuBtns.length]; n.focus(); if (openMenu) showMenu(n._i, true); }
    });
    menuBtns.push(b); mbLeft.append(b);
  });
  function showMenu(i, focusFirst) {
    closeMenu(true);
    var b = menuBtns[i];
    var menu = h("div", { class: "menu", role: "menu", "aria-label": MENUS[i].label });
    MENUS[i].items().forEach(function (it) {
      if (it === "sep") { menu.append(h("div", { class: "sep", role: "separator" })); return; }
      var kids = [h("span", { style: "display:flex;align-items:center;min-width:0" }, it.dot ? h("i", { class: "dot", style: "background:" + it.dot }) : null, h("span", { class: "t", text: it.t })), it.k ? h("span", { class: "k", text: it.k }) : null];
      var mi = it.href
        ? h("a", { role: "menuitem", href: it.href, tabindex: "-1", target: it.href.indexOf("mailto") === 0 ? null : "_blank", rel: "noopener" }, kids)
        : h("button", { role: "menuitem", type: "button", tabindex: "-1" }, kids);
      mi.addEventListener("click", function () { closeMenu(); if (it.run) { b.focus({ preventScroll: true }); it.run(); } });
      mi.addEventListener("pointerenter", function () { mi.focus({ preventScroll: true }); });
      menu.append(mi);
    });
    var r = b.getBoundingClientRect();
    menu.style.left = Math.min(r.left, innerWidth - 400) + "px";
    document.getElementById("mac").append(menu);
    b.setAttribute("aria-expanded", "true");
    openMenu = { i: i, el: menu, btn: b };
    menu.addEventListener("keydown", function (e) {
      var items = Array.from(menu.querySelectorAll('[role="menuitem"]')), k = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(k + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeMenu(); b.focus(); }
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var n = (i + (e.key === "ArrowRight" ? 1 : -1) + menuBtns.length) % menuBtns.length; showMenu(n, true); }
      else if (e.key === "Tab") { closeMenu(); }
    });
    if (focusFirst) { var f = menu.querySelector('[role="menuitem"]'); if (f) f.focus(); }
  }
  function closeMenu(instant) {
    if (!openMenu) return;
    var m = openMenu; openMenu = null;
    m.btn.setAttribute("aria-expanded", "false");
    if (instant || prefersReduced()) { m.el.remove(); return; }
    m.el.setAttribute("data-closing", "");
    m.el.style.pointerEvents = "none";
    setTimeout(function () { m.el.remove(); }, 160);
  }
  document.addEventListener("pointerdown", function (e) {
    if (openMenu && !openMenu.el.contains(e.target) && !e.target.closest(".mb-item")) closeMenu();
  });

  /* clock */
  function tick() {
    var d = new Date();
    var day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(",", "");
    var time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    var c = document.getElementById("mb-clock");
    c.textContent = day + " " + time;
    c.setAttribute("datetime", d.toISOString());
    var it = document.getElementById("ios-time"); if (it) it.textContent = time.replace(/\s?[AP]M/, "");
  }
  tick();
  setTimeout(function () { tick(); setInterval(tick, 60000); }, (60 - new Date().getSeconds()) * 1000);
  document.getElementById("mb-search").addEventListener("click", function () { OS.SPOT.open(); });

  OS.setRunning = setRunning;
  OS.computeOffsets = computeOffsets;
  OS.measureRest = measureRest;
  OS.dockIsMagnified = function () { return mouseX !== null; };
  OS.closeMenu = closeMenu;
  OS.menuIsOpen = function () { return !!openMenu; };
})();
