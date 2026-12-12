// All drawing: HUD, combat stage, fanned hand, map, reward/shop/rest/event
// panels. Registers click hitboxes into ui.hits as it draws.
import { COLORS, GAME_NAME, GAME_SUB, H, RARITY_COLORS, ROOM_META, TYPE_COLORS, W } from './config.js';
import { CARD_DEFS, POTION_DEFS, RELIC_DEFS, cardStats, cardText } from './cards.js';
import { intentInfo } from './enemies.js';
import { incomingDamage } from './combat.js';
import { availableNodes, runScore } from './state.js';
import { drawBackdrop, drawCardArt, drawEnemyArt, drawKeeper } from './art.js';

export function enemyPos(index, count, boss = false) {
  if (boss) return { x: 900, y: 478, scale: 1.55 };
  const xs = count === 1 ? [880] : count === 2 ? [740, 1030] : [620, 850, 1080];
  return { x: xs[index] || 880, y: 478, scale: count === 3 ? 0.92 : 1.12 };
}
export function handPos(index, count) {
  const spread = Math.min(158, 760 / Math.max(count, 1));
  const mid = (count - 1) / 2;
  return {
    x: 640 + (index - mid) * spread,
    y: 596 + Math.abs(index - mid) * 7,
    angle: (index - mid) * 0.045,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, color, align = 'left', bold = false, font = 'Georgia, serif') {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxWidth, lineHeight, size, color, align = 'center') {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = ''; let ly = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, ly, size, color, align);
      ly += lineHeight; line = word;
    } else line = trial;
  }
  if (line) text(ctx, line, x, ly, size, color, align);
  return ly;
}
function button(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const hover = ui.hoverId === id;
  ctx.fillStyle = opts.disabled ? '#3a4a52' : hover ? '#c9503c' : (opts.color || '#8f2f28');
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2, opts.size || 19, COLORS.foam, 'center', true);
  if (!opts.disabled) ui.hits.push({ id, x, y, w, h, data: opts.data });
}
function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.fillStyle = `rgba(10,32,44,${alpha})`;
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.75)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
}

export function drawCard(ctx, card, cx, cy, w, h, opts = {}) {
  const s = cardStats(card);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(opts.angle || 0);
  if (opts.lift) ctx.translate(0, -opts.lift);
  const x = -w / 2; const y = -h / 2;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = COLORS.parchment;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd678' : RARITY_COLORS[s.rarity];
  ctx.lineWidth = opts.selected ? 5 : 3.5;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  // header band in type colour
  ctx.fillStyle = TYPE_COLORS[s.type];
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 34); ctx.lineTo(x + 3, y + 12);
  ctx.quadraticCurveTo(x + 3, y + 3, x + 12, y + 3);
  ctx.lineTo(x + w - 12, y + 3);
  ctx.quadraticCurveTo(x + w - 3, y + 3, x + w - 3, y + 12);
  ctx.lineTo(x + w - 3, y + 34); ctx.closePath(); ctx.fill();
  text(ctx, s.name, 6, y + 19, w > 140 ? 16.5 : 13, '#ffffff', 'center', true);
  // cost gem
  ctx.fillStyle = opts.unaffordable ? '#6a7a80' : '#1d7a9e';
  ctx.beginPath(); ctx.arc(x + 17, y + 17, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x + 17, y + 17, 15, 0, Math.PI * 2); ctx.stroke();
  text(ctx, String(s.cost), x + 17, y + 18, 19, '#ffffff', 'center', true);
  drawCardArt(ctx, card.id, s.type, x + 9, y + 40, w - 18, h * 0.30);
  text(ctx, `${s.type.toUpperCase()} · ${s.rarity.toUpperCase()}`, 0, y + 48 + h * 0.30, 11.5, TYPE_COLORS[s.type], 'center', true);
  wrap(ctx, cardText(card), 0, y + 68 + h * 0.30, w - 20, 16.5, w > 140 ? 14.5 : 12, COLORS.ink);
  if (h > 190) wrap(ctx, `“${s.flavor}”`, 0, y + h - 20, w - 22, 13, 11, '#7a6a4a');
  if (opts.unaffordable) {
    ctx.fillStyle = 'rgba(16,32,43,0.45)';
    rr(ctx, x, y, w, h, 12); ctx.fill();
  }
  ctx.restore();
}

