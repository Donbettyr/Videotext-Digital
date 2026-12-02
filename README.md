# Michatext – digitaler Videotext

Videotext-App für Tablet und Smartphone. Vercel: Repository importieren, Framework Preset „Other“, Root Directory `.`; kein Build-Schritt erforderlich. `index.html` ist die Startseite, `/api/textplus` die serverseitige Datenschnittstelle.

## Daten
- P210/P220/P230: OpenLigaDB (Community-Daten, keine offizielle DFL-Quelle), aktueller/nächster Spieltag, Tabelle und verfügbare Torschützen/Tore. Keine garantierte Echtzeit oder verlässliche Spielminute. Status „Offen“ ist kein bestätigter Live-Status. Abruf alle 5 Minuten bei sichtbarem Tab oder über Aktualisierung; serverseitiger/CDN-Cache 5 Minuten bei vollständigem Erfolg. Bei Fehlern keine erfundenen Ergebnisse; zuvor geladene Daten können mit Fehlerhinweis und letztem Abruf stehen bleiben.
- P240/P250 und P700–720: ausschließlich Demo-Daten und simulierte Charts; keine aktuellen Kurse. Auch die Marktübersicht auf P100 ist Demo.
- Ohne Server (HTML offline): keine echten Fußball-Daten. 
- Daten von [OpenLigaDB](https://www.openligadb.de/), lizenziert unter [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Nutzungsbedingungen und Lizenz](https://www.openligadb.de/lizenz).

## Prüfung
JavaScript-Syntax und API-Mapping/Cache mit simulierten Antworten lokal geprüft; echter API-Abruf und Browser-End-to-End-Test in Vercel noch offen. Keine API-Schlüssel nötig. Keine Supabase-Datenbank nötig.

## v0.2.0
- Fullscreen start screen, fullscreen toggle in every layout, manifest display fullscreen where supported.
- ECB daily reference rates and Kraken public EUR tickers via `/api/finance`; no fake market quotes.
- TradingView official embedded market quotes for stocks, indices and commodities; some symbols may be delayed or unavailable. No native simulated charts.
- Source links: https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/ ; https://docs.kraken.com/api/ ; https://www.tradingview.com/widget/

## v0.3.0
- DFB-Pokal: current round from OpenLigaDB, page 235; unfinished or missing confirmed results explicitly labelled.
- Pages 711 and 715–718: German indices and ARD-inspired watchlists (not a guaranteed current index constituent list); Xetra DAX, MDAX, TecDAX and SDAX.
- TradingView historical charts: 1 trading day, five trading days, 12 months. Provider data only, no synthetic series displayed. Exchange feed and quote type differ from ARD's Stuttgart bid/ask feed; embedded availability and delay depend on provider rights.
- ARD reference: https://www.ard-text.de/mobil/710 ; DFB cross-check: https://datencenter.dfb.de/competitions/33/seasons/current

## v0.4.0 — German markets
- Pages 701, 711, 715–718 open the actual TradingView/Xetra quote list directly on mobile, with an in-page symbol selector and pagination; historical provider chart available by selecting a symbol. TradingView's free embedded Xetra feed is documented as end-of-day, not guaranteed delayed intraday: https://www.tradingview.com/widget-docs/markets/europe/.
- Optional `/api/german?symbol=DAX&range=1J` adapter for Leeway. Native history chart is displayed only when valid points are received. Requires `LEEWAY_API_TOKEN` (server-side secret) and `LEEWAY_DISPLAY_ALLOWED=1` after confirming the provider's plan and redistribution/display permission for the intended audience. Do not enable on the public preview with an account that permits personal-only display. No provider credentials are included. Live schema and coverage require validation after authorization; no synthetic fallback. 
- Docs: https://leeway.tech/data-api ; https://leeway.tech/data-api/indizes .

## v0.4.1
- Removed all embedded TradingView widgets; restored native teletext quote rows and block charts.
- DAX daily-close data candidate: FearGreedChart API (underlying Yahoo Finance ^GDAXI), attribution https://dax.feargreedchart.com/api-docs. Requires date freshness, matching latest history and percentage validation; unavailable on failure. No intraday series provided by this endpoint. This is not a direct exchange feed.
- Optional licensed `/api/german` still requires provider configuration and validation. Missing quotes are indicated explicitly; never simulated. Live data coverage is incomplete.

## v0.4.2
- Page 710 remains the default EUR cryptocurrency list; page 712 provides direct Kraken USD spot pairs. Both pages link to each other; no synthetic FX conversion. Missing pairs remain unavailable. Timestamp indicates retrieval, not individual trade time.

## v0.4.3
- Crypto: dynamic top five by global market capitalization, identical rank in EUR/USD, global market cap and provider timestamps via CoinGecko with attribution. If unavailable, rank is not fabricated.
- Native market test adapter `/api/market`: fixed instrument allowlist, Yahoo Finance unofficial chart endpoint, 10-minute caching, symbol/currency checks; for personal evaluation only, not a licensed public market-data service. Source timestamps are shown in details. German and US quote lists load in groups; DAX and Nasdaq-100 requested at home. Actual source coverage and rights must be verified before broader release.

## v0.5.0
- Product renamed Michatext (previously TEXT+). Repository, URL and API paths intentionally remain stable.
- Page 100 is a single-column category-only start page in portrait and landscape, without market values or match results. Previous overview moved to page 101 (Aktuelles). Existing category and detail pages unchanged.

## v0.5.1
- P100: original dual-pane layout restored in landscape, category navigation on left and custom pixel-letter Michatext logo on right. Portrait shows the compact logo above categories; no repeated small brand in the start header.
- Native historical market charts now span the pane, with three y-axis grid labels, real date/time labels, and distinct square markers for weekly observations. No additional simulated data points. Data sources unchanged.

## v0.5.2
- 1T: trading-session opening/middle/closing times using provider session metadata and exchange-local timezone; fall back to actual observation span if metadata is absent or not applicable. Future hours remain empty, no extrapolated prices.
- 1W: actual weekday abbreviations at each trading-day observation.
- 1J: numeric calendar month labels at their positions on the time axis, with redundant colliding labels at partial edges omitted. Dates in the chart footer identify the period and year.

## v0.5.3
- Sport P200 ordered by competition: 1. Bundesliga, 2. Bundesliga, 3. Liga, DFB-Pokal, national team and international football. Right pane contains only games scheduled today from available sources, no arbitrary future fixtures.
- P210/P220/P230: complete matchday and current league table by default, match details only by explicit selection, separate previous/next round controls and on-demand season round API. If the provider's current round has not started yet, open the preceding round when available. Tables remain current, not historical snapshots.
- P201 kept as a legacy shortcut to the Bundesliga matchday/table (with links to the other leagues), removed from normal navigation. P240/P250 no longer expose simulated results.
- ARD reference for hierarchy: https://www.ard-text.de/mobil/250 ; existing Michatext numbering intentionally preserved.

## v0.5.4
- All remote layouts: up/down move a visible cursor, OK activates selected item; horizontal swipes still change pages. Physical keyboard arrows and Enter supported. Portrait navigation returns to the list from details and retains the list position. Direct touch remains available.
- Shorter portrait Fastext sizing prevents most label truncation. JavaScript syntax and cursor movement smoke tested; browser/device E2E pending.

## v0.5.5
- Matchday lists on P201/P210/P220/P230 and cup P235: vertical discrete selection rail beside matches, preview highlight during drag, commit details on release; cancellation does not open a new match. Existing direct tapping and remote navigation remain. Portrait opens the details tab on commit. Table/scorer buttons below league matches; no simulated cup table. Pointer coordinate mapping and release-only selection smoke tested with simulated rows. Browser touch test pending.

## v0.5.6
- Match details: home team, centered score and away team on one row; half-time/status below. Chronological goals with their running score centered and scorer on the credited team's side, based on the change in score, not guessed player identity. Ambiguous goal sequences marked. More than ten goals can be paged. Stadium, kickoff and other available metadata separated at the bottom. Syntax and mixed home/away goal layout smoke tested with synthetic fixture data.

## v0.5.7
- Replaced visible up/OK/down controls in all four remote layouts with back/forward history. View snapshots include page, selected match, table/scorers, matchday, asset, chart interval and portrait tab; live data is not stored. Multiple back/forward steps and branch truncation smoke tested. Swipes still move between page numbers, keyboard navigation remains accessible.
- Larger match rail (36–64 CSS px) and multi-row draggable grip with grab-offset preservation; match rows adapt to available space. Release commits a single history entry. Slider travel/endpoints smoke tested. Actual mobile touch/visual test still pending.
- Includes v0.5.6 single-row scoreboard and team-aligned goals, stadium at bottom. Picture-in-picture from another app is outside Michatext's control.

## v0.5.9
- Unified selection rail on left-side menus and market lists (including P100 and P200), in addition to the existing match picker. A generous invisible touch target and small row-aligned marker preserve teletext styling. Nonselectable headings and blank rows are skipped; release opens the chosen entry. Right-side detail panes remain unchanged. Syntax and uneven row spacing selection smoke tested; visual device test pending.

## v0.6.0
- Navigation history records only numbered page transitions. Changing chart periods, selecting instruments or matches, or changing tabs does not add a page-history entry. Portrait back first returns from details to the current page's list; subsequent back/forward moves between numbered pages. Red Fastext returns to the list when viewing portrait details, otherwise restores the next previously visited page when available; blue goes to the previous numbered page (100 on startup). Green and yellow retain contextual actions; all three chart periods remain selectable in the chart itself.
- Cleaned up match details: inset minutes and names, kickoff near scoreboard, stadium after event list. Reduced repeated provider text, keeping source information on P800 and required direct credits. Adjusted market list columns and selection rail spacing to reduce clipping. No change to data feeds. JavaScript syntax, page-history sequence and footer labels smoke tested; real-device visual testing pending.

## v0.6.1
- P200 right pane shows the complete round containing the most recent kickoff at or before now, across the available three leagues and DFB cup. It no longer clears at midnight. Future-only rounds cannot displace the most recent round; scheduled matches within the selected round remain visible. Large cup rounds are paginated (14 matches per subpage). Tests cover midnight, switching competition, and absent data. Coverage remains limited to connected competitions and available nearby rounds.

## v0.6.2
- P720: nine named commodity futures, not spot prices. Provider quote units shown in chart details; native 1T/1W/1J charts. Continuous front contracts can roll and contain discontinuities.
- P705: seven international indices; missing European equity symbols added. German lists remain selections rather than certified index compositions.
- P240/P250: Germany national fixtures and current Champions League round from OpenLigaDB community data; no claim of official or full coverage. P200 includes both when available.
- Crypto top five and aggregate: CoinGecko primary, CoinPaprika fallback; fallback EUR total marked as converted. No simulated data. Existing UI retained. Provider access, freshness and rights remain limitations.

## v0.6.3
- Selectable lists have a default highlighted item. Dragging or tapping the left list only highlights; the green Fastext key (Auswählen) confirms. Selection persists across data refreshes by item identity. League tables remain accessible via yellow and the existing table/scorer controls. In portrait market charts, green advances to the next instrument, yellow returns to the preceding instrument, preserving chart period and crossing list pagination without adding page history entries. Chart periods remain directly inside the chart. Syntax and selection/confirmation/pagination smoke tests passed; visual device test pending.

## v0.6.4
- Landscape: tapping or releasing the selector opens the marked item directly, without confirmation. Portrait: selector release only marks; green Open confirms, direct row tap opens as well. Red returns from a portrait detail to its list; blue returns to the preceding numbered page (or start). Green is otherwise inactive; yellow stays inactive rather than changing meaning. Remote back/forward remain available. Chart-local up/down controls move between instruments while retaining the period; no history entries. Syntax and orientation-dependent release logic smoke tested. Actual mobile touch and layout verification pending.
