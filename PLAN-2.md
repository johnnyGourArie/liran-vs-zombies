# Second plan: bring Liran vs Zombies closer to Samurai vs Zombies

**Status, 25 December 2026: steps 2, 7 and 9 are built. The rest is not.** The first plan ([PLAN.md](PLAN.md)) is built, except listening to the original and playing on a real phone.

After the first plan most of the rules match. What still gives ours away at first glance is how he moves and what the picture looks like: Liran stands still while he fights, the screen is full of words, and everything is bright and busy. This plan is about that, and about the numbers that turned out to be wrong.

Links like "wave 12, 2:34" open that moment in a complete playthrough of the original.

**If you only want a part of it:** steps 1 and 3 change the most of what is left, and need hardly any new artwork.

## The differences that matter most

| | The original | Our game today | Step |
|---|---|---|---|
| 1 | The hero springs at an enemy and back, ducks, spins, and leaps up to half his own height | He stands upright and moves his arms | 1 |
| 2 | A zombie crosses the picture in 7 to 11 seconds | Built | 2 |
| 3 | The hero heals all the time, also in the middle of a fight | Built | 2 |
| 4 | Zombies do not turn round. Once he is past them they walk on to the gate | Built | 2 |
| 5 | A word appears only at an explosion or an ability | About 50 words a minute, of 25 kinds, plus rings and a counter | 3 |
| 6 | A button that is not ready almost disappears | It stays, dark, with a clock hand and a number | 3 |
| 7 | Dark and colourful, with a few big shapes | Twice as bright, half to two thirds as colourful, many small things | 4 |
| 8 | The last blow ends the wave, and the camera swings in | "Grab what is left!" and a countdown | 5 |
| 9 | Healer and legends: one of each on the field, and back one second after they fall | Any number of healers, and up to 16 seconds of waiting | 6 |
| 10 | When the prayer fails, the hero's sword turns into a chicken | A chicken walks along | 6 |
| 11 | Pachinko is a cabinet with a window that opens and shows the prize | Built | 7 |
| 12 | Zombies come as a crowd: bent forward, long blades level, half a body apart | Built | 9 |
| 13 | For an ability the hero crouches, leaps and hangs in the air with his sword over his head | Built | 9 |
| 14 | A hit folds a zombie over or throws him back, and arrows do it too | Built | 9 |
| 15 | A bomb goes off where it dies | Built | 9 |

## The steps

| Step | What | Size | New artwork |
|---|---|---|---|
| 1 | Liran fights with his whole body | Medium | No |
| 2 | The march: speed, reach, healing | Built | Done |
| 3 | A calm screen | Medium | A little |
| 4 | Light, colour and big shapes | First part small, second part large | Second part only |
| 5 | The last blow | Small | No |
| 6 | Allies and abilities, the last wrong numbers | Small | One chicken |
| 7 | The pachinko machine | Built | Done |
| 8 | Small things | Small | No |
| 9 | The crowd, the hits and the abilities | Built | Done |

## What stays, because you asked for it

- Long waves with big attacks partway through, and the flags that announce them.
- Enemies that hit hard, block and strike back.
- The sword in your own hands, with timing. Step 3 changes how you see the right moment. The moment itself lasts as long as today.
- 3D, our own characters, and the octopus, who now sits on top of the pachinko machine. This plan copies how things work and how the picture is built, not the drawings.

## Step 1. Liran fights with his whole body

Files: `js/rig.js` (`STAND.sword`, `HITS.sword`, `HERO`), `js/view3.js`, `js/art-kit.js` for the flat view

This is the biggest visible difference. I put pictures of both heroes side by side, a tenth to a quarter of a second apart.

