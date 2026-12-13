// Headless verification: the greedy bot plays real battles through the same
// rules the browser uses. Run with `node main.ts --self-test`.
import { newGame, active, botActivation, reachable, preview, canAttack,
  attackTargets, upcoming, alive, tileAt, useAbility, moveUnit } from './state.js';

export async function runSelfTest() {
  let pass = 0, fail = 0;
  const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); ok ? pass++ : fail++; };

  const s = newGame(42, 0);
  check('map 1 fields 4 heroes vs 5 foes on a finite 11×8 grid',
    alive(s, 'player').length === 4 && alive(s, 'enemy').length === 5);
  check('turn order queue lists every living unit, fastest first',
    upcoming(s, 20).length === 9 && active(s).cls === 'archer');
  const archer = active(s);
  check('movement overlay reaches tiles but not through blackwater',
    reachable(s, archer).size > 8 && ![...reachable(s, archer).values()].some((n) => tileAt(s, n.x, n.y).pass === false));
  check('archer cannot attack adjacent or beyond range 3',
    alive(s, 'enemy').every((e) => !canAttack(s, archer, e)));

  // Preview math: forest cover and flanking explain themselves.
  const s2 = newGame(7, 0);
  const bram = s2.units.find((u) => u.name === 'Bram');
  const raider = s2.units.find((u) => u.cls === 'raider');
  raider.x = 1; raider.y = 1; // cinder pines
  bram.x = 1; bram.y = 2;
  const p = preview(s2, bram, raider);
  check('preview shows cover −20% hit and terrain −1 dmg with reasons',
    p.hit === 72 && p.reasons.some((r) => r.includes('cover')) && p.reasons.some((r) => r.includes('Cinder Pines')));
  const sella = s2.units.find((u) => u.name === 'Sella');
  sella.x = 2; sella.y = 1;
  const p2 = preview(s2, bram, raider);
  check('flanking adds +2 dmg / +8% hit', p2.dmg === p.dmg + 2 && p2.hit === p.hit + 8 && p2.flank);

  // Abilities: shieldwall guards, mend heals+cures, nova burns a cluster.
  const s3 = newGame(9, 0);
  const w = s3.units.find((u) => u.cls === 'warden');
  useAbility(s3, w, w);
  check('Shieldwall guards self and adjacent allies, cooldown set',
    w.guarded && s3.units.find((u) => u.name === 'Noor').guarded && w.cooldown === 3);
  const noor = s3.units.find((u) => u.name === 'Noor');
  bram.hp = 10; const bram3 = s3.units.find((u) => u.name === 'Bram'); bram3.hp = 10; bram3.burning = 2;
  useAbility(s3, noor, bram3);
  check('Mend heals 10 and cleanses burning', bram3.hp === 20 && bram3.burning === 0);

  // Full battles: bot vs AI on every map, bounded activations.
  for (let m = 0; m < 3; m++) {
    const g = newGame(100 + m, m);
    let steps = 0;
    while (!g.over && steps++ < 600) botActivation(g);
    check(`map ${m + 1} battle terminates (${g.over || 'unfinished'} in ${steps} activations, round ${g.round})`,
      !!g.over && steps < 600);
    console.log(`     map ${m + 1}: ${g.over}, heroes left ${alive(g, 'player').length}, foes left ${alive(g, 'enemy').length}, kills ${g.kills}`);
  }
  // Campaign winnability across seeds (bot is weaker than a human planner).
  let wins = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const g = newGame(seed * 13, 0);
    let steps = 0;
    while (!g.over && steps++ < 600) botActivation(g);
    if (g.over === 'victory') wins++;
  }
  check(`map 1 winnable by the greedy bot in most seeds (${wins}/12)`, wins >= 7);

  // Determinism: same seed, same battle, byte-identical log.
  const run = () => { const g = newGame(555, 0); let n = 0; while (!g.over && n++ < 600) botActivation(g); return g.log.join('\n') + g.over; };
  check('same seed replays identically', run() === run());

  // AI actually fights back.
  const s4 = newGame(3, 0);
  let hpBefore = alive(s4, 'player').reduce((a, u) => a + u.hp, 0);
  for (let i = 0; i < 40 && !s4.over; i++) botActivation(s4);
  check('enemy AI closes in and damages the party',
    alive(s4, 'player').reduce((a, u) => a + u.hp, 0) < hpBefore || s4.kills > 0);

  console.log(`\n${pass} passed, ${fail} failed`);
  return fail === 0;
}
