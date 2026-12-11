import { ConcertAtmosphere } from './atmosphere.js';

// ---------------------------------------------------------------------------
// Curated 12-piece square gallery catalog
// ---------------------------------------------------------------------------
const ARTWORKS = [
  { id: '01', title: '雾中孤碑 · Mist Monolith', src: '/artworks/01.jpg' },
  { id: '02', title: '倒置云界 · Cloud Horizon', src: '/artworks/02.jpg' },
  { id: '03', title: '朱砂斑马 · Vermilion Zebras', src: '/artworks/03.jpg' },
  { id: '04', title: '钴蓝雕像 · Cobalt Sculpture', src: '/artworks/04.jpg' },
  { id: '05', title: '玄石刻痕 · Obsidian Scratches', src: '/artworks/05.jpg' },
  { id: '06', title: '赤土浮雕 · Terracotta Relief', src: '/artworks/06.jpg' },
  { id: '07', title: '暮林独行 · Twilight Woods', src: '/artworks/07.jpg' },
  { id: '08', title: '象牙斜影 · Ivory Shadow', src: '/artworks/08.jpg' },
  { id: '09', title: '靛蓝夜雨 · Indigo Rain', src: '/artworks/09.jpg' },
  { id: '10', title: '琥珀日冕 · Amber Eclipse', src: '/artworks/10.jpg' },
  { id: '11', title: '黑沙冰浪 · Glacial Shore', src: '/artworks/11.jpg' },
  { id: '12', title: '绯红轻纱 · Carmine Organza', src: '/artworks/12.jpg' },
];

// ---------------------------------------------------------------------------
// Gallery parameters (tuned to match reference proportions & rim aesthetic)
// ---------------------------------------------------------------------------
const DEFAULTS = {
  atmosphere: 100,      // Concert stadium lighting, confetti & crowd sea intensity (%)
  tiltDeg: 56,          // Steep leftward perspective tilt around vertical axis
  overlapPercent: 16,   // Compact overlap onto the previous card
  rollDeg: 2.5,         // Subtle 2.5° overall Y-axis inclination
  baseSpeed: 52,        // Continuous leftward scroll speed (px/sec)
  hoverSpeed: 1.4,      // Near-zero crawl speed while hovering a card (px/sec)
  gapMultiplier: 1.0,   // Clean spacing multiplier around hovered card
  hoverScale: 1.04,     // Subtle prominence lift when hovered
  cornerRatio: 0.072,   // Rounded corner radius as fraction of square side
  focalRatio: 3.35,     // Local perspective focal distance multiplier
};

const config = { ...DEFAULTS };

// ---------------------------------------------------------------------------
// DOM references & offscreen card compositing layer
// ---------------------------------------------------------------------------
const canvas = document.getElementById('gallery-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

// Transparent offscreen layer so inter-card shadows clip cleanly via source-atop
// without ever smudging the glowing stadium spotlights behind the floating row.
const cardsLayer = document.createElement('canvas');
const cardsCtx = cardsLayer.getContext('2d');

const atmosphere = new ConcertAtmosphere();

const captionEl = document.getElementById('caption');
const captionIndexEl = document.getElementById('caption-index');
const captionTitleEl = document.getElementById('caption-title');

const controlsToggle = document.getElementById('controls-toggle');
const controlsPanel = document.getElementById('controls-panel');
const controlsReset = document.getElementById('controls-reset');
const ctrlAtmosphere = document.getElementById('ctrl-atmosphere');
const ctrlTilt = document.getElementById('ctrl-tilt');
const ctrlOverlap = document.getElementById('ctrl-overlap');
const ctrlRoll = document.getElementById('ctrl-roll');
const ctrlSpeed = document.getElementById('ctrl-speed');
const ctrlGap = document.getElementById('ctrl-gap');
const ctrlUpload = document.getElementById('ctrl-upload');
const valAtmosphere = document.getElementById('val-atmosphere');
const valTilt = document.getElementById('val-tilt');
const valOverlap = document.getElementById('val-overlap');
const valRoll = document.getElementById('val-roll');
const valSpeed = document.getElementById('val-speed');
const valGap = document.getElementById('val-gap');

// ---------------------------------------------------------------------------
// Viewport metrics & responsive square sizing
// ---------------------------------------------------------------------------
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let cardSize = 370;

function getStageCenterY() {
  return viewH * 0.485;
}

function updateViewport() {
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pxW = Math.round(viewW * dpr);
  const pxH = Math.round(viewH * dpr);

  canvas.width = pxW;
  canvas.height = pxH;
  canvas.style.width = `${viewW}px`;
  canvas.style.height = `${viewH}px`;

  cardsLayer.width = pxW;
  cardsLayer.height = pxH;

  // Square side scales gracefully with viewport height & width
  const byHeight = viewH * 0.425;
  const byWidth = viewW * 0.34;
  cardSize = Math.round(Math.max(210, Math.min(byHeight, byWidth, 410)));
}

window.addEventListener('resize', updateViewport);
updateViewport();

// ---------------------------------------------------------------------------
// Pre-scaled high-quality offscreen artwork buffers (sharp filtering when tilted)
// ---------------------------------------------------------------------------
const BUFFER_SIZE = 640;

function createOffscreenBuffer(img) {
  const buf = document.createElement('canvas');
  buf.width = BUFFER_SIZE;
  buf.height = BUFFER_SIZE;
  const bctx = buf.getContext('2d');
  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = 'high';

  // Center-crop any aspect ratio cleanly into a square
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const side = Math.min(iw, ih);
  const sx = (iw - side) / 2;
  const sy = (ih - side) / 2;
  bctx.drawImage(img, sx, sy, side, side, 0, 0, BUFFER_SIZE, BUFFER_SIZE);
  return buf;
}

function loadArtworkIntoCard(card, src) {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    card.buffer = createOffscreenBuffer(img);
    card.loaded = true;
  };
  img.src = src;
}

