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

export class ConcertAtmosphere {
  constructor() {
    const rand = createSeededRandom(7170828);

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

    // Dense overhead stadium truss multi-color LED beads with sparse accent halos
    const pinCount = 180;
    this.rigPins = Array.from({ length: pinCount }, (_, i) => {
      const t = i / (pinCount - 1);
      const colorIdx = Math.floor(t * (RIG_COLORS.length - 1));
      return {
        t,
        phase: rand() * Math.PI * 2,
        freq: 0.6 + rand() * 1.4,
        color: RIG_COLORS[colorIdx],
        bright: i % 26 === 13, // ~7 subtle accent halos across the full bar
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

    // 3. Overhead straight multi-color flowing LED stadium bar
    this._drawOverheadRig(ctx, viewW, viewH, timeSec, eff);

    // 4. Lower stage luminous horizon glow
    this._drawStageFloorAndRays(ctx, viewW, viewH, timeSec, eff);

    // 5. Vivid 5-color stadium audience light-stick sea along the bottom edge
    this._drawCrowdLightSea(ctx, viewW, viewH, timeSec, eff);

    ctx.restore();

    // 6. Background drifting shimmering confetti & stardust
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

  _drawOverheadRig(ctx, viewW, viewH, timeSec, eff) {
    // Straight horizontal concert truss LED bar across the top of the stage
    const rigY = viewH * 0.058;
    const leftX = viewW * 0.04;
    const rightX = viewW * 0.96;

    const sampleSpectrumColor = (tNorm) => {
      const stops = [
        PALETTE.cyan,
        PALETTE.purple,
        PALETTE.pink,
        PALETTE.white,
        PALETTE.amber,
        PALETTE.pink,
        PALETTE.purple,
        PALETTE.cyan,
      ];
      // Continuous horizontal spectrum flow along the bar
      const shifted = ((tNorm - timeSec * 0.09) % 1 + 1) % 1;
      const pos = shifted * (stops.length - 1);
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const c0 = stops[idx];
      const c1 = stops[Math.min(idx + 1, stops.length - 1)];
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * frac),
        Math.round(c0[1] + (c1[1] - c0[1]) * frac),
        Math.round(c0[2] + (c1[2] - c0[2]) * frac),
      ];
    };

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, rigY);
    ctx.lineTo(rightX, rigY);

    const rigGrad = ctx.createLinearGradient(leftX, 0, rightX, 0);
    const gradSteps = 16;
    for (let s = 0; s <= gradSteps; s++) {
      const t = s / gradSteps;
      const edgeFade = Math.pow(Math.sin(t * Math.PI), 0.75);
      const [r, g, b] = sampleSpectrumColor(t);
      const alpha = Math.min(0.9, 0.56 * edgeFade * eff);
      rigGrad.addColorStop(t, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
    }

    // Soft outer neon haze along straight overhead truss bar
    ctx.lineWidth = 6.0;
    ctx.globalAlpha = 0.20;
    ctx.strokeStyle = rigGrad;
    ctx.stroke();

    // Crisp multi-color straight LED bar core
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = rigGrad;
    ctx.stroke();

    // Dense multi-color LED beads riding the horizontally flowing spectrum
    for (let i = 0; i < this.rigPins.length; i++) {
      const pin = this.rigPins[i];
      const t = pin.t;
      const x = leftX + (rightX - leftX) * t;
      const y = rigY;

      const edgeFade = Math.pow(Math.sin(t * Math.PI), 0.7);
      const pulse = 0.80 + 0.20 * Math.sin(timeSec * pin.freq + pin.phase);
      const a = edgeFade * pulse * eff * (pin.bright ? 0.82 : 0.62);
      if (a <= 0.01) continue;

      const [r, g, b] = sampleSpectrumColor(t);

      // Subtle smaller accent halo on sparse bright nodes (~7 across the full bar)
      if (pin.bright) {
        const haloR = 10.5;
        const gHalo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
        gHalo.addColorStop(0.0, `rgba(255, 255, 255, ${(a * 0.92).toFixed(3)})`);
        gHalo.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${(a * 0.65).toFixed(3)})`);
        gHalo.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gHalo;
        ctx.beginPath();
        ctx.arc(x, y, haloR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Tight, crisp individual LED bead glow
        const beadR = 3.4;
        const gBead = ctx.createRadialGradient(x, y, 0, x, y, beadR);
        gBead.addColorStop(0.0, `rgba(255, 255, 255, ${(a * 0.95).toFixed(3)})`);
        gBead.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, ${(a * 0.72).toFixed(3)})`);
        gBead.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gBead;
        ctx.beginPath();
        ctx.arc(x, y, beadR, 0, Math.PI * 2);
        ctx.fill();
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
