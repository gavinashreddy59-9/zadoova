/* Zadoova site script. No libraries.
   Top bar and phone menu, gentle entrances, the videos (play in view, one sound at a time), the price tabs,
   and the small price helpers the order form uses (window.Zadoova). */
(function () {
  "use strict";

  var D = document, W = window, H = D.documentElement;
  var Z = (W.Zadoova = W.Zadoova || {});
  var reduce = !!(W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---------- helpers shared with order.js ---------- */
  var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };
  Z.ICON = {
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    arrow: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
    check: svg('<path d="m5 13 4 4L19 7"/>')
  };
  function inlinePrices() {
    var el = D.getElementById("prices-data");
    if (!el) return null;
    try { var d = JSON.parse(el.textContent); return d && d.full ? d : null; } catch (e) { return null; }
  }
  var pricesPromise = null;
  Z.loadPrices = function () {
    if (pricesPromise) return pricesPromise;
    var local = inlinePrices();
    if (local || location.protocol === "file:" || !W.fetch) return (pricesPromise = Promise.resolve(local));
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 5000); });
    var req = fetch("data/prices.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
    pricesPromise = Promise.race([req, timeout]).then(function (d) { return d && d.full && d.basic ? d : null; });
    return pricesPromise;
  };
  Z.decode = function (s) {
    return String(s).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  };
  var esc = (Z.esc = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  });
  Z.isAmount = function (p) { return /^[0-9,]+$/.test(String(p)); };
  Z.priceText = function (row) { return Z.isAmount(row.price) ? "₹" + row.price + (row.unit ? " " + row.unit : "") : row.price; };
  Z.priceHTML = function (row) {
    if (!Z.isAmount(row.price)) return '<span class="amt quote">' + esc(row.price) + "</span>";
    return '<span class="amt"><span class="cur">₹</span>' + esc(row.price) + (row.unit ? '<span class="unit">' + esc(row.unit) + "</span>" : "") + "</span>";
  };
  Z.CARDS = { full: "Full kit", basic: "Basic" };

  /* ---------- top bar ---------- */
  var top = D.querySelector(".top");
  var onScroll = function () { if (top) top.classList.toggle("is-scrolled", W.scrollY > 6); };
  onScroll();
  W.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- phone menu ---------- */
  var menuBtn = D.querySelector(".menu-btn");
  var menu = D.getElementById("menu");
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    D.body.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) menu.removeAttribute("inert"); else menu.setAttribute("inert", "");
  }
  if (menuBtn && menu) {
    menu.setAttribute("inert", "");
    menuBtn.addEventListener("click", function () { setMenu(!D.body.classList.contains("menu-open")); });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && D.body.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); } });
    W.addEventListener("resize", function () { if (W.innerWidth > 1100 && D.body.classList.contains("menu-open")) setMenu(false); });
  }

  /* ---------- entrances: rise once, in reading order ---------- */
  var rvs = D.querySelectorAll(".rv");
  if (H.classList.contains("js-motion") && "IntersectionObserver" in W) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    var vh = W.innerHeight || 800;
    rvs.forEach(function (el) {
      // what is already on screen rises at once, the rest when it scrolls in
      if (el.getBoundingClientRect().top < vh * 0.94) el.classList.add("in");
      else io.observe(el);
    });
  } else {
    rvs.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- videos: play while on screen, muted until asked, one sound at a time ---------- */
  var vids = Array.prototype.slice.call(D.querySelectorAll("video[data-auto]"));
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (reduce) {
    vids.forEach(function (v) { v.controls = true; v.removeAttribute("autoplay"); });
  } else if ("IntersectionObserver" in W) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && en.intersectionRatio >= 0.35) {
          if (v.hasAttribute("data-restart") && v.paused) v.currentTime = 0; // show the opening again each time it comes into view
          play(v);
        }
        else if (!v.paused) v.pause();
      });
    }, { threshold: [0, 0.35] });
    vids.forEach(function (v) { vio.observe(v); });
  } else {
    vids.forEach(play);
  }
  var soundBtns = Array.prototype.slice.call(D.querySelectorAll("[data-sound]"));
  function paint(btn, on) {
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
  }
  soundBtns.forEach(function (btn) {
    var v = D.getElementById(btn.getAttribute("data-sound"));
    if (!v) return;
    paint(btn, false);
    btn.addEventListener("click", function () {
      var on = v.muted;
      soundBtns.forEach(function (b) {
        var o = D.getElementById(b.getAttribute("data-sound"));
        if (o && o !== v) { o.muted = true; paint(b, false); }
      });
      v.muted = !on;
      paint(btn, on);
      if (on) { if (v.ended || v.currentTime > v.duration - 0.3) v.currentTime = 0; play(v); }
    });
  });

  /* ---------- prices: Full kit or Basic, then one service at a time ---------- */
  var ui = D.querySelector("[data-prices]");
  if (ui) {
    var segs = ui.querySelectorAll("[data-card]");
    var chips = Array.prototype.slice.call(ui.querySelectorAll("[data-svc]"));
    var panels = ui.querySelectorAll("[data-panel]");
    var notes = ui.querySelectorAll("[data-card-note]");
    var state = { card: "full", svc: "editing" };
    var has = function (card, svc) { return !!ui.querySelector('[data-panel="' + card + ":" + svc + '"]'); };
    var show = function (animate) {
      if (!has(state.card, state.svc)) state.svc = "editing";
      segs.forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-card") === state.card ? "true" : "false"); });
      notes.forEach(function (n) { n.hidden = n.getAttribute("data-card-note") !== state.card; });
      chips.forEach(function (c) {
        var key = c.getAttribute("data-svc");
        c.hidden = !has(state.card, key);
        var on = key === state.svc;
        c.setAttribute("aria-selected", on ? "true" : "false");
        c.tabIndex = on ? 0 : -1;
        c.setAttribute("aria-controls", "panel-" + state.card + "-" + key);
      });
      panels.forEach(function (p) {
        var on = p.getAttribute("data-panel") === state.card + ":" + state.svc;
        p.hidden = !on;
        if (on && animate) { p.classList.remove("enter"); void p.offsetWidth; p.classList.add("enter"); }
      });
    };
    segs.forEach(function (b) { b.addEventListener("click", function () { state.card = b.getAttribute("data-card"); show(true); }); });
    chips.forEach(function (c) {
      c.addEventListener("click", function () { state.svc = c.getAttribute("data-svc"); show(true); });
      c.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var vis = chips.filter(function (x) { return !x.hidden; });
        var i = vis.indexOf(c) + (e.key === "ArrowRight" ? 1 : -1);
        var next = vis[(i + vis.length) % vis.length];
        state.svc = next.getAttribute("data-svc"); show(true); next.focus();
        e.preventDefault();
      });
    });
    D.querySelectorAll("[data-go-svc]").forEach(function (a) {
      a.addEventListener("click", function () {
        state.card = a.getAttribute("data-go-card") || "full"; state.svc = a.getAttribute("data-go-svc"); show(false);
      });
    });
    show(false);
  }
})();
