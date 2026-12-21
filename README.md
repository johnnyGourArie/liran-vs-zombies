# Liran vs Zombies

A side-scrolling lane defence game for phones and computers. Liran guards the Spirit Gate through 70 waves of zombies, with a second 30-wave campaign played as the undead.

Plain HTML, Canvas 2D and JavaScript. No build step and no dependencies.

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
| `js/art-*.js` | Characters, stages and drawing tools |
| `js/render.js` | Battle view and icons |
| `js/ui.js`, `js/screens.js` | Controls and menus |
| `js/pachinko.js`, `js/audio.js` | Pachinko, music and sounds |
| `js/main.js` | Start-up, input and the main loop |

Progress is saved in the browser. When the game runs as a claude.ai artifact it can also save to the player's account.

## Credits

Gameplay is modelled on Samurai vs Zombies Defense. Artwork, names, wording and sound here are new. Fonts: Bangers, Knewave and Baloo 2, from Google Fonts.
