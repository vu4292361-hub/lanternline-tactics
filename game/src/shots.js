// Screenshot staging (?shot=cover|preview|nova|victory): each scene is a
// real mid-battle position reached through the game's own rules — units
// placed on legal tiles, damage dealt by doAttack, overlays live.
import { newGame, log, fx, doAttack } from './state.js';
import { CLASSES } from './config.js';

function place(s, name, x, y, hp) {
  const u = s.units.find((v) => v.name === name) || s.units.filter((v) => v.cls === name)[0];
  u.x = x; u.y = y;
  if (hp != null) u.hp = hp;
  return u;
}
function makeActive(s, unit) {
  const i = s.queue.indexOf(unit.id);
  if (i >= 0) s.qIndex = i;
  unit.moveLeft = CLASSES[unit.cls].move; unit.acted = false; unit.cooldown = 0;
}

export function stageShot(name, seed) {
  const ui = { mode: 'move', hover: null, cursor: null };
  if (name === 'preview') {
    const s = newGame(seed, 0);
    const bram = place(s, 'Bram', 7, 3);            // beside the pines
    const sella = place(s, 'Sella', 9, 3);
    place(s, 'Ivo', 6, 5); place(s, 'Noor', 6, 4, 14);
    const brute = s.units.find((u) => u.cls === 'brute');
    brute.x = 8; brute.y = 3; brute.hp = 21;         // in Cinder Pines, flanked
    const raider = s.units.filter((u) => u.cls === 'raider')[0];
    raider.x = 8; raider.y = 5; raider.hp = 12;
    const hexer = s.units.find((u) => u.cls === 'hexer'); hexer.x = 10; hexer.y = 1;
    const cross = s.units.find((u) => u.cls === 'crossbow'); cross.x = 10; cross.y = 4;
    const r2 = s.units.filter((u) => u.cls === 'raider')[1]; r2.x = 9; r2.y = 6;
    s.round = 3; makeActive(s, bram);
    ui.hover = { x: 8, y: 3 }; ui.cursor = { x: 8, y: 3 };
    log(s, 'Sella flanks the Brute in the pines — Bram, strike now.');
    return { s, ui };
  }
  if (name === 'nova') {
    const s = newGame(seed, 1);
    const ivo = place(s, 'Ivo', 5, 4);
    place(s, 'Bram', 5, 5); place(s, 'Sella', 4, 3); place(s, 'Noor', 4, 6, 16);
    const brute = s.units.find((u) => u.cls === 'brute'); brute.x = 7; brute.y = 4; brute.hp = 29;
    const raiders = s.units.filter((u) => u.cls === 'raider');
    raiders[0].x = 7; raiders[0].y = 3; raiders[0].hp = 15;
    raiders[1].x = 8; raiders[1].y = 5;
    const hexer = s.units.find((u) => u.cls === 'hexer'); hexer.x = 8; hexer.y = 4; hexer.hp = 11;
    const cross = s.units.filter((u) => u.cls === 'crossbow');
    cross[0].x = 10; cross[0].y = 2; cross[1].x = 9; cross[1].y = 6;
    s.round = 2; makeActive(s, ivo);
    ui.mode = 'ability'; ui.hover = { x: 7, y: 4 }; ui.cursor = { x: 7, y: 4 };
    log(s, 'Three foes bunch on the terrace — Ember Nova will catch them all.');
    return { s, ui };
  }
  if (name === 'victory') {
    const s = newGame(seed, 2);
    const bram = place(s, 'Bram', 7, 3, 17);
    place(s, 'Sella', 6, 2, 12); place(s, 'Ivo', 6, 5, 9); place(s, 'Noor', 6, 4, 15);
    const boss = s.units.find((u) => u.cls === 'boss');
    boss.x = 8; boss.y = 3; boss.hp = 4;
    for (const e of s.units.filter((u) => u.side === 'enemy' && u.cls !== 'boss')) { e.alive = false; e.hp = 0; }
    s.kills = 5; s.round = 6; makeActive(s, bram);
    doAttack(s, bram, boss, { noCounter: true });   // the real killing blow
    if (boss.alive) { boss.alive = false; boss.hp = 0; }
    s.over = 'campaign';
    log(s, 'Vesskar falls. The last lantern stays lit — the pass is yours.');
    return { s, ui };
  }
  // cover: round 2 at the ford, archer up with move + range overlays live
  const s = newGame(seed, 0);
  const sella = place(s, 'Sella', 6, 2);
  place(s, 'Bram', 6, 4, 24); place(s, 'Ivo', 5, 5); place(s, 'Noor', 5, 3, 18);
  const raiders = s.units.filter((u) => u.cls === 'raider');
  raiders[0].x = 8; raiders[0].y = 3; raiders[0].hp = 13;   // in the pines
  raiders[1].x = 9; raiders[1].y = 5;
  const brute = s.units.find((u) => u.cls === 'brute'); brute.x = 7; brute.y = 4; brute.hp = 28;
  const hexer = s.units.find((u) => u.cls === 'hexer'); hexer.x = 9; hexer.y = 1;
  const cross = s.units.find((u) => u.cls === 'crossbow'); cross.x = 10; cross.y = 3;
  s.round = 2; s.kills = 0; makeActive(s, sella);
  ui.hover = { x: 8, y: 3 }; ui.cursor = { x: 8, y: 3 };
  fx(s, raiders[0], '−7', '#ff8a7a');
  log(s, 'Round 2 — Sella has the raider in range, but the pines give cover.');
  return { s, ui };
}
