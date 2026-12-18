# Appwrite Backend (`pyq-hub-guard` + Provisioning)

## Source Files

- `backend/functions/pyq-hub-guard/src/main.js`: Guard function handler (ESM, zero dependencies, global `fetch`).
- `backend/functions/pyq-hub-guard/package.json`: Package metadata only (`"type": "module"`); no dependencies by design.
- `backend/provision/setup.mjs`: Idempotent schema provisioning script (collections, attributes, indexes, smoke test, `--check` mode).

## Live Resource IDs

| Resource | ID |
|---|---|
| Project | `6b255a870021325ba51c` (region `sgp`, server `2.8.1`) |
| API endpoint | `https://sgp.cloud.appwrite.io/v1` |
| Database | `pyq_hub_db` (classic/legacy API — required by the frontend Web SDK) |
| Collections | `resources`, `votes` (created by provisioning script) |
| Bucket | `pyq_files` |
| Function | `pyq-hub-guard` (`node-22`, entrypoint `src/main.js`, `interval: 1440`, timeout 300, logging on) |
| Guard API key | `pyq-hub-guard-key` → function secret variable `PYQ_GUARD_API_KEY` |
| Web platform | `pyq-hub-github-pages` → `aariso0.github.io` |

## Function Dispatch Logic

`parseRequestBody` accepts string or object bodies and unwraps a nested `payload` key. Dispatch is strict so the broad `databases.*` event subscription is safe (vote-shaped payloads recount, user-shaped payloads guard, everything else is ignored):

1. `payload.resourceId !== undefined && (payload.value === 1 || payload.value === -1)` → `recountResource`: two `GET /databases/.../documents` calls with `queries[0]=equal resourceId`, `queries[1]=equal value` (1 then -1), `limit=1`, `total=true`; reads `total` from each response; then `PATCH` on the `resources` document with body `{ data: { upvotes, downvotes } }`. A 404 on the resource (deleted) is logged and ignored.
2. `typeof payload.email === 'string' && payload.email.includes('@')` → `guardUser`: `GET /users/{id}` (id from `payload.userId || payload.$id`); email domain must equal `sgsits.ac.in` exactly (`split('@')` length 2); invalid → `DELETE /users/{id}`; valid → `PUT /users/{id}/labels` with existing labels minus `sgsits`, plus `sgsits`. A 404 on the user is logged and ignored.
3. Any other non-empty payload → logged as unrecognized and ignored. This catches the echo events caused by the recount's own `resources` PATCH (a resource document update event whose `$id` must never reach the guard branch).
4. Empty payload (scheduled execution) → `sweepInactiveUsers`: `GET /users?limit=100&offset=N` pagination; `lastActive = Date.parse(user.accessedAt || user.registration || '')`; non-finite or recent → skip; else `DELETE /users/{id}/sessions`. Per-user failures are logged, not fatal.

Errors are caught at the top level, logged via `error()`, and returned as `{ ok: false, message }` JSON (HTTP 200) so event executions never crash-loop.

**Event subscription facts (verified):** function events are `["users.*.create", "databases.*"]`. Explicit deep paths (`databases.pyq_hub_db.collections.votes.documents.create`) did not fire; `tablesdb.*` did not fire for the legacy database; `databases.*` fires for vote and resource document events. Event config changes apply without redeployment.

## Appwrite 2.8.1 REST Quirks (verified empirically)

- **Session auth**: client session creation returns `secret: ""` in the body. The credential is an HttpOnly cookie `a_session_<projectId>` (JWT, base64 of `{"id","secret"}`) plus the CORS-exposed `X-Fallback-Cookies` header. The cookie value also authenticates as an `X-Appwrite-Session` header. `appwrite@17` Web SDK cannot use any of this; the frontend now uses `appwrite@30.1.0`, which implements `credentials: 'include'` + `localStorage` fallback in browsers only (no `window` → no fallback in Node; SDK-based Node tests of auth flows fail by design).
- **Labels**: `PUT /users/{id}/labels` works; `PATCH /users/{id}/labels` and `PATCH /users/{id}` with a labels body return an HTML 404 (not JSON).
- **User model**: `accessedAt` exists but is `""` until the user's first authenticated request; `registration` is always present.
- **Scopes**: fine-grained per operation. Listing collections needs `collections.read`; `databases.read` alone does not cover it. JWT/OAuth identities cannot create API keys; ephemeral keys cannot exceed the caller's scopes.
- **Response shapes**: users list → `{ total, users }`; documents list → `{ total, documents }`.
- **Document write bodies**: create → `POST .../documents` with `{"documentId", "data"}` (ID in body, not path); update → `PATCH .../documents/{id}` with `{"data": {...}}`. Sending attributes at the top level yields 400 `document_missing_data` / "document data and permissions are missing".
- **SDK 30 Realtime in Node**: crashes without `window`/`document`/`localStorage` shims and does not deliver database channels even when shimmed; do not use it for event diagnostics.

## Provisioning Script Contract

- Env: `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_API_KEY` (required), `APPWRITE_DATABASE_ID` (default `pyq_hub_db`).
- Idempotent and permission-tolerant: GET-lists before each POST when read scopes allow; `401`/`403` on a list downgrades to "unknown" (no pre-skip); `409`/"already exists" on a create is treated as a skip. Required key scopes: `collections.write`, `attributes.write`, `indexes.write`, `documents.write`.
- Attributes are polled (15 rounds × 2s) until all keys exist before index creation; without read scopes it settles for 3s blindly instead. Index creation retries once after 3s.
- `idx_created` on `$createdAt` is expected to fail (system attributes cannot be indexed); logged as a warning, non-fatal.
- Smoke test: fixed-ID document `provision-smoke-test` in `resources`, deleted after creation; permission failures downgrade it to a warning.
- Exit codes: 0 success, 1 missing env, missing database, or fatal failure.
- Consumed by `.github/workflows/provision-backend.yml` (`workflow_dispatch`) via secret `APPWRITE_PROVISION_API_KEY`.

## Verification Protocol (repeat after function or schema changes)

1. Guard deletion path: `POST /users` with a `gmail.com` test user (any 8+ char password) → poll `GET /users/{id}` until 404 (≤60s).
2. Guard label path: `POST /users` with a `<id>@sgsits.ac.in` test user → poll until `labels` contains `sgsits`.
3. Sweep path: trigger an execution with empty body → expect `{ handled: "inactivity-sweep", scanned, purged }`.
4. Recount path (after schema exists): create a `resources` document + `votes` documents → confirm `upvotes`/`downvotes` on the resource document.
5. **Cleanup is mandatory**: delete every test user created (a fake `@sgsits.ac.in` user left with the `sgsits` label is a live permission bypass). Confirm `users.list` total is 0.
6. Shell note: `UID` is a reserved zsh variable; use another name in test scripts. `set -e` aborts cleanup sections on test failure — run cleanup in a separate step or trap.

## Known Constraints

- Vote recount can drift by one under concurrent votes on the same resource; self-heals on the next event for that resource.
- Daily interval replaces cron (plan limitation); sweep runs at an Appwrite-chosen time, ±1 day precision.
- The `downloads` counter and "Most Downloaded" sort were removed (2026-12-18, owner decision): live downloads use direct storage URLs (no event fires) and clients cannot write the counter. The `resources` schema no longer includes the attribute; re-adding it requires a schema change plus a rate-limited download proxy to be meaningful.
- Orphaned `votes` rows can remain if a `resources` document is deleted (no cleanup trigger subscribed).
