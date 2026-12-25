/* Liran vs Zombies: every number and word the game uses.
   Prices: a plain number is coins, a negative number is gems.
   cost[i] is the price of level i+1. A leading 0 means level 1 is owned from the start. */
(function (G) {
'use strict';
const L = G.LVZ = G.LVZ || {};
const D = L.D = {};

/* ---------- hero, gate and defence upgrades ---------- */
const HEROCOST = [0, 250, 850, 2700, 5500, 11000, 16000, 22000, 35000, 50000];
const SWORDCOST = [0, 250, 750, 2500, 4500, -12, -16, -20, -24, -28];
const BOWCOST = [0, 250, 350, 750, 2500, -10, -14, -18, -22, -26];
const BOWVAL = [6, 12, 20, 25, 35, 45, 55, 75, 90, 110];

/* how much of his health the hero gets back every second, in percent, at each level */
D.MEND = { classic: [2, 2, 2, 2, 2, 2, 2, 2, 2.2, 2.7], rising: [2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3, 3.1, 3.3] };
D.mendOf = (mode, lv) => D.MEND[mode][Math.min(10, Math.max(1, lv || 1)) - 1];
D.UP = {
  classic: {
    hero: { name: 'Liran', unit: 'health', desc: 'Toughen up Liran so he can take more hits. His wounds always close by themselves.', val: [200, 250, 350, 450, 550, 845, 1140, 1710, 2225, 2756], cost: HEROCOST, more: { cost: -5, add: 138 }, max: 99 },
    sword: { name: 'Sword', unit: 'damage', desc: 'Used on anything within arm’s reach. Burns enemies from level 6.', val: [8, 11, 17, 21, 30, 40, 72, 100, 115, 136], cost: SWORDCOST, more: { cost: -25, add: 7 }, max: 99 },
    bow: { name: 'Bow', unit: 'damage', desc: 'Used on anything further away, and on flyers. Arrows explode from level 6.', val: BOWVAL, cost: BOWCOST, more: { cost: -25, add: 5 }, max: 99 },
    lead: { name: 'Leadership', unit: 'starting level', desc: 'Begin each battle at a higher leadership level.', val: [1, 2, 3], cost: [0, -30, -50], max: 3 },
    gate: { name: 'Spirit Gate', unit: 'health', desc: 'Lets the gate stand longer when enemies reach it.', val: [250, 1000, 5000, 10000], cost: [0, 1000, 10000, 30000], max: 4 },
    archers: { name: 'Tower Archers', unit: 'damage', desc: 'Archers stand on the gate towers in every battle. A second one joins at level 4.', unlock: 7, val: [3, 5, 8, 13, 17, 21, 25, 35], cost: [250, 850, 2000, 3500, 5500, 8500, 12000, 20000], max: 8 },
    bell: { name: 'Temple Bell', unit: 'damage', desc: 'Rings by itself and hurts every enemy near the gate.', unlock: 11, val: [15, 21, 30, 41, 58], cost: [5500, 10000, -20, -24, -30], max: 5 }
  },
  rising: {
    hero: { name: 'Undead Liran', unit: 'health', desc: 'More rot, more health.', val: [150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500], cost: HEROCOST, more: { cost: -5, add: 125 }, max: 99 },
    sword: { name: 'Rusty Blade', unit: 'damage', desc: 'For close work. Burns enemies from level 6.', val: [6, 8, 15, 17, 20, 30, 50, 75, 100, 125], cost: SWORDCOST, more: { cost: -25, add: 6 }, max: 99 },
    bow: { name: 'Bone Bow', unit: 'damage', desc: 'For everything else. Arrows explode from level 6.', val: BOWVAL, cost: BOWCOST, more: { cost: -25, add: 5 }, max: 99 },
    lead: { name: 'Brains', unit: 'starting level', desc: 'Begin each battle at a higher brains level.', val: [1, 2, 3], cost: [0, -30, -50], max: 3 },
    gate: { name: 'Grave Gate', unit: 'health', desc: 'Lets your gate stand longer.', val: [500, 1000, 5000, 10000], cost: [0, 1000, 10000, 30000], max: 4 },
    legion: { name: 'Grave Legion', unit: 'squad size', desc: 'A free squad of undead climbs out of the ground from time to time.', unlock: 5, val: [2, 3, 4, 5, 7], cost: [5500, 10000, -20, -40, -60], max: 5 },
    sky: { name: 'Sky Terror', unit: 'flock size', desc: 'A free flock of flyers joins you from time to time.', unlock: 10, val: [3, 5, 7], cost: [10000, 50000, -50], max: 3 },
    undeath: { name: 'Rot Regrowth', unit: 'health a second', desc: 'Your undead slowly knit themselves back together.', unlock: 20, val: [2, 4, 8, 13, 18], cost: [5500, 10000, -20, -24, -30], max: 5 }
  }
};

/* ---------- abilities ---------- */
const STRIKECOST = [0, 550, 1500, 3000, 4500, -12, -14, -16, -18, -22];
const STRIKEVAL = [15, 20, 30, 40, 60, 80, 110, 160, 220, 310];
const STRIKEDUR = [3, 3, 3, 5, 5, 5, 5, 10, 10, 10];
const STRIKEBURN = [3, 3, 3, 3, 5, 5, 5, 5, 5, 5];
D.AB = {
  classic: {
    cut: { name: 'Crescent Cut', cd: 10, unit: 'damage', desc: 'A sweeping blade of light that hits everyone in front of Liran.', val: [35, 50, 80, 110, 155, 200, 265, 350, 415, 500], cost: [0, 350, 1000, 2500, 4000, -10, -14, -14, -16, -20], more: { cost: -25, add: 25 }, max: 99 },
    thunder: { name: 'Thunder Call', cd: 15, unlock: 3, unit: 'damage', desc: 'Lightning strikes the enemies ahead and leaves them burning.', val: STRIKEVAL, dur: STRIKEDUR, burn: STRIKEBURN, cost: STRIKECOST, max: 10 },
    drowse: { name: 'Heavy Eyes', cd: 23, unlock: 12, unit: 'seconds', desc: 'Every enemy moves and fights in slow motion.', val: [5, 6, 7, 8, 9, 10, 11, 12, 13, 15], cost: [0, 1000, 2500, 4000, 6500, -16, -16, -20, -20, -24], max: 10 },
    prayer: { name: 'Answered Prayer', cd: 25, unlock: 13, unit: '% chance', desc: 'Up to three of your chosen allies arrive for free. Or a chicken does.', val: [50, 55, 60, 65, 70, 75, 80, 85, 90, 95], cost: [0, 1000, 2000, 3000, 4500, -20, -24, -24, -26, -30], max: 10 },
    wind: { name: 'Whirlwind', cd: 20, unlock: 20, unit: 'damage', desc: 'A twister tears down the lane. Flyers hate it most.', val: [60, 84, 118, 165, 230, 300, 390, 507, 659, 922], cost: [0, 1250, 2000, 4250, 6500, -18, -18, -20, -20, -26], more: { cost: -30, add: 46 }, max: 99 },
    stampede: { name: 'Stampede', cd: 45, unlock: 40, unit: 'total damage', desc: 'A charging mob crosses the whole field until its strength runs out.', val: [4000, 6000, 9000, 13000], cost: [0, -30, -40, -54], more: { cost: -20, add: 650 }, max: 99 }
  },
  rising: {
    drain: { name: 'Blood Drain', cd: 3, unit: 'damage', desc: 'A quick strike that turns the wound into your own health.', val: [18, 25, 40, 60, 80, 100, 140, 180, 220, 260], cost: [0, 350, 1000, 2500, 4000, -10, -14, -14, -16, -20], more: { cost: -25, add: 13 }, max: 99 },
    deathless: { name: 'Deathless Hour', cd: 23, unlock: 3, unit: 'seconds', desc: 'Nobody on your side can die while it lasts.', val: [4, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9], cost: [0, 10000, 25000, 40000, 65000, -16, -16, -20, -20, -24], max: 10 },
    graves: { name: 'Grasping Graves', cd: 15, unlock: 9, unit: 'damage', desc: 'Hands burst from the soil, hold enemies still and squeeze.', val: STRIKEVAL, dur: STRIKEDUR, burn: STRIKEBURN, cost: STRIKECOST, max: 10 },
    drowse: { name: 'Heavy Eyes', cd: 23, unlock: 12, unit: 'seconds', desc: 'Every enemy moves and fights in slow motion.', val: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14], cost: [0, 1000, 2500, 4000, 6500, -16, -16, -20, -20, -24], max: 10 },
    again: { name: 'Rise Again', cd: 25, unlock: 18, unit: '% chance', desc: 'Up to three of your chosen undead climb out beside you.', val: [55, 60, 65, 70, 75, 80, 85, 90, 95, 100], cost: [0, 5000, 10000, 30000, 45000, -20, -24, -24, -26, -30], max: 10 },
    dragon: { name: 'Bone Dragon', cd: 42.5, unlock: 23, unit: 'total damage', desc: 'A skeletal dragon sweeps the field until its strength runs out.', val: [4000, 6000, 9000, 13000], cost: [0, -30, -40, -54], more: { cost: -20, add: 650 }, max: 99 }
  }
};

/* ---------- allies ----------
   lead what a call costs, wait seconds until he can be called again (see D.waitOf), r reach, cd seconds between attacks, sp walking speed, k what kind of fighter */
D.AL = {
  classic: {
    farm: { name: 'Farmhand', lead: 5, unlock: 2, desc: 'No training, plenty of heart. Best in crowds.', hp: [37, 50, 70, 100, 140, 188, 265, 370, 550, 845], dmg: [11, 15, 19, 30, 38, 55, 76, 107, 151, 220], cost: [0, 275, 850, 1850, 3700, 5900, 7850, 10000, 14000, 20000], r: 110, cd: 1.0, sp: 110 },
    blade: { name: 'Blade Guard', lead: 10, unlock: 4, desc: 'Steady soldier with sword and shield. Holds the line.', hp: [197, 282, 390, 512, 665, 865, 1119, 1452, 1741, 2100], dmg: [9, 12, 17, 22, 29, 36, 43, 60, 73, 83], cost: [0, 700, 1350, 4200, 9000, -8, -14, -18, -22, -26], r: 116, cd: 2, sp: 110 },
    pike: { name: 'Pike Guard', lead: 15, unlock: 5, desc: 'Jabs over the front line. Fragile up close.', hp: [42, 54, 80, 110, 150, 215, 303, 417, 627, 942], dmg: [20, 29, 41, 59, 84, 122, 170, 233, 330, 460], cost: [0, 750, 1500, 4500, 9500, -10, -16, -20, -24, -28], r: 192, cd: 2, sp: 110 },
    archer: { name: 'Archer', lead: 10, wait: 3, unlock: 6, desc: 'Long reach, thin skin. Shoots flyers first.', hp: [29, 40, 59, 85, 113, 165, 230, 320, 480, 719], dmg: [12, 17, 24, 32, 45, 64, 83, 94, 119, 140], cost: [0, 750, 1500, 4500, 9500, -12, -18, -22, -26, -30], r: 495, cd: 2, sp: 110, k: 'shoot' },
    iron: { name: 'Iron Guard', lead: 30, unlock: 14, desc: 'A walking wall. Slow to swing, slower to fall.', hp: [802, 1037, 1350, 1760, 2280, 2973, 3860, 4635, 5560, 6675], dmg: [15, 21, 25, 34, 40, 51, 61, 70, 88, 105], cost: [0, 1500, 3000, 5800, 14500, -14, -20, -26, -30, -34], r: 110, cd: 2.5, sp: 110, area: 1, kb: 14 },
    monk: { name: 'Healer Monk', lead: 40, unlock: 15, desc: 'Mends allies, Liran and the gate.', hp: [200, 235, 280, 320, 420, 475, 550, 650, 720, 795], dmg: [45, 52, 60, 70, 85, 100, 130, 170, 250, 340], cost: [0, -18, -18, -20, -20, -20, -24, -24, -24, -30], r: 412, cd: 3.5, sp: 110, k: 'heal' },
    general: { name: 'General Boaz', lead: 55, unlock: 17, one: 1, desc: 'The old legend. Nobody has ever moved him.', hp: [2450, 3200, 4200, 5350, 7000, 9150, 11150, 14450, 17300, 28000], dmg: [29, 35, 40, 50, 60, 65, 75, 80, 87, 93], cost: [0, -20, -20, -24, -24, -24, -30, -30, -30, -40], r: 126, cd: 0.9, sp: 110, area: 1, kb: 26 },
    lancer: { name: 'Lance Rider', lead: 45, unlock: 23, desc: 'Charges in on horseback with a long lance.', hp: [355, 425, 545, 660, 850, 1025, 1230, 1475, 1620, 1800], dmg: [85, 110, 145, 185, 240, 315, 440, 615, 850, 1285], cost: [0, 3000, 6500, 11000, 19500, -16, -22, -28, -32, -36], r: 220, cd: 2.5, sp: 209, horse: 1 },
    night: { name: 'Night Blade', lead: 5, find: 'red', desc: 'In and out before they notice. Throws knives, too.', hp: [29, 40, 59, 85, 113, 165, 230, 320, 480, 719], dmg: [11, 15, 19, 30, 38, 55, 76, 107, 151, 220], cost: [0, 2000, 3550, 6000, 9550, -12, -18, -22, -26, -30], r: 110, r2: 286, cd: 1.5, sp: 220, k: 'dual' },
    frost: { name: 'Frost Archer', lead: 20, find: 'blue', desc: 'Her arrows freeze whatever they hit.', hp: [29, 40, 59, 85, 113, 165, 230, 320, 480, 719], dmg: [12, 17, 24, 32, 45, 64, 83, 94, 119, 140], cost: [0, 2000, 3550, 6000, 9550, -12, -18, -22, -26, -30], r: 495, cd: 4, sp: 110, k: 'shoot', freeze: 1.6 },
    smith: { name: 'Blacksmith', lead: 10, find: 'red', one: 1, desc: 'Hands a real sword to every Farmhand near him.', hp: [120], dmg: [0], cost: [0], r: 260, cd: 1, sp: 110, k: 'smith', max: 1 },
    gunsmith: { name: 'Gunsmith', lead: 10, find: 'red', one: 1, desc: 'Hands a long rifle to every Archer near him.', hp: [120], dmg: [0], cost: [0], r: 260, cd: 1, sp: 110, k: 'gunsmith', max: 1 },
    rider: { name: 'Storm Rider Yael', lead: 65, find: 'gold', one: 1, desc: 'Hurls a bolt from horseback that goes through the whole crowd.', hp: [1810, 1965, 2145, 2357, 2591, 2850, 3135, 3450, 4140, 4965], dmg: [405, 450, 490, 523, 585, 632, 670, 750, 818, 891], cost: [0, -34, -34, -40, -40, -40, -46, -46, -46, -50], r: 330, cd: 3, sp: 165, horse: 1, area: 1, k: 'bolt' }
  },
  rising: {
    crawl: { name: 'Crawler', lead: 2, desc: 'Half the body, twice the hurry.', hp: [8, 12, 17, 25, 35, 45, 65, 83, 112, 211], dmg: [12, 30, 50, 65, 75, 100, 124, 158, 195, 245], cost: [0, 1500, 3000, 6000, 12000, 24000, 48000, 96000, 192000, 384000], r: 72, cd: 1.4, sp: 154 },
    zed: { name: 'Shambler', lead: 5, unlock: 4, desc: 'Average fighter, once you ignore the smell.', hp: [257, 410, 529, 663, 832, 1052, 1431, 1797, 2215, 2510], dmg: [9, 12, 17, 22, 29, 36, 43, 60, 73, 83], cost: [0, 700, 2100, 6300, 18900, -10, -14, -20, -26, -32], r: 105, cd: 1, sp: 154 },
    zpike: { name: 'Spear Shambler', lead: 15, unlock: 5, desc: 'Hits very hard, thinks very little.', hp: [31, 40, 60, 82, 112, 161, 227, 312, 470, 706], dmg: [40, 58, 82, 118, 168, 244, 340, 466, 660, 920], cost: [0, 750, 2500, 7500, 20000, -15, -20, -25, -30, -35], r: 192, cd: 2, sp: 110 },
    zbow: { name: 'Bow Shambler', lead: 10, wait: 3, unlock: 6, desc: 'The only undead who learned to aim.', hp: [29, 50, 75, 103, 127, 198, 302, 407, 500, 666], dmg: [12, 20, 24, 32, 45, 64, 83, 94, 119, 140], cost: [0, 1500, 3000, 6000, 12000, -20, -25, -30, -35, -40], r: 495, cd: 2, sp: 110, k: 'shoot' },
    ghost: { name: 'Ghost Swordsman', lead: 10, unlock: 7, desc: 'Every cut slows the living down.', hp: [323, 412, 675, 1000, 1456, 1876, 2226, 2987, 3450, 4000], dmg: [20, 30, 40, 59, 75, 98, 125, 150, 175, 220], cost: [0, 3000, 6000, 12000, 24000, -20, -30, -40, -50, -60], r: 112, cd: 1.5, sp: 140, slow: 2 },
    zrider: { name: 'Grave Rider', lead: 50, unlock: 11, desc: 'A dead rider on a dead horse. Still faster than you.', hp: [355, 425, 545, 660, 850, 1025, 1230, 1475, 1620, 1800], dmg: [85, 110, 145, 185, 240, 315, 440, 615, 850, 1285], cost: [0, 3000, 6500, 11000, 19500, -16, -22, -28, -32, -36], r: 209, cd: 2.5, sp: 209, horse: 1 },
    hag: { name: 'Hex Hag', lead: 30, unlock: 13, desc: 'Stitches the undead back together with green fire.', hp: [200, 235, 280, 320, 420, 475, 550, 650, 720, 795], dmg: [23, 25, 30, 35, 42, 50, 75, 85, 125, 170], cost: [0, -18, -18, -20, -20, -20, -24, -24, -24, -30], r: 412, cd: 3.5, sp: 110, k: 'heal' },
    oni: { name: 'Oni', lead: 35, unlock: 14, desc: 'Red, huge and in no hurry.', hp: [1052, 1537, 2150, 2760, 3280, 3973, 4260, 5635, 6560, 7675], dmg: [30, 41, 50, 70, 80, 102, 120, 140, 160, 250], cost: [0, 6000, 12000, 24000, 54500, -14, -20, -26, -30, -34], r: 112, cd: 2.5, sp: 94, area: 1, kb: 20 },
    lamp: { name: 'Bomb Lantern', lead: 5, unlock: 15, desc: 'Runs at them. Goes off.', hp: [29, 40, 59, 75, 85, 95, 105, 110, 150, 200], dmg: [50, 100, 150, 200, 250, 300, 400, 500, 550, 600], cost: [0, 7500, 10000, 50000, -10, -12, -18, -22, -26, -30], r: 44, cd: 1, sp: 230, k: 'bomb' },
    piper: { name: 'Dirge Piper', lead: 20, unlock: 17, one: 1, desc: 'His tune makes nearby undead hit half again as hard.', hp: [37, 50, 70, 100, 140, 188, 265, 370, 550, 845], dmg: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], cost: [0, -12, -12, -12, -24, -24, -24, -24, -24, -24], r: 280, cd: 1, sp: 110, k: 'buff', buff: 0.5 },
    spider: { name: 'Spider Queen', lead: 70, unlock: 21, desc: 'Eight legs, no patience. Clears a crowd alone.', hp: [1810, 1965, 2135, 2357, 2591, 2850, 3135, 3450, 4140, 4965], dmg: [405, 450, 490, 523, 585, 632, 670, 750, 818, 891], cost: [0, -34, -34, -40, -40, -40, -46, -46, -46, -50], r: 130, cd: 3, sp: 165, area: 1 },
    shogun: { name: 'Bone Shogun', lead: 60, unlock: 31, one: 1, desc: 'He lost to Liran once. Now he works for you.', hp: [2450, 3200, 4200, 5350, 7000, 9150, 11150, 14450, 17300, 20800], dmg: [29, 35, 40, 50, 60, 65, 75, 80, 87, 93], cost: [0, -20, -20, -24, -24, -24, -30, -30, -30, -40], r: 150, cd: 1.0, sp: 110, area: 1, kb: 26 },
    necro: { name: 'Necromancer', lead: 40, find: 'blue', one: 1, desc: 'Keeps calling armoured dead out of the ground.', hp: [37, 50, 70, 100, 140, 188, 265, 370, 550, 845], dmg: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], cost: [0, 10000, 25000, 50000, 100000, -20, -25, -40, -50, -60], r: 300, cd: 9, sp: 110, k: 'necro' }
  }
};

