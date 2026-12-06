# BLOODVOX

Voxel gore physics sandbox and Battle Royale. Everything runs in the browser from local
files — no installs, no accounts, nothing fetched from other sites.

## ▶ [PLAY BLOODVOX](https://glaxyias.github.io/bloodvox/)

Open that link in Chrome, Edge or Firefox. The game starts on its own; press **ENTER THE PIT**.

If the site will not load at all, use the single-file copy, which works offline once saved:

**[bloodvox-standalone.html](https://glaxyias.github.io/bloodvox/bloodvox-standalone.html)** — right-click, *Save link as…*, then double-click the saved file.


## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Aim |
| Left click | Fire / place block |
| Right mouse | Aim down sights / block |
| 1 – 0 | Weapon slots |
| Mouse wheel | Cycle weapons |
| Q | Building mode |
| T / Y / G | Edit / confirm / reset structure |
| Ctrl | Crouch |
| F | Weapon bash |
| R | Reload |
| Space | Jump |
| Shift | Sprint |
| Esc | Release the mouse (pause) |

## Modes

- **Free Fight** — sandbox arenas with waves, armed NPCs and the full loadout.
- **Build Battle** — 1v1 against an AI builder with walls, floors, ramps, roofs and edits.
- **Battle Royale** — drop into a 236×236 island with 100 bots, caches and a closing storm.
- **Ragdoll Lab** — the test bench for damage, dismemberment and ragdoll behaviour.

## Graphics

The game uses the browser's built-in 3D graphics. It runs on WebGL 2 and falls back to
WebGL 1 with lighter settings on older graphics cards. If the scene looks wrong, add
`?safe=1` to the address for lighter graphics, or `?compat=1` for the lowest, most
compatible settings.

## Local development

```bash
npm install
npm run dev        # http://localhost:3001
npm run build      # production build in dist/
npm run build:standalone   # single-file offline copy
```
