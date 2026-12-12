// Brinebell — shared constants: stage size, run shape, palette, rarity colours.
export const W = 1280;
export const H = 720;
export const GAME_NAME = 'BRINEBELL';
export const GAME_SUB = 'Keeper of the Drowned Bells';
export const MAP_ROWS = 12; // rows 0..11 of rooms, then the boss row
export const START_HP = 84;
export const START_GOLD = 60;
export const BASE_ENERGY = 3;
export const HAND_SIZE = 5;
export const POTION_SLOTS = 2;

export const COLORS = {
  ink: '#10202b', deep: '#0a2e3d', sea: '#0e4a5c', foam: '#e8f4ee',
  parchment: '#f2e3c2', parchmentDark: '#d9c08d', gold: '#e8b64c',
  brass: '#b57e2e', coral: '#e2604d', kelp: '#3f9e6e', violet: '#8a6fd6',
  sky: '#7fc7c4', red: '#d64541', green: '#57b96a',
};
export const RARITY_COLORS = {
  starter: '#9db3ad', common: '#7fc7c4', uncommon: '#57b96a',
  rare: '#e8b64c', curse: '#8a6fd6',
};
export const TYPE_COLORS = { attack: '#c9503c', skill: '#2e7d8f', power: '#7a5fb0' };
export const ROOM_META = {
  battle: { label: 'Battle', icon: '⚔', color: '#c9503c' },
  elite: { label: 'Elite', icon: '☠', color: '#8a3b8f' },
  rest: { label: 'Rest', icon: '☾', color: '#57b96a' },
  shop: { label: 'Shop', icon: '⚖', color: '#e8b64c' },
  event: { label: '?', icon: '?', color: '#7fc7c4' },
  treasure: { label: 'Treasure', icon: '♦', color: '#e8b64c' },
  boss: { label: 'The Sunken Cantor', icon: '♛', color: '#d64541' },
};
