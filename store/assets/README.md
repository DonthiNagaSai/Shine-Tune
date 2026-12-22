# Play Store listing assets

Rebuild with `python3 tools/store_assets.py` (add `--shots` to re-render the
screenshots), or check the committed files with `--verify-only`.

| Asset | Size | Mode | Notes |
| --- | --- | --- | --- |
| `feature-graphic-1024x500.png` | 1024×500 | RGB | no alpha |
| `play-icon-512.png` | 512×512 | RGBA | the one asset that keeps alpha |
| `screenshot-*.png` | 1080×1920 | RGB | no alpha, 9:16 |

Screenshots are rendered headlessly from the repo's `index.html`, so they
always match the committed build. They show early-game play and undersell the
game — replace them with real phone captures once there is a developed plaza
to photograph. Play accepts 2–8 phone screenshots; games want at least 3 at
1080×1920 to qualify for Google's featuring formats.

The 9:16 shape is deliberate. Play's limit on long-vs-short side is documented
inconsistently (2.0× in places, 2.3× in others), and a phone's own capture is
often 2.2×. 1080×1920 is 1.78×, inside every version of the rule.