// Build card instances (12 distinct artworks in a seamless loop)
const cards = ARTWORKS.map((art, index) => {
  const card = {
    index,
    art: { ...art },
    buffer: null,
    loaded: false,
    baseX: 0,
    shiftX: 0,
    drawX: 0,
    currentTiltRad: (config.tiltDeg * Math.PI) / 180,
    currentRollRad: (config.rollDeg * Math.PI) / 180,
    currentScale: 1,
    hoverFactor: 0,
    // Latest screen-space bounding quad for exact pointer hit-testing
    hitQuad: null,
  };
  loadArtworkIntoCard(card, art.src);
  return card;
});

// ---------------------------------------------------------------------------
// Exact Local Perspective Projection & Rounded-Square Path Geometry
// ---------------------------------------------------------------------------
function projectLocal(u, v, size, theta, focal) {
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const denom = focal + u * size * sinT;
  const p = focal / denom;
  return {
    x: u * size * cosT * p,
    y: v * size * p,
    p,
  };
}

/**
 * Compute exact projected horizontal left/right extents and top/bottom half-heights
 * of a card of square side `size` tilted by `theta`.
 */
function getProjectedBounds(size, theta) {
  const focal = size * config.focalRatio;
  const left = projectLocal(-0.5, -0.5, size, theta, focal);
  const right = projectLocal(0.5, -0.5, size, theta, focal);
  return {
    leftX: left.x,            // negative
    rightX: right.x,          // positive
    width: right.x - left.x,
    leftHalfH: Math.abs(left.y),
    rightHalfH: Math.abs(right.y),
    focal,
  };
}

/**
 * Build a crisp Path2D of the perspective-projected rounded square centered at (0, 0)
 * in the card's local rolled coordinate space.
 */
function createProjectedRoundedRectPath(size, theta, cornerRatio, offsetX = 0) {
  const focal = size * config.focalRatio;
  const rn = Math.min(cornerRatio, 0.25);
  const path = new Path2D();

  // Fast path when facing nearly straight forward
  if (Math.abs(theta) < 0.003) {
    const half = size / 2;
    const r = size * rn;
    path.roundRect(-half + offsetX, -half, size, size, r);
    return path;
  }

  const cornerSegments = 14;
  const corners = [
    // Top-right corner (-PI/2 -> 0)
    { cu: 0.5 - rn, cv: -0.5 + rn, a0: -Math.PI / 2, a1: 0 },
    // Bottom-right corner (0 -> PI/2)
    { cu: 0.5 - rn, cv: 0.5 - rn, a0: 0, a1: Math.PI / 2 },
    // Bottom-left corner (PI/2 -> PI)
    { cu: -0.5 + rn, cv: 0.5 - rn, a0: Math.PI / 2, a1: Math.PI },
    // Top-left corner (PI -> 3PI/2)
    { cu: -0.5 + rn, cv: -0.5 + rn, a0: Math.PI, a1: Math.PI * 1.5 },
  ];

  let started = false;
  for (let c = 0; c < corners.length; c++) {
    const { cu, cv, a0, a1 } = corners[c];
    for (let s = 0; s <= cornerSegments; s++) {
      const ang = a0 + ((a1 - a0) * s) / cornerSegments;
      const u = cu + Math.cos(ang) * rn;
      const v = cv + Math.sin(ang) * rn;
      const pt = projectLocal(u, v, size, theta, focal);
      if (!started) {
        path.moveTo(pt.x + offsetX, pt.y);
        started = true;
      } else {
        path.lineTo(pt.x + offsetX, pt.y);
      }
    }
  }
  path.closePath();
  return path;
}

