# PYQ_Hub — Architecture & Implementation Plan

## 1. Feasibility Assessment (Appwrite + GitHub Pages)

### What Is Directly Feasible
- **Public browsing & downloading without sign-up**: Appwrite Databases and Storage support `Role.any()` read permissions. Unauthenticated visitors can search, filter, preview, and download PDFs/documents directly.
- **Email OTP authentication**: Appwrite `account.createEmailToken(ID.unique(), email)` + `account.createSession(userId, secret)` provides passwordless 6-digit email OTP verification per device.
- **Thumbs up / thumbs down ratings (signed-in only)**: A dedicated `votes` collection with a unique composite index on `(resourceId, userId)` and `Role.label('sgsits')` create permissions enforces one vote per verified student per resource.
- **GitHub Pages static hosting**: A static SPA (Vite + React/TypeScript or vanilla ES modules) deploys cleanly to GitHub Pages with zero backend server requirements; all Appwrite calls go directly from the browser over HTTPS using the Appwrite Web SDK.
- **60/120fps animations & circular theme reveal**:
  - **Circular theme transition** from the theme toggle button center is natively supported via the CSS View Transitions API (`document.startViewTransition`) + `clip-path: circle(var(--reveal-at) at var(--reveal-x) var(--reveal-y))` (observed directly on `akshaydongare.com`), with a clean instant fallback for browsers without View Transitions or when `prefers-reduced-motion: reduce` is active.
  - **Interactive particle network** (`eclubiitk.in` style) + **GSAP** scroll/entrance animations + all **10 Mystimer patterns** run smoothly on GPU-composited properties (`transform`, `opacity`, `clip-path`) and WebGL/Canvas2D.

### What Requires Workarounds & Known Limitations

1. **Email Domain Restriction (`@sgsits.ac.in`)**
   - **Constraint**: Appwrite does not have a built-in email domain allowlist on `createEmailToken`.
   - **Workaround**: Deploy an Appwrite Function triggered by the `users.*.create` event:
     - Check `email.split('@')[1]?.toLowerCase() === 'sgsits.ac.in'`.
     - If valid, attach the `sgsits` label via `users.updateLabels(userId, ['sgsits'])`.
     - If invalid, immediately delete the user via `users.delete(userId)`.
     - Configure collection/bucket `Create` permissions to `Role.label('sgsits')` so unlabelled users cannot upload or vote even if they somehow obtain a session.
   - **Unfixable Leak**: `createEmailToken` is a public client endpoint. A non-SGSITS actor calling the Appwrite API directly can trigger one OTP email to an arbitrary address before `users.*.create` runs and deletes the user. Appwrite's built-in rate limits are the only mitigation on the server side; the frontend also validates `@sgsits.ac.in` before calling the SDK.
   - **Eventual Consistency Race**: Because `users.*.create` runs asynchronously, there can be a ~0.5–2s delay (or cold-start delay) between user creation and the `sgsits` label appearing. After `createSession`, the frontend must poll `account.get()` briefly (with a smooth loading indicator) until `labels.includes('sgsits')` before enabling upload/vote actions, or retry on `401/403`.

2. **14-Day Inactivity Session Reset**
   - **Constraint**: Appwrite sessions have a fixed lifetime from creation, not a sliding inactivity TTL.
   - **Workaround**:
     - Set the Appwrite project's session duration to **365 days** (1 year, the maximum).
     - Appwrite maintains an `accessedAt` timestamp on each user, updated at most once every 24 hours on authenticated requests.
     - Run the **same Appwrite Function** on a daily cron schedule (e.g. `0 2 * * *`). It paginates all users (`Query.limit(100)` + `Query.cursorAfter`), checks `accessedAt` (falling back to `registration`), and calls `users.deleteSessions(userId)` for anyone inactive for `>= 14` days.
   - **Accuracy**: Accurate to approximately **±1 day** due to the 24-hour `accessedAt` update throttle and daily cron cadence.
   - **Client Handling**: Any `401` (`user_unauthorized`) response from Appwrite clears the local session state and prompts the OTP verification modal.

3. **Safe Vote Count Aggregation**
   - **Constraint**: If `resources` allows `Update` for all `label:sgsits` users so clients can increment `upvotes`/`downvotes`, any verified student could overwrite another student's resource title or file ID.
   - **Solution**: Keep `resources` `Update` restricted to `Role.user(uploaderId)` (or admins) and handle `upvotes`/`downvotes` recounting inside the Appwrite Function triggered by `databases.*.collections.votes.documents.*` (or compute counts on read if dataset is small). Using the unified Appwrite Function keeps data integrity strict without needing extra function slots.

4. **Appwrite Cloud Free Tier Considerations**
   - Appwrite Cloud Starter/Free plans cap total Functions, Storage (e.g., 2 GB), and monthly executions. Combining the `users.*.create` domain guard, daily inactivity cron, and optional vote-count sync into **one Appwrite Function** minimizes function quota usage. For large PDF archives (>2 GB), either compress/limit upload file size (e.g., 15–20 MB max per PDF) or upgrade storage.

---

