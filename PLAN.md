# PYQ_Hub — Architecture & Implementation Plan

> Final implemented architecture for the live app at https://aariso0.github.io/PYQ_Hub/, verified against the repository implementation and Appwrite Cloud 2.8.1 behavior.

## 1. Feasibility Assessment (Appwrite + GitHub Pages)

### What Shipped Directly
- **Public browsing, preview & download without sign-up**: Appwrite Databases and Storage use `read("any")` permissions, so visitors can search, filter, preview, and download resources anonymously.
- **Email OTP authentication**: `account.createEmailToken(ID.unique(), email)` + `account.createSession(userId, secret)` provides passwordless 6-digit Email OTP verification per device.
- **Signed-in ratings**: A `votes` collection with a unique composite index on `(resourceId, userId)` and `label:sgsits` create permission allows one vote per verified student per resource.
- **GitHub Pages static hosting**: The Vite + React + TypeScript SPA lives in `frontend/` and deploys with zero server infrastructure; all Appwrite calls go directly from the browser over HTTPS using the Appwrite Web SDK.
- **Motion system**: Circular View Transitions theme reveal, SVG orbital branch centerpiece, Canvas2D particle network with reactive grid, GSAP entrances, and all 10 Mystimer patterns run on GPU-composited properties. `prefers-reduced-motion: reduce` disables animations and collapses transitions.

### Verified Workarounds & Known Limitations

1. **Email Domain Restriction (`@sgsits.ac.in`)**
   - **Constraint**: Appwrite has no built-in email domain allowlist on `createEmailToken`.
   - **Implementation**: The unified `pyq-hub-guard` Function subscribes to `users.*.create`, checks for an exact `sgsits.ac.in` domain, attaches the `sgsits` label to valid users, and deletes non-college users. Collection and bucket `Create` permissions require `Role.label('sgsits')`, so client e-mail validation is only a convenience, not the trust boundary.
   - **Unfixable leak**: `createEmailToken` is a public client endpoint; a non-SGSITS actor calling the API directly can trigger an OTP email before the event handler deletes the user. Appwrite rate limits are the only server-side mitigation.
   - **Eventual consistency race**: The label is attached asynchronously after user creation. `verifyEmailOtp` polls `account.get()` for the `sgsits` label (up to 8 attempts, 450 ms apart) after session creation before enabling uploads and votes.

2. **14-Day Inactivity Session Reset**
   - **Constraint**: Appwrite sessions do not support a sliding inactivity TTL.
   - **Implementation**: Project session duration is set to **31536000 seconds (365 days)**. The guard function runs on Appwrite's daily `interval: 1440` schedule (cron expressions are unavailable on the current plan; precision is ±1 day). It paginates all users in batches of 100, uses `accessedAt` (falling back to `registration`), and calls `users.deleteSessions(userId)` for users inactive for 14 days or more.
   - **Client handling**: Any `401` response throws `SessionExpiredError`, clears local session state, and re-opens the OTP modal. Demo Mode includes a `Simulate 14d Reset (401)` account-menu action.

3. **Safe Vote Count Aggregation**
   - **Constraint**: Letting all `label:sgsits` users update `resources` would allow overwriting another student's title or file ID.
   - **Implementation**: Collection permissions allow public read and `label:sgsits` create; uploaded documents carry document-level permissions for the uploader (`update` / `delete` for `Role.user(uploaderId)`). The guard function subscribes to the `databases.*` wildcard, strictly dispatches vote-shaped payloads only, and recounts `upvotes` / `downvotes` on the target resource. Concurrent votes can drift by one and self-heal on the next event.

4. **Appwrite 2.8.1 Session Model**
   - Client session creation returns an empty body `secret`; the credential arrives as an HttpOnly `a_session_<projectId>` cookie plus the CORS-exposed `X-Fallback-Cookies` header.
   - `appwrite@^17` cannot authenticate under this model; the frontend uses `appwrite@^30.1.0`, which implements the browser cookie + localStorage fallback flow (see [ADR 0004](docs/adr/0004-appwrite-web-sdk-30-cookie-sessions.md)).

5. **Appwrite Cloud Plan Limits**
   - Combining the domain guard, daily inactivity sweep, and vote recount into **one** Appwrite Function (`pyq-hub-guard`) minimizes function quota usage.
   - Storage is capped at 20 MB per file and allowed extensions are limited to `pdf, doc, docx, ppt, pptx, png, jpg, jpeg, md, txt`.

---

## 2. Appwrite Backend Architecture

### 2.1 Auth Configuration
- **Method**: Email OTP (`account.createEmailToken` -> `account.createSession`).
- **Session duration**: `31536000` seconds (365 days) in the Appwrite project security settings.
- **Label**: `sgsits`, assigned only by the server-side guard function.

