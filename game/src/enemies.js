// Enemy definitions: silhouettes for the renderer, intent patterns for combat.
// A move is telegraphed one turn ahead — the intent icon above each enemy.
export const ENEMY_DEFS = {
  kelpHound: {
    name: 'Kelp Hound', hp: 30, shape: 'hound', color: '#3f9e6e', accent: '#bfe8c9',
    pattern: [
      { kind: 'multi', dmg: 3, hits: 2 }, { kind: 'attack', dmg: 8 },
      { kind: 'multi', dmg: 3, hits: 2 }, { kind: 'debuff', weak: 1 },
    ],
  },
  glassEel: {
    name: 'Glass Eel', hp: 26, shape: 'eel', color: '#7fc7c4', accent: '#e8f4ee',
    pattern: [
      { kind: 'attack', dmg: 6 }, { kind: 'charge' }, { kind: 'mega', dmg: 18 },
      { kind: 'attack', dmg: 6, brine: 2 },
    ],
  },
  barnacleBrute: {
    name: 'Barnacle Brute', hp: 46, shape: 'brute', color: '#8a7a5c', accent: '#e8dcc0',
    pattern: [
      { kind: 'defend', block: 10 }, { kind: 'attack', dmg: 11 },
      { kind: 'defend', block: 8, strength: 1 }, { kind: 'attack', dmg: 13 },
    ],
  },
  mistWraith: {
    name: 'Mist Wraith', hp: 28, shape: 'wraith', color: '#a8c8d8', accent: '#ffffff',
    pattern: [
      { kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 9 },
      { kind: 'debuff', vuln: 1 }, { kind: 'attack', dmg: 11 },
    ],
  },
  coralImp: {
    name: 'Coral Imp', hp: 22, shape: 'imp', color: '#e2806d', accent: '#ffd9c9',
    pattern: [
      { kind: 'buffAll', strength: 1 }, { kind: 'attack', dmg: 5 },
      { kind: 'attack', dmg: 7 }, { kind: 'defend', block: 7 },
    ],
  },
  drownedBell: {
    name: 'Drowned Bell', hp: 40, shape: 'bell', color: '#b57e2e', accent: '#ffe9b0',
    pattern: [
      { kind: 'debuff', vuln: 2 }, { kind: 'attack', dmg: 10 },
      { kind: 'multi', dmg: 4, hits: 2 }, { kind: 'defend', block: 9 },
    ],
  },
  urchin: {
    name: 'Thorn Urchin', hp: 34, shape: 'urchin', color: '#4a4a6a', accent: '#c9c9e8', thorns: 2,
    pattern: [
      { kind: 'attack', dmg: 7 }, { kind: 'defend', block: 12 },
      { kind: 'attack', dmg: 9, brine: 2 },
    ],
  },
  tideSerpent: {
    name: 'Tide Serpent', hp: 44, shape: 'serpent', color: '#2e7d8f', accent: '#bfeef2',
    pattern: [
      { kind: 'attack', dmg: 9, brine: 3 }, { kind: 'multi', dmg: 4, hits: 3 },
      { kind: 'charge' }, { kind: 'mega', dmg: 20 },
    ],
  },
  // --- elites ---
  choirHooks: {
    name: 'Choir of Hooks', hp: 68, shape: 'hooks', color: '#8a3b8f', accent: '#f0c9f5', elite: true,
    pattern: [
      { kind: 'summon', summon: 'coralImp' }, { kind: 'multi', dmg: 4, hits: 3 },
      { kind: 'debuff', weak: 1, vuln: 1 }, { kind: 'attack', dmg: 14 },
    ],
  },
  kelpMatriarch: {
    name: 'Kelp Matriarch', hp: 82, shape: 'matriarch', color: '#2e6e4e', accent: '#d9f2c9', elite: true,
    pattern: [
      { kind: 'buff', strength: 2, block: 8 }, { kind: 'attack', dmg: 13 },
      { kind: 'charge' }, { kind: 'mega', dmg: 24 }, { kind: 'multi', dmg: 5, hits: 2 },
    ],
  },
  // --- boss ---
  sunkenCantor: {
    name: 'The Sunken Cantor', hp: 142, shape: 'cantor', color: '#5c2e4e', accent: '#e8b64c', boss: true,
    pattern: [
      { kind: 'buff', strength: 2, block: 10 }, { kind: 'multi', dmg: 5, hits: 3 },
      { kind: 'debuff', weak: 2, vuln: 1 }, { kind: 'charge' }, { kind: 'mega', dmg: 26 },
      { kind: 'attack', dmg: 15, brine: 3 },
    ],
  },
};

export function makeEnemy(id, floor, rng) {
  const def = ENEMY_DEFS[id];
  const scale = 1 + floor * 0.032;
  const hp = Math.round(def.hp * scale * rng.range(92, 108) / 100);
  return {
    id, name: def.name, shape: def.shape, color: def.color, accent: def.accent,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vuln: 0, brine: 0,
    thorns: def.thorns || 0, elite: !!def.elite, boss: !!def.boss,
    moveIndex: rng.int(def.pattern.length), pattern: def.pattern,
    dmgBonus: Math.floor(floor / 5),
  };
}
export function enemyMove(enemy) { return enemy.pattern[enemy.moveIndex % enemy.pattern.length]; }

// What the intent bubble shows: kind + the number that matters, after modifiers.
export function intentInfo(enemy) {
  const move = enemyMove(enemy);
  const per = (base) => Math.max(0, Math.floor((base + enemy.strength + enemy.dmgBonus) * (enemy.weak > 0 ? 0.75 : 1)));
  switch (move.kind) {
    case 'attack': return { icon: '⚔', label: `${per(move.dmg)}`, kind: 'attack' };
    case 'multi': return { icon: '⚔', label: `${per(move.dmg)}×${move.hits}`, kind: 'attack' };
    case 'mega': return { icon: '⚔', label: `${per(move.dmg)}!`, kind: 'mega' };
    case 'charge': return { icon: '◉', label: 'CHARGING', kind: 'charge' };
    case 'defend': return { icon: '🛡', label: `${move.block}`, kind: 'defend' };
    case 'buff': case 'buffAll': return { icon: '▲', label: `+${move.strength} STR`, kind: 'buff' };
    case 'debuff': return { icon: '▼', label: move.weak ? `Weak ${move.weak}` : `Vuln ${move.vuln}`, kind: 'debuff' };
    case 'summon': return { icon: '✚', label: 'SUMMON', kind: 'summon' };
    default: return { icon: '?', label: '', kind: move.kind };
  }
}

// Encounter tables by depth: early floors are gentle, later floors bite.
export function encounterFor(floor, kind, rng) {
  if (kind === 'boss') return ['sunkenCantor'];
  if (kind === 'elite') return [rng.pick(['choirHooks', 'kelpMatriarch'])];
  const early = [['kelpHound'], ['glassEel'], ['coralImp', 'kelpHound'], ['mistWraith']];
  const mid = [['kelpHound', 'coralImp'], ['barnacleBrute'], ['drownedBell'], ['urchin', 'glassEel'], ['mistWraith', 'coralImp']];
  const late = [['tideSerpent'], ['drownedBell', 'mistWraith'], ['barnacleBrute', 'coralImp'], ['kelpHound', 'kelpHound'], ['urchin', 'drownedBell']];
  const table = floor <= 2 ? early : floor <= 6 ? mid : late;
  return rng.pick(table).slice();
}
