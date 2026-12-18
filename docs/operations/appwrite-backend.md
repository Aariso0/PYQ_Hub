# Appwrite Backend Operations

Authoritative record of the provisioned Appwrite infrastructure, the guard function, and the schema provisioning workflow. Verified against live API responses on 2026-12-18.

## Project

| Property | Value |
|---|---|
| Cloud project | `PYQ_Hub` (`6b255a870021325ba51c`) |
| Region | `sgp` |
| API endpoint | `https://sgp.cloud.appwrite.io/v1` |
| Server version | `2.8.1` (reported in API error payloads) |
| Console | `https://cloud.appwrite.io/console` |

## Provisioned Resources

| Resource | ID | State |
|---|---|---|
| Database (classic) | `pyq_hub_db` | Created via Appwrite MCP; `type: legacy`, which is the API family the frontend Web SDK uses |
| Collection | `resources` | Pending first run of the provisioning script |
| Collection | `votes` | Pending first run of the provisioning script |
| Storage bucket | `pyq_files` | Created: `read("any")`, `create("label:sgsits")`, file-level security, 20971520 max size, extensions `pdf doc docx ppt pptx png jpg jpeg md txt` |
| Function | `pyq-hub-guard` | Created and live: runtime `node-22`, entrypoint `src/main.js`, timeout 300s, logging enabled |
| Web platform | `pyq-hub-github-pages` | Hostname `aariso0.github.io` |
| Session duration policy | — | 31536000 seconds (365 days), verified: created sessions carry 1-year expiry |

### Function triggers

- Events: `users.*.create` and `databases.*` (wildcard). The explicit deep paths (`databases.pyq_hub_db.collections.votes.documents.create` and friends) did **not** fire for the legacy database, while the `databases.*` wildcard does — keep the wildcard. The handler's strict payload dispatch makes the broad subscription safe: vote-shaped payloads recount, user-shaped payloads run the domain guard, everything else is logged and ignored.
- Schedule: `interval: 1440` (daily). The project's plan does not support cron expressions, so the `0 2 * * *` cron in PLAN.md was replaced by an Appwrite-chosen daily slot. Sweep precision is ±1 day either way.

## API Keys

| Key | Scopes | Storage |
|---|---|---|
| `pyq-hub-guard-key` | `users.read`, `users.write`, `sessions.read`, `sessions.write`, `databases.read`, `databases.write` | Secret value stored as function variable `PYQ_GUARD_API_KEY` (secret). Never committed. |
| Provisioning key (created by the maintainer in the Console) | **Required:** `collections.write`, `attributes.write`, `indexes.write`, `documents.write`. **Optional (audit + clean skip reporting):** `collections.read`, `attributes.read`, `indexes.read`, `databases.read`, `documents.read` | GitHub repository secret `APPWRITE_PROVISION_API_KEY`, consumed only by the provisioning workflow. Delete from Appwrite after provisioning is complete. |

The MCP/OAuth connection used during setup cannot create or modify API keys, and its JWT lacks schema scopes; keys must be created in the Console (or by an existing key holder) and handed off as secrets.

## Schema Provisioning

- Script: [backend/provision/setup.mjs](../../backend/provision/setup.mjs) — idempotent Node.js ESM script, zero dependencies, reads `APPWRITE_ENDPOINT`, `APPWRITE_PROJECT_ID`, `APPWRITE_API_KEY`.
- Workflow: [`.github/workflows/provision-backend.yml`](../../.github/workflows/provision-backend.yml) — manual `workflow_dispatch` only; endpoint/project ID fall back to the values in the table above.
- `--check` flag performs a read-only audit of missing collections, attributes, and indexes.
- The script creates both collections with `read("any")` + `create("label:sgsits")` permissions and document-level security enabled, then all attributes and indexes, then runs a create/delete smoke-test document in `resources`.
- Read scopes are optional: existence checks are best-effort, "already exists" conflicts are treated as skips, and the smoke test downgrades to a warning when document scopes are missing. Only the four write scopes are required for a successful run.
- Expected warning: the `idx_created` index on `$createdAt` is rejected because system attributes cannot be indexed. The script logs it as a warning and continues. The frontend sorts by `$createdAt` without an index, which is acceptable at college-archive scale.
- Attribute creation is polled until all keys exist before indexes are created.

