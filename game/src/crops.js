// How every crop looks at each of its four growth stages (sprout, young, mature, fruiting),
// drawn by hand in code with shading and highlights — never flat boxes. Every drawing is
// centred on (x, y), the soil surface under the plant, and grows upward from there. `s` is
// the plant's size in pixels; `t` is the scene time, for the gentle sway.

import { CROPS } from './config.js';

/** The crop definition for an id, or null. */
export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Growth stage of a plot: 0 sprout, 1 young, 2 mature, 3 fruiting (ready to harvest). */
export function growthStage(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.62) return 2;
  if (progress >= 0.28) return 1;
  return 0;
}

function sway(t, amount) {
  return Math.sin(t * 1.4) * amount;
}

/** One shaded leaf: a pointed ellipse with a pale midrib and a darker edge. */
function leaf(ctx, x, y, length, width, angle, colour, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const grad = ctx.createLinearGradient(0, -width / 2, 0, width / 2);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, -width / 2, length, 0);
  ctx.quadraticCurveTo(length * 0.5, width / 2, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(length * 0.12, 0);
  ctx.lineTo(length * 0.92, 0);
  ctx.stroke();
  ctx.restore();
}

/** A shaded round fruit with a highlight dot and a little stem. */
function fruit(ctx, x, y, r, colour, dark) {
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, colour);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.42, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

/** A stem: a slightly curved line, thicker at the base, in two greens. */
function stem(ctx, x, y, height, lean, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.4, y - height * 0.55, x + lean, y - height);
  ctx.stroke();
}

/** A sprout: two small pale leaves on a thin stem — the same for every crop, tinted by it. */
function drawSprout(ctx, x, y, s, t, leafColour) {
  const w = sway(t, s * 0.04);
  stem(ctx, x, y, s * 0.32, w, '#5da24a');
  leaf(ctx, x, y - s * 0.16, s * 0.22, s * 0.13, -0.7, leafColour, '#2c6e2a');
  leaf(ctx, x, y - s * 0.16, s * 0.22, s * 0.13, 0.7 + Math.PI, leafColour, '#2c6e2a');
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - s * 0.06, y - s * 0.3, s * 0.03, 0, Math.PI * 2);
  ctx.fill();
}

