# 0001: Dual-Mode Appwrite and Local Demo Frontend Adapter

- Status: Accepted
- Date: 2026-12-18

## Context

PYQ_Hub is being built and hosted frontend-first on GitHub Pages before the Appwrite project, collections, storage bucket, and server-side guard function are provisioned. A frontend that hard-requires Appwrite credentials would fail or show broken empty states when deployed initially.

## Decision

Build `frontend/` with Vite + React + TypeScript and route all auth, resource listing, upload, voting, deletion, preview, and download operations through `frontend/src/services/resourceService.ts`. When `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID` are both set, the adapter calls the `appwrite` Web SDK; otherwise it runs in a `localStorage`-backed demo mode with seeded SGSITS resources and client-side file blobs.

## Alternatives Considered

- **Hard-require Appwrite credentials**: Rejected because the site cannot function until backend provisioning is complete.
- **Static-only UI with disabled auth/upload**: Rejected because interactive flows (OTP modal, uploads, voting, hold-to-delete) could not be tested or demonstrated on the live GitHub Pages deployment.

## Consequences

- The GitHub Pages deployment is immediately interactive from day one.
- Switching to live Appwrite requires only setting `VITE_APPWRITE_*` repository variables and re-running the GitHub Actions workflow.
- Both code paths must be kept aligned with `PLAN.md` schema types in `frontend/src/types/resource.ts`.
