# PYQ_Hub

**An open academic archive for SGSITS Indore — previous year question papers, handwritten notes, lab manuals, and syllabi.**

[Live Site](https://aariso0.github.io/PYQ_Hub/) · [Documentation](docs/README.md) · [Architecture](docs/architecture/system-overview.md) · [License](LICENSE)

| Light Mode | Dark Mode |
|:---:|:---:|
| ![PYQ_Hub home in light mode](docs/screenshots/home-light.png) | ![PYQ_Hub home in dark mode](docs/screenshots/home-dark.png) |

*The home page in light and dark mode.*

![PYQ_Hub archive page](docs/screenshots/archive.png)

*The public archive with search, filters, and resource cards.*

## Highlights

- **Public archive** — Search, filter by department, resource type, and semester, sort results, preview in a new tab, and download files without an account.
- **Verified uploads, owner editing & ratings** — `@sgsits.ac.in` students sign in with a 6-digit Email OTP to upload resources, edit their own uploads (details or replacement file), and cast thumbs-up / thumbs-down votes.
- **14-day inactivity expiry** — Device sessions persist for returning students and are reset after 14 days of inactivity by a daily backend sweep.
- **Dual-mode frontend** — Runs immediately in Local Demo Mode; switches to Appwrite Live Mode when `VITE_APPWRITE_*` variables are configured.
- **Editorial UI & motion** — Circular theme reveal, orbital branch centerpiece, reactive particle grid, GSAP entrances, and full reduced-motion support.

## Quick Start

Requires Node.js 22+ and npm.

```bash
cd frontend
npm install
npm run dev
```

Demo Mode works without any configuration. For Appwrite Live Mode, copy `frontend/.env.example` to `frontend/.env` and fill in the `VITE_APPWRITE_*` values.

```bash
npm run build
npm run preview
```

## Tech Stack

React 19 · TypeScript · Vite 6 · GSAP · Appwrite Web SDK 30 · Appwrite Cloud (Auth, Databases, Storage, Functions) · GitHub Pages.  
Verified versions are listed in [docs/architecture/technology-stack.md](docs/architecture/technology-stack.md).

## Project Structure

```text
PYQ_Hub/
├── .github/workflows/      # GitHub Pages deploy + Appwrite schema provisioning
├── backend/                # pyq-hub-guard function + schema provisioning script
├── docs/                   # Architecture, features, operations, ADRs, agent docs, screenshots
├── frontend/               # Vite + React + TypeScript SPA
├── PLAN.md                 # Architecture & implementation plan
├── LICENSE                 # Apache License 2.0
└── README.md
```

## Backend

A single `pyq-hub-guard` Appwrite Function handles the `@sgsits.ac.in` domain guard (labels valid users, deletes others), the daily 14-day inactivity session sweep, and vote recounts. Schema provisioning lives in `backend/provision/setup.mjs` and runs through a manual workflow. See [docs/operations/appwrite-backend.md](docs/operations/appwrite-backend.md) and [docs/operations/github-pages-deployment.md](docs/operations/github-pages-deployment.md).

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
