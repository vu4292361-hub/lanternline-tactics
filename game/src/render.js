// Canvas renderer: hand-drawn terraced board, distinct class silhouettes,
// move/range overlays that never hide the tiles, path and target lines.
import { COLS, ROWS, CLASSES } from './config.js';
import { tileAt, active, reachable, attackTargets, abilityTargets, pathTo } from './state.js';

export const CELL = 64, W = COLS * CELL, H = ROWS * CELL;
const TILE_FILL = { '.': '#3d4457', F: '#2e4a3a', H: '#5a5138', L: '#54486b', E: '#5b3428', '~': '#1d3a52', R: '#2b2f3a' };

export function draw(ctx, s, ui, time) {
  ctx.clearRect(0, 0, W, H);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, s, x, y, time);
  drawOverlays(ctx, s, ui, time);
  for (const u of [...s.units].filter((v) => v.alive).sort((a, b) => a.y - b.y)) drawUnit(ctx, s, u, ui, time);
  drawFx(ctx, s);
}

function drawTile(ctx, s, x, y, time) {
  const ch = s.map.rows[y][x], px = x * CELL, py = y * CELL;
  ctx.fillStyle = TILE_FILL[ch];
  ctx.fillRect(px, py, CELL, CELL);
  ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
  ctx.fillRect(px, py, CELL, CELL);
  ctx.strokeStyle = 'rgba(10,12,20,0.55)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, CELL - 1, CELL - 1);
  ctx.save(); ctx.translate(px, py);
  if (ch === 'F') for (const [tx, ty, sc] of [[16, 40, 1], [34, 30, 1.25], [48, 44, 0.9]]) pine(ctx, tx, ty, sc);
  else if (ch === 'H') {
    ctx.strokeStyle = 'rgba(240,214,150,0.5)'; ctx.lineWidth = 2;
    for (const r of [10, 18, 26]) { ctx.beginPath(); ctx.arc(32, 40, r, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
    ctx.fillStyle = '#f0d696'; ctx.font = 'bold 11px system-ui'; ctx.fillText('▲', 26, 18);
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(140,200,240,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let px2 = 6; px2 <= 58; px2 += 4) ctx.lineTo(px2, 16 + i * 16 + Math.sin(px2 / 7 + time / 600 + i) * 2.5);
      ctx.stroke();
    }
  } else if (ch === 'R') {
    ctx.fillStyle = '#454c5e';
    ctx.beginPath(); ctx.moveTo(10, 54); ctx.lineTo(24, 16); ctx.lineTo(40, 26); ctx.lineTo(54, 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5b657c';
    ctx.beginPath(); ctx.moveTo(24, 16); ctx.lineTo(40, 26); ctx.lineTo(34, 54); ctx.lineTo(18, 54); ctx.closePath(); ctx.fill();
  } else if (ch === 'L') {
    ctx.strokeStyle = '#2a2438'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(32, 56); ctx.lineTo(32, 22); ctx.stroke();
    const glow = 0.75 + Math.sin(time / 350) * 0.25;
    const g = ctx.createRadialGradient(32, 16, 2, 32, 16, 30);
    g.addColorStop(0, `rgba(255,205,110,${0.85 * glow})`); g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CELL, CELL);
    ctx.fillStyle = '#ffd98a'; roundRect(ctx, 24, 8, 16, 18, 4); ctx.fill();
    ctx.strokeStyle = '#7a5a20'; ctx.lineWidth = 2; roundRect(ctx, 24, 8, 16, 18, 4); ctx.stroke();
  } else if (ch === 'E') {
    ctx.strokeStyle = '#ff7a3c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(10, 50); ctx.lineTo(24, 34); ctx.lineTo(32, 44); ctx.lineTo(44, 22); ctx.lineTo(54, 34); ctx.stroke();
    ctx.fillStyle = `rgba(255,120,50,${0.5 + Math.sin(time / 280) * 0.3})`;
    ctx.beginPath(); ctx.arc(32, 40, 5, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(10 + ((x * 17 + y * 29) % 38), 12 + ((x * 23 + y * 11) % 40), 3, 3);
  }
  ctx.restore();
}
function pine(ctx, x, y, sc) {
  ctx.fillStyle = '#4a3421'; ctx.fillRect(x - 2 * sc, y, 4 * sc, 8 * sc);
  ctx.fillStyle = '#1f6b46';
  for (let i = 0; i < 3; i++) {
    const w = (16 - i * 4) * sc, top = y - (14 + i * 9) * sc;
    ctx.beginPath(); ctx.moveTo(x - w / 2, top + 14 * sc); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, top + 14 * sc); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,150,80,0.8)'; ctx.beginPath(); ctx.arc(x, y - 30 * sc, 2.2 * sc, 0, 7); ctx.fill();
}

function drawOverlays(ctx, s, ui, time) {
  const u = active(s);
  if (!u || s.over) return;
  if (u.side === 'player' && ui.mode !== 'ability') {
    const reach = reachable(s, u);
    ctx.fillStyle = 'rgba(96,180,255,0.30)';
    for (const n of reach.values()) if (!(n.x === u.x && n.y === u.y)) {
      ctx.beginPath(); ctx.arc(n.x * CELL + 32, n.y * CELL + 32, 7, 0, 7); ctx.fill();
    }
    if (ui.hover && reach.has(ui.hover.x + ',' + ui.hover.y)) {
      const path = pathTo(reach, ui.hover.x, ui.hover.y);
      ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      path.forEach((p, i) => i ? ctx.lineTo(p.x * CELL + 32, p.y * CELL + 32) : ctx.moveTo(p.x * CELL + 32, p.y * CELL + 32));
      ctx.stroke();
    }
  }
  const targets = ui.mode === 'ability' ? abilityTargets(s, u) : (u.side === 'player' && !u.acted ? attackTargets(s, u) : []);
  for (const t of targets) {
    const pulse = 3 + Math.sin(time / 220) * 1.6;
    ctx.strokeStyle = ui.mode === 'ability' ? '#ffd166' : '#ff5a4e'; ctx.lineWidth = 3.5;
    roundRect(ctx, t.x * CELL + pulse, t.y * CELL + pulse, CELL - pulse * 2, CELL - pulse * 2, 9); ctx.stroke();
    if (ui.hover && ui.hover.x === t.x && ui.hover.y === t.y) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(u.x * CELL + 32, u.y * CELL + 32); ctx.lineTo(t.x * CELL + 32, t.y * CELL + 32); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (ui.cursor) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    roundRect(ctx, ui.cursor.x * CELL + 2, ui.cursor.y * CELL + 2, CELL - 4, CELL - 4, 8); ctx.stroke();
  }
  // Active unit beacon
  const bob = Math.sin(time / 300) * 3;
  ctx.fillStyle = u.side === 'player' ? '#ffd166' : '#ff5a4e';
  ctx.beginPath();
  ctx.moveTo(u.x * CELL + 32, u.y * CELL + 2 + bob);
  ctx.lineTo(u.x * CELL + 24, u.y * CELL - 8 + bob);
  ctx.lineTo(u.x * CELL + 40, u.y * CELL - 8 + bob);
  ctx.closePath(); ctx.fill();
}

function drawUnit(ctx, s, u, ui, time) {
  const c = CLASSES[u.cls], cx = u.x * CELL + 32, cy = u.y * CELL + 34;
  const isActive = active(s) && active(s).id === u.id;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 19, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#57c7ff' : '#ff5a4e'; ctx.lineWidth = isActive ? 4 : 2.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 20, 7, 0, 0, 7); ctx.stroke();
  if (u.guarded) { ctx.strokeStyle = 'rgba(242,176,78,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy - 4, 24, 0, 7); ctx.stroke(); }
  ctx.save(); ctx.translate(cx, cy);
  const body = u.side === 'player' ? '#e8eef7' : '#3a2e35';
  const trim = c.color;
  // Distinct silhouettes per class
  if (u.cls === 'warden' || u.cls === 'brute' || u.cls === 'boss') {
    ctx.fillStyle = body; roundRect(ctx, -13, -16, 26, 34, 7); ctx.fill();
    ctx.fillStyle = trim; roundRect(ctx, u.side === 'player' ? 8 : -20, -14, 12, 30, 5); ctx.fill(); // shield
    ctx.strokeStyle = '#dfe6f2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(u.side === 'player' ? -14 : 14, -8); ctx.lineTo(u.side === 'player' ? -22 : 22, -26); ctx.stroke();
  } else if (u.cls === 'archer' || u.cls === 'crossbow') {
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-10, 18); ctx.lineTo(0, -18); ctx.lineTo(11, 18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = trim; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(u.side === 'player' ? 13 : -13, -4, 16, -1.2, 1.2, u.side !== 'player'); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(u.side === 'player' ? 18 : -18, -18); ctx.lineTo(u.side === 'player' ? 18 : -18, 10); ctx.stroke();
  } else if (u.cls === 'mage' || u.cls === 'hexer') {
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-12, 18); ctx.lineTo(-4, -12); ctx.lineTo(6, -12); ctx.lineTo(13, 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = trim; ctx.beginPath(); ctx.moveTo(-11, -14); ctx.lineTo(2, -34); ctx.lineTo(12, -14); ctx.closePath(); ctx.fill(); // tall hat
    const g = ctx.createRadialGradient(17, -16, 1, 17, -16, 11);
    g.addColorStop(0, '#ffe2b0'); g.addColorStop(1, 'rgba(255,110,50,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(17, -16, 11, 0, 7); ctx.fill();
  } else { // mender / raider
    ctx.fillStyle = body; roundRect(ctx, -10, -14, 20, 32, 8); ctx.fill();
    ctx.fillStyle = trim;
    if (u.cls === 'mender') { ctx.fillRect(-2.5, -10, 5, 16); ctx.fillRect(-8, -4.5, 16, 5); }
    else { ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(12, -16); ctx.lineTo(0, -28); ctx.closePath(); ctx.fill(); }
  }
  ctx.fillStyle = '#f3d9b8'; ctx.beginPath(); ctx.arc(0, -18, 7.5, 0, 7); ctx.fill(); // head
  ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(0, -21, 7.5, Math.PI, 0); ctx.fill(); // cap/helm
  ctx.restore();
  if (u.burning) { ctx.font = '15px system-ui'; ctx.fillText('🔥', cx + 12, cy - 22); }
  // HP bar + name
  const lx = Math.max(30, Math.min(W - 30, cx));
  ctx.fillStyle = 'rgba(8,10,16,0.78)'; roundRect(ctx, lx - 28, cy + 24, 56, 13, 3); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > 0.45 ? '#69d67c' : u.hp / u.maxHp > 0.22 ? '#ffb84e' : '#ff5a4e';
  ctx.fillRect(lx - 26, cy + 26, 52 * Math.max(0, u.hp / u.maxHp), 4);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9.5px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`${u.name} ${u.hp}/${u.maxHp}`, lx, cy + 36);
  ctx.textAlign = 'left';
}

function drawFx(ctx, s) {
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  for (const f of s.fx) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 70);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
    const x = f.x * CELL + 32, y = f.y * CELL + 12 - f.t * 0.55;
    ctx.strokeText(f.text, x, y); ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { tileAt };