function statusChips(ctx, x, y, holder, alignCenter = true) {
  const chips = [];
  if (holder.strength) chips.push([`STR +${holder.strength}`, '#e8b64c']);
  if (holder.weak > 0) chips.push([`Weak ${holder.weak}`, '#a8c8d8']);
  if (holder.vuln > 0) chips.push([`Vuln ${holder.vuln}`, '#e2806d']);
  if (holder.brine > 0) chips.push([`Brine ${holder.brine}`, '#57b96a']);
  if (holder.thorns) chips.push([`Thorns ${holder.thorns}`, '#c9c9e8']);
  ctx.font = 'bold 12.5px Georgia, serif';
  const widths = chips.map(([label]) => ctx.measureText(label).width + 16);
  let cx = alignCenter ? x - widths.reduce((a, b) => a + b + 5, 0) / 2 : x;
  chips.forEach(([label, color], i) => {
    ctx.fillStyle = 'rgba(10,32,44,0.88)';
    rr(ctx, cx, y, widths[i], 21, 10); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    rr(ctx, cx, y, widths[i], 21, 10); ctx.stroke();
    text(ctx, label, cx + widths[i] / 2, y + 11, 12.5, color, 'center', true);
    cx += widths[i] + 5;
  });
}
function hpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.fillStyle = 'rgba(10,32,44,0.9)';
  rr(ctx, x, y, w, 20, 9); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.35 ? COLORS.green : COLORS.red;
  if (frac > 0) { rr(ctx, x + 2, y + 2, (w - 4) * frac, 16, 7); ctx.fill(); }
  text(ctx, `♥ ${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 11, 14, '#ffffff', 'center', true);
  if (block > 0) {
    ctx.fillStyle = '#1d7a9e';
    ctx.beginPath(); ctx.arc(x - 4, y + 10, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.sky; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - 4, y + 10, 16, 0, Math.PI * 2); ctx.stroke();
    text(ctx, `🛡${block}`, x - 4, y + 11, 13, '#ffffff', 'center', true);
  }
}

function drawTopBar(ctx, run, ui) {
  ctx.fillStyle = 'rgba(7,20,31,0.92)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(0, 54, W, 2);
  text(ctx, '🔔 BRINEBELL', 18, 28, 20, COLORS.gold, 'left', true);
  hpBar(ctx, 215, 17, 190, run.hp, run.maxHp, 0);
  text(ctx, `◉ ${run.gold} gold`, 435, 28, 18, COLORS.gold, 'left', true);
  text(ctx, `Floor ${run.floor} / 13`, 565, 28, 18, COLORS.foam, 'left', true);
  // relics
  let rx = 712;
  for (const id of run.relics.slice(0, 8)) {
    ctx.fillStyle = 'rgba(232,182,76,0.18)';
    ctx.beginPath(); ctx.arc(rx, 27, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(rx, 27, 17, 0, Math.PI * 2); ctx.stroke();
    text(ctx, RELIC_DEFS[id].icon, rx, 28, 16, COLORS.gold, 'center');
    ui.hits.push({ id: 'relic', x: rx - 17, y: 10, w: 34, h: 34, data: id });
    rx += 40;
  }
  if (run.relics.length === 0) text(ctx, 'no relics yet', rx, 28, 13, '#8fb3ad', 'left');
  // potions
  let px = 1046;
  run.potions.forEach((id, slot) => {
    ctx.fillStyle = id ? 'rgba(232,244,238,0.16)' : 'rgba(232,244,238,0.05)';
    ctx.beginPath(); ctx.arc(px, 27, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = id ? POTION_DEFS[id].color : '#4a6a72'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, 27, 17, 0, Math.PI * 2); ctx.stroke();
    if (id) {
      text(ctx, POTION_DEFS[id].icon, px, 28, 15, POTION_DEFS[id].color, 'center');
      ui.hits.push({ id: 'potion', x: px - 17, y: 10, w: 34, h: 34, data: slot });
    }
    px += 42;
  });
  button(ctx, ui, 'deck', 1136, 10, 92, 34, `Deck ${run.deck.length}`, { size: 15, color: '#1d5a6e' });
  if (ui.hoverRelic) {
    const def = RELIC_DEFS[ui.hoverRelic];
    panel(ctx, 660, 62, 330, 58);
    text(ctx, def.name, 676, 82, 16, COLORS.gold, 'left', true);
    text(ctx, def.text, 676, 104, 14, COLORS.foam, 'left');
  }
  if (ui.hoverPotion !== null && ui.hoverPotion !== undefined && run.potions[ui.hoverPotion]) {
    const def = POTION_DEFS[run.potions[ui.hoverPotion]];
    panel(ctx, 880, 62, 300, 58);
    text(ctx, def.name, 896, 82, 16, def.color, 'left', true);
    text(ctx, `${def.text} Click to drink.`, 896, 104, 14, COLORS.foam, 'left');
  }
}

function drawCombat(ctx, run, ui) {
  const c = run.combat;
  const shakeX = ui.shake > 0 ? (Math.random() - 0.5) * ui.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  // keeper
  drawKeeper(ctx, 215, 478, 1.25, ui.time, ui.flashPlayer > 0);
  hpBar(ctx, 125, 492, 180, run.hp, run.maxHp, c.block);
  statusChips(ctx, 215, 518, c);
  // enemies (HP bars collected, drawn after the hand so cards never hide them)
  const enemyBars = [];
  c.enemies.forEach((enemy, i) => {
    if (enemy.hp <= 0) return;
    const pos = enemyPos(i, c.enemies.filter((e) => e.hp > 0).length, enemy.boss);
    const targetable = ui.selected !== null && cardStats(c.hand[ui.selected] || { id: 'bellToll' }).target === 'enemy';
    if (targetable) {
      ctx.strokeStyle = `rgba(255,214,120,${0.6 + Math.sin(ui.time / 180) * 0.35})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(pos.x, 478, 86 * pos.scale, 20, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawEnemyArt(ctx, enemy, pos.x, pos.y, pos.scale, ui.time, ui.flash[i] > 0);
    // intent bubble — readable before the hit
    const intent = intentInfo(enemy);
    const label = `${intent.icon} ${intent.label}`;
    ctx.font = 'bold 21px Georgia, serif';
    const bw = ctx.measureText(label).width + 34;
    const by = enemy.boss ? 196 : 252;
    ctx.fillStyle = intent.kind === 'mega' || intent.kind === 'charge' ? '#7a1f1a' : 'rgba(10,32,44,0.94)';
    rr(ctx, pos.x - bw / 2, by, bw, 40, 12); ctx.fill();
    ctx.strokeStyle = intent.kind === 'attack' || intent.kind === 'mega' ? COLORS.red : COLORS.gold;
    ctx.lineWidth = 2.5;
    rr(ctx, pos.x - bw / 2, by, bw, 40, 12); ctx.stroke();
    text(ctx, label, pos.x, by + 21, 21, '#ffffff', 'center', true);
    text(ctx, enemy.name, pos.x, by - 16, 16, COLORS.foam, 'center', true);
    enemyBars.push({ pos, enemy });
    ui.hits.push({ id: 'enemy', x: pos.x - 85, y: 250, w: 170, h: 240, data: i });
  });
  // turn banner + incoming warning
  text(ctx, `Turn ${c.turn}`, 640, 84, 20, COLORS.foam, 'center', true);
  const incoming = incomingDamage(run);
  if (incoming > 0) {
    text(ctx, `⚠ Incoming damage: ${incoming}`, 640, 112, 17,
      incoming > c.block + run.hp * 0.3 ? '#ff9a8a' : COLORS.parchment, 'center', true);
  }
  ctx.restore();

  // energy orb
  const ex = 78; const ey = 616;
  const glow = ctx.createRadialGradient(ex, ey, 6, ex, ey, 58);
  glow.addColorStop(0, 'rgba(127,199,196,0.8)');
  glow.addColorStop(1, 'rgba(127,199,196,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(ex, ey, 58, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d7a9e';
  ctx.beginPath(); ctx.arc(ex, ey, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ex, ey, 42, 0, Math.PI * 2); ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy + c.powers.energyPerTurn}`, ex, ey - 6, 27, '#ffffff', 'center', true);
  text(ctx, 'ENERGY', ex, ey + 20, 12, COLORS.parchment, 'center', true);
  // piles
  const pile = (x, count, label, color) => {
    ctx.fillStyle = color;
    rr(ctx, x - 27, 560, 54, 76, 8); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2;
    rr(ctx, x - 27, 560, 54, 76, 8); ctx.stroke();
    text(ctx, '🔔', x, 588, 22, COLORS.gold, 'center');
    text(ctx, String(count), x, 616, 19, '#ffffff', 'center', true);
    text(ctx, label, x, 652, 12.5, COLORS.foam, 'center', true);
  };
  pile(168, c.drawPile.length, 'DRAW', '#1d5a6e');
  pile(1092, c.discard.length, 'DISCARD', '#4a4a6a');
  pile(1172, c.exhaust.length, 'EXHAUST', '#5c2e4e');
  // hand
  c.hand.forEach((card, i) => {
    const pos = handPos(i, c.hand.length);
    const selected = ui.selected === i;
    const hover = ui.hoverCard === i;
    const drag = ui.drag && ui.drag.index === i ? ui.drag : null;
    drawCard(ctx, card, drag ? drag.x : pos.x, drag ? drag.y : pos.y, 152, 206, {
      angle: drag ? 0 : pos.angle,
      lift: selected ? 46 : hover ? 26 : 0,
      selected,
      unaffordable: cardStats(card).cost > c.energy,
    });
    ui.hits.push({ id: 'card', x: pos.x - 72, y: pos.y - 130, w: 144, h: 220, data: i });
  });
  for (const { pos, enemy } of enemyBars) {
    hpBar(ctx, pos.x - 82, 488, 164, enemy.hp, enemy.maxHp, enemy.block);
    statusChips(ctx, pos.x, 512, enemy);
  }
  if (ui.selected !== null && c.hand[ui.selected]) {
    const s = cardStats(c.hand[ui.selected]);
    text(ctx, s.target === 'enemy' ? 'Click an enemy to strike — or press 1–5 / Esc' : 'Click the card again (or press Enter) to play it',
      640, 142, 16, COLORS.parchment, 'center', true);
  } else {
    text(ctx, 'Click a card, then its target · Keys 1–5 · Enter · D deck · M mute', 640, 142, 13.5, '#8fb3ad', 'center');
  }
  button(ctx, ui, 'endTurn', 1018, 432, 168, 52, 'END TURN ⏎', { size: 20 });
}

function mapNodePos(node) {
  return { x: 300 + node.col * 136, y: 656 - node.row * 40 };
}
function drawMap(ctx, run, ui) {
  text(ctx, 'THE DROWNED STAIR', 640, 82, 29, COLORS.gold, 'center', true);
  text(ctx, 'Choose your next room — every road ends at the Sunken Cantor.', 640, 108, 15.5, COLORS.foam, 'center');
  const available = new Set(availableNodes(run));
  // edges
  for (const node of run.map.nodes) {
    const a = mapNodePos(node);
    for (const nextId of node.edges) {
      const b = mapNodePos(run.map.nodes[nextId]);
      const onPath = run.path.includes(node.id) && run.path.includes(nextId);
      const open = available.has(nextId) && (run.nodeId === node.id || run.nodeId === null);
      ctx.strokeStyle = onPath ? COLORS.gold : open ? 'rgba(127,199,196,0.95)' : 'rgba(143,179,173,0.32)';
      ctx.lineWidth = onPath || open ? 3.5 : 2;
      ctx.setLineDash(onPath ? [] : [6, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of run.map.nodes) {
    const pos = mapNodePos(node);
    const meta = ROOM_META[node.type];
    const isAvailable = available.has(node.id);
    const isCurrent = run.nodeId === node.id;
    const r = node.type === 'boss' ? 30 : 21;
    if (isAvailable) {
      ctx.strokeStyle = `rgba(255,214,120,${0.65 + Math.sin(ui.time / 200) * 0.35})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r + 8, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = node.visited ? '#5c4a26' : meta.color;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : COLORS.gold;
    ctx.lineWidth = isCurrent ? 4 : 2;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.stroke();
    text(ctx, meta.icon, pos.x, pos.y + 1, node.type === 'boss' ? 26 : 19, '#ffffff', 'center', true);
    if (node.type === 'boss') text(ctx, '♛ THE SUNKEN CANTOR ♛', pos.x, pos.y - 46, 19, '#ff9a8a', 'center', true);
    if (isAvailable) ui.hits.push({ id: 'node', x: pos.x - 30, y: pos.y - 30, w: 60, h: 60, data: node.id });
  }
  if (run.nodeId === null) {
    text(ctx, '▼ START — pick a glowing room ▼', 640, 690, 17, COLORS.gold, 'center', true);
  }
  // legend + log
  panel(ctx, 1006, 150, 240, 300);
  text(ctx, 'ROOMS', 1126, 178, 17, COLORS.gold, 'center', true);
  Object.entries(ROOM_META).forEach(([type, meta], i) => {
    const y = 212 + i * 34;
    ctx.fillStyle = meta.color;
    ctx.beginPath(); ctx.arc(1046, y, 14, 0, Math.PI * 2); ctx.fill();
    text(ctx, meta.icon, 1046, y + 1, 14, '#ffffff', 'center', true);
    text(ctx, meta.label, 1072, y, 15.5, COLORS.foam, 'left');
  });
  panel(ctx, 34, 150, 196, 300);
  text(ctx, 'KEEPER', 132, 178, 17, COLORS.gold, 'center', true);
  text(ctx, `Deck: ${run.deck.length} cards`, 52, 214, 15, COLORS.foam, 'left');
  text(ctx, `Relics: ${run.relics.length}`, 52, 242, 15, COLORS.foam, 'left');
  text(ctx, `Score: ${runScore(run)}`, 52, 270, 15, COLORS.foam, 'left');
  text(ctx, `Seed: ${run.seed}`, 52, 298, 15, '#8fb3ad', 'left');
  run.log.slice(-3).forEach((line, i) => {
    wrap(ctx, line, 132, 336 + i * 36, 176, 16, 13, COLORS.parchment);
  });
}

