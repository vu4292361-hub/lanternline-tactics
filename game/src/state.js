// LANTERNLINE rules: initiative queue, terrain-cost movement, damage preview
// with reasons, abilities, status effects and the enemy AI. Pure logic —
// the renderer and the headless self-test both drive this same state.
import { COLS, ROWS, TERRAIN, CLASSES, MAPS } from './config.js';
import { makeRng, clamp, manhattan } from './random.js';

let nextId = 1;
export function newGame(seed = 42, mapIndex = 0, carryHp = null) {
  const map = MAPS[mapIndex];
  const units = map.units.map((u) => {
    const c = CLASSES[u.cls];
    const hp = carryHp && u.side === 'player' && carryHp[u.name] != null
      ? clamp(carryHp[u.name] + 8, 1, c.hp) : c.hp; // rest between maps: +8
    return { id: nextId++, ...u, hp, maxHp: c.hp, moveLeft: c.move, acted: false,
      cooldown: 0, burning: 0, guarded: false, movedTiles: 0, alive: true };
  });
  const s = { seed, rng: makeRng(seed), mapIndex, map, units, round: 1,
    queue: [], qIndex: 0, log: [], fx: [], over: null, kills: 0, turnsTaken: 0 };
  buildQueue(s);
  log(s, `${map.name} — ${map.objective}`);
  beginActivation(s);
  return s;
}

export function log(s, text) { s.log.push(text); if (s.log.length > 60) s.log.shift(); }
export const tileAt = (s, x, y) => TERRAIN[s.map.rows[y][x]];
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const unitAt = (s, x, y) => s.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const alive = (s, side) => s.units.filter((u) => u.alive && u.side === side);
export const active = (s) => s.units.find((u) => u.id === s.queue[s.qIndex]) || null;

function buildQueue(s) {
  s.queue = s.units.filter((u) => u.alive)
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed
      || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1))
    .map((u) => u.id);
  s.qIndex = 0;
}
export function upcoming(s, n = 9) {
  const out = [];
  for (let i = 0; i < s.queue.length && out.length < n; i++) {
    const u = s.units.find((v) => v.id === s.queue[(s.qIndex + i) % s.queue.length]);
    if (u && u.alive) out.push(u);
  }
  return out;
}

function beginActivation(s) {
  let guard = 0;
  while (!s.over && guard++ < 200) {
    const u = active(s);
    if (!u || !u.alive) { advance(s); continue; }
    const c = CLASSES[u.cls];
    u.moveLeft = c.move; u.acted = false; u.movedTiles = 0; u.guarded = false;
    if (u.cooldown > 0) u.cooldown--;
    const t = tileAt(s, u.x, u.y);
    if (t.heal && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + t.heal); fx(s, u, `+${t.heal}`, '#8fd3e8'); log(s, `${u.name} rests by the lantern (+${t.heal} HP).`); }
    if (u.burning > 0) {
      u.burning--; hurt(s, u, 3, 'burning');
      log(s, `${u.name} burns for 3.`);
      if (!u.alive) { checkEnd(s); advance(s); continue; }
    }
    return u;
  }
  return null;
}
function advance(s) {
  s.qIndex++;
  if (s.qIndex >= s.queue.length) { s.round++; buildQueue(s); log(s, `— Round ${s.round} —`); }
}
export function endActivation(s) {
  const u = active(s);
  if (u && u.alive) {
    const t = tileAt(s, u.x, u.y);
    if (t.hazard) { hurt(s, u, t.hazard, 'ember vent'); log(s, `${u.name} ends on an ember vent (−${t.hazard} HP).`); }
  }
  s.turnsTaken++;
  checkEnd(s);
  if (s.over) return;
  advance(s);
  beginActivation(s);
}
function checkEnd(s) {
  if (!alive(s, 'enemy').length) s.over = s.mapIndex >= MAPS.length - 1 ? 'campaign' : 'victory';
  else if (!alive(s, 'player').length) s.over = 'defeat';
}
export function fx(s, u, text, color) { s.fx.push({ x: u.x, y: u.y, text, color, t: 0 }); }
function hurt(s, u, dmg, why) {
  u.hp -= dmg; fx(s, u, `−${dmg}`, '#ff8a7a');
  if (u.hp <= 0 && u.alive) {
    u.alive = false; u.hp = 0;
    log(s, `${u.name} (${CLASSES[u.cls].title}) falls${why ? ' — ' + why : ''}.`);
    if (u.side === 'enemy') s.kills++;
  }
}

