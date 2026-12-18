# GitHub Pages Deployment

## Configuration

- **Vite Base Path**: `frontend/vite.config.ts` sets `base: '/PYQ_Hub/'` for deployment at `https://aariso0.github.io/PYQ_Hub/`.
- **Workflow**: [.github/workflows/deploy.yml](../../.github/workflows/deploy.yml) runs on pushes to `main` touching `frontend/**` or the workflow file itself, as well as manual `workflow_dispatch`.
- **SPA Fallback**: The build job copies `frontend/dist/index.html` to `frontend/dist/404.html` before uploading the Pages artifact.

## Enabling GitHub Pages in Repository Settings

1. Go to **Settings -> Pages** in the GitHub repository.
2. Under **Build and deployment -> Source**, select **GitHub Actions**.

## Wiring Live Appwrite Credentials

When the Appwrite backend is ready, add the following **Repository Variables** under **Settings -> Secrets and variables -> Actions -> Variables**:

- `VITE_APPWRITE_ENDPOINT`
- `VITE_APPWRITE_PROJECT_ID`
- `VITE_APPWRITE_DATABASE_ID` (defaults to `pyq_hub_db`)
- `VITE_APPWRITE_RESOURCES_COLLECTION_ID` (defaults to `resources`)
- `VITE_APPWRITE_VOTES_COLLECTION_ID` (defaults to `votes`)
- `VITE_APPWRITE_BUCKET_ID` (defaults to `pyq_files`)

Re-run the **Deploy Frontend to GitHub Pages** workflow after setting these variables to switch from Demo Mode to Appwrite Live Mode.
