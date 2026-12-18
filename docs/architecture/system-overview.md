# System Overview

## Frontend-First Architecture

PYQ_Hub is built as a static Single-Page Application in `frontend/` using Vite, React, and TypeScript. It is designed to be hosted immediately on GitHub Pages while the Appwrite backend is provisioned separately.

To support immediate hosting without backend credentials, the data layer (`frontend/src/services/resourceService.ts`) implements a **dual-mode adapter**:

- **Local Demo Mode** (when `VITE_APPWRITE_ENDPOINT` or `VITE_APPWRITE_PROJECT_ID` is unset): Serves seeded SGSITS sample resources, persists uploads/votes/sessions in `localStorage`, and generates downloadable files and in-browser previews locally.
- **Appwrite Live Mode** (when `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID` are set): Connects directly over HTTPS to Appwrite Auth, Databases (`pyq_hub_db`), and Storage (`pyq_files`).

## Visual Design & Motion

- **Theme System**: Warm editorial light mode (`#FAF6EE` background, `#6B2A11` burnt sienna accent) and void dark mode (`#07090F` background, `#6B9FD4` slate blue accent), switched via a circular CSS View Transitions API reveal (`clip-path: circle(...)`) from the toggle button center.
- **Interactive Particle Network**: Full-bleed Canvas2D background (`frontend/src/components/ParticleField.tsx`) rendering an architectural grid, proximity edges, pointer repulsion, and a live FPS/node telemetry readout.
- **GSAP + Mystimer Motion**: Hero entrance and scroll reveals use GSAP (`useGSAP` + `ScrollTrigger`), while all UI micro-interactions strictly follow the 5 Mystimer easings (`enter`, `exit`, `spring`, `standard`, `linear`) and 10 patterns (toggle squash, hold-to-confirm, magnetic button, tab pill glide, skeleton handoff, button-to-progress, origin-aware menu, search expand, velocity tilt, and liquid heart).
- **Reduced Motion**: `prefers-reduced-motion: reduce` disables particle animation loops, GSAP entrances, velocity tilt, and collapses CSS transitions.
