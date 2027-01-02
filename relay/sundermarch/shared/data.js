// Every rule and price in Sundermarch. Change balance here and run `npm run balance`.
export const VERSION = '0.9.1';
export const DT = 0.1;                       // seconds in one step of the battle
export const FIELD = { half: 45, wide: 34, city: 67.5, cityWide: 40.5 };   // metres from the middle to a wall, half the field's width, depth of a city, half its width
export const QUEUE = 8;                      // how many soldiers can wait in line at one building
export const SACK = 16;                      // seconds the winner's army burns the city before the match closes
export const START = { ore: 320, food: 160, power: 20 };
export const BREAKING = { at: 8 * 60, every: 30, more: 1 };        // late on, walls crumble faster and faster, so no match lasts for ever

// What an attack does to what it hits. 'blade' is close combat, 'shot' is arrows and bullets, 'blast' is anything that explodes or burns an area.
export const HITS = {
  blade: { light: 1, heavy: 0.8, air: 1, wall: 0.4 },
  shot: { light: 1, heavy: 0.75, air: 1.35, wall: 0.25 },
  pierce: { light: 0.7, heavy: 1.55, air: 1, wall: 0.9 },
  blast: { light: 1.25, heavy: 0.75, air: 0.8, wall: 1.6 },
};

// ---- the city: where things can be built. u is metres behind the wall, z is across.
// Four rows with streets between them. A building is up to 11 m across and the keep 19 m: nothing may touch, and no roof may hide the door behind it.
export const PLOTS = [[11, -8.5], [11, 8.5], [11, -27], [11, 27], [24.5, -8.5], [24.5, 8.5], [24.5, -27], [24.5, 27], [41.5, -27], [41.5, 27], [58.5, -8.5], [58.5, 8.5], [58.5, -27], [58.5, 27]];
export const KEEP = { u: 41.5, z: 0 }, ORE = { u: 24.5, z: -53 }, YARD = { u: 4, z: 0 };
export const SLOTS = [-27, -13.5, 0, 13.5, 27];                    // tower places along the wall
export const LINE = { least: 9, each: 0.85, edge: 3, sight: 19 };          // how wide an army draws itself up: half its width, plus so much for every place in the army, up to the edge of the field; and how far a soldier looks for an enemy

