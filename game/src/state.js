// Run state and room flow: map choices, rewards, rest, shop, events, treasure.
// Pure logic (no DOM); combat.js owns fights, this owns everything between.
import { POTION_SLOTS, START_GOLD, START_HP } from './config.js';
import { makeRng } from './random.js';
import { generateMap, reachableFrom } from './map.js';
import { CARD_DEFS, POTION_IDS, RELIC_IDS, REWARD_POOL, makeCard, resetCardUids, starterDeck } from './cards.js';
import { hasRelic, startCombat } from './combat.js';

export function createRun(seed) {
  resetCardUids();
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'map', map: generateMap(rng),
    hp: START_HP, maxHp: START_HP, gold: START_GOLD,
    deck: starterDeck(), relics: [], potions: Array(POTION_SLOTS).fill(null),
    nodeId: null, floor: 0, path: [], combat: null,
    reward: null, shop: null, event: null, treasure: null, restDone: false,
    stats: { kills: 0, elites: 0, cardsAdded: 0, turns: 0, goldEarned: 0 },
    log: ['The bells below the water are ringing out of tune. Climb.'],
  };
}
export function logLine(run, text) { run.log.push(text); if (run.log.length > 6) run.log.shift(); }
export function runScore(run) {
  return run.floor * 100 + run.stats.kills * 25 + run.stats.elites * 120
    + run.gold + run.deck.length * 10 + run.relics.length * 150
    + Math.max(0, run.hp) * 2 + (run.screen === 'victory' ? 1000 : 0);
}
export function availableNodes(run) { return reachableFrom(run.map, run.nodeId); }

function randomRelic(run) {
  const pool = RELIC_IDS.filter((id) => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}
export function addRelic(run, id) {
  if (!id || run.relics.includes(id)) return false;
  run.relics.push(id);
  if (id === 'keeperHeart') { run.maxHp += 14; run.hp += 14; }
  return true;
}
function gainGold(run, amount) {
  const total = Math.round(amount * (hasRelic(run, 'sunkenCoin') ? 1.3 : 1));
  run.gold += total;
  run.stats.goldEarned += total;
  return total;
}
function gainPotion(run) {
  const slot = run.potions.indexOf(null);
  if (slot < 0) return null;
  const id = run.rng.pick(POTION_IDS);
  run.potions[slot] = id;
  return id;
}
export function rollRewardCards(run, count = 3) {
  const picks = [];
  let guard = 0;
  while (picks.length < count && guard < 60) {
    guard += 1;
    const roll = run.rng();
    const rarity = roll < 0.58 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
    const pool = REWARD_POOL.filter((id) => CARD_DEFS[id].rarity === rarity && !picks.includes(id));
    if (pool.length) picks.push(run.rng.pick(pool));
  }
  return picks;
}

export function chooseNode(run, nodeId) {
  if (!availableNodes(run).includes(nodeId)) return [];
  const node = run.map.nodes[nodeId];
  node.visited = true;
  run.nodeId = nodeId;
  run.floor = node.row + 1;
  run.path.push(nodeId);
  run.restDone = false;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    run.screen = 'combat';
    return startCombat(run, node.type, node.row);
  }
  if (node.type === 'rest') { run.screen = 'rest'; return []; }
  if (node.type === 'shop') { run.shop = makeShop(run); run.screen = 'shop'; return []; }
  if (node.type === 'event') { run.event = makeEvent(run); run.screen = 'event'; return []; }
  if (node.type === 'treasure') {
    const relic = randomRelic(run);
    const gold = gainGold(run, run.rng.range(35, 60));
    run.treasure = { relic, gold, claimed: false };
    run.screen = 'treasure';
    return [];
  }
  return [];
}