// --- Movement: Dijkstra over terrain costs; allies passable, foes block. ---
export function reachable(s, u) {
  const dist = new Map([[u.x + ',' + u.y, { x: u.x, y: u.y, cost: 0, from: null }]]);
  const open = [{ x: u.x, y: u.y, cost: 0 }];
  while (open.length) {
    open.sort((a, b) => a.cost - b.cost);
    const cur = open.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const t = tileAt(s, x, y);
      if (!t.pass) continue;
      const occ = unitAt(s, x, y);
      if (occ && occ.side !== u.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > u.moveLeft) continue;
      const key = x + ',' + y;
      if (!dist.has(key) || dist.get(key).cost > cost) {
        dist.set(key, { x, y, cost, from: cur.x + ',' + cur.y });
        open.push({ x, y, cost });
      }
    }
  }
  for (const [key, v] of dist) { const occ = unitAt(s, v.x, v.y); if (occ && occ.id !== u.id) dist.delete(key); }
  return dist;
}
export function pathTo(reach, x, y) {
  const path = []; let key = x + ',' + y;
  while (key && reach.has(key)) { const n = reach.get(key); path.unshift({ x: n.x, y: n.y }); key = n.from; }
  return path;
}
export function moveUnit(s, u, x, y) {
  const reach = reachable(s, u);
  const node = reach.get(x + ',' + y);
  if (!node || (x === u.x && y === u.y)) return null;
  const path = pathTo(reach, x, y);
  u.movedTiles += path.length - 1;
  u.moveLeft -= node.cost;
  u.x = x; u.y = y;
  log(s, `${u.name} moves to ${tileAt(s, x, y).name}.`);
  return path;
}

// --- Combat preview: every number carries its reason for the UI. ---
export function rangeOf(s, u) {
  const [lo, hi] = CLASSES[u.cls].range;
  const bonus = tileAt(s, u.x, u.y).high && hi > 1 ? 1 : 0;
  return [lo, hi + bonus];
}
export function hasLos(s, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x === b.x && y === b.y) && guard++ < 40) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === b.x && y === b.y) break;
    if (tileAt(s, x, y).blocks) return false;
  }
  return true;
}
export function flanked(s, atk, def) {
  return s.units.some((u) => u.alive && u.side === atk.side && u.id !== atk.id
    && manhattan(u, def) === 1);
}
export function preview(s, atk, def, opts = {}) {
  const a = CLASSES[atk.cls], d = CLASSES[def.cls], t = tileAt(s, def.x, def.y);
  const reasons = [];
  let dmg = a.atk - d.def;
  if (t.def) { dmg -= t.def; reasons.push(`${t.name} −${t.def} dmg`); }
  if (def.guarded) { dmg -= 3; reasons.push('guarded −3 dmg'); }
  if (tileAt(s, atk.x, atk.y).high && !tileAt(s, def.x, def.y).high) { dmg += 1; reasons.push('high ground +1 dmg'); }
  const flank = flanked(s, atk, def);
  if (flank) { dmg += 2; reasons.push('flanked +2 dmg'); }
  if (atk.cls === 'raider' && atk.movedTiles >= 3) { dmg += 3; reasons.push('reckless rush +3 dmg'); }
  if (opts.bonus) dmg += opts.bonus;
  dmg = Math.max(1, dmg);
  let hit = 92;
  const cover = opts.ignoreCover || atk.cls === 'crossbow' ? 0 : t.cover;
  if (cover) { hit -= cover; reasons.push(`${t.name} cover −${cover}% hit`); }
  if (opts.ignoreCover && t.cover) reasons.push('cover ignored');
  if (flank) hit += 8;
  hit = clamp(hit, 45, 98);
  const [lo, hi] = rangeOf(s, def);
  const dist = manhattan(atk, def);
  const counter = def.alive && dist >= lo && dist <= hi && hasLos(s, def, atk)
    ? Math.max(1, Math.floor((d.atk - a.def) / 2)) : 0;
  return { dmg, hit, reasons, counter, lethal: dmg >= def.hp, flank };
}
export function canAttack(s, atk, def) {
  const [lo, hi] = rangeOf(s, atk), dist = manhattan(atk, def);
  return def.alive && def.side !== atk.side && dist >= lo && dist <= hi && hasLos(s, atk, def);
}
export function attackTargets(s, u) { return alive(s, u.side === 'player' ? 'enemy' : 'player').filter((d) => canAttack(s, u, d)); }

