# Plan: bring Liran vs Zombies closer to Samurai vs Zombies

**Status, 24 December 2026: built.** Every step below is in the game. Two things from step 9 are still open, because they need ears and a phone: listening to the original, and playing on a real phone. Each step ends with a line that says what was built and what came out differently.

It compares our game with the original Samurai vs Zombies Defense, based on a complete playthrough of both campaigns (116 videos, 8 hours 43 minutes), the guides and fan pages, and our own code. Every "wave 16, 2:00" is a link to that moment in the playthrough.

The columns called "ours" and "today" describe the game before this plan.

## The differences that matter most

| | The original | Our game today | Step |
|---|---|---|---|
| 1 | Leadership points come in at 1, 2, 2.5 and 3 a second as the level goes up | 1, 1.3, 1.65 and 2.05 | 1 |
| 2 | After a call that ally needs 1 to 3 seconds, cheap ones the least | Half a second for everyone | 1 |
| 3 | The hero strikes by himself once a second | Once every 1.5 seconds | 1 |
| 4 | A hit when he is nearly dead turns the whole picture red. A fallen ally sends a beam into the sky | Red edges. Nothing special for allies | 2 |
| 5 | Every ability lights up half the screen | A ring, or only words | 2 |
| 6 | Sword and bow get a new look at almost every level | Three looks each | 3 |
| 7 | From wave 40 bosses come early and fight in the middle of the crowd for minutes | The boss always comes last | 4 |
| 8 | Winning pays most of the coins, and a defeat costs what you picked up | Picking up pays most of the coins, and you keep it all | 5 |
| 9 | One valley. Day and night take turns every wave, seasons change every ten | The same light for five to ten waves in a row | 6 |
| 10 | The zombie campaign is played from right to left | Same direction as the first campaign | 7 |

## The steps

| Step | What | Size | New artwork |
|---|---|---|---|
| 0 | A way to measure | Small | No |
| 1 | The rhythm of the army and the hero | Small | No |
| 2 | Hits, deaths and danger you can see | Medium | No |
| 3 | A new look for every weapon level | Medium | A little |
| 4 | Crowds and bosses | Medium | No |
| 5 | What winning pays and what losing costs | Small | No |
| 6 | One valley, day and night, four seasons | Small first part, large second part | Only the second part |
| 7 | Bonus waves and the zombie campaign | Medium | One figure |
| 8 | Screens | Medium | Comic cards |
| 9 | Sound, and a real phone | Small | No |

## What stays, because you asked for it

