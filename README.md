# TradeLog Trading Journal (PHP-free)

A local trading journal built with HTML, CSS, vanilla JavaScript, Node.js and JSON file storage. No PHP or MySQL is used.

## Run
1. Install Node.js 18 or newer.
2. Copy `.env.example` to `.env`.
3. Set `APP_USERNAME` and `APP_PASSWORD` in `.env`.
4. Run `npm start` in this folder.
5. Open https://pipvaultt.netlify.app:3000.

## Features
- Login protected by credentials configured in `.env`.
- Each trading account has its own analytics page, calendar and trade history.
- Dashboard account cards show starting balance, performance score, trade count, average RR, wins, losses, funded P/L and total P/L.
- Account analytics include Phase 1 / Phase 2 / Funded summaries, monthly performance, a trade calendar, win/loss distribution, equity curve, pair and session performance.
- Supported new trade symbols: EUR/USD, GBP/USD and XAU/USD.
- Trade chart images are stored as public image URLs in the `image` field. Paste a direct image URL; the app previews it immediately and displays it in trade details.
- Data is stored in `data/accounts.json` and `data/trades.json`.

## Image URL note
Use a direct, publicly accessible image URL ending in an image format or a URL that responds with an image content type. A normal Google Drive/Dropbox sharing page is not a direct image URL and may not render. Browser extensions, hotlink protection, or private links can also prevent remote image display.

## JSON fields
`accounts.json`: `account_name`, `starting_balance`, `created_at`.

`trades.json`: `account_id`, `trade_day`, `pair`, `bias`, `session`, `phase`, `pnl`, `rr`, `amount`, `image`, `created_at`, `updated_at`.

The `account_id` value is the matching `account_name` in this lightweight JSON implementation.
