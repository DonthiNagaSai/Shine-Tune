// Copies the built game into www/ and appends the native bridge.
// Run from app/:  npm run copy:web
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");

const BRIDGE = `
<script>
/* Hardware back button: let the game close a sheet or pause; exit only when it
   says it has nothing left to close. */
(function () {
  function wire() {
    var app = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!app || !app.addListener) return;
    app.addListener("backButton", function () {
      var handled = window.ShineTuneBack && window.ShineTuneBack();
      if (!handled) app.exitApp();
    });
  }
  if (window.Capacitor) wire();
  else document.addEventListener("DOMContentLoaded", wire);
})();
</script>
`;

const html = readFileSync(join(root, "index.html"), "utf8");
if (!html.includes("</body>")) throw new Error("index.html has no </body>");
const out = html.replace("</body>", BRIDGE + "</body>");

mkdirSync(join(here, "..", "www"), { recursive: true });
writeFileSync(join(here, "..", "www", "index.html"), out);
writeFileSync(join(here, "..", "www", "privacy.html"), readFileSync(join(root, "privacy.html")));
console.log(`www/index.html written (${Math.round(out.length / 1024)} KB)`);

// Rebuild launcher resources at every sync so the Android APK always uses the
// approved artwork in resources/, not an older set of checked-in density PNGs.
// sharp is already pinned by @capacitor/assets in package-lock.json.
const sharp = createRequire(import.meta.url)("sharp");
const art = join(here, "..", "resources", "icon.png");
const foreground = join(here, "..", "resources", "icon-foreground.png");
const background = join(here, "..", "resources", "icon-background.png");
const res = join(here, "..", "android", "app", "src", "main", "res");

// The resource is already padded on a transparent 108dp-equivalent canvas.
// Keep all substantial foreground pixels inside the 66dp safe circle; reject
// an accidental full-bleed or double-padded replacement before producing APKs.
const fgMeta = await sharp(foreground).metadata();
if (!fgMeta.hasAlpha || fgMeta.width !== 1024 || fgMeta.height !== 1024) {
  throw new Error("Adaptive foreground must be a transparent 1024×1024 PNG.");
}
const fgPixels = await sharp(foreground).ensureAlpha().raw().toBuffer();
let visible = 0, maxRadius = 0;
for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
  if (fgPixels[(y * 1024 + x) * 4 + 3] < 64) continue;
  visible++;
  maxRadius = Math.max(maxRadius, Math.hypot(x - 511.5, y - 511.5));
}
if (visible < 1024 * 1024 * .05 || maxRadius / 1024 * 108 > 33) {
  throw new Error("Adaptive foreground is empty, too small, or extends outside the 66dp safe circle.");
}
console.log(`Adaptive foreground validated: radius ${(maxRadius / 1024 * 108).toFixed(2)}dp (limit 33dp).`);

// Match the adaptive viewport for the pre-Android-8 round fallback while
// keeping the selected square icon untouched for legacy and store artwork.
const composed = await sharp(background).resize(1024, 1024)
  .composite([{ input: foreground }]).png().toBuffer();
const roundViewport = await sharp(composed).extract({ left: 171, top: 171, width: 682, height: 682 }).png().toBuffer();

const densities = { ldpi: .75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [density, scale] of Object.entries(densities)) {
  const dir = join(res, "mipmap-" + density);
  mkdirSync(dir, { recursive: true });
  const size = Math.round(48 * scale);
  const layer = Math.round(108 * scale);
  const square = await sharp(art).resize(size, size).ensureAlpha().png().toBuffer();
  writeFileSync(join(dir, "ic_launcher.png"), square);
  // Antialiased circular legacy launcher variant.
  const mask = Buffer.alloc(size * size * 4, 255);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const distance = Math.hypot(x + .5 - size / 2, y + .5 - size / 2);
    mask[(y * size + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, size / 2 + .5 - distance)));
  }
  await sharp(roundViewport).resize(size, size).ensureAlpha().composite([{ input: mask, raw: { width: size, height: size, channels: 4 }, blend: "dest-in" }])
    .png().toFile(join(dir, "ic_launcher_round.png"));
  await sharp(foreground).resize(layer, layer).png().toFile(join(dir, "ic_launcher_foreground.png"));
  await sharp(background).resize(layer, layer).png().toFile(join(dir, "ic_launcher_background.png"));
}
// Android 8+ displays the central 72dp of the 108dp layers. The foreground
// artwork already fits the 66dp safe circle; an extra XML inset would shrink it twice.
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
const adaptiveDir = join(res, "mipmap-anydpi-v26");
mkdirSync(adaptiveDir, { recursive: true });
for (const name of ["ic_launcher", "ic_launcher_round"]) {
  writeFileSync(join(adaptiveDir, name + ".xml"), adaptive);
}
console.log("Generated 6 launcher icon densities and adaptive icons.");
