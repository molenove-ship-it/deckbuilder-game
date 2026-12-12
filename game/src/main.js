// Brinebell entry point: wires state, combat, render, input and audio.
import { cardStats } from './cards.js';
import { endTurn, playCard, usePotion } from './combat.js';
import {
  afterCombat, buyShopItem, chooseEvent, chooseNode, claimTreasure, createRun,
  leaveEvent, leaveShop, pickReward, restHeal, restUpgrade, runScore,
} from './state.js';
import { enemyPos, render } from './render.js';
import { attachInput } from './input.js';
import { isMuted, playSound, setMuted } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let run = createRun(seed);
const ui = {
  time: 0, title: !shot, hits: [], hoverId: null, hoverCard: null,
  hoverRelic: null, hoverPotion: null, selected: null, drag: null,
  floaters: [], shake: 0, flash: {}, flashPlayer: 0, overlay: null,
  mode: null, banner: null, busy: false,
  best: Number(localStorage.getItem('brinebell-best') || 0),
};
if (shot) stageShot(run, shot, ui);

function announce(text) { status.textContent = text; }
function floater(x, y, text, color, size = 30) {
  ui.floaters.push({ x, y, text, color, size, born: ui.time });
}
function applyEvents(events) {
  for (const event of events) {
    if (event.type === 'damage' && event.who === 'enemy') {
      const living = run.combat.enemies.filter((e) => e.hp > 0).length;
      const pos = enemyPos(event.index, Math.max(living, 1), run.combat.enemies[event.index]?.boss);
      floater(pos.x, 330, event.amount > 0 ? `-${event.amount}` : 'BLOCKED',
        event.amount > 0 ? '#ffd678' : '#a8c8d8', event.amount >= 14 ? 42 : 30);
      ui.flash[event.index] = 6;
      ui.shake = Math.max(ui.shake, event.amount >= 14 ? 9 : 4);
      playSound('hit');
    } else if (event.type === 'damage' && event.who === 'player') {
      floater(215, 330, event.amount > 0 ? `-${event.amount}` : 'BLOCKED',
        event.amount > 0 ? '#ff9a8a' : '#a8c8d8', 32);
      if (event.amount > 0) { ui.flashPlayer = 6; ui.shake = Math.max(ui.shake, 6); playSound('hurt'); }
      else playSound('block');
    } else if (event.type === 'brine') {
      const x = event.who === 'player' ? 215 : enemyPos(event.index, 2).x;
      floater(x, 300, `Brine -${event.amount}`, '#57b96a', 24);
    } else if (event.type === 'block') { floater(215, 380, `🛡 +${event.amount}`, '#7fc7c4', 26); playSound('block'); }
    else if (event.type === 'heal') { floater(215, 380, `♥ +${event.amount}`, '#57b96a', 26); playSound('heal'); }
    else if (event.type === 'play') playSound('play');
    else if (event.type === 'death') playSound('death');
    else if (event.type === 'turnStart') announce(`Turn ${event.turn}. Energy refreshed, hand drawn.`);
    else if (event.type === 'combatWon' || event.type === 'combatLost') {
      ui.busy = true;
      ui.banner = event.type === 'combatWon' ? '⚔ VICTORY!' : '☠ YOU FALL…';
      playSound(event.type === 'combatWon' ? 'win' : 'lose');
      setTimeout(() => {
        ui.banner = null;
        ui.busy = false;
        ui.selected = null;
        afterCombat(run);
        const score = runScore(run);
        if (score > ui.best) { ui.best = score; localStorage.setItem('brinebell-best', String(score)); }
        announce(run.screen === 'victory' ? 'The bells ring true. You win!'
          : run.screen === 'gameover' ? 'The tide takes you. Run over.'
            : 'Combat won. Choose a reward card.');
      }, 950);
    }
  }
}

function tryPlayCard(index, targetIndex = -1) {
  const card = run.combat?.hand[index];
  if (!card) return false;
  if (cardStats(card).cost > run.combat.energy) {
    floater(640, 440, 'Not enough Energy!', '#ff9a8a', 24);
    playSound('error');
    return false;
  }
  ui.selected = null;
  applyEvents(playCard(run, index, targetIndex));
  return true;
}

function clickCard(index) {
  const card = run.combat.hand[index];
  if (!card) return;
  const s = cardStats(card);
  if (s.cost > run.combat.energy) { tryPlayCard(index); return; }
  if (ui.selected === index && s.target !== 'enemy') { tryPlayCard(index); return; }
  ui.selected = ui.selected === index ? null : index;
  playSound('click');
  announce(ui.selected === null ? 'Card deselected.'
    : s.target === 'enemy' ? `${s.name} selected — click an enemy.` : `${s.name} selected — click again to play.`);
}

