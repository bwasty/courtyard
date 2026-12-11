# Changelog

What changed on the public site, newest first. Releases are dated by when they were published; there are no version numbers.

## 2026-12-11 (3) · [open this version](https://bwasty.github.io/perennial/v/2026-12-11-3/)

### Improvements
- Fountain: deeper, clearer water, with light patterns on the basin floor that follow the sun and the moon.

### Bug Fixes
- Options: if WebGPU doesn't start on your computer (a black screen), the next load goes back to WebGL by itself and says so in the options.
- WebGPU: no more seconds-long black screen on the first start. The graphics are prepared behind a short "Preparing graphics…" note, and the space appears once it runs smoothly.

## 2026-12-11 (2) · [open this version](https://bwasty.github.io/perennial/v/2026-12-11-2/)

### New Features
- Options: a small gear button at the bottom right. Under Graphics you can try three.js's new WebGPU renderer (experimental: signs and verses don't show there yet).
- With WebGPU, a fountain can stand in the pool: a stone basin with flowing water, simulated as about 31,000 particles (from the particle-fluids library). Turn it on in the options.

### Technical
- The renderer is now swappable: the custom shaders and the render setup sit behind one seam, so the same space runs on WebGL and WebGPU.

## 2026-12-11 · [open this version](https://bwasty.github.io/perennial/v/2026-12-11/)

### New Features
- This list of changes is now a page on the site, linked from the landing page's footer.
- Zendō: the ensō on the scroll is a real one, by Taidō Sōtō (19th century, public domain at the Minneapolis Institute of Art).

### Improvements
- Zendō: the ensō scroll is bigger and hangs flush under the beam, so the circle reads from the door.
- Quest: the controls help no longer appears empty with its text popping in late, and the controller help comes up before you enter VR.
- Landing page: talking in small groups comes first, shared silence second.
- README: controls for every platform and a table of URL parameters; the zendō and the temple described.
- Faster on phones and the Quest: distant grass is drawn thinner, which you can hardly see (about 15 % less frame time in the overview).
- Faster while you stand still (most of the time here): shadows are redrawn only when something moves or the light changes.
- Smoother switch between dusk and night (it used to stutter, most of all on the Quest).

### Technical
- The last three releases stay online, each linked from this changelog.

## 2026-12-08 (2)

### New Features
- A hanukkiah during Hanukkah, left of the pool: about 3.3 m of brass, with one more candle each night, lit after dark. It stands from a week before to a week after the eight nights (dates from the Hebrew calendar); `?hanukkah=0–8` overrides.

## 2026-12-08

Everything since the first preview.

### New Features
- New name: **Perennial** (was Courtyard), at bwasty.github.io/perennial. Byline: "Many paths, one quiet place."
- Landing page at `/`, the space at `/space/`; dark mode following the system, with a sun/moon button; a GitHub button.
- The zendō (east): a Japanese Zen hall and a dry garden you can rake.
- The Shiva temple (west): gateway tower, liṅga in the sanctum, Naṭarāja (the Cleveland Museum of Art's open-access scan of a Chola bronze).
- The south gate: a fan of raked gravel and two gateposts.
- Die Losungen: the day's watchwords on a screen in the Saal, with the Herrnhuter Brüdergemeine's notice.
- Sound: breeze, pool drops, crickets at night, a singing bowl for each candle (off until you turn it on).
- Phones and tablets: a thumb stick, icon buttons, tap to walk.
- Gamepads, including the Steam Deck in Game Mode.
- The Herrnhut Advent star in the Saal during Advent; a moon at night.

### Improvements
- Click or tap the ground to walk there.
- The pool reflects like water (physical Fresnel) and mirrors the courtyard.
- Baked ambient occlusion on every device.
- VR on the Quest at a near-locked 90 fps, with 4× MSAA; comfort controls (snap turn, seated lift).
- Reloads keep your place (`?at=` in the address bar).
- The frame-rate counter is hidden by default (`F` or `?fps=1` shows it).

### Bug Fixes
- No dark blotches under the pool's rim.
- Z-fighting at the temple door and the zendō's veranda.
- The candle button no longer flashes while the page loads.

## 2026-12-07

### New Features
- First public preview: the courtyard (cloister, garden, almond tree, reflecting pool with candles), dusk ⇄ night, and the Saal after the Moravian Kirchensaal in Herrnhut. Desktop and VR.
