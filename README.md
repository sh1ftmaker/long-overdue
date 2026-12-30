# Long Overdue

A PS1-style comedy, about five minutes long. Count Ignatz has one hour until sunrise to return a library book. It is 312 years late.

**Play: https://sh1ftmaker.github.io/long-overdue/**

- **Desktop:** WASD or arrows to move, E / Space / Enter to talk, Esc to skip a scene, M to mute. Gamepads work too.
- **Phone:** drag on the left to move, tap the button on the right to talk. Portrait or landscape.

There are eight acquaintances to make. Four of them are easy to miss, and they change the ending.

## How it works

Plain JavaScript and WebGL. No libraries, no build step and no asset files: everything is made by code when the page loads.

| File | What it does |
| --- | --- |
| `src/engine.js` | Renderer: 240-line resolution, vertex snapping, affine textures, vertex lighting, 15-bit dithering |
| `src/tex.js`, `src/font.js` | Painted textures, faces and the bitmap font |
| `src/actors.js`, `src/worlds.js` | Characters, animation and locations |
| `src/audio.js` | Synthesised instruments, songs, effects and babble voices |
| `src/game.js` | Input, camera, dialogue and cutscene tools |
| `src/story.js`, `src/battle.js` | The script and minigames |

To run it locally: `python3 -m http.server`, then open the address it prints.
