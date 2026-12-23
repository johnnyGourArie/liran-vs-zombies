# Liran vs Zombies

A side-scrolling lane defence game for phones and computers. Liran guards the Spirit Gate through 70 waves of zombies, with a second 30-wave campaign played as the undead.

Battles, the title, the campaign choice, the results and the cards in the shop are in 3D: models with bones, sunlight, shadows and a moving camera, drawn by a small WebGL2 engine of its own. On a device without WebGL2, or with 3D switched off in the options, the same game runs in a flat view.

Plain HTML and JavaScript. No build step and no dependencies to play or change the game. The models and pictures in `art/` are made by a small sculpting program in `tools/art/`, which you only need when you want new ones.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. On a phone, hold it sideways.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Run | Hold the left or right side | A / D or left and right arrows |
| Cut | Tap, then tap again each time the ring closes. Four in time make a chain, and the last one is a leaping finisher | Space or J |
| Dash through everyone | Swipe sideways | Shift or L |
| Throw them in the air | Swipe up, then keep the rhythm to cut up there | Up arrow or I |
| Slam the ground | Swipe down. In the air it brings everyone down | Down arrow, S or K |
| Call an ally | Tap a portrait | 1 to 5 |
| Use an ability | Tap a round button on the right | W, E |
| Raise leadership | Tap the bar | U |
| Eat or drink | Tap the food button | Q |
| Pause | Tap the pause button | P or Esc |

Liran also cuts and shoots by himself when he stands still.

- The sword is about timing. A ring closes in on Liran after each cut: tap as it closes to go on with the chain, right as the rings meet for a perfect cut that bites deeper. Hammering trips him up.
- Monsters fight back. Hit the same one too often and he shakes it off and strikes, swords and shields block plain cuts from the front, and each blow in the air lifts them less.
- A dash, throw or slam uses one of the three blades above his head. They fill up again slowly, faster with perfect cuts, kills and parries.
- Start a cut just before a blow lands and he turns it aside. Arrows fly back at whoever shot them.
- Hits fill the purple bar. When it is full, the fourth cut sends out a blade of light.
- Red on the ground shows where the next blow will land.

## A wave

Every wave has quiet stretches and one to four big attacks, marked with flags on the bar at the top. Where they come and what they are changes from wave to wave: a horde, the big ones, flyers, riders, fire, archers, or an ambush out of the ground. A horn announces each one, and a captain leads it. When he falls, the others lose heart for a moment. After a big attack there are a few seconds to breathe, and the gate is patched up a little. At the end comes a last stand or a boss.

## Files

| File | Holds |
| --- | --- |
| `js/data.js` | Prices, stats, waves and wording |
| `js/core.js` | Saving and shared helpers |
| `js/battle.js` | Battle rules, no drawing |
| `js/assets.js` | Loads the pictures in `art/` when they are needed |
| `js/art-kit.js`, `js/cast.js` | The jointed puppets, and who wears what |
| `js/stage.js` | The ten stages: near, path and far layers that slide at their own speed, water, lamps, mist, gate and portal |
| `js/render.js` | The flat battle view, effects and icons |
| `js/g3.js` | The 3D engine: models, light, shadows, outlines, sparks, blade trails |
| `js/rig.js` | Skeletons and every pose and swing of the 3D fighters |
| `js/world3.js` | The ten battlefields in 3D |
| `js/view3.js` | The 3D battle view: camera, effects, warnings, what falls apart when it is hit |
| `js/scene3.js` | The small 3D sets behind the title, campaign choice, results and shop cards |
| `js/ui.js`, `js/screens.js` | Controls and menus |
| `js/pachinko.js`, `js/audio.js` | Pachinko, music and sounds |
| `js/main.js` | Start-up, input and the main loop |
| `tools/test/` | Pretend players that play whole campaigns, to see how hard the game is |

## Pictures

Everything you see was modelled in code as solid shapes, then turned into 3D models or lit, outlined and baked to WebP. Nothing was traced or taken from another game.

