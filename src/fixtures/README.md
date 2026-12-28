# Save fixtures

Real saves, not hand-written ones. Each was produced by booting the shipped
build from its own commit, playing three plazas for a few minutes, and dumping
what `saveData()` actually wrote:

| File | Build | Commit | Note |
| --- | --- | --- | --- |
| `save-1.5.json` | 1.5 | `e154aa7` | no `offAt` / `offUsed` — the daily offline budget did not exist yet |
| `save-1.6.json` | 1.6 | `3c326d3` | the last version-1 format |

`src/smoke.cjs` migrates both on every run and checks that nothing a player
earned is lost. Regenerate with `/tmp/gensave.cjs <rev> <out>` if that script is
revived; do not edit these by hand, or they stop being evidence of anything.
