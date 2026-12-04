# Adopt non-monetized upstream fixes

## Summary

Reviewed the open upstream issues (60) and PRs (87) of browseros-ai/BrowserOS, plus the one commit upstream main gained after our base (`86d302c2e`, eval tooling, not relevant). Adopted the three changes that help a local Windows neo user and carry no plan, billing or upsell code.

## Changes

- `crates/browseros-core/src/snapshot/render.rs`, `packages/browser-core/src/core/snapshot/render.ts`: checkbox and radio state now render from Chrome's tristate strings. Real Chrome sends `"true"`, which the renderers never matched (upstream #3161, fixes #3157).
- `apps/claw-app/components/theme-provider.tsx` (+ new test): Match browser follows an Appearance Mode change without hiding the tab (upstream #3838). Also fixed a `globalThis` cast in the PR's test that tsc rejected.
- `Cargo.lock`: rustls 0.23.41 -> 0.23.43 (upstream Dependabot #2889). 0.23.48 needs a newer Rust than the workspace MSRV 1.94. As a side effect, the resolver moved tempfile's getrandom from 0.4.3 to the 0.3.4 already in the lockfile.

## Decisions

- Skipped:
  - monetization: #2960, #3799;
  - data deletion: #3266, the legacy replay sweep, because the owner keeps their history;
  - faster extension updates: #2814, which conflicts with the update freeze;
  - Chromium-only patches: #3514, #3879, #3516, #2634;
  - already fixed in our tree: #2587, which `resolve_time_wait_ms` covers;
  - superseded: #3765, #3530, #3111;
  - other product, OS or hosted-only PRs.
- #2925 (allow Sec-Fetch headers from Electron clients) is skipped: it weakens the browser-request check and the owner has no Electron MCP client.

## Verification

- `cargo test -p browseros-core -p browseros-decide -p browseros-mcp -p claw-server --no-fail-fast`: all pass except the 4 known `dev_mode_provisioning` failures (Windows `env_clear()`, os error 10106). claw-server: 1085 passed.
- After the rustls bump, `cargo test --locked -p claw-server -p browseros-mcp -p browseros-core --no-fail-fast`: 1802 passed, the same 4 known failures.
- `bun test` render.test.ts: 10 pass. theme-provider.test.tsx: 4 pass. claw-app `tsc --noEmit`: clean. biome: clean.

## Limitations

- No live browser smoke test: `test:browser` does not support Windows, and the fork build is not installed in the owner's BrowserOS neo (still 0.0.93).
- Found but not acted on, per the owner:
  - the installed browser's MCP proxy listens on `0.0.0.0:9010/9011`, with a Public-profile inbound allow rule (#2424, #3205);
  - #2591, Windows TCP leak;
  - #3542, metrics without opt-out.

## Follow-up

- Consider a firewall block for TCP 9010-9011 if the owner changes their mind.
