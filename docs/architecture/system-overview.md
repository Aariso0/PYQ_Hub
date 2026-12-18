# System Overview

## Frontend-First Architecture

PYQ_Hub is built as a static Single-Page Application in `frontend/` using Vite, React, and TypeScript. It is designed to be hosted immediately on GitHub Pages while the Appwrite backend is provisioned separately.

To support immediate hosting without backend credentials, the data layer (`frontend/src/services/resourceService.ts`) implements a **dual-mode adapter**:

- **Local Demo Mode** (when `VITE_APPWRITE_ENDPOINT` or `VITE_APPWRITE_PROJECT_ID` is unset): Serves seeded SGSITS sample resources, persists uploads/votes/sessions in `localStorage`, and generates downloadable files and in-browser previews locally.
- **Appwrite Live Mode** (when `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID` are set): Connects directly over HTTPS to Appwrite Auth, Databases (`pyq_hub_db`), and Storage (`pyq_files`).

## Visual Design & Motion

- **Theme System**: Warm editorial light mode (`#FAF6EE` background, `#6B2A11` burnt sienna accent) and void dark mode (`#07090F` background, `#6B9FD4` slate blue accent), switched via a circular CSS View Transitions API reveal (`clip-path: circle(...)`) from the toggle button center.
- **Orbital Sun Centerpiece**: Above-the-fold Canvas2D + GSAP orbital system (`frontend/src/components/OrbitalSun.tsx`) featuring a theme-adaptive sun core (light in light mode, dark eclipse in dark mode) with 8 revolving college-branch nodes (CSE, IT, CE, ECE, IP, EE, EI, BM across 5 orbit rings) and color-themed motion trails.
- **Interactive Particle Network & Reactive Grid**: Full-bleed Canvas2D background (`frontend/src/components/ParticleField.tsx`) rendering floating nodes and, as the user scrolls past the hero, a mouse-reactive displaced architectural grid with glowing vertices and live FPS/node telemetry.
- **GSAP + Mystimer Motion**: Hero entrance and scroll reveals use GSAP (`useGSAP` + `ScrollTrigger`), while all UI micro-interactions strictly follow the 5 Mystimer easings (`enter`, `exit`, `spring`, `standard`, `linear`) and 10 patterns (toggle squash, hold-to-confirm, magnetic button, tab pill glide, skeleton handoff, button-to-progress, origin-aware menu, search expand, velocity tilt, and liquid heart).
- **Reduced Motion**: `prefers-reduced-motion: reduce` disables particle animation loops, GSAP entrances, velocity tilt, and collapses CSS transitions.