/**
 * Draw the square artwork texture mapped cleanly onto the perspective trapezoid
 * inside an active clip region.
 */
function drawPerspectiveTexture(context, buffer, size, theta) {
  if (Math.abs(theta) < 0.003) {
    context.drawImage(buffer, -size / 2, -size / 2, size, size);
    return;
  }

  const focal = size * config.focalRatio;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const srcW = buffer.width;
  const srcH = buffer.height;
  const strips = 56;

  for (let i = 0; i < strips; i++) {
    const u0 = -0.5 + i / strips;
    const u1 = -0.5 + (i + 1) / strips;
    const p0 = focal / (focal + u0 * size * sinT);
    const p1 = focal / (focal + u1 * size * sinT);

    const x0 = u0 * size * cosT * p0;
    const x1 = u1 * size * cosT * p1;
    // Slight vertical overdraw ensures zero gaps along slanted top/bottom edges inside clip
    const halfH = 0.5 * size * Math.max(p0, p1) + 1.2;

    const sx = (i / strips) * srcW;
    const sw = srcW / strips;
    // Slight horizontal overlap prevents subpixel vertical seam lines
    const dw = x1 - x0 + 0.95;

    context.drawImage(buffer, sx, 0, sw, srcH, x0, -halfH, dw, halfH * 2);
  }
}

/**
 * Compute world/screen-space 4 corner quad of a card for accurate hit-testing.
 */
function computeHitQuad(cx, cy, size, theta, rollRad, padPx = 0) {
  const b = getProjectedBounds(size, theta);
  const localCorners = [
    { x: b.leftX - padPx, y: -b.leftHalfH - padPx },
    { x: b.rightX + padPx, y: -b.rightHalfH - padPx },
    { x: b.rightX + padPx, y: b.rightHalfH + padPx },
    { x: b.leftX - padPx, y: b.leftHalfH + padPx },
  ];
  const cosR = Math.cos(rollRad);
  const sinR = Math.sin(rollRad);
  return localCorners.map((pt) => ({
    x: cx + pt.x * cosR - pt.y * sinR,
    y: cy + pt.x * sinR + pt.y * cosR,
  }));
}

