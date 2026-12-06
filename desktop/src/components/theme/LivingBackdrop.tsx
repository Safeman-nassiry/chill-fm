import { useEffect, useRef } from 'react';
import { resolveStudioTheme } from '@/constants/themes';
import type { StudioThemeId } from '@/types';

interface LivingBackdropProps {
  themeId: StudioThemeId | string;
  /** 'window' for the tall 420x600 app, 'widget' for horizontal floating capsules/previews */
  variant?: 'window' | 'widget';
  className?: string;
}

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/**
 * Silky-smooth 30 FPS living ambient gradient canvas.
 * Supports both full-window vertical aurora drift and wide horizontal widget capsules.
 */
export function LivingBackdrop({
  themeId,
  variant = 'window',
  className,
}: LivingBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = resolveStudioTheme(themeId, variant === 'widget' ? 'electric-blue' : 'swiss');
  const aurora = theme.aurora;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !aurora) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const isWidget = variant === 'widget';
    const width = isWidget ? 240 : 220;
    const height = isWidget ? 64 : 300;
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
        const baseY = isWidget ? 0.52 + (orb.y - 0.82) * 0.45 : orb.y;
        const cx =
          (orb.x +
            Math.sin(t * orb.speedX + orb.phase) * orb.ampX +
            Math.cos(t * orb.speedY * 0.6 + orb.phase) * (orb.ampX * 0.25)) *
          width;
        const cy =
          (baseY +
            Math.cos(t * orb.speedY + orb.phase * 1.2) * (isWidget ? orb.ampY * 0.7 : orb.ampY) +
            Math.sin(t * orb.speedX * 0.5 + orb.phase) * (orb.ampY * 0.2)) *
          height;

        const breath = 1 + 0.14 * Math.sin(t * 0.85 + orb.phase);
        const alphaPulse = Math.min(1, orb.alpha * (0.86 + 0.14 * Math.cos(t * 0.75 + orb.phase)));
        const r = orb.radius * maxDim * (isWidget ? 0.82 : 1) * breath;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, `rgba(${orb.rgb}, ${alphaPulse.toFixed(3)})`);
        grad.addColorStop(0.42, `rgba(${orb.rgb}, ${(alphaPulse * 0.52).toFixed(3)})`);
        grad.addColorStop(0.76, `rgba(${orb.rgb}, ${(alphaPulse * 0.14).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${orb.rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      if (theme.mode === 'dark' && !isWidget) {
        ctx.globalCompositeOperation = 'source-over';
        const topVeil = ctx.createLinearGradient(0, 0, 0, height * 0.42);
        topVeil.addColorStop(0, 'rgba(0, 0, 0, 0.76)');
        topVeil.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = topVeil;
        ctx.fillRect(0, 0, width, height * 0.42);
      } else if (theme.mode === 'dark' && isWidget) {
        // Ultra-subtle left vignette in widget mode so crisp white frequency text always pops
        ctx.globalCompositeOperation = 'source-over';
        const leftVeil = ctx.createLinearGradient(0, 0, width * 0.55, 0);
        leftVeil.addColorStop(0, 'rgba(2, 6, 18, 0.34)');
        leftVeil.addColorStop(1, 'rgba(2, 6, 18, 0)');
        ctx.fillStyle = leftVeil;
        ctx.fillRect(0, 0, width, height);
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
  }, [aurora, theme.mode, variant]);

  if (!aurora) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        className ??
        (variant === 'widget'
          ? 'pointer-events-none absolute inset-0 h-full w-full'
          : 'pointer-events-none fixed inset-0 h-full w-full')
      }
      style={{ zIndex: 0 }}
    />
  );
}
