/* KoreaCalc — fare data & official tables
 * All figures verified 2026-12-30 against the official sources linked on each tool page.
 * Do not add unverified numbers here; mark estimates clearly in the UI instead.
 */
window.KC_DATA = {
  updated: "2026-12-30",
  updatedLabel: "December 30, 2026",

  /* Reference FX: 1 KRW -> currency (open.er-api.com, 2026-12-30). Used as fallback + shown rate. */
  fxFallback: {
    updated: "2026-12-30",
    updatedLabel: "Dec 30, 2026",
    rates: { USD: 0.000751, JPY: 0.122197, EUR: 0.000705, GBP: 0.000588, CNY: 0.004999, TWD: 0.02482, SGD: 0.000977, HKD: 0.005887, CAD: 0.001081, AUD: 0.001155 }
  },

  transit: {
    subwayBase: 1550,          // T-money card, first 10 km (since 2025-06-28)
    subwaySingleTicket: 1650,  // single-journey ticket + refundable 500 deposit
    busTrunkBranch: 1500,      // trunk / branch bus (since 2023-08-12)
    busCirculation: 1400,
    busVillage: 1200,
    busWideArea: 3000,
    busNight: 2500,
    transferWindowMin: 30,
    transferWindowNightMin: 60
  },

  climateCard: {
    // Short-term passes (ongoing in 2027). 30-day pass ended 2026-10-01.
    passes: [
      { days: 1, price: 5000 },
      { days: 2, price: 8000 },
      { days: 3, price: 10000 },
      { days: 5, price: 15000 },
      { days: 7, price: 20000 }
    ],
    physicalCard: 3000,
    refundFee: 500,
    thirtyDayEnded: "2026-10-01"
  },

  arex: {
    expressAdult: 13000,        // discounted fare actually charged (list 18,500 T1 / 19,100 T2)
    expressChild: 9500,
    expressListT1: 18500,
    allStop: {
      1: { seoulstation: 4750, hongdae: 4650, myeongdong: 4850, gangnam: 4850 },
      2: { seoulstation: 5350, hongdae: 5250, myeongdong: 5450, gangnam: 5450 }
    },
    singleUseSurcharge: 100,
    deposit: 500,
    lastExpress: { 1: "22:48", 2: "22:40" },
    lastAllStop: { 1: "23:38", 2: "23:32" },
    firstAllStop: { 1: "05:14", 2: "05:08" }
  },

  taxRefund: {
    minReceipt: 15000,
    instantMaxPerReceipt: 1000000,   // must be UNDER this
    instantMaxPerTrip: 5000000,      // 5,000,000 or less
    downtownMaxPerReceipt: 6000000,  // 6,000,000 or less
    customsCheckFrom: 75000,
    bigReceiptFloor: 6000000,
    bigReceiptRate: 0.9,
    vatDivisor: 11,
    /* Global Tax Free published refund table (80 bands, checked 2026-12-30).
       Each band runs from bandStarts[i] to bandStarts[i+1]-1; last band ends at 5,999,999. */
    bandStarts: [
      15000, 30000, 50000, 75000, 100000, 125000, 150000, 175000, 200000, 225000,
      250000, 275000, 300000, 325000, 350000, 375000, 400000, 425000, 450000, 475000,
      500000, 550000, 600000, 650000, 700000, 750000, 800000, 850000, 900000, 950000,
      1000000, 1100000, 1200000, 1300000, 1400000, 1500000, 1600000, 1700000, 1800000, 1900000,
      2000000, 2100000, 2200000, 2300000, 2400000, 2500000, 2600000, 2700000, 2800000, 2900000,
      3000000, 3100000, 3200000, 3300000, 3400000, 3500000, 3600000, 3700000, 3800000, 3900000,
      4000000, 4100000, 4200000, 4300000, 4400000, 4500000, 4600000, 4700000, 4800000, 4900000,
      5000000, 5100000, 5200000, 5300000, 5400000, 5500000, 5600000, 5700000, 5800000, 5900000
    ],
    bandRefunds: [
      1000, 2000, 3000, 5000, 7000, 8000, 9000, 10000, 12000, 13000,
      15000, 17000, 19000, 21000, 23000, 25000, 27000, 28000, 30000, 32000,
      35000, 37000, 41000, 45000, 50000, 53000, 57000, 60000, 65000, 68000,
      75000, 80000, 90000, 95000, 105000, 110000, 115000, 127000, 135000, 140000,
      150000, 155000, 160000, 170000, 177000, 185000, 190000, 200000, 210000, 215000,
      225000, 230000, 235000, 240000, 250000, 260000, 270000, 280000, 285000, 290000,
      300000, 310000, 315000, 320000, 333000, 340000, 350000, 360000, 370000, 380000,
      390000, 400000, 410000, 420000, 430000, 440000, 450000, 460000, 470000, 480000
    ]
  },

  airport: {
    /* All fares KRW per adult, from Incheon Airport to the area.
       Times are typical minutes for [T1, T2] including any subway leg. */
    destinations: {
      seoulstation: {
        name: "Seoul Station",
        short: "Seoul Station",
        express: { fare: 13000, time: [43, 51], note: "Non-stop to Seoul Station with a reserved seat." },
        allstop: { fare: [4750, 5350], time: [59, 66], note: "Direct to Seoul Station; no transfer." },
        bus: { route: "6001", fare: 17000, alt: "6702 (₩18,000)", time: [65, 80], last: ["23:09 (6001)", "23:05 (6702)"], note: "Stops at Seoul Station and Namdaemun Market." },
        nightBus: { route: "N6701 / N6001", fare: 18000, time: 60, note: "Late-night buses to Seoul Station, about 23:50–04:40." },
        taxi: { low: 55000, high: 75000, time: [55, 70] },
        intlTaxi: 85000
      },
      myeongdong: {
        name: "Myeongdong",
        short: "Myeongdong",
        express: { fare: 14550, time: [56, 64], note: "Express to Seoul Station, then Line 4 two stops (₩1,550)." },
        allstop: { fare: [4850, 5450], time: [70, 77], note: "All-stop to Seoul Station, then Line 4 two stops." },
        bus: { route: "6015", fare: 17000, alt: "6001 (₩17,000) · 6701 (₩18,000)", time: [75, 90], last: ["23:19 (6015)", "23:09 (6001)"], note: "Stops near Myeongdong Station and Lotte Hotel." },
        nightBus: { route: "N6701", fare: 18000, time: 65, note: "Late-night bus to Euljiro / Lotte Hotel." },
        taxi: { low: 55000, high: 75000, time: [60, 80] },
        intlTaxi: 85000
      },
      hongdae: {
        name: "Hongdae (Hongik Univ.)",
        short: "Hongdae",
        express: null,
        allstop: { fare: [4650, 5250], time: [53, 60], note: "Stops at Hongik Univ. Station — no transfer." },
        bus: { route: "6002", fare: 17000, alt: "", time: [55, 75], last: ["23:29 (6002)"], note: "Stops at Hongdae and Sinchon." },
        nightBus: { route: "N6002", fare: 17000, time: 45, note: "Late-night bus to Hongdae." },
        taxi: { low: 48000, high: 65000, time: [50, 70] },
        intlTaxi: 75000
      },
      gangnam: {
        name: "Gangnam",
        short: "Gangnam",
        express: { fare: 14650, time: [78, 86], note: "Express to Seoul Station, then Line 9/2 (about 35 min, ₩1,650)." },
        allstop: { fare: [4850, 5450], time: [85, 92], note: "All-stop to Seoul Station, then subway (about 30 min)." },
        bus: { route: "6020", fare: 17000, alt: "6703 (₩18,000, Gangnam hotels / COEX)", time: [80, 100], last: ["23:02 (6020)", "22:55 (6703)"], note: "Stops at Gangnam Station and Express Bus Terminal." },
        nightBus: { route: "N6000", fare: 17000, time: 70, note: "Late-night bus to Express Bus Terminal." },
        taxi: { low: 56000, high: 80000, time: [60, 90] },
        intlTaxi: 90000
      }
    }
  }
};
