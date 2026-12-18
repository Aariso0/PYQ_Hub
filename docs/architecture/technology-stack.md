# Technology Stack

Authoritative dependency and toolchain versions verified from [frontend/package.json](../../frontend/package.json) and [.github/workflows/deploy.yml](../../.github/workflows/deploy.yml).

## Frontend

- **Language**: TypeScript `^5.7.3`
- **UI Framework**: React `^19.0.0` (`react-dom` `^19.0.0`)
- **Build Tool & Dev Server**: Vite `^6.0.11` (`@vitejs/plugin-react` `^4.3.4`)
- **Animation**: GSAP `^3.12.7` (`@gsap/react` `^2.1.2`, `ScrollTrigger`)
- **Backend SDK**: Appwrite Web SDK `^17.0.0` (`appwrite`)
- **Typography**: `Geist` and `Geist Mono` (via Google Fonts)

## Hosting & CI/CD

- **Hosting**: GitHub Pages (`https://aariso0.github.io/PYQ_Hub/`)
- **CI/CD**: GitHub Actions (`ubuntu-latest`, Node.js `22`)