/* ---------- enemies ----------
   pts: how much of a wave's budget one of them uses (also its share of the loot) */
D.EN = {
  /* classic campaign */
  sh0: { name: 'Shambler', hp: 40, dmg: 7, r: 105, cd: 2, sp: 154, pts: 1 },
  crawl: { name: 'Crawler', hp: 18, dmg: 8, r: 68, cd: 1.5, sp: 120, pts: 0.4 },
  shA: { name: 'Axe Shambler', hp: 60, dmg: 12, r: 110, cd: 2.4, sp: 154, pts: 1.5 },
  shS: { name: 'Sword Shambler', hp: 105, dmg: 17, r: 108, cd: 2.4, sp: 154, pts: 2.1 },
  shH: { name: 'Hammer Shambler', hp: 210, dmg: 35, r: 108, cd: 2.5, sp: 140, pts: 3.8 },
  shP: { name: 'Spear Shambler', hp: 45, dmg: 20, r: 190, cd: 2.5, sp: 120, pts: 1.9, stiff: 1 },
  shB: { name: 'Bow Shambler', hp: 40, dmg: 10, r: 480, cd: 2.5, sp: 110, pts: 2, k: 'shoot' },
  brA: { name: 'Axe Brute', hp: 350, dmg: 30, r: 115, cd: 2, sp: 110, pts: 5, heavy: 1 },
  brS: { name: 'Sword Brute', hp: 440, dmg: 40, r: 115, cd: 2, sp: 110, pts: 6, heavy: 1 },
  brH: { name: 'Hammer Brute', hp: 650, dmg: 55, r: 115, cd: 2.4, sp: 104, pts: 8, heavy: 1, kb: 60 },
  brP: { name: 'Spear Brute', hp: 250, dmg: 30, r: 215, cd: 2.5, sp: 110, pts: 5, heavy: 1, stiff: 1, kb: 40 },
  brB: { name: 'Bow Brute', hp: 125, dmg: 25, r: 490, cd: 2.5, sp: 104, pts: 4, k: 'shoot', heavy: 1 },
  bat: { name: 'Dusk Bat', hp: 25, dmg: 12, r: 60, cd: 1.5, sp: 140, pts: 1.6, fly: 150 },
  batE: { name: 'Violet Bat', hp: 100, dmg: 25, r: 60, cd: 1.4, sp: 150, pts: 3, fly: 150 },
  grider: { name: 'Grave Rider', hp: 450, dmg: 70, r: 205, cd: 2.5, sp: 209, pts: 9, stiff: 1, horse: 1 },
  hag: { name: 'Hex Hag', hp: 320, dmg: 45, r: 300, cd: 2.6, sp: 110, pts: 7, k: 'heal' },
  oniS: { name: 'Oni', hp: 700, dmg: 48, r: 112, cd: 3, sp: 94, pts: 9, heavy: 1, kb: 30 },
  oniB: { name: 'Great Oni', hp: 2400, dmg: 120, r: 135, cd: 2.8, sp: 94, pts: 25, stiff: 1, area: 1, kb: 90, big: 1 },
  lan: { name: 'Bomb Lantern', hp: 40, dmg: 60, r: 40, cd: 1, sp: 190, pts: 2.6, k: 'bomb' },
  lanE: { name: 'Hellfire Lantern', hp: 200, dmg: 170, r: 40, cd: 1, sp: 225, pts: 6, k: 'bomb' },
  drum: { name: 'War Drummer', hp: 85, dmg: 0, r: 280, cd: 1, sp: 110, pts: 4, k: 'buff', buff: 0.25 },
  drumE: { name: 'Hell Drummer', hp: 300, dmg: 0, r: 280, cd: 1, sp: 120, pts: 7, k: 'buff', buff: 0.25 },
  pipe: { name: 'Dirge Piper', hp: 125, dmg: 0, r: 280, cd: 1, sp: 110, pts: 5, k: 'buff', buff: 0.5 },
  pipeE: { name: 'Hell Piper', hp: 425, dmg: 0, r: 280, cd: 1, sp: 120, pts: 9, k: 'buff', buff: 0.5 },
  whW: { name: 'Spike Wheel', hp: 1500, dmg: 150, r: 108, cd: 3.2, sp: 95, pts: 16, stiff: 1, area: 1 },
  whF: { name: 'Fire Wheel', hp: 2000, dmg: 200, r: 110, cd: 3.2, sp: 100, pts: 21, stiff: 1, area: 1 },
  whS: { name: 'Steel Wheel', hp: 2750, dmg: 250, r: 112, cd: 3.2, sp: 95, pts: 28, stiff: 1, area: 1 },
  ten: { name: 'Tengu', hp: 1000, dmg: 85, r: 112, cd: 2, sp: 110, pts: 12, heavy: 1 },
  tenF: { name: 'Winged Tengu', hp: 1000, dmg: 85, r: 100, cd: 2.0, sp: 125, pts: 13, fly: 160, heavy: 1 },
  spid: { name: 'Spider Queen', hp: 4000, dmg: 75, r: 126, cd: 2.6, sp: 165, pts: 38, stiff: 1, area: 1, multi: 3, split: 3, big: 1 },
  spidling: { name: 'Spiderling', hp: 120, dmg: 22, r: 50, cd: 1.0, sp: 170, pts: 1, k: 'rush' },
  shog: { name: 'Bone Shogun', hp: 15000, dmg: 330, r: 230, cd: 2.4, sp: 88, pts: 95, stiff: 1, area: 1, kb: 110, boss: 1, big: 1 },
  tIron: { name: 'Turned Iron Guard', hp: 2600, dmg: 95, r: 112, cd: 2.5, sp: 121, pts: 20, stiff: 1, area: 1 },
  tFarm: { name: 'Turned Farmhand', hp: 420, dmg: 70, r: 110, cd: 1.2, sp: 200, pts: 6 },
  tNight: { name: 'Turned Night Blade', hp: 360, dmg: 60, r: 104, r2: 264, cd: 1.5, sp: 220, pts: 8, k: 'dual' },
  tGen: { name: 'Turned General', hp: 6500, dmg: 130, r: 130, cd: 1.4, sp: 120, pts: 44, stiff: 1, area: 1, kb: 60, big: 1 },
  tFrost: { name: 'Turned Frost Archer', hp: 380, dmg: 55, r: 495, cd: 2.5, sp: 120, pts: 10, k: 'shoot', freeze: 1.1 },
  tGun: { name: 'Turned Gunner', hp: 420, dmg: 110, r: 500, cd: 2.5, sp: 120, pts: 12, k: 'shoot', gun: 1 },
  tRider: { name: 'Turned Storm Rider', hp: 6000, dmg: 260, r: 330, cd: 3, sp: 165, pts: 46, stiff: 1, area: 1, horse: 1, big: 1, k: 'bolt' },
  gIron: { name: 'Giant Turned Iron Guard', hp: 30000, dmg: 420, r: 190, cd: 2.4, sp: 88, pts: 130, stiff: 1, area: 1, kb: 120, boss: 1, big: 1 },
  gFarm: { name: 'Giant Turned Farmhand', hp: 36000, dmg: 460, r: 190, cd: 1.9, sp: 100, pts: 140, stiff: 1, area: 1, kb: 120, boss: 1, big: 1 },

  /* second campaign: the living */
  hSt: { name: 'Farmhand', hp: 37, dmg: 7, r: 105, cd: 2, sp: 154, pts: 1 },
  hKn: { name: 'Knife Farmhand', hp: 55, dmg: 12, r: 105, cd: 2.2, sp: 154, pts: 1.5 },
  hSw: { name: 'Armed Farmhand', hp: 95, dmg: 18, r: 110, cd: 2.4, sp: 154, pts: 2.1 },
  hBl: { name: 'Blade Guard', hp: 220, dmg: 16, r: 116, cd: 2, sp: 110, pts: 3.4 },
  hAr: { name: 'Archer', hp: 45, dmg: 13, r: 480, cd: 2.5, sp: 110, pts: 2.2, k: 'shoot' },
  hGu: { name: 'Rifle Archer', hp: 90, dmg: 34, r: 500, cd: 2.6, sp: 105, pts: 4, k: 'shoot', gun: 1 },
  hPi: { name: 'Pike Guard', hp: 60, dmg: 26, r: 190, cd: 2.5, sp: 110, pts: 2.3, stiff: 1 },
  hIr: { name: 'Iron Guard', hp: 1000, dmg: 34, r: 112, cd: 2.5, sp: 94, pts: 10, stiff: 1, area: 1 },
  hMo: { name: 'Healer Monk', hp: 260, dmg: 45, r: 300, cd: 2.4, sp: 110, pts: 7, k: 'heal' },
  hGe: { name: 'General Boaz', hp: 3200, dmg: 60, r: 130, cd: 1.4, sp: 110, pts: 26, stiff: 1, area: 1, kb: 40, big: 1 },
  hLa: { name: 'Lance Rider', hp: 420, dmg: 75, r: 209, cd: 2.5, sp: 209, pts: 9, stiff: 1, horse: 1 },
  hTa: { name: 'Stilt Walker', hp: 150, dmg: 20, r: 125, cd: 2, sp: 110, pts: 3.4, tall: 1 },
  hS1: { name: 'Shield Bearer', hp: 380, dmg: 20, r: 112, cd: 2.2, sp: 104, pts: 5, heavy: 1, shield: 0.7 },
  hS2: { name: 'Green Shield Bearer', hp: 620, dmg: 32, r: 114, cd: 2.2, sp: 104, pts: 7.5, heavy: 1, shield: 0.75 },
  hS3: { name: 'Blue Shield Bearer', hp: 950, dmg: 46, r: 116, cd: 2.2, sp: 104, pts: 10, stiff: 1, shield: 0.8 },
  hCa: { name: 'Powder Cart', hp: 420, dmg: 420, r: 50, cd: 1, sp: 120, pts: 8, k: 'bomb', stiff: 1 },
  hFr: { name: 'Frost Archer', hp: 220, dmg: 40, r: 490, cd: 2.6, sp: 110, pts: 7, k: 'shoot', freeze: 1.1 },
  hNi: { name: 'Night Blade', hp: 90, dmg: 18, r: 104, r2: 264, cd: 1.5, sp: 220, pts: 3.4, k: 'dual' },
  hBa: { name: 'Standard Bearer', hp: 160, dmg: 0, r: 280, cd: 1, sp: 110, pts: 5, k: 'buff', buff: 0.35 },
  hRi: { name: 'Storm Rider Yael', hp: 2700, dmg: 180, r: 330, cd: 3, sp: 165, pts: 32, stiff: 1, area: 1, horse: 1, big: 1, k: 'bolt' },
  hGF: { name: 'Giant Farmhand', hp: 5200, dmg: 150, r: 170, cd: 1.9, sp: 120, pts: 42, stiff: 1, area: 1, kb: 80, big: 1 },
  hGI: { name: 'Giant Iron Guard', hp: 13500, dmg: 210, r: 190, cd: 2.4, sp: 94, pts: 120, stiff: 1, area: 1, kb: 110, boss: 1, big: 1 }
};

