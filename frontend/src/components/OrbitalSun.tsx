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
}

const ORBIT_SPECS: OrbitSpec[] = [
  { id: 'pyq', radius: 68, speed: 0.015, startAngle: 0.4, tilt: 0.14, size: 5.5, label: 'PYQ' },
  { id: 'cse', radius: 102, speed: -0.011, startAngle: 2.1, tilt: -0.16, size: 6, label: 'CSE' },
  { id: 'it', radius: 102, speed: -0.011, startAngle: 5.2, tilt: -0.16, size: 4.5, label: 'IT' },
  { id: 'notes', radius: 140, speed: 0.0085, startAngle: 1.1, tilt: 0.12, size: 6.5, label: 'NOTES' },
  { id: 'ece', radius: 140, speed: 0.0085, startAngle: 4.1, tilt: 0.12, size: 4.8, label: 'ECE' },
  { id: 'lab', radius: 176, speed: -0.0065, startAngle: 3.1, tilt: -0.1, size: 5.5, label: 'LAB' },
  { id: 'me', radius: 176, speed: -0.0065, startAngle: 0.15, tilt: -0.1, size: 4.4, label: 'ME' },
  { id: 'ee', radius: 206, speed: 0.005, startAngle: 4.7, tilt: 0.08, size: 5, label: 'EE' },
];

const RING_RADII = [68, 102, 140, 176, 206];
const CENTER = 240;

export function OrbitalSun({ mode }: OrbitalSunProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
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
    const pointer = { x: 0, y: 0, active: false };
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = svg.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
      pointer.active = false;
    };

    svg.addEventListener('pointermove', onPointerMove, { passive: true });
    svg.addEventListener('pointerleave', onPointerLeave);

    const maxTrail = 22;

    const step = () => {
      const boost = pointer.active ? 1.35 : 1;
      const pullX = pointer.active ? pointer.x * 16 : 0;
      const pullY = pointer.active ? pointer.y * 16 : 0;
      const systemGroup = svg.querySelector('.orbital-system-group');
      if (systemGroup) {
        systemGroup.setAttribute('transform', `translate(${pullX.toFixed(1)}, ${pullY.toFixed(1)})`);
      }

      ORBIT_SPECS.forEach((spec, idx) => {
        if (!reducedMotion) {
          angles[idx] += spec.speed * boost;
        }
        const a = angles[idx];
        const x = CENTER + Math.cos(a) * spec.radius;
        const y = CENTER + Math.sin(a) * spec.radius * (1 - Math.abs(spec.tilt));

        const g = nodeGroupRefs.current[idx];
        if (g) {
          g.setAttribute('transform', `translate(${x.toFixed(2)}, ${y.toFixed(2)})`);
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
        aria-label="SGSITS orbital knowledge sun with revolving subject nodes"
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

          <linearGradient id="trail-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? '#6b9fd4' : '#6b2a11'} stopOpacity={0.08} />
            <stop offset="100%" stopColor={isDark ? '#8fc0f0' : '#b85a2a'} stopOpacity={0.78} />
          </linearGradient>
        </defs>

        <g className="orbital-system-group">
          {RING_RADII.map((r, idx) => (
            <circle
              key={r}
              cx={CENTER}
              cy={CENTER}
              r={r}
              fill="none"
              stroke={isDark ? 'rgba(107, 159, 212, 0.24)' : 'rgba(107, 42, 17, 0.2)'}
              strokeWidth="1"
              strokeDasharray={idx % 2 === 1 ? '4 6' : undefined}
            />
          ))}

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
        </g>
      </svg>

      <div className="orbital-caption text-label tabular-nums">
        ORBITAL ARCHIVE · 8 ACTIVE NODES · {isDark ? 'ECLIPSE MODE' : 'SOLAR MODE'}
      </div>
    </div>
  );
}
