import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef } from 'react';

interface OrbitalSunProps {
  mode: 'light' | 'dark';
}

interface OrbitSpec {
  id: string;
  radius: number;
  speed: number;
  startAngle: number;
  tilt: number;
  size: number;
  label: string;
  pullStrength: number;
}

const ORBIT_SPECS: OrbitSpec[] = [
  { id: 'cse', radius: 68, speed: -0.011, startAngle: 2.1, tilt: -0.22, size: 6, label: 'CSE', pullStrength: 0.3 },
  { id: 'it', radius: 102, speed: -0.011, startAngle: 5.2, tilt: -0.22, size: 4.5, label: 'IT', pullStrength: 0.26 },
  { id: 'ce', radius: 102, speed: -0.011, startAngle: 1.6, tilt: -0.22, size: 5.5, label: 'CE', pullStrength: 0.38 },
  { id: 'ece', radius: 140, speed: 0.0085, startAngle: 4.1, tilt: 0.14, size: 4.8, label: 'ECE', pullStrength: 0.28 },
  { id: 'ip', radius: 140, speed: 0.0085, startAngle: 0.8, tilt: 0.14, size: 5.5, label: 'IP', pullStrength: 0.34 },
  { id: 'ee', radius: 176, speed: -0.0065, startAngle: 4.7, tilt: -0.12, size: 5, label: 'EE', pullStrength: 0.42 },
  { id: 'ei', radius: 176, speed: -0.0065, startAngle: 1.4, tilt: -0.12, size: 4.6, label: 'EI', pullStrength: 0.3 },
  { id: 'bm', radius: 206, speed: 0.005, startAngle: 3.1, tilt: 0.1, size: 5.8, label: 'BM', pullStrength: 0.36 },
];

const RING_RADII = [68, 102, 140, 176, 206];
const CENTER = 240;

