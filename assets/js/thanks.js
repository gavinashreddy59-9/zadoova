/* Zadoova thank-you page: turns the order this browser tab just sent (saved by order.js)
   into an order confirmation the customer can keep or save as a PDF. */
(function () {
  "use strict";

  var raw = null;
  try { raw = sessionStorage.getItem("zadoova-order"); } catch (e) {}
  if (!raw) return;
  var o;
  try { o = JSON.parse(raw); } catch (e) { return; }
  if (!o || !(o.Package || o.Service)) return;

  var $ = function (id) { return document.getElementById(id); };
  var set = function (id, text) { var el = $(id); if (el) el.textContent = text || ""; };

  // "₹2,999", "₹4,999 / month" or a word like "On quote"
  function money(el, price) {
    el.textContent = "";
    var m = /^₹\s?([0-9,]+)\s*(.*)$/.exec(String(price || "").trim());
    if (!m) { el.textContent = price || "Confirmed on WhatsApp"; el.classList.add("quote"); return; }
    var cur = document.createElement("span"); cur.className = "cur"; cur.textContent = "₹";
    el.appendChild(cur);
    el.appendChild(document.createTextNode(m[1]));
    if (m[2]) { var u = document.createElement("span"); u.className = "unit"; u.textContent = " " + m[2]; el.appendChild(u); }
  }

  var sent = o.Sent ? new Date(o.Sent) : new Date();
  if (isNaN(sent)) sent = new Date();
  var ref = o["Order number"] || "";

  set("rc-ref", ref ? "No. " + ref : "");
  set("rc-date", sent.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) + ", " +
    sent.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }));
  set("rc-pkg", o.Package || o.Service);
  set("rc-svc", [o.Service, o["Rate card"] ? o["Rate card"] + " rate card" : ""].filter(Boolean).join(", "));
  money($("rc-price"), o.Price);
  money($("rc-total"), o.Price);

  set("rc-name", o.Name);
  set("rc-wa", o.WhatsApp ? "WhatsApp " + o.WhatsApp : "");
  set("rc-mail", o.Email);

  var web = /website|store/i.test(o.Service || "");
  var monthly = /monthly/i.test(o.Service || "");
  var launch = /launch/i.test(o.Service || "");
  if (o.Deadline) {
    var d = new Date(o.Deadline + "T00:00");
    set("rc-when", isNaN(d) ? o.Deadline : "By " + d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
  } else {
    set("rc-when", web ? "Within 1 week" : launch ? "Around your opening date" : monthly ? "Through the month" : "Within 24 hours");
  }
  set("rc-rule", web ? "Counted from when we have your content and brief."
    : launch ? "We plan the designs, shoot and posting dates with you on WhatsApp."
    : monthly ? "First reels within 24 hours of each shoot. We agree the shoot dates with you on WhatsApp."
    : "Counted from when we have your footage and brief.");

  if (o.Brief) set("rc-brief", o.Brief); else $("rc-brief-wrap").hidden = true;
  if (o.Link) {
    var a = $("rc-link");
    a.textContent = o.Link;
    if (/^https?:\/\//i.test(o.Link)) a.href = o.Link; else a.removeAttribute("target");
  } else {
    $("rc-link-wrap").hidden = true;
  }

  var lead = document.querySelector(".page-head .lead");
  if (lead) lead.textContent = "Your brief is with us. Here is your order confirmation, and what happens next.";
  $("ty-plain").hidden = true;
  $("ty-receipt").hidden = false;

  // the saved PDF is named after the order
  var title = document.title;
  $("rc-print").addEventListener("click", function () {
    document.title = "Zadoova order" + (ref ? " " + ref : "");
    window.print();
  });
  window.addEventListener("afterprint", function () { document.title = title; });
})();
