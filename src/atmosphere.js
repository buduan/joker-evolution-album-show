/**
 * Concert Stadium Atmosphere Engine (Live Multi-Color Edition)
 * Faithfully channels the live stadium palette of Joker Xue's "Evolution" (万兽之王)
 * concert visual for 《意外》:
 * - Primary 5-color spectrum: 青蓝色 (Cyan), 橙黄色 (Amber-Gold), 粉色 (Rose-Pink),
 *   紫色 (Concert Violet), 白色 (Crisp Stage White)
 * - Overhead curved multi-color LED stadium canopy & starburst spotlights
 * - 5-color feathered Gaussian volumetric beams & crisscrossing concert lasers
 * - Vivid multi-color stadium audience light-stick sea & shimmering confetti rain
 */

function createSeededRandom(seed = 20260520) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 5-color concert spectrum: 青蓝 / 橙黄 / 粉 / 紫 / 白
const PALETTE = {
  cyan: [46, 224, 255],
  amber: [255, 184, 52],
  pink: [255, 92, 174],
  purple: [168, 86, 255],
  white: [248, 251, 255],
};

const CONFETTI_COLORS = [
  [255, 206, 86],  // 橙金主色
  [255, 176, 54],  // 暖橙黄
  [255, 246, 226], // 暖白高光
  [255, 128, 194], // 粉色反光
  [92, 232, 255],  // 青蓝反光
  [196, 138, 255], // 淡紫反光
];

const CROWD_COLORS = [
  [255, 182, 62],  // 橙黄荧光棒
  [255, 96, 176],  // 粉色荧光棒
  [54, 226, 255],  // 青蓝荧光棒
  [178, 98, 255],  // 紫色荧光棒
  [248, 250, 255], // 白色荧光棒
];

const RIG_COLORS = [
  PALETTE.cyan,
  PALETTE.purple,
  PALETTE.pink,
  PALETTE.amber,
  PALETTE.white,
  PALETTE.amber,
  PALETTE.pink,
  PALETTE.purple,
  PALETTE.cyan,
];

