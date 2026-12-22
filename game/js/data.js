'use strict';
/* All content tables. Percent values are fractions of the base stat. */
const COL = { cyan: '#3df5ff', blue: '#4d8dff', mag: '#ff2e88', vio: '#a55bff', gold: '#ffc84d', lime: '#8dff5a', red: '#ff3b4e', org: '#ff8a3d', white: '#e8f6ff', teal: '#3dffc0', pink: '#ff7ad9' };

/* Line icons, 24 by 24. */
const ICON = {
  pulse: 'M3 12h7M14 8l7 4-7 4zM5 7h4M5 17h4', arc: 'M13 2L5 13h6l-2 9 10-13h-6z', prism: 'M12 3l9 16H3zM2 9l7 3M13 12l9-3M14 14l8 1', rail: 'M2 12h20M6 7v10M10 5v14M14 7v10M19 10v4',
  halo: 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 1v5M12 18v5M1 12h5M18 12h5', katana: 'M4 20L20 4c0 6-5 11-11 13M4 20l3-1M6 15l3 3', disc: 'M12 3l2.5 3.6L19 6l-.6 4.500L22 12l-3.600 1.500L19 18l-4.500-.6L12 21l-2.500-3.600L5 18l.6-4.500L2 12l3.600-1.500L5 6l4.500.6zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', comet: 'M16 12a5 5 0 105 5 5 5 0 00-5-5zM12.500 13.500L3 4M15 11L9 3M11 16L3 11',
  wasp: 'M12 8l4 4-4 8-4-8zM8 12L2 7l2 7zM16 12l6-5-2 7zM12 8V4', sentry: 'M5 21h14l-3-6H8zM9 15V9h6v6M15 11h6M12 9V5', missile: 'M14 4c4-1 6-1 6-1s0 2-1 6l-8 8-4-4zM7 13l-4 1 3 3M11 17l-1 4-3-3', serpent: 'M4 19c6 1 6-5 2-6s-2-7 4-6 3 7 7 6 3-6 0-8M17 5l3-2',
  mine: 'M12 7a5 5 0 100 10 5 5 0 000-10zM12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.500 3.500M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19', hole: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 3c6 0 10 4 9 9M21 12c-1 5-5 9-10 8M3 12c0-4 2-7 6-8.500M11 20c-4 0-7-3-7.500-6', nova: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 5a7 7 0 100 14 7 7 0 000-14zM12 1a11 11 0 100 22 11 11 0 000-22z', strike: 'M12 2v12M8 2v9M16 2v9M4 18c0-2 4-3 8-3s8 1 8 3-4 3-8 3-8-1-8-3z',
  amp: 'M12 3l7 9h-4v9H9v-9H5z', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2', lens: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M12 9a3 3 0 100 6 3 3 0 000-6z', multi: 'M12 21V10M12 10L5 4M12 10l7-6M12 10V3M3 7l2-3 3 1M21 7l-2-3-3 1', velo: 'M3 6l7 6-7 6M10 6l7 6-7 6M17 6l5 6-5 6', dura: 'M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9', thr: 'M12 2l5 9v5H7v-5zM8 19l-1 3M12 18v4M16 19l1 3', plate: 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z', regen: 'M12 21C4 15 2 11 4 7s7-3 8 0c1-3 6-4 8 0s0 8-8 14zM8 12h2l1-3 2 6 1-3h2', magnet: 'M5 3v9a7 7 0 0014 0V3h-4v9a3 3 0 01-6 0V3zM5 7h4M15 7h4', link: 'M12 9a3 3 0 100 6 3 3 0 000-6zM5 3a2 2 0 100 4 2 2 0 000-4zM19 3a2 2 0 100 4 2 2 0 000-4zM5 17a2 2 0 100 4 2 2 0 000-4zM19 17a2 2 0 100 4 2 2 0 000-4zM6.500 6.500l3.500 3.500M17.500 6.500L14 10M6.500 17.500L10 14M17.500 17.500L14 14', crit: 'M12 5a7 7 0 100 14 7 7 0 000-14zM12 1v6M12 17v6M1 12h6M17 12h6M12 12h.01', luck: 'M12 12c-3-6-9-4-7 0s7 0 7 0c-6 3-4 9 0 7s0-7 0-7c3 6 9 4 7 0s-7 0-7 0c6-3 4-9 0-7s0 7 0 7', cap: 'M7 6h10v15H7zM10 3h4v3h-4zM13 9l-3 5h4l-3 4',
  heart: 'M12 21C4 15 2 11 4 7s7-3 8 0c1-3 6-4 8 0s0 8-8 14z', bomb: 'M10 8a7 7 0 100 14 7 7 0 000-14zM14 9l3-4 3 1M20 2v2M22 6h-2', drop: 'M12 3c5 7 6 9 6 12a6 6 0 01-12 0c0-3 1-5 6-12z', glass: 'M6 3h12l-2 10H8zM12 13v7M8 21h8M10 5l1 5', slow: 'M12 3v18M4 7l16 10M20 7L4 17M9 4l3 3 3-3M9 20l3-3 3 3', ghost: 'M5 21V10a7 7 0 0114 0v11l-3-2-2 2-2-2-2 2-2-2zM9 10v2M15 10v2', static: 'M2 12h4l2-7 4 14 4-14 2 7h4', echo: 'M4 9v6M8 6v12M12 3v18M16 6v12M20 9v6', skull: 'M12 3a8 8 0 00-5 14v3h10v-3a8 8 0 00-5-14zM9 11v2M15 11v2M11 17h2', coin: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 8l3 4-3 4-3-4z', fire: 'M12 22c-5 0-7-4-6-8 1-3 4-4 4-8 0 0 5 2 5 7 1-1 1-3 1-3 3 4 4 12-4 12z', up: 'M12 20V5M5 12l7-7 7 7', bolt: 'M13 2L5 13h6l-2 9 10-13h-6z', star: 'M12 2l3 7 7 .5-5.500 4.500L18 21l-6-4-6 4 1.500-7L2 9.500 9 9z', revive: 'M12 21V9M12 9c0-4-6-7-9-5 0 4 4 6 9 5zM12 9c0-4 6-7 9-5 0 4-4 6-9 5zM7 21h10', dice: 'M4 4h16v16H4zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01', ban: 'M12 3a9 9 0 100 18 9 9 0 000-18zM6 6l12 12', card: 'M4 6l9-3 5 14-9 3zM15 6h5v13', slot: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7', dash: 'M3 8h9M3 12h13M3 16h9M14 6l7 6-7 6',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4', gear: 'M12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.500 2.500M16.500 16.500L19 19M19 5l-2.500 2.500M7.500 16.500L5 19', tree: 'M12 21v-6M12 15L5 9M12 15l7-6M12 15V8M12 8a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM4 9a2 2 0 100-4 2 2 0 000 4zM20 9a2 2 0 100-4 2 2 0 000 4z', flag: 'M5 22V3M5 4h13l-3 4 3 4H5', book: 'M4 4h7a2 2 0 011 2v15a2 2 0 00-1-1H4zM20 4h-7a2 2 0 00-1 2v15a2 2 0 011-1h7z', left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8', pause: 'M8 5v14M16 5v14', back: 'M20 12H4M10 6l-6 6 6 6', check: 'M4 13l5 5L20 6'
};
const svg = (id, c) => `<svg class="ic${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[id] || ICON.star}"/></svg>`;

