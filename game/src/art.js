// Procedural canvas art: drowned-bell-tower backdrop, the keeper, and a
// distinct silhouette for every enemy. No images, no fonts, no network.
import { COLORS, H, W } from './config.js';

const FLOOR_TINTS = ['#0e4a5c', '#0d5468', '#14586b', '#1a5a63', '#26586b', '#2e5268',
  '#3a4a63', '#463f5c', '#513652', '#5c2e4e', '#66283e', '#6e2430', '#571f2e'];

export function drawBackdrop(ctx, floor, time, platform = true) {
  const tint = FLOOR_TINTS[Math.min(floor, FLOOR_TINTS.length - 1)];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#081c2a');
  grad.addColorStop(0.55, tint);
  grad.addColorStop(1, '#07141f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // moon + halo
  ctx.fillStyle = 'rgba(232,244,238,0.16)';
  ctx.beginPath(); ctx.arc(1120, 108, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8f4ee';
  ctx.beginPath(); ctx.arc(1120, 108, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10283a';
  ctx.beginPath(); ctx.arc(1100, 94, 33, 0, Math.PI * 2); ctx.fill();
  // distant bell towers
  ctx.fillStyle = 'rgba(6,24,36,0.85)';
  for (const [x, h, w] of [[60, 300, 70], [210, 210, 52], [980, 250, 60], [1180, 330, 76], [560, 160, 44]]) {
    ctx.fillRect(x, 470 - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, 470 - h); ctx.lineTo(x + w / 2, 470 - h - 56); ctx.lineTo(x + w + 8, 470 - h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(232,182,76,0.9)';
    ctx.beginPath(); ctx.arc(x + w / 2, 470 - h + 34, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(6,24,36,0.85)';
  }
  // sea + animated wave lines
  ctx.fillStyle = 'rgba(10,46,61,0.9)';
  ctx.fillRect(0, 470, W, H - 470);
  ctx.strokeStyle = 'rgba(127,199,196,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 492 + row * 44 + Math.sin(x / 70 + time / 700 + row) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // stone platform the fight stands on
  if (!platform) return;
  ctx.fillStyle = '#16303e';
  ctx.beginPath(); ctx.ellipse(640, 492, 560, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(640, 492, 560, 44, 0, 0, Math.PI * 2); ctx.stroke();
}

function eyes(ctx, x, y, gap, r, color = '#10202b') {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x - gap, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + gap, y, r, 0, Math.PI * 2); ctx.fill();
}

export function drawKeeper(ctx, x, y, scale, time, flash) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time / 500) * 3);
  ctx.scale(scale, scale);
  // cloak
  ctx.fillStyle = flash ? '#ffffff' : '#b8433a';
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.quadraticCurveTo(46, -70, 40, 0);
  ctx.quadraticCurveTo(0, 12, -40, 0); ctx.quadraticCurveTo(-46, -70, 0, -118);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : '#8f2f28';
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.quadraticCurveTo(30, -66, 26, 0); ctx.lineTo(-6, 0);
  ctx.quadraticCurveTo(-12, -70, 0, -118); ctx.fill();
  // hood + face
  ctx.fillStyle = flash ? '#ffffff' : '#f2d3ac';
  ctx.beginPath(); ctx.arc(0, -104, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a241e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(0, -106, 23, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  eyes(ctx, 0, -104, 7, 2.6);
  ctx.strokeStyle = '#10202b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -94, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // brass bell in one hand, lantern in the other
  ctx.strokeStyle = '#f2d3ac'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -72); ctx.lineTo(52, -52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, -72); ctx.lineTo(-50, -46); ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.moveTo(52, -66); ctx.quadraticCurveTo(68, -58, 66, -38); ctx.lineTo(38, -38);
  ctx.quadraticCurveTo(36, -58, 52, -66); ctx.fill();
  ctx.beginPath(); ctx.arc(52, -34, 5, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(-50, -34, 2, -50, -34, 44);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(-50, -34, 44, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b57e2e'; ctx.lineWidth = 3;
  ctx.strokeRect(-60, -48, 20, 26);
  ctx.fillStyle = '#ffd678';
  ctx.fillRect(-56, -44, 12, 18);
  ctx.restore();
}

export function drawEnemyArt(ctx, enemy, x, y, scale, time, flash) {
  const bob = Math.sin(time / 600 + x) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  const body = flash ? '#ffffff' : enemy.color;
  const accent = flash ? '#ffffff' : enemy.accent;
  ctx.fillStyle = body;
  ctx.strokeStyle = body;
  ctx.lineCap = 'round';
  switch (enemy.shape) {
    case 'hound': {
      ctx.beginPath(); ctx.ellipse(0, -34, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-48, -58, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-74, -48, 20, 11, 0.25, 0, Math.PI * 2); ctx.fill(); // long snout
      ctx.beginPath(); ctx.ellipse(-58, -72, 9, 24, 0.5, 0, Math.PI * 2); ctx.fill(); // floppy ears
      ctx.beginPath(); ctx.ellipse(-34, -74, 9, 22, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 9;
      for (const lx of [-34, -12, 22, 42]) { ctx.beginPath(); ctx.moveTo(lx, -14); ctx.lineTo(lx, 4); ctx.stroke(); }
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(50, -44); ctx.quadraticCurveTo(78, -70, 70, -96); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 4;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath(); ctx.moveTo(-28 + i * 16, -60);
        ctx.quadraticCurveTo(-22 + i * 16, -82, -30 + i * 16, -96); ctx.stroke();
      }
      ctx.fillStyle = '#10202b';
      ctx.beginPath(); ctx.arc(-90, -52, 5, 0, Math.PI * 2); ctx.fill(); // nose
      eyes(ctx, -52, -60, 8, 3, '#e8b64c');
      break;
    }
    case 'eel': case 'serpent': {
      ctx.lineWidth = enemy.shape === 'serpent' ? 30 : 20;
      ctx.beginPath();
      for (let i = 0; i <= 10; i += 1) {
        const px = -70 + i * 14;
        const py = -30 + Math.sin(i / 1.6 + time / 400) * 22;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.arc(-78, -34, enemy.shape === 'serpent' ? 26 : 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(-96, -22); ctx.lineTo(-116, -14); ctx.lineTo(-94, -8); ctx.fill();
      eyes(ctx, -82, -40, 7, 3, '#10202b');
      break;
    }
    case 'brute': case 'matriarch': {
      ctx.beginPath(); ctx.ellipse(0, -62, 56, 64, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent;
      for (const [bx, by, br] of [[-34, -96, 13], [30, -110, 11], [44, -52, 14], [-46, -44, 10], [8, -128, 9]]) {
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.arc(bx, by, br * 0.45, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = accent;
      }
      ctx.lineWidth = 13; ctx.strokeStyle = body;
      ctx.beginPath(); ctx.moveTo(-48, -70); ctx.quadraticCurveTo(-82, -40, -70, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(48, -70); ctx.quadraticCurveTo(82, -40, 70, -8); ctx.stroke();
      eyes(ctx, 0, -84, 13, 4, '#e8b64c');
      if (enemy.shape === 'matriarch') {
        ctx.strokeStyle = accent; ctx.lineWidth = 5;
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath(); ctx.moveTo(i * 16, -124);
          ctx.quadraticCurveTo(i * 22, -160, i * 13, -182); ctx.stroke();
        }
      }
      break;
    }
    case 'wraith': {
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(-38, 0); ctx.quadraticCurveTo(-44, -90, 0, -128);
      ctx.quadraticCurveTo(44, -90, 38, 0);
      for (let i = 0; i < 4; i += 1) ctx.quadraticCurveTo(28 - i * 19, -18, 19 - i * 19, 0);
      ctx.fill();
      ctx.globalAlpha = 1;
      eyes(ctx, 0, -92, 12, 5, '#0a2e3d');
      ctx.fillStyle = '#0a2e3d';
      ctx.beginPath(); ctx.ellipse(0, -68, 8, 13, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'imp': {
      ctx.beginPath(); ctx.ellipse(0, -36, 34, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -82, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-20, -98); ctx.lineTo(-38, -126); ctx.lineTo(-6, -106); ctx.fill();
      ctx.beginPath(); ctx.moveTo(20, -98); ctx.lineTo(38, -126); ctx.lineTo(6, -106); ctx.fill();
      ctx.fillStyle = accent;
      for (const [bx, by] of [[-24, -44], [18, -58], [26, -24], [-12, -18]]) {
        ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
      }
      eyes(ctx, 0, -84, 9, 3.4);
      ctx.strokeStyle = '#10202b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -72, 9, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      break;
    }
    case 'bell': case 'cantor': {
      if (enemy.shape === 'cantor') {
        ctx.beginPath();
        ctx.moveTo(0, -96); ctx.quadraticCurveTo(58, -60, 50, 0);
        ctx.lineTo(-50, 0); ctx.quadraticCurveTo(-58, -60, 0, -96); ctx.fill();
        ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(-40, -64); ctx.quadraticCurveTo(-88, -90, -96, -128); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(40, -64); ctx.quadraticCurveTo(88, -90, 96, -128); ctx.stroke();
      }
      const by = enemy.shape === 'cantor' ? -132 : -72;
      const bs = enemy.shape === 'cantor' ? 0.95 : 1.25;
      ctx.save(); ctx.translate(0, by); ctx.scale(bs, bs);
      ctx.fillStyle = flash ? '#ffffff' : '#b57e2e';
      ctx.beginPath();
      ctx.moveTo(0, -58); ctx.quadraticCurveTo(40, -44, 38, 8); ctx.lineTo(48, 22);
      ctx.lineTo(-48, 22); ctx.lineTo(-38, 8); ctx.quadraticCurveTo(-40, -44, 0, -58); ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(-48, 14, 96, 8);
      ctx.beginPath(); ctx.arc(0, 34, 10, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -18, 14, 4.5, '#10202b');
      ctx.strokeStyle = '#10202b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 2, 12, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'urchin': {
      ctx.lineWidth = 6;
      for (let i = 0; i < 18; i += 1) {
        const a = (i / 18) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 26, -44 + Math.sin(a) * 26);
        ctx.lineTo(Math.cos(a) * 58, -44 + Math.sin(a) * 58);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, -44, 34, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -48, 11, 4, '#e8b64c');
      break;
    }
    case 'hooks': {
      ctx.lineWidth = 8;
      for (let i = -2; i <= 2; i += 1) {
        const hx = i * 30;
        ctx.beginPath(); ctx.moveTo(hx, -150); ctx.lineTo(hx, -52);
        ctx.arc(hx + 13, -52, 13, Math.PI, Math.PI * 0.1, true); ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(hx, -156, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = body;
      }
      ctx.beginPath(); ctx.ellipse(0, -30, 58, 30, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, -16, -34, 0, 4, '#f0c9f5');
      eyes(ctx, 18, -34, 0, 4, '#f0c9f5');
      break;
    }
    default: {
      ctx.beginPath(); ctx.ellipse(0, -50, 44, 54, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -70, 12, 4);
    }
  }
  ctx.restore();
}

export function drawCardArt(ctx, cardId, type, x, y, w, h) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, type === 'attack' ? '#7a3428' : type === 'power' ? '#4a3a72' : '#1d5a6e');
  grad.addColorStop(1, '#0a2e3d');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(127,199,196,0.5)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    for (let px = 0; px <= w; px += 8) {
      const py = y + h - 8 - row * 9 + Math.sin(px / 18 + row) * 2.5;
      if (px === 0) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  const glyph = { attack: '⚔', skill: '🛡', power: '✦' }[type] || '●';
  ctx.font = `${Math.round(h * 0.62)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(glyph, x + w / 2, y + h / 2 - 2);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.arc(x + w - 13, y + 12, 5, 0, Math.PI * 2); ctx.fill();
}