| Folder | Holds |
| --- | --- |
| `art/m/` | 3D characters, weapons and loot, about 0.3 MB each, loaded when a wave needs them |
| `art/w/` | 3D battlefields, about 1.6 MB each, loaded one at a time |
| `art/u/` | Flat characters: heads with four expressions, bodies, limbs, weapons |
| `art/s/` | Flat stages, and the painted sky and hills behind the 3D ones |
| `art/ui/` | Icons, frames, title, shop, world maps, pachinko |
| `art/list.js` | Where each piece sits. Written by the tools |
| `tools/art/` | The sculpting program: C++ and a few Python scripts |

To change something, edit its source in `tools/art/` and bake it again (needs g++, Python 3, numpy, Pillow, scipy and OpenCV):

```
cd tools/art
./build.sh stage valley   # one stage
./build.sh cast           # all characters
./build.sh ui             # icons, frames, shop, maps, pachinko
./build.sh models         # every character, weapon and coin as a 3D model
./build.sh models sh0     # only one of them
./build.sh field valley   # one battlefield in 3D
```

The flat pictures and the 3D models come from the same sources, so a change to a face or a coat shows up in both once both are built.

Colours of a stage are at the top of its block in `stages.cpp` or `stages2.h`. Faces and hair are in `heads*.cpp`, clothes in `bodies*.cpp`, weapons in `gearw.cpp`.

## How a fight feels

The numbers are at the top of `js/battle.js`. Prices, waiting times and leadership are in `js/data.js`:

| Name | What it sets |
| --- | --- |
| `CUTS` | The four cuts of a chain: when each lands, when the next may follow, how hard it hits and how far it throws |
| `MOVES` | Dash, throw and slam |
| `PARRY` | How many seconds before a blow a cut still turns it aside |
| `ACT` | Every monster's special attacks: how often, from how far, how long the warning lasts, how much they hurt |
| `BEATS` | When the next cut of a chain is due, and how far off a tap may be |
| `GRIT` | How many cuts a monster takes before it strikes back |
| `RAGE`, `TRAITS` | Who loses his temper when nearly beaten, and the four kinds of tougher monsters |
| `ATTACKS`, `KIND` | Where in a wave the big attacks come, and what each kind is made of |
| `MASS` | How much comes in one wave |
| `TUNE` | How hard it is. `hard` is everything at once: 1.2 is a fifth harder, 0.8 a fifth easier. `wave` holds one number for every wave, `boss` does the same for bosses, `cap` for captains |
| `L.mercy` | A little help for whoever is stuck: from the third loss of the same wave on, its monsters are 5% weaker each time, a quarter at most |
| `W.swordR`, `W.bowR`, `RUN` | How far Liran reaches, and how fast he runs |
| `BEAT`, `OWN` | How often he strikes by himself, and how hard compared with your own cuts |
| `D.LEAD`, `D.waitOf` | Leadership points a second at each level, and how long an ally takes until he can be called again |

### Checking the difficulty

After changing any of these numbers, let the pretend players loose on it. They fight, shop and try again like a person would, and tell you how many waves they won on the first try and what they earned (needs Node.js, takes a few minutes):

```
node tools/test/campaign.js                         # an average player, six campaigns of 70 waves
node tools/test/campaign.js --skill 0.85            # a very good one
node tools/test/campaign.js --mode rising           # the second campaign
node tools/test/campaign.js --game ../old-copy      # another copy of the game, to compare with
```

How the cuts look is in `HERO` in `js/rig.js` for 3D and in `CUTKEYS` in `js/art-kit.js` for the flat view. The camera is `camera()` in `js/view3.js`.

## Pachinko

Push the oar down and hold it: balls come one after another, and how far down it is decides how far they fly. The shell in the middle spins the reels, the five clams pay coins, and everything pays up to five times as much the more balls are in play.

In `js/pachinko.js`, `WHEEL` is what the reels can bring and how often, `cups` is what each clam pays, and `CHAINS` is where the lines of pins run. The pins are part of the picture of the board, so after moving any of them run `node tools/art/pins.js` and `./build.sh ui`.

Progress is saved in the browser. When the game runs as a claude.ai artifact it can also save to the player's account.

## Credits

Gameplay is modelled on Samurai vs Zombies Defense. Artwork, names, wording and sound here are original. Fonts: Bangers, Knewave and Baloo 2, from Google Fonts.
