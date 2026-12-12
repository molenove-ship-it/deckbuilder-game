// Combat rules: energy, hand, piles, block, statuses, intents. Pure logic —
// every action returns events so the renderer can float damage numbers.
import { BASE_ENERGY, HAND_SIZE } from './config.js';
import { cardStats, POTION_DEFS } from './cards.js';
import { encounterFor, enemyMove, makeEnemy } from './enemies.js';

export function hasRelic(run, id) { return run.relics.includes(id); }

export function startCombat(run, kind, floor) {
  const rng = run.rng;
  const enemies = encounterFor(floor, kind, rng).map((id) => makeEnemy(id, floor, rng));
  const combat = {
    kind, floor, enemies, turn: 0, over: false, won: false,
    drawPile: rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    energy: 0, maxEnergy: BASE_ENERGY, block: 0,
    strength: hasRelic(run, 'ironClapper') ? 1 : 0,
    weak: 0, vuln: 0, brine: 0,
    powers: { strengthPerTurn: 0, blockPerTurn: 0, brineOnHit: 0, drawPerTurn: 0, energyPerTurn: 0 },
    cardsPlayed: 0,
  };
  if (hasRelic(run, 'brassKey')) combat.block += 6;
  if (hasRelic(run, 'brineVial')) for (const e of enemies) e.brine += 3;
  run.combat = combat;
  const events = [{ type: 'combatStart', kind }];
  beginPlayerTurn(run, events);
  return events;
}

export function drawCards(run, n, events) {
  const c = run.combat;
  for (let i = 0; i < n; i += 1) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
      events.push({ type: 'reshuffle' });
    }
    c.hand.push(c.drawPile.pop());
    events.push({ type: 'draw' });
  }
}

function brineTick(holder, events, who, index) {
  if (holder.brine > 0) {
    const amount = holder.brine;
    holder.hp -= amount;
    holder.brine -= 1;
    events.push({ type: 'brine', who, index, amount });
  }
}

export function beginPlayerTurn(run, events) {
  const c = run.combat;
  c.turn += 1;
  brineTick(run, events, 'player', -1);
  if (run.hp <= 0) return finish(run, events, false);
  c.block = hasRelic(run, 'anchorStone') ? Math.floor(c.block / 2) : 0;
  c.energy = c.maxEnergy + c.powers.energyPerTurn
    + (c.turn === 1 && hasRelic(run, 'tidePearl') ? 1 : 0);
  if (c.powers.strengthPerTurn) c.strength += c.powers.strengthPerTurn;
  if (c.powers.blockPerTurn) c.block += c.powers.blockPerTurn;
  const draw = HAND_SIZE + c.powers.drawPerTurn
    + (c.turn === 1 && hasRelic(run, 'gullFeather') ? 2 : 0);
  drawCards(run, draw, events);
  events.push({ type: 'turnStart', turn: c.turn });
  return events;
}

// Damage after Strength, Weak (attacker) and Vulnerable (defender), then Block.
export function damageAmount(base, attackerStrength, attackerWeak, defenderVuln) {
  let amount = base + attackerStrength;
  if (attackerWeak > 0) amount = Math.floor(amount * 0.75);
  if (defenderVuln > 0) amount = Math.floor(amount * 1.5);
  return Math.max(0, amount);
}
function dealToEnemy(run, enemy, index, base, events) {
  const c = run.combat;
  let amount = damageAmount(base, c.strength, c.weak, enemy.vuln);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  amount -= blocked;
  enemy.hp -= amount;
  events.push({ type: 'damage', who: 'enemy', index, amount, blocked });
  if (c.powers.brineOnHit && enemy.hp > 0) enemy.brine += c.powers.brineOnHit;
  if (enemy.thorns > 0 && enemy.hp > 0) hurtPlayer(run, enemy.thorns, events, true);
  if (enemy.hp <= 0) events.push({ type: 'death', index });
}
function hurtPlayer(run, amount, events, ignoreBlock = false) {
  const c = run.combat;
  let left = amount;
  let blocked = 0;
  if (!ignoreBlock) {
    blocked = Math.min(c.block, left);
    c.block -= blocked;
    left -= blocked;
  }
  run.hp -= left;
  events.push({ type: 'damage', who: 'player', index: -1, amount: left, blocked });
}
function enemyHitPlayer(run, enemy, base, events) {
  const amount = damageAmount(base + enemy.dmgBonus, enemy.strength, enemy.weak, run.combat.vuln);
  hurtPlayer(run, amount, events);
}

export function canPlay(run, handIndex) {
  const c = run.combat;
  if (!c || c.over) return false;
  const card = c.hand[handIndex];
  return !!card && cardStats(card).cost <= c.energy;
}