/* d damage, c cooldown, n count, p pierce or bounces, a area, s speed, t duration, j jumps */
const WEAPONS = {
  pulse: { name: 'Pulse Rifle', fam: 'Laser', col: COL.cyan, chip: 'clock', un: 'bolt', desc: 'Rapid bolts at the nearest threat.', b: { d: 15, c: .62, n: 1, p: 1, s: 620 }, lv: [{ n: 1 }, { d: .4, p: 1 }, { n: 1, c: -.1 }, { d: .55 }, { n: 1, c: -.15, p: 1 }], evo: { name: 'Starfall Repeater', desc: 'Aimed volleys plus an endless piercing spiral.', m: { d: 1.4, c: -.2, n: 1, p: 3 } } },
  arc: { name: 'Arc Coil', fam: 'Lightning', col: '#7fb4ff', chip: 'cap', un: 'arc', desc: 'Lightning that leaps between enemies.', b: { d: 21, c: 1.25, n: 1, j: 3, a: 1 }, lv: [{ j: 2 }, { d: .5 }, { n: 1 }, { c: -.2, j: 1 }, { d: .8, j: 2 }], evo: { name: 'Tempest Cathedral', desc: 'Every leap forks and calls thunder from above.', m: { d: .5, c: -.25, n: 1, j: 4 } } },
  prism: { name: 'Prism Beam', fam: 'Laser', col: COL.pink, chip: 'lens', un: 'beam', desc: 'A sweeping beam that melts whatever it touches.', b: { d: 12, c: 3.4, n: 1, a: 1, t: 2.4 }, lv: [{ d: .35 }, { a: .25, t: .2 }, { n: 1 }, { d: .7 }, { c: -.25, t: .3 }], evo: { name: 'Spectrum Engine', desc: 'Four rainbow beams that never switch off.', m: { d: .9, n: 2, a: .3 } } },
  rail: { name: 'Rail Lance', fam: 'Laser', col: COL.white, chip: 'amp', un: 'shot', desc: 'A charged shot that pierces the whole screen.', b: { d: 62, c: 2.5, n: 1, a: 1 }, lv: [{ d: .4 }, { c: -.18 }, { n: 1 }, { d: .35, a: .3 }, { c: -.2, n: 1 }], evo: { name: 'Requiem Cannon', desc: 'A colossal beam that scorches a burning scar.', m: { d: .8, a: 1.6 } } },
  halo: { name: 'Halo Blades', fam: 'Orbital', col: COL.gold, chip: 'plate', un: 'blade', desc: 'Energy blades orbit you and shred anything close.', b: { d: 20, c: 2.6, n: 2, a: 1, s: 1, t: 4 }, lv: [{ n: 1 }, { d: .35, t: .2 }, { n: 1, a: .15 }, { d: .4, s: .2 }, { n: 1, c: -.3 }], evo: { name: 'Saint\'s Halo', desc: 'A permanent double ring that also deletes bullets.', m: { d: 1, n: 2, a: .2 } } },
  katana: { name: 'Mono Katana', fam: 'Blade', col: COL.mag, chip: 'crit', un: 'slash', desc: 'Wide slashes in front of you, then behind.', b: { d: 30, c: 1.25, n: 1, a: 1 }, lv: [{ d: .35 }, { n: 1 }, { a: .3 }, { d: .5, c: -.12 }, { n: 1, c: -.15 }], evo: { name: 'Moonsever', desc: 'Slashes launch crescent waves and heal you.', m: { d: .7, a: .25, c: -.15 } } },
  disc: { name: 'Razor Disc', fam: 'Blade', col: COL.org, chip: 'velo', un: 'disc', desc: 'Ricochets from enemy to enemy.', b: { d: 24, c: 1.9, n: 1, p: 4, s: 430 }, lv: [{ p: 2 }, { d: .4 }, { n: 1 }, { p: 3, c: -.12 }, { d: .5, n: 1 }], evo: { name: 'Ghost Saw', desc: 'Giant discs that hunt for eight seconds.', m: { d: 1.5, n: 1, p: 40 } } },
  comet: { name: 'Comet Flail', fam: 'Orbital', col: '#ffb03d', chip: 'thr', un: 'comet', desc: 'A burning ball on a chain. Swing it with your movement.', b: { d: 34, n: 1, a: 1 }, lv: [{ d: .35 }, { a: .25 }, { d: .5 }, { a: .25, d: .2 }, { d: .7 }], evo: { name: 'Binary Comets', desc: 'Two comets joined by a live wire.', m: { d: .6, n: 1, a: .3 } } },
  wasp: { name: 'Wasp Drones', fam: 'Drone', col: COL.lime, chip: 'link', un: 'drone', desc: 'Loyal drones that pick their own targets.', b: { d: 14, c: .72, n: 2, s: 520 }, lv: [{ n: 1 }, { d: .4 }, { n: 1, c: -.1 }, { d: .8 }, { n: 1, c: -.2 }], evo: { name: 'Hive Mind', desc: 'Drones fire lasers and dive through the swarm.', m: { d: 1.4, n: 2 } } },
  sentry: { name: 'Sentry Post', fam: 'Turret', col: COL.teal, chip: 'dura', un: 'turret', desc: 'Drops turrets that hold the ground.', b: { d: 14, c: 6.5, n: 1, t: 8, a: 1 }, lv: [{ d: .35 }, { t: .35 }, { n: 1 }, { d: .5, a: .2 }, { c: -.25, n: 1 }], evo: { name: 'Citadel', desc: 'Turrets link into laser fences and blow up at the end.', m: { d: 1.1, n: 1, t: .3 } } },
  missile: { name: 'Seeker Swarm', fam: 'Explosive', col: '#ff9d5c', chip: 'multi', un: 'missile', desc: 'Homing missiles that burst on impact.', b: { d: 21, c: 2.1, n: 2, a: 1 }, lv: [{ n: 1 }, { d: .35 }, { n: 2 }, { a: .3, d: .25 }, { n: 2, c: -.2 }], evo: { name: 'Hellchoir', desc: 'A screaming sky of missiles, twice over.', m: { d: .4, n: 6, c: -.2 } } },
  serpent: { name: 'Light Serpent', fam: 'Drone', col: COL.teal, chip: 'regen', un: 'segment', desc: 'A living ribbon of light that hunts on its own.', b: { d: 15, n: 6, a: 1, s: 270 }, lv: [{ n: 2 }, { d: .4 }, { s: .25, n: 2 }, { d: .5 }, { n: 4, a: .15 }], evo: { name: 'Neon Leviathan', desc: 'Two enormous serpents circle the battlefield.', m: { d: 1.1, n: 6, a: .4 } } },
  mine: { name: 'Shock Mines', fam: 'Explosive', col: COL.vio, chip: 'luck', un: 'mine', desc: 'Leaves armed mines in your wake.', b: { d: 38, c: 1.9, n: 1, a: 1 }, lv: [{ d: .35 }, { n: 1 }, { a: .25 }, { d: .5, c: -.15 }, { n: 1, a: .15 }], evo: { name: 'Minefield Symphony', desc: 'Each blast scatters more blasts.', m: { d: .4, n: 1 } } },
  hole: { name: 'Singularity', fam: 'Gravity', col: '#8a6bff', chip: 'magnet', un: 'singularity', desc: 'A black hole drags enemies in, then detonates.', b: { d: 46, c: 5.8, n: 1, a: 1, t: 2 }, lv: [{ d: .4 }, { a: .25 }, { c: -.2 }, { d: .3, t: .2 }, { a: .3, c: -.15 }], evo: { name: 'Event Horizon', desc: 'It grows, it wanders, and nothing escapes.', m: { d: .9, a: .5, t: .6 } } },
  nova: { name: 'Nova Pulse', fam: 'Gravity', col: '#5ce1ff', chip: 'amp', un: 'echo', desc: 'A shockwave that throws the swarm back.', b: { d: 20, c: 2.8, n: 1, a: 1 }, lv: [{ a: .2 }, { d: .45 }, { c: -.2 }, { d: .5, a: .15 }, { n: 1 }], evo: { name: 'Supernova', desc: 'Three burning waves in quick succession.', m: { d: .6, n: 2, a: .3 } } },
  strike: { name: 'Orbital Strike', fam: 'Orbital', col: COL.gold, chip: 'dura', un: 'strike', desc: 'Pillars of light fall on marked targets.', b: { d: 44, c: 2.7, n: 1, a: 1 }, lv: [{ n: 1 }, { d: .4 }, { a: .25 }, { n: 1, c: -.12 }, { d: .5, n: 1 }], evo: { name: 'Judgement Rain', desc: 'A carpet of pillars that leaves the ground burning.', m: { d: .3, n: 3 } } }
};
const WMAX = 6, CMAX = 4;
const CHIPS = {
  amp: { name: 'Amplifier', col: COL.mag, k: 'dmg', v: .12, desc: '+12% damage' },
  clock: { name: 'Overclock', col: COL.cyan, k: 'cd', v: .08, desc: '8% shorter cooldowns' },
  lens: { name: 'Wide Lens', col: COL.pink, k: 'area', v: .12, desc: '+12% area' },
  multi: { name: 'Multiplexer', col: COL.org, k: 'multi', v: .5, desc: '+1 projectile every second level' },
  velo: { name: 'Accelerator', col: COL.lime, k: 'velo', v: .15, desc: '+15% projectile speed, +4% damage' },
  dura: { name: 'Flux Core', col: COL.vio, k: 'dura', v: .15, desc: '+15% duration' },
  thr: { name: 'Thrusters', col: COL.blue, k: 'move', v: .09, desc: '+9% movement speed' },
  plate: { name: 'Nano Plating', col: '#b8c7ff', k: 'armor', v: 1.5, desc: 'Take 1.5 less damage per hit, +10 health' },
  regen: { name: 'Bio Circuit', col: COL.lime, k: 'regen', v: .6, desc: '+0.6 health per second' },
  magnet: { name: 'Attractor', col: COL.blue, k: 'mag', v: .35, desc: '+35% pickup range' },
  link: { name: 'Neural Link', col: COL.teal, k: 'xp', v: .1, desc: '+10% experience' },
  crit: { name: 'Edge Protocol', col: COL.red, k: 'crit', v: .07, desc: '+7% critical chance' },
  luck: { name: 'Lucky Bit', col: COL.gold, k: 'luck', v: .12, desc: '+12% luck: more surges and drops' },
  cap: { name: 'Capacitor', col: COL.blue, k: 'ult', v: .2, desc: '+20% ultimate charge, faster dash' }
};

