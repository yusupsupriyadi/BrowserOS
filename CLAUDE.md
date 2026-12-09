# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Personal fork: read this first

This repo (`yusupsupriyadi/BrowserOS`, forked from `browseros-ai/BrowserOS`) is the owner's
personal-use fork. It exists to keep BrowserOS neo free of upstream's monetization features:
paid plans, trials, upsells, and free features moved behind a plan. Nothing here is meant to go
back upstream.

### Upstream changes to keep out

| Upstream change | What it does | Where it lives |
| --- | --- | --- |
| #3585 (`496d1cc7d`), follow-ups #3672, #3715, #3877 | Ultrafast plan: meter, 7-day trial, logo, Pro screens | `apps/claw-app/modules/plan/`, `screens/pro/`, `components/cockpit/ProBanner*`, `PromoSlot*`; `apps/claw-server/src/services/billing/` |
| #3096 (`8ba3fa250`) | In-page working overlay `<browseros-agent-overlay>` that blocks input until "Take over" | `apps/claw-server/src/api/mcp/working_overlay/`, `src/services/page_hold/` |
| #3878 (`524768c71`) | Puts `browser_profiles` / `browser_target` behind ultrafast; multi-profile MCP fails with `plan_feature_unavailable` | `apps/claw-server/src/api/mcp/dispatch.rs` |

Paths are relative to `packages/browseros-agent/`. `main` still mirrors upstream up to
`01caeea6f` (2026-12-01), so all of this code is in the source tree today; nothing has been
stripped yet.

Rules:

- Sync from upstream selectively. Review each commit and skip or revert any that adds plans,
  billing, trials, upsells or checkout tracking, or that moves an existing feature behind a plan
  check. Ask the owner when one commit mixes a real fix with gating.
- Removing monetization code must keep the feature it gated working (for example, profile tools
  stay registered for every user).
- There is no `upstream` remote. Add it when needed:
  `git remote add upstream https://github.com/browseros-ai/BrowserOS.git`.

### The installed app (outside this repo)

The owner uses the installed BrowserOS neo at `%LOCALAPPDATA%\BrowserClaw`, pinned on
2026-12-04 to the last versions before the changes above. The pin is intentional:

