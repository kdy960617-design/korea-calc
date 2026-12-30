/* KoreaCalc — Incheon Airport (ICN) to Seoul cost & time calculator */
(function () {
  "use strict";
  var DATA = window.KC_DATA, KC = window.KC;
  var DEST = DATA.airport.destinations;
  var TAXI_LATE_FACTOR = 1.3; // 22:00–23:00 +20%, 23:00–02:00 +40%, 02:00–04:00 +20%

  var el = {};
  var currentDest = "seoulstation";
  function $(id) { return document.getElementById(id); }

  function initFromUrl() {
    var p = KC.params();
    el.pax.value = KC.clamp(KC.parseInt(p.get("pax"), 1), 1, 8);
    currentDest = DEST[p.get("dest")] ? p.get("dest") : "seoulstation";
    el.terminal.value = p.get("terminal") === "2" ? "2" : "1";
    el.arrivalTime.value = ["day", "late", "night"].indexOf(p.get("time")) >= 0 ? p.get("time") : "day";
  }
  function readState() {
    var pax = KC.clamp(KC.parseInt(el.pax.value, 1), 1, 8);
    var dest = DEST[currentDest] ? currentDest : "seoulstation";
    var terminal = el.terminal.value === "2" ? 2 : 1;
    var time = ["day", "late", "night"].indexOf(el.arrivalTime.value) >= 0 ? el.arrivalTime.value : "day";
    return { pax: pax, dest: dest, terminal: terminal, time: time };
  }

  function buildOptions(s) {
    var d = DEST[s.dest], ti = s.terminal - 1;
    var isNight = s.time === "night";
    var factor = s.time === "day" ? 1 : TAXI_LATE_FACTOR;
    var taxiLow = Math.round(d.taxi.low * factor / 1000) * 1000;
    var taxiHigh = Math.round(d.taxi.high * factor / 1000) * 1000;
    var taxiMid = Math.round(((taxiLow + taxiHigh) / 2) / 1000) * 1000;
    var taxiTimeMid = Math.round((d.taxi.time[0] + d.taxi.time[1]) / 2);

    var opts = [];

    // AREX Express
    if (d.express) {
      opts.push({
        key: "express", name: "AREX Express", sub: "Non-stop train, reserved seat",
        total: d.express.fare * s.pax, perHead: d.express.fare, time: d.express.time[ti], timeRange: null,
        note: d.express.note + " Fare ₩13,000 is the discounted rate (list ₩18,500).",
        available: !isNight, unavailable: "No Express trains between 22:48 and 05:24 (T1)."
      });
    } else {
      opts.push({
        key: "express", name: "AREX Express", sub: "Skips Hongik Univ.",
        total: null, perHead: null, time: null, timeRange: null,
        note: "The Express does not stop at Hongdae. Take the all-stop AREX — it stops at Hongik Univ. Station directly.",
        available: false, unavailable: "Not useful for Hongdae."
      });
    }

    // AREX All-Stop
    opts.push({
      key: "allstop", name: "AREX All-Stop", sub: isNight ? "Not running" : "Pays with T-money or a transit card",
      total: d.allstop.fare[ti] * s.pax, perHead: d.allstop.fare[ti], time: d.allstop.time[ti], timeRange: null,
      note: d.allstop.note + (ti === 1 ? " From T2 add ₩600." : ""),
      available: !isNight, unavailable: "Last all-stop leaves T1 at 23:38 (T2 23:32); first train about 05:14 (T2 05:08)."
    });

    // Bus
    if (isNight) {
      opts.push({
        key: "bus", name: "Late-night N bus", sub: "Route " + d.nightBus.route + " · night fare",
        total: d.nightBus.fare * s.pax, perHead: d.nightBus.fare, time: d.nightBus.time, timeRange: null,
        note: d.nightBus.note + " Runs roughly 23:40–04:50 from T1.",
        available: true
      });
    } else {
      opts.push({
        key: "bus", name: "Airport limousine bus", sub: "Route " + d.bus.route + (d.bus.alt ? " · " + d.bus.alt : ""),
        total: d.bus.fare * s.pax, perHead: d.bus.fare, time: Math.round((d.bus.time[0] + d.bus.time[1]) / 2), timeRange: d.bus.time,
        note: d.bus.note + " Last from T1: " + d.bus.last.join(", ") + ". Allow 90–120 min in weekday rush hour.",
        available: true,
        warn: s.time === "late" ? "Last bus from T1: " + d.bus.last.join(", ") + " — you may arrive after it." : null
      });
    }

    // Taxi
    opts.push({
      key: "taxi", name: "Taxi", sub: "Meter + ₩3,200 toll · door to door",
      total: taxiMid, perHead: Math.round(taxiMid / s.pax), time: taxiTimeMid, timeRange: d.taxi.time,
      low: taxiLow, high: taxiHigh,
      note: "Estimate incl. toll" + (s.time === "day" ? "" : " and late-night surcharge (+20–40%)") + ". International Taxi flat fare: " + KC.fmtKRW(d.intlTaxi) + " (tolls included).",
      available: true
    });

    return opts;
  }

  function render() {
    var s = readState();
    KC.writeParams({
      pax: s.pax === 1 ? "" : s.pax,
      dest: s.dest === "seoulstation" ? "" : s.dest,
      terminal: s.terminal === 1 ? "" : "2",
      time: s.time === "day" ? "" : s.time
    });
    document.querySelectorAll("[data-dest]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.dest === s.dest);
      b.setAttribute("aria-pressed", b.dataset.dest === s.dest ? "true" : "false");
    });
    document.querySelectorAll("[data-pax]").forEach(function (b) {
      b.classList.toggle("is-active", +b.dataset.pax === s.pax);
    });

    var d = DEST[s.dest];
    var list = buildOptions(s);
    var running = list.filter(function (o) { return o.available && o.total !== null; });

    // Rank
    var cheapest = running.slice().sort(function (a, b) { return a.total - b.total || a.time - b.time; })[0];
    var fastest = running.slice().sort(function (a, b) { return a.time - b.time || a.total - b.total; })[0];
    running.forEach(function (o) {
      o.badges = [];
      if (cheapest && o.key === cheapest.key) o.badges.push("Cheapest");
      if (fastest && o.key === fastest.key && o.key !== cheapest.key) o.badges.push("Fastest");
    });

    var taxi = list.filter(function (o) { return o.key === "taxi"; })[0];
    var tLabel = "T" + s.terminal;
    el.resLabel.textContent = "ICN Airport (" + tLabel + ") → " + d.name + " · " + s.pax + " traveller" + (s.pax > 1 ? "s" : "") + (s.time === "day" ? "" : (s.time === "late" ? " · late evening" : " · after last train"));

    if (s.time === "night") {
      el.resBig.textContent = "Trains have stopped — take the N bus or a taxi";
      el.resSub.textContent = "Last all-stop left " + tLabel + " at " + DATA.arex.lastAllStop[s.terminal] + ". The late-night bus (route " + d.nightBus.route + ") runs until about 04:40–04:50 and costs " + KC.fmtKRW(d.nightBus.fare) + " per person. A taxi is about " + KC.fmtKRW(taxi.total) + " total (" + KC.fmtKRW(taxi.perHead) + " per person).";
    } else {
      el.resBig.innerHTML = "Cheapest: " + cheapest.name + " — " + KC.fmtKRW(cheapest.total) +
        (s.pax > 1 ? ' <span class="accent">(' + KC.fmtKRW(cheapest.perHead) + "/person)</span>" : "");
      el.resSub.textContent = "Fastest: " + fastest.name + " — about " + fastest.time + " min" +
        (fastest.timeRange ? " (" + fastest.timeRange[0] + "–" + fastest.timeRange[1] + ")" : "") +
        " · Taxi splits to " + KC.fmtKRW(taxi.perHead) + " per person at " + s.pax + " travellers.";
    }

    // Option rows
    var maxTotal = Math.max.apply(null, list.filter(function (o) { return o.total; }).map(function (o) { return o.total; }).concat([1]));
    el.resCompare.innerHTML = list.map(function (o) {
      if (!o.available || o.total === null) {
        var why = (o.key === "express" && !d.express)
          ? o.note
          : o.unavailable + (o.key === "express" && d.express ? " Last Express " + DATA.arex.lastExpress[s.terminal] + "." : "");
        return '<div class="option is-muted"><div class="option-head"><div class="option-name">' + o.name + ' <small>' + o.sub + '</small></div><div class="option-price">—</div></div>' +
          '<p class="option-meta">' + why + '</p></div>';
      }
      var barPct = Math.max(4, Math.round(o.total / maxTotal * 100));
      var price = KC.fmtKRW(o.total) + '<small style="display:block;font-weight:500;color:var(--slate-500);font-size:12px;text-align:right">' + (o.key === "taxi" ? "≈ total · " : "") + KC.fmtKRW(o.perHead) + " / person</small>";
      var timeTxt = o.timeRange ? (o.timeRange[0] + "–" + o.timeRange[1] + " min") : ("≈ " + o.time + " min");
      return '<div class="option' + (o.key === cheapest.key ? " is-winner" : "") + '">' +
        '<div class="option-head"><div class="option-name">' + o.name + ' <small>' + o.sub + ' · ' + timeTxt + '</small></div><div class="option-price">' + price + '</div></div>' +
        (o.badges.length ? '<div class="option-badges">' + o.badges.map(function (b) { return '<span class="badge ' + (b === "Cheapest" ? "badge-coral" : "badge-navy") + '">' + b + '</span>'; }).join("") + '</div>' : '') +
        '<div class="bar-track"><div class="bar-fill ' + (o.key === cheapest.key ? "coral" : "navy") + '" style="width:' + barPct + '%"></div></div>' +
        '<p class="option-meta">' + o.note + (o.low ? " Range " + KC.fmtKRW(o.low) + "–" + KC.fmtKRW(o.high) + "." : "") + '</p>' +
        (o.warn ? '<div class="notice notice-warn mt-1">' + o.warn + '</div>' : '') +
        '</div>';
    }).join("");

    // Summary lines
    var lines = [];
    var bus = list.filter(function (o) { return o.key === "bus"; })[0];
    if (cheapest) {
      lines.push(line("Cheapest", cheapest.name, KC.fmtKRW(cheapest.perHead) + " per person · " + KC.fmtKRW(cheapest.total) + " total"));
    }
    if (fastest) {
      lines.push(line("Fastest", fastest.name, "about " + fastest.time + " min" + (fastest.timeRange ? " (" + fastest.timeRange[0] + "–" + fastest.timeRange[1] + ")" : "")));
    }
    lines.push(line("Taxi total (estimate)", KC.fmtKRW(taxi.low) + "–" + KC.fmtKRW(taxi.high), KC.fmtKRW(taxi.perHead) + " per person at " + s.pax + " · " + taxi.timeRange[0] + "–" + taxi.timeRange[1] + " min"));
    if (bus) {
      var be = Math.ceil(taxi.total / bus.perHead);
      lines.push(line("Taxi vs " + (s.time === "night" ? "N bus" : "airport bus") + " per person", "from " + be + " traveller" + (be > 1 ? "s" : ""), "Taxi " + KC.fmtKRW(Math.round(taxi.total / be)) + " vs bus " + KC.fmtKRW(bus.perHead) + " per person at " + be + " — you are " + s.pax));
    }
    if (s.time !== "night" && d.express) {
      var exp = list.filter(function (o) { return o.key === "express"; })[0];
      var all = list.filter(function (o) { return o.key === "allstop"; })[0];
      var extra = exp.perHead - all.perHead, saved = all.time - exp.time;
      if (extra > 0 && saved > 0) {
        lines.push(line("Express premium", KC.fmtKRW(extra), "saves " + saved + " min ≈ " + KC.fmtKRW(extra / saved) + " per minute saved"));
      }
    }
    lines.push(line("In US dollars", KC.fmtUSD(cheapest ? cheapest.total : 0), "Cheapest option, total · reference rate " + KC.fx().updatedLabel));
    el.resLines.innerHTML = lines.join("");

    // Notices
    var notes = [];
    if (s.time === "late") {
      notes.push('<div class="notice notice-warn"><strong>Late arrival:</strong> last Express leaves T1 at 22:48 (T2 22:40); last all-stop leaves T1 at 23:38 (T2 23:32). If you land after 22:30, plan for the all-stop train or check the last bus for your route.</div>');
    }
    if (s.time === "night") {
      notes.push('<div class="notice notice-warn"><strong>Between last and first train:</strong> AREX runs about 05:14–23:38 from T1 (05:08–23:32 from T2). Late-night N buses are the only scheduled transit option; otherwise take a taxi from the official stand (T1: 5C/6C/6D, T2: 7C).</div>');
      notes.push('<div class="notice notice-info">Taxi surcharge: +20% from 22:00–23:00 and 02:00–04:00, +40% from 23:00–02:00. No out-of-city surcharge applies between Incheon Airport and Seoul.</div>');
    }
    if (s.time !== "night") {
      notes.push('<div class="notice notice-info">First/last trains: all-stop T1 05:14–23:38 (T2 05:08–23:32) · Express T1 05:24–22:48 (T2 05:16–22:40). Single-use AREX tickets cost ₩100 more plus a ₩500 refundable deposit.</div>');
    }
    if (s.terminal === 2) {
      notes.push('<div class="notice notice-info">From Terminal 2 the AREX all-stop costs ₩600 more and takes about 7 minutes longer than from T1. Airport buses start at T2, then stop at T1.</div>');
    }
    el.resNotice.innerHTML = notes.join("");
  }

  function line(k, v, sub) {
    return '<div class="summary-line"><span class="k">' + k + '</span><span class="v">' + v + (sub ? "<small>" + sub + "</small>" : "") + "</span></div>";
  }

  function bind() {
    el.pax = $("pax"); el.terminal = $("terminal"); el.arrivalTime = $("arrivalTime");
    el.resLabel = $("resLabel"); el.resBig = $("resBig"); el.resSub = $("resSub");
    el.resCompare = $("resCompare"); el.resLines = $("resLines"); el.resNotice = $("resNotice");

    el.pax.addEventListener("input", render);
    el.pax.addEventListener("change", render);
    el.terminal.addEventListener("change", render);
    el.arrivalTime.addEventListener("change", render);
    document.querySelectorAll("[data-pax]").forEach(function (b) {
      b.addEventListener("click", function () { el.pax.value = b.dataset.pax; render(); });
    });
    document.querySelectorAll("[data-dest]").forEach(function (b) {
      b.addEventListener("click", function () { currentDest = b.dataset.dest; render(); });
    });
    var reset = $("resetBtn");
    if (reset) reset.addEventListener("click", function () {
      try { history.replaceState(null, "", window.location.pathname); } catch (e) {}
      el.pax.value = 1; el.terminal.value = "1"; el.arrivalTime.value = "day"; currentDest = "seoulstation"; render();
    });
    document.addEventListener("kc:fx", render);
  }

  document.addEventListener("DOMContentLoaded", function () {
    bind();
    initFromUrl();
    KC.initFx();
    render();
  });
})();