/* which enemies each wave holds, one letter per type */
const CK = { a: 'sh0', b: 'shA', c: 'shS', d: 'shH', e: 'shP', f: 'shB', g: 'brA', h: 'brS', i: 'brH', j: 'brP', k: 'brB', l: 'bat', m: 'grider', n: 'hag', o: 'oniS', p: 'oniB', q: 'lan', r: 'lanE', s: 'drum', t: 'pipe', u: 'whW', v: 'whF', w: 'whS', x: 'ten', y: 'tenF', z: 'spid', A: 'shog', B: 'tIron', C: 'tFarm', D: 'tNight', E: 'tGen', F: 'tFrost', G: 'tGun', H: 'tRider', I: 'gIron', J: 'gFarm' };
const CW = 'a ab ab abce abcegl abcegl bcfg cefghl ghj cehp cfhjlo cdfhioq fghjkoq efhijkoq fkoq bcdefgijku bcdhjklou bcdijkoqu hjkloqu dfjloquxy cdfhjosvx cdjkoqsvy chmov cdhkmqsvx cdeflmqsuy dhikosuv dhksvxy dfhklsuvy dhlmsvxy dikmnosvx cdhikntvx dinpqst klmnpqtwy kntwx dilmnoptu noprt ikmnotwxy klrtwy mnoprtvwx dimnotxz noptwxyz mnoptvwz mnoprtvxz inptwxyz kmnprtxyz knptwxyz knptuvwxz nprtuvwxz knprtwxyz mprxyzA mnprswyzB cdmpwxBCD nprstxyDE dnzBCDF cdsuvwCDF cmptwzDEF cnpstCE mpqrwxyzG tuvwzCEFG cdnrtCDEFI nrwCDEFG cdmpwxBCD pwAFG nptuvwEFH nptuvwEFI mnpqwCDFH dqsvCDEF dpyCDEFG mnprxyzDEH nprwzCDFIJ'.split(' ');
const RK = { a: 'hSt', b: 'hKn', c: 'hSw', d: 'hBl', e: 'hAr', f: 'hGu', g: 'hPi', h: 'hIr', i: 'hMo', j: 'hGe', k: 'hLa', l: 'hTa', m: 'hS1', n: 'hS2', o: 'hS3', p: 'hCa', q: 'hFr', r: 'hNi', s: 'hBa', t: 'hRi', u: 'hGF', v: 'hGI' };
const RW = 'abcl abcl aceg abcegr cder acdeg bcdeghlmr adeghjlmr cdhkn bcejklmrs cdejlmns acdfins fhijklors fijos adhiklmrs hirsu dfhijkos fjlors hijnorsu dhijkmost hijlopstu hiklnopsu ijknorstu fijlopstu fijkprstu ijopqstu ijmnoqstu ijmnorstu ijopqrst hjkoprtuv'.split(' ');
D.WAVES = {
  classic: CW.map(s => s.split('').map(c => CK[c])),
  rising: RW.map(s => s.split('').map(c => RK[c]))
};
D.BOSS = {
  classic: { 10: ['oniB'], 20: ['ten', 'tenF'], 30: ['whF', 'whF'], 40: ['spid'], 50: ['shog'], 60: ['gIron'], 63: ['shog'], 65: ['gIron'], 70: ['gIron', 'gFarm'] },
  rising: { 10: ['hGe'], 20: ['hRi'], 30: ['hGI', 'hGF'] }
};
D.MAXWAVE = { classic: 70, rising: 30 };
D.REPLAY = { classic: 50, rising: 30 };   /* wave select opens after this wave */
D.RISINGAT = 10;                          /* classic wave that opens the second campaign */

