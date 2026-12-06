import { useEffect, useRef } from 'react';
import { STUDIO_THEMES } from '@/constants/themes';
import type { StudioThemeId } from '@/types';

interface LivingBackdropProps {
  themeId: StudioThemeId;
}

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/**
 * Silky-smooth 30 FPS living ambient gradient canvas.
 * Uses Lissajous orbital drift + gentle radius & luminance breathing so motion is
 * immediately visible, calm, and hypnotic while staying under ~1% CPU.
 */
export function LivingBackdrop({ themeId }: LivingBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = STUDIO_THEMES[themeId];
  const aurora = theme?.aurora;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !aurora) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const width = 220;
    const height = 300;
    canvas.width = width;
    canvas.height = height;

    const maxDim = Math.max(width, height);
    let rafId = 0;
    let lastFrameTime = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - startTime) / 1000;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = aurora.baseHex;
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = theme.mode === 'dark' ? 'screen' : 'source-over';

      for (const orb of aurora.orbs) {
        // Smooth organic Lissajous wave drift clearly visible at 30 FPS
        const cx =
          (orb.x +
            Math.sin(t * orb.speedX + orb.phase) * orb.ampX +
            Math.cos(t * orb.speedY * 0.6 + orb.phase) * (orb.ampX * 0.25)) *
          width;
        const cy =
          (orb.y +
            Math.cos(t * orb.speedY + orb.phase * 1.2) * orb.ampY +
            Math.sin(t * orb.speedX * 0.5 + orb.phase) * (orb.ampY * 0.25)) *
          height;

        const breath = 1 + 0.14 * Math.sin(t * 0.85 + orb.phase);
        const alphaPulse = Math.min(1, orb.alpha * (0.86 + 0.14 * Math.cos(t * 0.75 + orb.phase)));
        const r = orb.radius * maxDim * breath;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, `rgba(${orb.rgb}, ${alphaPulse.toFixed(3)})`);
        grad.addColorStop(0.4, `rgba(${orb.rgb}, ${(alphaPulse * 0.48).toFixed(3)})`);
        grad.addColorStop(0.75, `rgba(${orb.rgb}, ${(alphaPulse * 0.12).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${orb.rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft obsidian veil near top edge so top icons & huge frequency stay razor sharp
      if (theme.mode === 'dark') {
        ctx.globalCompositeOperation = 'source-over';
        const topVeil = ctx.createLinearGradient(0, 0, 0, height * 0.42);
        topVeil.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
        topVeil.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = topVeil;
        ctx.fillRect(0, 0, width, height * 0.42);
      }
    };

    const loop = (now: number) => {
      if (now - lastFrameTime >= FRAME_INTERVAL_MS) {
        lastFrameTime = now - ((now - lastFrameTime) % FRAME_INTERVAL_MS);
        drawFrame(now);
      }
      rafId = requestAnimationFrame(loop);
    };

    drawFrame(startTime);
    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [aurora, theme?.mode]);

  if (!aurora) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
      style={{ zIndex: 0 }}
    />
  );
}
