# Technology Stack

Authoritative dependency and toolchain versions verified from [frontend/package.json](../../frontend/package.json) and [.github/workflows/deploy.yml](../../.github/workflows/deploy.yml).

## Frontend

- **Language**: TypeScript `^5.7.3`
- **UI Framework**: React `^19.0.0` (`react-dom` `^19.0.0`)
- **Build Tool & Dev Server**: Vite `^6.0.11` (`@vitejs/plugin-react` `^4.3.4`)
- **Animation**: GSAP `^3.12.7` (`@gsap/react` `^2.1.2`, `ScrollTrigger`)
- **Backend SDK**: Appwrite Web SDK `^30.1.0` (`appwrite`; targets Appwrite server 2.7.x on Cloud)
- **Typography**: `Geist` and `Geist Mono` (via Google Fonts)

## Backend

- **Platform**: Appwrite Cloud `2.8.1` (region `sgp`), verified from live API responses
- **Guard Function**: `pyq-hub-guard`, runtime `node-22`, zero-dependency ESM (global `fetch`), no build step
- **Schema Provisioning**: Node.js `22` ESM script (`backend/provision/setup.mjs`), zero dependencies
- **Web SDK compatibility**: `appwrite@^17` is incompatible with the 2.8.1 cookie-based session model (verified live: session creation returns an empty body `secret`). The frontend uses `30.1.0`, which implements the browser cookie + `X-Fallback-Cookies`/localStorage flow. See [ADR 0004](../adr/0004-appwrite-web-sdk-30-cookie-sessions.md).

## Hosting & CI/CD

- **Hosting**: GitHub Pages (`https://aariso0.github.io/PYQ_Hub/`)
- **CI/CD**: GitHub Actions (`ubuntu-latest`, Node.js `22`) — frontend deploy plus manual backend schema provisioning