export function doAttack(s, atk, def, opts = {}) {
  const p = preview(s, atk, def, opts);
  atk.acted = true;
  const roll = s.rng() * 100;
  if (roll > p.hit) {
    fx(s, def, 'MISS', '#cfd8dc');
    log(s, `${atk.name} attacks ${def.name} — miss (${p.hit}% to hit${p.reasons.length ? '; ' + p.reasons.join(', ') : ''}).`);
    return { hit: false, preview: p };
  }
  hurt(s, def, p.dmg, '');
  log(s, `${atk.name} hits ${def.name} for ${p.dmg}${p.lethal ? ' — lethal' : ''} (${p.hit}%${p.reasons.length ? '; ' + p.reasons.join(', ') : ''}).`);
  if ((atk.cls === 'hexer' || atk.cls === 'boss') && def.alive) { def.burning = Math.max(def.burning, 2); log(s, `${def.name} is set burning.`); }
  if (atk.cls === 'brute' && def.alive) knockback(s, atk, def);
  if (def.alive && p.counter && !opts.noCounter) {
    if (s.rng() * 100 <= p.hit - 10) { hurt(s, atk, p.counter, 'counterattack'); log(s, `${def.name} counterattacks for ${p.counter}.`); }
    else log(s, `${def.name}'s counterattack misses.`);
  }
  checkEnd(s);
  return { hit: true, preview: p };
}
function knockback(s, atk, def) {
  const dx = Math.sign(def.x - atk.x), dy = Math.sign(def.y - atk.y);
  const x = def.x + dx, y = def.y + dy;
  if (inBounds(x, y) && tileAt(s, x, y).pass && !unitAt(s, x, y)) { def.x = x; def.y = y; log(s, `${def.name} is knocked back.`); }
}

// --- Abilities (one action, 3-activation cooldown). ---
export function abilityTargets(s, u) {
  if (u.cooldown > 0 || u.acted) return [];
  if (u.cls === 'warden') return [u];
  if (u.cls === 'mender') return alive(s, u.side).filter((a) => manhattan(u, a) <= 3 && (a.hp < a.maxHp || a.burning));
  if (u.cls === 'archer') return alive(s, 'enemy').filter((d) => { const dist = manhattan(u, d); return dist >= 2 && dist <= 4 && hasLos(s, u, d); });
  if (u.cls === 'mage') return alive(s, 'enemy').filter((d) => manhattan(u, d) <= 3);
  return [];
}
export function useAbility(s, u, target) {
  u.acted = true; u.cooldown = 3;
  if (u.cls === 'warden') {
    for (const a of alive(s, u.side)) if (manhattan(u, a) <= 1) { a.guarded = true; fx(s, a, 'GUARD', '#f2b04e'); }
    log(s, `${u.name} raises Shieldwall — nearby allies guarded.`);
  } else if (u.cls === 'mender') {
    const healed = Math.min(10, target.maxHp - target.hp);
    target.hp += healed; target.burning = 0;
    fx(s, target, `+${healed}`, '#8fd3e8');
    log(s, `${u.name} mends ${target.name} (+${healed} HP, burning cleansed).`);
  } else if (u.cls === 'archer') {
    log(s, `${u.name} looses a Piercing Volley at ${target.name}.`);
    const dx = Math.sign(target.x - u.x), dy = Math.sign(target.y - u.y);
    doAttack(s, u, target, { bonus: 2, ignoreCover: true, noCounter: true });
    const behind = unitAt(s, target.x + dx, target.y + dy);
    if (behind && behind.side !== u.side) { hurt(s, behind, 5, 'piercing volley'); log(s, `The volley pierces through to ${behind.name} (−5).`); }
  } else if (u.cls === 'mage') {
    log(s, `${u.name} detonates Ember Nova on ${target.name}.`);
    for (const d of alive(s, 'enemy')) {
      if (Math.max(Math.abs(d.x - target.x), Math.abs(d.y - target.y)) <= 1) {
        hurt(s, d, d.id === target.id ? 8 : 5, 'ember nova');
        if (d.alive) d.burning = Math.max(d.burning, 2);
      }
    }
    fx(s, target, 'NOVA', '#ff7a59');
  }
  checkEnd(s);
}

