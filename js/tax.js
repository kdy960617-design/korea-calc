/* KoreaCalc — Korea tax refund calculator (Global Tax Free 80-band table) */
(function () {
  "use strict";
  var DATA = window.KC_DATA, KC = window.KC;
  var R = DATA.taxRefund;

  var el = {};
  function $(id) { return document.getElementById(id); }

  function bandEnd(i) {
    return i + 1 < R.bandStarts.length ? R.bandStarts[i + 1] - 1 : 5999999;
  }
  function findBand(amount) {
    for (var i = 0; i < R.bandStarts.length; i++) {
      if (amount >= R.bandStarts[i] && amount <= bandEnd(i)) {
        return { i: i, start: R.bandStarts[i], end: bandEnd(i), refund: R.bandRefunds[i] };
      }
    }
    return null;
  }

  /* Refund for one receipt (VAT included). Returns {refund, band, vat, fee} */
  function refundFor(amount) {
    if (amount < R.minReceipt) return { refund: 0, band: null, vat: 0, fee: 0, reason: "below-min" };
    if (amount < R.bigReceiptFloor) {
      var b = findBand(amount);
      var vat = Math.floor(amount / R.vatDivisor);
      return { refund: b.refund, band: b, vat: vat, fee: vat - b.refund };
    }
    var vatBig = Math.floor(amount / R.vatDivisor);
    var refundBig = Math.floor(vatBig * R.bigReceiptRate / 100) * 100;
    return { refund: refundBig, band: null, vat: vatBig, fee: vatBig - refundBig };
  }

  function initFromUrl() {
    var p = KC.params();
    el.amount.value = KC.clamp(KC.parseInt(p.get("amount"), 100000), 0, 50000000);
    var used = KC.clamp(KC.parseInt(p.get("used"), 0), 0, 50000000);
    el.used.value = used ? used : "";
  }
  function readState() {
    var amount = KC.clamp(KC.parseInt(el.amount.value, 0), 0, 50000000);
    var used = KC.clamp(KC.parseInt(el.used.value, 0), 0, 50000000);
    return { amount: amount, used: used };
  }

  function render(opts) {
    var s = readState();
    KC.writeParams({ amount: s.amount === 100000 ? "" : s.amount, used: s.used ? s.used : "" });

    document.querySelectorAll("[data-amount]").forEach(function (b) {
      b.classList.toggle("is-active", +b.dataset.amount === s.amount);
    });

    var amount = s.amount;
    var res = refundFor(amount);
    var refund = res.refund;
    var rate = amount > 0 ? (refund / amount * 100) : 0;

    // Eligibility
    var instPurchaseAfter = s.used + amount;
    var instantEligible = amount >= R.minReceipt && amount < R.instantMaxPerReceipt && instPurchaseAfter <= R.instantMaxPerTrip;
    var generalEligible = amount >= R.minReceipt;
    var downtownEligible = generalEligible && amount <= R.downtownMaxPerReceipt;
    var airportEligible = generalEligible;

    // Verdict
    el.resLabel.textContent = "Estimated refund — one receipt, VAT included";
    if (amount < R.minReceipt) {
      el.resBig.textContent = amount === 0 ? "Enter a receipt total" : "No refund on this receipt";
      var gap = R.minReceipt - amount;
      el.resSub.textContent = amount === 0
        ? "Type the amount printed at the bottom of one receipt (VAT included)."
        : "Single receipts under ₩15,000 earn nothing. Spend " + KC.fmtKRW(gap) + " more on one receipt to qualify.";
    } else {
      el.resBig.innerHTML = KC.fmtKRW(refund) + ' back <span class="accent">(' + rate.toFixed(1) + '%)</span>';
      el.resSub.textContent = KC.fmtUSD(refund) + " · " + KC.fmtJPY(refund) + " · " + KC.fmtEUR(refund) + " · " + (instantEligible ? "eligible for instant refund at the till." : "general refund only — claim at a downtown counter or the airport.");
    }

    // Route cards
    var instantBadge, instantClass, instantNote;
    if (amount < R.minReceipt) {
      instantBadge = "Not eligible"; instantClass = ""; instantNote = "Receipts under ₩15,000 cannot be refunded.";
    } else if (amount >= R.instantMaxPerReceipt) {
      instantBadge = "Not available"; instantClass = ""; instantNote = amount === R.instantMaxPerReceipt
        ? "Exactly ₩1,000,000 does not qualify — the rule is under ₩1,000,000. Use a general refund."
        : "Instant refund applies only to receipts under ₩1,000,000. Use a general refund.";
    } else if (instPurchaseAfter > R.instantMaxPerTrip) {
      instantBadge = "Trip cap reached"; instantClass = ""; instantNote = "Your instant-refund purchases would reach " + KC.fmtKRW(instPurchaseAfter) + ", over the ₩5,000,000 trip cap. Use a general refund for this receipt.";
    } else {
      instantBadge = "Eligible"; instantClass = "is-winner"; instantNote = "Show your passport at the till and pay the tax-free price. Lifetime instant-refund total after this receipt: " + KC.fmtKRW(instPurchaseAfter) + " of ₩5,000,000.";
    }
    var generalNote = !generalEligible
      ? "Receipts under ₩15,000 cannot be refunded."
      : (downtownEligible
        ? "Downtown counter or kiosk (same day, card deposit may be held), or the airport refund desk after customs."
        : "Over ₩6,000,000 per receipt: use the airport refund desk (no upper limit) after customs confirmation.");
    el.resRoutes.innerHTML =
      routeCard("Instant refund", "At the shop, when you pay", instantEligible ? "Yes" : "No", instantNote, instantClass, instantBadge) +
      routeCard("General refund", "Downtown counter or airport desk", generalEligible ? "Yes" : "No", generalNote, (generalEligible && !instantEligible) ? "is-winner" : "", generalEligible ? "Eligible" : "Not eligible");

    // Breakdown lines
    var lines = [];
    lines.push(line("Refund", KC.fmtKRW(refund) + " <small>" + KC.fmtUSD(refund) + " · " + KC.fmtJPY(refund) + " · " + KC.fmtEUR(refund) + "</small>"));
    if (amount >= R.minReceipt) {
      lines.push(line("VAT inside the price", KC.fmtKRW(res.vat), "Receipt total ÷ 11 — not 10% of the price"));
      lines.push(line("Operator fee kept", KC.fmtKRW(res.fee), Math.round(res.fee / res.vat * 100) + "% of the VAT"));
      lines.push(line("Effective discount", rate.toFixed(2) + "%", "Refund ÷ receipt total"));
      if (res.band) {
        lines.push(line("Refund table band", KC.fmtKRW(res.band.start) + " – " + KC.fmtKRW(res.band.end), "Global Tax Free table · refund for this band is " + KC.fmtKRW(res.band.refund)));
      } else {
        lines.push(line("Refund table band", "₩6,000,000 and over", "90% of the VAT, rounded down to ₩100"));
      }
    } else {
      lines.push(line("Minimum per receipt", KC.fmtKRW(R.minReceipt), "Single receipt, VAT included — receipts cannot be combined"));
    }
    el.resLines.innerHTML = lines.join("");

    // Contextual notices
    var notes = [];
    if (amount >= R.minReceipt && res.band && res.band.i + 1 < R.bandStarts.length) {
      var nextStart = R.bandStarts[res.band.i + 1];
      var nextRefund = R.bandRefunds[res.band.i + 1];
      if (nextRefund > res.band.refund) {
        notes.push('<div class="notice notice-good"><strong>Next threshold:</strong> spend ' + KC.fmtKRW(nextStart - amount) + " more on this receipt (total " + KC.fmtKRW(nextStart) + ") and the refund rises to " + KC.fmtKRW(nextRefund) + " (+" + KC.fmtKRW(nextRefund - res.band.refund) + ").</div>");
      }
    }
    if (amount >= R.minReceipt && refund >= R.customsCheckFrom) {
      notes.push('<div class="notice notice-warn"><strong>Customs check required:</strong> refunds of ₩75,000 or more (roughly receipts of ₩1,000,000 and up) need customs confirmation of the goods before security.</div>');
    }
    if (amount > R.minReceipt && amount <= R.minReceipt + 5000) {
      notes.push('<div class="notice notice-info">You are just above the ₩15,000 minimum — this band pays only ₩1,000. A receipt of ₩30,000 would pay ₩2,000.</div>');
    }
    if (amount < R.minReceipt && amount > 0) {
      notes.push('<div class="notice notice-warn">Two receipts of ' + KC.fmtKRW(amount) + " from the same shop cannot be added together. Only one receipt of ₩15,000 or more qualifies.</div>");
    }
    if (amount >= 1000000) {
      notes.push('<div class="notice notice-info">General refunds: goods must leave Korea within 3 months, unopened and unused, with your passport and the tax-free form. The slip the refund counter prints is the final word.</div>');
    }
    el.resNotice.innerHTML = notes.join("");

    // Full 80-band table (built once, highlighted per render)
    if (el.bandTableBody && !el.bandTableBody.dataset.built) {
      var html = "";
      for (var i = 0; i < R.bandStarts.length; i++) {
        var st = R.bandStarts[i], en = bandEnd(i), rf = R.bandRefunds[i];
        html += '<tr data-band="' + i + '"><td class="num">₩' + KC.fmtNum(st) + ' – ₩' + KC.fmtNum(en) + '</td><td class="num">' + KC.fmtKRW(rf) + '</td><td class="num">' + (rf / st * 100).toFixed(1) + '%</td></tr>';
      }
      html += '<tr data-band="big"><td>₩6,000,000 and over</td><td class="num">90% of the VAT</td><td class="num">≈8.2%</td></tr>';
      el.bandTableBody.innerHTML = html;
      el.bandTableBody.dataset.built = "1";
    }
    if (el.bandTableBody) {
      var active = res.band ? res.band.i : (amount >= R.bigReceiptFloor ? "big" : null);
      el.bandTableBody.querySelectorAll("tr").forEach(function (tr) {
        tr.classList.toggle("is-highlight", active !== null && tr.dataset.band === String(active));
      });
    }
  }

  function routeCard(title, sub, yes, note, cls, badge) {
    return '<div class="option ' + cls + '"><div class="option-head"><div class="option-name">' + title + ' <small>' + sub + '</small></div>' +
      '<span class="badge ' + (yes === "Yes" ? "badge-green" : "badge-grey") + '">' + badge + '</span></div>' +
      '<p class="option-meta">' + note + '</p></div>';
  }
  function line(k, v, sub) {
    return '<div class="summary-line"><span class="k">' + k + '</span><span class="v">' + v + (sub ? "<small>" + sub + "</small>" : "") + "</span></div>";
  }

  function bind() {
    el.amount = $("amount"); el.used = $("used");
    el.resLabel = $("resLabel"); el.resBig = $("resBig"); el.resSub = $("resSub");
    el.resRoutes = $("resRoutes"); el.resLines = $("resLines"); el.resNotice = $("resNotice");
    el.bandTableBody = $("bandTableBody");

    el.amount.addEventListener("input", function () { render({ fromInput: true }); });
    el.amount.addEventListener("change", function () { render({ fromInput: true }); });
    el.used.addEventListener("input", function () { render({ fromInput: true }); });
    el.used.addEventListener("change", function () { render({ fromInput: true }); });
    document.querySelectorAll("[data-amount]").forEach(function (b) {
      b.addEventListener("click", function () { el.amount.value = b.dataset.amount; render(); });
    });
    var reset = $("resetBtn");
    if (reset) reset.addEventListener("click", function () {
      try { history.replaceState(null, "", window.location.pathname); } catch (e) {}
      el.amount.value = 100000; el.used.value = ""; render();
    });
    document.addEventListener("kc:fx", function () { render({ fromInput: true }); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bind();
    initFromUrl();
    KC.initFx();
    render();
  });
})();