| | The original | Ours |
|---|---|---|
| Waiting | Feet wide apart, knees bent, body low, blade behind him close to the ground ([wave 1, 0:42](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=42)) | Upright, sword in front of his chest |
| Lunge | He pulls the blade back, and half a second later he is a tenth of the picture further forward with his head at knee height. After a good second he is back where he stood ([wave 1, 0:43](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=43)) | He does not leave his spot |
| Spin | Off the ground with his back to you, then down into a crouch with the blade flat over the ground ([wave 1, 0:46](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=46)) | None |
| Leap | Up to half his own height, about half a second in the air, with a white ring from the blade as big as he is ([wave 12, 2:34](https://www.bilibili.com/video/BV1fC4y1N7FE?p=15&t=154)) | None in his own attacks. Only the last of your four cuts and the swipe up leave the ground |
| Shooting | Legs wide apart, front knee bent, the bow at arm's length ([wave 5, 1:17](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=77)) | Upright, feet together, the bow close to his chest |
| How long | One attack fills a good second | Over after half a second, then he stands still |

1. **A new stance,** with the sword and with the bow. Low and wide, blade behind him. When he runs he leans forward and the blade trails.
2. **Five attacks instead of three,** taking turns: lunge with a chop, low sweep, spin, cut from below, leap with a blow from above.
3. **There and back.** His body goes to the enemy and returns. In the rules he stays where he is, so this is drawing only: reach, damage and difficulty do not change.
4. **Your own cuts get the same treatment,** lower and wider. The finisher stays the biggest of them all.

**Done when:** from black outlines alone you can tell the five attacks apart, and in each of them his head is at a different height.

## Step 2. The march: speed, reach, healing: built

Files: `js/data.js` (`sp`, `r`, `cd`, `D.MEND`), `js/battle.js` (`WORLD.swordR`, `KIND`, `seek`, `walk`, `plan`, `bite`, `TUNE`), `tools/test/`

One step in the original's data is 1.1 of ours: its hero runs at 300, ours at 330.

**Speed.** Measured on the video, light and armoured zombies alike cover 9 to 14 percent of the picture width a second ([wave 5, 0:39](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=39), [wave 12, 2:34](https://www.bilibili.com/video/BV1fC4y1N7FE?p=15&t=154)). Ours covered 3 to 4. In a big attack they now run at most 15 percent faster, instead of 50.

| Who | The original | Ours before | Ours now |
|---|---|---|---|
| Light zombies | 140 | 46 | 140 to 154 |
| Brutes, bow and spear zombies | 100 | 32 to 44 | 104 to 120 |
| Oni | 85 to 125 | 28 to 36 | 94 |
| Riders | 190 | 128 | 209 |
| Spider Queen | 150 | 82 | 165 |
| Turned allies | 110 to 250 | 52 to 165 | 120 to 220 |
| Our allies on foot | 100 | 50 to 84 | 110 |
| Lance Rider, Night Blade, Yael | 190, 200, 150 | 150, 165, 120 | 209, 220, 165 |

**Reach.** In the original there is always a gap of half a body between two fighters, so you can see who hits whom.

| Who | The original | Ours before | Ours now |
|---|---|---|---|
| Liran's sword | 145, that is 15% of the picture | 132, that is 12% | 160 |
| Light zombies | 100 to 105 | 62 to 70 | 105 to 110 |
| Brutes | 105 | 80 to 88 | 115 |
| Farmhand, Blade Guard, Iron Guard | 100, 105, 100 | 66, 74, 84 | 110, 116, 110 |
| Pike Guard, Archer | 175, 450 | 148, 440 | 192, 495 |

**Rhythm.** Our allies struck 1.3 to 2.7 times as often as the original's, except the Farmhand. Now everyone in this table keeps its rhythm.

| Seconds between two blows | The original and ours now | Ours before |
|---|---|---|
| Farmhand | 1 | 1 |
| Blade Guard, Pike Guard, Archer | 2 | 0.95, 1.35, 1.5 |
| Iron Guard, Lance Rider | 2.5 | 1.7, 1.6 |
| Healer | 3.5 | 2.6 |
| Night Blade, Yael, Frost Archer | 1.5, 3, 4 | 0.6, 2.4, 1.5 |
| Light zombies, brutes | 2 to 2.5 | 1.35 to 1.7, 1.9 to 2.2 |

**Nobody turns round.** In everything I watched, enemies look towards the gate and nowhere else. Run through a group and it walks on, while you strike from behind ([wave 12, 1:36](https://www.bilibili.com/video/BV1fC4y1N7FE?p=15&t=96)). Ours do the same now, with their special attacks too. Whoever has slipped past them is safe from all but two things: the shock wave when a big one hits the ground, and the lightning of a few bosses. So that this does not make cutting too easy, one who has had enough cuts from behind leaps ahead, towards the gate. The only ones still seen from the front are Tengu and Night Blades, who appear behind Liran for a moment.

**Healing.** Liran gets back 2 percent of his health every second at levels 1 to 8, 2.2 at level 9 and 2.7 from level 10 on, whatever happens around him. In the original's [wave 40, 1:05](https://www.bilibili.com/video/BV1fC4y1N7FE?p=48&t=65) he goes from a third to full in 30 seconds without leaving the fight. The undead Liran gets 2.3 to 3.3 percent.

**How hard it is now,** with step 9 built as well. Every number is eight campaigns played by the simulated players, old rules against new:

| | Average player | Very good player |
|---|---|---|
| First campaign, waves won at the first try | 72% before, 70% now | 85% before, 81% now |
| First campaign, tries for each wave | 1.74 before, 1.54 now | 1.30 before, 1.26 now |
| Second campaign, waves won at the first try | 80% before, 81% now | 92% before, 91% now |
| Seconds a try lasts, first campaign | 207 before, 229 now | 200 before, 222 now |
| Seconds a try lasts, second campaign | 208 before, 236 now | 190 before, 227 now |

So it is about as hard as before, and a wave lasts 10 to 20 percent longer. What changed is how even it is. The strength of all 100 waves was found again, against a smooth goal. Before, the average player won nine waves at the first try less than one time in four (39, 40, 42, 43, 50, 51, 60, 63 and 65). There is no such wave now.

These numbers are higher than the ones in the first version of this plan (43% and 75%), because the simulated player learned something: he now walks along with his army instead of staying in the middle of the field. The old rules were measured again with the same player.

**Good to know.** The army is faster too and reaches the portal in half a minute. Go with it. If Liran stays behind, the waves drag on: the simulated player who never leaves the middle needs about six minutes a try instead of four and a half.

## Step 3. A calm screen

Files: `js/render.js`, `js/view3.js`, `js/ui.js`, `js/main.js`

In an ordinary fight the original shows no words at all ([wave 5, 0:39](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=39)). I counted ours in wave 5: a word on the screen 45 percent of the time, and two or more a fifth of the time.

1. **Few words.** Keep the big attacks and the boss, the word at an explosion, the name of an ability, and PARRY. Everything else (CHOP, WHACK, CLANK, OUCH and twenty more) becomes a spark or goes. In the settings: Comic words few, all or none.
2. **The right moment shows on the sword.** A white flash runs along the blade when the next cut is due. The two rings around Liran and the row of diamonds over his head go. You look at the sword anyway. The three charges move from above his head to the hilt of the new health bar.
3. **The combo counter** starts at ten hits instead of two, and is half as big.
4. **Buttons that vanish.** Ready: full colour. Not ready: a quarter visible, without plate, clock hand or number. When it is ready again it flashes once.
5. **The health bar is a sword.** Liran's own blade lying on its side, with his face where the hand guard would be. Green above two thirds, orange down to one third, red below. The empty part is grey.
6. **The leadership badge** a third bigger, with the flag hanging over its edge. In the original it is the largest thing on the left, 12 percent of the picture width. Ours is 9.

**Done when:** on ten stills from ordinary fights there is never more than one word, and somebody who does not know the game can point at every button that is ready.

## Step 4. Light, colour and big shapes

I measured 46 pictures of the original and 24 of ours, spread over the whole field. These are the values of the strip in which the fighters stand, from 0 to 255:

| | Light: original | Light: ours | Colour: original | Colour: ours |
|---|---|---|---|---|
| Day | 79 | 153 | 147 | 71 |
| Night | 42 | 107 | 121 | 83 |
| Autumn day | 95 | 158 | 150 | 99 |
| Autumn night | 53 | 108 | 109 | 76 |

**First part: settings only.** Files: `js/g3.js`, `js/world3.js`

Darker ground and houses, stronger colours, mist over the far hills, and outlines half as thick. Fighters keep their own light, or they drown at night. I tried this on a copy: the light drops to 115, 81, 116 and 81, about halfway, and Liran and the zombies stand out much better. A switch in the settings (Picture: rich or bright) helps anyone who plays in the sun.

**Second part: new artwork.** Files: `tools/art/stages.cpp`, `tools/art/stage3.cpp`

1. **Fewer, bigger things.** Walk through the original from [wave 1, 0:12](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=12) on: at each spot there is one landmark. Behind the path lie round, mossy rocks as tall as the hero, behind them a hill that reaches to the top of the picture, and behind that three or four steep mountains that fade into the mist. We have a row of small trees, wells, carts, barrels, hay and gravestones. Take out two thirds of them.
2. **Shadows across the path.** Long, slanting stripes from trees you do not see. They make the ground dark and lively at once.
3. **The portal** as a big dark rock among blue spikes, with a small, white-hot light inside. Ours is a large purple oval, and the brightest thing in the picture.
4. **Painted surfaces.** Folds, scratches and dirt on clothes and armour instead of even colours.
5. **Something in front.** Near the portal a stone statue as tall as the hero stands between you and the path, and the fighters pass behind it ([wave 3, 0:45](https://www.bilibili.com/video/BV1fC4y1N7FE?p=4&t=45)). Ours has only bushes and rocks along the bottom edge.

**Done when:** the light in that strip is within 20 of the original's and the colour within 30, day and night, and a zombie can be recognised against the background at half size.

## Step 5. The last blow

Files: `js/battle.js` (`win`), `js/main.js`, `js/view3.js` (the camera)

In the original, YOU WIN! stands in red across the picture at the very moment the last zombie is hit. The camera swings down and close while he is still in the air, coins fly, and everything fades to black over five to six seconds ([wave 1, 0:57](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=57)). Ours announces "Grab what is left!" and counts down.

1. The last blow in slow motion for half a second, the camera low and close.
2. The words at once, in the same red brush letters as the titles.
3. Everything that still lies on the field flies to Liran by itself. Nobody loses a coin, and nobody has to run for it.
4. Fade, and the results page after five seconds. A tap skips it.

**Done when:** from the last blow to the results takes no longer than today, and it feels like the best second of the wave.

## Step 6. Allies and abilities, the last wrong numbers

Files: `js/data.js` (`D.AL`, `D.AB`, `D.waitOf`), `js/battle.js` (`use`, `stepFx`, `canCall`)

**Waiting after a call.** The first plan had to guess this for the expensive ones.

| Ally | The original | Ours | Change to |
|---|---|---|---|
| Farmhand | 1 s | 1.25 s | 1 |
| Blade Guard, Pike Guard | 2, 3 | 2.5, 3.75 | 2, 3 |
| Archer | 3 | 3 | 3 |
| Night Blade, Frost Archer | 1.5, 3 | 1.25, 5 | 1.5, 3 |
| Iron Guard, Lance Rider | 5, 5 | 7.5, 11.25 | 5, 5 |
| Healer, General Boaz, Yael, both smiths | 1, but only one of each at a time, and only once the old one has fallen | 10, 13.75, 16.25, 2.5. Any number of healers | 1, and one healer |

**Abilities**

| | The original | Ours | Change to |
|---|---|---|---|
| Crescent Cut | Reaches 30% of the picture. The first one takes all of it, the others 80% | 42%, everyone takes all of it | Like the original |
| Thunder Call | Reaches 33% | 51% | 33% |
| Whirlwind | Stands in one place for six seconds and staggers everyone in it again and again. Flyers take double ([wave 20, 2:32](https://www.bilibili.com/video/BV1fC4y1N7FE?p=24&t=152)). It looks like a stack of wide, flat, teal rings over their heads, nearly half a picture wide ([wave 20, 1:12](https://www.bilibili.com/video/BV1fC4y1N7FE?p=24&t=72)) | Runs down the lane, as two thin bands | Like the original |
| Answered Prayer, when it fails | Nobody comes, and his sword turns into a chicken that does less damage | A chicken walks along | Eight seconds with a chicken for a sword. The time is my guess |
| Blood Drain | A cut that hits everyone in 30% of the picture and heals him, every 2.5 s | One enemy within 17%, every 3 s | Like the original |

**Done when:** the numbers match, and a failed prayer makes somebody laugh.

## Step 7. The pachinko machine: built

Files: `js/pachinko.js`, `js/audio.js`, `tools/art/pachi.cpp`, `tools/art/pins.js`

Rebuilt after your recording. It is 53.7 seconds long. I went through all of its 1,664 pictures and followed 62 balls.

**Taken from it:** where every pin, cup and wheel is, how the balls fly and fall, how fast the reels are, the prize window with its two doors, the lamps, and which sounds stand out. The artwork is our own: a diver holds the chest, clams and anemones are the cups, and the octopus sits on top.

1. **One ball for each pull.** The machine takes one about every half second. Holding the oar down no longer fires.
2. **The chest gives one spin.** The three reels stop together after 0.6 seconds, and only three alike win.
3. **Clams pay 5 or 10 coins, anemones 25,** times the number of balls in play, up to five.
4. **On a win the doors open,** show the prize for two seconds, and its name stands below.

| | Your recording | Ours, with the same kind of pulls |
|---|---|---|
| Of 100 balls, into the chest | 31 | 32 |
| Into a clam | 16 | 14 |
| Into an anemone | 13 | 13 |
| Lost | 40 | 41 |
| Coins for each ball, without prizes | 22 | 21 |

With a steady hand, pulled a little less than half way, 45 of 100 balls reach the chest, and about four of them bring a prize.

**What it does to your purse.** Clams and anemones pay the same in every wave, as in the original. So with a steady hand a hundred balls, coin prizes included, now bring about 2,100 coins in wave 5 and 9,800 in wave 70. The old machine paid about 700 and 14,000.

**Not checked:** on a real phone, and by ear. The sounds were only measured.

## Step 8. Small things

- [ ] Zombies are white shapes while they stand in the light of the portal, and get their colours as they step out ([wave 1, 0:42](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=42)). They can already be hit in there
- [ ] The Crescent Cut takes the heads off light zombies. The body stands for a moment before it falls
- [ ] More achievements: the original has 48, ours 21. Half of theirs are "fully upgrade this", which gives every ally and ability a goal
- [ ] Before a wave you replay, the sign shows its level, like 70-3, and a tap on it opens the map
- [ ] When the hero stops running he looks at the enemies at once, even if none of them is in the picture ([wave 4, 1:05](https://www.bilibili.com/video/BV1fC4y1N7FE?p=5&t=65)). Ours keeps looking the way he ran unless one is within half a picture
- [ ] Fast enemies run past everybody, straight for the gate, say the written tips. In ours only the Spiderlings and the bombs do
- [ ] Still open from the first plan: listen to the original, and play on a real phone

## Step 9. The crowd, the hits and the abilities: built

Files: `js/battle.js` (`spread`, `goOff`, `cast`, `ROOM`, `BLAST`, `CAST`), `js/rig.js` (`struck`, `bend`, the pose `power`), `js/view3.js` (`reel`, `fireball`, `shine3`), and a simpler version of all of it in `js/render.js` and `js/art-kit.js` for phones without 3D

I looked at about 150 more pictures of the original, about four a second, and filmed ours the same way.

1. **A crowd you can count.** In the original two neighbours are 5 to 12 percent of the picture apart ([wave 5, 1:22](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=82)). In ours six out of ten were closer than 2.5 percent. Now whoever comes later waits half a body behind. Archers, healers and drummers only keep clear of each other. Big ones, riders, flyers and bombs do not wait. The same goes for our own army, as for the original's archers ([wave 6, 1:45](https://www.bilibili.com/video/BV1fC4y1N7FE?p=8&t=105)). Because they stand in line now, at most 20 friends are on the field at a time.
2. **Bent forward, blades level.** Light zombies come head first, bent about 37 degrees (30 to 45 in the original), and hold a long blade level towards Liran ([wave 5, 1:24](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=84)). It reaches about a tenth of the picture ahead of them, in the original 7 to 9 percent.
3. **Hits you can see in the body.** A blow from above folds a zombie over ([wave 6, 1:45](https://www.bilibili.com/video/BV1fC4y1N7FE?p=8&t=105)), a sweep throws him back ([wave 3, 0:45](https://www.bilibili.com/video/BV1fC4y1N7FE?p=4&t=45)), and an arrow bends him double ([wave 20, 1:12](https://www.bilibili.com/video/BV1fC4y1N7FE?p=24&t=72)). He is up again within half a second. The arrow is only drawn and stops nobody, or the bow would get stronger.
4. **Abilities are acted out.** Liran crouches, leaps, and hangs in the air for more than half a second with his sword over his head. Behind him a sun opens that fills more than half the height of the picture, swells into golden mist and fades, and the sky stays dark violet for three seconds ([wave 3, 0:42](https://www.bilibili.com/video/BV1fC4y1N7FE?p=4&t=42)). The ability strikes a sixth of a second later than before, when he leaves the ground, so that you see it comes from him. Blood Drain, which is ready every three seconds, gets a small version of it without the dark sky.
5. **Bombs go off where they die.** They come five at a time, and the sword sends them flying back before they go off, with a fireball a quarter of the picture wide ([wave 15, 1:56](https://www.bilibili.com/video/BV1fC4y1N7FE?p=18&t=116)). Liran and his people lose no health. The other zombies do, and the next bomb is lit as well. In the original it looks like that too: two more died in the same moment. A bomb that reaches the gate goes off there, as before.

**Not checked:** on a real phone. The pictures were checked on a computer, at phone sizes, in both campaigns, and in the flat view.

## Settled since the first plan

- **What leadership level 4 costs:** 75, as we have it. In [wave 40, 1:45](https://www.bilibili.com/video/BV1fC4y1N7FE?p=48&t=105) he has 63 points, five seconds later level 4 and one point left.
- **How fast zombies walk,** and **how long the expensive allies take:** in steps 2 and 6.

## Leave alone

Prices, health and damage of our allies, prices and health of Liran, recharge times of the abilities except Blood Drain, the length of the field, the camera during the fight, the size of the figures and of the buttons, the seasons, the shop, and the world map (the original has none, and ours is nice). One number disagrees: the fan wiki says the hero strikes every 1.5 seconds, the video shows about one a second. We follow the video.

## Your call

1. **Rings or flash (step 3).** Without the rings the timing is a little harder to read. I would try the flash, and keep the rings as a setting for anyone who misses them.
2. **How dark (step 4).** I would go all the way at night and three quarters of the way by day.

Two questions from the first version are settled by building steps 2 and 9 the way I had recommended: Liran heals all the time, and a bomb also hurts the zombies around it. To undo the second, set `dmg` in `BLAST` in `js/battle.js` to 0.

## How this was researched

- First round: about 100 new pictures from the playthrough, most of them a quarter of a second apart and some at half speed, and some 440 kept from the first study. Walking speeds were measured against the ground and health against the length of the bar, so they are right to about a fifth and a tenth.
- 32 pages of a fan wiki with the game's own numbers. It has no page with numbers for the zombies themselves. But it lists the humans of the second campaign as copies of them, and those speeds agree with the video.
- Second round: your recording of the pachinko machine, and about 150 more pictures from waves 3, 4, 5, 6, 12, 15, 19, 20, 22, 40 and 50. Angles are judged by eye, so they are right to about ten degrees.
- Our side was measured the same way: stills at the same moments, stills along the whole field, and more than a hundred simulated campaigns.
- Not known: anything you hear in a fight, how long the chicken lasts, whether a bomb hurts the zombies around it, and exactly how pushing back works. The original gives everyone a strength and a resistance for that, up to 100, where 100 cannot be moved.

**Sources**

- [Complete playthrough, both campaigns](https://www.bilibili.com/video/BV1fC4y1N7FE), version 3.4.0 in Chinese
- wiki.gg: [overview and achievements](https://svzdefense.wiki.gg/wiki/Samurai_vs_Zombies_Defense), [hero](https://svzdefense.wiki.gg/wiki/Samurai), [undead hero](https://svzdefense.wiki.gg/wiki/Zombie_Samurai), [farmer](https://svzdefense.wiki.gg/wiki/Farmer), [swordsman](https://svzdefense.wiki.gg/wiki/Sword_Warrior), [spearman](https://svzdefense.wiki.gg/wiki/Spear_Warrior), [archer](https://svzdefense.wiki.gg/wiki/Bowman), [armoured samurai](https://svzdefense.wiki.gg/wiki/Panzer_Samurai), [healer](https://svzdefense.wiki.gg/wiki/Priest), [horseman](https://svzdefense.wiki.gg/wiki/Spear_Horseman), [ninja](https://svzdefense.wiki.gg/wiki/Assassin), [frost archer](https://svzdefense.wiki.gg/wiki/Frostie_the_Bowman), [the legends](https://svzdefense.wiki.gg/wiki/Takeda_Shingen), [slash](https://svzdefense.wiki.gg/wiki/Katana_Slash), [lightning](https://svzdefense.wiki.gg/wiki/Summon_Lightning), [tornado](https://svzdefense.wiki.gg/wiki/Summon_Tornado), [prayer](https://svzdefense.wiki.gg/wiki/Divine_Intervention), [life steal](https://svzdefense.wiki.gg/wiki/Life_Steal)
- Your own screen recording of the pachinko machine, for step 7
- [Tips and tricks](https://urgametips.com/samurai-vs-zombies-defense-tips-tricks/) on urgametips.com, for step 8
- [The fan database of costs and recharge times](https://samurai-vs-zombie.fandom.com/wiki/SvZ_Database), used for the first plan
