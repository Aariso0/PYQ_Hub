# 0003: Unified Guard Function and Scripted Schema Provisioning

- Status: Accepted
- Date: 2026-12-18

## Context

PLAN.md §2.4 specifies a single Appwrite Function (`pyq-hub-guard`) handling three responsibilities: the `@sgsits.ac.in` domain guard on `users.*.create`, a daily inactivity sweep, and vote-count recounting on `votes` document events. The function quota on the Appwrite plan is limited, so one function must carry all three. Two implementation questions were not decided in the plan: how the function authenticates to the Appwrite API at runtime, and how the database schema (collections, attributes, indexes) gets created and kept consistent, given that the setup tooling (Appwrite MCP over OAuth) lacked schema scopes and could not create API keys.

A further constraint emerged during provisioning: the project's plan does not support cron schedules, only execution intervals.

## Decision

1. **One function, three responsibilities, content-based dispatch.** The handler inspects the event payload: `resourceId` present → vote recount; user-shaped payload → domain guard; empty payload (scheduled run) → inactivity sweep. Trigger metadata is not relied on.
2. **Zero-dependency ESM JavaScript on `node-22`** using global `fetch` against the Appwrite REST API. No `node-appwrite` dependency, no build step in the deployment. The frontend remains the only TypeScript project.
3. **Explicit least-privilege API key.** A dedicated key (`users.read/write`, `sessions.read/write`, `databases.read/write`) is stored as the secret function variable `PYQ_GUARD_API_KEY`. Runtime-injected key semantics are not relied on; `APPWRITE_FUNCTION_API_ENDPOINT` and `APPWRITE_FUNCTION_PROJECT_ID` (both documented as runtime-injected) are used for endpoint and project identity.
4. **Daily interval instead of cron.** `interval: 1440` replaces the planned `0 2 * * *` schedule because the plan does not support cron. Sweep precision remains ±1 day.
5. **Idempotent scripted provisioning.** Schema creation lives in `backend/provision/setup.mjs` (read-then-create per resource, `--check` audit mode, smoke-test document, tolerant handling of the unsupported `$createdAt` index) and runs through a manual-dispatch GitHub Actions workflow consuming the `APPWRITE_PROVISION_API_KEY` repository secret. Console clicking and MCP calls are not the source of truth for schema state.

## Alternatives Considered

- **Multiple functions (guard, sweep, recount):** rejected to conserve the plan's function quota; the plan explicitly requires consolidation.
- **`node-appwrite` SDK inside the function:** rejected to eliminate dependency/build failure modes for a security-critical guard; the REST surface used is small and stable.
- **Relying on the runtime-injected execution API key:** rejected because its runtime availability is documented ambiguously for build-time vs run-time; an explicit secret variable is deterministic and auditable.
- **Terraform or Appwrite CLI for provisioning:** rejected as heavier than a dependency-free script for this project's scale; the script can run in CI with a secret or locally with env vars.
- **Cron via external scheduler (e.g., GitHub Actions cron hitting the function):** rejected as an extra moving part and an extra secret surface; the native daily interval is sufficient for a ±1-day sweep.

## Consequences

- The function deploys instantly (no build) and has no supply-chain dependencies.
- Schema state is reproducible from the repository; re-running provisioning is safe.
- The unsupported `$createdAt` index means `$createdAt` sorting is unindexed; acceptable at expected scale, revisitable if the archive grows.
- The function's API key is a long-lived secret stored in Appwrite; rotation requires a function variable update plus redeploy (documented in operations).
- Vote recounting can drift by one under concurrent votes on the same resource; the next event on that resource self-heals it. Accepted for a college-scale archive.
