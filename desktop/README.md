# Desktop shell

A window with the game in it. Electron 45.8.2 (Chromium 156), nothing else.

- `npx vite build` then `node desktop/pack.mjs --dist=dist --out=<folder>`: a folder for Windows 64 bit, `Tenderloin74.exe` inside. Built on any system; Electron's own zip is checked against its published SHA-256.
- Not signed, no installer, no Steam code, nothing sent anywhere. Windows will warn about an unknown publisher.
- F11 or Alt+Enter: window or full screen. Start options: `--windowed`, `--query=quality=ultra`.

## Licenses in the package
| Part | License | Where its text is |
|---|---|---|
| Electron | MIT | `LICENSE` in the package |
| Chromium and everything in it (ffmpeg among it, LGPL 2.1, as the separate `ffmpeg.dll`) | BSD and others | `LICENSES.chromium.html` in the package |
| The game's own parts (three.js, Rapier, Basis Universal, fonts, sounds, pictures) | see there | `docs/licenses/`, copied to `game-licenses/` in the package |

## Not proven yet
It has never been started on Windows, and never with Steam. `in-process-gpu` is there for Steam's overlay on the word of other developers.
