// LANTERNLINE browser wiring: input, sidebar (turn order, unit card,
// damage preview with reasons), enemy-turn pacing and campaign flow.
import { CLASSES, COLS, ROWS } from './src/config.js';
import { newGame, active, upcoming, alive, unitAt, tileAt, reachable, moveUnit,
  attackTargets, abilityTargets, canAttack, preview, doAttack, useAbility,
  endActivation, aiActivation, rangeOf } from './src/state.js';
import { draw, CELL } from './src/render.js';
import { stageShot } from './src/shots.js';
import { sfx, setMuted, isMuted } from './src/audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 42);
const shot = params.get('shot');
let s, ui = { mode: 'move', hover: null, cursor: { x: 0, y: 0 } };
if (shot) { ({ s, ui } = stageShot(shot, seed)); }
else s = newGame(seed, 0);
let busy = false, carry = null;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

function refresh() {
  const u = active(s);
  $('mapline').textContent = `${s.map.name} · foes left ${alive(s, 'enemy').length} · heroes ${alive(s, 'player').length}/4`;
  $('round').textContent = `· Round ${s.round}`;
  $('queue').innerHTML = upcoming(s, 9).map((q, i) =>
    `<div class="chip ${q.side} ${i === 0 ? 'now' : ''}"><b>${CLASSES[q.cls].glyph} ${q.name}</b><span>${q.hp} HP</span></div>`).join('');
  if (u) {
    const c = CLASSES[u.cls], [lo, hi] = rangeOf(s, u);
    $('unitpanel').innerHTML =
      `<div class="who" style="color:${c.color}">${u.side === 'player' ? '🏮' : '🔥'} ${u.name} · ${c.title}</div>` +
      `<div class="hpbar"><i style="width:${Math.max(0, u.hp / u.maxHp * 100)}%"></i></div>` +
      `<div class="stats">HP ${u.hp}/${u.maxHp} · ATK ${c.atk} · DEF ${c.def} · Move ${u.moveLeft}/${c.move} · ` +
      `Range ${lo}–${hi}${tileAt(s, u.x, u.y).high && hi > c.range[1] ? ' (hill +1)' : ''} · on ${tileAt(s, u.x, u.y).name}` +
      `${u.burning ? ' · 🔥 burning' : ''}${u.guarded ? ' · 🛡 guarded' : ''}</div>` +
      `<div class="ability">✦ ${c.ability}: ${c.abilityText}${u.cooldown ? ` (ready in ${u.cooldown})` : ''}</div>`;
  }
  refreshPreview();
  const mine = u && u.side === 'player' && !s.over && !busy;
  $('btn-ability').disabled = !mine || u.acted || u.cooldown > 0 || !abilityTargets(s, u).length;
  $('btn-ability').textContent = u ? `✦ ${CLASSES[u.cls].ability}${u.cooldown ? ` (${u.cooldown})` : ''}` : '✦ Ability';
  $('btn-ability').classList.toggle('armed', ui.mode === 'ability');
  $('btn-wait').disabled = !mine;
  $('log').innerHTML = s.log.slice(-14).map((l) => `<div>${l}</div>`).join('');
  $('log').scrollTop = 1e6;
  const ov = $('overlay');
  if (s.over) {
    ov.hidden = false;
    const titles = { victory: '🏮 MAP CLEARED', campaign: '🏮 THE PASS IS YOURS', defeat: '🔥 THE LANTERNS GO OUT' };
    const subs = {
      victory: `The road opens. Heroes rest (+8 HP) before ${'the next map'}.`,
      campaign: `Vesskar is beaten in ${s.round} rounds with ${alive(s, 'player').length} heroes standing. Every lantern on the pass burns again.`,
      defeat: 'The ash takes the road — this time. Reposition, use cover and flanks, and try again.',
    };
    ov.innerHTML = `<h2>${titles[s.over]}</h2><p>${subs[s.over]}</p>` +
      `<button id="ov-btn">${s.over === 'victory' ? 'March on →' : 'Play again'}</button>`;
    $('ov-btn').onclick = () => {
      if (s.over === 'victory') {
        carry = Object.fromEntries(alive(s, 'player').map((p) => [p.name, p.hp]));
        s = newGame(seed + s.mapIndex + 1, s.mapIndex + 1, carry);
      } else s = newGame(seed, 0);
      ui = { mode: 'move', hover: null, cursor: { x: 0, y: 0 } };
      ov.hidden = true; refresh(); maybeEnemy();
    };
    if (s.over !== 'defeat') sfx.win(); else sfx.lose();
  } else ov.hidden = true;
}

function refreshPreview() {
  const u = active(s), panel = $('previewpanel');
  const hov = ui.hover && unitAt(s, ui.hover.x, ui.hover.y);
  if (s.over) { panel.innerHTML = '<b>Battle over.</b>'; return; }
  if (!u) { panel.textContent = ''; return; }
  if (u.side === 'enemy') { panel.innerHTML = `<b>🔥 ${u.name}</b> is taking its turn… watch the log for why each blow lands.`; return; }
  if (ui.mode === 'ability') {
    panel.innerHTML = `<span class="big">✦ ${CLASSES[u.cls].ability}</span><br>${CLASSES[u.cls].abilityText}. Click a gold-ringed target.`;
    return;
  }
  if (hov && hov.side === 'enemy' && !u.acted && canAttack(s, u, hov)) {
    const p = preview(s, u, hov);
    panel.innerHTML = `<span class="big">${u.name} → ${hov.name}: ${p.dmg} dmg · ${p.hit}% hit${p.lethal ? ' · LETHAL ☠' : ''}</span><br>` +
      (p.reasons.length ? `<span class="why">Why: ${p.reasons.join(' · ')}</span><br>` : '') +
      `<span class="why">${p.counter ? `Counterattack if it survives: ${p.counter} dmg` : 'No counterattack from that range'} · foe HP ${hov.hp}/${hov.maxHp} on ${tileAt(s, hov.x, hov.y).name}</span>`;
    return;
  }
  if (hov) {
    const c = CLASSES[hov.cls];
    panel.innerHTML = `<b>${hov.name} · ${c.title}</b> — HP ${hov.hp}/${hov.maxHp}, ATK ${c.atk}, DEF ${c.def}, range ${c.range[0]}–${c.range[1]}, on ${tileAt(s, hov.x, hov.y).name}.<br><span class="why">✦ ${c.ability}: ${c.abilityText}</span>`;
    return;
  }
  const targets = u.acted ? [] : attackTargets(s, u);
  panel.innerHTML = `<b>${u.name}'s turn.</b> Blue dots = move (${u.moveLeft} left). ` +
    (targets.length ? `<span class="big">${targets.length} foe${targets.length > 1 ? 's' : ''} in range</span> — hover one for the damage preview.` : 'No foe in range yet — advance, or end the turn.');
}

