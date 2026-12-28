/* v2 desktop: the Command-K search combobox (desktop and phone). */
(function () {
  "use strict";
  var OS = window.OS;
  var h = OS.h, PROJECTS = OS.PROJECTS;
  var projIcon = OS.projIcon, sysIcon = OS.sysIcon;

  /* ============================================================ Search */
  OS.SPOT = (function () {
    var scrim = document.getElementById("spot"), input = document.getElementById("spot-input");
    var list = document.getElementById("spot-list"), pv = document.getElementById("spot-preview");
    var body = scrim.querySelector(".spot-body");
    var items = [], results = [], active = 0, prevFocus = null;
    var A = window.ABOUT;
    function openAbout() { OS.OPEN.about(); }
    PROJECTS.forEach(function (p) {
      var hay = [p.name, p.description, p.badge || ""].concat(p.links.map(function (l) { return l.label + " " + l.url; })).join(" ").toLowerCase();
      items.push({ kind: "app", t: p.name, sub: "Project", detail: p.description, icon: function () { return projIcon(p); }, hay: hay, run: function () { OS.OPEN.project(p.id); } });
    });
    var contactHay = OS.CONTACT.map(function (c) { return c.t + " " + c.k; });
    items.push({ kind: "about", t: "About this developer", sub: "About", detail: A.intro + " " + A.education + ". " + A.location + ".", icon: function () { return sysIcon("about"); }, hay: [A.intro, A.education, A.location, "about contact"].concat(contactHay).join(" ").toLowerCase(), run: openAbout });
    [["job", A.jobs], ["oss", A.openSource], ["award", A.awards]].forEach(function (g) {
      g[1].forEach(function (r) {
        var linkHay = (r.links || []).map(function (l) { return l.label + " " + l.url; });
        items.push({ kind: g[0], t: r.title, sub: r.dates, detail: r.text, icon: function () { return sysIcon("about"); }, hay: [r.title, r.dates, r.text].concat(linkHay).join(" ").toLowerCase(), run: function () { openAbout(); OS.revealAboutRow(r.title); } });
      });
    });
    var GROUP = { app: "Projects", about: "About", job: "Jobs", oss: "Open source", award: "Awards" };

    function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
    function mark(text, q) {
      var span = h("span", { class: "t" });
      if (!q) { span.textContent = text; return span; }
      var re = new RegExp("(" + q.split(/\s+/).filter(Boolean).map(esc).join("|") + ")", "ig");
      text.split(re).forEach(function (part, i) { span.append(i % 2 ? h("mark", { text: part }) : part); });
      return span;
    }
    function search(q) {
      q = q.trim().toLowerCase();
      // A query with no letter or digit (%, →, ") can only match by accident: treat it as no match.
      if (q && !/[\p{L}\p{N}]/u.test(q)) return [];
      if (!q) return items.filter(function (i) { return i.kind === "app"; });
      var toks = q.split(/\s+/);
      return items.map(function (it) {
        if (!toks.every(function (t) { return it.hay.indexOf(t) > -1 || it.t.toLowerCase().indexOf(t) > -1; })) return null;
        var tl = it.t.toLowerCase(), s = tl.indexOf(q) === 0 ? 0 : tl.indexOf(q) > -1 ? 1 : 2;
        return { it: it, s: s };
      }).filter(Boolean).sort(function (a, b) { return a.s - b.s; }).map(function (x) { return x.it; });
    }
    function render() {
      var q = input.value;
      results = search(q);
      active = 0;
      list.replaceChildren();
      body.classList.toggle("empty", !results.length);
      if (!results.length) { list.append(h("li", { class: "spot-none", role: "option", "aria-disabled": "true", "aria-selected": "false", id: "so-none", text: "No results" + (q.trim() ? " for “" + q.trim() + "”" : "") })); pv.replaceChildren(); input.removeAttribute("aria-activedescendant"); announce("No results"); return; }
      var order = q.trim() ? [results[0]].concat(["app", "about", "job", "oss", "award"].reduce(function (acc, k) { return acc.concat(results.slice(1).filter(function (r) { return r.kind === k; })); }, [])) : results;
      results = order;
      var lastG = null;
      results.forEach(function (r, i) {
        var g = q.trim() && i === 0 ? "Top hit" : GROUP[r.kind];
        if (g !== lastG) { list.append(h("li", { class: "grp", role: "presentation", text: g })); lastG = g; }
        var li = h("li", { class: "spot-opt", role: "option", id: "so-" + i, "aria-selected": "false" }, h("span", { class: "ic" }, r.icon()), mark(r.t, q.trim()), h("span", { class: "k", text: r.sub }));
        li.addEventListener("pointermove", function () { if (active !== i) setActive(i, false); });
        li.addEventListener("click", function () { choose(i); });
        list.append(li);
      });
      setActive(0, true);
      announce(results.length + (results.length === 1 ? " result" : " results"));
    }
    function announce(t) { var live = document.getElementById("live"); if (live) live.textContent = t; }
    function setActive(i, scroll) {
      var prev = document.getElementById("so-" + active); if (prev) prev.setAttribute("aria-selected", "false");
      active = i;
      var cur = document.getElementById("so-" + i);
      if (cur) { cur.setAttribute("aria-selected", "true"); input.setAttribute("aria-activedescendant", cur.id); if (scroll) cur.scrollIntoView({ block: "nearest" }); }
      preview(results[i]);
    }
    function preview(r) {
      pv.replaceChildren();
      if (!r) return;
      pv.append(h("span", { class: "pv-ic", style: "display:block" }, r.icon()), h("h3", { text: r.t }));
      pv.append(h("p", { text: r.detail || r.sub }));
    }
    function choose(i) { var r = results[i]; if (!r) return; close(true); r.run(); }
    function open(prefill) {
      if (typeof prefill !== "string") prefill = "";
      if (!scrim.hidden) { if (prefill) { input.value = prefill; render(); } input.focus(); input.select(); return; }
      OS.closeMenu(true);
      prevFocus = document.activeElement;
      scrim.hidden = false;
      input.setAttribute("aria-expanded", "true");
      input.value = prefill;
      render();
      input.focus();
    }
    function close(keepFocus) {
      if (scrim.hidden) return;
      scrim.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      if (!keepFocus && prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
    }
    input.addEventListener("input", render);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (results.length) setActive((active + 1) % results.length, true); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (results.length) setActive((active - 1 + results.length) % results.length, true); }
      else if (e.key === "Enter") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
    scrim.addEventListener("pointerdown", function (e) { if (e.target === scrim) close(); });
    return { open: open, close: close, isOpen: function () { return !scrim.hidden; } };
  })();
})();