### 2.2 Database Schema (`pyq_hub_db`, legacy/classic database API)

#### Collection: `resources`
| Attribute | Type | Constraints | Notes |
|---|---|---|---|
| `title` | string | 160, required | e.g. `CS-301 End Sem 2024` |
| `subjectCode` | string | 24, required | e.g. `CS-301` |
| `subjectName` | string | 120, required | e.g. `Data Structures & Algorithms` |
| `department` | enum | optional; `CSE`, `IT`, `ECE`, `EE`, `ME`, `CE`, `IP`, `EI`, `BM`, `OTHER` | Required by the upload form |
| `semester` | integer | 1–8, required | Filter |
| `resourceType` | enum | optional; `PYQ`, `NOTES`, `HANDWRITTEN`, `LAB`, `SYLLABUS` | Required by the upload form |
| `examYear` | integer | 2010–2030, optional | Shown for PYQs |
| `fileId` | string | 64, required | Appwrite Storage file ID |
| `fileName` | string | 255, required | Original filename |
| `fileSize` | integer | required | Bytes |
| `mimeType` | string | 120, required | e.g. `application/pdf` |
| `uploaderId` | string | 64, required | Uploader `$id` |
| `uploaderHandle` | string | 64, required | Email prefix before `@sgsits.ac.in` |
| `upvotes` | integer | default `0` | Synced by the guard function |
| `downvotes` | integer | default `0` | Synced by the guard function |

**Indexes**: `fulltext_search` on `title`, `subjectName`, `subjectCode`; key indexes `idx_department`, `idx_semester`, `idx_resource_type`, `idx_upvotes`. The `idx_created` index on `$createdAt` is rejected by the API (system attributes cannot be indexed), logged as a non-fatal warning; the frontend sorts by `$createdAt` without an index.

**Permissions**: Collection permissions are `read("any")` + `create("label:sgsits")` with document-level security enabled. The frontend creates each document with `read(any)`, `update(user)`, and `delete(user)` for the uploader. There is no `downloads` attribute; the download counter was intentionally removed.

#### Collection: `votes`
| Attribute | Type | Constraints | Notes |
|---|---|---|---|
| `resourceId` | string | 64, required | Target `resources.$id` |
| `userId` | string | 64, required | Voter `$id` |
| `value` | integer | required; `-1` or `1` | `-1` = thumbs down, `1` = thumbs up |

**Indexes**: unique composite key `unique_vote` on `(resourceId, userId)`.

**Permissions**: Collection permissions are `read("any")` + `create("label:sgsits")` with document-level security enabled. Documents carry `read(any)`, `update(user)`, and `delete(user)` for the voter.

### 2.3 Storage Bucket (`pyq_files`)
- **Max file size**: `20971520` bytes (20 MB).
- **Allowed extensions**: `pdf`, `doc`, `docx`, `ppt`, `pptx`, `png`, `jpg`, `jpeg`, `md`, `txt`.
- **Permissions**: `read("any")` for public preview/download; `create("label:sgsits")`; file-level delete permission for the uploader (`Role.user(uploaderId)`).

### 2.4 Unified Appwrite Function (`pyq-hub-guard`)
Single Node.js 22 ESM function with zero runtime dependencies (uses global `fetch`), default-export handler, entrypoint `src/main.js`.

**Triggers**
- Events: `users.*.create` and `databases.*` (the legacy database fires document events only under the broad `databases.*` prefix).
- Schedule: `interval: 1440` (daily, Appwrite-chosen slot) for the inactivity sweep.

**Dispatch (content-based, strict)**
1. **Vote event** (`payload.resourceId` present and `payload.value` is `1` or `-1`): counts `votes` documents for the resource with `value == 1` and `value == -1` (`limit=1`, `total=true`), then patches `upvotes` / `downvotes` on the `resources` document. A `404` for a deleted resource is logged and ignored.
2. **User creation event** (payload carries an `email` with `@`): fetches the user; non-`@sgsits.ac.in` users are deleted; valid users receive the `sgsits` label via `PUT /users/{id}/labels`.
3. **Unrecognized payload** (including echoed resource update events): logged and ignored.
4. **Empty payload** (scheduled execution): paginates all users (`limit=100`, `offset`), computes `Date.parse(accessedAt || registration)`, and deletes sessions for users inactive for `>= 14` days.

Top-level errors are logged via `error()` and returned as `{ ok: false, message }` JSON so event executions never crash-loop.

