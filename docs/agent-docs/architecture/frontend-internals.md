# Frontend Internals

## Entry & Build

- **Root**: `frontend/index.html` mounts `#root` and loads `frontend/src/main.tsx`.
- **Vite Config**: `frontend/vite.config.ts` sets `base: '/PYQ_Hub/'`.
- **TypeScript**: `frontend/tsconfig.json` (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`), with Vite client types in `frontend/src/vite-env.d.ts`.

## Styling & Motion

- **Tokens**: `frontend/src/styles/tokens.css` defines `--font-geist-sans`, `--font-geist-mono`, the 5 Mystimer easings (`--ease-enter`, `--ease-exit`, `--ease-spring`, `--ease-standard`, `--ease-linear`), and `[data-mode='light']` / `[data-mode='dark']` CSS custom properties.
- **Global & Patterns**: `frontend/src/styles/global.css` implements the View Transitions circular reveal (`html.mode-switching::view-transition-new(root)`), reduced-motion overrides, and all 10 Mystimer patterns.
- **GSAP**: `frontend/src/App.tsx` registers `useGSAP` and `ScrollTrigger`, scoped to `appRef`, guarded by `prefers-reduced-motion: reduce`.

## Components

- `OrbitalSun` (`frontend/src/components/OrbitalSun.tsx`): Above-the-fold Canvas2D + GSAP orbital centerpiece with theme-adaptive sun core, 8 revolving college-branch nodes (CSE, IT, CE, ECE, IP, EE, EI, BM), and color-themed motion trails.
- `ParticleField` (`frontend/src/components/ParticleField.tsx`): Fixed Canvas2D background with floating nodes, scroll-activated mouse-reactive displaced grid, and FPS/node telemetry readout.
- `Navbar` (`frontend/src/components/Navbar.tsx`): Brand mark, nav links, `ThemeToggle`, and origin-aware account menu.
- `ThemeToggle` (`frontend/src/components/ThemeToggle.tsx`): Toggle squash + `document.startViewTransition` circular reveal.
- `TabStrip` (`frontend/src/components/TabStrip.tsx`): Generic `translateX` + `scaleX` sliding pill used for both `DEPARTMENTS` and `RESOURCE_TYPES`.
- `ResourceCard` (`frontend/src/components/ResourceCard.tsx`): Velocity tilt, liquid vote buttons, progress download button, preview trigger, and hold-to-delete for owner items.
- `AuthModal`, `UploadModal` (`frontend/src/components/`): Dialogs with Escape-key dismissal and backdrop click handling. Resource previews open in a new browser tab via `resourceService.getPreviewUrl` (demo-mode samples fall back to a temporary blob URL); the former `PreviewModal` was removed.
