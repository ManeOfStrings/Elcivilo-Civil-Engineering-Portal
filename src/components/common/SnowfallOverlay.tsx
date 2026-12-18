import React, { useEffect, useRef } from 'react';
import { usePortal } from '../../context/PortalContext';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  alpha: number;
  isCrystal: boolean;
  rotation: number;
  rotationSpeed: number;
}

const BIN_SIZE = 4;

/**
 * Draws a delicate 6-pointed crystalline snowflake centered at (0, 0).
 */
function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  radius: number,
  strokeColor: string,
  lineWidth: number
) {
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';

  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Main branch
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * radius, sin * radius);

    // Small V-shaped crystalline barbs at 60% length
    const bx = cos * radius * 0.58;
    const by = sin * radius * 0.58;
    const barbLen = radius * 0.34;
    const leftAngle = angle - Math.PI / 4;
    const rightAngle = angle + Math.PI / 4;

    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(leftAngle) * barbLen, by + Math.sin(leftAngle) * barbLen);

    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(rightAngle) * barbLen, by + Math.sin(rightAngle) * barbLen);
  }
  ctx.stroke();
}

export const SnowfallOverlay: React.FC = () => {
  const { isDarkMode } = usePortal();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snowMapRef = useRef<Float32Array>(new Float32Array(0));
  const isDarkRef = useRef(isDarkMode);
  const staticRedrawRef = useRef<(() => void) | null>(null);
  isDarkRef.current = isDarkMode;

  useEffect(() => {
    staticRedrawRef.current?.();
  }, [isDarkMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const getMaxDriftHeight = (viewportH: number) =>
      Math.max(14, Math.min(26, Math.round(viewportH * 0.032)));

    const initSnowMap = (w: number, preserveExisting = false) => {
      const bins = Math.ceil(w / BIN_SIZE) + 2;
      const next = new Float32Array(bins);
      const prev = snowMapRef.current;

      if (preserveExisting && prev.length > 0) {
        const scale = prev.length / bins;
        for (let i = 0; i < bins; i++) {
          const srcIdx = Math.min(prev.length - 1, Math.floor(i * scale));
          next[i] = prev[srcIdx];
        }
      } else if (prefersReducedMotion) {
        // Static gentle winter dusting when reduced motion is enabled
        for (let i = 0; i < bins; i++) {
          const xNorm = i / bins;
          next[i] =
            5 +
            Math.sin(xNorm * Math.PI * 5) * 1.5 +
            Math.cos(xNorm * Math.PI * 11) * 0.8;
        }
      }
      // Otherwise starts at 0 and accumulates gradually as flakes land
      snowMapRef.current = next;
    };

    const resizeCanvas = (preserveSnow = true) => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initSnowMap(width, preserveSnow);
    };

    resizeCanvas(false);

    const createFlake = (randomY = false): Snowflake => {
      const isCrystal = Math.random() < 0.22;
      const radius = isCrystal ? Math.random() * 2.8 + 3.2 : Math.random() * 2.3 + 1.1;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 40,
        radius,
        vy: isCrystal ? Math.random() * 0.25 + 0.22 : Math.random() * 0.35 + 0.25,
        vx: (Math.random() - 0.5) * 0.14,
        swayAmp: Math.random() * 0.28 + 0.1,
        swayFreq: Math.random() * 0.01 + 0.005,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: isCrystal ? Math.random() * 0.3 + 0.55 : Math.random() * 0.4 + 0.45,
        isCrystal,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.01,
      };
    };

    const targetCount = width < 640 ? 48 : width < 1200 ? 78 : 110;
    const flakes: Snowflake[] = Array.from({ length: targetCount }, () => createFlake(true));

    const handleResize = () => {
      resizeCanvas(true);
      if (prefersReducedMotion) {
        drawFrame();
      }
    };
    window.addEventListener('resize', handleResize);

    let isTabVisible = true;
    const handleVisibilityChange = () => {
      isTabVisible = document.visibilityState === 'visible';
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Gentle wind & mouse breeze tracking
    let timeTick = 0;
    const depositSnow = (impactX: number, flakeRadius: number) => {
      const snowMap = snowMapRef.current;
      const bins = snowMap.length;
      if (bins === 0) return;

      const maxH = getMaxDriftHeight(height);
      const centerBin = Math.max(0, Math.min(bins - 1, Math.round(impactX / BIN_SIZE)));
      const spreadBins = Math.max(4, Math.round((flakeRadius * 4) / BIN_SIZE) + 4);
      const amount = flakeRadius * 0.065;

      for (let offset = -spreadBins; offset <= spreadBins; offset++) {
        const idx = centerBin + offset;
        if (idx < 0 || idx >= bins) continue;
        const norm = offset / spreadBins;
        const weight = Math.exp(-norm * norm * 2.4);
        const headroom = Math.max(0, 1 - snowMap[idx] / maxH);
        snowMap[idx] = Math.min(maxH, snowMap[idx] + amount * weight * (0.25 + 0.75 * headroom));
      }
    };

    const relaxSnowDrifts = () => {
      const snowMap = snowMapRef.current;
      const bins = snowMap.length;
      if (bins < 3) return;

      // Smooth slopes so snow forms soft natural drifts
      for (let i = 1; i < bins - 1; i++) {
        const avgNeighbor = (snowMap[i - 1] + snowMap[i + 1]) * 0.5;
        snowMap[i] += (avgNeighbor - snowMap[i]) * 0.045;
      }
      snowMap[0] = snowMap[1];
      snowMap[bins - 1] = snowMap[bins - 2];
    };

    const drawSnowAccumulation = (dark: boolean) => {
      const snowMap = snowMapRef.current;
      const bins = snowMap.length;
      if (bins < 2) return;

      let maxSnow = 0;
      for (let i = 0; i < bins; i++) {
        if (snowMap[i] > maxSnow) maxSnow = snowMap[i];
      }
      const gradTop = Math.max(0, height - maxSnow - 4);

      // Build smooth closed snowbank path along bottom of viewport
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, height - snowMap[0]);

      for (let i = 0; i < bins - 1; i++) {
        const x1 = i * BIN_SIZE;
        const y1 = height - snowMap[i];
        const x2 = (i + 1) * BIN_SIZE;
        const y2 = height - snowMap[i + 1];
        const midX = (x1 + x2) * 0.5;
        const midY = (y1 + y2) * 0.5;
        ctx.quadraticCurveTo(x1, y1, midX, midY);
      }

      ctx.lineTo(width, height - snowMap[bins - 1]);
      ctx.lineTo(width, height);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, gradTop, 0, height);
      if (dark) {
        fillGrad.addColorStop(0, 'rgba(248, 252, 255, 0.94)');
        fillGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.9)');
        fillGrad.addColorStop(1, 'rgba(186, 214, 235, 0.95)');
      } else {
        fillGrad.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
        fillGrad.addColorStop(0.55, 'rgba(235, 245, 255, 0.95)');
        fillGrad.addColorStop(1, 'rgba(203, 223, 241, 0.96)');
      }

      ctx.save();
      ctx.shadowColor = dark ? 'rgba(186, 230, 253, 0.25)' : 'rgba(22, 75, 120, 0.16)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = -2;
      ctx.fillStyle = fillGrad;
      ctx.fill();
      ctx.restore();

      // Crisp frost crest highlight along the top edge of the snowbank
      ctx.beginPath();
      ctx.moveTo(0, height - snowMap[0]);
      for (let i = 0; i < bins - 1; i++) {
        const x1 = i * BIN_SIZE;
        const y1 = height - snowMap[i];
        const x2 = (i + 1) * BIN_SIZE;
        const y2 = height - snowMap[i + 1];
        ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
      }
      ctx.lineTo(width, height - snowMap[bins - 1]);
      ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(125, 168, 206, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    };

    const drawFrame = () => {
      const dark = isDarkRef.current;
      ctx.clearRect(0, 0, width, height);

      const globalWind = Math.sin(timeTick * 0.0025) * 0.14;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (!prefersReducedMotion) {
          f.swayPhase += f.swayFreq;
          f.x += f.vx + globalWind + Math.sin(f.swayPhase) * f.swayAmp;
          f.y += f.vy;
          f.rotation += f.rotationSpeed;

          // Wrap horizontally
          if (f.x < -15) f.x = width + 15;
          if (f.x > width + 15) f.x = -15;

          const binIdx = Math.max(
            0,
            Math.min(snowMapRef.current.length - 1, Math.floor(f.x / BIN_SIZE))
          );
          const groundY = height - (snowMapRef.current[binIdx] || 0);

          if (f.y + f.radius * 0.5 >= groundY) {
            depositSnow(f.x, f.radius);
            flakes[i] = createFlake(false);
            continue;
          }
        }

        ctx.save();
        ctx.globalAlpha = f.alpha;

        if (f.isCrystal) {
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rotation);
          const crystalColor = dark
            ? 'rgba(240, 249, 255, 0.95)'
            : 'rgba(56, 122, 178, 0.85)';
          if (!dark) {
            ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
            ctx.shadowBlur = 3;
          }
          drawCrystalFlake(ctx, f.radius, crystalColor, 1.15);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          if (dark) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.shadowColor = 'rgba(186, 230, 253, 0.45)';
            ctx.shadowBlur = 4;
          } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
            ctx.shadowColor = 'rgba(22, 75, 120, 0.28)';
            ctx.shadowBlur = 3;
          }
          ctx.fill();
          if (!dark) {
            ctx.strokeStyle = 'rgba(120, 165, 205, 0.5)';
            ctx.lineWidth = 0.65;
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      if (!prefersReducedMotion) {
        relaxSnowDrifts();
      }
      drawSnowAccumulation(dark);
    };

    const render = () => {
      if (isTabVisible) {
        timeTick++;
        drawFrame();
      }
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    if (prefersReducedMotion) {
      staticRedrawRef.current = drawFrame;
      drawFrame();
    } else {
      staticRedrawRef.current = null;
      render();
    }

    return () => {
      staticRedrawRef.current = null;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-30"
      aria-hidden="true"
    />
  );
};