const RELICS = {
  chain: { name: 'Chain Detonation', ic: 'bomb', col: COL.org, desc: 'Enemies have a 14% chance to explode when they die.' },
  vamp: { name: 'Vampire Protocol', ic: 'drop', col: COL.red, desc: 'Heal 1 health for every 12 kills.' },
  glass: { name: 'Glass Reactor', ic: 'glass', col: COL.pink, desc: '+50% damage, but 35% less maximum health.' },
  dilate: { name: 'Time Dilation', ic: 'dura', col: COL.vio, desc: 'Dashing slows the world for a moment.' },
  trail: { name: 'Burning Afterimage', ic: 'fire', col: COL.org, desc: 'Your dash leaves a trail of fire.' },
  field: { name: 'Static Field', ic: 'static', col: COL.cyan, desc: 'Enemies near you move 35% slower.' },
  echo: { name: 'Echo Chamber', ic: 'echo', col: COL.teal, desc: 'Weapons have an 18% chance to fire twice.' },
  overkill: { name: 'Overkill Relay', ic: 'arc', col: COL.blue, desc: 'Critical kills arc lightning to three enemies.' },
  cryo: { name: 'Cryo Bit', ic: 'slow', col: '#9be8ff', desc: 'Critical hits freeze enemies.' },
  gold: { name: 'Golden Core', ic: 'coin', col: COL.gold, desc: '+60% lumens this run.' },
  last: { name: 'Last Stand', ic: 'skull', col: COL.red, desc: '+60% damage below 40% health.' },
  combo: { name: 'Combo Reactor', ic: 'star', col: COL.gold, desc: '+1% damage per 10 combo, up to +50%.' },
  sun: { name: 'Second Sun', ic: 'nova', col: COL.gold, desc: 'Ultimate charges 45% faster.' },
  storm: { name: 'Magnet Storm', ic: 'magnet', col: COL.blue, desc: 'Levelling up pulls in every shard and knocks enemies away.' },
  aegis: { name: 'Aegis Matrix', ic: 'plate', col: COL.cyan, desc: 'A shield blocks one hit every 10 seconds.' },
  hunter: { name: 'Giant Slayer', ic: 'crit', col: COL.mag, desc: '+45% damage to elites and bosses.' }
};

