# PYQ_Hub

A fast, editorial-grade archive for SGSITS previous year question papers (PYQs), handwritten notes, lab manuals, and syllabi shared by seniors and peers.

## Core Capabilities

- **Public Browse, Preview & Download**: Anyone can search, filter, preview, and download PDFs and documents without creating an account.
- **Verified College Uploads & Ratings**: Users with an `@sgsits.ac.in` email can sign in via Email OTP to upload resources and cast thumbs-up / thumbs-down ratings.
- **14-Day Inactivity Session Expiry**: Device sessions remain active for returning students and automatically reset after 14 days of inactivity.
- **Dual-Mode Frontend**: Runs in an interactive local demo mode when hosted without Appwrite credentials, and connects seamlessly to Appwrite once `VITE_APPWRITE_*` variables are configured.

## Project Structure

```text
PYQ_Hub/
├── .github/workflows/             # GitHub Pages deploy + backend schema provisioning
├── backend/                       # Appwrite guard function + schema provisioning script
├── docs/                          # Project, architecture, ADR, and agent documentation
├── frontend/                      # Vite + React + TypeScript SPA
├── LICENSE                        # Apache 2.0 License
├── PLAN.md                        # Feasibility analysis and Appwrite architecture plan
└── README.md                      # Project overview
```

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

## Backend

The Appwrite backend lives in `backend/`: the `pyq-hub-guard` function (email-domain guard, daily inactivity sweep, vote recount) and the idempotent schema provisioning script. Provisioning, credentials, and operations are documented in [docs/operations/appwrite-backend.md](docs/operations/appwrite-backend.md).

For architecture, deployment, and feature details, see [docs/README.md](docs/README.md).

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
