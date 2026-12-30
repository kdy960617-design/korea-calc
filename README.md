# KoreaCalc

Free, no-sign-up calculators for South Korea travel costs, built on official 2026–2027 fares.

Live site: https://kdy960617-design.github.io/korea-calc/

## What's inside

| Page | What it does |
| --- | --- |
| `index.html` | Hub: what changed for 2027, quick fare tables, method |
| `climate-card-calculator.html` | Seoul Climate Card (1/2/3/5/7-day) vs T-money break-even calculator |
| `tax-refund-calculator.html` | Korea tax refund calculator using the Global Tax Free 80-band table |
| `incheon-airport-calculator.html` | Incheon Airport → Seoul: AREX Express, all-stop, bus, taxi — total, per person, time |
| `about.html`, `privacy.html`, `contact.html` | Site info, privacy policy (AdSense-ready), contact |

Pure static HTML + CSS + vanilla JS. No build step, no frameworks, no external fonts. Live exchange rates are fetched from `open.er-api.com` with a 12-hour browser cache and a static fallback.

## Updating fares

All figures live in `js/data.js`: transit fares, Climate Card passes, AREX fares, the 80-band refund table, airport destination data, and reference FX rates. When a fare changes, edit that file, update `updated` / `updatedLabel`, and change the "Verified" date on the affected pages (and `sitemap.xml` lastmod).

## Sources (checked 2026-12-30)

- Seoul Metropolitan Government — Climate Card short-term pass: https://news.seoul.go.kr/traffic/archives/510651
- Seoul Metropolitan Government — 30-day Climate Card end-of-service FAQ: https://news.seoul.go.kr/traffic/public/climatecard-faq/faq-stop
- Seoul price information — subway: https://sftc.seoul.go.kr/seoul/mulga/main/contents.do?menuNo=200021 · bus: https://sftc.seoul.go.kr/seoul/mulga/main/contents.do?menuNo=200022
- AREX Express: https://www.airportrailroad.com/train/express/introduce · all-stop fares: https://www.airportrailroad.com/train/normal/fare
- Airport Limousine: https://www.airportlimousine.co.kr/
- VisitKorea tax refund guide: https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=489&vcontsId=248765
- Global Tax Free refund table: https://merchant.gtfetrs.com/serviceGuide/refund_table
- Seoul taxi fares: https://english.seoul.go.kr/policy/transportation/modes-of-transport/taxi/

## Disclaimer

KoreaCalc is an independent tool and is not affiliated with the Seoul Metropolitan Government, AREX, Incheon International Airport, Korea Customs Service or Global Tax Free. Figures are estimates — check official prices before you travel.
