import { useEffect, useRef, useState } from 'react';

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export function ParticleField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [telemetry, setTelemetry] = useState('60 FPS · NODES 48/48');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const pointer = { x: -9999, y: -9999 };
    const smoothPointer = { x: -9999, y: -9999 };
    const nodeCount = window.innerWidth < 768 ? 24 : 44;
    const nodes: ParticleNode[] = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleResize = () => {
      resize();
      drawFrame(performance.now());
    };

    resize();
    window.addEventListener('resize', handleResize);

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (smoothPointer.x < -1000) {
        smoothPointer.x = e.clientX;
        smoothPointer.y = e.clientY;
      }
    };
    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: 1.3 + Math.random() * 1.3,
      });
    }

    let frames = 0;
    let lastFpsTime = performance.now();

    const drawReactiveGrid = (
      gridReveal: number,
      accentColor: string,
      gridColor: string
    ) => {
      if (gridReveal <= 0.02) return;

      const cellSize = 64;
      const cols = Math.ceil(width / cellSize) + 1;
      const rows = Math.ceil(height / cellSize) + 1;
      const influenceRadius = 210;

      ctx.save();
      ctx.globalAlpha = gridReveal;

      const displace = (gx: number, gy: number) => {
        if (pointer.x < -1000) return { x: gx, y: gy, glow: 0 };
        const dx = gx - smoothPointer.x;
        const dy = gy - smoothPointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= influenceRadius || dist < 0.001) {
          return { x: gx, y: gy, glow: 0 };
        }
        const t = 1 - dist / influenceRadius;
        const push = t * t * 18;
        return {
          x: gx + (dx / dist) * push,
          y: gy + (dy / dist) * push,
          glow: t,
        };
      };

      for (let r = 0; r < rows; r++) {
        const y0 = r * cellSize;
        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const pt = displace(c * cellSize, y0);
          if (c === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (let c = 0; c < cols; c++) {
        const x0 = c * cellSize;
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const pt = displace(x0, r * cellSize);
          if (r === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (pointer.x > -1000) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const pt = displace(c * cellSize, r * cellSize);
            if (pt.glow > 0.15) {
              ctx.globalAlpha = gridReveal * pt.glow * 0.85;
              ctx.fillStyle = accentColor;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 1.5 + pt.glow * 2.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const styles = getComputedStyle(document.documentElement);
      const nodeColor = styles.getPropertyValue('--particle-node').trim();
      const lineColor = styles.getPropertyValue('--particle-line').trim();
      const gridColor = styles.getPropertyValue('--grid-reactive-line').trim();
      const accentColor = styles.getPropertyValue('--accent-primary').trim();

      if (pointer.x > -1000) {
        smoothPointer.x += (pointer.x - smoothPointer.x) * 0.14;
        smoothPointer.y += (pointer.y - smoothPointer.y) * 0.14;
      } else {
        smoothPointer.x = -9999;
        smoothPointer.y = -9999;
      }

      const scrollProgress = Math.max(
        0,
        Math.min(1, (window.scrollY - window.innerHeight * 0.35) / (window.innerHeight * 0.45))
      );

      ctx.clearRect(0, 0, width, height);

      drawReactiveGrid(scrollProgress, accentColor, gridColor);

      const maxDist = 140;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!reducedMotion) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;

          const dxp = a.x - pointer.x;
          const dyp = a.y - pointer.y;
          const distP = Math.hypot(dxp, dyp);
          if (distP > 1 && distP < 135) {
            const force = ((135 - distP) / 135) * 0.032;
            a.vx += (dxp / distP) * force;
            a.vy += (dyp / distP) * force;
          }
          a.vx *= 0.992;
          a.vy *= 0.992;
          if (Math.hypot(a.vx, a.vy) < 0.14) {
            a.vx += (Math.random() - 0.5) * 0.04;
            a.vy += (Math.random() - 0.5) * 0.04;
          }
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < maxDist) {
            ctx.strokeStyle = lineColor;
            ctx.globalAlpha = 1 - dist / maxDist;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.globalAlpha = 1;
        ctx.fillStyle = nodeColor;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      frames++;
      if (now - lastFpsTime >= 1000) {
        const fps = Math.round((frames * 1000) / (now - lastFpsTime));
        setTelemetry(`${fps} FPS · NODES ${nodes.length}/${nodes.length}`);
        frames = 0;
        lastFpsTime = now;
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      setTelemetry(`STATIC · NODES ${nodes.length}/${nodes.length}`);
      drawFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(drawFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />
      <div className="hud-telemetry" aria-hidden="true">
        {telemetry}
      </div>
    </>
  );
}
