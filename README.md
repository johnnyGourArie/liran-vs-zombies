# Liran vs Zombies

A side-scrolling lane defence game for phones and computers. Liran guards the Spirit Gate through 70 waves of zombies, with a second 30-wave campaign played as the undead.

Plain HTML, Canvas 2D and JavaScript. No build step and no dependencies to play or change the game. The pictures in `art/` are made by a small sculpting program in `tools/art/`, which you only need when you want new ones.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. On a phone, hold it sideways.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Run | Hold the left or right side | A / D or arrow keys |
| Call an ally | Tap a portrait | 1 to 5 |
| Use an ability | Tap a round button on the right | W, E |
| Raise leadership | Tap the bar | U |
| Eat or drink | Tap the food button | Q |
| Pause | Tap the pause button | P or Esc |

Liran attacks by himself.

## Files

| File | Holds |
| --- | --- |
| `js/data.js` | Prices, stats, waves and wording |
| `js/core.js` | Saving and shared helpers |
| `js/battle.js` | Battle rules, no drawing |
| `js/assets.js` | Loads the pictures in `art/` when they are needed |
| `js/art-kit.js`, `js/cast.js` | The jointed puppets, and who wears what |
| `js/stage.js` | The ten stages: near, path and far layers that slide at their own speed, water, lamps, mist, gate and portal |
| `js/render.js` | Battle view, effects and icons |
| `js/ui.js`, `js/screens.js` | Controls and menus |
| `js/pachinko.js`, `js/audio.js` | Pachinko, music and sounds |
| `js/main.js` | Start-up, input and the main loop |

## Pictures

Everything you see was modelled in code as solid shapes, lit, outlined and baked to WebP. Nothing was traced or taken from another game.

| Folder | Holds |
| --- | --- |
| `art/u/` | Characters: heads with four expressions, bodies, limbs, weapons |
| `art/s/` | Stages, about 1 MB each, loaded one at a time |
| `art/ui/` | Icons, frames, title, shop, world maps, pachinko |
| `art/list.js` | Where each piece sits. Written by the tools |
| `tools/art/` | The sculpting program: C++ and a few Python scripts |

To change something, edit its source in `tools/art/` and bake it again (needs g++, Python 3, numpy, Pillow, scipy and OpenCV):

```
cd tools/art
./build.sh stage valley   # one stage
./build.sh cast           # all characters
./build.sh ui             # icons, frames, shop, maps, pachinko
```

Colours of a stage are at the top of its block in `stages.cpp` or `stages2.h`. Faces and hair are in `heads*.cpp`, clothes in `bodies*.cpp`, weapons in `gearw.cpp`.

## How a fight feels

These numbers are at the top of `js/battle.js`: `W.swordR` and `W.bowR` are how far Liran reaches, `BEAT` is the time between two cuts or two arrows, `CUTS` holds the three sword cuts, `RUN` is his speed. How the cuts look is in `CUTKEYS` in `js/art-kit.js`.

In `js/pachinko.js`, `WHEEL` is what a spin can bring and how likely it is, and `WING` is how wide the way into Zed's skull is.

Progress is saved in the browser. When the game runs as a claude.ai artifact it can also save to the player's account.

## Credits

Gameplay is modelled on Samurai vs Zombies Defense. Artwork, names, wording and sound here are original. Fonts: Bangers, Knewave and Baloo 2, from Google Fonts.