// Four tiers each. cost is [ore, food], time is seconds. need is the keep tier for the first tier; after that a building may not be a higher tier than the keep.
export const BUILDINGS = {
  keep: { name: 'Keep', max: 1, hp: 1, tiers: [{ cost: [0, 0], time: 0 }, { cost: [300, 150], time: 24 }, { cost: [480, 260], time: 34 }, { cost: [750, 420], time: 44 }], desc: 'The heart of the city. Its tier decides how far everything else can be upgraded, how fast power gathers and which call-downs you have.' },
  refinery: { name: 'Refinery', max: 3, need: 1, tiers: [{ cost: [190, 0], time: 12 }, { cost: [230, 60], time: 16 }, { cost: [300, 100], time: 24 }, { cost: [440, 160], time: 32 }], desc: 'Sends haulers out to the ore field and brings the ore back. The closer it stands to the ore, the shorter the trip.' },
  farm: { name: 'Farm', max: 3, need: 1, tiers: [{ cost: [120, 0], time: 9 }, { cost: [150, 0], time: 14 }, { cost: [220, 0], time: 20 }, { cost: [320, 0], time: 28 }], desc: 'Grows food and lets you keep a larger army.' },
  barracks: { name: 'Barracks', max: 2, need: 1, tiers: [{ cost: [110, 0], time: 9 }, { cost: [170, 70], time: 15 }, { cost: [250, 110], time: 22 }, { cost: [360, 180], time: 30 }], desc: 'The infantry building. Trains and upgrades those who fight up close, and those who look after them.' },
  range: { name: 'Shooting Range', max: 2, need: 1, tiers: [{ cost: [110, 0], time: 9 }, { cost: [170, 70], time: 15 }, { cost: [250, 110], time: 22 }, { cost: [360, 180], time: 30 }], desc: 'The ranged building. Trains and upgrades shooters and snipers.' },
  works: { name: 'War Works', max: 2, need: 2, tiers: [{ cost: [260, 80], time: 16 }, { cost: [300, 120], time: 20 }, { cost: [330, 150], time: 26 }, { cost: [460, 230], time: 34 }], desc: 'Builds and upgrades tanks and artillery.' },
  hatchery: { name: 'Hatchery', max: 2, need: 2, tiers: [{ cost: [240, 140], time: 16 }, { cost: [290, 170], time: 20 }, { cost: [330, 210], time: 26 }, { cost: [460, 290], time: 34 }], desc: 'Raises and upgrades fast fliers.' },
  sanctum: { name: 'Mage Tower', max: 1, need: 2, tiers: [{ cost: [190, 100], time: 14 }, { cost: [230, 130], time: 18 }, { cost: [330, 210], time: 26 }, { cost: [440, 290], time: 34 }], desc: 'Trains and upgrades spellcasters: mages and priests, and warlocks from tier 2.' },
  ultimate: { name: 'Hall of Champions', max: 1, need: 3, tiers: [{ cost: [420, 260], time: 26 }, { cost: [360, 220], time: 26 }, { cost: [420, 280], time: 30 }, { cost: [560, 360], time: 36 }], desc: 'The ultimate building. Trains and upgrades the giants, and from tier 3 the one champion of your people.' },
  research: { name: 'Research Center', max: 1, need: 1, tiers: [{ cost: [170, 60], time: 14 }, { cost: [220, 100], time: 18 }, { cost: [290, 140], time: 24 }, { cost: [410, 220], time: 32 }], desc: 'Studies improvements for the whole city.' },
  armory: { name: 'Armory', max: 1, need: 1, tiers: [{ cost: [170, 60], time: 14 }, { cost: [230, 100], time: 18 }, { cost: [300, 140], time: 24 }, { cost: [420, 220], time: 32 }], desc: 'Better weapons and armour for every soldier.' },
};
export const TRADE = { give: 100, get: 65 };                              // the market: ore for food, or food for ore
export const KEEP_ORE = [8.5, 10, 12, 15], KEEP_FOOD = [4.4, 5.2, 6.4, 8], POWER = [0.55, 0.75, 1.0, 1.3], POWER_MAX = 120;
export const HAUL = { speed: 7.5, dig: 5.5, drop: 1.8, gap: 2.9, n: [1, 2, 2, 3], load: [62, 55, 84, 88] };
export const FARM_FOOD = [3, 5.2, 8.2, 12.5], CAP = { base: 14, farm: [6, 9, 12, 15], keep: [0, 4, 8, 12], most: 74 };
export const TRAIN = [1, 1.25, 1.55, 1.9];                               // how fast a building trains, by tier
// Spoils of the field: ore a second for an army past the middle. half is the worth of soldiers that earns half of it.
export const SPOILS = { most: 10.5, half: 110, food: 0.4 };
export const WALL = { hp: [2800, 4500, 6900, 8800], armour: [0, 0.08, 0.16, 0.24], mend: 9, tiers: [{ cost: [0, 0], time: 0 }, { cost: [260, 0], time: 20 }, { cost: [420, 0], time: 28 }, { cost: [630, 0], time: 38 }] };
export const FOCUS = 1.5;                                                // the building you watch works this much faster

// Studies in the Research Center and the Armory. at: the tier of the building it needs, in order. `per` is what one level gives.
export const STUDIES = {
  drill: { at: 'research', name: 'Drill Yards', max: 2, need: [1, 3], cost: [[140, 60], [360, 160]], time: [22, 36], per: { train: 0.12 }, desc: 'Soldiers train 12% faster.' },
  yields: { at: 'research', name: 'Better Yields', max: 2, need: [1, 3], cost: [[150, 50], [380, 140]], time: [22, 36], per: { ore: 0.12, food: 0.12 }, desc: 'Ore and food come in 12% faster.' },
  masonry: { at: 'research', name: 'Masonry', max: 2, need: [2, 3], cost: [[200, 40], [420, 100]], time: [24, 36], per: { wall: 0.15, tower: 0.12 }, desc: 'The wall is 15% stronger and towers hit 12% harder.' },
  channel: { at: 'research', name: 'Channelling', max: 2, need: [2, 4], cost: [[180, 120], [420, 260]], time: [24, 38], per: { power: 0.2 }, desc: 'Power gathers 20% faster.' },
  banner: { at: 'research', name: 'Signature Lore', max: 1, need: [3], cost: [[520, 320]], time: [44], per: {}, desc: 'The lore only your people know.' },
  arcana: { at: 'sanctum', name: 'Deeper Magic', max: 3, need: [1, 3, 4], cost: [[180, 130], [360, 260], [600, 420]], time: [24, 34, 42], per: { magic: 0.12 }, desc: 'Every spellcaster hits, heals and shields 12% harder.' },
  weapons: { at: 'armory', name: 'Weapons', max: 4, need: [1, 2, 3, 4], cost: [[140, 60], [250, 120], [440, 220], [760, 380]], time: [22, 28, 36, 44], per: { dmg: 0.09 }, desc: 'Every soldier hits 9% harder.' },
  armour: { at: 'armory', name: 'Armour', max: 4, need: [1, 2, 3, 4], cost: [[140, 60], [250, 120], [440, 220], [760, 380]], time: [22, 28, 36, 44], per: { hp: 0.09 }, desc: 'Every soldier has 9% more health.' },
  wings: { at: 'armory', name: 'War Harness', max: 2, need: [2, 4], cost: [[260, 180], [600, 380]], time: [28, 42], per: { air: 0.1 }, desc: 'Fliers hit 10% harder and have 10% more health.' },
};