### 2.5 Provisioning & Keys
- **Provisioning script**: `backend/provision/setup.mjs` — idempotent, zero-dependency Node.js ESM script reading `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_API_KEY` (and optional `APPWRITE_DATABASE_ID`, default `pyq_hub_db`). It creates collections, attributes, and indexes, polls attribute readiness, runs a create/delete smoke test on a fixed-ID `resources` document, and supports a read-only `--check` audit.
- **Workflow**: `.github/workflows/provision-backend.yml` is manual (`workflow_dispatch`) only, using the `APPWRITE_PROVISION_API_KEY` repository secret. Required scopes: `collections.write`, `attributes.write`, `indexes.write`, `documents.write`; read scopes are optional for auditing and conflict pre-checks.
- **Guard function secret**: `PYQ_GUARD_API_KEY` with `users.read`, `users.write`, `sessions.read`, `sessions.write`, `databases.read`, `databases.write`. Runtime-injected `APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID` provide the API endpoint and project ID.

---

## 3. Frontend Architecture & Design System

### 3.1 Application Structure
- **Location & build**: `frontend/` is a Vite 6 + React 19 + TypeScript 5 SPA. `vite.config.ts` sets `base: '/PYQ_Hub/'`.
- **Routing**: Hash-based routes in `App.tsx` — `#/` (home), `#/archive/:DEPT` (archive, including `ALL`), and `#/about`.
- **Pages**: `HomePage` (hero, orbital centerpiece, feature stats), `ArchivePage` (branch bar, resource-type tabs, search with recommendations, semester and sort origin-aware menus, resource grid or empty/skeleton states), `AboutPage`.
- **Components**: `Navbar`, `ThemeToggle`, `MagneticButton`, `OrbitalSun`, `ParticleField`, `ResourceCard`, `TabStrip`, `AuthModal`, `UploadModal`.
- **Data layer**: `frontend/src/services/resourceService.ts` implements a dual-mode adapter:
  - **Local Demo Mode** (default when `VITE_APPWRITE_ENDPOINT` or `VITE_APPWRITE_PROJECT_ID` is unset): seeds sample resources, persists uploads/votes/sessions in `localStorage`, and generates local preview/download blobs.
  - **Appwrite Live Mode** (both variables set): uses Appwrite Auth, Databases (`pyq_hub_db`), and Storage (`pyq_files`) through `appwrite@^30.1.0`.
- **Configuration**: optional `VITE_APPWRITE_DATABASE_ID`, `VITE_APPWRITE_RESOURCES_COLLECTION_ID`, `VITE_APPWRITE_VOTES_COLLECTION_ID`, and `VITE_APPWRITE_BUCKET_ID` override code defaults (`pyq_hub_db`, `resources`, `votes`, `pyq_files`).

### 3.2 Product Behavior
- **Public browsing**: Filter by department (`ALL`, `CSE`, `IT`, `ECE`, `EE`, `ME`, `CE`, `IP`, `EI`, `BM`, `OTHER`), resource type (`ALL`, `PYQ`, `NOTES`, `HANDWRITTEN`, `LAB`, `SYLLABUS`), and semester (`ALL`, `1–8`); search by title/subject code/subject name/department/uploader; sort by **Newest** or **Top Rated**. Clicking a resource card opens its preview in a new tab (interactive buttons keep their own actions); the eye button is the keyboard-accessible preview path.
- **Auth & uploads**: exact `@sgsits.ac.in` check before OTP; upload form validates title, subject code/name, department, semester, resource type, optional exam year, and file extension plus 20 MB size limit; drag-and-drop or picker.
- **Ratings & deletion**: voting toggles `1` / `-1` / no vote; owners see `Hold to Delete` (3400 ms hold) on their resources, which deletes the database document and storage file.

### 3.3 Theme & Visual Design
- **Typography**: `Geist` for display/body, `Geist Mono` for tracked uppercase labels (`[ PYQ_Hub ]`, badges, telemetry).
- **Light Mode (`[data-mode="light"]`)**: page background `#FAF6EE`, secondary panel `#F3ECDD`, card `#FFFDF8` (hover `#F4F1EA`, shadow `0 4px 12px #1A1C130F`), primary ink `#1A1C13`, accent `#6B2A11`.
- **Dark Mode (`[data-mode="dark"]`)**: page background `#07090F` / deep `#0D1117`, card `#1C2230` (hover `#141925`), ink `#FFFFFF`, accent `#6B9FD4`.
- **Circular theme reveal**: the toggle computes `--reveal-x`, `--reveal-y`, and max corner radius `--reveal-r`, adds `html.mode-switching`, and calls `document.startViewTransition(...)` so the new root reveals via `clip-path: circle(...)` over 600 ms. Browsers without View Transitions or with reduced motion fall back to an instant switch.
- **Orbital centerpiece (`OrbitalSun`)**: inline SVG orbital system with a theme-adaptive sun core (`SGSITS`), 5 tilted orbit rings, 8 revolving college-branch nodes (`CSE`, `IT`, `CE`, `ECE`, `IP`, `EE`, `EI`, `BM`), pointer-reactive sun/node physics, and color-themed motion trails. GSAP handles the entrance; `prefers-reduced-motion` freezes orbiting.
- **Particle field (`ParticleField`)**: fixed Canvas2D background with 44 floating nodes (24 under 768 px), proximity lines, pointer repulsion, live FPS/node telemetry (`44/44` or `24/24`), and route-driven reactive grids: none on home, square grid on archive, 45° grid on about.

