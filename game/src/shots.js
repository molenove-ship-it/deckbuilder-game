// Screenshot staging: the autopilot plays by the real rules until the run
// reaches a rich, honest state for each shot. Deterministic per seed; if a
// seed's run dies early, the next seed in a fixed ladder is tried.
import { cardStats } from './cards.js';
import { endTurn, playCard } from './combat.js';
import { afterCombat, createRun } from './state.js';
import { botStep } from './autopilot.js';

function playOneTurnByHand(run) {
  // Play up to three cards (status first, then attacks, then block), end turn:
  // leaves turn 2 with statuses on the field and a fresh full hand.
  const c = run.combat;
  if (!c || c.over) return;
  const order = c.hand.map((card, i) => [cardStats(card), i])
    .sort((a, b) => ((b[0].vuln || 0) + (b[0].brine || 0) + (b[0].weak || 0))
      - ((a[0].vuln || 0) + (a[0].brine || 0) + (a[0].weak || 0)));
  let played = 0;
  for (const [, index] of order) {
    if (played >= 3 || c.over) break;
    const card = c.hand[index];
    if (!card || cardStats(card).cost > c.energy) continue;
    const target = c.enemies.findIndex((e) => e.hp > 0);
    playCard(run, index, target);
    played += 1;
    // indices shift after a play; restart the scan next call is overkill —
    // the sorted indices may skip a card, which is fine for staging.
  }
  if (!c.over) endTurn(run);
  if (c.over) afterCombat(run);
}

function advanceUntil(run, predicate, maxSteps = 300) {
  let steps = 0;
  while (!predicate(run) && steps < maxSteps) {
    if (run.screen === 'victory' || run.screen === 'gameover') return false;
    botStep(run);
    steps += 1;
  }
  return predicate(run);
}

export function stageShot(run, name, ui) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    if (attempt > 0) Object.assign(run, createRun(run.seed + attempt * 7919));
    let ok = false;
    if (name === 'combat') {
      ok = advanceUntil(run, (r) => r.screen === 'combat' && r.floor >= 3 && r.floor <= 9
        && new Set(r.combat.enemies.filter((e) => e.hp > 0).map((e) => e.id)).size >= 2);
      if (ok) {
        playOneTurnByHand(run);
        ok = run.screen === 'combat' && run.combat.hand.length >= 4;
      }
    } else if (name === 'map') {
      ok = advanceUntil(run, (r) => r.screen === 'map' && r.floor >= 6 && r.path.length >= 6);
    } else if (name === 'reward') {
      ok = advanceUntil(run, (r) => r.screen === 'reward' && r.deck.length >= 13 && r.floor >= 5);
    } else if (name === 'boss') {
      ok = advanceUntil(run, (r) => r.screen === 'combat' && r.combat.kind === 'boss');
      if (ok) {
        playOneTurnByHand(run);
        ok = run.screen === 'combat' && run.combat.kind === 'boss';
      }
    }
    if (ok) {
      if (run.screen === 'combat') {
        const idx = run.combat.hand.findIndex((card) => cardStats(card).target === 'enemy'
          && cardStats(card).cost <= run.combat.energy);
        ui.selected = idx >= 0 ? idx : null;
      }
      return true;
    }
  }
  return false;
}
