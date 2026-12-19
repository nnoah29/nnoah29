'use client';

import { useEffect, useRef } from 'react';
import { renderSite } from './lib/siteRenderer';
import { createInitialState, stepSimulation, WORLD_H, WORLD_W } from './lib/siteSimulation';

/** Autonomous, decorative version of the chantier-2d-tech panorama. */
export function ConstructionBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !frame || !ctx) return;

    const state = createInitialState(68);
    const sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = WORLD_W;
    sceneCanvas.height = WORLD_H;
    const sceneCtx = sceneCanvas.getContext('2d');
    if (!sceneCtx) return;
    let width = 1;
    let height = 1;
    let scrollOffset = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const resize = () => {
      width = Math.max(1, frame.clientWidth);
      height = Math.max(1, frame.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame);

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      stepSimulation(state, dt, {
        paused: false,
        speed: 1,
        mode: 'auto',
        manualInput: { trolleyDir: 0, cableDir: 0 },
      });
      renderSite(sceneCtx, WORLD_W, WORLD_H, state, {
        showGrid: false,
        showLabels: false,
        activeMode: 'auto',
        selected: null,
        hoveredId: null,
        cameraX: 0,
      });
      const tileWidth = (height / WORLD_H) * WORLD_W;
      scrollOffset = (scrollOffset + dt * 50) % tileWidth;
      ctx.clearRect(0, 0, width, height);
      for (let x = -scrollOffset; x < width; x += tileWidth) {
        ctx.drawImage(sceneCanvas, x, 0, tileWidth, height);
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={frameRef} className="construction-background" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