export function playCard(run, handIndex, targetIndex = -1) {
  const c = run.combat;
  const events = [];
  if (!canPlay(run, handIndex)) return events;
  const card = c.hand[handIndex];
  const s = cardStats(card);
  const living = c.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
  if (s.target === 'enemy' && !living.includes(targetIndex)) {
    targetIndex = living[0];
    if (targetIndex === undefined) return events;
  }
  c.hand.splice(handIndex, 1);
  c.energy -= s.cost;
  c.cardsPlayed += 1;
  events.push({ type: 'play', cardId: card.id, cardType: s.type });
  const targets = s.target === 'all' ? living : s.target === 'enemy' ? [targetIndex] : [];
  for (const ti of targets) {
    const enemy = c.enemies[ti];
    if (s.dmg) for (let h = 0; h < (s.hits || 1); h += 1) {
      if (enemy.hp > 0) dealToEnemy(run, enemy, ti, s.dmg, events);
    }
    if (enemy.hp > 0) {
      if (s.brine) enemy.brine += s.brine;
      if (s.vuln) enemy.vuln += s.vuln;
      if (s.weak) enemy.weak += s.weak;
    }
  }
  if (s.brineAll) for (const ti of living) if (c.enemies[ti].hp > 0) c.enemies[ti].brine += s.brineAll;
  if (s.block) { c.block += s.block; events.push({ type: 'block', amount: s.block }); }
  if (s.strength) c.strength += s.strength;
  if (s.heal) { run.hp = Math.min(run.maxHp, run.hp + s.heal); events.push({ type: 'heal', amount: s.heal }); }
  if (s.energy) c.energy += s.energy;
  if (s.selfDmg) hurtPlayer(run, s.selfDmg, events, true);
  if (s.power) for (const [k, v] of Object.entries(s.power)) c.powers[k] += v;
  if (s.draw) drawCards(run, s.draw, events);
  if (s.type === 'power' || s.exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  checkEnd(run, events);
  return events;
}

export function usePotion(run, slot) {
  const events = [];
  const id = run.potions[slot];
  if (!id || !run.combat || run.combat.over) return events;
  run.potions[slot] = null;
  const c = run.combat;
  if (id === 'mending') { run.hp = Math.min(run.maxHp, run.hp + 12); events.push({ type: 'heal', amount: 12 }); }
  if (id === 'ironbrew') { c.block += 12; events.push({ type: 'block', amount: 12 }); }
  if (id === 'fury') c.strength += 2;
  if (id === 'spark') c.energy += 2;
  events.push({ type: 'potion', id, name: POTION_DEFS[id].name });
  return events;
}

function executeEnemyMove(run, enemy, index, events) {
  const move = enemyMove(enemy);
  events.push({ type: 'enemyMove', index, kind: move.kind });
  switch (move.kind) {
    case 'attack': case 'mega':
      enemyHitPlayer(run, enemy, move.dmg, events);
      if (move.brine) run.combat.brine += move.brine;
      break;
    case 'multi':
      for (let h = 0; h < move.hits; h += 1) enemyHitPlayer(run, enemy, move.dmg, events);
      break;
    case 'defend':
      enemy.block += move.block;
      if (move.strength) enemy.strength += move.strength;
      events.push({ type: 'enemyBlock', index, amount: move.block });
      break;
    case 'buff':
      enemy.strength += move.strength;
      if (move.block) enemy.block += move.block;
      events.push({ type: 'enemyBuff', index });
      break;
    case 'buffAll':
      for (const e of run.combat.enemies) if (e.hp > 0) e.strength += move.strength;
      events.push({ type: 'enemyBuff', index });
      break;
    case 'debuff':
      if (move.weak) run.combat.weak += move.weak;
      if (move.vuln) run.combat.vuln += move.vuln;
      events.push({ type: 'debuff', index });
      break;
    case 'summon':
      if (run.combat.enemies.filter((e) => e.hp > 0).length < 3) {
        run.combat.enemies.push(makeEnemy(move.summon, run.combat.floor, run.rng));
        events.push({ type: 'summon', index });
      }
      break;
    case 'charge':
      enemy.block += 4;
      events.push({ type: 'charge', index });
      break;
    default: break;
  }
  enemy.moveIndex += 1;
  if (enemy.weak > 0) enemy.weak -= 1;
  if (enemy.vuln > 0) enemy.vuln -= 1;
}

export function endTurn(run) {
  const c = run.combat;
  const events = [];
  if (!c || c.over) return events;
  // Hand discards, except Retain cards which stay for next turn.
  const kept = [];
  for (const card of c.hand) {
    if (cardStats(card).retain) kept.push(card);
    else c.discard.push(card);
  }
  c.hand = kept;
  for (let i = 0; i < c.enemies.length; i += 1) {
    const enemy = c.enemies[i];
    if (enemy.hp <= 0) continue;
    brineTick(enemy, events, 'enemy', i);
    if (enemy.hp <= 0) { events.push({ type: 'death', index: i }); continue; }
    enemy.block = 0;
    executeEnemyMove(run, enemy, i, events);
    if (run.hp <= 0) return finish(run, events, false);
  }
  if (c.weak > 0) c.weak -= 1;
  if (c.vuln > 0) c.vuln -= 1;
  if (checkEnd(run, events)) return events;
  return beginPlayerTurn(run, events);
}

function checkEnd(run, events) {
  const c = run.combat;
  if (run.hp <= 0) { finish(run, events, false); return true; }
  if (c.enemies.every((e) => e.hp <= 0)) { finish(run, events, true); return true; }
  return false;
}
function finish(run, events, won) {
  run.combat.over = true;
  run.combat.won = won;
  events.push({ type: won ? 'combatWon' : 'combatLost' });
  return events;
}

// Incoming damage next enemy turn, for the UI warning and the test bot.
export function incomingDamage(run) {
  const c = run.combat;
  if (!c) return 0;
  let total = 0;
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    const move = enemyMove(enemy);
    if (move.kind === 'attack' || move.kind === 'mega') {
      total += damageAmount(move.dmg + enemy.dmgBonus, enemy.strength, enemy.weak, c.vuln);
    } else if (move.kind === 'multi') {
      total += move.hits * damageAmount(move.dmg + enemy.dmgBonus, enemy.strength, enemy.weak, c.vuln);
    }
  }
  return total;
}