export function OrbitalSun({ mode }: OrbitalSunProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const sunGroupRef = useRef<SVGGElement | null>(null);
  const ringRefs = useRef<Array<SVGEllipseElement | null>>([]);
  const nodeGroupRefs = useRef<Array<SVGGElement | null>>([]);
  const trailPathRefs = useRef<Array<SVGPathElement | null>>([]);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from(containerRef.current, {
        scale: 0.9,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef }
  );

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const svg = svgRef.current;
    if (!svg) return;

    const angles = ORBIT_SPECS.map((s) => s.startAngle);
    const trails: Array<Array<{ x: number; y: number }>> = ORBIT_SPECS.map(() => []);
    const nodePhysics = ORBIT_SPECS.map(() => ({ ox: 0, oy: 0, vx: 0, vy: 0, scale: 1 }));
    const sunPhysics = { ox: 0, oy: 0, vx: 0, vy: 0 };
    const pointer = { x: CENTER, y: CENTER, nx: 0, ny: 0, active: false };
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * 480;
      const py = ((e.clientY - rect.top) / rect.height) * 480;
      pointer.x = px;
      pointer.y = py;
      pointer.nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.x = CENTER;
      pointer.y = CENTER;
      pointer.nx = 0;
      pointer.ny = 0;
      pointer.active = false;
    };

    svg.addEventListener('pointermove', onPointerMove, { passive: true });
    svg.addEventListener('pointerleave', onPointerLeave);

    const maxTrail = 22;

    const step = () => {
      const targetSunX = pointer.active ? pointer.nx * 14 : 0;
      const targetSunY = pointer.active ? pointer.ny * 14 : 0;
      sunPhysics.vx = (sunPhysics.vx + (targetSunX - sunPhysics.ox) * 0.08) * 0.78;
      sunPhysics.vy = (sunPhysics.vy + (targetSunY - sunPhysics.oy) * 0.08) * 0.78;
      sunPhysics.ox += sunPhysics.vx;
      sunPhysics.oy += sunPhysics.vy;

      if (sunGroupRef.current) {
        const sunScale = pointer.active ? 1.04 : 1;
        sunGroupRef.current.setAttribute(
          'transform',
          `translate(${sunPhysics.ox.toFixed(2)}, ${sunPhysics.oy.toFixed(2)}) scale(${sunScale})`
        );
      }

      RING_RADII.forEach((r, idx) => {
        const el = ringRefs.current[idx];
        if (!el) return;
        const tiltY = pointer.active ? Math.max(0.74, 1 - Math.abs(pointer.ny) * 0.22) : 0.92;
        const rot = pointer.active ? pointer.nx * (6 + idx * 1.5) : 0;
        el.setAttribute('ry', (r * tiltY).toFixed(2));
        el.setAttribute('transform', `rotate(${rot.toFixed(2)} ${CENTER} ${CENTER})`);
      });

      const boost = pointer.active ? 1.3 : 1;

      ORBIT_SPECS.forEach((spec, idx) => {
        if (!reducedMotion) {
          angles[idx] += spec.speed * boost;
        }
        const a = angles[idx];
        const depthTilt = pointer.active ? Math.abs(spec.tilt) + Math.abs(pointer.ny) * 0.16 : Math.abs(spec.tilt);
        const baseX = CENTER + Math.cos(a) * spec.radius;
        const baseY = CENTER + Math.sin(a) * spec.radius * (1 - depthTilt);

        const np = nodePhysics[idx];
        let targetOx = 0;
        let targetOy = 0;
        if (pointer.active) {
          const dx = pointer.x - baseX;
          const dy = pointer.y - baseY;
          const dist = Math.hypot(dx, dy);
          const pull = Math.min(26, (180 / Math.max(dist, 42)) * 11 * spec.pullStrength);
          if (dist > 1) {
            targetOx = (dx / dist) * pull;
            targetOy = (dy / dist) * pull;
          }
        }

        np.vx = (np.vx + (targetOx - np.ox) * 0.11) * 0.8;
        np.vy = (np.vy + (targetOy - np.oy) * 0.11) * 0.8;
        np.ox += np.vx;
        np.oy += np.vy;

        const x = baseX + np.ox;
        const y = baseY + np.oy;
        const zDepth = 0.88 + ((Math.sin(a) + 1) * 0.5) * 0.28;

        const g = nodeGroupRefs.current[idx];
        if (g) {
          g.setAttribute(
            'transform',
            `translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${zDepth.toFixed(3)})`
          );
        }

        const trail = trails[idx];
        trail.push({ x, y });
        if (trail.length > maxTrail) trail.shift();

        const pathEl = trailPathRefs.current[idx];
        if (pathEl && trail.length > 1) {
          const d = trail
            .map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
            .join(' ');
          pathEl.setAttribute('d', d);
        }
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(step);
      }
    };

    step();

    return () => {
      cancelAnimationFrame(rafId);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const isDark = mode === 'dark';

  return (
    <div ref={containerRef} className="orbital-stage" aria-label="Interactive orbital archive system">
      <svg
        ref={svgRef}
        viewBox="0 0 480 480"
        className="orbital-svg"
        role="img"
        aria-label="SGSITS orbital knowledge sun with revolving branch nodes"
      >
        <defs>
          <radialGradient id="sun-corona" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isDark ? '#6b9fd4' : '#f2b866'}
              stopOpacity={isDark ? 0.32 : 0.42}
            />
            <stop
              offset="55%"
              stopColor={isDark ? '#6b9fd4' : '#6b2a11'}
              stopOpacity={isDark ? 0.09 : 0.1}
            />
            <stop offset="100%" stopColor={isDark ? '#07090f' : '#faf6ee'} stopOpacity={0} />
          </radialGradient>

          <radialGradient id="sun-core" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor={isDark ? '#1a2334' : '#fffdf8'} />
            <stop offset="68%" stopColor={isDark ? '#090c14' : '#f5cf93'} />
            <stop offset="100%" stopColor={isDark ? '#6b9fd4' : '#b85a2a'} />
          </radialGradient>
        </defs>

        {RING_RADII.map((r, idx) => (
          <ellipse
            key={r}
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            cx={CENTER}
            cy={CENTER}
            rx={r}
            ry={r * 0.92}
            fill="none"
            stroke={isDark ? 'rgba(107, 159, 212, 0.24)' : 'rgba(107, 42, 17, 0.2)'}
            strokeWidth="1"
            strokeDasharray={idx % 2 === 1 ? '4 6' : undefined}
          />
        ))}

        <g ref={sunGroupRef} style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}>
          <circle cx={CENTER} cy={CENTER} r={116} fill="url(#sun-corona)" />

          <circle
            cx={CENTER}
            cy={CENTER}
            r={38}
            fill="url(#sun-core)"
            stroke={isDark ? '#6b9fd4' : '#6b2a11'}
            strokeWidth="1.6"
          />

          <text
            x={CENTER}
            y={CENTER + 3.5}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            letterSpacing="0.16em"
            fontFamily="var(--font-geist-mono)"
            fill={isDark ? '#c8d4e0' : '#6b2a11'}
          >
            SGSITS
          </text>
        </g>

        {ORBIT_SPECS.map((spec, idx) => (
          <g key={spec.id}>
            <path
              ref={(el) => {
                trailPathRefs.current[idx] = el;
              }}
              fill="none"
              stroke={isDark ? '#6b9fd4' : '#9c431c'}
              strokeOpacity="0.55"
              strokeWidth={Math.max(2, spec.size * 0.55)}
              strokeLinecap="round"
            />
            <g
              ref={(el) => {
                nodeGroupRefs.current[idx] = el;
              }}
            >
              <circle
                r={spec.size * 1.9}
                fill={isDark ? 'rgba(107, 159, 212, 0.2)' : 'rgba(107, 42, 17, 0.14)'}
              />
              <circle
                r={spec.size}
                fill={isDark ? '#e8f1fb' : '#fffdf8'}
                stroke={isDark ? '#6b9fd4' : '#6b2a11'}
                strokeWidth="1.7"
              />
              <text
                x={spec.size + 6}
                y={3}
                fontSize="9.5"
                fontWeight="500"
                letterSpacing="0.08em"
                fontFamily="var(--font-geist-mono)"
                fill={isDark ? '#c8d4e0' : '#6b2a11'}
              >
                {spec.label}
              </text>
            </g>
          </g>
        ))}
      </svg>

      <div className="orbital-caption text-label tabular-nums">
        ORBITAL ARCHIVE · {ORBIT_SPECS.length} ACTIVE NODES · {isDark ? 'ECLIPSE MODE' : 'SOLAR MODE'}
      </div>
    </div>
  );
}