const HEROES = {
  vesper: { name: 'Vesper', role: 'The last light', w: 'pulse', col: COL.cyan, hp: 100, sp: 1, desc: 'Gains 1% damage every level.', ult: 'Requiem Wave', ultD: 'A vast shockwave erases bullets and breaks the swarm.', cost: 0 },
  ronin: { name: 'Ronin-9', role: 'Blade ghost', w: 'katana', col: COL.mag, hp: 90, sp: 1.08, desc: 'Dash cuts enemies and holds one extra charge.', ult: 'Thousand Cuts', ultD: 'Time stops. You do not.', cost: 500 },
  volt: { name: 'Tesla Volt', role: 'Storm engine', w: 'arc', col: '#7fb4ff', hp: 95, sp: 1.04, desc: '+12% critical chance. Crits arc to a second enemy.', ult: 'Skyfall', ultD: 'Lightning strikes everything on screen, again and again.', cost: 900 },
  hive: { name: 'Queen Hive', role: 'Swarm mother', w: 'wasp', col: COL.lime, hp: 105, sp: .97, desc: '+1 projectile at levels 12 and 28.', ult: 'Swarm Protocol', ultD: 'Releases sixty hunter drones.', cost: 1400 },
  prism: { name: 'Prisma', role: 'Broken spectrum', w: 'prism', col: COL.pink, hp: 95, sp: 1, desc: '+25% area.', ult: 'Solar Lance', ultD: 'Six giant beams sweep the arena.', cost: 2000, need: { k: 'bosses', n: 3, t: 'Defeat 3 bosses' } },
  nullp: { name: 'Null', role: 'The absence', w: 'hole', col: '#9a7bff', hp: 65, sp: 1.1, desc: '+40% damage, very fragile.', ult: 'Event Collapse', ultD: 'Everything falls in. Then it leaves.', cost: 3000, need: { k: 'wins', n: 1, t: 'Defeat The Requiem' } }
};