- Claw server: built-in **0.0.93** (commit `949a660f2`) in
  `Application\155.0.8318.26\BrowserClawServer\`. The browser runs a downloaded server from
  `User Data\.browseros\BrowserClawServer\current_version` only when it is newer than the
  built-in one; that marker is deliberately absent.
- Since 2026-12-04 the built-in `default\resources\bin\browseros-claw-server.exe` is a
  self-built 0.0.93: the same commit, built with
  `cargo build --release --locked --target x86_64-pc-windows-msvc -p claw-server`, with one
  change. MCP dispatch no longer calls `with_pointer`, so agent input draws no cursor or click
  ripple. It carries no PostHog or Sentry key. The official binary and the steps to restore it
  are in the backup folder under `server-builtin-0.0.93\`.
- "BrowserOS neo" extension (`pjimfkbpehlcllblajnpfamdfjhhlgkc`): built-in **0.2.56.0**
  (commit `b04405ad9`).
- Browser, server and extension updates are frozen by two lines in
  `C:\Windows\System32\drivers\etc\hosts`: `0.0.0.0 cdn.browseros.com` and `:: cdn.browseros.com`.
- Rollback backups (hosts, server 0.0.104, official built-in server 0.0.93, extension
  0.2.70.0, sqlite, profile prefs):
  `C:\Users\yusup\BrowserOS-rollback-2026-12-04\`.

Never, unless the owner asks in that same request:

- uninstall, remove or reinstall the installed BrowserOS neo;
- remove the neo extension from any profile, even as a temporary step. Launching with
  `--disable-browseros-extensions` counts: it orphan-uninstalls the extension;
- remove the hosts lines, recreate `current_version`, or update the extension.

To lift the freeze: delete the two hosts lines (or restore `hosts.bak` from the backup folder),
then run `ipconfig /flushdns`. Updates return within about 15 minutes and bring back the
monetized versions.

### GoatBrowser (the fork's own browser)

`bos_build` has a third product, `goatbrowser`: the neo stack (claw server, claw-app,
onboarding) under its own identity, installable beside BrowserOS neo. The design is in
`design/goatbrowser/browser-build-design.md`.

- Identity: `%LOCALAPPDATA%\GoatBrowser`, its own GUIDs/CLSIDs, ProgIDs `GoatHTML`/`GoatPDF`,
  scheme `goatbrowser`, ports CDP 9120 / proxy 9020 / server 9220.
- It never takes upstream browser, server or extension updates, sends no native metrics, and
  its server never rewrites agents' MCP configs or shared skills (`harnessReadOnly`).
- Its app is claw-app signed with GoatBrowser's own key, extension ID
  `bnmlkdgadhlnficokjebikdaaobpekpo`. The private key is
  `%USERPROFILE%\.goatbrowser\extension-key.pem`, passed as `GOATBROWSER_KEY`. Never commit it;
  losing it changes the ID and orphans the extension's data. It bundles no bug reporter.
- Build on Windows (VS 2022 with ATL/MFC, Windows SDK 10.0.28000) from a clean commit, with
  the Chromium checkout in `C:\src\goat\src` and `CHROME_BINARY` set for CRX packing:
  `browseros build --preset release --product goatbrowser --arch x64 --provision none
  --no-clean --resource-mode source --source-sha <HEAD> --no-sign --no-upload
  --chromium-src C:\src\goat\src --gn-arg is_official_build=false`.
- `tools/goatbrowser_icons.py` renders its icons from the claw-app mark paths.

## Repository layout

- `packages/browseros/`: the Chromium fork. `chromium_patches/` and `series_patches/` are the
  patch stack, `chromium_files/` adds new files, `CHROMIUM_VERSION` / `BASE_COMMIT` pin the base.
  `bos_build/` is the Python build and release CLI (`browseros`, run through uv); its
  `README.md` explains the planner, products and release flow.
- `packages/browseros-agent/`: the agent platform, one Bun workspace plus one Cargo workspace.
- `updates/{browser,extensions,server}/`: the appcast and extension feeds upstream publishes to
  `cdn.browseros.com`.
- `docs/`: the Mintlify docs site. `.internal-docs/` is a private upstream submodule; leave it
  uninitialized.

### Agent platform

`bos_build` ships two products, and each has its own server and extension:

- **BrowserClaw** (sold as BrowserOS neo; the installed app): `apps/claw-server` is the local
  MCP server in Rust (Axum, SeaORM over sqlite, billing, page hold), `apps/claw-app` is the WXT
  React extension "BrowserOS neo" (cockpit, skills, settings), `apps/claw-onboard` is onboarding.
- **BrowserOS**: `apps/server` is a Bun + Hono server (MCP tools, CDP, AI SDK agent loop),
  `apps/app` is the WXT extension (side panel chat, new tab), `apps/app-onboard` is onboarding.

Rust crates in `crates/`: `browseros-cdp` (CDP client), `browseros-core`, `browseros-mcp`,
`browseros-decide`, `claw-api` (HTTP contract types), `hosted-api`, `harness-integrations`
(setup for AI coding harnesses), and `neo-sdk/*`, the hosted Neo implementation (neo-server,
neo-playwright, neo-snapshot, neo-takeover and others, each listed in the root `Cargo.toml`).

Cross-language contracts are generated, never edited by hand: `packages/claw-api-client` comes
from the `claw-api` crate (`bun run codegen:claw-api`; `codegen:claw-api:check` fails on drift).
`codegen:hosted-api` and `codegen:neo-sdk-api` work the same way. Regenerate after changing
contract types.

Database migrations live in `apps/claw-server/src/db/migration.rs`. An older server opens a newer
database read-forward (`MigrationOutcome::DatabaseAhead`), which is what lets the pinned 0.0.93
run on data written by 0.0.104. Keep migrations additive: new tables, nullable or defaulted
columns.

## Commands

Bun only (no npm, yarn or pnpm). From `packages/browseros-agent/`:

- `bun install`
- Before pushing: `bun run check && bun test` (`check` = biome lint + typecheck + fallow)
- `bun run lint:fix`, `bun run typecheck`
- Rust: `bun run lint:rust`, `bun run fmt:rust`, `bun run test:rust`, `bun run build:rust`
- One TS test file: `bun test <path>`; one Rust test: `cargo test -p <crate> <test_name>`
- Claw server binary: `bun run build:claw-server:native` (`cargo build --release -p claw-server`)
- Dev loop: `bun run dev:claw:watch` (BrowserClaw) or `bun run dev:watch` (BrowserOS)
- Contract suites: `bun run test:claw-mcp-contract`, `bun run test:claw-api-contract`,
  `bun run test:neo-spec`
- Live browser tests need a real browser: read "Live browser tests" in
  `packages/browseros-agent/CLAUDE.md` before choosing a launcher.

Browser build, from `packages/browseros/` (a full build needs a Chromium checkout and hours of
compile):

- Once: `uv sync`, then `cp .env.example .env`
- `uv run browseros build --preset release --show-plan`: prints the steps and the env vars they
  need; no checkout required
- `uv run browseros build --preset debug --product browserclaw --chromium-src <path>`
- `uv run browseros dev doctor`: checks the patch stack

Git hooks (`lefthook.yml`): commit messages must be Conventional Commits; pre-commit runs biome
on staged files under `packages/browseros-agent/` and warns about TS files over 400 lines.

## Nested guides

Read the one for the area you touch; each overrides this file for its folder.

- `packages/browseros-agent/CLAUDE.md`: monorepo conventions, live browser tests, remote heavy
  jobs, code comment rules
- `packages/browseros-agent/apps/server/CLAUDE.md`, `packages/browseros-agent/apps/app/CLAUDE.md`
- `packages/browseros-agent/crates/neo-sdk/CLAUDE.md` (plus `STYLE.md` and `check.sh`)
- `packages/browseros-agent/crates/neo-sdk/neo-server/docker/CLAUDE.md`