## Guard Function Operations

Source lives in [backend/functions/pyq-hub-guard](../../backend/functions/pyq-hub-guard). Zero runtime dependencies (global `fetch`), ESM, default-export handler.

Dispatch is content-based:

1. Payload contains `resourceId` → recount `upvotes`/`downvotes` on the referenced `resources` document from the `votes` collection.
2. Payload contains `userId`, `email`, or `$id` → domain guard: fetch the user; non-`@sgsits.ac.in` users are deleted; valid users get the `sgsits` label via `PUT /users/{id}/labels`.
3. Empty payload (scheduled execution) → inactivity sweep: paginate users (100/page), delete sessions of users whose `accessedAt` (fallback `registration`) is older than 14 days.

### Redeploying

Package `package.json` and `src/` as a `.tar.gz`, then create a new deployment for `pyq-hub-guard` (Console → Functions → Deploy, or `POST /functions/pyq-hub-guard/deployments` with a key holding `functions.write`). Runtime-injected variables `APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID` are used by the code; no other variables are required beyond the secret `PYQ_GUARD_API_KEY`.

### Verified behavior (2026-12-18)

- Non-`sgsits` user creation → user deleted within seconds (e2e, HTTP 404 after event).
- `@sgsits.ac.in` user creation → `labels: ["sgsits"]` attached (e2e).
- Scheduled sweep execution → `{"handled":"inactivity-sweep","scanned":N,"purged":0}` with the scoped key (e2e smoke test).
- Vote create event → resource `upvotes` incremented (e2e); vote delete event → count decremented (e2e).
- Anonymous public read of both collections returns HTTP 200 with the project header only (`read("any")` proof).
- All test users and test documents created during verification were deleted afterwards; `users.list` and both document collections returned to total 0.

## Known Platform Constraints (server 2.8.1)

- **Session credentials moved to cookies.** Client-side session creation returns an empty `secret` in the body; the credential arrives as an HttpOnly `Set-Cookie: a_session_<projectId>=<jwt>` plus a CORS-exposed `X-Fallback-Cookies` header. The cookie JWT also works as an `X-Appwrite-Session` header value. Web SDK `appwrite@^17` cannot authenticate under this model (verified live); the frontend was upgraded to `30.1.0`, which implements the browser cookie + localStorage fallback flow (see [ADR 0004](../adr/0004-appwrite-web-sdk-30-cookie-sessions.md)).
- **User labels** are updated via `PUT /users/{id}/labels`; `PATCH` on that path returns an HTML 404.
- **Document writes** wrap payloads: create takes `{"documentId": "...", "data": {...}}` on `POST .../documents` (the ID is not in the URL path); update takes `{"data": {...}}` on `PATCH .../documents/{id}`.
- **Database events**: legacy-database document events fire under the `databases.*` prefix (wildcard verified; explicit deep paths did not fire), not the `tablesdb.*` prefix the 2.x docs describe for TablesDB. Anonymous Realtime subscriptions do not deliver database channels in Node.
- **User model** includes `accessedAt`, but it is an empty string until the user makes an authenticated request.
- **Cron schedules** are unavailable on the current plan; intervals only.
- **Fine-grained scopes** are enforced per operation: listing collections requires `collections.read`, schema writes require `collections.write`/`attributes.write`/`indexes.write`.

## Key Rotation

1. Create the replacement key in the Console with the same scopes.
2. For the guard key: update the `PYQ_GUARD_API_KEY` function variable and redeploy.
3. For the provisioning key: update the GitHub repository secret.
4. Delete the old key in the Console.