/* xp: shard value. w: spawn weight curve [from minute, weight]. */
const ENEMIES = {
  mote: { name: 'Mote', col: '#ff2e88', hp: 13, sp: 50, d: 8, r: 11, xp: 1, desc: 'Drifts straight at you.' },
  mite: { name: 'Mite', col: '#ff5fb0', hp: 6, sp: 92, d: 5, r: 7.5, xp: 1, desc: 'Fast, weak, never alone.' },
  weaver: { name: 'Weaver', col: '#b45bff', hp: 22, sp: 74, d: 9, r: 11, xp: 2, desc: 'Slides sideways as it closes in.' },
  brute: { name: 'Brute', col: '#ff6a3d', hp: 120, sp: 31, d: 16, r: 21, xp: 6, desc: 'Slow, heavy, hard to push.' },
  dasher: { name: 'Lancer', col: '#ffb13d', hp: 38, sp: 58, d: 15, r: 13, xp: 3, desc: 'Lines up, then charges.' },
  spitter: { name: 'Gunner', col: '#ff4a5e', hp: 34, sp: 46, d: 9, r: 12, xp: 3, desc: 'Keeps its distance and shoots.' },
  splitter: { name: 'Splitter', col: '#e05bff', hp: 64, sp: 44, d: 11, r: 16, xp: 3, desc: 'Breaks into three when it dies.' },
  splitlet: { name: 'Splitlet', col: '#e88bff', hp: 16, sp: 84, d: 6, r: 8.5, xp: 1, hide: 1, desc: '' },
  bomber: { name: 'Volatile', col: '#ff7a1f', hp: 30, sp: 68, d: 24, r: 12, xp: 2, desc: 'Explodes near you, or near its friends.' },
  shielder: { name: 'Warder', col: '#5f9dff', hp: 90, sp: 38, d: 9, r: 15, xp: 6, desc: 'Shields every enemy around it.' },
  worm: { name: 'Wyrm', col: '#ff3dc8', hp: 46, sp: 88, d: 11, r: 12, xp: 2, desc: 'A chain of segments. Cut it anywhere.' },
  phantom: { name: 'Phantom', col: '#c9a6ff', hp: 48, sp: 40, d: 13, r: 13, xp: 4, desc: 'Blinks closer when you look away.' },
  spinner: { name: 'Pinwheel', col: '#ff5a3d', hp: 85, sp: 26, d: 11, r: 15, xp: 6, desc: 'Sprays bullets in rings.' },
  node: { name: 'Hive Node', col: '#d63dff', hp: 210, sp: 0, d: 13, r: 20, xp: 12, desc: 'Births mites until destroyed.' },
  mender: { name: 'Mender', col: '#ff9ecf', hp: 60, sp: 56, d: 6, r: 12, xp: 6, desc: 'Repairs others and runs from you.' },
  tether: { name: 'Tether', col: '#ff6fa8', hp: 70, sp: 50, d: 9, r: 13, xp: 6, desc: 'Hooks you with a beam and slows you down.' },
  skiff: { name: 'Dredger Skiff', col: '#4fd8ff', hp: 34, sp: 128, d: 11, r: 12, xp: 3, desc: 'Drowned Harbor. Never brakes, only turns.' },
  courier: { name: 'Courier', col: '#a77bff', hp: 46, sp: 108, d: 10, r: 12, xp: 4, desc: 'Skyline Express. Circles you and drops live charges.' },
  slag: { name: 'Slagwalker', col: '#ff7a2a', hp: 150, sp: 35, d: 15, r: 18, xp: 7, desc: 'Ember Foundry. The ground erupts where it falls.' },
  acolyte: { name: 'Acolyte', col: '#ffd27a', hp: 58, sp: 44, d: 11, r: 13, xp: 5, desc: 'Data Cathedral. Calls light down on your position.' },
  echo: { name: 'Echo', col: '#ff4a6a', hp: 80, sp: 58, d: 14, r: 12, xp: 6, desc: 'The Requiem. Your own ship. It dashes when you dash.' },
  warden: { name: 'The Warden', col: '#ff2e88', hp: 1900, sp: 34, d: 20, r: 44, xp: 0, boss: 1, desc: 'First gate. Watch the rotating beams.' },
  ouro: { name: 'Ouroboros', col: '#ff8a3d', hp: 26000, sp: 124, d: 20, r: 25, xp: 0, boss: 1, desc: 'Second gate. It wants to surround you.' },
  crucible: { name: 'The Crucible', col: '#ff6a1f', hp: 36000, sp: 44, d: 22, r: 44, xp: 0, boss: 1, desc: 'Foundry gate. It jumps, and the floor burns in slices.' },
  seraph: { name: 'Twin Seraphs', col: '#c77bff', hp: 62000, sp: 100, d: 22, r: 30, xp: 0, boss: 1, desc: 'Third gate. Never stand between them.' },
  requiem: { name: 'The Requiem', col: '#ff2e5e', hp: 170000, sp: 30, d: 26, r: 56, xp: 0, boss: 1, desc: 'The end of the signal.' }
};
/* Which enemies spawn when: [start minute, end minute, weight] */
const WAVES = {
  mote: [0, 6, 10], mite: [.6, 99, 5], weaver: [1, 99, 6], brute: [1.5, 99, 1.6], dasher: [2.35, 99, 3.2], spitter: [2.9, 99, 2.2], splitter: [3.2, 99, 2.6], bomber: [3.7, 99, 2.4],
  worm: [4.1, 99, .55], shielder: [4.6, 99, .8], phantom: [5.2, 99, 2.2], spinner: [5.8, 99, 1], node: [6.3, 99, .35], mender: [6.8, 99, .7], tether: [7.6, 99, .8]
};
const ACTS = [
  /* st: city style, en: signature enemy, hz: moving hazard. A run always starts in the first and ends in the last. */
  { name: 'Drowned Harbor', st: 0, en: 'skiff', hz: 'tide', boss: 'warden', ic: 'drop', col: '#3df5ff', desc: 'Tides sweep the docks and carry everything with them.', a: [.08, .5, .72], b: [.75, .08, .5], bg: [.010, .010, .034] },
  { name: 'Skyline Express', st: 1, en: 'courier', hz: 'train', boss: 'ouro', ic: 'dash', col: '#a06bff', desc: 'Trains cut across the rooftops. Lead the swarm onto the tracks.', a: [.42, .2, .95], b: [.05, .75, .85], bg: [.020, .008, .042] },
  { name: 'Ember Foundry', st: 2, en: 'slag', hz: 'vents', boss: 'crucible', ic: 'fire', col: '#ff8a3d', desc: 'The floor vents fire. Fuel tanks burst in chains.', a: [.85, .3, .08], b: [.95, .08, .38], bg: [.034, .009, .016] },
  { name: 'Data Cathedral', st: 3, en: 'acolyte', hz: 'choir', boss: 'seraph', ic: 'book', col: '#ffd27a', desc: 'Pillars of light fall in rows. Break the altars to freeze the choir.', a: [.88, .64, .26], b: [.25, .45, 1], bg: [.012, .013, .034] },
  { name: 'The Requiem', st: 4, en: 'echo', hz: 'mix', boss: 'requiem', ic: 'skull', col: '#ff2e5e', desc: 'Every district at once, falling into the signal.', a: [.8, .06, .2], b: [.9, .75, .5], bg: [.030, .004, .012] }
];
/* Balance dials, all in one place: enemy health and damage per minute, crowd size, spawn pace, experience curve. */
const BAL = { hp: [.32, .36, .27], sp: [1.02, .075], dmg: [.55, .24], cap: [13, 13, 1.3], rate: [.62, .8, .5, .05], xp: [5, 4, 1.8, .85], part: .2, ult: .9, elite: 7.5 };
/* Bosses arrive at these times; health depends on when a boss is met, because the middle districts come in any order. */
const BOSS_AT = [105, 215, 325, 435, 545], BOSS_HP = [2600, 38000, 95000, 180000, 380000];

