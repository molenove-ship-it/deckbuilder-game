// A heuristic keeper that plays by the real rules. The screenshot staging
// uses it to reach honest mid-run states; the Node tests use it for balance.
import { CARD_DEFS, cardStats } from './cards.js';
import { endTurn, incomingDamage, playCard, usePotion } from './combat.js';
import {
  afterCombat, availableNodes, buyShopItem, chooseEvent, chooseNode,
  claimTreasure, leaveEvent, leaveShop, pickReward, restHeal, restUpgrade,
} from './state.js';

function bestTarget(run) {
  let best = -1; let bestHp = Infinity;
  run.combat.enemies.forEach((e, i) => { if (e.hp > 0 && e.hp < bestHp) { bestHp = e.hp; best = i; } });
  return best;
}
function cardScore(run, card) {
  const s = cardStats(card);
  const c = run.combat;
  const incoming = incomingDamage(run);
  let score = 0;
  if (s.type === 'power') score += 26 - c.turn * 2;
  if (s.energy) score += 14;
  if (s.draw) score += s.draw * 7;
  if (s.dmg) score += s.dmg * (s.hits || 1) * (s.target === 'all' ? c.enemies.filter((e) => e.hp > 0).length : 1);
  if (s.brine) score += s.brine * 1.6;
  if (s.brineAll) score += s.brineAll * 2.4;
  if (s.vuln) score += 7;
  if (s.weak) score += 6;
  if (s.strength) score += s.strength * 6;
  if (s.heal) score += Math.min(s.heal, run.maxHp - run.hp) * 1.2;
  if (s.block) score += Math.min(s.block, Math.max(0, incoming - c.block)) * 1.5 + s.block * 0.25;
  if (s.selfDmg) score -= s.selfDmg * 1.4;
  return score - s.cost * 2;
}

export function botPlayTurn(run) {
  const events = [];
  const c = run.combat;
  if (!c || c.over) return events;
  if (run.hp < run.maxHp * 0.35) {
    const slot = run.potions.indexOf('mending');
    if (slot >= 0) events.push(...usePotion(run, slot));
  }
  let guard = 0;
  while (!c.over && guard < 24) {
    guard += 1;
    let bestIndex = -1; let bestScore = 1.5;
    c.hand.forEach((card, i) => {
      if (cardStats(card).cost > c.energy) return;
      const score = cardScore(run, card);
      if (score > bestScore) { bestScore = score; bestIndex = i; }
    });
    if (bestIndex < 0) break;
    events.push(...playCard(run, bestIndex, bestTarget(run)));
  }
  if (!c.over) events.push(...endTurn(run));
  if (c.over) afterCombat(run);
  return events;
}

function nodePreference(run, node) {
  const hpFrac = run.hp / run.maxHp;
  switch (node.type) {
    case 'rest': return hpFrac < 0.62 ? 90 : 34;
    case 'elite': return hpFrac > 0.72 && run.deck.length >= 12 ? 66 : 18;
    case 'shop': return run.gold >= 90 ? 62 : 30;
    case 'treasure': return 70;
    case 'event': return 52;
    case 'boss': return 100;
    default: return 48;
  }
}

export function botStep(run) {
  switch (run.screen) {
    case 'map': {
      const options = availableNodes(run).map((id) => run.map.nodes[id]);
      options.sort((a, b) => nodePreference(run, b) - nodePreference(run, a));
      return chooseNode(run, options[0].id);
    }
    case 'combat': return botPlayTurn(run);
    case 'reward': {
      const rank = { rare: 3, uncommon: 2, common: 1 };
      let best = -1; let bestRank = 0;
      run.reward.cards.forEach((id, i) => {
        const r = rank[CARD_DEFS[id].rarity] || 0;
        if (r > bestRank) { bestRank = r; best = i; }
      });
      pickReward(run, run.deck.length > 22 && bestRank < 3 ? -1 : best);
      return [];
    }
    case 'rest': {
      if (run.hp < run.maxHp * 0.6) restHeal(run);
      else {
        const idx = run.deck.findIndex((c) => !c.up && CARD_DEFS[c.id].type === 'attack');
        if (idx >= 0) restUpgrade(run, idx); else restHeal(run);
      }
      return [];
    }
    case 'shop': {
      let bought = true;
      while (bought) {
        bought = false;
        const items = run.shop.items;
        const order = items.map((item, i) => [item, i])
          .filter(([item]) => !item.sold && item.price <= run.gold && item.kind !== 'remove')
          .sort((a, b) => (a[0].kind === 'relic' ? -1 : 0) - (b[0].kind === 'relic' ? -1 : 0));
        for (const [item, i] of order) {
          if (item.kind === 'heal' && run.hp > run.maxHp * 0.55) continue;
          if (buyShopItem(run, i)) { bought = true; break; }
        }
      }
      leaveShop(run);
      return [];
    }
    case 'event': {
      if (!run.event.result) chooseEvent(run, run.hp < run.maxHp * 0.4 ? 1 : 0);
      leaveEvent(run);
      return [];
    }
    case 'treasure': claimTreasure(run); return [];
    default: return [];
  }
}

export function botRunToEnd(run, maxSteps = 400) {
  let steps = 0;
  while (run.screen !== 'victory' && run.screen !== 'gameover' && steps < maxSteps) {
    botStep(run);
    steps += 1;
  }
  return { won: run.screen === 'victory', steps, floor: run.floor, hp: run.hp };
}