const app = {
  pointerDown(x, y, hit) {
    if (ui.busy) return;
    if (hit && hit.id === 'card' && run.screen === 'combat') {
      ui.drag = { index: hit.data, x, y, startX: x, startY: y, moved: false };
    }
  },
  pointerMove(x, y) {
    if (ui.drag) {
      ui.drag.x = x; ui.drag.y = y;
      if (Math.hypot(x - ui.drag.startX, y - ui.drag.startY) > 14) ui.drag.moved = true;
    }
  },
  pointerUp(x, y, hit) {
    if (ui.busy) return;
    if (ui.drag) {
      const drag = ui.drag;
      ui.drag = null;
      if (drag.moved) {
        const card = run.combat.hand[drag.index];
        if (card && y < 470) {
          let target = -1; let bestDist = Infinity;
          run.combat.enemies.forEach((enemy, i) => {
            if (enemy.hp <= 0) return;
            const pos = enemyPos(i, run.combat.enemies.filter((e) => e.hp > 0).length, enemy.boss);
            const dist = Math.abs(pos.x - x);
            if (dist < bestDist) { bestDist = dist; target = i; }
          });
          tryPlayCard(drag.index, target);
          return;
        }
        return;
      }
      clickCard(drag.index);
      return;
    }
    if (!hit) { ui.selected = null; return; }
    handleHit(hit);
  },
  key(code) {
    if (ui.busy) return;
    if (code === 'KeyM') { setMuted(!isMuted()); announce(isMuted() ? 'Sound off.' : 'Sound on.'); return; }
    if (ui.title && (code === 'Enter' || code === 'Space')) { ui.title = false; playSound('turn'); return; }
    if (code === 'KeyD') { ui.overlay = ui.overlay === 'deck' ? null : 'deck'; return; }
    if (code === 'Escape') { ui.overlay = null; ui.selected = null; ui.mode = null; return; }
    if (run.screen !== 'combat') return;
    if (/^Digit[1-9]$/.test(code)) {
      const index = Number(code.slice(5)) - 1;
      if (run.combat.hand[index]) clickCard(index);
    } else if (code === 'Enter' || code === 'Space') {
      if (ui.selected !== null && cardStats(run.combat.hand[ui.selected]).target !== 'enemy') {
        tryPlayCard(ui.selected);
      } else if (ui.selected === null) {
        ui.selected = null;
        applyEvents(endTurn(run));
        playSound('turn');
      }
    } else if (code === 'KeyE') {
      ui.selected = null;
      applyEvents(endTurn(run));
      playSound('turn');
    }
  },
};

function handleHit(hit) {
  playSound('click');
  switch (hit.id) {
    case 'start': ui.title = false; playSound('turn'); announce('Choose a glowing room on the map.'); break;
    case 'deck': ui.overlay = 'deck'; break;
    case 'closeOverlay': ui.overlay = null; break;
    case 'node': {
      const events = chooseNode(run, hit.data);
      ui.selected = null;
      applyEvents(events);
      announce(run.screen === 'combat' ? 'Combat! Play cards, watch the intents, end your turn.'
        : `You enter the ${run.map.nodes[hit.data].type}.`);
      break;
    }
    case 'enemy':
      if (ui.selected !== null) tryPlayCard(ui.selected, hit.data);
      break;
    case 'endTurn':
      ui.selected = null;
      applyEvents(endTurn(run));
      playSound('turn');
      break;
    case 'potion':
      if (run.screen === 'combat') applyEvents(usePotion(run, hit.data));
      break;
    case 'rewardCard': pickReward(run, hit.data); playSound('coin'); break;
    case 'skipReward': pickReward(run, -1); break;
    case 'restHeal': restHeal(run); playSound('heal'); break;
    case 'restUpgrade': ui.mode = 'upgrade'; break;
    case 'upgradeCard':
      if (restUpgrade(run, hit.data)) { ui.mode = null; playSound('coin'); }
      else playSound('error');
      break;
    case 'shopItem': {
      const item = run.shop.items[hit.data];
      if (item.kind === 'remove') { ui.mode = 'remove'; ui.removeIndex = hit.data; }
      else if (buyShopItem(run, hit.data)) playSound('coin');
      else playSound('error');
      break;
    }
    case 'removeCard':
      if (buyShopItem(run, ui.removeIndex, hit.data)) { ui.mode = null; playSound('coin'); }
      else playSound('error');
      break;
    case 'leaveShop': leaveShop(run); break;
    case 'eventChoice': chooseEvent(run, hit.data); break;
    case 'leaveEvent': leaveEvent(run); break;
    case 'claimTreasure': claimTreasure(run); playSound('coin'); break;
    case 'back': ui.mode = null; break;
    case 'newRun':
      run = createRun(seed + Math.floor(Math.random() * 100000) + 1);
      ui.selected = null; ui.mode = null; ui.overlay = null;
      announce('A new tide, a new tower. Choose a room.');
      break;
    default: break;
  }
}

attachInput(canvas, ui, app);
window.__brinebell = { get run() { return run; }, ui };

let firstFrame = true;
function frame(now) {
  ui.time = now;
  if (ui.shake > 0) ui.shake *= 0.82;
  if (ui.flashPlayer > 0) ui.flashPlayer -= 1;
  for (const key of Object.keys(ui.flash)) if (ui.flash[key] > 0) ui.flash[key] -= 1;
  ui.floaters = ui.floaters.filter((f) => now - f.born < 1150);
  render(ctx, run, ui);
  if (firstFrame) {
    firstFrame = false;
    if (shot) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