/* Permanent tree: four branches, bottom to top. */
const TREE = {
  dmg: { br: 0, ic: 'amp', name: 'Raw Output', max: 5, cost: 40, up: 1.55, desc: '+6% damage', k: 'dmg', v: .06 },
  rate: { br: 0, ic: 'clock', name: 'Clock Speed', max: 5, cost: 60, up: 1.6, desc: '3% shorter cooldowns', k: 'cd', v: .03 },
  crit: { br: 0, ic: 'crit', name: 'Edge Finder', max: 4, cost: 90, up: 1.6, desc: '+3% critical chance', k: 'crit', v: .03 },
  area: { br: 0, ic: 'lens', name: 'Bloom', max: 4, cost: 120, up: 1.6, desc: '+5% area', k: 'area', v: .05 },
  multi: { br: 0, ic: 'multi', name: 'Split Signal', max: 1, cost: 1500, up: 1, desc: '+1 projectile for every weapon', k: 'multi', v: 1 },
  hp: { br: 1, ic: 'heart', name: 'Hull', max: 5, cost: 40, up: 1.5, desc: '+12 maximum health', k: 'hp', v: 12 },
  armor: { br: 1, ic: 'plate', name: 'Plating', max: 4, cost: 70, up: 1.7, desc: '-1 damage taken per hit', k: 'armor', v: 1 },
  regen: { br: 1, ic: 'regen', name: 'Self Repair', max: 4, cost: 90, up: 1.6, desc: '+0.25 health per second', k: 'regen', v: .25 },
  shield: { br: 1, ic: 'static', name: 'Opening Shield', max: 2, cost: 300, up: 2, desc: 'Start with a shield that blocks one hit', k: 'shield', v: 1 },
  revive: { br: 1, ic: 'revive', name: 'Second Dawn', max: 2, cost: 700, up: 2.4, desc: 'Return once from defeat at half health', k: 'revive', v: 1 },
  move: { br: 2, ic: 'thr', name: 'Drift', max: 4, cost: 50, up: 1.6, desc: '+3% movement speed', k: 'move', v: .03 },
  mag: { br: 2, ic: 'magnet', name: 'Pull', max: 4, cost: 50, up: 1.6, desc: '+15% pickup range', k: 'mag', v: .15 },
  dash: { br: 2, ic: 'dash', name: 'Blink Drive', max: 3, cost: 120, up: 1.7, desc: '10% faster dash recharge', k: 'dashcd', v: .1 },
  ult: { br: 2, ic: 'bolt', name: 'Overflow', max: 4, cost: 110, up: 1.6, desc: '+8% ultimate charge', k: 'ult', v: .08 },
  dash2: { br: 2, ic: 'velo', name: 'Double Blink', max: 1, cost: 1200, up: 1, desc: '+1 dash charge', k: 'dashn', v: 1 },
  greed: { br: 3, ic: 'coin', name: 'Harvest', max: 5, cost: 50, up: 1.55, desc: '+10% lumens', k: 'greed', v: .1 },
  xp: { br: 3, ic: 'link', name: 'Fast Learner', max: 5, cost: 60, up: 1.6, desc: '+4% experience', k: 'xp', v: .04 },
  luck: { br: 3, ic: 'luck', name: 'Fortune', max: 4, cost: 80, up: 1.6, desc: '+6% luck', k: 'luck', v: .06 },
  reroll: { br: 3, ic: 'dice', name: 'Rerolls', max: 4, cost: 90, up: 1.7, desc: '+1 card reroll per run', k: 'reroll', v: 1 },
  ban: { br: 3, ic: 'ban', name: 'Deletion', max: 3, cost: 120, up: 1.7, desc: '+1 card removal per run', k: 'ban', v: 1 },
  card: { br: 3, ic: 'card', name: 'Fourth Card', max: 1, cost: 900, up: 1, desc: 'Level-ups offer four cards', k: 'card', v: 1 },
  slot: { br: 0, ic: 'slot', name: 'Sixth Mount', max: 1, cost: 2500, up: 1, desc: 'Carry a sixth weapon', k: 'slot', v: 1 },
  head: { br: 1, ic: 'up', name: 'Head Start', max: 3, cost: 400, up: 1.8, desc: 'Begin with one extra level-up', k: 'head', v: 1 },
  surge: { br: 2, ic: 'star', name: 'Surge Theory', max: 3, cost: 350, up: 1.8, desc: '+4% chance for surge cards', k: 'surge', v: .04 }
};
const BRANCH = [{ name: 'Power', col: COL.mag }, { name: 'Endure', col: COL.lime }, { name: 'Motion', col: COL.cyan }, { name: 'Fortune', col: COL.gold }];
const treeCost = (id, rank) => Math.round(TREE[id].cost * Math.pow(TREE[id].up, rank) / 5) * 5;

