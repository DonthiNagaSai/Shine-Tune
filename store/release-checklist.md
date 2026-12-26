# Shine & Tune — initial Play Store release checklist

Prepared 21 December 2026. This is a draft for developer review, not a submitted store declaration. The developer approved the release-preparation changes; PR #4 is merged to main.

## Build and privacy

- [x] Selected launcher artwork is included in the Android build pipeline.
- [x] Adaptive icon foreground is transparent and padded, fitting within Android's 66dp safe circle. The original square and Play Store artwork remain unchanged; circular and rounded-square masks were previewed locally.
- [x] Privacy policy is available on the start screen and pause menu, with localized navigation labels; policy text is in English.
- [x] The policy is packaged offline in Android assets.
- [x] Android backup and device-transfer exclusions are configured. Progress may not restore on another device.
- [x] Local source smoke tests cover privacy navigation and gameplay regression cases.
- [x] CI [run 10](https://github.com/DonthiNagaSai/Shine-Tune/actions/runs/50894941513) passed at fc8bdb1: debug APK, unsigned AAB, and bundled privacy policy verification.
- [x] PR [run 11](https://github.com/DonthiNagaSai/Shine-Tune/actions/runs/50899402000) and main [run 12](https://github.com/DonthiNagaSai/Shine-Tune/actions/runs/50899990951) passed with the corrected adaptive foreground and build-time safe-zone check (32.21dp radius, 33dp limit).
- [ ] Install the new APK on real phones. Confirm new launcher icon, offline privacy screen, hardware Back, saved progress across restarts, gameplay performance, and a full first session. Test a smaller phone and a newer Android version.
- [x] Verified the revised public privacy policy at https://donthinagasai.github.io/Shine-Tune/privacy.html and the privacy dialog on the deployed web game.
- [ ] Securely create or select the developer's upload keystore. Sign the release AAB; verify the signature and package name. Do not commit passwords or private keys to GitHub. Retain a secure backup of the key.
- [x] Merged approved [PR #4](https://github.com/DonthiNagaSai/Shine-Tune/pull/4) into main at b56680d. Run 12 produced the [debug APK](https://github.com/DonthiNagaSai/Shine-Tune/actions/runs/50899990951/artifacts/17480487027) and [unsigned release AAB](https://github.com/DonthiNagaSai/Shine-Tune/actions/runs/50899990951/artifacts/17480641614). Subsequent checklist-only edits do not change the app binaries.

## Listing draft

- App name: Shine & Tune
- Package: com.donthinagasai.shinetune
- Category: Game / Simulation
- Short description: Wash, fix and serve across six busy plazas. Build your own service empire.
- Full description: see [store-listing.md](store-listing.md); check against the final build.
- Support: use the developer support address shown in the privacy policy; confirm it is monitored.
- Assets: selected 512×512 icon, 1024×500 feature graphic, and at least two real gameplay screenshots (prefer 4–6 portrait screenshots showing the early game and expanded plazas). Preview graphics are not a substitute for phone testing.

## Draft App content answers — confirm in Play Console

| Item | Draft based on current source |
| --- | --- |
| Ads | No |
| App access | All game features accessible without sign-in; no account required |
| Data safety | No user data collection or sharing by the game. Verify the final build and all plugins before declaring. Progress is stored locally; no advertising or analytics SDKs in the reviewed package. |
| Account deletion | No accounts are created. Player can clear local app data in Android settings. |
| Privacy policy | Public URL above and in-game screen. Support emails are handled separately as described in the policy. |
| Content rating | Complete the IARC questionnaire truthfully for the game; Google determines actual rating. |
| Target audience | Developer must choose actual intended age groups. Cartoon visuals and pets may appeal to children; do not select a higher age group solely to avoid Families policy. |
| Financial features / health / government | No such features in the reviewed game. Confirm final questionnaire wording. |

## Play Console and testing

- [ ] Complete account identity and device verification if requested.
- [ ] Create the app entry and complete listing, store assets and required policy forms.
- [ ] Upload the signed AAB to an internal test; inspect Play's pre-launch report and fix problems.
- [ ] Prepare at least 12 real testers. New personal developer accounts subject to Google's testing rules need 12 testers opted in continuously for at least 14 days on a closed test. Recruit a few extras, collect feedback, and keep notes.
- [ ] Apply for production access when eligible; respond to Google's questions about testing, feedback and release readiness. Approval is not automatic.
- [ ] Submit the approved release only after production access and all required checks are complete.

Official references:
- [New personal account testing rules](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756)
- [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Prepare your app for review](https://support.google.com/googleplay/android-developer/answer/9859455)
