'use strict';
/* The Last Frequency: the bar between runs. Pilots talk, bonds grow, and Mara tells the truth one chapter at a time.
   A bond unlocks that pilot's drink: a different way to start a run, always with a cost. */
const DRINKS = {
  vesper: { n: 'First Light', d: 'Start with one extra level. 12 less maximum health.', mod: o => { o.hp -= 12; }, pour: () => { run.level++; run.pend++; } },
  ronin: { n: 'Clean Cut', d: 'One extra dash. Dashes recharge 15% slower.', mod: o => { o.dashn++; o.dashcd *= 1.15; } },
  volt: { n: 'Live Wire', d: '+15% critical chance. Health regeneration stops.', mod: o => { o.crit += .15; o.regen = 0; } },
  hive: { n: 'Royal Jelly', d: '+1 projectile. Weapons do 12% less damage.', mod: o => { o.multi++; o.dmg -= .12; } },
  prism: { n: 'Broken Rainbow', d: 'Start with a random relic. Earn 25% fewer lumens.', mod: o => { o.greed *= .75; }, pour: () => { const k = pick(Object.keys(RELICS)); run.relics[k] = 1; } },
  nullp: { n: 'Nothing, Neat', d: '+30% damage. 25% less maximum health.', mod: o => { o.dmg += .3; o.hp *= .75; } },
  mara: { n: 'House Water', d: 'It is just water. 2 extra rerolls and no regrets.', mod: () => { }, pour: () => { run.reroll += 2; } }
};
const TALK = {
  vesper: [
    ['You are the voice, then. On my radio.', '>I suppose so.', 'Funny. I always know which way to turn a half second before I turn.', 'I thought that was talent.'],
    ['I counted the lamps on the harbor wall. Forty-one.', '>Is that a lot?', 'It was forty-one the last time too. One of them was broken. I broke it.', 'So who keeps fixing it?'],
    ['I had a sister. I can describe her hands. I cannot describe her face.', '>I am sorry.', 'Do not be. It means there is a face somewhere that I am missing.', 'That is a reason to go back in.'],
    ['When the Requiem falls there is a second of quiet. Did you notice?', '>Yes.', 'I hear breathing in it. Not mine.', 'I think it is yours.'],
    ['If I am a recording, then somebody pressed the button.', '>And if I stop?', 'Then I will have been a light that was on while you were there.', 'That is all anybody gets. Come on. One more.']
  ],
  ronin: [
    ['Eight others had this name. Do not get attached.', '>What happened to them?', 'They hesitated.', 'Sit. You are blocking the exit, and I like to see exits.'],
    ['You steer well. You also panic to the left.', '>I do not.', 'Every time. I have started to plan around it.', 'That is what trust is. A plan around a flaw.'],
    ['The first Ronin left me a note inside the hilt.', '>What does it say?', '"Nine is enough." I have not decided if that is a comfort or an order.'],
    ['I found the eighth. In the cathedral, in the archive. Filed.', '>Filed?', 'Her voice, her stance, her last cut. A label. "Take eight."', 'So I am take nine.'],
    ['A take exists because someone wanted to get it right.', '>Did they?', 'Ask me after the next one.', 'No. Do not ask. Just panic to the left, and I will be there.']
  ],
  volt: [
    ['Do not touch the counter. I am grounded through it.', '>Is that safe?', 'For the counter? No.', 'I am Tesla. The name is a joke. My mother had a sense of humor and a fuse box.'],
    ['This city uses more power now than when it had people in it.', '>For what?', 'One load. One line. All of it goes down, under the foundry.', 'Something is being kept on.'],
    ['I measured the Requiem. It is not a weapon. The waveform is wrong.', '>What is it?', 'Four minutes and forty-eight seconds, then it repeats.', 'Weapons do not have a chorus.'],
    ['I could cut the line. I have the key and the pliers.', '>Would that end it?', 'It would end all of it. The harbor, this bar, my terrible jokes.', 'So I put the pliers in a drawer. I want you to know which drawer.'],
    ['You know why storms are loud? The air is trying to close a hole.', '>And you?', 'I was the loud part for a long time.', 'You closed something. Do not make it a speech. Drink.']
  ],
  hive: [
    ['Sixty-one of me came in tonight. One of us is thirsty.', '>Which one is you?', 'What a small question. Ask a better one next time.'],
    ['We remember in pieces. This drone has a kitchen. That one has a song.', '>And you?', 'I have the door they all left through.', 'I hold it open. That is what a queen is.'],
    ['The mites were ours. Before.', '>We destroy thousands of them.', 'Yes. And they come back, and one in ten thousand comes back to me.', 'Keep going. Please.'],
    ['We asked the choir what it is guarding.', '>What did they say?', '"The names." All of them. Everybody who lived here, sung in order.', 'It takes a very long time. They get interrupted a great deal. By you.'],
    ['One of the drones chose a name today. By itself.', '>What name?', 'Yours. We hope you do not mind.', 'It is a small one. It panics to the left.']
  ],
  prism: [
    ['Careful. Some of me is still sharp.', '>What happened?', 'I looked straight at it. Everybody else looked away.', 'I saw every color there is, and then I saw the one behind them.'],
    ['Do you see the edge of the screen from your side?', '>What do you mean?', 'Nothing. I like to check whether people flinch.'],
    ['I paint them, you know. The towers. From memory.', '>They look different every time.', 'They do. I thought my memory was failing.', 'It is not my memory. The city does not remember itself the same way twice.'],
    ['The color behind the others is not a color. It is attention.', '>Whose?', 'Things here are bright when you look at them. I tested it.', 'When you leave, I am not dark. I am just not anything.'],
    ['I used to be afraid of the end of the light.', '>And now?', 'I made you a painting. It is this bar, with an empty stool.', 'The stool is not sad. It is saved.']
  ],
  nullp: [
    ['...', '>...', 'Good. Most people talk.'],
    ['I am not in the archive.', '>Is that bad?', 'Every pilot has a file. I have a gap with the right shape.', 'I walk around in it.'],
    ['The one who recorded the city made a mistake. One silence too long.', '>And that is you.', 'I am the part of the song where nothing plays.', 'You need it. Otherwise it is only noise.'],
    ['Do you know what the Requiem asks, when it falls?', '>What?', '"Again?"', 'It is not a threat. It is being polite.'],
    ['I can let you leave. I am the only one who can. I am the gap.', '>And you?', 'I will be here. Being here is the thing I do.', 'You can come back through me. That is new. Nobody asked before.']
  ]
};
const CHAPTERS = [
  { t: 'Closing time', need: d => d.st.runs >= 1, h: 'Finish a run', l: ['First one is on the house. So is the second. Nobody here has had money since the water came.', 'I am Mara. This is the Last Frequency. You will want to sit down between runs. Everybody does.', 'Out there they call it the grid. In here we call it "tonight". You will see why.'] },
  { t: 'The harbor bell', need: d => d.st.bosses >= 1, h: 'Defeat a boss', l: ['You broke the Warden. Listen. The harbor bell stopped.', 'It rang the night the sea wall failed. One stroke for each street that went under. The Warden was built to keep people in, because somebody thought the water would go back down.', 'It did not go back down.'] },
  { t: 'Eleven minutes', need: d => d.st.bosses >= 4, h: 'Defeat 4 bosses', l: ['There was a warning. Eleven minutes. You know what people do with eleven minutes?', 'Some ran for the train. Some went to the cathedral. And one sound engineer opened every microphone in the city and pressed record.', 'I used to serve that engineer. Quiet type. Tipped well.'] },
  { t: 'Side A', need: d => d.st.bosses >= 8, h: 'Defeat 8 bosses', l: ['The Requiem is not what killed this place. I let you think so because it helps, at first, to have something to hit.', 'It is the recording. All of it. Footsteps, kettles, arguments, trains. Turned into one song so it would fit.', 'Four minutes and forty-eight seconds. A whole city.'] },
  { t: 'Take nine', need: d => d.st.wins >= 1, h: 'Defeat The Requiem', l: ['You reached the end of it. And then you were back on that stool.', 'The pilots are parts of the song. Vesper is the lead. Ronin is a rhythm somebody kept re-recording. They are not ghosts. They are how it goes.', 'They do not know. Well. They are starting to. That is you, by the way.'] },
  { t: 'What eats a song', need: d => d.st.wins >= 1 && bondSum(d) >= 8, h: 'Win once and reach 8 bond levels in total', l: ['The swarm. You never asked me what it is.', 'It is wear. Every time a recording plays, it loses a little. Noise gets in. It looks like teeth from the inside.', 'You are not fighting monsters, sweetheart. You are keeping a song clean by listening to it very, very hard.'] },
  { t: 'The engineer', need: d => d.st.wins >= 2 && bondSum(d) >= 14, h: 'Win twice and reach 14 bond levels in total', l: ['There was one seat left on the last train, and one engineer who gave it away and stayed at the desk to watch the levels.', 'She put a bar in the recording. Somewhere warm, between the tracks. She gave it her own voice so it would not be empty.', 'Do not look at me like that. I told you. She tipped well.'] },
  { t: 'Last call', need: d => d.st.wins >= 3 && bondSum(d) >= 20, h: 'Win three times and reach 20 bond levels in total', l: ['So. That is the truth about the Requiem. It is a memorial, and it only exists while somebody plays it.', 'You have been that somebody. Every night. I never charged you for it.', 'It is up to you now. I can cut it to silence, clean, on a good last note. Or I can leave it running, and you come by when you can.'], end: 1 }
];
const RADIO = [
  [['vesper', 'Water is rising. It always does here. Ride it.'], ['ronin', 'The tide moves them too. Let it do the work.'], ['mara', 'Mind the harbor wall, sweetheart.']],
  [['volt', 'Tracks are live! Stand clear, and make them stand on it.'], ['ronin', 'Trains do not hesitate. Learn from them.'], ['hive', 'The express still carries passengers. Be gentle with the roof.']],
  [['volt', 'All the power in the city ends up down here. Watch the floor.'], ['prism', 'Orange, everywhere. I would like to complain.'], ['nullp', 'Hot.']],
  [['hive', 'They are singing the names. Go quietly, if you can.'], ['prism', 'The light falls in rows. Stand between the lines.'], ['nullp', 'Shh.']],
  [['vesper', 'I know this place. I have ended here before.'], ['nullp', 'It is only asking. Answer it.'], ['mara', 'Whatever happens, there is a stool with your name on it.']]
];
const bondSum = d => Object.values(d.bond).reduce((a, b) => a + b, 0);
const Story = (() => {
  const D = () => Save.d, bond = id => D().bond[id] || 0;
  /* who is at the bar tonight */
  const here = id => ({ vesper: 1, ronin: 1, volt: D().st.bosses >= 1, hive: D().st.bosses >= 2, prism: D().st.bosses >= 3, nullp: D().st.wins >= 1 })[id] || !!D().heroes[id];
  const drinkOpen = id => id === 'mara' ? D().sig >= 1 : bond(id) >= 1;
  const GIFT = [null, 'Drink unlocked', '+150 lumens', 'Drink poured double: starts with a reroll and a delete', '+300 lumens', 'Duet: answers once per run when you are nearly gone, if you have their drink'];
  function talk(id) { const b = bond(id); if (b >= 5 || D().tok < 1 || !here(id)) return null; D().tok--; D().bond[id] = b + 1; if (b + 1 === 2) D().lumen += 150; if (b + 1 === 4) D().lumen += 300; if (b === 0 && !D().drink) D().drink = id; Save.commit(); return { l: TALK[id][b], g: GIFT[b + 1] }; }
  const chapter = () => { const c = CHAPTERS[D().sig]; return c && c.need(D()) ? c : null; };
  const news = () => !!chapter() || D().tok > 0 && Object.keys(TALK).some(k => here(k) && bond(k) < 5);
  function start() { const k = D().drink; if (k && DRINKS[k] && drinkOpen(k)) run.drink = k; }
  function mix(o) { const k = run.drink; if (k && DRINKS[k]) DRINKS[k].mod(o); }
  function pour() { const k = run.drink; if (!k) return; const f = DRINKS[k].pour; if (f) f(); if (bond(k) >= 3) { run.reroll++; run.ban++; } calc(); P.hp = P.max; P.dashC = S.dashn; }
  function step() { const k = run.drink; if (run.duet || !k || k === 'mara' || bond(k) < 5 || P.dead || P.hp > P.max * .25) return; run.duet = 1; const H = HEROES[k], c = colr(H.col); clearBullets(); heal(P.max * .35); P.inv = 2; wave(P.x, P.y, 560, 1100, 500 + run.t * 6, 'purge', c, 420); GFX.ripple(P.x, P.y, 2.4); GFX.fx.flash = .5; GFX.fx.fc = c; slowmo(.8, .2); AU.play('boomL', .8); AU.play('shine', .7); UI.radio(H.name, H.col, 'Not tonight.'); }
  function radio(d) { const o = RADIO[d].filter(l => l[0] === 'mara' || l[0] !== run.hero && here(l[0])), l = pick(o.length ? o : RADIO[d]); later(2.4, () => UI.radio(l[0] === 'mara' ? 'Mara' : HEROES[l[0]].name, l[0] === 'mara' ? COL.gold : HEROES[l[0]].col, l[1])); }
  function end() { D().tok = Math.min(8, (D().tok || 0) + 2); }
  return { bond, here, drinkOpen, talk, chapter, news, start, mix, pour, step, radio, end, GIFT };
})();
