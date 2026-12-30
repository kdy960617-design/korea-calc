/* KoreaCalc — Seoul Climate Card vs T-money break-even calculator */
(function () {
  "use strict";
  var DATA = window.KC_DATA, KC = window.KC;
  var T = DATA.transit, CC = DATA.climateCard, AREX = DATA.arex;

  var FARE_MODES = {
    subway: { label: "Subway (₩1,550)", fare: T.subwayBase },
    bus: { label: "City bus (₩1,500)", fare: T.busTrunkBranch },
    mix: { label: "Mix of both (₩1,525)", fare: Math.round((T.subwayBase + T.busTrunkBranch) / 2) }
  };

  var el = {};
  function $(id) { return document.getElementById(id); }

  /* Minimal cost to cover N days with short-term passes (1/2/3/5/7-day). */
  function minPassCover(days) {
    var passes = CC.passes;
    var best = [{ cost: 0, passes: [] }];
    for (var n = 1; n <= days; n++) {
      var top = null;
      for (var i = 0; i < passes.length; i++) {
        var p = passes[i];
        var prev = best[Math.max(0, n - p.days)];
        if (!prev) continue;
        var cand = { cost: prev.cost + p.price, passes: prev.passes.concat([p]) };
        if (!top || betterCover(cand, top)) top = cand;
      }
      best[n] = top;
    }
    var res = best[days];
    res.passes.sort(function (a, b) { return b.days - a.days; });
    res.covered = res.passes.reduce(function (s, p) { return s + p.days; }, 0);
    return res;
  }
  function betterCover(a, b) {
    if (a.cost !== b.cost) return a.cost < b.cost;
    if (a.passes.length !== b.passes.length) return a.passes.length < b.passes.length;
    var ad = a.passes.map(function (p) { return p.days; }).sort(function (x, y) { return y - x; });
    var bd = b.passes.map(function (p) { return p.days; }).sort(function (x, y) { return y - x; });
    for (var i = 0; i < Math.max(ad.length, bd.length); i++) {
      if ((ad[i] || 0) !== (bd[i] || 0)) return (ad[i] || 0) > (bd[i] || 0);
    }
    return false;
  }
  function passLabel(passes) {
    if (passes.length === 1) return passes[0].days + "-day pass";
    return passes.map(function (p) { return p.days + "-day"; }).join(" + ") + " passes";
  }

  function initFromUrl() {
    var p = KC.params();
    el.days.value = KC.clamp(KC.parseInt(p.get("days"), 4), 1, 30);
    el.rides.value = KC.clamp(KC.parseInt(p.get("rides"), 4), 1, 12);
    el.fareMode.value = FARE_MODES[p.get("fare")] ? p.get("fare") : "subway";
    el.legs.value = ["none", "arrival", "departure", "both"].indexOf(p.get("airport")) >= 0 ? p.get("airport") : "none";
    el.terminal.value = p.get("terminal") === "2" ? "2" : "1";
  }
  function readState() {
    var d = KC.parseInt(el.days.value, 4);
    var r = KC.parseInt(el.rides.value, 4);
    var fm = FARE_MODES[el.fareMode.value] ? el.fareMode.value : "subway";
    var an = ["none", "arrival", "departure", "both"].indexOf(el.legs.value) >= 0 ? el.legs.value : "none";
    return {
      days: KC.clamp(d, 1, 30), rides: KC.clamp(r, 1, 12),
      fareMode: fm, legs: an, terminal: el.terminal.value === "2" ? 2 : 1
    };
  }

  function calculate(s) {
    var fare = FARE_MODES[s.fareMode].fare;
    var cover = minPassCover(s.days);
    var passCost = cover.cost;
    var rideTotal = s.days * s.rides * fare;
    var legFare = AREX.allStop[s.terminal].seoulstation;
    var hasArrival = s.legs === "arrival" || s.legs === "both";
    var hasDeparture = s.legs === "departure" || s.legs === "both";
    var tmoneyAirport = (hasArrival ? legFare : 0) + (hasDeparture ? legFare : 0);
    var climateAirport = hasArrival ? legFare : 0; // departure leg covered by the pass (Seoul → ICN only)
    var tmTotal = rideTotal + tmoneyAirport;
    var ccTotal = passCost + climateAirport;
    var breakEven = passCost / (s.days * fare);
    return {
      fare: fare, cover: cover, passCost: passCost, rideTotal: rideTotal, legFare: legFare,
      hasArrival: hasArrival, hasDeparture: hasDeparture,
      tmoneyAirport: tmoneyAirport, climateAirport: climateAirport,
      tmTotal: tmTotal, ccTotal: ccTotal, breakEven: breakEven
    };
  }

  function render() {
    var s = readState();
    KC.writeParams({
      days: s.days, rides: s.rides,
      fare: s.fareMode === "subway" ? "" : s.fareMode,
      airport: s.legs === "none" ? "" : s.legs,
      terminal: (s.legs !== "none" && s.terminal === 2) ? "2" : ""
    });

    el.terminalWrap.classList.toggle("hidden", s.legs === "none");
    document.querySelectorAll("[data-days]").forEach(function (b) { b.classList.toggle("is-active", +b.dataset.days === s.days); });
    document.querySelectorAll("[data-rides]").forEach(function (b) { b.classList.toggle("is-active", +b.dataset.rides === s.rides); });

    var r = calculate(s);
    var diff = r.tmTotal - r.ccTotal;
    var winner = diff > 0 ? "climate" : (diff < 0 ? "tmoney" : "tie");

    // Verdict
    if (winner === "climate") {
      el.resLabel.textContent = "Verdict — " + s.days + "-day trip, " + s.rides + " rides/day";
      el.resBig.innerHTML = "You save <span class=\"accent\">" + KC.fmtKRW(diff) + "</span> with the Climate Card";
      el.resSub.textContent = "Climate Card " + KC.fmtKRW(r.ccTotal) + " vs T-money " + KC.fmtKRW(r.tmTotal) + " · about " + KC.fmtUSD(diff) + " saved.";
    } else if (winner === "tmoney") {
      el.resLabel.textContent = "Verdict — " + s.days + "-day trip, " + s.rides + " rides/day";
      el.resBig.innerHTML = "T-money saves you <span class=\"accent\">" + KC.fmtKRW(-diff) + "</span>";
      el.resSub.textContent = "T-money " + KC.fmtKRW(r.tmTotal) + " vs Climate Card " + KC.fmtKRW(r.ccTotal) + " · you'd need more rides per day for the pass to pay off.";
    } else {
      el.resLabel.textContent = "Verdict — " + s.days + "-day trip, " + s.rides + " rides/day";
      el.resBig.textContent = "Break-even — both cost " + KC.fmtKRW(r.ccTotal);
      el.resSub.textContent = "Pick whichever is simpler for you; the totals are identical.";
    }

    // Option cards
    var maxTotal = Math.max(r.ccTotal, r.tmTotal, 1);
    var ccPct = Math.max(4, Math.round(r.ccTotal / maxTotal * 100));
    var tmPct = Math.max(4, Math.round(r.tmTotal / maxTotal * 100));
    var ccSub = passLabel(r.cover.passes) + " · " + KC.fmtKRW(r.passCost)
      + (r.climateAirport ? " + arrival leg " + KC.fmtKRW(r.climateAirport) : "")
      + (r.hasDeparture ? " · departure to ICN covered" : "");
    var tmSub = s.days + " days × " + s.rides + " rides × " + KC.fmtKRW(r.fare)
      + (r.tmoneyAirport ? " + airport leg" + (r.hasArrival && r.hasDeparture ? "s" : "") + " " + KC.fmtKRW(r.tmoneyAirport) : "");
    el.resCompare.innerHTML =
      optionCard("Climate Card", "Short-term pass", r.ccTotal, ccSub, winner === "climate", ccPct, "coral", winner === "climate" ? "Cheaper by " + KC.fmtKRW(diff) : (winner === "tmoney" ? "Costs " + KC.fmtKRW(-diff) + " more" : "Tie")) +
      optionCard("T-money", "Pay per ride", r.tmTotal, tmSub, winner === "tmoney", tmPct, "navy", winner === "tmoney" ? "Cheaper by " + KC.fmtKRW(-diff) : (winner === "climate" ? "Costs " + KC.fmtKRW(diff) + " more" : "Tie"));

    // Summary lines
    var lines = [];
    lines.push(line("Break-even for a " + s.days + "-day trip", r.breakEven.toFixed(1) + " rides/day", "You plan " + s.rides + " rides/day — " + (s.rides >= r.breakEven ? "at or above" : "below") + " break-even"));
    lines.push(line("Cheapest pass combo", passLabel(r.cover.passes), KC.fmtKRW(r.passCost) + " · covers " + r.cover.covered + " day" + (r.cover.covered > 1 ? "s" : "") + (r.cover.covered > s.days ? " (1 extra)" : "")));
    lines.push(line("T-money rides only", KC.fmtKRW(r.rideTotal), s.days + " × " + s.rides + " × " + KC.fmtKRW(r.fare)));
    if (r.hasArrival || r.hasDeparture) {
      lines.push(line("Airport legs (AREX all-stop, T" + s.terminal + ")", KC.fmtKRW(r.legFare) + " each", r.hasArrival && r.hasDeparture ? "ICN → Seoul not covered; Seoul → ICN covered by the pass" : (r.hasArrival ? "ICN → Seoul is not covered by the pass" : "Seoul → ICN is covered by the pass")));
    }
    lines.push(line("Cost per day", KC.fmtKRW(r.ccTotal / s.days) + " vs " + KC.fmtKRW(r.tmTotal / s.days), "Climate Card vs T-money"));
    lines.push(line("In US dollars", KC.fmtUSD(r.ccTotal) + " vs " + KC.fmtUSD(r.tmTotal), "Reference rate, " + KC.fx().updatedLabel));
    el.resLines.innerHTML = lines.join("");

    // Notes
    var notes = [];
    if (winner === "tie") {
      notes.push("The two totals are identical. T-money is simpler (no recharge schedule); the Climate Card removes any worry about extra rides.");
    }
    if (r.cover.covered > s.days && s.days <= 7) {
      notes.push("For " + s.days + " day" + (s.days > 1 ? "s" : "") + ", the cheapest cover is a " + r.cover.passes[0].days + "-day pass (" + KC.fmtKRW(r.cover.passes[0].price) + "). It starts on the day you buy it, so buy it on day one.");
    }
    if (s.days > 7) {
      notes.push("The 30-day Climate Card ended on October 1, 2026. Stays longer than 7 days are covered by stacking short-term passes — each new pass must be bought on the day the previous one ends.");
    }
    if (r.hasArrival) {
      notes.push("Climate Card cannot be used to board at Incheon Airport. The ICN → Seoul leg is paid by both options; only the Seoul → ICN leg on the AREX all-stop is covered (since Oct 1, 2026). The AREX Express is never covered.");
    }
    if (winner === "climate") {
      notes.push("Not covered: taxis, the AREX Express, GTX, Shinbundang Line, wide-area/airport buses, Ddareungi bikes and the Hangang Bus.");
    }
    if (notes.length) {
      el.resNotice.innerHTML = notes.map(function (n) { return '<div class="notice notice-info">' + n + "</div>"; }).join("");
    } else {
      el.resNotice.innerHTML = "";
    }

    // Mini table: break-even & totals
    var rows = [1, 2, 3, 5, 7].map(function (d) {
      var p = CC.passes.filter(function (x) { return x.days === d; })[0];
      var be = p.price / (d * r.fare);
      return { d: d, price: p.price, perDay: p.price / d, be: be };
    });
    if (el.passTableBody) {
      el.passTableBody.innerHTML = rows.map(function (x) {
        var isCur = r.cover.passes.length === 1 && r.cover.passes[0].days === x.d;
        return '<tr' + (isCur ? ' class="is-highlight"' : '') + '><td>' + x.d + '-day pass</td><td class="num">' + KC.fmtKRW(x.price) + '</td><td class="num">' + KC.fmtKRW(x.perDay) + '</td><td class="num">' + x.be.toFixed(1) + ' rides/day</td></tr>';
      }).join("");
    }
  }

  function optionCard(name, kind, total, sub, isWinner, pct, color, badge) {
    return '<div class="option' + (isWinner ? " is-winner" : "") + '">' +
      '<div class="option-head"><div class="option-name">' + name + ' <small>' + kind + '</small></div>' +
      '<div class="option-price">' + KC.fmtKRW(total) + '</div></div>' +
      '<div class="option-badges"><span class="badge ' + (isWinner ? "badge-coral" : "badge-grey") + '">' + badge + '</span></div>' +
      '<div class="bar-track"><div class="bar-fill ' + color + '" style="width:' + pct + '%"></div></div>' +
      '<p class="option-meta">' + sub + '</p></div>';
  }
  function line(k, v, sub) {
    return '<div class="summary-line"><span class="k">' + k + '</span><span class="v">' + v + (sub ? "<small>" + sub + "</small>" : "") + "</span></div>";
  }

  function bind() {
    el.days = $("days"); el.rides = $("rides"); el.fareMode = $("fareMode");
    el.legs = $("airportLegs"); el.terminal = $("terminal"); el.terminalWrap = $("terminalWrap");
    el.resLabel = $("resLabel"); el.resBig = $("resBig"); el.resSub = $("resSub");
    el.resCompare = $("resCompare"); el.resLines = $("resLines"); el.resNotice = $("resNotice");
    el.passTableBody = $("passTableBody");

    ["input", "change"].forEach(function (evt) {
      el.days.addEventListener(evt, render);
      el.rides.addEventListener(evt, render);
      el.fareMode.addEventListener(evt, render); el.legs.addEventListener(evt, render); el.terminal.addEventListener(evt, render);
    });
    document.querySelectorAll("[data-days]").forEach(function (b) {
      b.addEventListener("click", function () { el.days.value = b.dataset.days; render(); });
    });
    document.querySelectorAll("[data-rides]").forEach(function (b) {
      b.addEventListener("click", function () { el.rides.value = b.dataset.rides; render(); });
    });
    var reset = $("resetBtn");
    if (reset) reset.addEventListener("click", function () {
      try { history.replaceState(null, "", window.location.pathname); } catch (e) {}
      el.days.value = 4; el.rides.value = 4; el.fareMode.value = "subway"; el.legs.value = "none"; el.terminal.value = "1";
      render();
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