/* What the first win of a wave brings besides coins: one of every simple charm to start with, balls and a revive from the big bosses */
D.PRIZE = {
  classic: { 1: { power: 1, luck: 1, wealth: 1, haste: 1, peace: 1 }, 20: { balls: 100, revives: 1 }, 30: { balls: 150, revives: 1 }, 40: { balls: 240, revives: 1 }, 50: { balls: 500 } },
  rising: {}
};
/* wave rewards in gems */
D.MILESTONE = {
  classic: { 10: 5, 20: 10, 30: 15, 40: 20, 50: 100, 60: 40, 70: 150 },
  rising: { 5: 5, 10: 10, 15: 15, 20: 20, 25: 25, 30: 100 }
};

/* ---------- charms ---------- */
D.CH = {
  power: { name: 'Power Charm', cost: 4, fx: ['power'], desc: 'Far more critical hits for your whole side.' },
  luck: { name: 'Luck Charm', cost: 4, fx: ['luck'], desc: 'Enemies drop twice as much.' },
  wealth: { name: 'Wealth Charm', cost: 4, fx: ['wealth'], desc: 'Everything that drops flies straight to you.' },
  haste: { name: 'Haste Charm', cost: 4, fx: ['haste'], desc: 'Allies walk and strike faster.' },
  peace: { name: 'Peace Charm', cost: 6, fx: ['peace'], desc: 'Enemies hit half as hard. Also, chickens.' },
  gBlade: { name: 'Giant Blade Charm', cost: 14, fx: ['giant:blade'], desc: 'A giant silver Blade Guard fights beside you.', mode: 'classic' },
  gIron: { name: 'Giant Iron Charm', cost: 18, fx: ['giant:iron'], desc: 'A giant golden Iron Guard fights beside you.', mode: 'classic' },
  gPike: { name: 'Giant Pike Charm', cost: 14, fx: ['giant:pike'], desc: 'A giant purple Pike Guard fights beside you.', mode: 'classic' },
  gFarm: { name: 'Giant Farmhand Charm', cost: 12, fx: ['giant:farm'], desc: 'A giant, very loyal Farmhand fights beside you.', mode: 'classic' },
  gNight: { name: 'Giant Shadow Charm', cost: 14, fx: ['giant:night'], desc: 'A giant Night Blade fights beside you.', mode: 'classic' },
  gGen: { name: 'Giant General Charm', cost: 22, fx: ['giant:general'], desc: 'General Boaz, but enormous.', mode: 'classic' },
  gRider: { name: 'Giant Rider Charm', cost: 24, fx: ['giant:rider'], desc: 'Yael and her horse, both enormous.', mode: 'classic' },
  gBlade2: { name: 'Power Blade Charm', cost: 17, fx: ['giant:blade', 'power'], desc: 'The giant Blade Guard and a Power Charm in one.', mode: 'classic' },
  gIron2: { name: 'Lucky Iron Charm', cost: 21, fx: ['giant:iron', 'luck'], desc: 'The giant Iron Guard and a Luck Charm in one.', mode: 'classic' },
  gPike2: { name: 'Hasty Pike Charm', cost: 17, fx: ['giant:pike', 'haste'], desc: 'The giant Pike Guard and a Haste Charm in one.', mode: 'classic' },
  gFarm2: { name: 'Wealthy Farm Charm', cost: 15, fx: ['giant:farm', 'wealth'], desc: 'The giant Farmhand and a Wealth Charm in one.', mode: 'classic' },
  gNight2: { name: 'Peaceful Shadow Charm', cost: 19, fx: ['giant:night', 'peace'], desc: 'The giant Night Blade and a Peace Charm in one.', mode: 'classic' },
  gGen2: { name: 'Lucky General Charm', cost: 25, fx: ['giant:general', 'luck'], desc: 'The giant General and a Luck Charm in one.', mode: 'classic' },
  gRider2: { name: 'Wealthy Rider Charm', cost: 27, fx: ['giant:rider', 'wealth'], desc: 'The giant Rider and a Wealth Charm in one.', mode: 'classic' },
  gOni: { name: 'Oni Charm', cost: 18, fx: ['giant:oni'], desc: 'A towering Oni fights beside you.', mode: 'rising' },
  horde: { name: 'Horde Charm', cost: 14, fx: ['horde'], desc: 'You begin with a whole mob at your back.', mode: 'rising' }
};
D.CHLIST = Object.keys(D.CH);