### 3.4 Mystimer Motion Specification
All UI transitions follow **Mystimer**:
- **Forbidden**: `ease`, `ease-in`, `ease-in-out`, `transition: all`, animating layout properties such as `width`/`height`/`top`/`left`/`margin`/`padding` (except unavoidable accordion/search internals where already implemented).
- **Allowed easings**:
  - `enter`: `cubic-bezier(0.2, 0.8, 0.2, 1)`
  - `exit`: `cubic-bezier(0.4, 0, 1, 1)`
  - `spring`: `cubic-bezier(0.34, 1.56, 0.64, 1)`
  - `standard`: `cubic-bezier(0.2, 0, 0, 1)`
  - `linear`: `linear`

| # | Mystimer Pattern | PYQ_Hub Component | Timing & Easing |
|---|---|---|---|
| 1 | **Toggle squash** | Dark/Light theme switch | Knob squash 180 ms `spring`; track crossfade 150 ms `standard`; circular reveal 600 ms `standard`. |
| 2 | **Hold to confirm** | Delete uploaded resource | Hold fill 3400 ms `linear`; drain 180 ms `exit`. |
| 3 | **Magnetic button** | Primary CTAs (`Browse Archive`, `Upload`, `Sign in`, `Download`) | Pointer lean 200 ms `enter`; return 250 ms `spring`. |
| 4 | **Tab pill glide** | Resource-type filter strip | 260 ms `spring` using `translateX` + `scaleX`. |
| 5 | **Skeleton handoff** | Resource grid loading state | Shimmer 900 ms `linear` loop; card content fades in 200 ms `enter`. |
| 6 | **Button to progress** | Upload & download buttons | Progress fill via `scaleX`; state handoff with Mystimer easings. |
| 7 | **Origin-aware menu** | Semester, Sort, Account dropdowns | `transform-origin` anchored to trigger; enter 250 ms `enter`, exit 120 ms `exit`. |
| 8 | **Search expand** | Archive search input + recommendations | Expand 300 ms `enter`; icon/menu exit 120 ms `exit`. |
| 9 | **Velocity tilt** | Resource cards on pointer movement | `clamp(vx * 0.45, -12deg, 12deg)` per move, return 250 ms `spring`; disabled under reduced motion. |
| 10 | **Liquid heart** | Thumbs Up / Thumbs Down vote buttons | Fill 600 ms `enter` via `clip-path`; slosh ±4° 250 ms `spring`; settled color transition 150 ms. |

---

## 4. GitHub Pages Deployment & Operations

1. **Frontend code**: Vite + React + TypeScript lives in `frontend/`.
2. **Routing**: `base: '/PYQ_Hub/'` plus hash routes; the deploy workflow copies `frontend/dist/index.html` to `frontend/dist/404.html`.
3. **Workflow**: `.github/workflows/deploy.yml` runs on pushes to `main` touching `frontend/**` or the workflow, and on manual `workflow_dispatch`. It uses Node.js 22, `npm ci`, `npm run build`, and GitHub Pages Actions (`configure-pages`, `upload-pages-artifact`, `deploy-pages`) to publish `frontend/dist`.
4. **Repository variables**: `VITE_APPWRITE_ENDPOINT`, `VITE_APPWRITE_PROJECT_ID`, and optional ID overrides are set as Actions repository variables; rebuild/redeploy after changing them. See [docs/operations/github-pages-deployment.md](docs/operations/github-pages-deployment.md).
5. **Appwrite backend**: project, collections (`resources`, `votes`), bucket (`pyq_files`), and function (`pyq-hub-guard`) are provisioned; schema provisioning is repeatable through the manual workflow and script. See [docs/operations/appwrite-backend.md](docs/operations/appwrite-backend.md).
6. **Visual system**: theme tokens, circular reveal, orbital centerpiece, particle field, GSAP entrances, and all 10 Mystimer patterns are implemented in `frontend/src`.