const DRAW = {
  strawberry(ctx, x, y, s, stage, t) {
    const w = sway(t, s * 0.05);
    if (stage === 0) { drawSprout(ctx, x, y, s, t, '#7cc46a'); return; }
    const h = stage === 1 ? s * 0.42 : s * 0.6;
    stem(ctx, x, y, h, w, '#3f8f3a');
    leaf(ctx, x, y - h * 0.35, s * 0.34, s * 0.22, -0.9, '#3f9e46', '#256b2e');
    leaf(ctx, x, y - h * 0.5, s * 0.36, s * 0.22, -0.2, '#4cb050', '#2b7a33');
    leaf(ctx, x, y - h * 0.35, s * 0.34, s * 0.22, 0.9, '#3f9e46', '#256b2e');
    if (stage === 1) {
      ctx.fillStyle = '#fff';
      for (const [dx, dy] of [[-s * 0.14, -h * 0.62], [s * 0.12, -h * 0.72], [0, -h * 0.55]]) {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, s * 0.05, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(x + dx, y + dy, s * 0.022, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff';
      }
      return;
    }
    if (stage === 3) {
      // Ripe red berries hanging low, with pale seeds dotted on them.
      for (const [dx, dy, r] of [[-s * 0.2, -h * 0.28, s * 0.13], [s * 0.18, -h * 0.2, s * 0.12], [0, -h * 0.12, s * 0.14]]) {
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.moveTo(x + dx, y + dy - r);
        ctx.quadraticCurveTo(x + dx + r, y + dy, x + dx, y + dy + r * 1.15);
        ctx.quadraticCurveTo(x + dx - r, y + dy, x + dx, y + dy - r);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(x + dx - r * 0.3, y + dy - r * 0.3, r * 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe8a3';
        for (const [sx, sy] of [[-0.4, 0.1], [0.35, 0.2], [0, 0.5]]) {
          ctx.beginPath(); ctx.arc(x + dx + sx * r, y + dy + sy * r, r * 0.09, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#2f9e44';
        ctx.beginPath(); ctx.moveTo(x + dx, y + dy - r); ctx.lineTo(x + dx - r * 0.3, y + dy - r * 0.55); ctx.lineTo(x + dx + r * 0.3, y + dy - r * 0.55); ctx.closePath(); ctx.fill();
      }
    }
  },
  carrot(ctx, x, y, s, stage, t) {
    const w = sway(t, s * 0.06);
    if (stage === 0) { drawSprout(ctx, x, y, s, t, '#6fbf5a'); return; }
    const h = stage === 1 ? s * 0.4 : s * 0.62;
    // Feathery tops: several thin fronds fanning out.
    ctx.strokeStyle = '#3d9b3f';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const lean of [-0.5, -0.25, 0, 0.25, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * s * 0.5, y - h * 0.6, x + lean * s * 0.7 + w, y - h);
      ctx.stroke();
    }
    if (stage >= 2) {
      // Orange shoulders poking out of the soil.
      const grad = ctx.createLinearGradient(x - s * 0.16, y - s * 0.1, x + s * 0.16, y);
      grad.addColorStop(0, '#ff922b');
      grad.addColorStop(1, '#e8590c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y - s * 0.04, s * 0.17, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(x - s * 0.06, y - s * 0.07, s * 0.05, s * 0.025, -0.4, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 3) {
      ctx.fillStyle = '#f76707';
      ctx.beginPath(); ctx.ellipse(x + s * 0.2, y - s * 0.03, s * 0.13, s * 0.07, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x - s * 0.22, y - s * 0.02, s * 0.11, s * 0.06, -0.2, 0, Math.PI * 2); ctx.fill();
    }
  },
  tomato(ctx, x, y, s, stage, t) {
    const w = sway(t, s * 0.05);
    if (stage === 0) { drawSprout(ctx, x, y, s, t, '#6fbf5a'); return; }
    const h = stage === 1 ? s * 0.45 : s * 0.68;
    stem(ctx, x, y, h, w, '#3d8b37');
    leaf(ctx, x, y - h * 0.3, s * 0.3, s * 0.2, -1.0, '#4aa845', '#2c6e2a');
    leaf(ctx, x, y - h * 0.55, s * 0.32, s * 0.2, -0.3, '#55b04e', '#2f7a2e');
    leaf(ctx, x, y - h * 0.3, s * 0.3, s * 0.2, 1.0, '#4aa845', '#2c6e2a');
    if (stage === 1) {
      ctx.fillStyle = '#ffd43b';
      for (const [dx, dy] of [[-s * 0.16, -h * 0.7], [s * 0.14, -h * 0.8]]) {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, s * 0.045, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    const ripe = stage === 3;
    for (const [dx, dy, r] of [[-s * 0.2, -h * 0.45, s * 0.13], [s * 0.18, -h * 0.62, s * 0.14], [0, -h * 0.3, s * 0.12]]) {
      fruit(ctx, x + dx, y + dy, r, ripe ? '#e03131' : '#74b816', ripe ? '#8f1d1d' : '#4c7a0e');
      ctx.fillStyle = '#2f7d32';
      ctx.beginPath(); ctx.moveTo(x + dx, y + dy - r * 0.9); ctx.lineTo(x + dx - r * 0.35, y + dy - r * 1.3); ctx.lineTo(x + dx + r * 0.35, y + dy - r * 1.3); ctx.closePath(); ctx.fill();
    }
  },
  corn(ctx, x, y, s, stage, t) {
    const w = sway(t, s * 0.07);
    if (stage === 0) { drawSprout(ctx, x, y, s, t, '#7cc46a'); return; }
    const h = stage === 1 ? s * 0.55 : stage === 2 ? s * 0.85 : s * 1.05;
    // Tall stalk with long arching blades.
    ctx.strokeStyle = '#4c9a3f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.5, x + w, y - h); ctx.stroke();
    for (const [dy, lean, len] of [[0.35, -1, 0.5], [0.55, 1, 0.55], [0.7, -0.8, 0.45], [0.85, 0.9, 0.4]]) {
      leaf(ctx, x + w * dy, y - h * dy, s * len, s * 0.13, lean * 1.1, '#5aa843', '#35702e');
    }
    if (stage >= 2) {
      // The cob, wrapped in husk with golden silk poking out.
      const cx = x + w + s * 0.12, cy = y - h * 0.45;
      const grad = ctx.createLinearGradient(cx - s * 0.12, cy, cx + s * 0.12, cy);
      grad.addColorStop(0, '#7cb342');
      grad.addColorStop(1, '#4c7a0e');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.12, s * 0.24, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e9c46a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + s * 0.05, cy - s * 0.24); ctx.quadraticCurveTo(cx + s * 0.16, cy - s * 0.38, cx + s * 0.1, cy - s * 0.42); ctx.stroke();
      if (stage === 3) {
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath(); ctx.ellipse(cx + s * 0.02, cy - s * 0.02, s * 0.08, s * 0.17, 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fab005';
        for (let i = 0; i < 3; i += 1) {
          ctx.beginPath(); ctx.arc(cx - s * 0.02 + i * s * 0.03, cy - s * 0.12 + i * s * 0.1, s * 0.02, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  },
  sunflower(ctx, x, y, s, stage, t) {
    const w = sway(t, s * 0.06);
    if (stage === 0) { drawSprout(ctx, x, y, s, t, '#7cc46a'); return; }
    const h = stage === 1 ? s * 0.55 : stage === 2 ? s * 0.9 : s * 1.1;
    stem(ctx, x, y, h, w, '#4c9a3f');
    leaf(ctx, x, y - h * 0.3, s * 0.34, s * 0.2, -0.9, '#5aa843', '#35702e');
    leaf(ctx, x, y - h * 0.55, s * 0.32, s * 0.2, 0.9, '#5aa843', '#35702e');
    if (stage === 1) return;
    const cx = x + w, cy = y - h;
    const petals = stage === 3 ? 14 : 9;
    const pr = stage === 3 ? s * 0.3 : s * 0.2;
    // Petals around the face, each shaded.
    for (let i = 0; i < petals; i += 1) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const grad = ctx.createLinearGradient(0, 0, pr, 0);
      grad.addColorStop(0, '#ffd43b');
      grad.addColorStop(1, '#f08c00');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(pr * 0.6, -pr * 0.28, pr, 0);
      ctx.quadraticCurveTo(pr * 0.6, pr * 0.28, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    // The dark face, dotted with seeds.
    const face = stage === 3 ? s * 0.17 : s * 0.13;
    const fgrad = ctx.createRadialGradient(cx - face * 0.3, cy - face * 0.3, face * 0.1, cx, cy, face);
    fgrad.addColorStop(0, '#7a4a21');
    fgrad.addColorStop(1, '#4a2c12');
    ctx.fillStyle = fgrad;
    ctx.beginPath(); ctx.arc(cx, cy, face, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d2408';
    for (let i = 0; i < 7; i += 1) {
      const a = i * 2.4;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * face * 0.5, cy + Math.sin(a) * face * 0.5, face * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  },
  pumpkin(ctx, x, y, s, stage, t) {
    const w = sway(t, s * 0.05);
    if (stage === 0) { drawSprout(ctx, x, y, s, t, '#7cc46a'); return; }
    const h = stage === 1 ? s * 0.4 : s * 0.6;
    stem(ctx, x, y, h, w, '#3d8b37');
    leaf(ctx, x, y - h * 0.3, s * 0.4, s * 0.26, -0.8, '#4aa845', '#2c6e2a');
    leaf(ctx, x, y - h * 0.5, s * 0.42, s * 0.26, 0.1, '#55b04e', '#2f7a2e');
    leaf(ctx, x, y - h * 0.3, s * 0.38, s * 0.24, 0.9, '#4aa845', '#2c6e2a');
    // A curling vine tendril.
    ctx.strokeStyle = '#6fbf5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w, y - h);
    ctx.quadraticCurveTo(x + w + s * 0.25, y - h - s * 0.15, x + w + s * 0.12, y - h - s * 0.28);
    ctx.stroke();
    if (stage === 1) {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.arc(x - s * 0.18, y - h * 0.7, s * 0.06, 0, Math.PI * 2); ctx.fill();
      return;
    }
    // The pumpkin itself, ribbed and shaded, sitting on the soil.
    const r = stage === 3 ? s * 0.34 : s * 0.22;
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.5, r * 0.15, x, y - r * 0.3, r * 1.1);
    grad.addColorStop(0, '#ffa94d');
    grad.addColorStop(0.6, '#e8590c');
    grad.addColorStop(1, '#a83c00');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.35, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,0,0.45)';
    ctx.lineWidth = 2;
    for (const dx of [-0.55, -0.2, 0.2, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * r, y - r * 1.05);
      ctx.quadraticCurveTo(x + dx * r * 1.35, y - r * 0.35, x + dx * r, y + r * 0.35);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.7, r * 0.16, r * 0.1, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(x - s * 0.03, y - r * 1.25, s * 0.06, s * 0.12);
  },
};

/** Draw a crop of `id` at growth `stage` (0-3), centred on (x, y) at size `s`. */
export function drawCrop(ctx, id, stage, x, y, s, t) {
  const draw = DRAW[id];
  if (draw) draw(ctx, x, y, s, stage, t);
}

/** A wilted plant: drooping brown stems, for a plot left dry too long. */
export function drawWilted(ctx, x, y, s, t) {
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const lean of [-0.4, 0, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * s * 0.4, y - s * 0.25, x + lean * s * 0.6, y - s * 0.12);
    ctx.stroke();
  }
  ctx.fillStyle = '#a9803e';
  ctx.beginPath(); ctx.ellipse(x - s * 0.2, y - s * 0.1, s * 0.14, s * 0.06, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + s * 0.22, y - s * 0.08, s * 0.12, s * 0.05, 0.4, 0, Math.PI * 2); ctx.fill();
}

/** A small fruit icon for HUD rows and the toolbar: the crop's fruit on a leaf. */
export function drawCropIcon(ctx, id, x, y, r) {
  const crop = cropById(id);
  if (!crop) return;
  leaf(ctx, x - r * 0.4, y + r * 0.2, r * 1.1, r * 0.6, -0.6, crop.leaf, '#256b2e');
  if (id === 'sunflower') {
    ctx.fillStyle = '#ffd43b';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.35, r * 0.16, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#5a3413';
    ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'pumpkin') {
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.9, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,0,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.7); ctx.quadraticCurveTo(x - r * 0.3, y, x, y + r * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.7); ctx.quadraticCurveTo(x + r * 0.3, y, x, y + r * 0.7); ctx.stroke();
  } else if (id === 'corn') {
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.55, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7cb342';
    ctx.beginPath(); ctx.ellipse(x - r * 0.5, y + r * 0.3, r * 0.4, r * 0.5, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.5, y + r * 0.3, r * 0.4, r * 0.5, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'carrot') {
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
    ctx.lineTo(x, y + r * 0.9);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.55, r * 0.5, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    fruit(ctx, x, y, r * 0.75, crop.colour, '#7a1f1f');
  }
}

/** A seed packet icon: a little paper packet with the crop's colour band. */
export function drawSeedPacket(ctx, id, x, y, w, h) {
  const crop = cropById(id);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fff8e7';
  ctx.strokeStyle = '#8a6d4b';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = crop ? crop.colour : '#999';
  ctx.fillRect(-w / 2, -h / 2, w, h * 0.3);
  ctx.fillStyle = '#3b2f23';
  ctx.font = `bold ${Math.max(7, h * 0.16)}px ${'system-ui, sans-serif'}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(crop ? crop.name.slice(0, 6) : '', 0, h * 0.22);
  if (crop) drawCropIcon(ctx, id, 0, h * 0.05, Math.min(w, h) * 0.2);
  ctx.restore();
}
