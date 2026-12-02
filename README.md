# TEXT+ v0.1.0 – Testversion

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