function createVolumetricBeamSprite(r, g, b) {
  const w = 160;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const sctx = c.getContext('2d');
  const img = sctx.createImageData(w, h);
  const data = img.data;

  for (let py = 0; py < h; py++) {
    const v = py / (h - 1);
    const entry = Math.min(1, v / 0.055);
    const axial = entry * Math.pow(1 - v, 1.42);
    const halfW = 0.045 + 0.42 * v;

    for (let px = 0; px < w; px++) {
      const dx = (px / (w - 1) - 0.5) * 2;
      const norm = dx / halfW;
      const transverse = Math.exp(-2.8 * norm * norm);
      const a = Math.max(0, Math.min(1, axial * transverse));
      const idx = (py * w + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(a * 255);
    }
  }
  sctx.putImageData(img, 0, 0);
  return c;
}

export class ConcertAtmosphere {
  constructor() {
    const rand = createSeededRandom(7170828);

    // Pre-baked 5-color Gaussian volumetric beam sprites (zero hard polygon edges)
    this.beamSprites = {
      amber: createVolumetricBeamSprite(...PALETTE.amber),
      cyan: createVolumetricBeamSprite(...PALETTE.cyan),
      pink: createVolumetricBeamSprite(...PALETTE.pink),
      purple: createVolumetricBeamSprite(...PALETTE.purple),
      white: createVolumetricBeamSprite(...PALETTE.white),
    };

    // Background tumbling metallic confetti & shimmering concert stardust
    this.bgConfetti = Array.from({ length: 155 }, () => {
      const isDust = rand() < 0.42;
      // Weight toward golden-amber & white flakes with vivid pink/cyan/purple glints
      const colorPick = rand();
      let color;
      if (colorPick < 0.34) color = CONFETTI_COLORS[0];
      else if (colorPick < 0.54) color = CONFETTI_COLORS[1];
      else if (colorPick < 0.70) color = CONFETTI_COLORS[2];
      else if (colorPick < 0.81) color = CONFETTI_COLORS[3];
      else if (colorPick < 0.91) color = CONFETTI_COLORS[4];
      else color = CONFETTI_COLORS[5];

      return {
        nx: rand(),
        ny: rand(),
        size: isDust ? 1.0 + rand() * 1.6 : 2.3 + rand() * 3.4,
        aspect: isDust ? 1 : 0.42 + rand() * 0.34,
        isDust,
        speedY: isDust ? 8 + rand() * 13 : 16 + rand() * 26,
        driftAmp: 9 + rand() * 20,
        driftFreq: 0.4 + rand() * 0.9,
        phase: rand() * Math.PI * 2,
        rot: rand() * Math.PI * 2,
        rotSpeed: (rand() - 0.5) * 2.6,
        flipPhase: rand() * Math.PI * 2,
        flipSpeed: 1.7 + rand() * 3.5,
        baseAlpha: isDust ? 0.20 + rand() * 0.34 : 0.36 + rand() * 0.48,
        color,
      };
    });

    // Sparse foreground sparkling confetti drifting in front of the stage
    this.fgConfetti = Array.from({ length: 30 }, () => {
      const pick = rand();
      const color =
        pick < 0.48
          ? CONFETTI_COLORS[0]
          : pick < 0.68
            ? CONFETTI_COLORS[2]
            : pick < 0.80
              ? CONFETTI_COLORS[3]
              : pick < 0.90
                ? CONFETTI_COLORS[4]
                : CONFETTI_COLORS[5];
      return {
        nx: rand(),
        ny: rand(),
        size: 2.5 + rand() * 3.6,
        aspect: 0.4 + rand() * 0.32,
        isDust: false,
        speedY: 20 + rand() * 26,
        driftAmp: 14 + rand() * 24,
        driftFreq: 0.45 + rand() * 0.85,
        phase: rand() * Math.PI * 2,
        rot: rand() * Math.PI * 2,
        rotSpeed: (rand() - 0.5) * 2.8,
        flipPhase: rand() * Math.PI * 2,
        flipSpeed: 2.0 + rand() * 3.6,
        baseAlpha: 0.38 + rand() * 0.44,
        color,
      };
    });

    // Vivid 5-color stadium audience light-stick sea along the bottom 20%
    this.crowdLights = Array.from({ length: 220 }, () => {
      let nx = rand();
      // Subtle stadium center-right aisle opening echoing the live arena layout
      if (nx > 0.47 && nx < 0.61 && rand() < 0.48) {
        nx = rand() < 0.5 ? rand() * 0.47 : 0.61 + rand() * 0.39;
      }
      const depth = Math.pow(rand(), 0.72);
      const isStick = depth > 0.32 && rand() < 0.42;
      return {
        nx,
        depth,
        isStick,
        stickTilt: (rand() - 0.5) * 0.48,
        radius: 0.95 + depth * 1.55,
        twinkleFreq: 0.8 + rand() * 2.2,
        twinklePhase: rand() * Math.PI * 2,
        baseAlpha: 0.16 + depth * 0.44,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
      };
    });

    // Overhead curved stadium truss multi-color LED pins
    this.rigPins = Array.from({ length: 56 }, (_, i) => {
      const t = i / 55;
      const colorIdx = Math.floor(t * (RIG_COLORS.length - 1));
      return {
        t,
        phase: rand() * Math.PI * 2,
        freq: 0.6 + rand() * 1.4,
        color: RIG_COLORS[colorIdx],
        bright: i % 5 === 0,
      };
    });
  }

  update(dt, viewH) {
    const updateList = (list) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.ny += (p.speedY * dt) / Math.max(viewH, 400);
        if (p.ny > 1.06) {
          p.ny = -0.06;
        }
        p.rot += p.rotSpeed * dt;
        p.flipPhase += p.flipSpeed * dt;
      }
    };
    updateList(this.bgConfetti);
    updateList(this.fgConfetti);
  }

  /**
   * Draw all background atmospheric layers (behind the floating album row).
   */
  drawBackground(ctx, viewW, viewH, timeSec, intensity, hoverDim = 0) {
    if (intensity <= 0.005) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, viewW, viewH);
      return;
    }

    const eff = intensity * (1 - hoverDim * 0.24);

    // 1. Deep dark stadium night sky base
    const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    bgGrad.addColorStop(0.0, '#020206');
    bgGrad.addColorStop(0.32, '#060610');
    bgGrad.addColorStop(0.68, '#05050d');
    bgGrad.addColorStop(1.0, '#020205');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 2. Five-color live stadium atmospheric haze clouds (青蓝 / 橙黄 / 粉 / 紫 / 白)
    const maxDim = Math.max(viewW, viewH);

    // 2a. Upper-right-center warm amber-gold spotlight haze (橙黄)
    const goldX = viewW * 0.66 + Math.sin(timeSec * 0.24) * viewW * 0.014;
    const goldY = viewH * 0.115;
    const goldPulse = 0.92 + 0.08 * Math.sin(timeSec * 0.72);
    this._drawHazeBlob(ctx, viewW, viewH, goldX, goldY, maxDim * 0.48, [
      [0.0, `rgba(255, 204, 76, ${(0.25 * eff * goldPulse).toFixed(4)})`],
      [0.2, `rgba(255, 146, 38, ${(0.12 * eff * goldPulse).toFixed(4)})`],
      [0.52, `rgba(220, 108, 28, ${(0.036 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);

    // 2b. Central stadium dreamy violet-purple mist behind & below the screen (紫色)
    const purpleX = viewW * 0.49 + Math.cos(timeSec * 0.19) * viewW * 0.018;
    const purpleY = viewH * 0.56;
    this._drawHazeBlob(ctx, viewW, viewH, purpleX, purpleY, maxDim * 0.46, [
      [0.0, `rgba(164, 76, 255, ${(0.17 * eff).toFixed(4)})`],
      [0.32, `rgba(132, 54, 232, ${(0.085 * eff).toFixed(4)})`],
      [0.68, `rgba(92, 36, 185, ${(0.024 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);

    // 2c. Upper-left-center & mid-left romantic rose-pink wash (粉色)
    const pinkX = viewW * 0.35 + Math.sin(timeSec * 0.22 + 1.1) * viewW * 0.015;
    const pinkY = viewH * 0.28;
    this._drawHazeBlob(ctx, viewW, viewH, pinkX, pinkY, maxDim * 0.42, [
      [0.0, `rgba(255, 86, 170, ${(0.145 * eff).toFixed(4)})`],
      [0.32, `rgba(235, 64, 150, ${(0.065 * eff).toFixed(4)})`],
      [0.68, `rgba(170, 44, 128, ${(0.018 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);

    // 2d. Left & right stadium wings cool cyan-blue haze (青蓝色)
    this._drawHazeBlob(ctx, viewW, viewH, viewW * 0.14, viewH * 0.44, maxDim * 0.40, [
      [0.0, `rgba(42, 218, 255, ${(0.15 * eff).toFixed(4)})`],
      [0.36, `rgba(30, 168, 235, ${(0.062 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);
    this._drawHazeBlob(ctx, viewW, viewH, viewW * 0.87, viewH * 0.48, maxDim * 0.38, [
      [0.0, `rgba(48, 212, 255, ${(0.125 * eff).toFixed(4)})`],
      [0.38, `rgba(96, 132, 255, ${(0.052 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);

    // 2e. Crisp overhead white spotlight haze (白色)
    this._drawHazeBlob(ctx, viewW, viewH, viewW * 0.54, viewH * 0.135, maxDim * 0.28, [
      [0.0, `rgba(255, 255, 255, ${(0.18 * eff).toFixed(4)})`],
      [0.25, `rgba(218, 240, 255, ${(0.072 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);

    // 3. Soft 5-color sweeping overhead Gaussian volumetric spotlight cones
    this._drawVolumetricBeams(ctx, viewW, viewH, timeSec, eff);

    // 4. Overhead curved multi-color LED stadium canopy & starburst lamps
    this._drawOverheadRig(ctx, viewW, viewH, timeSec, eff);

    // 5. Lower stage luminous horizon & crisscrossing colorful concert laser rays
    this._drawStageFloorAndRays(ctx, viewW, viewH, timeSec, eff);

    // 6. Vivid 5-color stadium audience light-stick sea along the bottom edge
    this._drawCrowdLightSea(ctx, viewW, viewH, timeSec, eff);

    ctx.restore();

    // 7. Background drifting shimmering confetti & stardust
    this._drawConfetti(ctx, this.bgConfetti, viewW, viewH, timeSec, eff, null);
  }

  /**
   * Draw sparse foreground shimmering confetti gliding delicately in front of the stage.
   */
  drawForeground(ctx, viewW, viewH, timeSec, intensity, hoveredBounds = null) {
    if (intensity <= 0.005) return;
    this._drawConfetti(ctx, this.fgConfetti, viewW, viewH, timeSec, intensity, hoveredBounds);
  }

  _drawHazeBlob(ctx, viewW, viewH, x, y, radius, stops) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    for (let i = 0; i < stops.length; i++) {
      g.addColorStop(stops[i][0], stops[i][1]);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  _drawVolumetricBeams(ctx, viewW, viewH, timeSec, eff) {
    const beams = [
      {
        ox: viewW * 0.18,
        oy: viewH * 0.088,
        baseAngle: 0.24,
        sway: 0.032,
        speed: 0.21,
        width: viewW * 0.23,
        len: viewH * 0.88,
        sprite: this.beamSprites.cyan,
        alpha: 0.16,
      },
      {
        ox: viewW * 0.34,
        oy: viewH * 0.105,
        baseAngle: 0.13,
        sway: 0.028,
        speed: 0.24,
        width: viewW * 0.23,
        len: viewH * 0.86,
        sprite: this.beamSprites.pink,
        alpha: 0.15,
      },
      {
        ox: viewW * 0.45,
        oy: viewH * 0.115,
        baseAngle: 0.04,
        sway: 0.03,
        speed: 0.19,
        width: viewW * 0.25,
        len: viewH * 0.90,
        sprite: this.beamSprites.purple,
        alpha: 0.17,
      },
      {
        ox: viewW * 0.54,
        oy: viewH * 0.128,
        baseAngle: -0.07,
        sway: 0.026,
        speed: 0.23,
        width: viewW * 0.22,
        len: viewH * 0.88,
        sprite: this.beamSprites.white,
        alpha: 0.15,
      },
      {
        ox: viewW * 0.66,
        oy: viewH * 0.108,
        baseAngle: 0.12,
        sway: 0.03,
        speed: 0.27,
        width: viewW * 0.28,
        len: viewH * 0.92,
        sprite: this.beamSprites.amber,
        alpha: 0.22,
      },
      {
        ox: viewW * 0.84,
        oy: viewH * 0.092,
        baseAngle: -0.23,
        sway: 0.03,
        speed: 0.22,
        width: viewW * 0.22,
        len: viewH * 0.86,
        sprite: this.beamSprites.cyan,
        alpha: 0.15,
      },
    ];

    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const tilt = b.baseAngle + Math.sin(timeSec * b.speed + i * 1.7) * b.sway;

      ctx.save();
      ctx.translate(b.ox, b.oy);
      ctx.rotate(tilt);
      ctx.globalAlpha = Math.min(1, b.alpha * eff);
      ctx.drawImage(b.sprite, -b.width * 0.5, -14, b.width, b.len);
      ctx.restore();
    }
  }

  _drawOverheadRig(ctx, viewW, viewH, timeSec, eff) {
    // Iconic curved multi-color stadium roof LED bar (青蓝 -> 紫 -> 粉 -> 橙黄 -> 白 -> 橙黄 -> 粉 -> 青蓝)
    const arcYBase = viewH * 0.05;
    const arcCurve = viewH * 0.044;
    const leftX = viewW * 0.05;
    const rightX = viewW * 0.95;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, arcYBase + arcCurve);
    ctx.quadraticCurveTo(viewW * 0.5, arcYBase - arcCurve * 0.74, rightX, arcYBase + arcCurve * 0.42);

    const rigGrad = ctx.createLinearGradient(leftX, 0, rightX, 0);
    rigGrad.addColorStop(0.0, 'rgba(46, 224, 255, 0.0)');
    rigGrad.addColorStop(0.10, `rgba(46, 224, 255, ${(0.52 * eff).toFixed(3)})`);
    rigGrad.addColorStop(0.24, `rgba(174, 88, 255, ${(0.54 * eff).toFixed(3)})`);
    rigGrad.addColorStop(0.38, `rgba(255, 94, 176, ${(0.58 * eff).toFixed(3)})`);
    rigGrad.addColorStop(0.52, `rgba(255, 252, 245, ${(0.56 * eff).toFixed(3)})`);
    rigGrad.addColorStop(0.66, `rgba(255, 186, 52, ${(0.64 * eff).toFixed(3)})`);
    rigGrad.addColorStop(0.80, `rgba(255, 96, 174, ${(0.54 * eff).toFixed(3)})`);
    rigGrad.addColorStop(0.92, `rgba(46, 224, 255, ${(0.52 * eff).toFixed(3)})`);
    rigGrad.addColorStop(1.0, 'rgba(46, 224, 255, 0.0)');

    // Soft outer neon haze along curved stadium roof rim
    ctx.lineWidth = 7.5;
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = rigGrad;
    ctx.stroke();

    // Crisp multi-color LED rim core
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 1.0;
    ctx.strokeStyle = rigGrad;
    ctx.stroke();

    // Individual multi-color LED truss pin-lights along the quadratic curve
    const p0x = leftX;
    const p0y = arcYBase + arcCurve;
    const p1x = viewW * 0.5;
    const p1y = arcYBase - arcCurve * 0.74;
    const p2x = rightX;
    const p2y = arcYBase + arcCurve * 0.42;

    for (let i = 0; i < this.rigPins.length; i++) {
      const pin = this.rigPins[i];
      const t = pin.t;
      const omt = 1 - t;
      const x = omt * omt * p0x + 2 * omt * t * p1x + t * t * p2x;
      const y = omt * omt * p0y + 2 * omt * t * p1y + t * t * p2y;

      const edgeFade = Math.sin(t * Math.PI);
      const pulse = 0.76 + 0.24 * Math.sin(timeSec * pin.freq + pin.phase);
      const a = edgeFade * pulse * eff * (pin.bright ? 0.85 : 0.48);
      if (a <= 0.01) continue;

      const [r, g, b] = pin.color;
      const glowR = pin.bright ? 15 : 7;
      const gRad = ctx.createRadialGradient(x, y, 0, x, y, glowR);
      gRad.addColorStop(0.0, `rgba(255, 255, 255, ${(a * 0.95).toFixed(3)})`);
      gRad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${(a * 0.75).toFixed(3)})`);
      gRad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gRad;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Overhead hero spotlights (橙黄主灯、纯白主灯 + 青蓝/粉/紫副灯) with subtle starburst flares
    const heroSpots = [
      { x: viewW * 0.66, y: viewH * 0.108, r: 48, flare: 72, color: PALETTE.amber, alpha: 0.66 },
      { x: viewW * 0.54, y: viewH * 0.128, r: 34, flare: 48, color: PALETTE.white, alpha: 0.48 },
      { x: viewW * 0.34, y: viewH * 0.106, r: 24, flare: 28, color: PALETTE.pink, alpha: 0.42 },
      { x: viewW * 0.45, y: viewH * 0.116, r: 24, flare: 0, color: PALETTE.purple, alpha: 0.38 },
      { x: viewW * 0.18, y: viewH * 0.09, r: 24, flare: 26, color: PALETTE.cyan, alpha: 0.40 },
      { x: viewW * 0.84, y: viewH * 0.094, r: 22, flare: 24, color: PALETTE.cyan, alpha: 0.36 },
      { x: viewW * 0.60, y: viewH * 0.132, r: 17, flare: 0, color: PALETTE.amber, alpha: 0.34 },
      { x: viewW * 0.72, y: viewH * 0.128, r: 16, flare: 0, color: PALETTE.pink, alpha: 0.30 },
    ];

    for (let i = 0; i < heroSpots.length; i++) {
      const s = heroSpots[i];
      const [r, g, b] = s.color;
      const gSpot = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      gSpot.addColorStop(0.0, `rgba(255, 255, 252, ${(s.alpha * eff).toFixed(3)})`);
      gSpot.addColorStop(0.24, `rgba(${r}, ${g}, ${b}, ${(s.alpha * 0.62 * eff).toFixed(3)})`);
      gSpot.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, ${(s.alpha * 0.18 * eff).toFixed(3)})`);
      gSpot.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gSpot;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.flare > 0) {
        ctx.save();
        ctx.translate(s.x, s.y);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI) / 3 + 0.18);
          const fGrad = ctx.createLinearGradient(-s.flare, 0, s.flare, 0);
          fGrad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0)`);
          fGrad.addColorStop(0.5, `rgba(255, 253, 246, ${(s.alpha * 0.46 * eff).toFixed(3)})`);
          fGrad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = fGrad;
          ctx.fillRect(-s.flare, -0.75, s.flare * 2, 1.5);
          ctx.restore();
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _drawStageFloorAndRays(ctx, viewW, viewH, timeSec, eff) {
    // Glowing white + amber center stage core anchored at bottom horizon + cyan/pink wing glows
    const stageX = viewW * 0.58;
    const stageY = viewH * 0.99;

    const floorGlow = ctx.createRadialGradient(stageX, stageY, 0, stageX, stageY, viewW * 0.36);
    floorGlow.addColorStop(0.0, `rgba(255, 250, 232, ${(0.34 * eff).toFixed(4)})`);
    floorGlow.addColorStop(0.14, `rgba(255, 184, 62, ${(0.16 * eff).toFixed(4)})`);
    floorGlow.addColorStop(0.42, `rgba(176, 86, 255, ${(0.065 * eff).toFixed(4)})`);
    floorGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, viewH * 0.52, viewW, viewH * 0.48);

    // Left stage cyan splash & right stage pink-violet bounce
    this._drawHazeBlob(ctx, viewW, viewH, viewW * 0.24, viewH * 0.97, viewW * 0.26, [
      [0.0, `rgba(46, 224, 255, ${(0.16 * eff).toFixed(4)})`],
      [0.45, `rgba(46, 224, 255, ${(0.045 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);
    this._drawHazeBlob(ctx, viewW, viewH, viewW * 0.80, viewH * 0.96, viewW * 0.26, [
      [0.0, `rgba(255, 92, 174, ${(0.13 * eff).toFixed(4)})`],
      [0.48, `rgba(164, 78, 255, ${(0.045 * eff).toFixed(4)})`],
      [1.0, 'rgba(0, 0, 0, 0)'],
    ]);

    // Iconic crisscrossing live stadium laser beams (青蓝 / 紫 / 粉 / 橙黄 / 白)
    const rays = [
      {
        x0: viewW * 0.56,
        y0: viewH * 1.03,
        x1: viewW * 0.38 + Math.sin(timeSec * 0.31) * 18,
        y1: viewH * 0.01,
        color: PALETTE.cyan,
        alpha: 0.22,
        width: 2.2,
      },
      {
        x0: viewW * 0.61,
        y0: viewH * 1.03,
        x1: viewW * 0.48 + Math.cos(timeSec * 0.27) * 16,
        y1: viewH * 0.02,
        color: PALETTE.purple,
        alpha: 0.20,
        width: 2.4,
      },
      {
        x0: viewW * 0.54,
        y0: viewH * 1.03,
        x1: viewW * 0.22 + Math.sin(timeSec * 0.22 + 0.7) * 20,
        y1: viewH * 0.08,
        color: PALETTE.pink,
        alpha: 0.16,
        width: 2.0,
      },
      {
        x0: viewW * 0.66,
        y0: viewH * 1.03,
        x1: viewW * 0.62 + Math.cos(timeSec * 0.24) * 14,
        y1: viewH * 0.03,
        color: PALETTE.white,
        alpha: 0.15,
        width: 1.6,
      },
      {
        x0: viewW * 0.59,
        y0: viewH * 1.03,
        x1: viewW * 0.80 + Math.sin(timeSec * 0.21 + 1.2) * 16,
        y1: viewH * 0.09,
        color: PALETTE.amber,
        alpha: 0.16,
        width: 2.2,
      },
    ];

    for (let i = 0; i < rays.length; i++) {
      const ray = rays[i];
      const [r, g, b] = ray.color;
      const rGrad = ctx.createLinearGradient(ray.x0, ray.y0, ray.x1, ray.y1);
      rGrad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${(ray.alpha * 1.15 * eff).toFixed(4)})`);
      rGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(ray.alpha * 0.58 * eff).toFixed(4)})`);
      rGrad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ray.x0, ray.y0);
      ctx.lineTo(ray.x1, ray.y1);
      ctx.lineWidth = ray.width;
      ctx.strokeStyle = rGrad;
      ctx.stroke();

      // Atmospheric scatter bloom around the beam
      ctx.lineWidth = ray.width * 6.0;
      ctx.globalAlpha = 0.24;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCrowdLightSea(ctx, viewW, viewH, timeSec, eff) {
    const seaTop = viewH * 0.79;
    const seaHeight = viewH - seaTop;

    for (let i = 0; i < this.crowdLights.length; i++) {
      const pt = this.crowdLights[i];
      const x = pt.nx * viewW;
      const wingLift = Math.pow((pt.nx - 0.5) * 2, 2) * seaHeight * 0.30;
      const y = seaTop + pt.depth * seaHeight - wingLift * (1 - pt.depth * 0.55);

      const twinkle = 0.62 + 0.38 * Math.sin(timeSec * pt.twinkleFreq + pt.twinklePhase);
      const alpha = pt.baseAlpha * twinkle * eff;
      if (alpha <= 0.01) continue;

      const [r, g, b] = pt.color;
      const glowR = pt.radius * 3.3;
      const gDot = ctx.createRadialGradient(x, y, 0, x, y, glowR);
      gDot.addColorStop(0.0, `rgba(255, 255, 255, ${Math.min(0.75, alpha * 0.9).toFixed(3)})`);
      gDot.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${Math.min(0.9, alpha * 1.15).toFixed(3)})`);
      gDot.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.fillStyle = gDot;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing handheld light-stick silhouette in the closer crowd rows
      if (pt.isStick) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(pt.stickTilt + Math.sin(timeSec * 1.8 + pt.twinklePhase) * 0.14);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.8, alpha * 1.1).toFixed(3)})`;
        ctx.fillRect(-0.85, -pt.radius * 2.4, 1.7, pt.radius * 3.2);
        ctx.restore();
      }
    }
  }

  _drawConfetti(ctx, list, viewW, viewH, timeSec, eff, hoveredBounds) {
    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const x = p.nx * viewW + Math.sin(timeSec * p.driftFreq + p.phase) * p.driftAmp;
      const y = p.ny * viewH;

      // Softly fade foreground confetti if passing directly over a hovered square card
      let hoverFade = 1;
      if (hoveredBounds) {
        const dx = Math.abs(x - hoveredBounds.cx) - hoveredBounds.halfW * 0.85;
        const dy = Math.abs(y - hoveredBounds.cy) - hoveredBounds.halfH * 0.85;
        if (dx < 45 && dy < 45) {
          const dist = Math.max(0, Math.max(dx, dy));
          hoverFade = 0.15 + 0.85 * (dist / 45);
        }
      }

      const flip = Math.cos(p.flipPhase);
      const glint = 0.55 + 0.45 * Math.pow(Math.abs(flip), 3);
      const edgeFade =
        Math.min(1, Math.max(0, y / (viewH * 0.08))) *
        Math.min(1, Math.max(0, (viewH - y) / (viewH * 0.08)));

      const alpha = p.baseAlpha * glint * edgeFade * hoverFade * Math.min(eff, 1.35);
      if (alpha <= 0.015) continue;

      const [r, g, b] = p.color;
      if (p.isDust) {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rot);
        const hScaled = Math.max(0.55, p.size * p.aspect * Math.abs(flip));
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fillRect(-p.size * 0.5, -hScaled * 0.5, p.size, hScaled);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
