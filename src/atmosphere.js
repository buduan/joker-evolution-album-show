/**
 * Concert Stadium Atmosphere Engine
 * Inspired by Joker Xue's "Evolution" (万兽之王) live stadium stage visual for 《意外》:
 * - Overhead curved stadium truss arc & warm golden / cool white spotlights
 * - Slow-swaying volumetric stage beams & delicate rising arena rays
 * - Distant glowing stage horizon & twinkling stadium audience light-stick sea
 * - Two-layer tumbling golden metallic confetti & floating stardust
 */

function createSeededRandom(seed = 20260520) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const CONFETTI_COLORS = [
  [255, 224, 138], // champagne gold
  [252, 194, 78],  // warm stage gold
  [245, 168, 66],  // amber gold
  [255, 244, 214], // bright warm white
  [214, 232, 255], // subtle silver-ice
];

const CROWD_COLORS = [
  [255, 198, 102], // warm amber stick
  [255, 234, 178], // champagne white
  [255, 126, 108], // warm coral-red
  [124, 224, 255], // stage ice-cyan
  [255, 176, 86],  // golden orange
];

const RIG_COLORS = [
  [124, 232, 255], // cyan
  [255, 206, 98],  // gold
  [255, 248, 232], // warm white
  [255, 136, 124], // warm coral
  [255, 184, 76],  // amber
  [184, 238, 255], // ice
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
    // Smooth entry near lamp head, realistic inverse-power attenuation down the beam
    const entry = Math.min(1, v / 0.06);
    const axial = entry * Math.pow(1 - v, 1.45);
    const halfW = 0.045 + 0.42 * v;

    for (let px = 0; px < w; px++) {
      const dx = (px / (w - 1) - 0.5) * 2; // -1 .. +1
      const norm = dx / halfW;
      // Soft Gaussian cross-section with zero hard geometric edge
      const transverse = Math.exp(-2.85 * norm * norm);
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

    // Pre-baked photo-realistic Gaussian volumetric beam sprites (zero hard polygon edges)
    this.goldBeamSprite = createVolumetricBeamSprite(255, 212, 110);
    this.coolBeamSprite = createVolumetricBeamSprite(196, 228, 255);

    // Background tumbling golden confetti & shimmering concert stardust (behind the album row)
    this.bgConfetti = Array.from({ length: 135 }, () => {
      const isDust = rand() < 0.44;
      return {
        nx: rand(),
        ny: rand(),
        size: isDust ? 1.0 + rand() * 1.5 : 2.2 + rand() * 3.2,
        aspect: isDust ? 1 : 0.42 + rand() * 0.35,
        isDust,
        speedY: isDust ? 7 + rand() * 12 : 15 + rand() * 25,
        driftAmp: 8 + rand() * 20,
        driftFreq: 0.4 + rand() * 0.9,
        phase: rand() * Math.PI * 2,
        rot: rand() * Math.PI * 2,
        rotSpeed: (rand() - 0.5) * 2.4,
        flipPhase: rand() * Math.PI * 2,
        flipSpeed: 1.6 + rand() * 3.4,
        baseAlpha: isDust ? 0.18 + rand() * 0.32 : 0.34 + rand() * 0.46,
        color: CONFETTI_COLORS[Math.floor(rand() * CONFETTI_COLORS.length)],
      };
    });

    // Sparse foreground golden confetti glints (drifting delicately in front)
    this.fgConfetti = Array.from({ length: 28 }, () => ({
      nx: rand(),
      ny: rand(),
      size: 2.5 + rand() * 3.6,
      aspect: 0.4 + rand() * 0.32,
      speedY: 20 + rand() * 26,
      driftAmp: 14 + rand() * 24,
      driftFreq: 0.45 + rand() * 0.85,
      phase: rand() * Math.PI * 2,
      rot: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 2.8,
      flipPhase: rand() * Math.PI * 2,
      flipSpeed: 2.0 + rand() * 3.6,
      baseAlpha: 0.36 + rand() * 0.44,
      color: CONFETTI_COLORS[Math.floor(rand() * 4)], // keep foreground strictly gold/champagne
    }));

    // Distant stadium audience light-stick sea along the bottom 18%
    this.crowdLights = Array.from({ length: 165 }, () => {
      // Natural stadium aisle gap subtly near center-right just like live shot
      let nx = rand();
      if (nx > 0.46 && nx < 0.62 && rand() < 0.52) {
        nx = rand() < 0.5 ? rand() * 0.46 : 0.62 + rand() * 0.38;
      }
      // Bias slightly denser toward bottom edge
      const depth = Math.pow(rand(), 0.72); // 0 = far/upper crowd, 1 = closer/lower edge
      return {
        nx,
        depth,
        radius: 0.85 + depth * 1.45,
        twinkleFreq: 0.7 + rand() * 2.1,
        twinklePhase: rand() * Math.PI * 2,
        baseAlpha: 0.13 + depth * 0.36,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
      };
    });

    // Overhead curved stadium truss LED pins
    this.rigPins = Array.from({ length: 42 }, (_, i) => {
      const t = i / 41;
      return {
        t,
        phase: rand() * Math.PI * 2,
        freq: 0.5 + rand() * 1.2,
        color: RIG_COLORS[i % RIG_COLORS.length],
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
    // Deep stadium night base
    if (intensity <= 0.005) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, viewW, viewH);
      return;
    }

    const eff = intensity * (1 - hoverDim * 0.24);

    // 1. Deep obsidian night sky gradient with subtle stage depth haze
    const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    bgGrad.addColorStop(0.0, '#020205');
    bgGrad.addColorStop(0.32, '#05060b');
    bgGrad.addColorStop(0.66, '#040509');
    bgGrad.addColorStop(1.0, '#020204');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 2. Iconic upper-right warm golden stadium spotlight burst & atmospheric haze
    const goldX = viewW * 0.64 + Math.sin(timeSec * 0.24) * viewW * 0.014;
    const goldY = viewH * 0.11;
    const goldPulse = 0.92 + 0.08 * Math.sin(timeSec * 0.7);
    const goldHaze = ctx.createRadialGradient(
      goldX,
      goldY,
      0,
      goldX,
      goldY,
      Math.max(viewW, viewH) * 0.52
    );
    goldHaze.addColorStop(0.0, `rgba(255, 224, 128, ${(0.22 * eff * goldPulse).toFixed(4)})`);
    goldHaze.addColorStop(0.16, `rgba(255, 186, 74, ${(0.11 * eff * goldPulse).toFixed(4)})`);
    goldHaze.addColorStop(0.45, `rgba(218, 134, 48, ${(0.036 * eff).toFixed(4)})`);
    goldHaze.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = goldHaze;
    ctx.fillRect(0, 0, viewW, viewH);

    // Secondary crisp warm-white spotlight burst slightly left of the golden sun
    const whiteX = viewW * 0.53;
    const whiteY = viewH * 0.135;
    const whiteHaze = ctx.createRadialGradient(
      whiteX,
      whiteY,
      0,
      whiteX,
      whiteY,
      Math.max(viewW, viewH) * 0.34
    );
    whiteHaze.addColorStop(0.0, `rgba(245, 250, 255, ${(0.16 * eff).toFixed(4)})`);
    whiteHaze.addColorStop(0.22, `rgba(180, 222, 255, ${(0.065 * eff).toFixed(4)})`);
    whiteHaze.addColorStop(0.6, `rgba(120, 175, 235, ${(0.018 * eff).toFixed(4)})`);
    whiteHaze.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = whiteHaze;
    ctx.fillRect(0, 0, viewW, viewH);

    // Cool left-wing stadium haze balance
    const leftX = viewW * 0.22;
    const leftY = viewH * 0.24;
    const leftHaze = ctx.createRadialGradient(
      leftX,
      leftY,
      0,
      leftX,
      leftY,
      Math.max(viewW, viewH) * 0.42
    );
    leftHaze.addColorStop(0.0, `rgba(150, 206, 255, ${(0.075 * eff).toFixed(4)})`);
    leftHaze.addColorStop(0.45, `rgba(98, 148, 212, ${(0.024 * eff).toFixed(4)})`);
    leftHaze.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = leftHaze;
    ctx.fillRect(0, 0, viewW, viewH);

    // 3. Soft sweeping overhead volumetric spotlight cones
    this._drawVolumetricBeams(ctx, viewW, viewH, timeSec, eff);

    // 4. Overhead curved stadium light rig & truss pin-lights
    this._drawOverheadRig(ctx, viewW, viewH, timeSec, eff);

    // 5. Lower stage horizon glow & crisscrossing distant stage laser hairlines
    this._drawStageFloorAndRays(ctx, viewW, viewH, timeSec, eff);

    // 6. Distant stadium audience light-stick sea along the bottom edge
    this._drawCrowdLightSea(ctx, viewW, viewH, timeSec, eff);

    ctx.restore();

    // 7. Background drifting golden confetti & floating stardust
    this._drawConfetti(ctx, this.bgConfetti, viewW, viewH, timeSec, eff, null);
  }

  /**
   * Draw sparse foreground golden confetti glints gliding in front of the stage.
   */
  drawForeground(ctx, viewW, viewH, timeSec, intensity, hoveredBounds = null) {
    if (intensity <= 0.005) return;
    this._drawConfetti(ctx, this.fgConfetti, viewW, viewH, timeSec, intensity, hoveredBounds);
  }

  _drawVolumetricBeams(ctx, viewW, viewH, timeSec, eff) {
    const beams = [
      {
        ox: viewW * 0.64,
        oy: viewH * 0.105,
        baseAngle: 0.14,
        sway: 0.032,
        speed: 0.28,
        width: viewW * 0.28,
        len: viewH * 0.92,
        sprite: this.goldBeamSprite,
        alpha: 0.19,
      },
      {
        ox: viewW * 0.53,
        oy: viewH * 0.128,
        baseAngle: -0.09,
        sway: 0.028,
        speed: 0.22,
        width: viewW * 0.24,
        len: viewH * 0.88,
        sprite: this.coolBeamSprite,
        alpha: 0.15,
      },
      {
        ox: viewW * 0.25,
        oy: viewH * 0.085,
        baseAngle: 0.20,
        sway: 0.034,
        speed: 0.19,
        width: viewW * 0.22,
        len: viewH * 0.84,
        sprite: this.coolBeamSprite,
        alpha: 0.11,
      },
      {
        ox: viewW * 0.82,
        oy: viewH * 0.095,
        baseAngle: -0.22,
        sway: 0.028,
        speed: 0.24,
        width: viewW * 0.21,
        len: viewH * 0.82,
        sprite: this.goldBeamSprite,
        alpha: 0.10,
      },
    ];

    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const tilt = b.baseAngle + Math.sin(timeSec * b.speed + i * 1.9) * b.sway;

      ctx.save();
      ctx.translate(b.ox, b.oy);
      ctx.rotate(tilt);
      ctx.globalAlpha = Math.min(1, b.alpha * eff);
      ctx.drawImage(b.sprite, -b.width * 0.5, -14, b.width, b.len);
      ctx.restore();
    }
  }

  _drawOverheadRig(ctx, viewW, viewH, timeSec, eff) {
    // Distant curved stadium roof light bar softly framing the top of the arena
    const arcYBase = viewH * 0.048;
    const arcCurve = viewH * 0.042;
    const leftX = viewW * 0.07;
    const rightX = viewW * 0.93;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, arcYBase + arcCurve);
    ctx.quadraticCurveTo(viewW * 0.5, arcYBase - arcCurve * 0.72, rightX, arcYBase + arcCurve * 0.45);
    const rigLineGrad = ctx.createLinearGradient(leftX, 0, rightX, 0);
    rigLineGrad.addColorStop(0.0, 'rgba(140, 215, 255, 0.0)');
    rigLineGrad.addColorStop(0.14, `rgba(140, 215, 255, ${(0.16 * eff).toFixed(3)})`);
    rigLineGrad.addColorStop(0.45, `rgba(255, 232, 178, ${(0.22 * eff).toFixed(3)})`);
    rigLineGrad.addColorStop(0.72, `rgba(255, 210, 118, ${(0.24 * eff).toFixed(3)})`);
    rigLineGrad.addColorStop(0.9, `rgba(130, 224, 255, ${(0.16 * eff).toFixed(3)})`);
    rigLineGrad.addColorStop(1.0, 'rgba(130, 224, 255, 0.0)');
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = rigLineGrad;
    ctx.stroke();

    // Individual tiny truss pin-lights along the quadratic curve
    const p0x = leftX;
    const p0y = arcYBase + arcCurve;
    const p1x = viewW * 0.5;
    const p1y = arcYBase - arcCurve * 0.72;
    const p2x = rightX;
    const p2y = arcYBase + arcCurve * 0.45;

    for (let i = 0; i < this.rigPins.length; i++) {
      const pin = this.rigPins[i];
      const t = pin.t;
      const omt = 1 - t;
      const x = omt * omt * p0x + 2 * omt * t * p1x + t * t * p2x;
      const y = omt * omt * p0y + 2 * omt * t * p1y + t * t * p2y;

      const edgeFade = Math.sin(t * Math.PI);
      const pulse = 0.74 + 0.26 * Math.sin(timeSec * pin.freq + pin.phase);
      const a = edgeFade * pulse * eff * (pin.bright ? 0.62 : 0.34);
      if (a <= 0.01) continue;

      const [r, g, b] = pin.color;
      const glowR = pin.bright ? 11 : 5.5;
      const gRad = ctx.createRadialGradient(x, y, 0, x, y, glowR);
      gRad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`);
      gRad.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, ${(a * 0.35).toFixed(3)})`);
      gRad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gRad;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp bright warm-gold & pearl spotlight cores with delicate concert lens starburst
    const heroSpots = [
      { x: viewW * 0.64, y: viewH * 0.105, r: 44, flare: 64, color: [255, 224, 118], alpha: 0.56 },
      { x: viewW * 0.53, y: viewH * 0.128, r: 30, flare: 42, color: [232, 246, 255], alpha: 0.40 },
      { x: viewW * 0.585, y: viewH * 0.132, r: 18, flare: 0, color: [255, 206, 98], alpha: 0.26 },
      { x: viewW * 0.695, y: viewH * 0.13, r: 16, flare: 0, color: [255, 198, 92], alpha: 0.24 },
    ];
    for (let i = 0; i < heroSpots.length; i++) {
      const s = heroSpots[i];
      const [r, g, b] = s.color;
      const gSpot = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      gSpot.addColorStop(0.0, `rgba(255, 255, 248, ${(s.alpha * eff).toFixed(3)})`);
      gSpot.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, ${(s.alpha * 0.56 * eff).toFixed(3)})`);
      gSpot.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, ${(s.alpha * 0.16 * eff).toFixed(3)})`);
      gSpot.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gSpot;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle 6-point optical starburst on the two main spotlights
      if (s.flare > 0) {
        ctx.save();
        ctx.translate(s.x, s.y);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI) / 3 + 0.18);
          const fGrad = ctx.createLinearGradient(-s.flare, 0, s.flare, 0);
          fGrad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0)`);
          fGrad.addColorStop(0.5, `rgba(255, 252, 240, ${(s.alpha * 0.42 * eff).toFixed(3)})`);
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
    // Distant glowing center-stage core anchored smoothly at the bottom horizon
    const stageX = viewW * 0.58;
    const stageY = viewH * 0.985;

    const floorGlow = ctx.createRadialGradient(
      stageX,
      stageY,
      0,
      stageX,
      stageY,
      viewW * 0.36
    );
    floorGlow.addColorStop(0.0, `rgba(255, 240, 200, ${(0.26 * eff).toFixed(4)})`);
    floorGlow.addColorStop(0.16, `rgba(255, 192, 102, ${(0.11 * eff).toFixed(4)})`);
    floorGlow.addColorStop(0.5, `rgba(116, 178, 245, ${(0.03 * eff).toFixed(4)})`);
    floorGlow.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, viewH * 0.52, viewW, viewH * 0.48);

    // Subtle rising concert laser/accent beams anchored seamlessly past bottom viewport edge
    const rays = [
      {
        x0: viewW * 0.56,
        y0: viewH * 1.02,
        x1: viewW * 0.39 + Math.sin(timeSec * 0.31) * 18,
        y1: viewH * 0.02,
        color: [110, 218, 255],
        alpha: 0.13,
        width: 2.0,
      },
      {
        x0: viewW * 0.66,
        y0: viewH * 1.02,
        x1: viewW * 0.61 + Math.cos(timeSec * 0.25) * 14,
        y1: viewH * 0.04,
        color: [165, 224, 255],
        alpha: 0.10,
        width: 1.6,
      },
      {
        x0: viewW * 0.59,
        y0: viewH * 1.02,
        x1: viewW * 0.78 + Math.sin(timeSec * 0.21 + 1.2) * 16,
        y1: viewH * 0.10,
        color: [255, 214, 134],
        alpha: 0.095,
        width: 2.2,
      },
    ];

    for (let i = 0; i < rays.length; i++) {
      const ray = rays[i];
      const [r, g, b] = ray.color;
      const rGrad = ctx.createLinearGradient(ray.x0, ray.y0, ray.x1, ray.y1);
      rGrad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${(ray.alpha * 1.1 * eff).toFixed(4)})`);
      rGrad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(ray.alpha * 0.55 * eff).toFixed(4)})`);
      rGrad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ray.x0, ray.y0);
      ctx.lineTo(ray.x1, ray.y1);
      ctx.lineWidth = ray.width;
      ctx.strokeStyle = rGrad;
      ctx.stroke();

      // Delicate atmospheric scatter around the thin ray
      ctx.lineWidth = ray.width * 5.5;
      ctx.globalAlpha = 0.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCrowdLightSea(ctx, viewW, viewH, timeSec, eff) {
    const seaTop = viewH * 0.81;
    const seaHeight = viewH - seaTop;

    for (let i = 0; i < this.crowdLights.length; i++) {
      const pt = this.crowdLights[i];
      const x = pt.nx * viewW;
      // Slight stadium bowl curve: edges rise gently higher than the center floor
      const wingLift = Math.pow((pt.nx - 0.5) * 2, 2) * seaHeight * 0.28;
      const y = seaTop + pt.depth * seaHeight - wingLift * (1 - pt.depth * 0.55);

      const twinkle = 0.62 + 0.38 * Math.sin(timeSec * pt.twinkleFreq + pt.twinklePhase);
      const alpha = pt.baseAlpha * twinkle * eff;
      if (alpha <= 0.01) continue;

      const [r, g, b] = pt.color;
      const glowR = pt.radius * 3.1;
      const gDot = ctx.createRadialGradient(x, y, 0, x, y, glowR);
      gDot.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${Math.min(0.85, alpha * 1.25).toFixed(3)})`);
      gDot.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.36).toFixed(3)})`);
      gDot.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.fillStyle = gDot;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();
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
      // Fade cleanly near extreme top/bottom wrap margins
      const edgeFade = Math.min(1, Math.max(0, y / (viewH * 0.08))) *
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
