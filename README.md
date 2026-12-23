# VAULT

A responsive personal finance website for managing expenses, irregular income, protected reserves, budgets and cash flow. No installation is required for visitors.

## Start locally

Use Node 24 with npm. Run `npm ci` and `npm run dev` from the checkout. The app uses React, TypeScript, Vite, Tailwind, Lucide, Motion, ECharts, Router, Zustand, TanStack Query, React Hook Form, Zod and Supabase.

For persistent accounts, follow these steps.

1. Use an empty Supabase development project with PostgreSQL 15+ and email/password Auth. Review and run [001_vault.sql](supabase/migrations/001_vault.sql) once in the project's SQL editor. It requires standard Supabase roles, auth.users and auth.uid(). Do not rerun against an existing journal. The app has no administrative connection.
2. Enter your HTTPS project URL and **publishable** key on first launch. Alternatively copy .env.example to .env.local, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY together and restart or rebuild. Never set a secret key. Only standard *.supabase.co endpoints are supported.
3. Configure Auth site and redirect URLs for the trusted browser instance serving your app. Register, confirm your email if enabled, then sign in. Password recovery requires a browser serving the same configured app at the redirect URL.
4. Choose one base currency, a valid timezone such as Asia/Colombo, and an initial account. Add other accounts in Accounts. Keep backups private. Restore only into an empty workspace at onboarding. Test with disposable data first.

Use Ctrl K to enter a command, for example `spent 450 on lunch using cash` or `show expenses this week`. Check the draft before confirming. Use Ctrl Shift H to hide the workspace. See Settings for shortcuts and audit history.

## Verify

- `npm run lint` checks application sources.
- `npm test` runs Vitest, React Testing Library and PostgreSQL integration tests in PGlite.
- `npx playwright install chromium` then `npm run e2e` runs Chromium with mocked authentication and a local PostgreSQL-backed route adapter. Set CHROMIUM_PATH to use an installed Chromium instead. Stop the dev server first.
- `npm run build` type checks and builds dist. No live data is needed for these checks.

## Deploy the website

Run `npm run build` and publish the contents of `dist/` to a static HTTPS host. For managed hosting, select Node 24, install with `npm ci`, build with `npm run build` and use `dist` as the output directory. Serve .wasm as application/wasm. Hash routes such as #/transactions work without rewrite rules. The site needs an HTTP server, so opening index.html directly from disk is unsupported.

For a shared site, configure both public Supabase variables before building. Visitors then see sign-in directly. Without them, visitors can try a temporary session or connect their own project. A temporary session uses a separate in-memory database, cleared on page reload or exit. It never writes to Supabase. Download a backup before leaving if needed.

Run `npm run preview` to check the built site. With the unconfigured build running on port 4173, `node tests/guest.mjs` verifies temporary mode. Before using real data, verify email confirmation, recovery URLs, simultaneous sessions and backup restores on your deployment.

See [architecture](docs/ARCHITECTURE.md), [financial rules](docs/FINANCIAL_RULES.md), [analytics](docs/INTELLIGENCE_ENGINE.md), [security](docs/SECURITY.md), [checklist](docs/IMPLEMENTATION_PLAN.md) and [validation record](docs/PROGRESS.md) for design decisions, test scope and limitations.
