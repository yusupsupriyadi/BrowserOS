# Remove the agent cursor and click ripple

## Summary

Agent input over MCP no longer draws the animated cursor or click ripple into pages. The fork drops the pointer at MCP dispatch. The owner's installed BrowserOS neo now runs a self-built 0.0.93 server with the same one-line change.

## Changes

- `apps/claw-server/src/api/mcp/dispatch.rs`: the browser view handed to tools no longer carries `Pointer`. This was the only place claw-server turned the pointer on, so clicks also skip its 400 ms glide.
- `CLAUDE.md`: records that the installed built-in server exe is now self-built, and where the official one is kept.
- Installed app, outside the repo:
  - built 0.0.93 from `949a660f2` with the same change (`cargo build --release --locked --target x86_64-pc-windows-msvc`);
  - swapped it into `BrowserClawServer\default\resources\bin\browseros-claw-server.exe`;
  - the official exe and restore steps are in `BrowserOS-rollback-2026-12-04\server-builtin-0.0.93\`.

## Decisions

- Built from the installed version's own commit instead of the fork's `main`. The schema and code stay identical to what was running, so the owner's database and history are untouched.
- Restarted via `POST /system/shutdown`. The browser relaunches its bundled server right away, so BrowserOS itself stayed open.

## Verification

- Fork: `cargo test --locked -p claw-server --no-fail-fast`: 1085 passed, plus the 4 known `dev_mode_provisioning` Windows failures. `cargo fmt --check`: clean. Clippy on claw-server: only the existing Windows dead-code errors in `services/neo`.
- Patched 0.0.93, isolated run: `--version` 0.0.93, health 200, 27 MCP tools (same as installed), clean shutdown.
- Live, Dev profile, active test tab:
  - before the swap, an MCP hover added `browseros-agent-pointer` to the page;
  - after the swap, hover and click added none;
  - the click still landed;
  - `browser_profiles` lists all 4 profiles.

## Limitations

- The installed server is unsigned and has no PostHog or Sentry key, so analytics and crash reports are off.

## Follow-up

- none