/* Missions: s = save stat, r = best value inside a single run. */
const MISSIONS = [
  { id: 'm1', t: 'Survive 3 minutes', k: 'best', n: 180, w: 'disc' }, { id: 'm2', t: 'Break 400 enemies in total', k: 'kills', n: 400, w: 'strike' },
  { id: 'm3', t: 'Defeat The Warden', k: 'boss_warden', n: 1, w: 'rail' }, { id: 'm4', t: 'Reach level 15', k: 'maxLevel', n: 15, w: 'comet' },
  { id: 'm5', t: 'Evolve a weapon', k: 'evos', n: 1, w: 'serpent' }, { id: 'm6', t: 'Open 5 caches', k: 'caches', n: 5, w: 'sentry' },
  { id: 'm7', t: 'Reach a 150 combo', k: 'bestCombo', n: 150, w: 'prism' }, { id: 'm8', t: 'Use your ultimate 10 times', k: 'ults', n: 10, w: 'hole' },
  { id: 'n1', t: 'Finish 3 runs', k: 'runs', n: 3, l: 80 }, { id: 'n2', t: 'Capture 3 beacons', k: 'beacons', n: 3, l: 120 }, { id: 'n3', t: 'Dash through 25 bullets', k: 'grazes', n: 25, l: 150 },
  { id: 'n4', t: 'Survive 6 minutes', k: 'best', n: 360, l: 200 }, { id: 'n5', t: 'Defeat Ouroboros', k: 'boss_ouro', n: 1, l: 250 }, { id: 'n6', t: 'Break 1,000 enemies in one run', k: 'bestKills', n: 1000, l: 250 },
  { id: 'n7', t: 'Defeat 15 elites', k: 'elites', n: 15, l: 200 }, { id: 'n8', t: 'Defeat the Twin Seraphs', k: 'boss_seraph', n: 1, l: 400 }, { id: 'n9', t: 'Reach a 500 combo', k: 'bestCombo', n: 500, l: 300 },
  { id: 'o1', t: 'Defeat The Requiem', k: 'wins', n: 1, l: 800 }, { id: 'o2', t: 'Evolve 10 weapons in total', k: 'evos', n: 10, l: 400 }, { id: 'o3', t: 'Break 20,000 enemies in total', k: 'kills', n: 20000, l: 700 },
  { id: 'o4', t: 'Win at threat 3', k: 'winThreat', n: 3, l: 1000 }, { id: 'o5', t: 'Win at threat 8', k: 'winThreat', n: 8, l: 3000 }
];
const START_WEAPONS = ['pulse', 'arc', 'halo', 'katana', 'missile', 'mine', 'nova', 'wasp'];
const THREATS = [
  'Standard signal', 'Enemies have 20% more health', 'Enemies move 10% faster', 'Elites appear twice as often', 'Enemies hit 25% harder', 'Healing is halved', 'Bosses fire denser patterns', 'The swarm is 30% larger', 'Bosses begin enraged'
];

/* Readable upgrade text built from the numbers. */
function modText(id, m) {
  const W = WEAPONS[id], o = [], pc = v => Math.round(Math.abs(v) * 100) + '%';
  if (m.n) o.push(`+${m.n} ${W.un}${m.n > 1 ? 's' : ''}`); if (m.d) o.push(`+${pc(m.d)} damage`); if (m.j) o.push(`+${m.j} leaps`); if (m.p) o.push(id === 'disc' ? `+${m.p} bounces` : `+${m.p} pierce`);
  if (m.a) o.push(`+${pc(m.a)} area`); if (m.c) o.push(`${pc(m.c)} faster`); if (m.t) o.push(`+${pc(m.t)} duration`); if (m.s) o.push(`+${pc(m.s)} speed`);
  return o.join(', ');
}
const weaponOpen = id => START_WEAPONS.includes(id) || MISSIONS.some(m => m.w === id && Save.d.missions[m.id]) || Object.keys(HEROES).some(h => HEROES[h].w === id && Save.d.heroes[h]);
