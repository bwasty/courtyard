# Perennial: a sacred meeting space (prototype)

*This README may be out of date; the [landing page](https://bwasty.github.io/perennial/) is kept current.*

**▶ Walk it in your browser: https://bwasty.github.io/perennial/**

A quiet, walkable courtyard with a cloister, a garden and a reflecting pool. Paths lead out to houses for different traditions: the Saal to the north, a Zen meditation hall to the east, a Shiva temple to the west; the south path is the way in. It's procedural three.js (no photo textures; one scanned statue and one scanned ink painting) and runs in any WebGL browser on desktop or phone, with VR available where the device supports it.

[![The Saal, from dusk into night](media/saal.webp)](https://bwasty.github.io/perennial/media/saal.mp4)

*A walk into the Saal, then dusk to night: the window patches climb the wall as the sun sets and the chandeliers light. [Full-quality MP4](https://bwasty.github.io/perennial/media/saal.mp4) (22 s).*

## The Saal

The first house you can enter is the **Saal**, at the end of the north path. It's modelled after the **Kirchensaal of the Moravian Church (Herrnhuter Brüdergemeine) in Herrnhut**, Saxony: a hall, not a church. Everything is white. The benches run across the room and face a plain table with a green cloth set at the middle of the long wall. There's no altar, pulpit or images. The tall arched windows are small-paned and hung with curtains, and the ceiling is coved. There's a scrubbed pine floor, an organ gallery at one end and brass chandeliers. It was built from reference photos for proportion, palette and light; nothing in it is a photo texture.

- [Stand at the Saal door and walk in](https://bwasty.github.io/perennial/space/?at=0,-44)
- [View from the entrance](https://bwasty.github.io/perennial/space/?view=saal) · [Toward the organ gallery](https://bwasty.github.io/perennial/space/?view=saal-gallery) · [By candlelight](https://bwasty.github.io/perennial/space/?view=saal&night=1) · [From outside](https://bwasty.github.io/perennial/space/?view=saal-out)

| | |
|---|---|
| ![The Saal by day: white benches facing the table with the green cloth](media/saal-day.jpg) | ![Toward the organ gallery, with sun patches from the windows](media/saal-gallery.jpg) |
| ![The Saal at night, lit by the brass chandeliers](media/saal-night.jpg) | ![The Saal from outside: hipped roof, ridge turret, cypresses](media/saal-outside.jpg) |

## The courtyard

| | |
|---|---|
| ![The reflecting pool at dusk under the almond tree](media/pool-dusk.jpg) | ![The pool at night, ringed by candles, with fireflies](media/pool-night.jpg) |

![The whole cloister with its four spoke paths](media/cloister.jpg)

More views: [the pool](https://bwasty.github.io/perennial/space/?view=pool) · [under the almond tree](https://bwasty.github.io/perennial/space/?view=tree) · [the arcade](https://bwasty.github.io/perennial/space/?view=arcade) · [overview](https://bwasty.github.io/perennial/space/?view=overview) · [at night](https://bwasty.github.io/perennial/space/?view=pool&night=1)

The **zendō** (east) is a Japanese Zen hall with sitting platforms, shoji and an ensō scroll (a real one, by Taidō Sōtō, 19th century, public domain at the Minneapolis Institute of Art), and a dry garden you can rake. The **Shiva temple** (west) has a gateway tower, a liṅga in its sanctum and a Naṭarāja (the Cleveland Museum of Art's open-access scan of a Chola bronze). Views: [the zendō](https://bwasty.github.io/perennial/space/?view=zendo) · [inside](https://bwasty.github.io/perennial/space/?view=zendo-in) · [the dry garden](https://bwasty.github.io/perennial/space/?view=zendo-garden) · [the temple](https://bwasty.github.io/perennial/space/?view=temple) · [inside](https://bwasty.github.io/perennial/space/?view=temple-in) · [Naṭarāja](https://bwasty.github.io/perennial/space/?view=nataraja)

## Controls

The on-screen help shows the controls for your device and fades after a while; the round **i** button at the bottom left brings it back.

| | |
|---|---|
| **W A S D** / arrows | walk (**Shift**: faster) |
| drag | look around |
| click the ground | walk there (any key takes over) |
| click a link | open it (the Losung's notice in the Saal) |
| wheel | zoom |
| **T** | dusk ⇄ night, slowly (also the sun/moon button) |
| **C** | light a candle, by the pool |
| **H** | hide text |
| **F** | frame-rate counter |
| **M** | sound on/off (also the speaker button; off at first, your choice is remembered) |
| **Enter** | fullscreen (also the button at the bottom right) |
| gear button | options: Graphics (WebGL, or WebGPU, experimental) and the fountain in the pool (WebGPU only); a change reloads the page and is remembered |

In the zendō's dry garden, click the rake leaning on the wall to take it; holding it, you can step onto the gravel and drag across it to rake. Click it or its place to put it back.

### On a phone or tablet

Turn it sideways. A ring at the bottom left is your thumb stick: touch anywhere on the left side and it follows your thumb; pull further to walk faster. Drag on the right side to look around, pinch to zoom, tap the ground to walk there. The buttons on the right light a candle (by the pool), switch dusk ⇄ night, toggle sound and go fullscreen.

### With a gamepad

Any gamepad your browser recognises with the standard layout works:

| | |
|---|---|
| left stick | walk |
| right stick | look around |
| either trigger, or left-stick click | walk faster |
| **A** | light a candle |
| **B** | dusk ⇄ night |
| **X** | frame-rate counter |
| **Y** | hide text |
| **Start** | fullscreen |

Press any button once after the page has loaded: browsers only reveal a gamepad to a page after that.

### On a Steam Deck

The Deck runs it well (90 fps), but Steam normally turns the Deck's controls into keyboard and mouse for a browser, so only the left stick works. To get the full gamepad:

1. In Desktop Mode, install **Google Chrome** from the Discover store.
2. Give Chrome access to controllers, once. Open **Konsole** and run:
   `flatpak --user override --filesystem=/run/udev:ro com.google.Chrome`
3. In Steam, add Chrome to your library: **Games → Add a Non-Steam Game to My Library…** and pick Google Chrome.
4. In the library, open Chrome's **controller settings** and pick the template **Gamepad with Mouse Trackpad**.
5. Switch to **Game Mode**, start Chrome from your library and open https://bwasty.github.io/perennial/ . Press **Start** for fullscreen.

It has to be Game Mode: in Desktop Mode, Steam keeps its keyboard layout for the browser window even when Chrome was started from Steam. If only the left stick works, check those last two steps; if Chrome was already open in the background, close it completely first.

### In VR

Open the page in your headset's browser (tested on a Quest 3S) and press **Enter VR**. A controls card shows for the first seconds; **hold either grip** to see it again.

| | |
|---|---|
| left stick | walk, in the direction you look |
| right stick left/right | turn in 30° steps |
| either trigger, or left-stick click | walk faster |
| **A** | light a candle (in the courtyard) |
| **B** | dusk ⇄ night |
| **X** | frame-rate counter |
| **Y** | re-level your eye height (if you're sitting, it lifts you to standing height) |
| grip, held | show the controls |

There's no pointing in VR yet, so links and the rake need a mouse or touch.

## URL parameters

The space lives at `https://bwasty.github.io/perennial/space/`. Combine parameters with `&`.

| | |
|---|---|
| `?at=x,z[,yaw[,pitch]]` | start position in metres (yaw and pitch in radians). The address bar updates as you walk, so a reload, a bookmark or a pasted link keeps your place, in VR too. |
| `?view=<name>` | a fixed camera: `overview`, `pool`, `pool-down`, `tree`, `hanukkiah`, `moon`, `arcade`, `gate`, `south-fan`, `saal`, `saal-gallery`, `saal-out`, `losung`, `star`, `zendo`, `zendo-in`, `zendo-garden`, `temple`, `temple-in`, `nataraja` |
| `?night=1` | start at night |
| `?date=YYYY-MM-DD` | pretend it's that day: the daily Losung, the Advent star and the hanukkiah follow it |
| `?star=1` / `0` | Advent star on or off, whatever the date (`&starcolor=white` for an all-white one) |
| `?hanukkah=0`–`8` | hanukkiah hidden (`0`) or with that many candles |
| `?ui=0` | no text or buttons (for screenshots) |
| `?fps=1` | show the frame-rate counter from the start |
| `?sound=0` | no sound at all |
| `?renderer=webgpu` | experimental: three.js's WebGPU renderer (signs and verses not shown yet); `webgl` is the default. Overrides the options menu |
| `?fountain=1` | with `?renderer=webgpu`: a fountain basin with flowing water in the pool. Overrides the options menu |
| `?lite=1` | low-end mode: less grass, a smaller shadow map and reflection, pixel ratio 1 |
| `?pr=<n>` | pin the pixel ratio (by default min(device ratio, 1.5); the page lowers it to 1.0, then halves the grass, if frames are missed) |
| `?ao=0` | no ambient occlusion (default: baked); `?ao=gtao` for the older screen-space version |
| `?samples=<n>` | MSAA samples on desktop (default 4; `0` uses SMAA instead) |
| `?xrhz=<n>` | VR frame rate (default 90, e.g. `72`) |
| `?seated=0` | VR: keep your real floor height (no seated lift) |

## Feedback, ideas and prompt requests

This is one curated place, not a platform: there are no user-built worlds and no scripting. But it's meant to grow with the people who visit, so your input is very welcome. Please use [GitHub Issues](https://github.com/bwasty/perennial/issues):

- **Something broken or slow:** say what device and browser you used, and where you were (the URL keeps your position, so just paste it). A screenshot with the frame-rate counter (**F**) helps a lot.
- **Impressions:** what felt right, what felt off, what you missed. Short is fine.
- **Ideas:** a room, a text, a practice, a feature. Tell us why it would matter to you.
- **Prompt requests:** the source is private, so pull requests aren't possible. Instead, write the change as the *prompt* you'd give a coding agent: what should change, why, and how to tell it worked. Most of this project is built by AI agents under human direction, so a good prompt is the most useful form of contribution: it shows the intent, which is what gets reviewed, and it can be run, adjusted and verified here. The idea comes from [Peter Steinberger](https://steipete.me/) ([discussion](https://x.com/GergelyOrosz/status/2010683228961509839), [background](https://www.coderabbit.ai/blog/show-me-the-prompt-what-to-know-about-prompt-requests)).

All sincere paths are welcome here, including none. Please keep issues kind and on topic.

---

This repository holds only the built site. The source is private for now. What changed when: [CHANGELOG.md](CHANGELOG.md).