function pointInConvexQuad(px, py, quad) {
  if (!quad) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    if (cross !== 0) {
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (sign !== s) return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Layout Spacing & Exact Symmetric Hover Parting
// ---------------------------------------------------------------------------
function getSpacingPx() {
  const tiltRad = (config.tiltDeg * Math.PI) / 180;
  const bounds = getProjectedBounds(cardSize, tiltRad);
  const overlap = config.overlapPercent / 100;
  return Math.max(60, bounds.width * (1 - overlap));
}

function wrapValue(value, span) {
  const half = span / 2;
  return (((value + half) % span) + span) % span - half;
}

/**
 * Compute exact leftward and rightward shifts for neighboring cards so that
 * when a card rotates straight-on (tilt = 0, roll = 0), BOTH its left and right
 * neighbors sit at an equal, clean black gap with zero overlap.
 */
function computeHoverPartingPx(dx) {
  const tiltRad = (config.tiltDeg * Math.PI) / 180;
  const rollRad = (config.rollDeg * Math.PI) / 180;
  const rest = getProjectedBounds(cardSize, tiltRad);

  // Account for slight horizontal expansion caused by the 2.5° vertical-axis roll
  const cosR = Math.cos(rollRad);
  const sinR = Math.abs(Math.sin(rollRad));
  const restRightExtent = rest.rightX * cosR + rest.rightHalfH * sinR;
  const restLeftExtent = Math.abs(rest.leftX) * cosR + rest.leftHalfH * sinR;

  const hoverHalfW = 0.5 * cardSize * config.hoverScale;
  const desiredGap = Math.max(20, cardSize * 0.088) * config.gapMultiplier;

  const pushLeft = Math.max(0, hoverHalfW + desiredGap + restRightExtent - dx);
  const pushRight = Math.max(0, hoverHalfW + desiredGap + restLeftExtent - dx);

  return { pushLeft, pushRight };
}

// ---------------------------------------------------------------------------
// Rendering a Single Skeuomorphic Canvas Card onto transparent offscreen layer
// ---------------------------------------------------------------------------
function drawCard(targetCtx, card, cy, leftNeighborHover, rightNeighborHover) {
  const size = cardSize * card.currentScale;
  const theta = card.currentTiltRad;
  const roll = card.currentRollRad;
  const h = card.hoverFactor; // 0 = tilted resting, 1 = flat hovered
  const bounds = getProjectedBounds(size, theta);

  // Skip cards fully outside horizontal viewport (with generous shadow margin)
  if (card.drawX + bounds.rightX < -120 || card.drawX + bounds.leftX > viewW + 120) {
    return;
  }

  const facePath = createProjectedRoundedRectPath(size, theta, config.cornerRatio, 0);

  targetCtx.save();
  targetCtx.translate(card.drawX, cy);
  targetCtx.rotate(roll);

  // -------------------------------------------------------------------------
  // 1. Inter-Card Soft Cast Shadow onto the previous (left) card ONLY
  //    Using source-atop on the transparent cardsLayer clips the drop shadow
  //    exclusively onto existing pixels of prior cards, leaving stadium beams
  //    and haze behind the floating card row completely pristine.
  // -------------------------------------------------------------------------
  const castShadowAlpha = (1 - h) * (1 - leftNeighborHover);
  if (castShadowAlpha > 0.01) {
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'source-atop';
    targetCtx.shadowColor = `rgba(0, 0, 0, ${(0.92 * castShadowAlpha).toFixed(3)})`;
    targetCtx.shadowBlur = Math.max(22, size * 0.095);
    targetCtx.shadowOffsetX = -Math.max(14, size * 0.056);
    targetCtx.shadowOffsetY = Math.max(3, size * 0.012);
    targetCtx.fillStyle = '#000000';
    targetCtx.fill(facePath);
    targetCtx.restore();
  }

  // -------------------------------------------------------------------------
  // 2. Clipped Artwork + Subtle Grey-White Surface Gradient + Corner-Only Light
  //    (No white border, no full-edge white glow — only top-left & bottom-left
  //     corners gently catch light and diffuse toward the center.)
  // -------------------------------------------------------------------------
  targetCtx.save();
  targetCtx.clip(facePath);

  // Dark backing while texture streams in
  targetCtx.fillStyle = '#111216';
  targetCtx.fillRect(bounds.leftX - 4, -bounds.leftHalfH - 4, bounds.width + 8, bounds.leftHalfH * 2 + 8);

  if (card.loaded && card.buffer) {
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.imageSmoothingQuality = 'high';
    drawPerspectiveTexture(targetCtx, card.buffer, size, theta);
  }

  // 2a. Subtle skeuomorphic grey-white surface gradient for tactile depth (restrained, no overall glare)
  const sheenStrength = 1 - h * 0.65;
  const surfaceSheen = targetCtx.createLinearGradient(
    bounds.leftX,
    -bounds.leftHalfH * 0.25,
    bounds.rightX,
    bounds.rightHalfH * 0.25
  );
  surfaceSheen.addColorStop(0.0, `rgba(238, 242, 248, ${(0.09 * sheenStrength).toFixed(3)})`);
  surfaceSheen.addColorStop(0.32, `rgba(220, 226, 234, ${(0.04 * sheenStrength).toFixed(3)})`);
  surfaceSheen.addColorStop(0.68, 'rgba(210, 216, 224, 0.0)');
  surfaceSheen.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  targetCtx.fillStyle = surfaceSheen;
  targetCtx.fillRect(bounds.leftX - 4, -bounds.leftHalfH - 4, bounds.width + 8, bounds.leftHalfH * 2 + 8);

  // 2b. Two-corner light + corner-diffused edge highlight (top-left & bottom-left)
  //     Brightest right on the two rounded corner apexes, diffusing smoothly toward
  //     the middle and fading completely to transparent before forming a full border.
  const cornerAlpha = 1 - h * 0.68;
  if (cornerAlpha > 0.01) {
    const rn = Math.min(config.cornerRatio, 0.25);
    const apexInset = rn * (1 - Math.SQRT1_2);
    const topLeftApex = projectLocal(-0.5 + apexInset, -0.5 + apexInset, size, theta, bounds.focal);
    const bottomLeftApex = projectLocal(-0.5 + apexInset, 0.5 - apexInset, size, theta, bounds.focal);

    const cornerDiffuseR = bounds.leftHalfH * 0.72;
    const cornerEdgeR = bounds.leftHalfH * 0.66;
    const leftCorners = [topLeftApex, bottomLeftApex];

    for (let c = 0; c < leftCorners.length; c++) {
      const { x: cxCorner, y: cyCorner } = leftCorners[c];

      // Soft atmospheric surface diffusion spreading from each corner toward the middle
      const diffuseGrad = targetCtx.createRadialGradient(
        cxCorner,
        cyCorner,
        0,
        cxCorner,
        cyCorner,
        cornerDiffuseR
      );
      diffuseGrad.addColorStop(0.0, `rgba(255, 255, 255, ${(0.24 * cornerAlpha).toFixed(3)})`);
      diffuseGrad.addColorStop(0.22, `rgba(242, 245, 250, ${(0.11 * cornerAlpha).toFixed(3)})`);
      diffuseGrad.addColorStop(0.54, `rgba(226, 232, 240, ${(0.03 * cornerAlpha).toFixed(3)})`);
      diffuseGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      targetCtx.fillStyle = diffuseGrad;
      targetCtx.fillRect(bounds.leftX - 4, -bounds.leftHalfH - 4, bounds.width + 8, bounds.leftHalfH * 2 + 8);

      // Corner-focused edge stroke: brightest right at the two rounded corner apexes,
      // tapering smoothly toward the middle and fading completely to 0 (no continuous border)
      const edgeGrad = targetCtx.createRadialGradient(
        cxCorner,
        cyCorner,
        0,
        cxCorner,
        cyCorner,
        cornerEdgeR
      );
      edgeGrad.addColorStop(0.0, `rgba(255, 255, 255, ${(0.96 * cornerAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(0.16, `rgba(252, 253, 255, ${(0.68 * cornerAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(0.38, `rgba(238, 242, 248, ${(0.24 * cornerAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(0.66, `rgba(224, 230, 240, ${(0.045 * cornerAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

      targetCtx.save();
      targetCtx.lineWidth = 3.0; // Clipped inside facePath => clean 1.5px inner chamfer highlight
      targetCtx.lineJoin = 'round';
      targetCtx.strokeStyle = edgeGrad;
      targetCtx.stroke(facePath);
      targetCtx.restore();
    }
  }

  // 2c. Right-side tucked ambient occlusion shadow (darkens gracefully behind next card)
  const occlusionAlpha = (1 - h) * (1 - rightNeighborHover);
  if (occlusionAlpha > 0.01) {
    const rightShade = targetCtx.createLinearGradient(
      bounds.leftX + bounds.width * 0.42,
      0,
      bounds.rightX,
      0
    );
    rightShade.addColorStop(0.0, 'rgba(0, 0, 0, 0.0)');
    rightShade.addColorStop(0.48, `rgba(0, 0, 0, ${(0.24 * occlusionAlpha).toFixed(3)})`);
    rightShade.addColorStop(0.82, `rgba(0, 0, 0, ${(0.56 * occlusionAlpha).toFixed(3)})`);
    rightShade.addColorStop(1.0, `rgba(0, 0, 0, ${(0.78 * occlusionAlpha).toFixed(3)})`);
    targetCtx.fillStyle = rightShade;
    targetCtx.fillRect(bounds.leftX - 4, -bounds.leftHalfH - 4, bounds.width + 8, bounds.leftHalfH * 2 + 8);
  }

  targetCtx.restore(); // end clip
  targetCtx.restore();
}

// ---------------------------------------------------------------------------
// Pointer Hit-Testing (Exact Reverse Painter's Order + Anti-Flicker Hysteresis)
// ---------------------------------------------------------------------------
let pointerX = -9999;
let pointerY = -9999;
let pointerInside = false;
let hoveredIndex = null;
let lockedIndex = null;

function updateHoverDetection(sortedCards) {
  if (lockedIndex !== null) {
    hoveredIndex = lockedIndex;
    return;
  }

  if (!pointerInside) {
    hoveredIndex = null;
    return;
  }

  // Test topmost (rightmost) cards first — exact reverse painter's order
  // If currently hovering a card, check it first with slight hysteresis padding
  // so rotating from tilted -> flat never drops hover or jitters.
  if (hoveredIndex !== null) {
    const curr = cards[hoveredIndex];
    const paddedQuad = computeHitQuad(
      curr.drawX,
      getStageCenterY(),
      cardSize * curr.currentScale,
      curr.currentTiltRad,
      curr.currentRollRad,
      8
    );
    if (pointInConvexQuad(pointerX, pointerY, paddedQuad)) {
      return;
    }
  }

  for (let i = sortedCards.length - 1; i >= 0; i--) {
    const c = sortedCards[i];
    if (pointInConvexQuad(pointerX, pointerY, c.hitQuad)) {
      hoveredIndex = c.index;
      return;
    }
  }

  hoveredIndex = null;
}

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const rect = canvas.getBoundingClientRect();
  pointerX = e.clientX - rect.left;
  pointerY = e.clientY - rect.top;
  pointerInside = true;
  lockedIndex = null;
});

canvas.addEventListener('pointerleave', () => {
  pointerInside = false;
  pointerX = -9999;
  pointerY = -9999;
  if (lockedIndex === null) {
    hoveredIndex = null;
  }
});

// Click/tap lock support (great for mobile touch or locking a card to admire)
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const cx = e.clientX - rect.left;
  const cy = e.clientY - rect.top;

  const sorted = [...cards].sort((a, b) => a.drawX - b.drawX);
  let hit = null;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (pointInConvexQuad(cx, cy, sorted[i].hitQuad)) {
      hit = sorted[i].index;
      break;
    }
  }

  if (hit !== null) {
    lockedIndex = lockedIndex === hit ? null : hit;
  } else {
    lockedIndex = null;
  }
});

// Subtle manual wheel glide support
let wheelImpulse = 0;
window.addEventListener(
  'wheel',
  (e) => {
    if (controlsPanel.contains(e.target)) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    wheelImpulse += delta * 0.42;
  },
  { passive: true }
);

// ---------------------------------------------------------------------------
// Minimal Collapsible Settings Drawer
// ---------------------------------------------------------------------------
function syncControlLabels() {
  ctrlAtmosphere.value = config.atmosphere;
  valAtmosphere.textContent = `${config.atmosphere}%`;

  ctrlTilt.value = config.tiltDeg;
  valTilt.textContent = `${config.tiltDeg}°`;

  ctrlOverlap.value = config.overlapPercent;
  valOverlap.textContent = `${config.overlapPercent}%`;

  ctrlRoll.value = config.rollDeg;
  valRoll.textContent = `${config.rollDeg.toFixed(1)}°`;

  ctrlSpeed.value = config.baseSpeed;
  valSpeed.textContent = `${Math.round(config.baseSpeed)}`;

  ctrlGap.value = config.gapMultiplier;
  valGap.textContent = `${config.gapMultiplier.toFixed(2)}×`;
}

controlsToggle.addEventListener('click', () => {
  const isOpen = !controlsPanel.hidden;
  controlsPanel.hidden = isOpen;
  controlsToggle.setAttribute('aria-expanded', String(!isOpen));
});

ctrlAtmosphere.addEventListener('input', () => {
  config.atmosphere = Number(ctrlAtmosphere.value);
  syncControlLabels();
});

ctrlTilt.addEventListener('input', () => {
  config.tiltDeg = Number(ctrlTilt.value);
  syncControlLabels();
});

ctrlOverlap.addEventListener('input', () => {
  config.overlapPercent = Number(ctrlOverlap.value);
  syncControlLabels();
});

ctrlRoll.addEventListener('input', () => {
  config.rollDeg = Number(ctrlRoll.value);
  syncControlLabels();
});

ctrlSpeed.addEventListener('input', () => {
  config.baseSpeed = Number(ctrlSpeed.value);
  syncControlLabels();
});

ctrlGap.addEventListener('input', () => {
  config.gapMultiplier = Number(ctrlGap.value);
  syncControlLabels();
});

controlsReset.addEventListener('click', () => {
  Object.assign(config, DEFAULTS);
  syncControlLabels();
});

ctrlUpload.addEventListener('change', (e) => {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  files.forEach((file, i) => {
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    for (let slot = i; slot < cards.length; slot += files.length) {
      const card = cards[slot];
      card.art = { id: String(slot + 1).padStart(2, '0'), title: cleanName, src: url };
      loadArtworkIntoCard(card, url);
    }
  });
});

syncControlLabels();

// ---------------------------------------------------------------------------
// Main Animation Loop (60–120fps Exponential Damping)
// ---------------------------------------------------------------------------
let scrollOffset = 0;
let currentSpeed = config.baseSpeed;
let hoverDimFactor = 0;
let lastCaptionIndex = null;
let lastTime = performance.now();
const startTime = lastTime;

// Seed initial positions so frame 1 is already settled with zero pop-in
{
  const dx0 = getSpacingPx();
  const trackLen0 = cards.length * dx0;
  const tiltRad0 = (config.tiltDeg * Math.PI) / 180;
  const rollRad0 = (config.rollDeg * Math.PI) / 180;
  const cy0 = getStageCenterY();
  cards.forEach((card, i) => {
    card.baseX = wrapValue(i * dx0 - scrollOffset, trackLen0);
    card.drawX = viewW / 2 + card.baseX;
    card.currentTiltRad = tiltRad0;
    card.currentRollRad = rollRad0;
    card.hitQuad = computeHitQuad(card.drawX, cy0, cardSize, tiltRad0, rollRad0);
  });
}

function render(now) {
  requestAnimationFrame(render);

  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const timeSec = (now - startTime) / 1000;

  const tiltRad = (config.tiltDeg * Math.PI) / 180;
  const rollRad = (config.rollDeg * Math.PI) / 180;
  const dx = getSpacingPx();
  const trackLength = cards.length * dx;
  const centerX = viewW / 2;
  const centerY = getStageCenterY();

  // 1. Update hover detection using cards sorted left-to-right (painter's order)
  const painterOrderPrev = [...cards].sort((a, b) => a.drawX - b.drawX);
  updateHoverDetection(painterOrderPrev);

  const isHovering = hoveredIndex !== null;
  canvas.classList.toggle('is-hovering', isHovering);

  // Update whisper-quiet caption
  if (hoveredIndex !== lastCaptionIndex) {
    lastCaptionIndex = hoveredIndex;
    if (hoveredIndex !== null) {
      const art = cards[hoveredIndex].art;
      captionIndexEl.textContent = art.id;
      captionTitleEl.textContent = art.title;
      captionEl.classList.add('is-visible');
    } else {
      captionEl.classList.remove('is-visible');
    }
  }

  // 2. Smoothly decelerate leftward scroll speed toward near-zero on hover
  const targetSpeed = isHovering ? config.hoverSpeed : config.baseSpeed;
  const speedDamp = 1 - Math.exp(-(isHovering ? 6.8 : 3.4) * dt);
  currentSpeed += (targetSpeed - currentSpeed) * speedDamp;

  const dimDamp = 1 - Math.exp(-4.5 * dt);
  hoverDimFactor += ((isHovering ? 1 : 0) - hoverDimFactor) * dimDamp;

  const wheelStep = wheelImpulse * (1 - Math.exp(-9 * dt));
  wheelImpulse -= wheelStep;

  scrollOffset += currentSpeed * dt + wheelStep;

  // Update drifting concert confetti particles
  atmosphere.update(dt, viewH);

  // 3. Compute wrapped base positions & exact hover parting offsets
  const prevBaseXs = cards.map((c) => c.baseX);
  for (let i = 0; i < cards.length; i++) {
    cards[i].baseX = wrapValue(i * dx - scrollOffset, trackLength);
  }

  let hoveredBaseX = 0;
  let parting = { pushLeft: 0, pushRight: 0 };
  if (isHovering) {
    hoveredBaseX = cards[hoveredIndex].baseX;
    parting = computeHoverPartingPx(dx);
  }

  // 4. Animate each card's shift, tilt, subtle Y-axis lean, scale, and hover factor
  const posDamp = 1 - Math.exp(-9.0 * dt);
  const rotDamp = 1 - Math.exp(-9.5 * dt);

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const wrapped = Math.abs(card.baseX - prevBaseXs[i]) > trackLength * 0.45;

    let targetShiftX = 0;
    let targetTilt = tiltRad;
    let targetRoll = rollRad;
    let targetScale = 1.0;
    let targetHover = 0.0;

    if (isHovering) {
      if (i === hoveredIndex) {
        targetShiftX = 0;
        targetTilt = 0;
        targetRoll = 0;
        targetScale = config.hoverScale;
        targetHover = 1.0;
      } else {
        // Signed circular offset from the hovered card
        let rel = card.baseX - hoveredBaseX;
        if (rel > trackLength / 2) rel -= trackLength;
        if (rel < -trackLength / 2) rel += trackLength;

        targetShiftX = rel < 0 ? -parting.pushLeft : parting.pushRight;
        targetTilt = tiltRad;
        targetRoll = rollRad;
        targetScale = 1.0;
        targetHover = 0.0;
      }
    }

    if (wrapped) {
      card.shiftX = targetShiftX;
      card.currentTiltRad = targetTilt;
      card.currentRollRad = targetRoll;
      card.currentScale = targetScale;
      card.hoverFactor = targetHover;
    } else {
      card.shiftX += (targetShiftX - card.shiftX) * posDamp;
      card.currentTiltRad += (targetTilt - card.currentTiltRad) * rotDamp;
      card.currentRollRad += (targetRoll - card.currentRollRad) * rotDamp;
      card.currentScale += (targetScale - card.currentScale) * posDamp;
      card.hoverFactor += (targetHover - card.hoverFactor) * rotDamp;
    }

    card.drawX = centerX + card.baseX + card.shiftX;
    card.hitQuad = computeHitQuad(
      card.drawX,
      centerY,
      cardSize * card.currentScale,
      card.currentTiltRad,
      card.currentRollRad
    );
  }

  // 5. Render Concert Stadium Atmosphere Background Layer
  const atmosphereIntensity = config.atmosphere / 100;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  atmosphere.drawBackground(ctx, viewW, viewH, timeSec, atmosphereIntensity, hoverDimFactor);

  // 6. Render Album Cards onto Transparent Offscreen Layer (clean source-atop shadows)
  cardsCtx.setTransform(1, 0, 0, 1, 0, 0);
  cardsCtx.clearRect(0, 0, cardsLayer.width, cardsLayer.height);
  cardsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const sorted = [...cards].sort((a, b) => a.drawX - b.drawX);

  const neighborHoverMap = new Map();
  for (let idx = 0; idx < sorted.length; idx++) {
    const leftC = idx > 0 ? sorted[idx - 1] : null;
    const rightC = idx < sorted.length - 1 ? sorted[idx + 1] : null;
    neighborHoverMap.set(sorted[idx].index, {
      leftHover: leftC ? leftC.hoverFactor : 0,
      rightHover: rightC ? rightC.hoverFactor : 0,
    });
  }

  let topCard = null;
  for (let idx = 0; idx < sorted.length; idx++) {
    const card = sorted[idx];
    if (card.hoverFactor > 0.02 && card.index === hoveredIndex) {
      topCard = card;
      continue;
    }
    const nb = neighborHoverMap.get(card.index);
    drawCard(cardsCtx, card, centerY, nb.leftHover, nb.rightHover);
  }

  if (topCard) {
    const nb = neighborHoverMap.get(topCard.index);
    drawCard(cardsCtx, topCard, centerY, nb.leftHover, nb.rightHover);
  }

  // Composite crisp floating album row onto concert stadium canvas
  ctx.drawImage(cardsLayer, 0, 0, viewW, viewH);

  // 7. Sparse Foreground Drifting Golden Confetti (softly avoids hovered card center)
  let hoveredBounds = null;
  if (topCard && topCard.hoverFactor > 0.15) {
    const half = 0.5 * cardSize * topCard.currentScale;
    hoveredBounds = { cx: topCard.drawX, cy: centerY, halfW: half, halfH: half };
  }
  atmosphere.drawForeground(ctx, viewW, viewH, timeSec, atmosphereIntensity, hoveredBounds);
}

requestAnimationFrame(render);
