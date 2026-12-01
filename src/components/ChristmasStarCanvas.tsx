import React, { useEffect, useRef } from 'react';
import { LightPattern, PaletteId, STAR_PALETTES } from '../types/starlight';

interface ChristmasStarCanvasProps {
  pattern: LightPattern;
  paletteId: PaletteId;
  speed: number;
  showSnow: boolean;
  isPaused: boolean;
  burstCounter: number;
  onStarBurst?: () => void;
}

interface Star {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  baseRadius: number;
  colorIndex: number;
  phase: number;
  twinkleSpeed: number;
  hasSpikes: boolean;
  layer: number; // 0 = far, 1 = mid, 2 = hero
}

interface TreeNode {
  rx: number; // offset from tree center normalized to treeHeight
  ry: number; // 0 (apex) to 1 (base)
  colorIndex: number;
  phase: number;
  isStarTop?: boolean;
  isTrunk?: boolean;
  tier: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  rotSpeed: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  color: string;
  alpha: number;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftPhase: number;
  driftAmp: number;
  alpha: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.replace('#', ''), 16);
  const b = parseInt(hexB.replace('#', ''), 16);
  const rA = (a >> 16) & 255;
  const gA = (a >> 8) & 255;
  const bA = a & 255;
  const rB = (b >> 16) & 255;
  const gB = (b >> 8) & 255;
  const bB = b & 255;
  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const bl = Math.round(bA + (bB - bA) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function createTreeConstellation(): TreeNode[] {
  const nodes: TreeNode[] = [];
  // Apex Star of Bethlehem
  nodes.push({ rx: 0, ry: 0, colorIndex: 2, phase: 0, isStarTop: true, tier: 0 });

  // 6 tiered evergreen boughs with multi-colored ornament stars
  const tiers = [
    { ry: 0.13, halfWidth: 0.08, count: 3 },
    { ry: 0.27, halfWidth: 0.16, count: 5 },
    { ry: 0.42, halfWidth: 0.24, count: 7 },
    { ry: 0.58, halfWidth: 0.32, count: 9 },
    { ry: 0.74, halfWidth: 0.40, count: 11 },
    { ry: 0.88, halfWidth: 0.46, count: 13 },
  ];

  let nodeIdx = 1;
  tiers.forEach((tier, tierIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const frac = tier.count === 1 ? 0.5 : i / (tier.count - 1);
      const rx = (frac - 0.5) * 2 * tier.halfWidth;
      // Subtle garland sag in the middle of each tier
      const sag = Math.sin(frac * Math.PI) * 0.025;
      nodes.push({
        rx,
        ry: tier.ry + sag,
        colorIndex: (nodeIdx + tierIdx) % 6,
        phase: nodeIdx * 0.65,
        tier: tierIdx + 1,
      });
      nodeIdx++;
    }
  });

  // Warm golden-amber trunk stars
  nodes.push({ rx: -0.04, ry: 0.96, colorIndex: 2, phase: 1.2, isTrunk: true, tier: 7 });
  nodes.push({ rx: 0.04, ry: 0.96, colorIndex: 2, phase: 2.1, isTrunk: true, tier: 7 });
  nodes.push({ rx: -0.04, ry: 1.03, colorIndex: 0, phase: 3.0, isTrunk: true, tier: 8 });
  nodes.push({ rx: 0.04, ry: 1.03, colorIndex: 1, phase: 3.9, isTrunk: true, tier: 8 });

  return nodes;
}

