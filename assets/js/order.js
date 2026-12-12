/* Zadoova order form: fills services and packages from data/prices.json, pre-selects from the link
   (order.html?card=basic&service=editing&package=...), keeps a live summary, checks the fields,
   then lets the browser post the form to Netlify Forms as a normal HTML form. Netlify saves the order,
   emails it to the studio and opens thank-you.html, which shows the customer a copy of their order. */
(function () {
  "use strict";

  var D = document;
  var Z = window.Zadoova;
  var form = D.getElementById("order-form");
  if (!form || !Z) return;

  var $ = function (id) { return D.getElementById(id); };
  var els = {
    cards: form.querySelectorAll('input[name="Rate card"]'),
    service: $("f-service"),
    pkg: $("f-package"),
    price: $("f-price"),
    ref: $("f-ref"),
    pick: $("pick"),
    name: $("f-name"),
    whatsapp: $("f-whatsapp"),
    email: $("f-email"),
    deadline: $("f-deadline"),
    brief: $("f-brief"),
    link: $("f-link"),
    consent: $("f-consent"),
    submit: $("submit-btn"),
    status: $("form-status"),
    sumPrice: $("sum-price"),
    sumCard: $("sum-card"),
    sumService: $("sum-service"),
    sumPackage: $("sum-package"),
    sumBadge: $("sum-badge")
  };

  var data = null;
  var attempted = false;
  var NOT_YET = "Not chosen yet";

  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  els.deadline.min = today();

  function currentCard() {
    for (var i = 0; i < els.cards.length; i++) if (els.cards[i].checked) return els.cards[i].getAttribute("data-card");
    return "full";
  }
  function setCard(card) {
    els.cards.forEach(function (r) { r.checked = r.getAttribute("data-card") === card; });
  }
  function selectedKey() {
    var opt = els.service.options[els.service.selectedIndex];
    return opt ? opt.getAttribute("data-key") || "" : "";
  }
  function option(value, text, key) {
    var o = D.createElement("option");
    o.value = value;
    o.textContent = text;
    if (key) o.setAttribute("data-key", key);
    return o;
  }

  function fillServices(card, keepKey) {
    var services = data[card];
    els.service.innerHTML = "";
    els.service.appendChild(option("", "Choose a service"));
    Object.keys(services).forEach(function (key) {
      var label = Z.decode(services[key].label);
      els.service.appendChild(option(label, label, key));
    });
    if (keepKey && services[keepKey]) els.service.value = Z.decode(services[keepKey].label);
    fillPackages(card, selectedKey());
  }

  function fillPackages(card, key, keepName) {
    var svc = key && data[card][key];
    els.pkg.innerHTML = "";
    if (!svc) {
      els.pkg.appendChild(option("", "Choose a service first"));
      els.pkg.disabled = true;
      update();
      return;
    }
    els.pkg.disabled = false;
    els.pkg.appendChild(option("", "Choose a package"));
    svc.rows.forEach(function (r) {
      var name = Z.decode(r.name);
      els.pkg.appendChild(option(name, name + ", " + Z.priceText(r) + (r.recommended ? " (recommended)" : "")));
    });
    if (keepName && svc.rows.some(function (r) { return Z.decode(r.name) === keepName; })) els.pkg.value = keepName;
    update();
  }

  function currentRow() {
    var key = selectedKey();
    var svc = key && data[currentCard()][key];
    if (!svc || !els.pkg.value) return null;
    for (var i = 0; i < svc.rows.length; i++) if (Z.decode(svc.rows[i].name) === els.pkg.value) return { row: svc.rows[i], svc: svc };
    return null;
  }

  // the price under the package box, the hidden Price field and the summary card
  function update() {
    var hit = data && currentRow();
    var badge = hit ? '<span class="badge">' + Z.ICON.clock + "<span>" + Z.esc(Z.decode(hit.svc.badge)) + "</span></span>" : "";
    els.price.value = hit ? Z.priceText(hit.row) : "";
    els.pick.innerHTML = hit ? Z.priceHTML(hit.row) + badge : "";

    els.sumCard.textContent = Z.CARDS[currentCard()];
    els.sumService.textContent = els.service.value || NOT_YET;
    els.sumPackage.textContent = els.pkg.value || NOT_YET;
    if (hit) {
      els.sumPrice.className = "big";
      els.sumPrice.innerHTML = Z.priceHTML(hit.row);
      els.sumBadge.innerHTML = Z.ICON.clock + "<span>" + Z.esc(Z.decode(hit.svc.badge)) + "</span>";
      els.sumBadge.hidden = false;
    } else {
      els.sumPrice.className = "big empty";
      els.sumPrice.textContent = "Pick a package to see the price";
      els.sumBadge.hidden = true;
    }
  }

  /* ---------- checks ---------- */

  function isURL(v) {
    try {
      var u = new URL(v);
      return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.indexOf(".") > 0;
    } catch (e) { return false; }
  }

  function phoneOK(v) {
    var s = v.trim().replace(/[\s\-().]/g, "");
    if (/^(\+?91|0)?[6-9]\d{9}$/.test(s)) return true;   // Indian mobile, with or without +91
    return /^\+(?!91)\d{8,15}$/.test(s);                  // numbers from other countries, with their code
  }

  var checks = [
    { el: els.service, wrap: "w-service", ok: function () { return !!els.service.value; } },
    { el: els.pkg, wrap: "w-package", ok: function () { return !!els.pkg.value; } },
    { el: els.name, wrap: "w-name", ok: function () { return els.name.value.trim().length >= 2; } },
    { el: els.whatsapp, wrap: "w-whatsapp", ok: function () { return phoneOK(els.whatsapp.value); } },
    { el: els.email, wrap: "w-email", ok: function () { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(els.email.value.trim()); } },
    { el: els.deadline, wrap: "w-deadline", ok: function () { return !els.deadline.value || els.deadline.value >= today(); } },
    { el: els.brief, wrap: "w-brief", ok: function () { return els.brief.value.trim().length >= 10; } },
    { el: els.link, wrap: "w-link", ok: function () { var v = els.link.value.trim(); return !v || isURL(v); } },
    { el: els.consent, wrap: "w-consent", ok: function () { return els.consent.checked; } }
  ];
  var linkCheck = checks[7];

  function show(check, ok) {
    $(check.wrap).classList.toggle("has-error", !ok);
    if (ok) check.el.removeAttribute("aria-invalid");
    else check.el.setAttribute("aria-invalid", "true");
  }

  function validate() {
    var first = null;
    checks.forEach(function (c) {
      var ok = c.ok();
      show(c, ok);
      if (!ok && !first) first = c;
    });
    return first;
  }

  checks.forEach(function (c) {
    var evt = c.el.tagName === "SELECT" || c.el.type === "checkbox" || c.el.type === "date" ? "change" : "input";
    c.el.addEventListener(evt, function () {
      if (attempted || $(c.wrap).classList.contains("has-error")) show(c, c.ok());
    });
    c.el.addEventListener("blur", function () {
      // only flag on leave when something was typed, so empty fields are not marked early
      var typed = c.el.type === "checkbox" ? false : String(c.el.value).trim() !== "";
      if (attempted || typed) show(c, c.ok());
    });
  });

  // "drive.google.com/abc" becomes "https://drive.google.com/abc"
  els.link.addEventListener("blur", function () {
    var v = els.link.value.trim();
    if (v && !/^[a-z][a-z0-9+.\-]*:\/\//i.test(v) && /^[^\s]+\.[^\s]{2,}/.test(v)) {
      els.link.value = "https://" + v;
      show(linkCheck, linkCheck.ok());
    }
  });

  form.addEventListener("submit", function (e) {
    attempted = true;
    if (form.dataset.sending) { e.preventDefault(); return; }
    var first = validate();
    if (first) {
      e.preventDefault();
      var count = form.querySelectorAll(".has-error").length;
      var msg = count === 1 ? "Please check the highlighted field." : "Please check the " + count + " highlighted fields.";
      els.status.textContent = msg;
      first.el.focus();
      return;
    }
    if (!data) {
      e.preventDefault();
      els.status.textContent = "The rate card did not load. Please refresh the page, or email avinashs29@zadoova.com.";
      return;
    }
    // final values, a copy for the thank-you page, then the order goes to Web3Forms, which emails it to the studio
    update();
    var sent = new Date();
    if (els.ref) els.ref.value = orderRef(sent);
    var subject = document.getElementById("f-subject");
    if (subject && els.ref) subject.value = "New order " + els.ref.value + " from zadoova.com";
    saveCopy(sent);
    els.status.textContent = "";
    form.dataset.sending = "1";
    els.submit.disabled = true;
    els.submit.textContent = "Sending your order...";
    if (!window.fetch || !window.FormData) return; // old browsers: plain form post, Web3Forms redirects to thank-you.html
    e.preventDefault();
    var body = {};
    new FormData(form).forEach(function (v, k) { body[k] = v; });
    fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.success) throw new Error("not sent");
      window.location.href = "thank-you.html";
    }).catch(function () {
      delete form.dataset.sending;
      els.submit.disabled = false;
      els.submit.textContent = "Send order";
      els.status.textContent = "Your order did not go through. Please try again, or email avinashs29@zadoova.com.";
    });
  });

  // an order number the customer and the studio both see: ZD-YYMMDD-XXXX (no 0/O or 1/I to misread)
  function orderRef(d) {
    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", tail = "";
    for (var i = 0; i < 4; i++) tail += abc.charAt(Math.floor(Math.random() * abc.length));
    return "ZD-" + String(d.getFullYear()).slice(2) + two(d.getMonth() + 1) + two(d.getDate()) + "-" + tail;
  }

  // the thank-you page reads this to show the customer what they sent (this browser tab only)
  function saveCopy(sent) {
    try {
      sessionStorage.setItem("zadoova-order", JSON.stringify({
        "Order number": els.ref ? els.ref.value : "",
        "Sent": sent.toISOString(),
        "Rate card": Z.CARDS[currentCard()],
        "Service": els.service.value,
        "Package": els.pkg.value,
        "Price": els.price.value,
        "Name": els.name.value.trim(),
        "WhatsApp": els.whatsapp.value.trim(),
        "Email": els.email.value.trim(),
        "Deadline": els.deadline.value,
        "Brief": els.brief.value.trim(),
        "Link": els.link.value.trim()
      }));
    } catch (e) { /* private mode or storage off: the order still goes through */ }
  }

  // coming back with the browser's back button
  window.addEventListener("pageshow", function () {
    delete form.dataset.sending;
    els.submit.disabled = false;
    els.submit.textContent = "Send order";
  });

  /* ---------- wire up once prices are in ---------- */

  Z.loadPrices().then(function (d) {
    if (!d || !d.full || !d.basic) {
      els.status.textContent = "The rate card did not load. Please refresh the page, or email avinashs29@zadoova.com.";
      return;
    }
    data = d;

    var q = new URLSearchParams(location.search);
    var card = q.get("card") === "basic" ? "basic" : "full";
    var key = q.get("service") || "";
    var pkg = q.get("package") || "";
    if (key && !data[card][key] && data.full[key]) card = "full"; // websites live on the Full kit only
    setCard(card);
    fillServices(card, key);
    if (key && data[card][key]) fillPackages(card, key, pkg);

    els.cards.forEach(function (r) {
      r.addEventListener("change", function () {
        var keep = selectedKey();
        var keepPkg = els.pkg.value;
        fillServices(currentCard(), keep);
        // keep the same package name if it exists on the other card too
        if (keep && data[currentCard()][keep]) fillPackages(currentCard(), keep, keepPkg);
        if (attempted) validate();
      });
    });
    els.service.addEventListener("change", function () { fillPackages(currentCard(), selectedKey()); });
    els.pkg.addEventListener("change", update);
  });
})();