- Long waves with big attacks partway through. The original gets there too, but late: [wave 49](https://www.bilibili.com/video/BV1fC4y1N7FE?p=59) takes 17 minutes.
- Enemies that hit hard, block and strike back.
- The sword in your own hands, with timing. In the original the hero swings by himself and there are no combos to time.
- The new pachinko machine, and 3D.
- Our own characters and pictures. This plan copies how things work, not the drawings.

## Step 0. A way to measure

The simulated players that play whole campaigns to test the difficulty are not in the project yet. Put them in `tools/test/` first. Every step below that touches numbers is measured with them, before and after.

**Built.** `node tools/test/campaign.js`, explained in the README.

## Step 1. The rhythm of the army and the hero

Files: `js/data.js`, `js/battle.js`, `js/ui.js`

| | The original | Ours | Change to |
|---|---|---|---|
| Points a second at level 1, 2, 3, 4 | 1, 2, 2.5, 3 ([wave 2, 0:44](https://www.bilibili.com/video/BV1fC4y1N7FE?p=3&t=44), [bonus wave 1](https://www.bilibili.com/video/BV1fC4y1N7FE?p=7)) | 1, 1.3, 1.65, 2.05 | `D.LEAD.rate` = 1, 2, 2.5, 3 |
| Wait after a call | Farmer 1 s, swordsman 2.2 s, archer 3 s ([wave 2, 1:08](https://www.bilibili.com/video/BV1fC4y1N7FE?p=3&t=68), [wave 16, 1:58](https://www.bilibili.com/video/BV1fC4y1N7FE?p=20&t=118)) | 0.5 s | 0.25 s for each point the ally costs, at least 1 s, archer 3 s |
| Spearman | 15 points ([wave 6, 1:42](https://www.bilibili.com/video/BV1fC4y1N7FE?p=8&t=102)) | 10 | 15 |
| Hero's own attacks | One a second ([wave 2, 1:08](https://www.bilibili.com/video/BV1fC4y1N7FE?p=3&t=68)) | One every 1.5 s | One a second at 69% strength, so the total stays about the same |
| Running | 30% of the picture width a second ([wave 19, 0:32](https://www.bilibili.com/video/BV1fC4y1N7FE?p=23&t=32)) | 27% | `RUN` from 288 to 330 |
| Raising leadership | A red plate drops in above the bar when you have enough points ([wave 40, 0:55](https://www.bilibili.com/video/BV1fC4y1N7FE?p=48&t=55)) | The badge glows and red arrows mark the spot | Add the plate |

**Already tried on a copy.** With all these numbers changed, an average simulated player won 52% of the waves on the first try instead of 50%, and a skilled one 74% instead of 69%. Single campaigns differ by about ten points either way, so this step changes the feel and hardly touches the difficulty.

**Done when:** at leadership level 2 a swordsman can be called every five seconds, no ally can be called twice within a second, and the simulated players stay within five points of today.

**Built** with exactly these numbers.

## Step 2. Hits, deaths and danger you can see

Files: `js/view3.js`, `js/render.js`

1. **Nearly dead.** When the hero is down to his last bit of health, each hit turns everything except the buttons and bars red for a second or more ([wave 16, 2:00](https://www.bilibili.com/video/BV1fC4y1N7FE?p=20&t=120), [wave 47, 3:00](https://www.bilibili.com/video/BV1fC4y1N7FE?p=57&t=180)). Ours has pulsing red edges below 30%. Change: keep the edges, and when a hit lands below 10% lay red over the battlefield at about half strength and let it fade within a second.
2. **An ally falls.** A red cloud, and a beam of light straight up for about a second ([wave 12, 1:45](https://www.bilibili.com/video/BV1fC4y1N7FE?p=15&t=105), [wave 47, 3:00](https://www.bilibili.com/video/BV1fC4y1N7FE?p=57&t=180)). You notice every loss, even in a crowd. Ours shows only the falling figure. Add both.
3. **A kill.** A dark cloud up to a third of the picture wide, grey smoke, and bones and a broken weapon flying out in slow arcs ([wave 10, 1:50](https://www.bilibili.com/video/BV1fC4y1N7FE?p=12&t=110)). Ours already breaks apart, but without the cloud. Add it, biggest for the hero's own kills.
4. **An ability.** Behind the hero a burst of orange light with rays grows to half the picture and is gone after a second, whichever ability it is ([wave 58, 3:57](https://www.bilibili.com/video/BV1fC4y1N7FE?p=70&t=237)). Ours has a small ring for the sword cut and words for the rest. Add the burst to all of them.
5. **Lightning.** The sky goes dark for a second or two, and whoever is struck turns black with a white skeleton showing ([wave 5, 1:55](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=115)). Ours has bolts and a flash. Add the dark sky and the skeleton.
6. **Boosted zombies.** White crossed swords on a blue spark hang over each of them, and white notes float around the musician ([wave 40, 6:37](https://www.bilibili.com/video/BV1fC4y1N7FE?p=48&t=397)). Ours has small rising arrows, easy to miss. Use a plate like that.
7. **Healer.** Every ten to fifteen seconds a pink-white ring grows to about a third of the picture height, and everyone inside is healed ([wave 68, 6:10](https://www.bilibili.com/video/BV1fC4y1N7FE?p=82&t=370)). Ours shows plus signs. Add the ring.
8. **Temple bell.** A farmer stands at the bell and rings it, and a blue-white bubble grows out of it in half a second ([wave 38, 3:24](https://www.bilibili.com/video/BV1fC4y1N7FE?p=46&t=204)). Ours rings on its own with a flat golden ring. Add the figure and the bubble.

Rules for all of these: never cover the buttons, no flicker, and on phones set to reduce motion only the edges turn red.

**Done when:** on a still picture taken during a big fight you can tell who is boosted, who has just died and how close Liran is to dying, and a phone still runs as smoothly as before.

**Built,** all eight, in 3D and in the flat view. If you fall below 10% again while the picture is still red, it does not flash a second time.

## Step 3. A new look for every weapon level

Files: `js/view3.js`, `js/rig.js`, `js/render.js` (`L.heroLook`), `js/screens.js`

Each upgrade in the original is something you see at once in the next wave. Ours changes the look at level 3 and level 6 only. The damage stays as it is, this is about looks.

| Level | Sword | Bow |
|---|---|---|
| 1 | Plain steel | Plain arrow |
| 2 | Brighter edge, longer trail | Longer trail |
| 3 | Orange flames along the blade, as in the original ([wave 13, 0:35](https://www.bilibili.com/video/BV1fC4y1N7FE?p=16&t=35)) | Burning tip, as in the original |
| 4 | Blue flames, as in the original ([wave 16, 0:55](https://www.bilibili.com/video/BV1fC4y1N7FE?p=20&t=55)) | Blue flame, as in the original ([wave 6, 0:40](https://www.bilibili.com/video/BV1fC4y1N7FE?p=8&t=40)) |
| 5 | Blue flames, sparks at each hit | A puff of smoke that hangs at the hit, as in the original ([wave 11, 1:00](https://www.bilibili.com/video/BV1fC4y1N7FE?p=14&t=60)) |
| 6 | White-hot blade that sets enemies on fire | A fireball with a comic word, as in the original ([wave 22, 0:50](https://www.bilibili.com/video/BV1fC4y1N7FE?p=27&t=50)) |
| 7 to 10 | Bigger and brighter every level | Bigger and brighter every level |

The shop picture should show the **next** level, as the original does, so you see what you are paying for.

**Done when:** pictures of levels 1 to 6 side by side are easy to tell apart, and each level after that is clearly bigger than the one before.

**Built.** Ten sword looks and ten bow looks, and the zombie campaign's blade has ten of its own in green and violet. The shop shows the next level.

## Step 4. Crowds and bosses

Files: `js/battle.js` (`L.buildWave`, `seek`, `fight`), `js/main.js` for the hints

1. **Bosses in the middle of it.** In [wave 40](https://www.bilibili.com/video/BV1fC4y1N7FE?p=48&t=60) the boss is announced at 8% of the wave. In [wave 50](https://www.bilibili.com/video/BV1fC4y1N7FE?p=60&t=35) he is there from the first seconds and comes back again and again. In [wave 60](https://www.bilibili.com/video/BV1fC4y1N7FE?p=72&t=115) he is announced at 30% and stays to the end while everyone else keeps coming. Ours always waits for the end. Change: from wave 40 on the boss arrives between 10% and 50%, and the crowd goes on. Waves 10, 20 and 30 stay as they are.
2. **One blow you can read.** The first boss lifts his club for a second, strikes, and leaves it on the ground for a good half second, about every 2.7 seconds. Standing behind him when it lands costs nothing ([wave 10, 1:46](https://www.bilibili.com/video/BV1fC4y1N7FE?p=12&t=106)). Ours lifts for 0.55 seconds. He has the same blind spot behind him for plain blows, but the game never tells you. Change: lift for a full second, and a hint in wave 10: "Get behind him before the club comes down."
3. **Runners.** Many zombies walk past the hero to the gate while he is busy with others ([wave 12, 1:38](https://www.bilibili.com/video/BV1fC4y1N7FE?p=15&t=98)). Ours stop at Liran as soon as he is in reach. Change: about one in four light zombies keeps walking unless he hits it. This makes the gate matter.
4. **Giants glow.** Late giants stand in a yellow or purple light a third of the picture wide, so you always know where they are ([wave 60, 2:35](https://www.bilibili.com/video/BV1fC4y1N7FE?p=72&t=155), [wave 70, 13:25](https://www.bilibili.com/video/BV1fC4y1N7FE?p=84&t=805)). Ours have only a faint golden sheen. Add the light.
5. **The first flyer.** A note with a red arrow points at it and says that only arrows reach it ([wave 5, 0:35](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=35)). Ours never explains flyers during a fight. Add it to the hints.

**Done when:** in waves 40, 50, 60 and 70 boss and crowd are on the field together for at least a minute, and first-try wins of the simulated players are no more than five points away from today.

**Built.** Boss and crowd are together for about 75 seconds in wave 40, 105 in wave 50, 155 in wave 60 and 180 in wave 70. All the changes together made the first campaign a little easier, so `TUNE.hard` went up by three percent at the end. First-try wins of the simulated players, before and after: average player 49% and 50%, very good player 69% and 69%, zombie campaign 59% and 58%.

## Step 5. What winning pays and what losing costs

Files: `js/battle.js` (`L.settle`, `loot`), `js/main.js` (`offer`), `js/screens.js`

These numbers are read off the original's results pages:

| Wave | Reward for winning | Picked up | Also |
|---|---|---|---|
| 1 | 110 | 203 | 3 balls and one of every simple charm |
| 5 | 360 | 230 | Charms |
| 15 | 575 | 239 | Charms |
| 20 (boss) | 1,760 | 63 | 10 gold, 109 balls, a revive, 2 presents |
| 30 (boss) | 1,505 | 39 | 15 gold, 153 balls, a revive |
| 40 (boss) | 5,325 | 132 | 20 gold, 242 balls, a revive |
| 50 (boss) | 3,465 | 108 | 100 gold, 506 balls, charms |
| 64 | 9,025 | 171 | 33 balls, charms, 2 presents |
| 50, 56 and 69, lost | 76%, 63% and 52% of the reward for winning | 0 | Nothing |

In ours, wave 20 pays about 2,850 coins from the ground and 500 for winning, and after a defeat you keep everything you picked up.

1. **Turn the shares around.** Keep the total per wave. The reward for winning grows from a third of it in wave 1 to three quarters from wave 15 on.
2. **A defeat pays by progress.** You get the part of the winning reward that matches how far you got.
3. **What you picked up is at stake.** When Liran falls, the panel says so: "Without a revive you lose 214 coins, 12 balls and a present" ([wave 56](https://www.bilibili.com/video/BV1fC4y1N7FE?p=68), first second). Today it only says what a revive does and how many you have.
4. **Boss waves pay out.** Our gems for waves 20 to 50 already match the original's gold. Add 100, 150 and 240 balls for waves 20, 30 and 40, and one revive each.
5. **Wave 1 gives one of every simple charm,** so the charm page in wave 3 has something to choose from.

**Done when:** simulated campaigns earn about the same in total as today, and a defeat halfway through still pays more than a third of a win.

**Built.** A whole first campaign earns an average player 1.25 million coins and 4,800 balls (1.18 million and 5,100 before), and a very good one 0.94 million and 4,950 balls (0.95 million and 4,500 before). A lost wave shows both lines: what you got for how far you came, and what was lost with it.

## Step 6. One valley, day and night, four seasons

Files: `js/data.js` (`D.stageOf`), `js/world3.js`, `tools/art/stages.cpp`, `tools/art/stage3.cpp`

In the original you always know where you are. The landmarks never move: red gate, stone lantern, tower, bell, tower, bridge, tree with a red banner, arrows in the ground, blue crystals, portal. Only the light and the season change. Odd waves are day ([wave 1](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=30)), even waves are night ([wave 2](https://www.bilibili.com/video/BV1fC4y1N7FE?p=3&t=44)). Autumn comes at [wave 11](https://www.bilibili.com/video/BV1fC4y1N7FE?p=14&t=30), winter at [wave 21](https://www.bilibili.com/video/BV1fC4y1N7FE?p=26&t=70), blossom at [wave 31](https://www.bilibili.com/video/BV1fC4y1N7FE?p=38&t=35), a haunted bamboo wood at [wave 41](https://www.bilibili.com/video/BV1fC4y1N7FE?p=50&t=30), the lava cave at [wave 51](https://www.bilibili.com/video/BV1fC4y1N7FE?p=62&t=30), and its ground turns green at [wave 61](https://www.bilibili.com/video/BV1fC4y1N7FE?p=74&t=30).

1. **Now, with what we have.** Let waves 1 to 20 switch between Green Valley (odd) and Lantern Night (even), and waves 21 to 30 between Snow Pass and Frozen Night. All four exist already, and a phone keeps two battlefields in memory, so switching costs little loading. The map takes its names from the same function, so give it a list of its own.
2. **Later, new artwork.** Autumn by day and by night for waves 11 to 20, and a blossom night for 31 to 40. About 3 MB each.
3. **The same landmarks everywhere.** Our gate, towers, bell, bridge and portal already stand in the same place in every set. Do the same for a banner tree, arrows in the ground and crystals before the portal.
4. **Something close to the eye.** The bottom fifth of the original's picture is always filled: dark rocks, blue crystals near the portal ([wave 5, 1:55](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=115)), flames in the lava cave ([wave 64, 3:30](https://www.bilibili.com/video/BV1fC4y1N7FE?p=77&t=210)). Ours has a stone here and there. A closed row gives depth and a calm background for the buttons.
5. **Weather in front of the camera.** Big leaves, snowflakes and petals drift past close to the viewer. Ours are all small, and there are no autumn leaves.

**Done when:** pictures of waves 1, 2, 11, 12, 21, 22, 31 and 32 all look different, and on every one of them you can point to the bridge and the banner tree.

**Built,** including the new artwork: autumn by day (`autumn`) and by night (`dusk`) and a blossom night (`moon`). All thirteen places were baked again with the same tree, arrows, crystals and a closed row of rocks in front. The world map got autumn woods to match.

## Step 7. Bonus waves and the zombie campaign

Files: `js/battle.js` (`BON`, `L.bonusCfg`), `js/view3.js`, `js/main.js`, `js/ui.js`

1. **Every bonus wave is its own little show.** Only flyers ([bonus wave 4, 1:25](https://www.bilibili.com/video/BV1fC4y1N7FE?p=25&t=85)), rolling bombs ([bonus wave 6, 1:05](https://www.bilibili.com/video/BV1fC4y1N7FE?p=37&t=65)), riders against riders ([bonus wave 8, 0:30](https://www.bilibili.com/video/BV1fC4y1N7FE?p=49&t=30)), or one shining giant on your side ([bonus wave 11, 0:10](https://www.bilibili.com/video/BV1fC4y1N7FE?p=67&t=10)). Ours changes the borrowed allies but sends the normal wave. Write a short enemy list for each of the 14.
2. **A fair start.** The original begins them at leadership level 2 with normal speed ([bonus wave 1](https://www.bilibili.com/video/BV1fC4y1N7FE?p=7)). Ours starts at level 4 with triple speed, so there is little left to decide. Use the original's.
3. **Play the zombies from the other side.** In the original the undead hero looks left, the humans come from the left, and badges and signs are blue instead of red ([zombie wave 8, 2:00](https://www.bilibili.com/video/BV1fC4y1N7FE?p=94&t=120)). Ours runs in the same direction as the first campaign. Flip the picture and the touch sides, not the rules.
4. **A bigger horde.** 8 to 12 of your own are normal there, and from about [zombie wave 22](https://www.bilibili.com/video/BV1fC4y1N7FE?p=108&t=140) on 15 to 20 figures crowd the screen. Check after step 1 that our cheap zombies still come back fast enough for that.
5. **The farmer on stilts,** more than twice as tall as the others, who goes on without them when they break ([zombie wave 1, 1:35](https://www.bilibili.com/video/BV1fC4y1N7FE?p=87&t=95)). A good first special enemy for our own version.

**Done when:** each bonus wave can be described in one sentence, and a picture of the zombie campaign is recognised at a glance.

**Built.** The fourteen shows are listed with their sentences in `SHOWS` in `js/battle.js`. The zombie campaign is nine percent harder in return for the bigger horde.

## Step 8. Screens

File: `js/screens.js`

1. **Preparation.** On all three pages (allies, abilities, charm) the right third shows the wave sign, a note about whatever you tapped last, and this wave's zombies standing at the portal and moving ([wave 5, 0:20](https://www.bilibili.com/video/BV1fC4y1N7FE?p=6&t=20), [wave 6, 0:26](https://www.bilibili.com/video/BV1fC4y1N7FE?p=8&t=26)). Ours shows them in a row, and on the abilities page only.
2. **A short comic card** before a new season or a big boss, one picture and two lines ([wave 4, 0:16](https://www.bilibili.com/video/BV1fC4y1N7FE?p=5&t=16)). Ours tells a story only at the very start.
3. **A defeat you feel.** The gate's red banner falls over and big words drop in before the results page. Ours goes straight to the page.

The shop and the results page are fine as they are. The original's shop scrolls up and down where ours scrolls sideways, which is not worth changing unless you want it.

**Done when:** from the preparation pages alone you can tell what is coming and choose against it.

**Built.** Nineteen comic cards, each shown once.

## Step 9. Sound, and a real phone

1. The playthrough was watched without sound. Listen to ten minutes of the original and write down what the horn, the coins, a call and an ability sound like.
2. Liran makes no sound when he runs. Add soft footsteps.
3. Nothing has been tested on a real phone so far. Check how smoothly a big attack runs, whether the buttons are big enough for a thumb, and whether the red picture from step 2 is comfortable.

**Built:** the footsteps, soft on earth and hollow on the bridge. **Open:** points 1 and 3.

## Small things to copy

Tick them off along the way. Most are a few lines each.

- [x] Coins hop up and burst in a pink-white spark when Liran walks over them ([wave 2, 1:08](https://www.bilibili.com/video/BV1fC4y1N7FE?p=3&t=68))
- [x] The leadership token hangs at head height until he passes under it
- [x] An enemy that is hit turns red for a moment. Ours flashes white
- [x] A small green health bar over Liran's own head while he is being hit, so you need not look up
- [x] Bodies burn away in violet flames after about a second ([wave 6, 1:44](https://www.bilibili.com/video/BV1fC4y1N7FE?p=8&t=104))
- [x] Red smears stay on the tower walls once zombies have been there
- [x] Riders come as three in a row, partly hiding each other
- [x] The smoke of an explosion hangs for two to three seconds and hides part of the crowd ([wave 47, 3:00](https://www.bilibili.com/video/BV1fC4y1N7FE?p=57&t=180))
- [x] The slow spell puts blue-white light around everyone it catches. Ours only tints them
- [x] The prayer is a growing ball of white light, and the free allies step out of it ([wave 64, 3:25](https://www.bilibili.com/video/BV1fC4y1N7FE?p=77&t=205))
- [x] The glow at the portal gets stronger just before a big attack comes out of it
- [x] The first note of the game points at the gate while gold sparks run over it, so you know what you defend ([wave 1, 0:10](https://www.bilibili.com/video/BV1fC4y1N7FE?p=2&t=10))
- [x] The boss always drops a big golden present ([wave 20, 4:55](https://www.bilibili.com/video/BV1fC4y1N7FE?p=24&t=295))

## Already like the original, leave alone

Prices, health and damage of our allies, and the wave in which each one opens. Recharge times of the abilities. Five allies, two abilities and one charm. The camera, the length of the field and the size of the figures. Allies that walk forward and stop to shoot. Skulls that rise from the dead. A bonus wave every five waves, once only, with a free pack afterwards. Playing waves again after wave 50. Old and new values side by side in the shop.

## Your call

All three were built the way this plan recommended. Each can be turned back without touching the rest:

1. **What a defeat costs (step 5).** Coins and finds from that wave are lost unless you use a revive, and you are paid for how far you got. To keep everything as before, let `got` in `L.settle` (`js/battle.js`) be `b.got` for a defeat too.
2. **Zombies from the other side (step 7).** You hold the left side of the screen to go forward. To go back, set `this.flip` in `js/render.js` to false.
3. **New seasons (step 6, part 2).** They add 9 MB. All artwork together is now 67 MB instead of 55. To go without, swap the names in `D.STAGE` (`js/data.js`).

## How this was researched

- All 116 parts were gone through at one picture every five seconds, and about 20 moments at one to four pictures a second. Speeds and times were measured on those pictures, so they are right to about a tenth. The playthrough is of version 3.4.0 in Chinese, and other versions can differ.
- YouTube opened but played nothing here, so the playthrough comes from Bilibili. One guide, on TrueAchievements, could not be opened.
- Not known: anything you hear, the wait after the expensive allies, what leadership level 4 costs (we use 75), and how fast the zombies walk.
- The simulated results in step 1 are six campaigns of 70 waves for each kind of player and each version of the numbers. In that test the archer waited 2.5 seconds, not 3.

**Sources**

- [Complete playthrough, both campaigns](https://www.bilibili.com/video/BV1fC4y1N7FE) and [an eight-minute look back at the game](https://www.bilibili.com/video/BV1KsVdzDEwe)
- [Tips and tricks](https://urgametips.com/samurai-vs-zombies-defense-tips-tricks/), [guide to waves 1 to 70](https://urgametips.com/?p=1016) and [guide to Zombies Rising](https://urgametips.com/?p=844) on urgametips.com
- [Overview on wiki.gg](https://svzdefense.wiki.gg/wiki/Samurai_vs_Zombies_Defense) and [the fan database of costs and recharge times](https://samurai-vs-zombie.fandom.com/wiki/SvZ_Database)
