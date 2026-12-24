(function () {
  var c = document.getElementById("bannerCarousel");
  if (c) {
    var s = c.querySelectorAll(".banner-slide");
    var d = c.querySelectorAll(".banner-dot");
    var i = 0;
    var timer = null;
    var delay = parseInt(c.getAttribute("data-interval"), 10);
    if (!delay || delay < 1000) delay = 3000;

    function show(k) {
      if (!s.length) return;
      var next = ((k % s.length) + s.length) % s.length;
      for (var x = 0; x < s.length; x++) {
        if (x === next) s[x].classList.add("is-active");
        else s[x].classList.remove("is-active");
      }
      for (var y = 0; y < d.length; y++) {
        if (y === next) d[y].classList.add("is-active");
        else d[y].classList.remove("is-active");
      }
      i = next;
    }

    function stop() {
      if (timer) { clearTimeout(timer); timer = null; }
    }

    function schedule() {
      stop();
      timer = setTimeout(function () {
        show(i + 1);
        schedule();
      }, delay);
    }

    for (var k = 0; k < d.length; k++) {
      (function (idx) {
        d[idx].addEventListener("click", function () { show(idx); schedule(); });
      })(k);
    }

    c.addEventListener("mouseenter", stop);
    c.addEventListener("mouseleave", schedule);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else schedule();
    });

    show(0);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { c.classList.add("is-animating"); });
    });
    if (s.length > 1) schedule();
  }
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();

/* conversion tracking: calls, emails, WhatsApp, inquiry form */
(function () {
  function track(name, params) {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, Object.assign({ transport_type: "beacon" }, params || {}));
      }
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var el = e.target;
    while (el && el !== document.body && el.tagName !== "A") el = el.parentElement;
    if (!el || el.tagName !== "A") return;
    var href = el.getAttribute("href") || "";
    var source = el.getAttribute("data-quote-source");
    if (source) track("quote_click", { quote_source: source });
    if (/^tel:/i.test(href)) track("click_to_call", { link_url: href });
    else if (/^mailto:/i.test(href)) track("email_click", { link_url: href });
    else if (/(?:wa\.me|api\.whatsapp\.com)/i.test(href)) track("whatsapp_click", { link_url: href });
  }, true);
  var form = document.querySelector("form[data-inquiry]");
  if (!form) return;

  var button = form.querySelector('button[type="submit"]');
  var sent = document.getElementById("formSent");
  var error = document.getElementById("formError");
  var pendingKey = "xyh.nativeInquiryAt";
  var busy = false;
  var useNative = !window.fetch || !window.FormData || !window.FormData.prototype.forEach;

  function record(name, method) {
    track(name, { form_id: form.id, submission_method: method });
  }

  function confirmReceipt(method) {
    form.hidden = true;
    form.style.display = "none";
    sent.style.display = "block";
    record("generate_lead", method);
    sent.focus();
  }

  // The standard form redirects back with sent=1. Consume a fresh, same-tab
  // submission marker once so a bookmarked URL or a reload cannot count a lead.
  var pendingAt = 0;
  try {
    pendingAt = Number(sessionStorage.getItem(pendingKey));
    sessionStorage.removeItem(pendingKey);
  } catch (e) { /* Storage is optional. Never store inquiry fields. */ }
  var age = Date.now() - pendingAt;
  if (age >= 0 && age < 15 * 60 * 1000 && /[?&]sent=1(&|$)/.test(location.search)) {
    confirmReceipt("native");
    return;
  }

  function showError(message, offerNative) {
    record("inquiry_error", "json");
    busy = false;
    button.disabled = false;
    useNative = offerNative;
    button.textContent = offerNative ? "Resend via standard form" : "Send inquiry";
    error.querySelector("span").textContent = message;
    error.hidden = false;
  }

  form.addEventListener("submit", function (event) {
    if (busy || form.hidden) {
      event.preventDefault();
      return;
    }
    busy = true;
    error.hidden = true;
    record("inquiry_attempt", useNative ? "native" : "json");
    if (useNative) {
      try { sessionStorage.setItem(pendingKey, String(Date.now())); } catch (e) {}
      return;
    }

    event.preventDefault();
    button.disabled = true;
    button.textContent = "Sending...";
    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    var controller = window.AbortController ? new AbortController() : null;
    var timer = controller && setTimeout(function () { controller.abort(); }, 30000);
    fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      if (!response.ok) return null;
      return response.json();
    }).then(function (result) {
      clearTimeout(timer);
      if (result && (result.success === true || result.success === "true")) {
        confirmReceipt("json");
      } else {
        showError("Your inquiry was not accepted. Please check your details and try again.", false);
      }
    }, function () {
      clearTimeout(timer);
      // A lost response can follow a successful POST. Never replay it automatically.
      showError("We could not confirm delivery. You can resend using the standard form below.", true);
    });
  });

  window.addEventListener("pageshow", function (event) {
    if (event.persisted && useNative) busy = false;
  });
})();

/* datasheet downloads */
(function () {
  document.addEventListener("click", function (e) {
    var a = e.target;
    while (a && a !== document.body && a.tagName !== "A") a = a.parentElement;
    if (!a || a.tagName !== "A") return;
    var href = a.getAttribute("href") || "";
    if (/\.pdf(\?|$)/i.test(href) && typeof window.gtag === "function") {
      window.gtag("event", "datasheet_download", { file: href, transport_type: "beacon" });
    }
  }, true);
})();
