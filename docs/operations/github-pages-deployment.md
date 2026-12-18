# GitHub Pages Deployment

## Configuration

- **Vite Base Path**: `frontend/vite.config.ts` sets `base: '/PYQ_Hub/'` for deployment at `https://aariso0.github.io/PYQ_Hub/`.
- **Workflow**: [.github/workflows/deploy.yml](../../.github/workflows/deploy.yml) runs on pushes to `main` touching `frontend/**` or the workflow file itself, as well as manual `workflow_dispatch`.
- **SPA Fallback**: The build job copies `frontend/dist/index.html` to `frontend/dist/404.html` before uploading the Pages artifact.

## Enabling GitHub Pages in Repository Settings

1. Go to **Settings -> Pages** in the GitHub repository.
2. Under **Build and deployment -> Source**, select **GitHub Actions**.

## Wiring Live Appwrite Credentials

Add the following **Repository Variables** under **Settings -> Secrets and variables -> Actions -> Variables** (these are baked into the public bundle at build time; none of them are secrets):

| Variable | Value |
|---|---|
| `VITE_APPWRITE_ENDPOINT` | `https://sgp.cloud.appwrite.io/v1` |
| `VITE_APPWRITE_PROJECT_ID` | `6b255a870021325ba51c` |
| `VITE_APPWRITE_DATABASE_ID` | `pyq_hub_db` (optional; code default) |
| `VITE_APPWRITE_RESOURCES_COLLECTION_ID` | `resources` (optional; code default) |
| `VITE_APPWRITE_VOTES_COLLECTION_ID` | `votes` (optional; code default) |
| `VITE_APPWRITE_BUCKET_ID` | `pyq_files` (optional; code default) |

Re-run the **Deploy Frontend to GitHub Pages** workflow after setting these variables to switch from Demo Mode to Appwrite Live Mode.

## Backend Schema Provisioning

The database schema is created by the **Provision Appwrite Backend Schema** workflow (manual `workflow_dispatch`). It requires one **Repository secret**:

| Secret | Value |
|---|---|
| `APPWRITE_PROVISION_API_KEY` | An Appwrite Console API key scoped to `collections.read/write`, `attributes.read/write`, `indexes.read/write`, `databases.read`, `documents.read/write` |

See [Appwrite Backend Operations](appwrite-backend.md) for the full provisioning record, key rotation, and known platform constraints.
