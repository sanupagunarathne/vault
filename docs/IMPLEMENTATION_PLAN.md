### Phase 1 — Project foundation

- [x] Inspect the existing project directory.
- [x] Identify existing code and configuration.
- [x] Initialize React, TypeScript and Vite.
- [x] Configure the development environment.
- [x] Establish the project structure.
- [x] Configure linting and testing.
- [x] Implement the initial design system.
- [x] Prepare Supabase integration.

### Phase 2 — Database, security and authentication

- [x] Create database migrations.
- [x] Implement the core financial ledger model.
- [x] Implement RLS policies.
- [x] Set up authentication.
- [x] Build onboarding.
- [x] Test user isolation and financial constraints.

### Phase 3 — Core financial functionality

- [x] Implement accounts.
- [x] Implement opening balances.
- [x] Implement money received.
- [x] Implement expenses.
- [x] Implement transfers.
- [x] Implement refunds and corrections.
- [x] Implement categories and tags.
- [x] Implement the transaction ledger.
- [x] Test financial operations.

### Phase 4 — Command Center

- [x] Implement derived financial balances.
- [x] Build the dashboard.
- [x] Implement charts.
- [x] Implement date and account filters.
- [x] Display real transaction data.
- [x] Verify dashboard calculations.

### Phase 5 — Investment reserves and savings

- [x] Implement investment reserves.
- [x] Implement contributions and withdrawals.
- [x] Implement allocation rules.
- [x] Implement investment deployment tracking.
- [x] Implement savings goals.
- [x] Verify reserve and spendable-fund calculations.

### Phase 6 — Spending Intelligence

- [x] Implement descriptive analytics.
- [x] Implement historical comparisons.
- [x] Implement spending velocity.
- [x] Implement cash runway.
- [x] Implement micro-expense analysis.
- [x] Implement anomaly detection.
- [x] Implement merchant intelligence.
- [x] Implement recurring expense detection.
- [x] Implement explainable insights.
- [x] Implement baseline forecasting and evaluation.

### Phase 7 — Terminal and browser experience

- [x] Implement natural-language commands.
- [x] Implement confirmation previews.
- [x] Implement command palette.
- [x] Implement keyboard shortcuts.
- [x] Implement responsive browser navigation.
- [x] Complete all configurable themes.
- [x] Implement privacy mode.

### Phase 8 — Supporting financial modules

- [x] Implement optional budgets.
- [x] Implement recurring payments.
- [x] Implement financial calendar.
- [x] Implement reports.
- [x] Implement data exports and backups.

### Phase 9 — Quality assurance and release preparation

- [x] Execute automated tests.
- [x] Review security.
- [x] Review financial calculation correctness.
- [ ] Review accessibility.
- [ ] Inspect all implemented pages.
- [x] Test different screen sizes.
- [ ] Optimize performance.
- [ ] Resolve defects.
- [x] Build static website assets.
- [x] Complete installation documentation.


## Release gates and scope

Checks above indicate an implementation exists for the phase item. They do not mean every option in the original brief has shipped. See PROGRESS.md for validation scope. The website supersedes the earlier Windows target.

- [ ] Validate hosted Supabase setup, session expiry, password recovery, simultaneous writers and backup round trips with a disposable project. The local auth adapter is a test fixture.
- [ ] Validate the production HTTPS domain, security headers and Supabase redirects.
- [ ] Finish account and reserve metadata editing and archiving, automatic allocation rules, and editable built-in categories. Current rules only suggest a contribution. Savings goals share the reserve screen.
- [ ] Extend terminal date expressions, ambiguity handling, shortcut remapping and terminal history controls. Function keys can currently be switched on or off together.
- [ ] Expand chart drill-down, historical balance reconstruction for filtered accounts, per-insight feedback, user-defined completeness and recurring occurrence status history. Reports show scoped changes, not valuations.
- [ ] Benchmark larger journals and finish accessibility review, including screen-reader and desktop high-DPI testing. UI uses custom components and a local Radix Slot button following the shadcn pattern.
- [ ] Harden recovery of interrupted bulk imports and offline form state. Backups currently replay in one insert into a new workspace and can be subject to HTTP payload limits.