function afterAction() {
  ui.mode = 'move';
  const u = active(s);
  if (u && u.side === 'player' && u.acted && u.moveLeft <= 0 && !s.over) endActivation(s);
  refresh(); maybeEnemy();
}
function maybeEnemy() {
  const u = active(s);
  if (s.over || !u || u.side !== 'enemy' || busy) { refresh(); return; }
  busy = true; refresh();
  setTimeout(() => {
    aiActivation(s);
    const last = s.log[s.log.length - 1] || '';
    if (last.includes('miss')) sfx.miss(); else if (last.includes('hits')) sfx.hit(); else sfx.turn();
    busy = false; refresh(); maybeEnemy();
  }, shot ? 0 : 780);
}

function clickTile(x, y) {
  const u = active(s);
  if (!u || u.side !== 'player' || s.over || busy) return;
  ui.cursor = { x, y };
  const target = unitAt(s, x, y);
  if (ui.mode === 'ability') {
    const ok = abilityTargets(s, u).find((t) => t.x === x && t.y === y);
    if (ok) {
      useAbility(s, u, ok);
      if (u.cls === 'mage') sfx.nova(); else if (u.cls === 'mender') sfx.heal(); else sfx.hit();
      afterAction();
    } else { ui.mode = 'move'; refresh(); }
    return;
  }
  if (target && target.side === 'enemy' && !u.acted && canAttack(s, u, target)) {
    const r = doAttack(s, u, target);
    if (r.hit) sfx.hit(); else sfx.miss();
    afterAction(); return;
  }
  if (reachable(s, u).has(x + ',' + y) && !(x === u.x && y === u.y)) {
    moveUnit(s, u, x, y); sfx.move(); afterAction(); return;
  }
  sfx.select(); refresh();
}

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / CELL), y = Math.floor((e.clientY - r.top) / CELL);
  if (x >= 0 && y >= 0 && x < COLS && y < ROWS) { ui.hover = { x, y }; refreshPreview(); }
});
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  clickTile(Math.floor((e.clientX - r.left) / CELL), Math.floor((e.clientY - r.top) / CELL));
});
$('btn-ability').onclick = () => {
  const u = active(s);
  if (u && u.cls === 'warden') { useAbility(s, u, u); sfx.heal(); afterAction(); return; }
  ui.mode = ui.mode === 'ability' ? 'move' : 'ability'; sfx.select(); refresh();
};
$('btn-wait').onclick = () => { endActivation(s); sfx.turn(); ui.mode = 'move'; refresh(); maybeEnemy(); };
$('btn-restart').onclick = () => { s = newGame(seed + s.mapIndex, s.mapIndex, carry); ui.mode = 'move'; refresh(); maybeEnemy(); };
$('btn-mute').onclick = () => { setMuted(!isMuted()); $('btn-mute').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound'; };

document.addEventListener('keydown', (e) => {
  const u = active(s);
  const cur = ui.cursor || { x: 0, y: 0 };
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key];
  if (move) {
    ui.cursor = { x: Math.max(0, Math.min(COLS - 1, cur.x + move[0])), y: Math.max(0, Math.min(ROWS - 1, cur.y + move[1])) };
    ui.hover = ui.cursor; e.preventDefault(); refreshPreview();
  } else if (e.key === 'Enter') clickTile(cur.x, cur.y);
  else if (e.key === ' ') { e.preventDefault(); if (u && u.side === 'player' && !busy) $('btn-wait').onclick(); }
  else if (e.key === 'q' || e.key === 'Q') { if (!$('btn-ability').disabled) $('btn-ability').onclick(); }
  else if (e.key === 'Escape') { ui.mode = 'move'; refresh(); }
  else if (e.key === 'm' || e.key === 'M') $('btn-mute').onclick();
  else if (e.key === 'r' || e.key === 'R') $('btn-restart').onclick();
  else if (e.key === 'Tab') {
    e.preventDefault();
    if (u && u.side === 'player') {
      const foes = attackTargets(s, u);
      if (foes.length) {
        const i = foes.findIndex((f) => ui.hover && f.x === ui.hover.x && f.y === ui.hover.y);
        const f = foes[(i + 1) % foes.length];
        ui.hover = { x: f.x, y: f.y }; ui.cursor = ui.hover; refreshPreview();
      }
    }
  }
});

function frame(time) {
  for (const f of s.fx) f.t++;
  s.fx = s.fx.filter((f) => f.t < 75);
  draw(ctx, s, ui, time);
  requestAnimationFrame(frame);
}
refresh();
if (!shot) maybeEnemy();
requestAnimationFrame(frame);
