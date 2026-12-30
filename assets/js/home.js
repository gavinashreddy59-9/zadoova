/* Zadoova home, glass version. Everything here is extra: with no script the page is complete and readable. */
(function () {
  "use strict";
  var D = document, W = window, root = D.documentElement;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var calm = W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = W.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var G = W.gsap, ST = W.ScrollTrigger;
  root.classList.add("js");

  /* dock and phone menu */
  var dock = $("#dock"), menu = $("#menu");
  function closeMenu() { dock.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
  menu.addEventListener("click", function () { var o = dock.classList.toggle("open"); menu.setAttribute("aria-expanded", o ? "true" : "false"); });
  $$("#nav a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  D.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* split headings into words so they can rise one by one */
  $$("[data-split]").forEach(function (el) {
    var kids = Array.prototype.slice.call(el.childNodes); el.textContent = "";
    el.setAttribute("aria-label", kids.map(function (k) { return k.textContent; }).join("").trim());
    kids.forEach(function (k) {
      if (k.nodeType !== 3) { var last = el.lastElementChild; if (last && last.firstElementChild) last.firstElementChild.appendChild(k); else el.appendChild(k); return; }
      k.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.appendChild(D.createTextNode(" ")); return; }
        var w = D.createElement("span"), i = D.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true"); i.textContent = part; w.appendChild(i); el.appendChild(w);
      });
    });
  });

  /* the living light: a small WebGL picture stretched over the page */
  (function () {
    var cv = $("#light"); if (!cv) return;
    var gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}");
    var fs = sh(gl.FRAGMENT_SHADER, [
      "precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;",
      "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
      "float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}",
      "void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;vec2 q=uv*1.15+vec2(t*.018,-s*.35);",
      "float w=fbm(q+vec2(fbm(q*1.6+t*.045),fbm(q*1.3-t*.035))*1.25);",
      "float g=smoothstep(.36,.9,w);",
      "vec3 ink=vec3(.027,.039,.055),blue=vec3(.07,.19,.44),sea=vec3(.04,.42,.40),warm=vec3(.95,.45,.25);",
      "float k=smoothstep(.34,.66,fbm(q*.6+vec2(4.1,-t*.02)));vec3 col=mix(blue,sea,k);",
      "vec3 c=ink+col*g*.46+sea*pow(g,3.6)*.1;",
      "float d=length(uv-m);c+=warm*.035*exp(-d*d*5.);",
      "c*=1.-.42*dot(uv,uv)*.55;gl_FragColor=vec4(c,1.);}"].join(""));
    if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uM = gl.getUniformLocation(pr, "m"), uS = gl.getUniformLocation(pr, "s");
    var mx = 0.4, my = 0.2, cx = 0.4, cy = 0.2, last = 0;
    function size() { var k = W.innerWidth < 760 ? 0.34 : 0.42; cv.width = Math.max(2, Math.round(W.innerWidth * k)); cv.height = Math.max(2, Math.round(W.innerHeight * k)); gl.viewport(0, 0, cv.width, cv.height); }
    size(); W.addEventListener("resize", size);
    W.addEventListener("pointermove", function (e) { mx = (e.clientX - W.innerWidth / 2) / W.innerHeight; my = -(e.clientY - W.innerHeight / 2) / W.innerHeight; }, { passive: true });
    function frame(now) {
      if (!D.hidden && now - last > 30) {
        last = now; cx += (mx - cx) * 0.05; cy += (my - cy) * 0.05;
        gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, now / 1000 + 20); gl.uniform2f(uM, cx, cy); gl.uniform1f(uS, W.scrollY / Math.max(1, W.innerHeight) * 0.25);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!calm) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* hero stage follows the pointer and the scroll; values ease toward the target every frame */
  (function () {
    var stage = $("#stage"); if (!stage || calm) return;
    var tx = 0, ty = 0, x = 0, y = 0, sy = 0, small = false;
    W.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; tx = (e.clientX / W.innerWidth - 0.5) * 2; ty = (e.clientY / W.innerHeight - 0.5) * 2; }, { passive: true });
    function tick() {
      x += (tx - x) * 0.07; y += (ty - y) * 0.07; sy += (Math.min(W.scrollY, 900) - sy) * 0.12;
      stage.style.setProperty("--tx", (x * 7).toFixed(2) + "deg"); stage.style.setProperty("--ty", (-y * 5).toFixed(2) + "deg");
      stage.style.setProperty("--px", (x * 14).toFixed(2)); stage.style.setProperty("--py", (y * 10).toFixed(2)); stage.style.setProperty("--sy", (-sy * 0.07).toFixed(2));
      var s = W.scrollY > 40; if (s !== small) { small = s; dock.classList.toggle("small", s); }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();
  if (calm) W.addEventListener("scroll", function () { dock.classList.toggle("small", W.scrollY > 40); }, { passive: true });

  /* glass catches the light under the pointer */
  if (fine) {
    D.addEventListener("pointermove", function (e) {
      var g = e.target.closest && e.target.closest(".glass"); if (!g) return;
      var r = g.getBoundingClientRect(); g.style.setProperty("--mx", (e.clientX - r.left) + "px"); g.style.setProperty("--my", (e.clientY - r.top) + "px"); g.style.setProperty("--lit", "1");
    }, { passive: true });
    D.addEventListener("pointerout", function (e) { var g = e.target.closest && e.target.closest(".glass"); if (g && !g.contains(e.relatedTarget)) g.style.setProperty("--lit", "0"); }, { passive: true });
    /* buttons lean toward the pointer */
    $$(".mag").forEach(function (m) {
      m.addEventListener("pointermove", function (e) { var r = m.getBoundingClientRect(); m.style.translate = ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px " + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px"; });
      m.addEventListener("pointerleave", function () { m.style.transition = "translate .6s cubic-bezier(.16,1,.3,1), scale .12s ease-out, box-shadow .3s ease, border-color .3s ease"; m.style.translate = "0px 0px"; });
      m.addEventListener("pointerenter", function () { m.style.transition = "translate .12s ease-out, scale .12s ease-out, box-shadow .3s ease, border-color .3s ease"; });
    });
  }

  /* section names decode into place */
  function decode(el) {
    var txt = el.dataset.txt || (el.dataset.txt = el.textContent), set = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/<>[]", n = 0, total = 22;
    var id = setInterval(function () {
      n++; var out = "";
      for (var i = 0; i < txt.length; i++) out += (txt[i] === " " || i < (n / total) * txt.length) ? txt[i] : set[Math.floor(Math.random() * set.length)];
      el.textContent = out; if (n >= total) { clearInterval(id); el.textContent = txt; }
    }, 34);
  }

  /* videos load and play only while on screen */
  if ("IntersectionObserver" in W) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else if (v.src) v.pause(); });
    }, { rootMargin: "200px 0px" });
    $$("video[data-src]").forEach(function (v) { vio.observe(v); });
    var dio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { dio.unobserve(e.target); if (!calm) decode(e.target); } }); }, { threshold: 0.6 });
    $$("[data-decode]").forEach(function (el) { dio.observe(el); });
  }

  /* film slots: a slot with data-film="name" plays assets/video/name.mp4; an empty one stays as a marked blank */
  $$(".slot").forEach(function (s, i) {
    s.style.setProperty("--i", i); var name = s.dataset.film; if (!name) return;
    var f = $(".frame", s), v = D.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none"; v.poster = "assets/video/" + name + ".jpg"; v.dataset.src = "assets/video/" + name + ".mp4";
    f.textContent = ""; f.appendChild(v); var soon = $(".soon", s); if (soon) soon.remove(); if (vio) vio.observe(v);
  });

  /* the clinic sample: a small phone app in three languages. Sukh Clinic is made up and nothing here is sent anywhere. */
  var CLINIC = {
    en: { loc: "en-IN", name: "Sukh Clinic", place: "Kothrud, Pune", open: "Open now", closes: "Closes at 9 pm", call: "Call", map: "Directions", title: "Rate list", all: "All", catc: "Consultation", catt: "Tests and care",
      book: "Book a visit", foot: "Rates include all charges.", pickday: "Pick a day", picktime: "Pick a time", confirm: "Confirm", done: "Visit booked", donenote: "This is a sample. Nothing was sent.", close: "Close",
      hours: "Timings", d1: "Monday to Saturday", h1: "9 am to 9 pm", d2: "Sunday", h2: "9 am to 1 pm", today: "Today", tomorrow: "Tomorrow", none: "Nothing in this list", sample: "Sample only", am: function (t) { return t + " am"; }, pm: function (t) { return t + " pm"; },
      rows: [["Doctor consultation", "500", "c"], ["Follow-up visit", "300", "c"], ["ECG", "400", "t"], ["Blood sugar test", "100", "t"], ["Dressing", "200", "t"], ["Chest X-ray", "450", "t"]] },
    mr: { loc: "mr-IN", name: "सुख क्लिनिक", place: "कोथरूड, पुणे", open: "आता सुरू", closes: "रात्री ९ वाजता बंद", call: "कॉल", map: "मार्ग", title: "दरपत्रक", all: "सर्व", catc: "सल्ला", catt: "तपासण्या व उपचार",
      book: "भेटीची वेळ घ्या", foot: "दरांमध्ये सर्व शुल्क समाविष्ट आहेत.", pickday: "दिवस निवडा", picktime: "वेळ निवडा", confirm: "नक्की करा", done: "भेटीची वेळ ठरली", donenote: "हा नमुना आहे. काहीही पाठवले नाही.", close: "बंद करा",
      hours: "वेळा", d1: "सोमवार ते शनिवार", h1: "सकाळी ९ ते रात्री ९", d2: "रविवार", h2: "सकाळी ९ ते दुपारी १", today: "आज", tomorrow: "उद्या", none: "या यादीत काही नाही", sample: "फक्त नमुना", am: function (t) { return "सकाळी " + t; }, pm: function (t) { return "संध्याकाळी " + t; },
      rows: [["डॉक्टरांचा सल्ला", "५००", "c"], ["पुन्हा तपासणी", "३००", "c"], ["ईसीजी", "४००", "t"], ["रक्तातील साखर तपासणी", "१००", "t"], ["ड्रेसिंग", "२००", "t"], ["छातीचा एक्स-रे", "४५०", "t"]] },
    hi: { loc: "hi-IN", name: "सुख क्लिनिक", place: "कोथरूड, पुणे", open: "अभी खुला है", closes: "रात 9 बजे बंद", call: "कॉल", map: "रास्ता", title: "दर सूची", all: "सभी", catc: "परामर्श", catt: "जांच और देखभाल",
      book: "अपॉइंटमेंट बुक करें", foot: "दरों में सभी शुल्क शामिल हैं।", pickday: "दिन चुनें", picktime: "समय चुनें", confirm: "पक्का करें", done: "अपॉइंटमेंट बुक हो गया", donenote: "यह नमूना है। कुछ भी भेजा नहीं गया।", close: "बंद करें",
      hours: "समय", d1: "सोमवार से शनिवार", h1: "सुबह 9 से रात 9 बजे", d2: "रविवार", h2: "सुबह 9 से दोपहर 1 बजे", today: "आज", tomorrow: "कल", none: "इस सूची में कुछ नहीं", sample: "सिर्फ़ नमूना", am: function (t) { return "सुबह " + t; }, pm: function (t) { return "शाम " + t; },
      rows: [["डॉक्टर परामर्श", "500", "c"], ["दोबारा जांच", "300", "c"], ["ईसीजी", "400", "t"], ["ब्लड शुगर जांच", "100", "t"], ["ड्रेसिंग", "200", "t"], ["छाती का एक्स-रे", "450", "t"]] }
  };
  (function () {
    var clinic = $("#clinic"); if (!clinic) return;
    var ios = $("#cios"), rates = $("#rates"), main = $(".ios-main", clinic), cta = $(".cl-cta", clinic), sheet = $("#csheet"), form = $("#csform"), done = $("#csdone"), ok = $("#csok"), book = $("#cbook"),
      days = $("#csdays"), times = $("#cstimes"), when = $("#cswhen"), toast = $("#ctoast"), thumb = $(".seg-thumb", clinic);
    var SLOTS = [["10:00", "am"], ["10:30", "am"], ["11:00", "am"], ["5:30", "pm"], ["6:00", "pm"], ["6:30", "pm"]];
    var st = { lang: "en", cat: "all", day: 0, time: -1, open: false, booked: false }, toastT;
    function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function num(s) { return st.lang === "mr" ? String(s).replace(/\d/g, function (d) { return "०१२३४५६७८९"[d]; }) : String(s); }
    function fmt(d, o) { try { return new Intl.DateTimeFormat(CLINIC[st.lang].loc, o).format(d); } catch (e) { return new Intl.DateTimeFormat("en-IN", o).format(d); } }
    function dayAt(i) { var d = new Date(); d.setDate(d.getDate() + i); return d; }
    function dayName(i, long) { var c = CLINIC[st.lang]; return i === 0 ? c.today : i === 1 ? c.tomorrow : fmt(dayAt(i), long ? { weekday: "long", day: "numeric", month: "short" } : { weekday: "short" }); }
    function rows(move) {
      var c = CLINIC[st.lang], list = c.rows.filter(function (r) { return st.cat === "all" || r[2] === st.cat; });
      rates.textContent = "";
      if (!list.length) rates.appendChild(el("li", "none", c.none));
      list.forEach(function (r) { var li = el("li"); li.appendChild(el("span", "", r[0])); li.appendChild(el("b", "", "\u20B9" + r[1])); rates.appendChild(li); });
      if (move && G && !calm) G.from(rates.children, { y: 10, opacity: 0, duration: 0.4, stagger: 0.03, ease: "power3.out", overwrite: true });
    }
    function chips() {
      days.textContent = ""; times.textContent = "";
      for (var i = 0; i < 4; i++) { var b = el("button", i === st.day ? "on" : ""); b.type = "button"; b.dataset.day = i; b.setAttribute("aria-pressed", i === st.day ? "true" : "false"); b.appendChild(el("small", "", dayName(i))); b.appendChild(el("b", "", fmt(dayAt(i), { day: "numeric" }))); days.appendChild(b); }
      SLOTS.forEach(function (s, j) { var b = el("button", j === st.time ? "on" : "", num(s[0])); b.type = "button"; b.dataset.time = j; b.setAttribute("aria-pressed", j === st.time ? "true" : "false"); b.setAttribute("aria-label", CLINIC[st.lang][s[1]](num(s[0]))); times.appendChild(b); });
      ok.disabled = st.time < 0;
      if (st.booked) when.textContent = dayName(st.day, true) + ", " + CLINIC[st.lang][SLOTS[st.time][1]](num(SLOTS[st.time][0]));
    }
    function setLang(l, move) {
      st.lang = l; var c = CLINIC[l]; clinic.lang = l;
      $$("[data-k]", clinic).forEach(function (e) { if (typeof c[e.dataset.k] === "string") e.textContent = c[e.dataset.k]; });
      $$(".seg button", clinic).forEach(function (b, i) { var on = b.dataset.lang === l; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); if (on) thumb.style.setProperty("--i", i); });
      rows(move); chips();
    }
    function say(msg) { toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("show"); }, 1700); }
    function openSheet() { st.open = true; st.booked = false; st.time = -1; st.day = 0; form.hidden = false; done.hidden = true; chips(); sheet.inert = false; main.inert = true; cta.inert = true; ios.classList.add("sheet-open"); setTimeout(function () { var f = $("button", days); if (f && st.open) f.focus({ preventScroll: true }); }, 380); }
    function closeSheet() { if (!st.open) return; st.open = false; var back = sheet.contains(D.activeElement); ios.classList.remove("sheet-open"); sheet.inert = true; main.inert = false; cta.inert = false; if (back) book.focus({ preventScroll: true }); }
    $$(".seg button", clinic).forEach(function (b) { b.addEventListener("click", function () { setLang(b.dataset.lang, true); }); });
    $$("#cchips button", clinic).forEach(function (b) { b.addEventListener("click", function () { st.cat = b.dataset.cat; $$("#cchips button", clinic).forEach(function (o) { var on = o === b; o.classList.toggle("on", on); o.setAttribute("aria-pressed", on ? "true" : "false"); }); rows(true); }); });
    $$("[data-act]", clinic).forEach(function (b) { b.addEventListener("click", function () { say(CLINIC[st.lang].sample); }); });
    book.addEventListener("click", openSheet);
    $("#cscrim").addEventListener("click", closeSheet); $("#csclose").addEventListener("click", closeSheet);
    clinic.addEventListener("keydown", function (e) { if (e.key === "Escape" && st.open) { e.stopPropagation(); closeSheet(); } });
    days.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; st.day = Number(b.dataset.day); chips(); var f = $('[data-day="' + st.day + '"]', days); if (f) f.focus({ preventScroll: true }); });
    times.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; st.time = Number(b.dataset.time); chips(); var f = $('[data-time="' + st.time + '"]', times); if (f) f.focus({ preventScroll: true }); });
    ok.addEventListener("click", function () { if (st.time < 0) return; st.booked = true; chips(); form.hidden = true; done.hidden = false; $("#csclose").focus({ preventScroll: true }); });
    setLang("en");
  })();

  /* scroll motion */
  if (!G || !ST || calm) return;
  G.registerPlugin(ST);
  var EXPO = "expo.out";

  /* opening: the headline rises after the curtain lifts */
  var hw = $$(".hero h1 .w > span");
  G.from(hw, { yPercent: 115, duration: 1.15, ease: EXPO, stagger: 0.055, delay: 0.95 });
  G.from(".hero .lede, .hero .row", { y: 26, opacity: 0, duration: 1, ease: EXPO, stagger: 0.1, delay: 1.35 });
  G.from(".dev", { "--in": 120, opacity: 0, duration: 1.5, ease: EXPO, stagger: 0.14, delay: 1.05 });
  G.from(dock, { yPercent: -160, duration: 1, ease: EXPO, delay: 1.1 });

  /* headings and their text */
  $$(".sec-head, .split-copy, .contact-in").forEach(function (box) {
    var words = $$("h2 .w > span", box), rest = $$(".chip, p, .btn, .plist:not(.panel), .row", box).filter(function (el) { return el.parentNode === box; });
    var tl = G.timeline({ scrollTrigger: { trigger: box, start: "top 82%", once: true } });
    if (words.length) tl.from(words, { yPercent: 115, duration: 1, ease: EXPO, stagger: 0.045 }, 0);
    if (rest.length) tl.from(rest, { y: 24, opacity: 0, duration: 0.9, ease: EXPO, stagger: 0.07 }, 0.15);
  });

  /* glass pieces materialise: blur and scale together */
  [".feats li", ".plist.panel", ".clinic-wrap .iphone", ".studio > *"].forEach(function (sel) {
    $$(sel).forEach(function (el, i) {
      G.from(el, { y: 46, opacity: 0, scale: 0.96, filter: "blur(14px)", duration: 1, ease: EXPO, delay: (i % 4) * 0.08, clearProps: "filter", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
  });

  /* the moving band speeds up with the scroll */
  (function () {
    var tr = $("#band"); if (!tr) return;
    var x = 0, lastY = W.scrollY, vel = 0, half = tr.scrollWidth / 2;
    W.addEventListener("resize", function () { half = tr.scrollWidth / 2; });
    G.ticker.add(function () {
      var yy = W.scrollY, dv = yy - lastY; lastY = yy; vel += (dv - vel) * 0.12;
      x -= 0.9 + Math.abs(vel) * 0.55; if (x <= -half) x += half;
      tr.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0) skewX(" + Math.max(-9, Math.min(9, -vel * 0.18)).toFixed(2) + "deg)";
    });
  })();

  /* films: on a wide screen the row is pinned and the page scroll moves it sideways */
  var mm = G.matchMedia();
  mm.add("(min-width: 981px)", function () {
    var wrap = $("#railwrap"), rail = $("#rail"); wrap.style.overflow = "visible";
    var dist = function () { return Math.max(0, rail.scrollWidth - W.innerWidth); };
    var slots = $$(".slot", rail);
    var tw = G.to(rail, { x: function () { return -dist(); }, ease: "none", scrollTrigger: { trigger: wrap, start: "center center", end: function () { return "+=" + dist(); }, pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1 } });
    slots.forEach(function (s, i) { G.from(s, { rotateY: 28, z: -160, opacity: 0.35, ease: "none", scrollTrigger: { trigger: s, containerAnimation: tw, start: "left 96%", end: "left 62%", scrub: true } }); });
    return function () { wrap.style.overflow = ""; };
  });
  mm.add("(max-width: 980px)", function () {
    $$(".slot").forEach(function (s, i) { G.from(s, { y: 50, opacity: 0, scale: 0.95, duration: 1, ease: EXPO, delay: Math.min(i, 2) * 0.08, scrollTrigger: { trigger: s, start: "top 92%", once: true } }); });
  });

  /* glass windows rise from lying back to flat */
  [["#scene-site", "#win-site", 0], ["#scene-soft", "#win-soft", -9]].forEach(function (a) {
    var sc = $(a[0]), win = $(a[1]); if (!sc || !win) return;
    G.fromTo(win, { rotateX: 38, rotateY: a[2], scale: 0.8, y: 70, opacity: 0.55 }, { rotateX: 0, rotateY: 0, scale: 1, y: 0, opacity: 1, ease: "none", scrollTrigger: { trigger: sc, start: "top 96%", end: "top 20%", scrub: 0.7 } });
    G.fromTo($(".halo", sc), { scale: 0.5, opacity: 0.2 }, { scale: 1.12, opacity: 1, ease: "none", scrollTrigger: { trigger: sc, start: "top 96%", end: "center 45%", scrub: 0.7 } });
  });
  $$(".tag").forEach(function (t) { G.fromTo(t, { y: -Number(t.dataset.speed) }, { y: Number(t.dataset.speed), ease: "none", scrollTrigger: { trigger: "#scene-soft", start: "top bottom", end: "bottom top", scrub: 0.9 } }); });

  $$("#steps li").forEach(function (li, i) { G.from(li, { y: 30, opacity: 0, duration: 0.9, ease: EXPO, scrollTrigger: { trigger: li, start: "top 92%", once: true } }); });
  /* the step you are reading lights up */
  $$("#steps li").forEach(function (li) { ST.create({ trigger: li, start: "top 64%", end: "bottom 64%", toggleClass: "on" }); });

  /* the last block grows as it arrives */
  G.fromTo(".contact-in", { scale: 0.9, borderRadius: 90 }, { scale: 1, borderRadius: 56, ease: "none", scrollTrigger: { trigger: ".contact", start: "top 95%", end: "top 35%", scrub: 0.6 } });

  W.addEventListener("load", function () { ST.refresh(); });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { ST.refresh(); });
})();