// --- Enemy AI: score every reachable tile × target, prefer kills, cover,
// high ground and lantern posts; flee vents; menders/hexers play their role. ---
export function aiActivation(s) {
  const u = active(s);
  if (!u || u.side !== 'enemy' || s.over) return;
  const foes = alive(s, 'player');
  const reach = reachable(s, u);
  let best = null;
  for (const node of reach.values()) {
    const ghost = { ...u, x: node.x, y: node.y, movedTiles: u.movedTiles + node.cost };
    const t = tileAt(s, node.x, node.y);
    let score = t.def * 2 + (t.high ? 3 : 0) + (t.heal ? 4 : 0) - (t.hazard ? 8 : 0) - node.cost * 0.1;
    let target = null;
    for (const f of foes) if (canAttack(s, ghost, f)) {
      const p = preview(s, ghost, f);
      const v = p.dmg * (p.hit / 100) + (p.lethal ? 30 : 0) + (f.cls === 'mender' ? 4 : 0) - p.counter * 0.5;
      if (!target || v > target.v) target = { f, v };
    }
    if (target) score += target.v * 2;
    else score -= Math.min(...foes.map((f) => manhattan(ghost, f))) * 1.6;
    if (u.hp <= u.maxHp * 0.3) score -= Math.min(...foes.map((f) => manhattan(ghost, f))) * -0.8;
    if (!best || score > best.score) best = { node, target: target && target.f, score };
  }
  if (best && (best.node.x !== u.x || best.node.y !== u.y)) moveUnit(s, u, best.node.x, best.node.y);
  if (s.over) return;
  const targets = attackTargets(s, u);
  if (targets.length) {
    targets.sort((a, b) => (preview(s, u, b).lethal - preview(s, u, a).lethal)
      || preview(s, u, b).dmg - preview(s, u, a).dmg || a.hp - b.hp);
    doAttack(s, u, targets[0]);
  } else log(s, `${u.name} advances.`);
  endActivation(s);
}

// Greedy player bot — used by the self-test to prove a map can be won.
export function botActivation(s) {
  const u = active(s);
  if (!u || s.over) return;
  if (u.side === 'enemy') return aiActivation(s);
  if (u.cls === 'mender') {
    const hurtAlly = alive(s, 'player').filter((a) => a.hp <= a.maxHp - 6 && manhattan(u, a) <= 3)
      .sort((a, b) => a.hp - b.hp)[0];
    if (hurtAlly && u.cooldown === 0) { useAbility(s, u, hurtAlly); return endActivation(s); }
  }
  if (u.cls === 'mage' && u.cooldown === 0) {
    const cluster = alive(s, 'enemy').find((d) => manhattan(u, d) <= 3
      && alive(s, 'enemy').filter((e) => Math.max(Math.abs(e.x - d.x), Math.abs(e.y - d.y)) <= 1).length >= 2);
    if (cluster) { useAbility(s, u, cluster); return endActivation(s); }
  }
  if (u.cls === 'warden' && u.cooldown === 0
    && alive(s, 'enemy').some((e) => manhattan(u, e) <= 2)
    && alive(s, 'player').some((a) => a.id !== u.id && manhattan(u, a) <= 1)) {
    useAbility(s, u, u); return endActivation(s);
  }
  if (u.cls === 'archer' && u.cooldown === 0) {
    const volley = abilityTargets(s, u).sort((a, b) => a.hp - b.hp)[0];
    if (volley && volley.hp <= 12) { useAbility(s, u, volley); return endActivation(s); }
  }
  const reach = reachable(s, u);
  let best = null;
  for (const node of reach.values()) {
    const ghost = { ...u, x: node.x, y: node.y, movedTiles: node.cost };
    const t = tileAt(s, node.x, node.y);
    let score = t.def * 2 + (t.high ? 3 : 0) - (t.hazard ? 9 : 0);
    let target = null;
    for (const f of alive(s, 'enemy')) if (canAttack(s, ghost, f)) {
      const p = preview(s, ghost, f);
      const v = p.dmg * (p.hit / 100) + (p.lethal ? 30 : 0) - p.counter * 0.6;
      if (!target || v > target.v) target = { f, v };
    }
    score += target ? target.v * 2 : -Math.min(...alive(s, 'enemy').map((f) => manhattan(ghost, f))) * 1.8;
    if (!best || score > best.score) best = { node, score };
  }
  if (best) moveUnit(s, u, best.node.x, best.node.y);
  const targets = attackTargets(s, u);
  if (targets.length) {
    targets.sort((a, b) => (preview(s, u, b).lethal - preview(s, u, a).lethal) || a.hp - b.hp);
    doAttack(s, u, targets[0]);
  }
  endActivation(s);
}
