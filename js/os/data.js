/* v2 desktop: data model over window.PROJECTS. */
(function () {
  "use strict";
  var OS = window.OS;

  var CONTACT = [
    { t: "Email", href: "mailto:sainadthpagadala@gmail.com", k: "sainadthpagadala@gmail.com" },
    { t: "GitHub", href: "https://github.com/sainadth", k: "sainadth" },
    { t: "LinkedIn", href: "https://www.linkedin.com/in/pagadala-sainadth/", k: "pagadala-sainadth" },
    { t: "LeetCode", href: "https://leetcode.com/u/sainadth/", k: "sainadth" }
  ];

  /* Glyphs for system apps. Project glyphs come from content/projects.js. */
  var GLYPH = {
    about: '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="16.2" text-anchor="middle" font-family="-apple-system,system-ui,Inter,sans-serif" font-size="10.5" font-weight="700" fill="#f6c79a">SP</text></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M15 15l5 5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="#fff"/><path d="M4 7l8 6 8-6" fill="none" stroke="#0a62cf" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="5.5" r="2.3" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="7" cy="18.5" r="2.3" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="17" cy="8.5" r="2.3" fill="none" stroke="#fff" stroke-width="1.9"/><path d="M7 7.8v8.4M17 10.8c0 3.6-4 3.4-8.4 6.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>',
  };

  /* Projects: metadata from content/projects.js. */
  var PROJECTS = window.PROJECTS || [];
  PROJECTS.forEach(function (p) { GLYPH[p.id] = p.glyph; });
  var projById = new Map(PROJECTS.map(function (p) { return [p.id, p]; }));

  var SYS = {
    about: { name: "About this developer", c1: "#2c5672", c2: "#0f2232" },
    search: { name: "Search", c1: "#8a8a92", c2: "#3c3c42" },
    mail: { name: "Email", c1: "#5aa9ff", c2: "#0a62cf" }
  };

  OS.CONTACT = CONTACT;
  OS.GLYPH = GLYPH;
  OS.PROJECTS = PROJECTS;
  OS.projById = projById;
  OS.SYS = SYS;
})();