/* ---------- supplies ---------- */
D.CONS = {
  rice: { name: 'Rice Bowl', name2: 'Rotten Bowl', cost: 6, desc: 'Heals the hero to full.' },
  feast: { name: 'Feast Tray', name2: 'Rotten Feast', cost: 10, desc: 'Heals the hero and every ally to full.' },
  cup: { name: 'Tea Cup', name2: 'Skull Snack', cost: 6, desc: '+25 leadership at once.', desc2: '+25 brains at once.' },
  pot: { name: 'Tea Pot', name2: 'Brain Jar', cost: 10, desc: '+50 leadership at once.', desc2: '+50 brains at once.' }
};
D.CONSLIST = ['rice', 'feast', 'cup', 'pot'];
D.SUPPLY = [
  { id: 'double', name: 'Double Coins Forever', cost: 40, once: 1, desc: 'Every battle pays double the coins, in both campaigns, for good.' },
  { id: 'pWelcome', name: 'Welcome Pack', cost: 25, desc: 'A bit of everything.', give: { balls: 50, revives: 2, rice: 2, feast: 1, cup: 2, pot: 1, luck: 5, gIron: 1, gPike: 1 }, give2: { balls: 50, revives: 2, rice: 2, feast: 1, cup: 2, pot: 1, luck: 5, gOni: 1 } },
  { id: 'pGreat', name: 'Traveler Pack', cost: 35, desc: 'Food, tea and balls for the road.', give: { balls: 100, revives: 2, rice: 5, cup: 5, power: 2, wealth: 2 } },
  { id: 'pSuper', name: 'Captain Pack', cost: 45, desc: 'Food and tea for a whole squad.', give: { balls: 100, revives: 2, feast: 3, pot: 3, luck: 3, haste: 3 } },
  { id: 'pDom', name: 'Conqueror Pack', cost: 200, desc: 'Everything, and a lot of it.', give: { balls: 200, revives: 5, rice: 10, feast: 10, cup: 10, pot: 10, power: 5, luck: 5, wealth: 5, haste: 5, peace: 5, gBlade: 2, gIron: 2, gPike: 2 }, give2: { balls: 200, revives: 5, rice: 10, feast: 10, cup: 10, pot: 10, power: 5, luck: 5, wealth: 5, haste: 5, peace: 5, gOni: 5, horde: 5 } },
  { id: 'balls', name: '50 Pachinko Balls', cost: 20, desc: 'For the pachinko machine.', give: { balls: 50 } },
  { id: 'revive', name: 'Revive', cost: 5, desc: 'Stand up again after a defeat, with the gate repaired and a blast around you.', give: { revives: 1 } },
  { id: 'rice', name: 'Rice Bowl', name2: 'Rotten Bowl', cost: 6, desc: 'Heals the hero to full.', give: { rice: 1 } },
  { id: 'feast', name: 'Feast Tray', name2: 'Rotten Feast', cost: 10, desc: 'Heals the hero and every ally to full.', give: { feast: 1 } },
  { id: 'cup', name: 'Tea Cup', name2: 'Skull Snack', cost: 6, desc: '+25 leadership at once.', desc2: '+25 brains at once.', give: { cup: 1 } },
  { id: 'pot', name: 'Tea Pot', name2: 'Brain Jar', cost: 10, desc: '+50 leadership at once.', desc2: '+50 brains at once.', give: { pot: 1 } }
];

