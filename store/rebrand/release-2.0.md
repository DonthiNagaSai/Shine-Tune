# Motor City Empire 2.0 — release preparation

Commit `575016c` on `chapter-2`. Prepared 2 January 2027. Not merged, not
uploaded, not submitted.

## What to do with this

1. Download `shine-and-tune-release-unsigned-575016c` from
   [run 53314878456](https://github.com/DonthiNagaSai/shine-tune/actions/runs/53314878456).
2. Sign it in your own terminal with the existing upload key. The keystore and
   its password stay with you; I never ask for either and never handle them.
3. Install `shine-and-tune-debug-575016c` on your phone and do the device test.
4. If the device test is clean, upload the signed AAB to the alpha track and
   press Submit yourself. I don't tick legal attestations or press the final
   button on your behalf.

## Release identity

| | |
| --- | --- |
| Version name | 2.0 |
| Version code | 8 |
| Package | `com.donthinagasai.shinetune` — unchanged since 1.0 |
| Signing | your existing upload key — unchanged |
| Release bundle | 3,932,832 bytes (3.75 MB) |
| Debug APK | 4,937,102 bytes (4.70 MB), installs as *Motor City Empire — Dev* |

The package name and key are why this lands as an update on a player's phone
rather than a second game beside the one they have.

## Checks run on this commit

**Regression — 89 push tests, 108 release tests, no failures.** Both suites run
in CI on every push. The committed page is byte-identical to a fresh build, so
what the bundle contains is what the tests ran against.

**Progress retained.** Real 1.5 and 1.6 saves, dumped from the shipped builds
and kept as fixtures, come through 2.0 with every plaza, coin total, finished
flag, daily objective, achievement and language setting intact.

**Chapter unlock holds in production.** Refused on a fresh game; refused at
every count of finished plazas short of the full six; refused for a hand-edited
save naming Fuel & Go; refused for one with a raised `maxP`. The dev unlock is
off in the shipped page and CI asserts it before it builds the release. The
`.dev` suffix and the Dev label exist only in the debug source set.

**Branding.** Title screen and launcher read Motor City Empire. 24 icon files
across six densities, all correctly sized, adaptive background fully opaque and
not inset, nothing clipped under circle, squircle or rounded-square masks. 13
splash variants, all WebP, dark in both themes. Android 12+ splash configured
in `values-v31`, so the branding actually appears on a modern phone. The page
opens on the splash navy and hands over to the plaza once a frame is drawn.

**Languages.** All 180 keys present in all seven, none blank. Nothing that
cannot wrap is too wide at 360 dp. Checked on screen in Telugu, Hindi and
Arabic at 360×780.

**Progression.** Every plaza in both chapters played through to completion with
each gate opening in turn: Chapter 1 30.5 h, Chapter 2 39.7 h, 70.2 h in total.
No economy numbers were changed for this release.

**Store assets.** 512 listing icon, 1024×500 feature graphic, four 1080×1832
screenshots from developed plazas in both chapters, listing copy and release
notes — all under `store/rebrand/`, beside the 1.0 assets rather than over
them.

## Found while preparing this

One splash was still a PNG: the unqualified `drawable/splash.png`, which a
device falls back to when it matches no density. The earlier conversion globbed
`drawable-*/` and skipped it. 80 KB became 11 KB, and the check now walks every
folder whose name begins `drawable`.

## Still open

`store/rebrand/known-issues.md` is the standing list. The two that bear on this
release:

- **No device testing has happened yet.** Everything above the web layer was
  checked by reading the build and its resources. The icon in your launcher,
  the splash timing and touch feel are yours to confirm.
- **1.6 was never submitted.** It sits in the Play Console as version code 7
  with "Submit 1 change for review" unpressed. 2.0 carries the same offline fix
  and supersedes it, so nothing is lost by leaving it.