export function afterCombat(run) {
  const c = run.combat;
  run.stats.turns += c.turn;
  run.stats.kills += c.enemies.filter((e) => e.hp <= 0).length;
  if (!c.won) { run.screen = 'gameover'; return; }
  if (c.kind === 'boss') { run.screen = 'victory'; return; }
  if (hasRelic(run, 'coralCharm')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const gold = gainGold(run, c.kind === 'elite' ? run.rng.range(45, 70) : run.rng.range(16, 32));
  let relic = null;
  if (c.kind === 'elite') { run.stats.elites += 1; relic = randomRelic(run); addRelic(run, relic); }
  const potion = run.rng.chance(0.35) ? gainPotion(run) : null;
  run.reward = { cards: rollRewardCards(run), gold, relic, potion, kind: c.kind };
  run.screen = 'reward';
}
export function pickReward(run, index) {
  if (run.screen !== 'reward') return false;
  if (index >= 0 && run.reward.cards[index]) {
    run.deck.push(makeCard(run.reward.cards[index]));
    run.stats.cardsAdded += 1;
    logLine(run, `Added ${CARD_DEFS[run.reward.cards[index]].name} to the deck.`);
  } else logLine(run, 'You leave the cards to the tide.');
  run.reward = null;
  run.screen = 'map';
  return true;
}

export function restHeal(run) {
  if (run.screen !== 'rest' || run.restDone) return false;
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
  run.restDone = true;
  run.screen = 'map';
  return true;
}
export function restUpgrade(run, deckIndex) {
  if (run.screen !== 'rest' || run.restDone) return false;
  const card = run.deck[deckIndex];
  if (!card || card.up) return false;
  card.up = true;
  run.restDone = true;
  run.screen = 'map';
  return true;
}

function shopPrice(run, base) {
  return Math.round(base * (hasRelic(run, 'merchantSeal') ? 0.75 : 1));
}
export function makeShop(run) {
  const cards = rollRewardCards(run, 4).map((id) => ({
    kind: 'card', id, sold: false,
    price: shopPrice(run, { common: 45, uncommon: 75, rare: 130 }[CARD_DEFS[id].rarity]),
  }));
  const relic = randomRelic(run);
  return {
    items: [
      ...cards,
      ...(relic ? [{ kind: 'relic', id: relic, sold: false, price: shopPrice(run, 150) }] : []),
      { kind: 'potion', id: run.rng.pick(POTION_IDS), sold: false, price: shopPrice(run, 40) },
      { kind: 'heal', id: 'heal', sold: false, price: shopPrice(run, 55) },
      { kind: 'remove', id: 'remove', sold: false, price: shopPrice(run, 75) },
    ],
    removing: false,
  };
}
export function buyShopItem(run, index, removeDeckIndex = -1) {
  const item = run.shop?.items[index];
  if (!item || item.sold || run.gold < item.price) return false;
  if (item.kind === 'card') { run.deck.push(makeCard(item.id)); run.stats.cardsAdded += 1; }
  else if (item.kind === 'relic') addRelic(run, item.id);
  else if (item.kind === 'potion') {
    const slot = run.potions.indexOf(null);
    if (slot < 0) return false;
    run.potions[slot] = item.id;
  } else if (item.kind === 'heal') run.hp = Math.min(run.maxHp, run.hp + 25);
  else if (item.kind === 'remove') {
    if (!run.deck[removeDeckIndex]) return false;
    run.deck.splice(removeDeckIndex, 1);
  }
  run.gold -= item.price;
  item.sold = true;
  return true;
}
export function leaveShop(run) { run.shop = null; run.screen = 'map'; }

const EVENTS = [
  {
    id: 'shrine', title: 'The Salt Shrine',
    text: 'A shrine of packed salt hums with a note you almost know. Offerings of blood and coin both fit the bowl.',
    choices: [
      { label: 'Bleed a little (−6 HP, +8 Max HP)', apply(run) { run.hp -= 6; run.maxHp += 8; return 'The note settles into your ribs. You feel larger.'; } },
      { label: 'Leave 40 gold (heal 18)', apply(run) { if (run.gold < 40) return 'Your purse is too light. The shrine waits.'; run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 18); return 'Salt melts sweet on your tongue. Wounds close.'; } },
      { label: 'Walk away', apply() { return 'The hum fades behind you.'; } },
    ],
  },
  {
    id: 'library', title: 'The Flooded Library',
    text: 'Songbooks swell in black water. One page is still legible, and it is not a kind song.',
    choices: [
      { label: 'Learn the page (gain a Rare card, −5 HP)', apply(run) { const rare = rollRewardCards(run, 6).find((id) => CARD_DEFS[id].rarity === 'rare') || 'cantorFall'; run.deck.push(makeCard(rare)); run.stats.cardsAdded += 1; run.hp -= 5; return `You memorise ${CARD_DEFS[rare].name}. It memorises you back.`; } },
      { label: 'Burn a page (remove a random card)', apply(run) { const i = run.rng.int(run.deck.length); const [gone] = run.deck.splice(i, 1); return `${CARD_DEFS[gone.id].name} curls into ash and steam.`; } },
      { label: 'Leave the books drowned', apply() { return 'Some songs stay sunk.'; } },
    ],
  },
  {
    id: 'gambler', title: 'The Gull Gambler',
    text: 'A gull in a waistcoat shuffles three shells. "Double or drown, keeper. Fifty gold says so."',
    choices: [
      { label: 'Bet 50 gold', apply(run) { if (run.gold < 50) return 'The gull laughs at your purse.'; run.gold -= 50; if (run.rng.chance(0.5)) { run.gold += 110; return 'The pearl was under your shell. +110 gold!'; } return 'Empty. The gull bows, richer.'; } },
      { label: 'Feed it instead (heal 8)', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); return 'It shares the crust. Fair trade.'; } },
      { label: 'Walk away', apply() { return 'The shells click behind you.'; } },
    ],
  },
  {
    id: 'forge', title: 'The Bell Foundry',
    text: 'A cold forge, one warm coal. The moulds are shaped like your own hands.',
    choices: [
      { label: 'Reforge a card (upgrade a random card)', apply(run) { const pool = run.deck.filter((c) => !c.up); if (!pool.length) return 'Every card already rings true.'; const card = run.rng.pick(pool); card.up = true; return `${CARD_DEFS[card.id].name} comes out brighter.`; } },
      { label: 'Take the coal (gain a potion)', apply(run) { const p = gainPotion(run); return p ? 'It cools into something drinkable. Somehow.' : 'Your belt is full; the coal sulks.'; } },
      { label: 'Leave it cold', apply() { return 'The forge keeps its one warm secret.'; } },
    ],
  },
];
export function makeEvent(run) {
  const def = run.rng.pick(EVENTS);
  return { ...def, result: null };
}
export function chooseEvent(run, index) {
  if (run.screen !== 'event' || run.event.result) return false;
  run.event.result = run.event.choices[index].apply(run);
  if (run.hp <= 0) run.screen = 'gameover';
  return true;
}
export function leaveEvent(run) { run.event = null; if (run.screen === 'event') run.screen = 'map'; }
export function claimTreasure(run) {
  if (run.screen !== 'treasure' || run.treasure.claimed) return false;
  addRelic(run, run.treasure.relic);
  run.treasure.claimed = true;
  run.screen = 'map';
  return true;
}