export const ChristmasStarCanvas: React.FC<ChristmasStarCanvasProps> = ({
  pattern,
  paletteId,
  speed,
  showSnow,
  isPaused,
  burstCounter,
  onStarBurst,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef({ pattern, paletteId, speed, showSnow, isPaused });
  const burstQueueRef = useRef(0);
  const onStarBurstRef = useRef(onStarBurst);

  useEffect(() => {
    configRef.current = { pattern, paletteId, speed, showSnow, isPaused };
  }, [pattern, paletteId, speed, showSnow, isPaused]);

  useEffect(() => {
    onStarBurstRef.current = onStarBurst;
  }, [onStarBurst]);

  useEffect(() => {
    if (burstCounter > 0) {
      burstQueueRef.current += 1;
    }
  }, [burstCounter]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Generate layered starfield
    const stars: Star[] = [];
    const totalStars = 210;
    for (let i = 0; i < totalStars; i++) {
      const layer = i < 110 ? 0 : i < 180 ? 1 : 2;
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.87,
        baseRadius:
          layer === 0
            ? 0.7 + Math.random() * 1.0
            : layer === 1
              ? 1.5 + Math.random() * 1.5
              : 2.6 + Math.random() * 2.2,
        colorIndex: i % 6,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.8 + Math.random() * 2.2,
        hasSpikes: layer >= 1 && Math.random() > 0.35,
        layer,
      });
    }

    const treeNodes = createTreeConstellation();

    // Generate snowflakes
    const snowflakes: Snowflake[] = [];
    for (let i = 0; i < 115; i++) {
      snowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.9 + Math.random() * 2.4,
        speedY: 16 + Math.random() * 34,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 12 + Math.random() * 22,
        alpha: 0.2 + Math.random() * 0.55,
      });
    }

    const bursts: BurstParticle[] = [];
    const shootingStars: ShootingStar[] = [];
    const pointer = { x: -1000, y: -1000, active: false };

    const spawnBurst = (cx: number, cy: number, count = 20) => {
      const palette = STAR_PALETTES[configRef.current.paletteId];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const velocity = 45 + Math.random() * 145;
        bursts.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          radius: 1.8 + Math.random() * 2.8,
          color: palette.colors[i % palette.colors.length],
          alpha: 1,
          decay: 0.45 + Math.random() * 0.45,
          rotation: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 3,
        });
      }
    };

    const spawnShootingStar = () => {
      const palette = STAR_PALETTES[configRef.current.paletteId];
      const startX = width * (0.15 + Math.random() * 0.7);
      const startY = height * (0.04 + Math.random() * 0.25);
      const dir = Math.random() > 0.5 ? 1 : -1;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: dir * (280 + Math.random() * 180),
        vy: 120 + Math.random() * 110,
        length: 75 + Math.random() * 65,
        color: palette.colors[Math.floor(Math.random() * palette.colors.length)],
        alpha: 1,
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;

      if (Math.random() > 0.65 && !configRef.current.isPaused) {
        const palette = STAR_PALETTES[configRef.current.paletteId];
        bursts.push({
          x: pointer.x + (Math.random() - 0.5) * 10,
          y: pointer.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 18,
          vy: 12 + Math.random() * 18,
          radius: 1.1 + Math.random() * 1.4,
          color: palette.colors[Math.floor(Math.random() * palette.colors.length)],
          alpha: 0.85,
          decay: 1.1,
          rotation: Math.random() * Math.PI,
          rotSpeed: 1.5,
        });
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      spawnBurst(cx, cy, 22);
      onStarBurstRef.current?.();
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointerdown', handlePointerDown);

    const drawStarShape = (
      x: number,
      y: number,
      radius: number,
      color: string,
      intensity: number,
      hasSpikes: boolean,
      eightPoint = false,
      rotation = 0
    ) => {
      const clamped = Math.max(0.08, Math.min(1.4, intensity));
      const glowRadius = radius * (eightPoint ? 7.5 : 4.8) * (0.75 + clamped * 0.35);

      const grad = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
      grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, 0.7 * clamped)})`);
      grad.addColorStop(0.22, hexToRgba(color, Math.min(0.75, 0.55 * clamped)));
      grad.addColorStop(0.55, hexToRgba(color, Math.min(0.28, 0.18 * clamped)));
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      if (hasSpikes && clamped > 0.35) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        const spikeLen = radius * (eightPoint ? 4.6 : 2.9) * clamped;
        const spikeWidth = Math.max(0.7, radius * 0.34);

        const drawCross = (len: number, w: number, alpha: number) => {
          ctx.fillStyle = hexToRgba(color, alpha);
          ctx.beginPath();
          ctx.moveTo(0, -len);
          ctx.quadraticCurveTo(w * 0.35, -w * 0.35, len, 0);
          ctx.quadraticCurveTo(w * 0.35, w * 0.35, 0, len);
          ctx.quadraticCurveTo(-w * 0.35, w * 0.35, -len, 0);
          ctx.quadraticCurveTo(-w * 0.35, -w * 0.35, 0, -len);
          ctx.fill();
        };

        drawCross(spikeLen, spikeWidth, Math.min(0.9, 0.7 * clamped));
        if (eightPoint) {
          ctx.rotate(Math.PI / 4);
          drawCross(spikeLen * 0.65, spikeWidth * 0.85, Math.min(0.75, 0.55 * clamped));
        }

        // White hot core
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, 0.85 * clamped)})`;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.9, radius * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, 0.75 * clamped)})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.7, radius * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawPineHorizon = () => {
      const baseLine = height;
      const horizonY = height * 0.915;

      // Soft snowy ridge silhouette
      ctx.fillStyle = '#070d1c';
      ctx.beginPath();
      ctx.moveTo(0, baseLine);
      ctx.lineTo(0, horizonY + 14);
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * width;
        const hill =
          Math.sin(i * 0.65) * 14 +
          Math.cos(i * 1.3) * 8 +
          (i > steps * 0.45 && i < steps * 0.8 ? -10 : 0);
        ctx.lineTo(px, horizonY + hill);
      }
      ctx.lineTo(width, baseLine);
      ctx.closePath();
      ctx.fill();

      // Pine tree silhouettes along the ridge
      ctx.fillStyle = '#040812';
      const treeSpacing = 28;
      const count = Math.ceil(width / treeSpacing) + 2;
      for (let i = 0; i < count; i++) {
        const tx = i * treeSpacing + Math.sin(i * 7.3) * 8;
        const tHill =
          Math.sin((tx / width) * Math.PI * 5.8) * 10 +
          Math.cos((tx / width) * Math.PI * 11) * 5;
        const ty = horizonY + 10 + tHill;
        const treeH = 20 + ((i * 17) % 24);
        const treeW = treeH * 0.44;

        ctx.beginPath();
        ctx.moveTo(tx, ty - treeH);
        ctx.lineTo(tx - treeW, ty + 18);
        ctx.lineTo(tx + treeW, ty + 18);
        ctx.closePath();
        ctx.fill();
      }
    };

    let animId = 0;
    let simTime = 0;
    let lastTimestamp = performance.now();
    let nextShootingStarAt = 2.2;

    const render = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      const { pattern: curPattern, paletteId: curPaletteId, speed: curSpeed, showSnow: curSnow, isPaused: paused } =
        configRef.current;
      const dt = paused ? 0 : rawDt * curSpeed;
      simTime += dt;

      // Trigger external burst queue (from "Light a Star" CTA)
      while (burstQueueRef.current > 0) {
        burstQueueRef.current -= 1;
        const targetX = width * (0.28 + Math.random() * 0.44);
        const targetY = height * (0.2 + Math.random() * 0.35);
        spawnBurst(targetX, targetY, 28);
        spawnBurst(width * 0.5, height * 0.24, 24);
      }

      if (!paused && simTime >= nextShootingStarAt) {
        spawnShootingStar();
        nextShootingStarAt = simTime + 3.5 + Math.random() * 4.5;
      }

      const palette = STAR_PALETTES[curPaletteId];

      // 1. Deep Winter Night Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#03060f');
      skyGrad.addColorStop(0.55, '#081024');
      skyGrad.addColorStop(0.88, '#101d38');
      skyGrad.addColorStop(1, '#091124');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle Northern Aurora Ribbons
      ctx.save();
      for (let band = 0; band < 2; band++) {
        const auroraGrad = ctx.createLinearGradient(0, height * 0.15, 0, height * 0.72);
        auroraGrad.addColorStop(0, 'rgba(0,0,0,0)');
        auroraGrad.addColorStop(0.45, band === 0 ? palette.auroraPrimary : palette.auroraSecondary);
        auroraGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        const baseY = height * (0.34 + band * 0.12);
        ctx.moveTo(0, height * 0.85);
        for (let x = 0; x <= width; x += 36) {
          const wave =
            Math.sin(x * 0.004 + simTime * (0.25 + band * 0.12) + band) * 34 +
            Math.cos(x * 0.009 - simTime * 0.18) * 18;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(width, height * 0.85);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 3. Multi-Colored Background Starfield
      const colors = palette.colors;
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const sx = star.x * width;
        const sy = star.y * height;

        // Pointer proximity glow boost
        let pointerBoost = 0;
        if (pointer.active) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            pointerBoost = (1 - dist / 140) * 0.55;
          }
        }

        let starColor = colors[star.colorIndex % colors.length];
        let intensity = 0.55 + 0.45 * Math.sin(simTime * star.twinkleSpeed + star.phase);

        if (curPattern === 'wave') {
          // Smooth harmonic chromatic wave across the sky
          const wavePos = star.x * 3.5 + star.y * 2.2 - simTime * 0.9;
          const colorFloat = ((wavePos % colors.length) + colors.length) % colors.length;
          const idxA = Math.floor(colorFloat);
          const idxB = (idxA + 1) % colors.length;
          const frac = colorFloat - idxA;
          starColor = lerpColor(colors[idxA], colors[idxB], frac);
          intensity = 0.5 + 0.5 * Math.sin(wavePos * 1.4 + star.phase * 0.3);
        } else if (curPattern === 'chase') {
          // Rhythmic sequential holiday light chase across 4 groups
          const group = i % 4;
          const step = Math.floor(simTime * 2.4) % 4;
          const active = group === step;
          const nextActive = group === (step + 1) % 4;
          intensity = active ? 1.15 : nextActive ? 0.65 : 0.24;
          const shiftedColorIdx = (star.colorIndex + Math.floor(simTime * 0.5)) % colors.length;
          starColor = colors[shiftedColorIdx];
        } else if (curPattern === 'twinkle') {
          // Gentle color-shifting multi-colored twinkle
          const shift = Math.floor(simTime * 0.35 + star.phase) % colors.length;
          const nextShift = (shift + 1) % colors.length;
          const blend = (simTime * 0.35 + star.phase) % 1;
          starColor = lerpColor(colors[(star.colorIndex + shift) % colors.length], colors[(star.colorIndex + nextShift) % colors.length], blend);
          intensity = 0.35 + 0.72 * (0.5 + 0.5 * Math.sin(simTime * star.twinkleSpeed * 1.2 + star.phase));
        } else {
          // Tree Sky mode: gentle classic star shimmer with rich Christmas hues
          intensity = 0.38 + 0.55 * (0.5 + 0.5 * Math.sin(simTime * star.twinkleSpeed + star.phase));
        }

        // Far-layer stars stay slightly softer and whiter for depth
        if (star.layer === 0) {
          starColor = i % 3 === 0 ? starColor : '#E2E8F0';
          intensity *= 0.72;
        }

        drawStarShape(
          sx,
          sy,
          star.baseRadius,
          starColor,
          intensity + pointerBoost,
          star.hasSpikes,
          false,
          star.phase * 0.2
        );
      }

      // 4. Tree Sky Constellation (in 'tree' mode, centered-right on desktop, upper-center on mobile)
      if (curPattern === 'tree') {
        const isWide = width >= 900;
        const treeCenterX = isWide ? width * 0.68 : width * 0.5;
        const treeTopY = isWide ? height * 0.16 : height * 0.14;
        const treeHeight = isWide ? Math.min(height * 0.56, 480) : Math.min(height * 0.42, 330);

        const coords = treeNodes.map((node) => ({
          ...node,
          px: treeCenterX + node.rx * treeHeight,
          py: treeTopY + node.ry * treeHeight,
        }));

        // Delicate golden constellation filaments connecting tiers
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.20)';
        ctx.lineWidth = 1;

        // Outer silhouette lines from apex down left and right boughs
        const apex = coords[0];
        ctx.beginPath();
        let currentTier = 1;
        while (currentTier <= 6) {
          const tierNodes = coords.filter((n) => n.tier === currentTier);
          if (tierNodes.length > 0) {
            const leftEdge = tierNodes[0];
            const rightEdge = tierNodes[tierNodes.length - 1];
            // Connect garland curve across tier
            ctx.moveTo(leftEdge.px, leftEdge.py);
            for (let k = 1; k < tierNodes.length; k++) {
              ctx.lineTo(tierNodes[k].px, tierNodes[k].py);
            }
            // Connect tier edges toward apex/upper tier
            if (currentTier === 1) {
              ctx.moveTo(apex.px, apex.py);
              ctx.lineTo(leftEdge.px, leftEdge.py);
              ctx.moveTo(apex.px, apex.py);
              ctx.lineTo(rightEdge.px, rightEdge.py);
            } else {
              const prevTier = coords.filter((n) => n.tier === currentTier - 1);
              ctx.moveTo(prevTier[0].px, prevTier[0].py);
              ctx.lineTo(leftEdge.px, leftEdge.py);
              ctx.moveTo(prevTier[prevTier.length - 1].px, prevTier[prevTier.length - 1].py);
              ctx.lineTo(rightEdge.px, rightEdge.py);
            }
          }
          currentTier++;
        }
        ctx.stroke();
        ctx.restore();

        // Draw glowing multi-colored Christmas tree ornament stars
        for (let i = 0; i < coords.length; i++) {
          const node = coords[i];
          if (node.isStarTop) {
            const pulse = 1.0 + 0.28 * Math.sin(simTime * 2.4);
            drawStarShape(
              node.px,
              node.py,
              6.2,
              '#FACC15',
              pulse,
              true,
              true,
              Math.sin(simTime * 0.4) * 0.12
            );
          } else {
            // Cycle ornament colors harmoniously along the tree
            const waveColorShift = Math.floor(simTime * 0.9 + node.tier * 0.6) % colors.length;
            const cIndex = (node.colorIndex + waveColorShift) % colors.length;
            const ornamentColor = node.isTrunk ? '#F59E0B' : colors[cIndex];
            const twinkle = 0.72 + 0.45 * Math.sin(simTime * 2.8 + node.phase);
            drawStarShape(
              node.px,
              node.py,
              node.isTrunk ? 2.4 : 3.2,
              ornamentColor,
              twinkle,
              true,
              false,
              0
            );
          }
        }
      } else {
        // In non-tree modes, keep a luminous Bethlehem North Star high in the upper sky
        const northX = width >= 900 ? width * 0.68 : width * 0.5;
        const northY = height * 0.18;
        const pulse = 0.95 + 0.25 * Math.sin(simTime * 2.1);
        drawStarShape(northX, northY, 5.4, '#FDE047', pulse, true, true, simTime * 0.08);
      }

      // 5. Shooting Stars
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        if (!paused) {
          s.x += s.vx * rawDt * curSpeed;
          s.y += s.vy * rawDt * curSpeed;
          s.alpha -= rawDt * 0.85 * curSpeed;
        }
        if (s.alpha <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }
        const norm = Math.hypot(s.vx, s.vy) || 1;
        const tailX = s.x - (s.vx / norm) * s.length;
        const tailY = s.y - (s.vy / norm) * s.length;
        const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${s.alpha})`);
        grad.addColorStop(0.35, hexToRgba(s.color, s.alpha * 0.8));
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        drawStarShape(s.x, s.y, 2.5, s.color, s.alpha, true, false);
      }

      // 6. Interactive Burst Star Particles
      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i];
        if (!paused) {
          p.x += p.vx * rawDt;
          p.y += p.vy * rawDt;
          p.vx *= 0.97;
          p.vy = p.vy * 0.97 + 16 * rawDt;
          p.rotation += p.rotSpeed * rawDt;
          p.alpha -= p.decay * rawDt;
        }
        if (p.alpha <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        drawStarShape(p.x, p.y, p.radius, p.color, p.alpha * 1.1, true, false, p.rotation);
      }

      // 7. Gentle Winter Snowfall
      if (curSnow) {
        for (let i = 0; i < snowflakes.length; i++) {
          const flake = snowflakes[i];
          if (!paused) {
            flake.y += flake.speedY * rawDt * Math.max(0.5, curSpeed * 0.8);
            flake.driftPhase += rawDt * 1.1;
            flake.x += Math.sin(flake.driftPhase) * flake.driftAmp * rawDt;
            if (flake.y > height + 8) {
              flake.y = -8;
              flake.x = Math.random() * width;
            }
            if (flake.x > width + 10) flake.x = -10;
            if (flake.x < -10) flake.x = width + 10;
          }
          ctx.fillStyle = `rgba(241, 245, 249, ${flake.alpha})`;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 8. Snowy Pine Ridge Horizon
      drawPineHorizon();

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 block w-full h-full cursor-crosshair touch-none"
      aria-label="Animated multi-colored Christmas Day starlight sky. Click anywhere to release a burst of stars."
    />
  );
};