function drawDeckList(ctx, run, x, y, w, maxRows) {
  const counts = new Map();
  for (const card of run.deck) {
    const key = cardStats(card).name;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const rows = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  rows.slice(0, maxRows).forEach(([name, n], i) => {
    text(ctx, `${n}× ${name}`, x, y + i * 21, 14.5, COLORS.foam, 'left');
  });
  if (rows.length > maxRows) text(ctx, `…and ${rows.length - maxRows} more`, x, y + maxRows * 21, 13.5, '#8fb3ad', 'left');
  return Math.min(rows.length, maxRows) + (rows.length > maxRows ? 1 : 0);
}

function drawReward(ctx, run, ui) {
  const reward = run.reward;
  panel(ctx, 90, 92, 760, 560);
  text(ctx, reward.kind === 'elite' ? '☠ ELITE FELLED!' : '⚔ VICTORY!', 470, 140, 36, COLORS.gold, 'center', true);
  const bits = [`+${reward.gold} gold`];
  if (reward.relic) bits.push(`Relic: ${RELIC_DEFS[reward.relic].icon} ${RELIC_DEFS[reward.relic].name}`);
  if (reward.potion) bits.push(`Potion: ${POTION_DEFS[reward.potion].name}`);
  text(ctx, bits.join('   ·   '), 470, 182, 18, COLORS.foam, 'center', true);
  text(ctx, 'Choose a card for your deck:', 470, 222, 19, COLORS.parchment, 'center');
  reward.cards.forEach((id, i) => {
    const cx = 238 + i * 232;
    const hover = ui.hoverCard === i;
    drawCard(ctx, { id, up: false }, cx, 400, 196, 276, { lift: hover ? 14 : 0, selected: hover });
    ui.hits.push({ id: 'rewardCard', x: cx - 98, y: 248, w: 196, h: 300, data: i });
  });
  button(ctx, ui, 'skipReward', 380, 572, 180, 48, 'Skip card', { color: '#1d5a6e' });
  panel(ctx, 880, 92, 330, 560);
  text(ctx, `YOUR DECK (${run.deck.length})`, 1045, 130, 19, COLORS.gold, 'center', true);
  const deckRows = drawDeckList(ctx, run, 916, 168, 280, 13);
  const relicY = Math.max(400, 196 + deckRows * 21);
  text(ctx, `RELICS (${run.relics.length})`, 1045, relicY, 17, COLORS.gold, 'center', true);
  if (run.relics.length === 0) text(ctx, 'Fell an elite to claim one.', 1045, relicY + 30, 14.5, '#8fb3ad', 'center');
  run.relics.slice(0, 5).forEach((id, i) => {
    text(ctx, `${RELIC_DEFS[id].icon} ${RELIC_DEFS[id].name}`, 916, relicY + 30 + i * 26, 15.5, COLORS.parchment, 'left');
  });
  text(ctx, `Score ${runScore(run)} · Floor ${run.floor}/13`, 1045, 624, 15, COLORS.foam, 'center', true);
}

function drawDeckGrid(ctx, run, ui, title, hitId) {
  panel(ctx, 60, 76, 1160, 600);
  text(ctx, title, 640, 112, 26, COLORS.gold, 'center', true);
  const perRow = 8;
  run.deck.forEach((card, i) => {
    const cx = 150 + (i % perRow) * 140;
    const cy = 232 + Math.floor(i / perRow) * 196;
    if (cy > 640) return;
    drawCard(ctx, card, cx, cy, 128, 180, { selected: ui.hoverCard === i });
    if (hitId) ui.hits.push({ id: hitId, x: cx - 64, y: cy - 90, w: 128, h: 180, data: i });
  });
}

function drawRest(ctx, run, ui) {
  if (ui.mode === 'upgrade') {
    drawDeckGrid(ctx, run, ui, '☾ Choose a card to upgrade', 'upgradeCard');
    button(ctx, ui, 'back', 1060, 92, 120, 40, 'Back', { color: '#1d5a6e', size: 16 });
    return;
  }
  panel(ctx, 290, 150, 700, 420);
  text(ctx, '☾ A QUIET LANDING', 640, 210, 34, COLORS.gold, 'center', true);
  wrap(ctx, 'Dry stone, a brazier, and bells too far away to matter. Rest, or work.',
    640, 258, 560, 24, 18, COLORS.foam);
  button(ctx, ui, 'restHeal', 370, 330, 240, 92, `Rest\nHeal ${Math.round(run.maxHp * 0.3)} HP`, { size: 19, color: '#2e6e4e' });
  button(ctx, ui, 'restUpgrade', 670, 330, 240, 92, 'Smith\nUpgrade a card', { size: 19, color: '#1d5a6e' });
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, 640, 480, 19, COLORS.parchment, 'center', true);
}

