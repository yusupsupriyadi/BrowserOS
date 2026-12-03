# Remove monetization, the working overlay and the profile plan gate

## Summary

Stripped upstream's paid-plan layer from BrowserClaw (claw-server, claw-app, contracts) while keeping
every feature that runs locally: local ultrafast is always on, profile tools are never withheld, and
the in-page working overlay is gone.

## Changes

- `apps/claw-server`: removed billing/plan/checkout/key routes, pursue and the cloud skill drafter,
  `working_overlay` config and `PageHoldService`; `start_ultrafast()` turns ultrafast on at startup
  for local servers; no `WithheldFeatures` for `browser_profiles`/`browser_target`.
- `contracts/claw-api` + generated `crates/claw-api`, `packages/claw-api`, `packages/claw-api-client`:
  plan, pricing, checkout, key, draft and overlay types and operations removed; savings kept.
- `apps/claw-app`: Pro screens, plan hooks, trial/checkout analytics, promo/upsell UI, locked skill
  states, skill-draft sheet, developer billing tools and the overlay setting removed; Home shows the
  ultrafast meter and falls back to the savings strip when a server sends no meter; "Make it a skill"
  opens the paste dialog and a task with a skill shows "Open skill"; the settings save-error alert
  moved to the last remaining switch row.
- Guides (`skills/browseros-neo/SKILL.md`, `SKILL.playwright.md`, `neo.toml`): pursue and overlay text removed.

## Decisions

- Pursue history in the database (`pursue_runs`, `ultrafast_*`) stays as a read-only reader;
  migrations untouched. browseros-core keeps its generic `WithheldFeatures` (neo-sdk uses it); its
  overlay stays off because nothing enables it.

## Verification

- `cargo test -p claw-server -p browseros-mcp -p browseros-core -p claw-api`: all pass except 4
  `dev_mode_provisioning` tests (Windows `env_clear()` drops `SystemRoot`, os error 10106; file untouched).
- clippy: only pre-existing `#![cfg(unix)]` dead-code warnings. `codegen:claw-api:check`: current.
- claw-app: `tsc --noEmit` clean; `scripts/run-bun-test.ts ./apps/claw-app` 84 files, 657 pass, 0 fail.
- claw-api-client 11 pass; `contracts/claw-api/tests` 14 pass; biome clean on changed files.
- Isolated debug server smoke: plan sales routes 404, settings without overlay, savings has meter,
  MCP lists `browser_profiles`/`browser_target`, no `pursue`.

## Limitations

- No live UI smoke test: `test:browser` and `dev:claw:watch` do not support Windows.

## Follow-up

- Build and install this fork's server/extension only when the owner decides to leave the 0.0.93 pin.