// ---- towers on the wall. dmg per second is dmg / rate.
export const TOWERS = {
  guard: { name: 'Guard Tower', cost: [90, 0], range: 18, dmg: 20, rate: 0.8, hit: 'shot', air: 1, ground: 1, desc: 'Quick shots at one enemy, on the ground or in the air.' },
  blast: { name: 'Blast Tower', cost: [140, 0], range: 20, dmg: 58, rate: 2.6, hit: 'blast', splash: 2.6, ground: 1, desc: 'Heavy shells into a crowd on the ground.' },
  sky: { name: 'Sky Tower', cost: [120, 0], range: 22, dmg: 42, rate: 1.1, hit: 'pierce', air: 1, chain: 2, desc: 'Strikes fliers, and jumps to two more.' },
};
export const TOWER_UP = [1.7, 2.3, 3, 4], TOWER_COST = [1, 1.4, 2.4, 4], TOWER_TIME = [8, 12, 16, 22];

// ---- soldiers. slot: line shooter special assassin sniper | mage priest warlock | armour siege | flyer great | champion
// from: building, need: its tier, cost [ore, food], time, cap, hp, dmg, rate (seconds between hits), range, spd, hit, armour
// stalk: walks unseen until it strikes, and that first blow counts so many times over. snipe: aims at the dearest enemy in reach instead of the nearest.
// Soldiers of the armour slot draw the fire of whoever is close to them.
// What spells do: chain jumps to that many more, pulse heals and shields (ward) everyone in reach every few seconds, curse makes what it hits take `more` damage and deal `weak` less.
export const SLOT = { line: ['barracks', 1], shooter: ['range', 1], special: ['barracks', 2], assassin: ['barracks', 2], sniper: ['range', 2], mage: ['sanctum', 1], priest: ['sanctum', 1], warlock: ['sanctum', 2], armour: ['works', 1], siege: ['works', 2], flyer: ['hatchery', 1], great: ['ultimate', 1], champion: ['ultimate', 3] };
const U = (id, slot, name, cost, time, cap, hp, dmg, rate, range, spd, hit, armour, more = {}) => ({ id, slot, name, cost, time, cap, hp, dmg, rate, range, spd, hit, armour, from: SLOT[slot][0], need: SLOT[slot][1], ...more });
// Four upgrades for each kind of soldier, bought where it is trained. `per` is what one level gives; level n needs that building at tier n.
export const UPGRADES = {
  armor: { name: 'Armor', per: 0.07, desc: 'Takes 7% less damage a level.' },
  health: { name: 'Health', per: 0.1, desc: 'Has 10% more health a level.' },
  damage: { name: 'Damage', per: 0.1, desc: 'Hits, heals and shields 10% harder a level.' },
  speed: { name: 'Speed', per: 0.06, desc: 'Moves and attacks 6% faster a level.' },
};
export const GRADE = { more: [1, 1.7, 2.7, 4], time: [14, 20, 28, 36] };
export const FACTIONS = {
  human: {
    name: 'The Highmark', kind: 'Human', color: '#3f7fd8', land: 'green',
    pros: ['The strongest wall and towers', 'Tanks and guns that win from a distance'], cons: ['Foot soldiers cost more', 'Slow to march'],
    mods: { wall: 0.12, tower: 0.12, spd: -0.05 },
    lore: { name: 'Combined Arms', desc: 'Riflemen, tanks and guns reach 12% further.', per: { reach: 0.12 } },
    names: { keep: 'Citadel', refinery: 'Steam Refinery', farm: 'Grange', barracks: 'Barracks', range: 'Shooting Range', ultimate: 'War Hangar', works: 'Tank Works', hatchery: 'Griffin Roost', sanctum: 'Mage Tower', research: 'Royal Academy', armory: 'Gun Foundry', guard: 'Gatling Tower', blast: 'Mortar Tower', sky: 'Flak Tower' },
    units: [
      U('footman', 'line', 'Footman', [42, 20], 6.2, 1, 142, 13, 1, 1.4, 3.1, 'blade', 'light', { desc: 'Holds the line behind a shield.' }),
      U('rifleman', 'shooter', 'Rifleman', [54, 24], 7, 1, 74, 15, 1.1, 10, 3, 'shot', 'light', { air: 1, desc: 'Shoots far, on the ground and into the air.' }),
      U('medic', 'special', 'Field Medic', [80, 60], 11, 2, 110, 0, 1, 8, 3.1, 'shot', 'light', { heal: 15, desc: 'Mends the wounded near by.' }),
      U('nightblade', 'assassin', 'Nightblade', [92, 58], 10.5, 2, 165, 34, 0.9, 1.6, 4.3, 'blade', 'light', { stalk: 4, desc: 'Slips past the front unseen and goes for shooters, casters and guns. The first strike hits four times as hard.' }),
      U('sharpshooter', 'sniper', 'Sharpshooter', [112, 52], 11.5, 2, 84, 128, 3.1, 17, 2.8, 'shot', 'light', { air: 1, snipe: 1, min: 3, desc: 'One heavy shot at the most valuable enemy in reach, on the ground or in the air.' }),
      U('stormmage', 'mage', 'Storm Mage', [115, 80], 11, 2, 150, 46, 1.6, 11, 3, 'shot', 'light', { air: 1, chain: 3, desc: 'Lightning that jumps from one enemy to three more, on the ground and in the air.' }),
      U('priest', 'priest', 'High Priest', [105, 80], 11.5, 2, 180, 0, 1, 8, 3.1, 'shot', 'light', { pulse: { heal: 20, ward: 50, r: 7, every: 5 }, desc: 'Every five seconds heals everyone near by and puts a shield of light on them.' }),
      U('hexer', 'warlock', 'Warlock', [180, 135], 15.5, 3, 270, 74, 1.8, 10, 2.9, 'blast', 'light', { air: 1, splash: 1.8, curse: { more: 0.25, weak: 0, time: 5 }, desc: 'Cursed enemies take 25% more damage from everyone for five seconds.' }),
      U('tank', 'armour', 'Ironclad Tank', [190, 60], 17, 4, 860, 62, 1.7, 8.5, 2.7, 'pierce', 'heavy', { splash: 0.9, desc: 'Draws the fire of everyone near by and shrugs it off. Its gun goes through armour.' }),
      U('howitzer', 'siege', 'Howitzer', [250, 80], 21, 4, 340, 118, 3.4, 19, 2.3, 'blast', 'heavy', { splash: 2.6, min: 5, desc: 'Shells crowds and walls from far behind.' }),
      U('griffin', 'flyer', 'Griffin Rider', [120, 90], 12, 2, 290, 25, 1, 2.6, 5.2, 'blade', 'air', { fly: 1, air: 1, desc: 'Fast, and good against other fliers.' }),
      U('skyship', 'great', 'Skyship', [430, 170], 30, 7, 1650, 92, 1.5, 8, 3, 'blast', 'air', { fly: 1, air: 1, splash: 1.8, desc: 'A flying gun deck.' }),
      U('marshal', 'champion', 'The Lord Marshal', [820, 400], 44, 10, 4300, 190, 1.2, 9, 2.6, 'pierce', 'heavy', { air: 1, splash: 1.4, big: 1, aura: { dmg: 0.12, r: 9 }, desc: 'A walking fortress. Soldiers near it hit 12% harder.' }),
    ],
    casts: [
      { id: 'hospital', name: 'Field Hospital', cost: 30, keep: 1, r: 7, kind: 'heal', amount: 26, time: 6, desc: 'Heals your soldiers in the ring for six seconds.' },
      { id: 'barrage', name: 'Artillery Barrage', cost: 50, keep: 2, r: 7, kind: 'strike', amount: 62, hits: 8, time: 4, hit: 'blast', desc: 'Eight shells fall across the ring.' },
      { id: 'drop', name: 'Parachute Drop', cost: 85, keep: 3, r: 5, kind: 'call', unit: 'rifleman', n: 9, plus: 'footman', m: 5, desc: 'Fourteen soldiers land where you point.' },
    ],
  },
  undead: {
    name: 'The Hollow Court', kind: 'Undead', color: '#8d5fd3', land: 'waste',
    pros: ['Cheap, quick swarms', 'The fallen rise again'], cons: ['Each soldier is weak', 'Area damage tears through them'],
    mods: { wall: -0.08, rise: 0.16 },
    lore: { name: 'Endless Muster', desc: 'Twice as many of your fallen foot soldiers rise again.', per: { rise: 0.16 } },
    names: { keep: 'Black Throne', refinery: 'Bone Mill', farm: 'Grave Garden', barracks: 'Crypt', range: 'Archer Crypt', ultimate: 'Hall of the Dead King', works: 'Flesh Works', hatchery: 'Bat Spire', sanctum: 'Ritual Circle', research: 'Forbidden Library', armory: 'Soul Forge', guard: 'Bone Spitter', blast: 'Plague Cauldron', sky: 'Wailing Spire' },
    units: [
      U('risen', 'line', 'Risen', [44, 18], 6.4, 1, 78, 8.5, 1, 1.3, 3.3, 'blade', 'light', { pack: 2, half: 1, desc: 'Two for the price of one.' }),
      U('archer', 'shooter', 'Bone Archer', [47, 18], 6.4, 1, 60, 13, 1.1, 9.5, 3.1, 'shot', 'light', { air: 1, desc: 'Cheap arrows, on the ground and into the air.' }),
      U('necromancer', 'special', 'Necromancer', [105, 70], 12, 2, 120, 17, 1.5, 8, 2.9, 'blast', 'light', { splash: 1, raise: 5.5, desc: 'Raises a Risen from the fallen near by, again and again.' }),
      U('shade', 'assassin', 'Shade', [86, 54], 10, 2, 140, 30, 0.85, 1.6, 4.5, 'blade', 'light', { stalk: 4, leech: 0.5, desc: 'Drifts past the front unseen and goes for shooters, casters and guns. The first strike hits four times as hard, and it drinks the life it takes.' }),
      U('gravemarksman', 'sniper', 'Grave Marksman', [105, 50], 11.5, 2, 76, 112, 3.1, 16.5, 2.8, 'shot', 'light', { air: 1, snipe: 1, min: 3, curse: { more: 0.15, weak: 0, time: 4 }, desc: 'A heavy bolt at the most valuable enemy in reach. Its victim takes 15% more damage for four seconds.' }),
      U('lich', 'mage', 'Frost Lich', [110, 80], 11, 2, 150, 50, 1.8, 10.5, 2.9, 'blast', 'light', { air: 1, splash: 1.7, slow: 0.6, desc: 'Bolts of frost that burst and slow everything they touch.' }),
      U('bloodpriest', 'priest', 'Blood Priest', [100, 78], 11.5, 2, 175, 0, 1, 8, 3.1, 'shot', 'light', { pulse: { heal: 46, ward: 0, r: 7.5, every: 4 }, desc: 'Every four seconds knits everyone near by back together.' }),
      U('soulbinder', 'warlock', 'Dread Warlock', [175, 138], 15.5, 3, 280, 95, 1.7, 9.5, 2.9, 'pierce', 'light', { air: 1, leech: 0.6, curse: { more: 0.1, weak: 0.25, time: 5 }, desc: 'Drains the life of one enemy after another. The cursed hit 25% weaker.' }),
      U('hulk', 'armour', 'Stitched Hulk', [160, 90], 15, 4, 980, 58, 1.6, 1.9, 2.8, 'blade', 'heavy', { splash: 1.5, desc: 'Wades in, swings at everything round it and draws their blows.' }),
      U('catapult', 'siege', 'Plague Catapult', [230, 90], 20, 4, 310, 92, 3.4, 18, 2.4, 'blast', 'heavy', { splash: 2.6, min: 5, rot: 9, desc: 'What it hits keeps rotting for four seconds.' }),
      U('bat', 'flyer', 'Grave Bats', [100, 70], 10.5, 2, 215, 22, 0.9, 2.2, 5.6, 'blade', 'air', { fly: 1, air: 1, leech: 0.35, desc: 'Drink the life of what they bite.' }),
      U('wraith', 'great', 'Bone Wyrm', [390, 210], 28, 7, 1450, 84, 1.4, 6.5, 3.6, 'blast', 'air', { fly: 1, air: 1, splash: 2, desc: 'A dead dragon that breathes cold fire.' }),
      U('king', 'champion', 'The Hollow King', [780, 440], 44, 10, 3900, 175, 1.3, 8, 2.6, 'blast', 'heavy', { air: 1, splash: 2, big: 1, raise: 2.6, desc: 'Every few seconds another of the fallen stands up for him.' }),
    ],
    casts: [
      { id: 'mending', name: 'Dark Mending', cost: 30, keep: 1, r: 7, kind: 'heal', amount: 25, time: 6, desc: 'Knits your soldiers back together for six seconds.' },
      { id: 'plague', name: 'Plague Rain', cost: 50, keep: 2, r: 8, kind: 'field', amount: 34, time: 9, hit: 'blast', slow: 0.8, desc: 'Rot falls on the ring for nine seconds.' },
      { id: 'again', name: 'Rise Again', cost: 80, keep: 3, r: 10, kind: 'raise', n: 14, desc: 'Up to fourteen of the fallen in the ring stand up on your side.' },
    ],
  },
  dragon: {
    name: 'The Emberwing Brood', kind: 'Dragons', color: '#e0632c', land: 'waste',
    pros: ['The best fliers in the world', 'Fire that burns whole crowds'], cons: ['Few and expensive', 'Weak towers, thin wall'],
    mods: { wall: -0.06, tower: -0.1, air: 0.08 },
    lore: { name: 'Old Fire', desc: 'Everything your dragons burn keeps burning for four seconds.', per: { burn: 0.3 } },
    names: { keep: 'Elder Nest', refinery: 'Ember Mine', farm: 'Hunting Ground', barracks: 'Whelp Den', range: 'Spitter Den', ultimate: 'Elder Roost', works: 'Scale Pits', hatchery: 'Dragon Hatchery', sanctum: 'Fire Temple', research: 'Hall of Embers', armory: 'Claw Forge', guard: 'Flame Totem', blast: 'Magma Maw', sky: 'Sun Lance' },
    units: [
      U('whelp', 'line', 'Whelp', [52, 26], 7.3, 1, 172, 17, 1, 1.5, 3.7, 'blade', 'light', { splash: 1.2, desc: 'Small, fast and always hungry. Its breath singes everyone it bites at.' }),
      U('spitter', 'shooter', 'Ember Spitter', [59, 29], 7.6, 1, 96, 20, 1.3, 9, 3.1, 'shot', 'light', { air: 1, splash: 0.6, desc: 'Spits fire at the ground and the sky.' }),
      U('shaman', 'special', 'Flame Shaman', [100, 70], 12, 2, 150, 22, 1.4, 8, 3, 'blast', 'light', { splash: 1.1, aura: { dmg: 0.1, r: 7 }, desc: 'Soldiers near it hit 10% harder.' }),
      U('cinderstalker', 'assassin', 'Cinder Stalker', [96, 62], 10.5, 2, 180, 35, 0.95, 1.7, 4.5, 'blade', 'light', { stalk: 3.5, rot: 10, desc: 'Creeps past the front unseen and goes for shooters, casters and guns. The first strike hits hard and leaves its victim burning.' }),
      U('emberlance', 'sniper', 'Ember Lance', [118, 58], 12, 2, 98, 120, 3.2, 16, 2.9, 'shot', 'light', { air: 1, snipe: 1, min: 3, splash: 0.9, rot: 8, desc: 'One white-hot bolt at the most valuable enemy in reach. It bursts and burns.' }),
      U('pyromancer', 'mage', 'Pyromancer', [118, 85], 11, 2, 160, 54, 1.9, 10.5, 3, 'blast', 'light', { splash: 1.9, rot: 9, desc: 'Fireballs that burst in the crowd and keep burning.' }),
      U('ashpriest', 'priest', 'Ember Priest', [108, 84], 11.5, 2, 185, 0, 1, 8, 3.1, 'shot', 'light', { pulse: { heal: 27, ward: 0, rage: 1.12, r: 7, every: 4 }, desc: 'Every four seconds warms everyone near by: they heal, and hit 12% harder.' }),
      U('smokewitch', 'warlock', 'Smoke Warlock', [185, 142], 15.5, 3, 290, 76, 1.8, 9.5, 3, 'blast', 'light', { air: 1, splash: 2.2, curse: { more: 0.15, weak: 0.15, time: 5 }, desc: 'Choking smoke. The cursed take 15% more damage and hit 15% weaker.' }),
      U('scaleback', 'armour', 'Scaleback', [190, 85], 17.5, 4, 1080, 56, 1.4, 2.2, 3.1, 'pierce', 'heavy', { desc: 'A wingless dragon in armour of its own. Enemies near it attack it first.' }),
      U('salamander', 'siege', 'Magma Salamander', [255, 100], 21, 4, 440, 96, 3.2, 16, 2.5, 'blast', 'heavy', { splash: 2.6, min: 4, desc: 'Throws molten rock.' }),
      U('wyvern', 'flyer', 'Wyvern', [118, 82], 11.5, 2, 320, 27, 1, 4, 5.4, 'blade', 'air', { fly: 1, air: 1, desc: 'Fast wings and a sting.' }),
      U('elder', 'great', 'Elder Dragon', [430, 260], 31, 7, 1850, 100, 1.4, 6.5, 3.8, 'blast', 'air', { fly: 1, air: 1, splash: 2.2, desc: 'The fire that ends sieges.' }),
      U('matriarch', 'champion', 'The Broodmother', [900, 500], 48, 10, 4100, 185, 1.2, 7.5, 3.4, 'blast', 'air', { fly: 1, air: 1, splash: 2.4, big: 1, desc: 'Mother of them all.' }),
    ],
    casts: [
      { id: 'warmth', name: 'Warming Flame', cost: 32, keep: 1, r: 7, kind: 'heal', amount: 22, time: 6, haste: 1.15, desc: 'Heals your soldiers and makes them attack faster.' },
      { id: 'firestorm', name: 'Firestorm', cost: 52, keep: 2, r: 7.5, kind: 'field', amount: 46, time: 6, hit: 'blast', desc: 'The sky burns for six seconds.' },
      { id: 'fury', name: 'Dragon Fury', cost: 80, keep: 3, r: 40, kind: 'rage', amount: 1.35, time: 10, desc: 'Your whole army hits 35% harder for ten seconds.' },
    ],
  },
  sea: {
    name: 'The Drowned Tide', kind: 'Sea', color: '#1fa89a', land: 'green',
    pros: ['Tough soldiers that heal by themselves', 'Water that slows the enemy'], cons: ['Slow, and hits softly', 'Few fliers worth the name'],
    mods: { regen: 0.010, spd: -0.06, air: -0.05 },
    lore: { name: 'Rising Tide', desc: 'Your soldiers heal themselves twice as fast.', per: { regen: 0.010 } },
    names: { keep: 'Coral Throne', refinery: 'Tide Dredge', farm: 'Kelp Beds', barracks: 'Shell Hall', range: 'Harpoon Hall', ultimate: 'Abyssal Gate', works: 'Deep Dock', hatchery: 'Spawning Pool', sanctum: 'Moon Grotto', research: 'Pearl Archive', armory: 'Trident Forge', guard: 'Harpoon Tower', blast: 'Geyser', sky: 'Storm Pearl' },
    units: [
      U('crab', 'line', 'Crab Guard', [48, 24], 7, 1, 188, 11, 1, 1.4, 2.9, 'blade', 'light', { desc: 'Hard shell, hard to move.' }),
      U('harpooner', 'shooter', 'Harpooner', [55, 26], 7.4, 1, 92, 15, 1.3, 8.8, 3, 'shot', 'light', { air: 1, slow: 0.82, desc: 'Barbed harpoons slow what they hit.' }),
      U('tidecaller', 'special', 'Tidecaller', [90, 65], 11.5, 2, 140, 14, 1.4, 8, 3, 'blast', 'light', { splash: 1.4, heal: 9, slow: 0.75, desc: 'Mends friends and slows enemies.' }),
      U('deepstalker', 'assassin', 'Deep Stalker', [92, 58], 10.5, 2, 190, 31, 0.95, 1.6, 4.1, 'blade', 'light', { stalk: 4, slow: 0.6, desc: 'Glides past the front unseen and goes for shooters, casters and guns. The first strike hits four times as hard, and its poison slows.' }),
      U('pearlshot', 'sniper', 'Pearl Marksman', [110, 54], 12, 2, 100, 118, 3.2, 16.5, 2.7, 'shot', 'light', { air: 1, snipe: 1, min: 3, slow: 0.55, desc: 'One heavy pearl at the most valuable enemy in reach. Whoever it hits can hardly walk.' }),
      U('stormsinger', 'mage', 'Storm Singer', [115, 80], 11, 2, 165, 43, 1.7, 10.5, 2.9, 'shot', 'light', { air: 1, chain: 2, slow: 0.75, desc: 'Sings down lightning that jumps to two more and slows them.' }),
      U('pearlpriest', 'priest', 'Pearl Priest', [105, 80], 11.5, 2, 195, 0, 1, 8, 3, 'shot', 'light', { pulse: { heal: 0, ward: 92, r: 7, every: 6 }, desc: 'Every six seconds wraps everyone near by in a bubble that takes the next blows.' }),
      U('seawitch', 'warlock', 'Sea Witch', [175, 135], 15.5, 3, 300, 66, 1.8, 9.5, 2.8, 'blast', 'light', { air: 1, splash: 2, slow: 0.7, curse: { more: 0.2, weak: 0.1, time: 5 }, desc: 'Black water that slows. The cursed take 20% more damage and hit 10% weaker.' }),
      U('turtle', 'armour', 'Siege Turtle', [185, 80], 17, 4, 1220, 46, 1.6, 6, 2.5, 'pierce', 'heavy', { desc: 'A moving wall with a gun on its back. Enemies near it attack it first.' }),
      U('urchin', 'siege', 'Urchin Mortar', [240, 90], 20.5, 4, 400, 96, 3.3, 17.5, 2.4, 'blast', 'heavy', { splash: 2.7, min: 5, desc: 'Lobs bursting urchins over the line.' }),
      U('ray', 'flyer', 'Storm Ray', [115, 80], 12, 2, 285, 23, 1.1, 5, 4.8, 'shot', 'air', { fly: 1, air: 1, desc: 'Glides over the field and shocks.' }),
      U('whale', 'great', 'Sky Whale', [410, 200], 30, 7, 2050, 78, 1.6, 6, 2.8, 'blast', 'air', { fly: 1, air: 1, splash: 2.4, desc: 'Slow, huge and hard to bring down.' }),
      U('kraken', 'champion', 'The Kraken', [840, 420], 45, 10, 5200, 165, 1.3, 6, 2.4, 'blast', 'heavy', { air: 1, splash: 2.6, big: 1, slow: 0.7, desc: 'Arms for everyone.' }),
    ],
    casts: [
      { id: 'rain', name: 'Healing Rain', cost: 30, keep: 1, r: 8, kind: 'heal', amount: 23, time: 7, desc: 'Rain that mends for seven seconds.' },
      { id: 'wave', name: 'Tidal Wave', cost: 52, keep: 2, r: 8, kind: 'strike', amount: 150, hits: 2, time: 1.2, hit: 'blast', push: 6, desc: 'Throws the enemy back towards their own wall.' },
      { id: 'whirlpool', name: 'Whirlpool', cost: 82, keep: 3, r: 8.5, kind: 'field', amount: 42, time: 8, hit: 'blast', slow: 0.35, desc: 'Drags the enemy down and all but stops them.' },
    ],
  },
};
// Found by test/tune.js: how much health and damage each side's early, middle and late soldiers are raised or lowered by, so no side is best at any stage.
export const STAGE = { line: 0, shooter: 0, special: 1, assassin: 1, sniper: 1, mage: 1, priest: 1, warlock: 1, armour: 1, flyer: 1, siege: 2, great: 2, champion: 2 };
export const EVEN = { human: [0.84, 1.56, 0.98], undead: [1.065, 0.702, 0.885], dragon: [0.925, 0.97, 0.79], sea: [1.205, 0.675, 1.32] };
export const SIDES = Object.keys(FACTIONS);
// Every kind of soldier in one list. A soldier is sent over the network as its place in this list: new ones go at the end.
export const UNITS = SIDES.flatMap((f) => FACTIONS[f].units.map((u) => Object.assign(u, { f })));
// What each level costs follows from what the soldier costs, though far less than in step with it.
UNITS.forEach((u, i) => { u.n = i; const k = 8 * Math.sqrt(u.cost[0] + u.cost[1]); u.grade = GRADE.more.map((q) => [Math.round((k * q * 0.7) / 5) * 5, Math.round((k * q * 0.3) / 5) * 5]); });
export const UNIT = Object.fromEntries(UNITS.map((u) => [u.id, u]));
export const unitOf = (f, slot) => FACTIONS[f].units.find((u) => u.slot === slot);
export const buildingName = (f, k) => FACTIONS[f].names[k] || BUILDINGS[k]?.name || TOWERS[k]?.name || 'Wall';
