import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef } from 'react';

interface OrbitalSunProps {
  mode: 'light' | 'dark';
}

interface OrbitNode {
  radiusFactor: number;
  angle: number;
  speed: number;
  size: number;
  tilt: number;
  label: string;
  trail: Array<{ x: number; y: number }>;
}

const NODE_SPECS: Array<Omit<OrbitNode, 'trail'>> = [
  { radiusFactor: 0.3, angle: 0.4, speed: 0.011, size: 5.5, tilt: 0.14, label: 'PYQ' },
  { radiusFactor: 0.44, angle: 2.1, speed: -0.0085, size: 6.2, tilt: -0.18, label: 'CSE' },
  { radiusFactor: 0.44, angle: 5.2, speed: -0.0085, size: 4.5, tilt: -0.18, label: 'IT' },
  { radiusFactor: 0.62, angle: 1.1, speed: 0.0068, size: 6.8, tilt: 0.12, label: 'NOTES' },
  { radiusFactor: 0.62, angle: 4.0, speed: 0.0068, size: 4.8, tilt: 0.12, label: 'ECE' },
  { radiusFactor: 0.78, angle: 3.1, speed: -0.0052, size: 5.8, tilt: -0.1, label: 'LAB' },
  { radiusFactor: 0.78, angle: 0.2, speed: -0.0052, size: 4.4, tilt: -0.1, label: 'ME' },
  { radiusFactor: 0.92, angle: 4.7, speed: 0.0041, size: 5.2, tilt: 0.08, label: 'EE' },
];

export function OrbitalSun({ mode }: OrbitalSunProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from(containerRef.current, {
        scale: 0.88,
        opacity: 0,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let size = 460;
    let dpr = 1;
    let rafId = 0;

    const pointer = { x: 0, y: 0, active: false };
    const nodes: OrbitNode[] = NODE_SPECS.map((spec) => ({
      ...spec,
      trail: [],
    }));

    const resize = () => {
      const rect = container.getBoundingClientRect();
      size = Math.max(280, Math.min(rect.width, 520));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(size * dpr);
      canvas.height = Math.floor(size * dpr);
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
      pointer.active = false;
    };

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);

    let smoothOffsetX = 0;
    let smoothOffsetY = 0;
    let pulsePhase = 0;

    const render = () => {
      const isDark = modeRef.current === 'dark';
      const cx = size / 2;
      const cy = size / 2;
      const maxR = size * 0.44;

      smoothOffsetX += ((pointer.active ? pointer.x * 14 : 0) - smoothOffsetX) * 0.08;
      smoothOffsetY += ((pointer.active ? pointer.y * 14 : 0) - smoothOffsetY) * 0.08;
      pulsePhase += 0.025;

      const sunX = cx + smoothOffsetX * 0.45;
      const sunY = cy + smoothOffsetY * 0.45;
      const sunRadius = size * 0.095 + Math.sin(pulsePhase) * 1.4;

      ctx.clearRect(0, 0, size, size);

      const accentRgb = isDark ? '107, 159, 212' : '107, 42, 17';
      const secondaryRgb = isDark ? '200, 212, 224' : '186, 98, 42';
      const ringStroke = isDark ? 'rgba(107, 159, 212, 0.22)' : 'rgba(107, 42, 17, 0.18)';
      const ringFaint = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(26, 28, 19, 0.08)';

      const ringFactors = [0.3, 0.44, 0.62, 0.78, 0.92];
      ringFactors.forEach((rf, idx) => {
        const r = maxR * rf;
        ctx.save();
        ctx.translate(cx + smoothOffsetX * 0.25, cy + smoothOffsetY * 0.25);
        ctx.beginPath();
        ctx.setLineDash(idx % 2 === 1 ? [4, 6] : []);
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = idx % 2 === 0 ? ringStroke : ringFaint;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      });

      const corona = ctx.createRadialGradient(
        sunX,
        sunY,
        sunRadius * 0.3,
        sunX,
        sunY,
        sunRadius * 3.1
      );
      if (isDark) {
        corona.addColorStop(0, 'rgba(107, 159, 212, 0.32)');
        corona.addColorStop(0.45, 'rgba(107, 159, 212, 0.12)');
        corona.addColorStop(1, 'rgba(7, 9, 15, 0)');
      } else {
        corona.addColorStop(0, 'rgba(245, 196, 120, 0.55)');
        corona.addColorStop(0.45, 'rgba(107, 42, 17, 0.16)');
        corona.addColorStop(1, 'rgba(250, 246, 238, 0)');
      }
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius * 3.1, 0, Math.PI * 2);
      ctx.fill();

      const sunGrad = ctx.createRadialGradient(
        sunX - sunRadius * 0.25,
        sunY - sunRadius * 0.25,
        sunRadius * 0.1,
        sunX,
        sunY,
        sunRadius
      );
      if (isDark) {
        sunGrad.addColorStop(0, '#1c2436');
        sunGrad.addColorStop(0.68, '#0b0e17');
        sunGrad.addColorStop(1, '#6b9fd4');
      } else {
        sunGrad.addColorStop(0, '#fffdf8');
        sunGrad.addColorStop(0.65, '#f4d6a8');
        sunGrad.addColorStop(1, '#b85d2e');
      }

      ctx.beginPath();
      ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
      ctx.fillStyle = sunGrad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = isDark ? 'rgba(143, 192, 240, 0.85)' : 'rgba(107, 42, 17, 0.65)';
      ctx.stroke();

      ctx.font = '500 10px "Geist Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isDark ? '#c8d4e0' : '#6b2a11';
      ctx.fillText('SGSITS', sunX, sunY);

      const maxTrail = 24;
      for (const node of nodes) {
        if (!reducedMotion) {
          const boost = pointer.active ? 1.35 : 1;
          node.angle += node.speed * boost;
        }

        const r = maxR * node.radiusFactor;
        const nx = cx + smoothOffsetX * 0.35 + Math.cos(node.angle) * r;
        const ny = cy + smoothOffsetY * 0.35 + Math.sin(node.angle) * r * (1 - Math.abs(node.tilt));

        node.trail.push({ x: nx, y: ny });
        if (node.trail.length > maxTrail) {
          node.trail.shift();
        }

        if (node.trail.length > 1) {
          for (let i = 1; i < node.trail.length; i++) {
            const p0 = node.trail[i - 1];
            const p1 = node.trail[i];
            const ratio = i / node.trail.length;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(${accentRgb}, ${(ratio * 0.65).toFixed(3)})`;
            ctx.lineWidth = Math.max(1, node.size * 0.65 * ratio);
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(nx, ny, node.size * 1.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${accentRgb}, ${isDark ? '0.2' : '0.14'})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(nx, ny, node.size, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#e8f1fb' : '#fffdf8';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = `rgba(${accentRgb}, 0.95)`;
        ctx.stroke();

        ctx.font = '500 9px "Geist Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = `rgba(${secondaryRgb}, 0.85)`;
        ctx.fillText(node.label, nx + node.size + 5, ny + 1);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div ref={containerRef} className="orbital-stage" aria-label="Interactive orbital archive system">
      <canvas ref={canvasRef} className="orbital-canvas" />
      <div className="orbital-caption text-label tabular-nums">
        ORBITAL ARCHIVE · 8 ACTIVE NODES · {mode === 'dark' ? 'ECLIPSE MODE' : 'SOLAR MODE'}
      </div>
    </div>
  );
}
