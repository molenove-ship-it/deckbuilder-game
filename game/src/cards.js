// Card, relic and potion definitions for Brinebell. Pure data + text builders;
// combat.js interprets the effect fields, so a card is one row here.
let nextUid = 1;
export function makeCard(id, up = false) { return { uid: nextUid++, id, up }; }
export function resetCardUids() { nextUid = 1; }

// Effect fields: dmg (per hit), hits, block, draw, energy, weak, vuln, brine,
// strength, heal, selfDmg, exhaust, retain, aoe, power{...}. `up` = upgrade deltas.
export const CARD_DEFS = {
  // --- starter deck ---
  bellToll: { name: 'Bell Toll', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', dmg: 7, up: { dmg: 3 }, flavor: 'The tower answers.' },
  tideGuard: { name: 'Tide Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', block: 6, up: { block: 3 }, flavor: 'Stand where the wave breaks.' },
  riptide: { name: 'Riptide', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', dmg: 4, draw: 1, up: { dmg: 2 }, flavor: 'It pulls, then it takes.' },
  kelpSnare: { name: 'Kelp Snare', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', weak: 2, up: { weak: 1 }, flavor: 'Soft hands, strong knots.' },
  // --- common attacks ---
  gullStrike: { name: 'Gull Strike', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', dmg: 3, up: { dmg: 2 }, flavor: 'Quick, rude, gone.' },
  twinPeals: { name: 'Twin Peals', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 4, hits: 2, up: { dmg: 2 }, flavor: 'Two bells, one argument.' },
  brineLash: { name: 'Brine Lash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 5, brine: 3, up: { dmg: 2, brine: 2 }, flavor: 'Salt in every cut.' },
  crackShell: { name: 'Crack the Shell', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 7, vuln: 1, up: { dmg: 3 }, flavor: 'Find the seam. Ring it.' },
  undertow: { name: 'Undertow', cost: 2, type: 'attack', rarity: 'common', target: 'all', dmg: 7, up: { dmg: 3 }, flavor: 'The floor leaves first.' },
  // --- common skills ---
  foamVeil: { name: 'Foam Veil', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 7, up: { block: 3 }, flavor: 'Hard to hit what fizzes.' },
  deepBreath: { name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'common', target: 'self', draw: 2, exhaust: true, up: { draw: 1 }, flavor: 'One lungful of courage.' },
  lanternOil: { name: 'Lantern Oil', cost: 0, type: 'skill', rarity: 'common', target: 'self', energy: 1, exhaust: true, up: { draw: 1 }, flavor: 'Burn brighter, briefly.' },
  saltWard: { name: 'Salt Ward', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 4, brineAll: 2, up: { block: 3 }, flavor: 'A circle the sea respects.' },
  mendNet: { name: 'Mend the Net', cost: 1, type: 'skill', rarity: 'common', target: 'self', heal: 4, exhaust: true, up: { heal: 3 }, flavor: 'Knot by knot, keeper.' },
  // --- uncommon ---
  drownBell: { name: 'Drown the Bell', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 14, up: { dmg: 5 }, flavor: 'Silence, delivered loudly.' },
  choirOfHooks: { name: 'Choir of Hooks', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', dmg: 5, brine: 2, up: { dmg: 2 }, flavor: 'Every hook sings flat.' },
  stormPeal: { name: 'Storm Peal', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 3, hits: 3, up: { dmg: 1 }, flavor: 'Thunder keeps the beat.' },
  glassHarpoon: { name: 'Glass Harpoon', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 9, selfDmg: 2, up: { dmg: 4 }, flavor: 'It cuts both ways. Aim well.' },
  ebbAndFlow: { name: 'Ebb and Flow', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', block: 6, draw: 1, retain: true, up: { block: 3 }, flavor: 'Wait for the water to agree.' },
  resonantChime: { name: 'Resonant Chime', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', vuln: 2, weak: 1, up: { vuln: 1 }, flavor: 'Now everything hurts more.' },
  secondWind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', energy: 2, draw: 1, exhaust: true, up: { draw: 1 }, flavor: 'The tide turns for you.' },
  barnacleArmor: { name: 'Barnacle Armor', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', block: 14, up: { block: 5 }, flavor: 'Ugly. Unbothered. Alive.' },
  // --- powers ---
  keeperRhythm: { name: "Keeper's Rhythm", cost: 1, type: 'power', rarity: 'uncommon', target: 'self', power: { strengthPerTurn: 1 }, up: { powerStrength: 1 }, flavor: 'Ring, breathe, ring.' },
  reefHeart: { name: 'Reef Heart', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', power: { blockPerTurn: 3 }, up: { powerBlock: 2 }, flavor: 'It grows over every scar.' },
  saltInBlood: { name: 'Salt in the Blood', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', power: { brineOnHit: 1 }, up: { powerBrine: 1 }, flavor: 'Your cuts remember the sea.' },
  wideNet: { name: 'Wide Net', cost: 2, type: 'power', rarity: 'rare', target: 'self', power: { drawPerTurn: 1 }, up: { costDown: 1 }, flavor: 'More hands, more bells.' },
  stormLantern: { name: 'Storm Lantern', cost: 2, type: 'power', rarity: 'rare', target: 'self', power: { energyPerTurn: 1 }, up: { costDown: 1 }, flavor: 'It burns weather itself.' },
  // --- rare attacks / skills ---
  cantorFall: { name: "Cantor's Fall", cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', dmg: 26, up: { dmg: 8 }, flavor: 'The last note is yours.' },
  tidalWave: { name: 'Tidal Wave', cost: 3, type: 'attack', rarity: 'rare', target: 'all', dmg: 13, weak: 1, up: { dmg: 4 }, flavor: 'The whole sea, at once.' },
  bellFoundry: { name: 'Bell Foundry', cost: 2, type: 'skill', rarity: 'rare', target: 'self', strength: 3, exhaust: true, up: { strength: 1 }, flavor: 'Cast yourself heavier.' },
  stillWater: { name: 'Still Water', cost: 1, type: 'skill', rarity: 'rare', target: 'self', block: 8, heal: 3, up: { block: 4, heal: 2 }, flavor: 'Calm is a kind of armor.' },
  echoChamber: { name: 'Echo Chamber', cost: 0, type: 'skill', rarity: 'rare', target: 'self', draw: 3, exhaust: true, up: { draw: 1 }, flavor: 'Every bell rings twice.' },
};
export const CARD_IDS = Object.keys(CARD_DEFS);
export const REWARD_POOL = CARD_IDS.filter((id) => CARD_DEFS[id].rarity !== 'starter');

export function starterDeck() {
  const ids = ['bellToll', 'bellToll', 'bellToll', 'bellToll',
    'tideGuard', 'tideGuard', 'tideGuard', 'tideGuard', 'riptide', 'kelpSnare'];
  return ids.map((id) => makeCard(id));
}

// Resolved numbers for a card instance (base + upgrade deltas).
export function cardStats(card) {
  const def = CARD_DEFS[card.id];
  const s = { ...def, power: def.power ? { ...def.power } : null };
  if (card.up && def.up) {
    for (const [k, v] of Object.entries(def.up)) {
      if (k === 'costDown') s.cost = Math.max(0, s.cost - v);
      else if (k === 'powerStrength') s.power.strengthPerTurn += v;
      else if (k === 'powerBlock') s.power.blockPerTurn += v;
      else if (k === 'powerBrine') s.power.brineOnHit += v;
      else s[k] = (s[k] || 0) + v;
    }
  }
  s.name = def.name + (card.up ? '+' : '');
  return s;
}

export function cardText(card) {
  const s = cardStats(card);
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg}${s.hits > 1 ? ` ×${s.hits}` : ''}${s.target === 'all' ? ' to ALL' : ''}.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.brine) parts.push(`Apply ${s.brine} Brine.`);
  if (s.brineAll) parts.push(`Apply ${s.brineAll} Brine to ALL.`);
  if (s.vuln) parts.push(`Apply ${s.vuln} Vulnerable.`);
  if (s.weak) parts.push(`Apply ${s.weak} Weak.`);
  if (s.strength) parts.push(`Gain ${s.strength} Strength.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.draw) parts.push(`Draw ${s.draw}.`);
  if (s.selfDmg) parts.push(`Lose ${s.selfDmg} HP.`);
  if (s.power?.strengthPerTurn) parts.push(`Each turn, gain ${s.power.strengthPerTurn} Strength.`);
  if (s.power?.blockPerTurn) parts.push(`Each turn, gain ${s.power.blockPerTurn} Block.`);
  if (s.power?.brineOnHit) parts.push(`Attacks apply ${s.power.brineOnHit} Brine.`);
  if (s.power?.drawPerTurn) parts.push(`Draw ${s.power.drawPerTurn} extra each turn.`);
  if (s.power?.energyPerTurn) parts.push(`Gain ${s.power.energyPerTurn} Energy each turn.`);
  if (s.retain) parts.push('Retain.');
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const RELIC_DEFS = {
  brassKey: { name: 'Brass Key', icon: '⚿', text: 'Start each combat with 6 Block.' },
  tidePearl: { name: 'Tide Pearl', icon: '●', text: '+1 Energy on turn 1 of each combat.' },
  gullFeather: { name: 'Gull Feather', icon: '🪶', text: 'Draw 2 extra cards on turn 1.' },
  coralCharm: { name: 'Coral Charm', icon: '✿', text: 'Heal 4 HP after each combat.' },
  sunkenCoin: { name: 'Sunken Coin', icon: '◉', text: 'Gain 30% more gold.' },
  ironClapper: { name: 'Iron Clapper', icon: '♩', text: 'Start each combat with 1 Strength.' },
  brineVial: { name: 'Brine Vial', icon: '⚗', text: 'Enemies start combat with 3 Brine.' },
  keeperHeart: { name: "Keeper's Heart", icon: '♥', text: '+14 Max HP. Heal 14 now.' },
  anchorStone: { name: 'Anchor Stone', icon: '⚓', text: 'Keep half your Block between turns.' },
  merchantSeal: { name: "Merchant's Seal", icon: '✦', text: 'Shop prices are 25% lower.' },
};
export const RELIC_IDS = Object.keys(RELIC_DEFS);

export const POTION_DEFS = {
  mending: { name: 'Mending Draught', icon: '✚', color: '#57b96a', text: 'Heal 12 HP.' },
  ironbrew: { name: 'Ironbrew', icon: '🛡', color: '#7fc7c4', text: 'Gain 12 Block.' },
  fury: { name: 'Fury Tonic', icon: '⚔', color: '#e2604d', text: 'Gain 2 Strength.' },
  spark: { name: 'Spark Flask', icon: '⚡', color: '#e8b64c', text: 'Gain 2 Energy.' },
};
export const POTION_IDS = Object.keys(POTION_DEFS);
