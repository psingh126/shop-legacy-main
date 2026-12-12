# Repository Guidelines

## Project Structure

ShopLedger is a Node.js/Express POS and Khata ledger. `server.js` configures the app; `config.js` holds shop, tax, coupon, and inventory settings. API handlers live in `routes/`; business logic is in `lib/` (orders, inventory, ledger, pricing, tax, reports, and storage). The browser app is under `public/` (`index.html`, `js/`, and `css/`). `data/db.json` is the local JSON datastore, and `docs/` contains project documentation and diagrams. There is no separate test directory in the current repository.

## Build, Test, and Development

- `npm start` starts the local server with `node server.js` (default port 3000; override with `PORT`).
- `npm test` is currently a placeholder that exits with an error; no test framework or build/lint scripts are configured.

Do not treat a successful install or server start as a substitute for verifying a change. When tests are added, document their command and keep them focused on the affected route or library behavior.

## Coding Style & Naming

Match the existing CommonJS JavaScript style: two-space indentation, single-quoted strings, semicolons, and `var` declarations. Use lower camelCase for functions and variables, and keep route modules named for their resource (for example, `routes/orders.js`). Follow existing response shapes and error handling. Keep route handlers thin where practical; put reusable business logic in `lib/`.

## Data and Configuration

`lib/store.js` reads and rewrites the whole `data/db.json` file. Preserve its existing top-level collections and product/order field names when changing persistence logic. Do not commit real customer data, credentials, or other secrets. Keep environment-specific values out of source; note that current configuration includes an admin key and should be reviewed before deployment.

## Commits and Pull Requests

The available Git history has short, inconsistent subjects, so no enforced commit convention is evident. Use a concise imperative subject that names the scope, such as `Fix order cancellation stock release`. A pull request should explain the behavior change, list manual or automated checks performed, link the related issue when available, and include screenshots for visible UI changes. Call out any changes to JSON data shape or configuration.

## Change Safety

Inventory, order cancellation, Khata balances, and tax totals affect persisted business records. Review the related route and library together, and describe migration or reconciliation needs when altering stored fields or calculations.
