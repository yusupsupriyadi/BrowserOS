# Personal fork CLAUDE.md and installed app rollback

## Summary

Declared this repo a personal-use fork that keeps upstream monetization out, and recorded the
rollback of the installed BrowserOS neo (outside the repo) to server 0.0.93 + extension 0.2.56.0.

## Changes

- `CLAUDE.md`: new root guide: fork purpose, upstream changes to keep out (#3585 ultrafast,
  #3096 working overlay, #3878 profile gating), installed app pin and undo steps, repo layout,
  commands, nested guides.

## Decisions

- Installed app pinned to the built-in server 0.0.93 (`949a660f2`) and extension 0.2.56.0
  (`b04405ad9`); updates frozen by a hosts block of `cdn.browseros.com`.
- Source is not stripped yet; future upstream syncs are selective.

## Verification

- Installed server `startup.json` reports 0.0.93; `browser_profiles list` shows all four profiles;
  no `<browseros-agent-overlay>` after an agent click; no OTA download after a 15-minute cycle.
- `git diff --check` on the new files: clean.

## Limitations

- The hosts block also stops browser security updates.

## Follow-up

- Strip or revert the monetization code in source if the owner builds from this fork.