function drawShop(ctx, run, ui) {
  if (ui.mode === 'remove') {
    drawDeckGrid(ctx, run, ui, '⚖ Choose a card to remove from your deck', 'removeCard');
    button(ctx, ui, 'back', 1060, 92, 120, 40, 'Back', { color: '#1d5a6e', size: 16 });
    return;
  }
  panel(ctx, 70, 84, 1140, 580);
  text(ctx, '⚖ THE TIDE MERCHANT', 640, 126, 32, COLORS.gold, 'center', true);
  text(ctx, `“Everything washed up is for sale, keeper.”   Your gold: ◉ ${run.gold}`, 640, 162, 17, COLORS.foam, 'center');
  run.shop.items.forEach((item, i) => {
    const col = i % 4; const row = Math.floor(i / 4);
    const cx = 215 + col * 282; const cy = 322 + row * 238;
    const afford = run.gold >= item.price && !item.sold;
    if (item.kind === 'card') {
      drawCard(ctx, { id: item.id, up: false }, cx, cy - 26, 150, 212, { unaffordable: !afford });
    } else {
      ctx.fillStyle = 'rgba(232,244,238,0.08)';
      rr(ctx, cx - 75, cy - 132, 150, 212, 12); ctx.fill();
      ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2;
      rr(ctx, cx - 75, cy - 132, 150, 212, 12); ctx.stroke();
      const icon = item.kind === 'relic' ? RELIC_DEFS[item.id].icon
        : item.kind === 'potion' ? POTION_DEFS[item.id].icon
          : item.kind === 'heal' ? '✚' : '✂';
      const name = item.kind === 'relic' ? RELIC_DEFS[item.id].name
        : item.kind === 'potion' ? POTION_DEFS[item.id].name
          : item.kind === 'heal' ? 'Warm Meal' : 'Card Removal';
      const desc = item.kind === 'relic' ? RELIC_DEFS[item.id].text
        : item.kind === 'potion' ? POTION_DEFS[item.id].text
          : item.kind === 'heal' ? 'Heal 25 HP.' : 'Remove a card from your deck.';
      text(ctx, icon, cx, cy - 84, 44, COLORS.gold, 'center');
      wrap(ctx, name, cx, cy - 38, 138, 20, 16, COLORS.foam);
      wrap(ctx, desc, cx, cy + 6, 132, 18, 13.5, COLORS.parchment);
    }
    if (item.sold) text(ctx, 'SOLD', cx, cy + 98, 18, '#8fb3ad', 'center', true);
    else button(ctx, ui, 'shopItem', cx - 62, cy + 82, 124, 38, `◉ ${item.price}`,
      { size: 17, color: afford ? '#8f2f28' : '#3a4a52', data: i, disabled: !afford });
  });
  button(ctx, ui, 'leaveShop', 1090, 600, 150, 46, 'Leave →', { color: '#1d5a6e' });
}

