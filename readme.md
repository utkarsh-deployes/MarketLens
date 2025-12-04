# MarketLens — Stock Decision Helper

MarketLens is a lightweight Chrome extension that shows live stock data and a quick after‑tax profit estimator directly on any web page. Highlight a company name or ticker symbol to view price, recent movement, a basic risk label, and a simple calculator — no extra tabs required. This is not financial advice.

## Key features
- Instant lookup from a page selection via [`handleSelection`](content.js)
- Live quotes via [`fetchStockQuote`](content.js) and symbol search via [`searchSymbolByName`](content.js)
- After‑tax profit estimator and risk indicator
- Minimal UI injected by [`content.js`](content.js)

## Quick start
1. Set your Alpha Vantage API key in [`content.js`](content.js) by editing the [`ALPHA_VANTAGE_API_KEY`](content.js) constant.
2. Open Chrome → Extensions → Load unpacked and select the extension folder containing [manifest.json](manifest.json).
3. Highlight a ticker or company name on any page to trigger the helper.

## Notes
- Uses Alpha Vantage (host permission declared in [manifest.json](manifest.json)); be mindful of API rate limits.
- Icons are stored in the [icons/](icons/) folder.
- MarketLens is intended for casual informational use only — not investment advice.

Files of interest:
- [content.js](content.js) — main content script and UI logic
- [manifest.json](manifest.json) — extension manifest and permissions
- [icons/](icons/) — extension icons