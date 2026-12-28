/* v2 desktop: shared helpers. Plain script (no modules) so the page works from file://.
   Every js/os file shares state through the single namespace object window.OS. */
(function () {
  "use strict";
  var OS = (window.OS = window.OS || {});

  var RM = matchMedia("(prefers-reduced-motion: reduce)");
  var PHONE = matchMedia("(max-width: 760px)");
  function prefersReduced() { return RM.matches; }
  function isPhone() { return PHONE.matches; }

  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, kid) {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (c) { add(el, c); }); return; }
    el.append(kid.nodeType ? kid : String(kid));
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var uid = 0;
  function nid(p) { return (p || "id") + "-" + (++uid); }
  function announce(t) { var l = document.getElementById("live"); l.textContent = ""; setTimeout(function () { l.textContent = t; }, 30); }

  /* Spring easing, sampled into CSS linear(). Native, no library. */
  function spring(stiffness, damping) {
    var dt = 1 / 240, x = 0, v = 0, t = 0, pts = [0];
    for (var i = 0; i < 240 * 2; i++) {
      var a = -stiffness * (x - 1) - damping * v;
      v += a * dt; x += v * dt; t += dt;
      if (i % 4 === 3) pts.push(x);
      if (Math.abs(1 - x) < 0.0008 && Math.abs(v) < 0.02) break;
    }
    var step = Math.max(1, Math.floor(pts.length / 56)), s = [];
    for (var j = 0; j < pts.length; j += step) s.push(+pts[j].toFixed(4));
    s.push(1);
    return { duration: Math.round(t * 1000), easing: "linear(" + s.join(", ") + ")" };
  }
  var HAS_LINEAR = window.CSS && CSS.supports && CSS.supports("animation-timing-function", "linear(0, 1)");

  function rectOf(el) {
    if (!el || !el.getBoundingClientRect || !el.isConnected) return null;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return r;
  }
  function originFrom(el) {
    if (!el) return null;
    var icon = el.querySelector && (el.querySelector(".appicon") || el.querySelector("svg"));
    return rectOf(icon) || rectOf(el);
  }

  OS.h = h;
  OS.clamp = clamp;
  OS.nid = nid;
  OS.announce = announce;
  OS.spring = spring;
  OS.prefersReduced = prefersReduced;
  OS.isPhone = isPhone;
  OS.rectOf = rectOf;
  OS.originFrom = originFrom;
  OS.SPR_WIN = HAS_LINEAR ? spring(250, 23) : { duration: 460, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
  OS.SPR_SNAP = HAS_LINEAR ? spring(380, 34) : { duration: 320, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
  OS.SPR_SHEET = HAS_LINEAR ? spring(300, 30) : { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
  OS.EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
  OS.EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
})();