function drawEvent(ctx, run, ui) {
  const ev = run.event;
  panel(ctx, 240, 130, 800, 470);
  text(ctx, `?  ${ev.title}`, 640, 190, 32, COLORS.gold, 'center', true);
  wrap(ctx, ev.text, 640, 246, 660, 26, 18.5, COLORS.foam);
  if (ev.result) {
    wrap(ctx, ev.result, 640, 350, 640, 27, 19, COLORS.parchment);
    button(ctx, ui, 'leaveEvent', 540, 470, 200, 54, 'Climb on →');
  } else {
    ev.choices.forEach((choice, i) => {
      button(ctx, ui, 'eventChoice', 340, 330 + i * 72, 600, 56, choice.label,
        { size: 17.5, color: '#1d5a6e', data: i });
    });
  }
}

function drawTreasure(ctx, run, ui) {
  panel(ctx, 340, 150, 600, 420);
  text(ctx, '♦ SUNKEN TREASURE ♦', 640, 212, 32, COLORS.gold, 'center', true);
  text(ctx, '🧰', 640, 300, 84, COLORS.gold, 'center');
  const relic = run.treasure.relic;
  if (relic) {
    text(ctx, `${RELIC_DEFS[relic].icon} ${RELIC_DEFS[relic].name}`, 640, 386, 24, COLORS.foam, 'center', true);
    text(ctx, RELIC_DEFS[relic].text, 640, 420, 17, COLORS.parchment, 'center');
  }
  text(ctx, `+${run.treasure.gold} gold`, 640, 456, 19, COLORS.gold, 'center', true);
  button(ctx, ui, 'claimTreasure', 530, 492, 220, 54, 'Take it');
}