/* ---------- booster packs: rarity 0 common, 1 uncommon, 2 rare, 3 super-rare, 4 extremely rare ---------- */
D.RAR = [
  { k: 'C', name: 'common', col: '#4f8fe0' }, { k: 'U', name: 'uncommon', col: '#8a55d8' }, { k: 'R', name: 'rare', col: '#e0a92c' },
  { k: 'SR', name: 'super-rare', col: '#f07a28' }, { k: 'ER', name: 'extremely rare', col: '#e0322f' }
];
D.POOL = [
  [{ coins: 2000 }, { gems: 5 }, { balls: 50 }, { revives: 1 }, { rice: 1 }, { cup: 1 }, { luck: 1 }, { power: 1 }],
  [{ coins: 5000 }, { gems: 15 }, { balls: 100 }, { revives: 2 }, { rice: 3 }, { feast: 2 }, { cup: 3 }, { pot: 2 }, { wealth: 2 }, { haste: 2 }],
  [{ coins: 12000 }, { gems: 40 }, { balls: 250 }, { revives: 4 }, { feast: 5 }, { pot: 5 }, { peace: 3 }, { gBlade: 1 }, { gPike: 1 }, { gFarm: 1 }, { up: 'ally' }],
  [{ coins: 35000 }, { gems: 150 }, { balls: 700 }, { revives: 8 }, { gIron: 2 }, { gNight: 2 }, { gGen: 1 }, { up: 'ally', n: 2 }],
  [{ coins: 100000 }, { gems: 600 }, { balls: 2000 }, { revives: 15 }, { rice: 30 }, { gGen: 5 }, { gRider: 3 }, { up: 'ally', n: 3 }]
];
D.PACKS = [
  { id: 'reward', name: 'Reward Pack', n: 1, min: 0, cost: 0, desc: '1 item. A gift for finishing a bonus wave.', odds: [80, 17, 3, 0, 0] },
  { id: 'starter', name: 'Starter Pack', n: 1, min: 0, cost: -15, desc: '1 item. At least common.', odds: [55, 33, 10, 1.7, 0.3] },
  { id: 'soldier', name: 'Soldier Pack', n: 4, min: 1, cost: -50, desc: '4 items. At least 1 uncommon.', odds: [55, 32, 10, 2.5, 0.5] },
  { id: 'hero', name: 'Hero Pack', n: 8, min: 2, cost: -120, desc: '8 items. At least 1 rare.', odds: [48, 34, 13, 4, 1] },
  { id: 'general', name: 'General’s Pack', n: 3, min: 2, cost: -90, desc: '3 items, with one free level for an ally you own.', odds: [40, 38, 17, 4, 1], ally: 1 },
  { id: 'jumbo', name: 'Jumbo Pack', n: 21, min: 3, cost: -1500, desc: '21 items. At least 1 super-rare.', odds: [42, 34, 16, 6, 2] }
];

