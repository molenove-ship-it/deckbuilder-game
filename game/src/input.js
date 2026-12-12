// Pointer + keyboard input. Hitboxes come from render.js (ui.hits);
// the topmost (last drawn) hit wins.
export function hitAt(ui, x, y) {
  for (let i = ui.hits.length - 1; i >= 0; i -= 1) {
    const hit = ui.hits[i];
    if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit;
  }
  return null;
}

export function attachInput(canvas, ui, app) {
  const pos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = pos(event);
    const hit = hitAt(ui, x, y);
    ui.hoverId = hit ? hit.id : null;
    ui.hoverCard = hit && (hit.id === 'card' || hit.id === 'rewardCard'
      || hit.id === 'upgradeCard' || hit.id === 'removeCard') ? hit.data : null;
    ui.hoverRelic = hit && hit.id === 'relic' ? hit.data : null;
    ui.hoverPotion = hit && hit.id === 'potion' ? hit.data : null;
    canvas.style.cursor = hit ? 'pointer' : 'default';
    app.pointerMove(x, y, hit);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = pos(event);
    app.pointerDown(x, y, hitAt(ui, x, y));
  });
  canvas.addEventListener('pointerup', (event) => {
    const { x, y } = pos(event);
    app.pointerUp(x, y, hitAt(ui, x, y));
  });
  window.addEventListener('keydown', (event) => {
    if (['Enter', 'Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    app.key(event.code);
  });
}