function drawEnd(ctx, run, ui, won) {
  panel(ctx, 340, 110, 600, 510);
  text(ctx, won ? '♛ THE BELLS RING TRUE ♛' : '☠ THE TIDE TAKES YOU', 640, 180, 33,
    won ? COLORS.gold : '#ff9a8a', 'center', true);
  wrap(ctx, won
    ? 'The Sunken Cantor falls silent, and every drowned bell in the tower rings in tune for the first time in a hundred years.'
    : `Your lantern gutters out on floor ${run.floor}. The bells keep their own counsel — this time.`,
  640, 240, 500, 25, 17.5, COLORS.foam);
  const rows = [
    ['Floors climbed', `${run.floor} / 13`], ['Enemies felled', run.stats.kills],
    ['Elites felled', run.stats.elites], ['Deck size', run.deck.length],
    ['Relics held', run.relics.length], ['Gold in purse', run.gold],
    ['Final score', runScore(run)], ['Best score', ui.best || 0],
  ];
  rows.forEach(([label, value], i) => {
    const y = 322 + i * 32;
    text(ctx, label, 470, y, 17, COLORS.parchment, 'left');
    text(ctx, String(value), 810, y, 17, '#ffffff', 'right', true);
  });
  button(ctx, ui, 'newRun', 520, 592 - 44, 240, 54, won ? 'Ring again ↻' : 'Try another tide ↻');
}