/* ---------- presents ---------- */
D.PRESENT = {
  red: [{ coins: 1 }, { coins: 1 }, { balls: 8 }, { balls: 12 }, { rice: 1 }, { cup: 1 }, { luck: 1 }, { wealth: 1 }, { haste: 1 }, { power: 1 }],
  blue: [{ coins: 2.5 }, { balls: 25 }, { revives: 1 }, { feast: 1 }, { pot: 1 }, { gems: 3 }, { peace: 1 }, { luck: 2 }, { gFarm: 1 }, { gBlade: 1 }],
  gold: [{ coins: 6 }, { balls: 60 }, { gems: 10 }, { revives: 2 }, { feast: 2 }, { gIron: 1 }, { gPike: 1 }, { gNight: 1 }, { gGen: 1 }]
};
/* chance that a present holds an ally you have not found yet */
D.FIND = { red: 0.3, blue: 0.45, gold: 0.7 };

/* ---------- daily reward: five-day loop ---------- */
D.DAILY = [
  { coins: 400 }, { balls: 15 }, { rice: 1, cup: 1 }, { luck: 1, wealth: 1 }, { gems: 3, balls: 25 }
];

/* ---------- achievements: gems on completion ---------- */
D.ACH = [
  { id: 'coins15', name: 'Deep Pockets', desc: 'Hold 15,000 coins at once.', gems: 3 },
  { id: 'revive', name: 'Not Today', desc: 'Get back up with a Revive.', gems: 2 },
  { id: 'cut100', name: 'Clean Sweep', desc: 'Defeat 100 enemies with Crescent Cut.', n: 100, gems: 5 },
  { id: 'sword250', name: 'Up Close', desc: 'Defeat 250 enemies with the sword.', n: 250, gems: 5 },
  { id: 'w25', name: 'Holding the Line', desc: 'Finish wave 25.', gems: 5 },
  { id: 'w50', name: 'The Valley Stands', desc: 'Finish wave 50.', gems: 15 },
  { id: 'w70', name: 'Out the Other Side', desc: 'Finish wave 70.', gems: 30 },
  { id: 'spider', name: 'Web Developer', desc: 'Defeat a Spider Queen.', gems: 5 },
  { id: 'shogun', name: 'Regime Change', desc: 'Defeat the Bone Shogun.', gems: 10 },
  { id: 'lan50', name: 'Lights Out', desc: 'Defeat 50 Bomb Lanterns.', n: 50, gems: 5 },
  { id: 'oni50', name: 'Horned Ones', desc: 'Defeat 50 Oni.', n: 50, gems: 5 },
  { id: 'alone', name: 'One Man Army', desc: 'Win a wave from 5 up without calling an ally.', gems: 5 },
  { id: 'gate10', name: 'Not a Scratch', desc: 'Win 10 waves without a mark on the gate.', n: 10, gems: 5 },
  { id: 'pacifist', name: 'I’ll Just Watch', desc: 'Win a wave without Liran landing a hit.', gems: 5 },
  { id: 'farmonly', name: 'Harvest Time', desc: 'Win a wave from 5 up using only Farmhands and the Blacksmith.', gems: 5 },
  { id: 'all', name: 'Everybody Out', desc: 'Call every classic ally at least once.', gems: 10 },
  { id: 'balls1000', name: 'Pinball Wizard', desc: 'Launch 1,000 pachinko balls.', n: 1000, gems: 15 },
  { id: 'smith25', name: 'Properly Armed', desc: 'Have the Blacksmith arm 25 Farmhands.', n: 25, gems: 5 },
  { id: 'gun25', name: 'Loud and Clear', desc: 'Have the Gunsmith arm 25 Archers.', n: 25, gems: 5 },
  { id: 'lv10', name: 'Again! Again!', desc: 'Raise any wave to level 10.', gems: 15 },
  { id: 'rise30', name: 'King of the Dead', desc: 'Finish the Undead Uprising.', gems: 30 }
];

