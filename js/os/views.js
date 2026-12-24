/* v2 desktop: views shared by desktop windows and phone sheets.
   Each view returns {title, el, media?} plus window hints (w, h, cls, tools). */
(function () {
  "use strict";
  var OS = window.OS;
  var h = OS.h, CONTACT = OS.CONTACT, GLYPH = OS.GLYPH, SYS = OS.SYS;

  function appIcon(c1, c2, glyph, label) {
    var s = h("span", { class: "appicon", "aria-hidden": label ? null : "true", role: label ? "img" : null, "aria-label": label || null, html: GLYPH[glyph] || "" });
    s.style.setProperty("--c1", c1); s.style.setProperty("--c2", c2);
    return s;
  }
  function projIcon(p) { return appIcon(p.c1, p.c2, p.id); }
  function sysIcon(k) { var s = SYS[k]; return appIcon(s.c1, s.c2, k); }
  var PLAY_SVG = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 1.8v10.4L12 7z" fill="#1d1d1f"/></svg>';

  /* ------------------------------------------------------------ views (shared by desktop windows and phone sheets) */
  function viewProject(p, isPhone) {
    var v = p.video;
    var top;
    if (v) {
      top = h("button", { class: "proj-video stg", style: "--i:0", type: "button", "aria-label": "Play the " + v.seconds + " second video for " + p.name },
        h("img", { src: "assets/video/" + v.id + ".webp", alt: "", width: "560", height: "315" }),
        h("span", { class: "play" }, h("span", { html: PLAY_SVG })));
      top.addEventListener("click", function () {
        // The poster says Play, so start the video that opens. A refused autoplay leaves the controls to the visitor.
        var rec = OS.OPEN.video(p.id, top);
        var m = rec && rec.view && rec.view.media;
        var started = m && m.play && m.play();
        if (started && started.catch) started.catch(function () {});
      });
    } else {
      top = h("div", { class: "proj-hero stg", style: "--i:0" }, h("span", { class: "ic" }, projIcon(p)));
    }
    var text = h("div", { class: "proj-text" });
    if (p.badge) text.append(h("p", { class: "proj-badge stg", style: "--i:1", text: p.badge }));
    text.append(h("h2", { class: "proj-name stg", style: "--i:1", text: p.name }), h("p", { class: "proj-desc stg", style: "--i:2", text: p.description }));
    if (p.links && p.links.length) {
      var row = h("div", { class: "proj-links stg", style: "--i:3" });
      p.links.forEach(function (l, i) {
        row.append(h("a", { class: "btn" + (i === 0 ? " primary" : ""), href: l.url, target: "_blank", rel: "noopener" }, l.label, h("span", { "aria-hidden": "true", text: "↗" })));
      });
      text.append(row);
    }
    var root = h("div", { class: "proj-stack" + (isPhone ? "" : " scroll") }, top, text);
    return { el: isPhone ? root : h("div", { class: "win-body" }, root), tools: [], title: p.name, w: 560, h: v ? 620 : 360 };
  }

  function viewVideo(p) {
    var v = p.video;
    var vid = h("video", { controls: true, playsinline: true, preload: "none", poster: "assets/video/" + v.id + ".webp", "aria-label": p.name + " video" },
      h("source", { src: "assets/video/" + v.id + ".mp4", type: "video/mp4" }),
      h("track", { kind: "captions", src: "assets/video/" + v.id + ".vtt", srclang: "en", label: "English" }));
    var root = h("div", { class: "viewer" }, vid,
      h("div", { class: "vnote" }, h("b", { text: "About this video" }), h("span", { text: v.note }), h("span", { style: "color:#a1a1aa;font-size:12px", text: p.name + " · " + v.seconds + " s" })));
    return { el: h("div", { class: "win-body" }, root), title: v.id + ".mp4", w: 820, h: 616, cls: "dark slim", tools: [], media: vid };
  }

  function aboutRow(r) {
    var links = (r.links || []).map(function (l) { return h("a", { href: l.url, target: "_blank", rel: "noopener", text: l.label }); });
    return h("li", { "data-row": r.title },
      h("div", { class: "row-head" }, h("b", { text: r.title }), h("span", { class: "row-dates", text: r.dates })),
      h("p", { text: r.text }),
      links.length ? h("div", { class: "row-links" }, links) : null);
  }
  function viewAbout(isPhone) {
    var A = window.ABOUT;
    var contact = h("div", { class: "about-contact" }, CONTACT.map(function (c) {
      return h("a", { class: "btn", href: c.href, target: c.href.indexOf("mailto:") === 0 ? null : "_blank", rel: c.href.indexOf("mailto:") === 0 ? null : "me noopener", text: c.t });
    }));
    var intro = h("div", { class: "about-intro" },
      h("h3", { class: "stg", style: "--i:0", text: "Sainadth Pagadala" }),
      h("p", { class: "role stg", style: "--i:1", text: A.intro }),
      h("p", { class: "about-meta stg", style: "--i:2" }, h("span", { text: A.education }), h("span", { text: A.location })),
      h("div", { class: "stg", style: "--i:3" }, contact),
      isPhone ? null : h("p", { class: "about-hint stg", style: "--i:4" }, "Press ", h("kbd", { text: "⌘K" }), " to search everything. ", h("kbd", { text: "esc" }), " closes the front window."));
    var history = h("div", Object.assign({ class: "about-history stg", style: "--i:2" }, isPhone ? {} : { tabindex: "0", role: "region", "aria-label": "Jobs, open source and awards" }),
      h("h3", { text: "Jobs" }), h("ul", null, A.jobs.map(aboutRow)),
      h("h3", { text: "Open source" }), h("ul", null, A.openSource.map(aboutRow)),
      h("h3", { text: "Awards" }), h("ul", null, A.awards.map(aboutRow)));
    var grid = h("div", { class: "about" }, intro, history);
    if (!isPhone) {
      // While the pane can still scroll, a fade at its foot says there is more below.
      var fade = h("div", { class: "about-fade", "aria-hidden": "true" });
      var more = function () { fade.toggleAttribute("data-more", history.scrollTop + history.clientHeight < history.scrollHeight - 1); };
      history.addEventListener("scroll", more, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(more).observe(history);
      grid.append(fade);
    }
    return { el: isPhone ? h("div", null, grid) : h("div", { class: "win-body" }, grid), title: "About this developer", w: 860, h: 860, tools: [], cls: "slim" };
  }

  /* Scroll the About window or sheet just far enough to show one job or award row (search results land here). */
  function revealAboutRow(title) {
    var rec = OS.isPhone() ? OS.SHEETS.filter(function (s) { return s.key === "about" && !s.closing; })[0] : OS.WM.wins.get("about");
    if (!rec) return;
    var li = Array.prototype.filter.call(rec.el.querySelectorAll("li[data-row]"), function (x) { return x.getAttribute("data-row") === title; })[0];
    if (!li) return;
    // Both scrollers are positioned, so offsetTop sums give layout positions that a running open animation cannot skew.
    var scroller = OS.isPhone() ? rec.el.querySelector(".sheet-body") : rec.el.querySelector(".about-history");
    var top = 0, n = li;
    while (n && n !== scroller) { top += n.offsetTop; n = n.offsetParent; }
    if (n !== scroller) return;
    var bottom = top + li.offsetHeight, pad = 16;
    if (top < scroller.scrollTop) scroller.scrollTop = Math.max(0, top - pad);
    else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight + pad;
  }

  OS.revealAboutRow = revealAboutRow;
  OS.appIcon = appIcon;
  OS.projIcon = projIcon;
  OS.sysIcon = sysIcon;
  OS.viewProject = viewProject;
  OS.viewVideo = viewVideo;
  OS.viewAbout = viewAbout;
})();
