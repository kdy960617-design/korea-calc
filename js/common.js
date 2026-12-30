/* KoreaCalc — shared helpers: formatting, FX, share params, toast */
(function () {
  "use strict";
  var DATA = window.KC_DATA;
  var KC = (window.KC = window.KC || {});

  /* ---------- Number & currency formatting ---------- */
  KC.fmtKRW = function (n) {
    var v = Math.round(Number(n) || 0);
    var sign = v < 0 ? "-" : "";
    return sign + "₩" + Math.abs(v).toLocaleString("en-US");
  };
  KC.fmtNum = function (n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US");
  };
  KC.fmtUSD = function (krw) {
    var v = krw * FX().rates.USD;
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: v >= 1000 ? 0 : 2, maximumFractionDigits: v >= 1000 ? 0 : 2 });
  };
  KC.fmtJPY = function (krw) {
    var v = Math.round(krw * FX().rates.JPY);
    return "¥" + v.toLocaleString("en-US");
  };
  KC.fmtEUR = function (krw) {
    var v = krw * FX().rates.EUR;
    return "€" + v.toLocaleString("en-US", { minimumFractionDigits: v >= 1000 ? 0 : 2, maximumFractionDigits: v >= 1000 ? 0 : 2 });
  };

  /* ---------- FX (live rates with 12h cache, static fallback) ---------- */
  var fxState = {
    rates: DATA.fxFallback.rates,
    updated: DATA.fxFallback.updated,
    updatedLabel: DATA.fxFallback.updatedLabel,
    live: false
  };
  function FX() { return fxState; }
  KC.fx = FX;

  function readCache() {
    try {
      var raw = localStorage.getItem("koreacalc_fx_v1");
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (c && c.rates && c.rates.USD && (Date.now() - c.fetchedAt) < 12 * 3600 * 1000) return c;
    } catch (e) { /* storage blocked or corrupt */ }
    return null;
  }
  function applyFx(data, updatedIso) {
    if (!data || !data.USD) return;
    fxState.rates = data;
    fxState.live = true;
    if (updatedIso) {
      var d = new Date(updatedIso);
      if (!isNaN(d.getTime())) {
        fxState.updated = d.toISOString().slice(0, 10);
        fxState.updatedLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
      }
    }
    document.querySelectorAll("[data-fx-note]").forEach(function (el) { el.textContent = KC.fxNote(); });
    document.dispatchEvent(new CustomEvent("kc:fx"));
  }
  KC.fxNote = function () {
    var r = fxState.rates;
    return "Reference rates (" + fxState.updatedLabel + "): ₩1,000 ≈ " + KC.fmtUSD(1000) + " · " + KC.fmtJPY(1000) + " · " + KC.fmtEUR(1000);
  };
  KC.initFx = function () {
    var cached = readCache();
    if (cached) applyFx(cached.rates, cached.updated);
    document.querySelectorAll("[data-fx-note]").forEach(function (el) { el.textContent = KC.fxNote(); });
    if (cached) return; // fresh enough; no network call needed
    if (typeof fetch !== "function") return;
    fetch("https://open.er-api.com/v6/latest/KRW")
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (j) {
        if (!j || j.result !== "success" || !j.rates) return;
        var rates = {};
        ["USD", "JPY", "EUR", "GBP", "CNY", "TWD", "SGD", "HKD", "CAD", "AUD"].forEach(function (k) {
          if (typeof j.rates[k] === "number") rates[k] = j.rates[k];
        });
        if (!rates.USD) return;
        applyFx(rates, j.time_last_update_utc);
        try { localStorage.setItem("koreacalc_fx_v1", JSON.stringify({ rates: rates, updated: j.time_last_update_utc, fetchedAt: Date.now() })); } catch (e) {}
      })
      .catch(function () { /* keep fallback rates */ });
  };

  /* ---------- URL params + share ---------- */
  KC.params = function () { return new URLSearchParams(window.location.search); };
  KC.writeParams = function (obj) {
    var p = new URLSearchParams();
    Object.keys(obj).forEach(function (k) {
      var v = obj[k];
      if (v === null || v === undefined || v === "") return;
      p.set(k, String(v));
    });
    var qs = p.toString();
    try { history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + window.location.hash); } catch (e) {}
  };
  KC.copyLink = function () {
    var url = window.location.href;
    function done() { toast("Link copied — share this calculation"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () { legacyCopy(url); done(); });
    } else { legacyCopy(url); done(); }
  };
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById("kc-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "kc-toast"; el.className = "toast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 2200);
  }
  KC.toast = toast;

  /* ---------- Small helpers ---------- */
  KC.clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };
  KC.parseInt = function (raw, fallback) {
    var n = parseInt(String(raw).replace(/[^\d-]/g, ""), 10);
    return isNaN(n) ? fallback : n;
  };
  KC.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; });
  };

  /* ---------- Wire generic buttons ---------- */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("[data-copy-link]") : null;
    if (t) { ev.preventDefault(); KC.copyLink(); }
  });
})();