/* ---------- stages ----------
   The valley stays the same place the whole way: gate, bridge, the tree with the banner, the portal. What changes is the season, every ten waves,
   and the light: odd waves are fought by day, even ones by night. Behind the portal there is no day. */
D.STAGE = {
  classic: [['valley', 'night'], ['autumn', 'dusk'], ['snow', 'frost'], ['blossom', 'moon'], ['ruins'], ['ember'], ['abyss']],
  rising: [['cavern'], ['marsh'], ['ember']]
};
D.stageOf = function (mode, wave) { const a = D.STAGE[mode], s = a[Math.min(a.length - 1, Math.floor((wave - 1) / 10))]; return s[(wave - 1) % s.length]; };
/* the world map: one place for every ten waves, and its name */
D.PLACE = {
  classic: ['Green Valley', 'Autumn Woods', 'Snow Pass', 'Blossom Hill', 'Fallen Village', 'The Burning Deep', 'The Otherside'],
  rising: ['The Otherside', 'Ghost Marsh', 'The Burning Deep']
};
D.placeOf = (mode, wave) => { const a = D.PLACE[mode]; return a[Math.min(a.length - 1, Math.floor((wave - 1) / 10))]; };

/* ---------- leadership ---------- */
/* cap: most points held at each level. cost: points the next level takes. rate: points a second.
   Read off the original's bar, only the cost of level 4 is a guess. */
D.LEAD = { cap: [50, 80, 105, 130], cost: [25, 50, 75], rate: [1, 2, 2.5, 3] };
/* how long an ally takes to get ready again after he was called: a quarter of a second for each point he costs, unless he has a wait of his own */
D.waitOf = def => def.wait || Math.max(1, def.lead * 0.25);

/* ---------- pay ---------- */
/* A wave is worth PAY times D.waveCoins. SHARE: [wave, how much of that is the reward for winning]; the rest is dropped by the enemies. In between it grows evenly */
D.PAY = 1.32; D.SHARE = [[1, 1 / 3], [5, 0.6], [15, 0.75], [99, 0.75]]; D.BONUSSHARE = 0.6;
/* balls and gems for a win, next to what is found */
D.WINBALLS = w => 16 + Math.floor(w / 5); D.WINGEMS = w => w < 3 ? 0 : 1;
D.waveCoins = function (mode, w, lv) {
  const base = mode === 'rising' ? 260 + 156 * w + 9 * w * w : 220 + 73 * w + 2.15 * w * w;
  return base * (1 + 0.12 * ((lv || 1) - 1));
};

/* helpers shared by the shop and the battle */
D.valueAt = function (it, lv) {
  if (lv <= 0) return 0;
  if (lv <= it.val.length) return it.val[lv - 1];
  return it.val[it.val.length - 1] + it.more.add * (lv - it.val.length);
};
D.priceAt = function (it, lv) {            /* price to go from lv to lv+1, or null when maxed */
  const max = it.max || (it.cost ? it.cost.length : 1);
  if (lv >= max) return null;
  if (lv < it.cost.length) return it.cost[lv];
  return it.more ? it.more.cost : null;
};
})(typeof window !== 'undefined' ? window : globalThis);