## 2. Appwrite Backend Architecture

### 2.1 Auth Configuration
- **Method**: Email OTP (`account.createEmailToken` -> `account.createSession`).
- **Session Length**: `31536000` seconds (365 days) in Appwrite Console -> Auth -> Security.
- **Role / Label**: `sgsits` (assigned only by the server-side Function).

### 2.2 Database Schema (`pyq_hub_db`)

#### Collection: `resources`
| Attribute | Type | Size / Constraints | Notes |
|---|---|---|---|
| `title` | string | 160, required | e.g., `CS-301 End Sem 2024` |
| `subjectCode` | string | 24, required | e.g., `CS-301` |
| `subjectName` | string | 120, required | e.g., `Data Structures & Algorithms` |
| `department` | enum | `CSE`, `IT`, `ECE`, `EE`, `ME`, `CE`, `IP`, `EI`, `BM`, `OTHER` | Filter tab |
| `semester` | integer | 1–8, required | Filter tab |
| `resourceType` | enum | `PYQ`, `NOTES`, `HANDWRITTEN`, `LAB`, `SYLLABUS` | Filter badge |
| `examYear` | integer | 2010–2030, optional | Applicable for PYQs |
| `fileId` | string | 64, required | Appwrite Storage file ID |
| `fileName` | string | 255, required | Original filename |
| `fileSize` | integer | required | Bytes |
| `mimeType` | string | 120, required | `application/pdf`, etc. |
| `uploaderId` | string | 64, required | `$id` of uploader |
| `uploaderHandle` | string | 64, required | Derived prefix before `@sgsits.ac.in` |
| `upvotes` | integer | default `0` | Synced by Function |
| `downvotes` | integer | default `0` | Synced by Function |
| `downloads` | integer | default `0` | Optional download counter |

**Indexes**:
- Fulltext index on `title`, `subjectName`, `subjectCode` for instant search.
- Key indexes on `department`, `semester`, `resourceType`, `upvotes`, `$createdAt`.

**Permissions**:
- `Read`: `Role.any()`
- `Create`: `Role.label('sgsits')`
- `Update` / `Delete`: Document-level `Role.user(uploaderId)` (so only the uploader can delete their own upload via the Hold-to-Confirm action).

#### Collection: `votes`
| Attribute | Type | Constraints | Notes |
|---|---|---|---|
| `resourceId` | string | 64, required | Target `resources.$id` |
| `userId` | string | 64, required | Voter `$id` |
| `value` | integer | `-1` or `1`, required | `-1` = thumbs down, `1` = thumbs up |

**Indexes**:
- **Unique** composite key index on `(resourceId, userId)` — guarantees one vote per user per resource.

**Permissions**:
- `Read`: `Role.any()`
- `Create`: `Role.label('sgsits')`
- `Update` / `Delete`: Document-level `Role.user(userId)`

### 2.3 Storage Bucket (`pyq_files`)
- **Max File Size**: `20971520` (20 MB)
- **Allowed Extensions**: `pdf`, `doc`, `docx`, `ppt`, `pptx`, `png`, `jpg`, `jpeg`, `md`, `txt`
- **Permissions**:
  - `Read`: `Role.any()` (anyone can download without signing in)
  - `Create`: `Role.label('sgsits')`
  - `Delete`: File-level `Role.user(uploaderId)`

### 2.4 Unified Appwrite Function (`pyq-hub-guard`)
Single Node.js/TypeScript Appwrite Function handling three triggers:
1. **Event `users.*.create`**:
   - Reads `req.body` user payload.
   - Verifies `user.email.toLowerCase().endsWith('@sgsits.ac.in')` and exact domain match.
   - Calls `users.updateLabels(user.$id, ['sgsits'])` on match; otherwise calls `users.delete(user.$id)`.
2. **Schedule `0 2 * * *` (Daily 02:00 UTC)**:
   - Iterates all users in batches of 100 (`Query.limit(100)`, `Query.cursorAfter`).
   - Computes `lastActive = Date.parse(user.accessedAt || user.registration)`.
   - If `Date.now() - lastActive >= 14 * 24 * 60 * 60 * 1000`, calls `users.deleteSessions(user.$id)`.
3. **Event `databases.*.collections.votes.documents.*`**:
   - Queries `votes` for `resourceId` (`value == 1` and `value == -1`, using `Query.limit(1)` to read `total` efficiently) and updates `upvotes` / `downvotes` on `resources`.

---

## 3. Visual Design & Particle System

### 3.1 Theme System (`akshaydongare.com` fidelity)
- **Typography**: `Geist` (`--font-geist-sans`) for display & body, `Geist Mono` (`--font-geist-mono`) for uppercase tracked labels (`0.12em`–`0.15em`), `[ PYQ_Hub ]` wordmark, and metadata tags.
- **Light Mode (`[data-mode="light"]`)**:
  - Page background: `#FAF6EE` (warm cream)
  - Secondary panel: `#F3ECDD`
  - Card surface: `#FFFDF8` (hover `#F4F1EA`, shadow `0 4px 12px #1A1C130F`)
  - Primary ink: `#1A1C13`
  - Accent label ink: `#6B2A11` (burnt sienna)
  - Hairline rules: `#1A1C131A`
