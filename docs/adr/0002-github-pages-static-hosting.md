# 0002: Static Frontend in `./frontend` Hosted on GitHub Pages

- Status: Accepted
- Date: 2026-12-18

## Context

The repository will eventually house both the frontend SPA and Appwrite backend function code, while keeping the local `example/` reference directory untracked (`.gitignore`). The initial deployment targets GitHub Pages at the default project URL `https://aariso0.github.io/PYQ_Hub/`.

## Decision

Isolate the frontend application inside `frontend/`, configure `base: '/PYQ_Hub/'` in `frontend/vite.config.ts`, add `example/` to `.gitignore`, and deploy `frontend/dist` via `.github/workflows/deploy.yml` using GitHub Actions (`actions/deploy-pages@v4`).

## Alternatives Considered

- **Scaffolding at repository root**: Rejected to keep a clean boundary for future Appwrite function code.
- **Custom domain `base: '/'`**: Rejected per deployment target (`https://aariso0.github.io/PYQ_Hub/`).

## Consequences

- All frontend build commands and `npm` dependencies live under `frontend/`.
- If a custom domain is adopted later, `base` in `frontend/vite.config.ts` must be updated to `'/'`.
