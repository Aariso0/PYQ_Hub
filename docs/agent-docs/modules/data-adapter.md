# Data Adapter (`resourceService`)

## Source Files

- `frontend/src/types/resource.ts`: Domain enums (`DEPARTMENTS`, `RESOURCE_TYPES`, `SEMESTERS`, `ALLOWED_EXTENSIONS`, `MAX_FILE_SIZE_BYTES`) and interfaces (`ResourceItem`, `UserSession`, `UploadPayload`, `ResourceUpdatePayload`).
- `frontend/src/services/appwriteClient.ts`: Reads `VITE_APPWRITE_*` env vars, sets `isAppwriteConfigured`, and initializes `Client`, `Account`, `Databases`, and `Storage`.
- `frontend/src/services/resourceService.ts`: Implements `resourceService` for both `appwrite` and `demo` modes.
- `frontend/src/data/sampleResources.ts`: Seeded `SAMPLE_RESOURCES` with inline `demoContent` for preview/download in demo mode.

## Key Behaviors

- **Mode Selection**: `resourceService.mode` is `'appwrite'` when both `VITE_APPWRITE_ENDPOINT` and `VITE_APPWRITE_PROJECT_ID` are non-empty; otherwise `'demo'`.
- **Domain Enforcement**: `isValidSgsitsEmail` checks exact `@sgsits.ac.in` domain before calling `account.createEmailToken`.
- **Eventual Consistency**: `verifyEmailOtp` in Appwrite mode calls `waitForSgsitsLabel` (up to 8 attempts, 450ms apart) to wait for the server-side `pyq-hub-guard` function to attach the `sgsits` label.
- **401 Recovery**: Any `401` response from Appwrite throws `SessionExpiredError`, which `App.tsx` catches to clear local session state and re-open `AuthModal`.
- **Demo Persistence**: Demo mode stores session under `pyq_hub_demo_session` and resources under `pyq_hub_demo_resources` in `localStorage`.
- **SDK 30 Upload API**: `uploadResource` uses the object-parameter form of `storage.createFile` (`{ bucketId, fileId, file, permissions, onProgress }`). The deprecated positional form inserted a `folder` string at the old progress-callback position and fails type-checking.
- **Owner Edit & File Replacement**: `updateResource(item, payload, session, onProgress?)` updates metadata with `databases.updateDocument` (allowed by the document's owner-only `Permission.update(Role.user(uploaderId))`). When `payload.file` is provided it uploads a new storage file with `read(any)` + `delete(user)` for the signed-in session, writes the new `fileId`/`fileName`/`fileSize`/`mimeType` into the same document update, then best-effort deletes the old storage file; if the document update fails the new file is best-effort deleted. `updateDocument` is typed against `Models.DefaultDocument` so custom attributes pass type-checking. Demo mode updates the `localStorage` entry, swaps `localObjectUrl`, revokes the previous object URL, and recomputes `demoContent` for text files.
- **SDK 30 Sessions**: On Appwrite 2.x the browser SDK authenticates via HttpOnly cookies plus an `X-Fallback-Cookies`/localStorage mechanism; the body `secret` is always empty. Node-based scripts cannot replicate authenticated SDK flows (see `modules/appwrite-backend.md`).