- **Dark Mode (`[data-mode="dark"]`)**:
  - Page background: `#07090F` (void) -> `#0D1117` (deep)
  - Card surface: `#1C2230` (hover `#0B0C13`)
  - Primary ink: `#FFFFFF`
  - Accent ink: `#6B9FD4` (slate blue)
  - Hairline rules: `#FFFFFF14`
- **Circular Theme Reveal**:
  - On toggle click, capture button center `(x, y)` and max viewport corner radius `r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))`.
  - Set `--reveal-x`, `--reveal-y`, `--reveal-r` on `<html>`, add `html.mode-switching`, and run `document.startViewTransition(() => toggleMode())`.
  - `::view-transition-new(root)` animates `clip-path: circle(var(--reveal-at) at var(--reveal-x) var(--reveal-y))` over `600ms cubic-bezier(0.4, 0, 0.2, 1)`.

### 3.2 Particle Network (`eclubiitk.in` + WebGL/Canvas2D + GSAP)
- Full-bleed fixed/hero **WebGL2 / Canvas2D** background layer (`pointer-events: none`) rendering:
  - Subtle architectural grid lines + floating circuit/knowledge nodes.
  - Dynamic proximity edges between nearby nodes and cursor-reactive repulsion/attraction.
  - Theme-aware palette: warm charcoal/sienna nodes on `#FAF6EE` light mode; crisp electric/slate-blue nodes on `#07090F` dark mode.
  - Optional telemetry readout in the corner (`60 FPS · NODES 48/48`) echoing `eclubiitk.in`.
  - Automatically pauses or reduces to static dots under `prefers-reduced-motion: reduce`.

---

## 4. Mystimer Motion Specification

All UI transitions strictly obey **Mystimer**:
- **Forbidden**: `ease`, `ease-in`, `ease-in-out`, `transition: all`, animating `width`/`height`/`top`/`left`/`margin`/`padding`.
- **Allowed Easings**:
  - `enter`: `cubic-bezier(0.2, 0.8, 0.2, 1)`
  - `exit`: `cubic-bezier(0.4, 0, 1, 1)`
  - `spring`: `cubic-bezier(0.34, 1.56, 0.64, 1)`
  - `standard`: `cubic-bezier(0.2, 0, 0, 1)`
  - `linear`: `linear`

| # | Mystimer Pattern | PYQ_Hub Component | Timing & Easing |
|---|---|---|---|
| 1 | **Toggle squash** | Dark/Light theme switch | Knob `scaleX(1.25)` mid-travel 180ms `spring`; track crossfade 150ms `standard`. |
| 2 | **Hold to confirm** | Delete uploaded PYQ/note | Fill 400ms `linear`, drain ≤200ms `exit`. |
| 3 | **Magnetic button** | Primary CTAs (`Upload PYQ`, `Sign In`, `Download`) | Lean 200ms `enter`, label moves `1.5×` button offset, return 250ms `spring` on `pointerleave`. |
| 4 | **Tab pill glide** | Department / Resource Type filter bar | 260ms `spring`, trailing edge delayed 60ms, `translateX` + `scaleX` only. |
| 5 | **Skeleton handoff** | Resource grid loading state | Shimmer 900ms `linear` loop; content fades in 200ms `enter`. |
| 6 | **Button to progress** | PDF upload & download button | Morph out 300ms `enter`, progress fill `linear`, morph back 200ms `exit` preserving horizontal center. |
| 7 | **Origin-aware menu** | Semester / Sort / Account dropdowns | `transform-origin` anchored to trigger; enter 250ms `enter` (`scale(0.92→1)` + opacity), exit 120ms `exit`. |
| 8 | **Search expand** | Header/toolbar search input | 300ms `enter` expand, icon exits 120ms `exit`, input focusable immediately. |
| 9 | **Velocity tilt** | Resource cards on scroll/pointer | `clamp(velocity * k, -12deg, 12deg)` per frame, return 250ms `spring`. Disabled under reduced motion. |
| 10 | **Liquid heart** | Thumbs Up / Thumbs Down rating buttons | Fill 600ms `enter` via `clip-path`, slosh `±4deg` 250ms `spring`, settle 150ms `exit`. |

---

## 5. GitHub Pages Deployment & Next Steps

1. Initialize Vite + React + TypeScript (or modular static bundle) at repository root.
2. Configure `base: '/PYQ_Hub/'` in `vite.config.ts` and use `HashRouter` (or copy `index.html` to `404.html`) for GitHub Pages SPA routing.
3. Add GitHub Actions workflow `.github/workflows/deploy.yml` to build and deploy `dist/` to `gh-pages`.
4. Provision Appwrite project, collections (`resources`, `votes`), bucket (`pyq_files`), and deploy `pyq-hub-guard` function.
5. Reference `example/` for exact visual tokens, circular theme reveal, WebGL/Canvas2D particle network, GSAP integration, and all 10 Mystimer patterns.
