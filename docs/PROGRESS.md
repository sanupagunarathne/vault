1. feat: scaffold React and Tauri. Root configs, src-tauri, src/main, style and cloud passed npm run build and lint. Native compilation pending.
2. feat: add journal migration, src/Auth and data. PGlite db.test passed (1 integration test). Hosted Auth pending.
3. feat: implement Transactions and ledger. Three tests passed including corrections and exact minor units. UI smoke pending.
4. feat: connect main, Dashboard and style. Production build and 3 tests passed. Large chart bundle.
5. feat: add Funds, ledger positions and allocation suggestions. Type check and 4 tests passed. Rules are manual previews.
6. feat: add analysis and Insights. Type check and 5 tests passed. Heuristics assume complete history.
7. feat: add Commands, parser and shell shortcuts. Type check and 6 tests passed. Grammar limited to documented examples and simple dates.
8. feat: add Plans, support utilities, reports and backup controls. Type check, lint and 7 tests passed. Backup restore limited to empty workspace.
9. test: validate UI, ledger and Windows packaging. Updated tests/ui.spec.ts, src tests, application screens, README and docs. Added the manual Windows workflow. Final lint, TypeScript/Vite production build, 12 Vitest tests and one Chromium flow passed. The flow uses local PGlite with the migration and a simulated Supabase HTTP interface, including auth. It checks onboarding, terminal preview, privacy, navigation and screen widths, theme, accounts, allocations and editing. A route crash found during QA was corrected by discarding the browser scroll return value.

The Linux cross-build produced an unsigned x64 NSIS installer. Extracted vault.exe matches the final build apart from Tauri's three-byte NSIS package marker. The WebView2 loader matches and the embedded frontend filename matches dist. Windows launch and hosted Supabase tests remain unverified. Vite reports a large main bundle. See IMPLEMENTATION_PLAN.md for open scope.

## Website conversion

The browser website supersedes the native release above. Removed the native build and dependencies, added named hash routes, a mobile layout and a temporary in-memory workspace. Lint, the production build and 12 Vitest tests passed. Chromium verified all navigation destinations at 390, 780 and 1280 pixels using simulated Auth and local PostgreSQL. The production guest flow passed at 375 pixels. Hosted authentication and public deployment are pending.
