// Branching room map: 12 rows of rooms climbing to the boss. Pure logic.
import { MAP_ROWS } from './config.js';

export function generateMap(rng) {
  const nodes = [];
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const count = row === 0 ? 3 : rng.range(2, 4);
    const cols = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, count).sort((a, b) => a - b);
    const rowNodes = cols.map((col) => {
      const node = { id: nodes.length, row, col, type: 'battle', edges: [], visited: false };
      nodes.push(node);
      return node;
    });
    rows.push(rowNodes);
  }
  // Edges: each node links to 1-2 nearest nodes in the next row; every next-row
  // node gets at least one parent so the whole map stays reachable.
  for (let row = 0; row < MAP_ROWS - 1; row += 1) {
    for (const node of rows[row]) {
      const sorted = rows[row + 1].slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.edges.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.edges.push(sorted[1].id);
    }
    for (const child of rows[row + 1]) {
      if (!rows[row].some((n) => n.edges.includes(child.id))) {
        const parent = rows[row].slice().sort((a, b) => Math.abs(a.col - child.col) - Math.abs(b.col - child.col))[0];
        parent.edges.push(child.id);
      }
    }
  }
  const boss = { id: nodes.length, row: MAP_ROWS, col: 2.5, type: 'boss', edges: [], visited: false };
  nodes.push(boss);
  for (const node of rows[MAP_ROWS - 1]) node.edges.push(boss.id);

  // Room types with pacing rules: gentle start, guaranteed treasure + rest
  // before the boss, elites only once the deck has grown.
  for (const node of nodes) {
    if (node.type === 'boss') continue;
    const r = node.row;
    if (r <= 1) node.type = 'battle';
    else if (r === 5) node.type = rng.chance(0.5) ? 'treasure' : 'battle';
    else if (r === MAP_ROWS - 1) node.type = 'rest';
    else {
      const roll = rng();
      if (roll < 0.42) node.type = 'battle';
      else if (roll < 0.56 && r >= 3) node.type = 'elite';
      else if (roll < 0.68) node.type = 'event';
      else if (roll < 0.79) node.type = 'rest';
      else if (roll < 0.90) node.type = 'shop';
      else node.type = 'treasure';
    }
  }
  if (!nodes.some((n) => n.type === 'shop')) rows[7][0].type = 'shop';
  if (!nodes.some((n) => n.type === 'elite')) rows[6][0].type = 'elite';
  if (!nodes.some((n) => n.type === 'treasure')) rows[5][0].type = 'treasure';
  return { nodes, rows: rows.map((r) => r.map((n) => n.id)), bossId: boss.id };
}

export function reachableFrom(map, nodeId) {
  if (nodeId === null || nodeId === undefined) return map.rows[0].slice();
  return map.nodes[nodeId].edges.slice();
}
export function pathToBossExists(map) {
  const seen = new Set(map.rows[0]);
  const queue = [...seen];
  while (queue.length) {
    const id = queue.pop();
    if (id === map.bossId) return true;
    for (const next of map.nodes[id].edges) {
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return seen.has(map.bossId);
}