function drawTitle(ctx, run, ui) {
  drawKeeper(ctx, 300, 520, 2.1, ui.time, false);
  drawEnemyArt(ctx, { shape: 'cantor', color: '#5c2e4e', accent: '#e8b64c' }, 1000, 520, 1.9, ui.time, false);
  text(ctx, GAME_NAME, 640, 118, 84, COLORS.gold, 'center', true);
  text(ctx, GAME_SUB, 640, 172, 26, COLORS.foam, 'center');
  panel(ctx, 390, 212, 500, 300);
  const lines = [
    'Climb 13 floors of the drowned bell tower.',
    '⚔ Play cards with 3 Energy each turn — attacks,',
    '    Block, Brine, Weak and Vulnerable combine.',
    '◉ Enemies telegraph their intent: plan around it.',
    '🗺 Choose your road: elites, rests, shops, events.',
    '♦ Win relics, grow the deck, fell the Cantor.',
    'Mouse: click a card, then its target. Keys 1–5, Enter.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 252 + i * 34, 17.5, COLORS.parchment, 'center'));
  button(ctx, ui, 'start', 500, 540, 280, 62, '🔔  START THE CLIMB', { size: 21 });
  text(ctx, `Seed ${run.seed} — add ?seed=N to the address for a different tower.  Best score: ${ui.best || 0}`,
    640, 640, 14.5, '#8fb3ad', 'center');
}

export function render(ctx, run, ui) {
  ui.hits = [];
  ctx.clearRect(0, 0, W, H);
  drawBackdrop(ctx, run.floor, ui.time, ui.title || run.screen === 'combat');
  if (ui.title) { drawTitle(ctx, run, ui); drawFloaters(ctx, ui); return; }
  drawTopBar(ctx, run, ui);
  if (run.screen === 'combat') drawCombat(ctx, run, ui);
  else if (run.screen === 'map') drawMap(ctx, run, ui);
  else if (run.screen === 'reward') drawReward(ctx, run, ui);
  else if (run.screen === 'rest') drawRest(ctx, run, ui);
  else if (run.screen === 'shop') drawShop(ctx, run, ui);
  else if (run.screen === 'event') drawEvent(ctx, run, ui);
  else if (run.screen === 'treasure') drawTreasure(ctx, run, ui);
  else if (run.screen === 'victory') drawEnd(ctx, run, ui, true);
  else if (run.screen === 'gameover') drawEnd(ctx, run, ui, false);
  if (ui.overlay === 'deck') {
    ctx.fillStyle = 'rgba(7,20,31,0.72)';
    ctx.fillRect(0, 0, W, H);
    drawDeckGrid(ctx, run, ui, `🂡 YOUR DECK — ${run.deck.length} cards`, null);
    button(ctx, ui, 'closeOverlay', 1090, 92, 120, 40, 'Close ✕', { color: '#1d5a6e', size: 16 });
  }
  if (ui.banner) {
    ctx.fillStyle = 'rgba(7,20,31,0.55)';
    ctx.fillRect(0, 300, W, 92);
    text(ctx, ui.banner, 640, 347, 44, COLORS.gold, 'center', true);
  }
  drawFloaters(ctx, ui);
}

function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    const age = (ui.time - f.born) / 1100;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age;
    text(ctx, f.text, f.x, f.y - age * 64, f.size || 30, f.color, 'center', true);
    ctx.globalAlpha = 1;
  }
}
export { CARD_DEFS };
