# 0004: Adopt Appwrite Web SDK 30 for Cookie-Based Sessions

- Status: Accepted
- Date: 2026-12-18

## Context

Live verification against Appwrite Cloud server 2.8.1 showed that client-side session creation (`POST /account/sessions/email`, and by extension the OTP flow) returns an empty `secret` in the response body. The session credential is instead delivered as an HttpOnly cookie (`a_session_<projectId>`, a JWT) plus a CORS-exposed `X-Fallback-Cookies` header for non-cookie clients. The cookie JWT also authenticates as an `X-Appwrite-Session` header value.

The frontend's pinned `appwrite@^17` Web SDK stores the body `secret` and sends it as `X-Appwrite-Session`; under 2.8.1 it therefore always sends an empty credential and every authenticated call fails with `User (role: guests)`. This was reproduced with both SDK 17 and SDK 30 in Node (Node has no `window`/cookie jar). In browsers, `appwrite@30.1.0` implements the new model: `credentials: 'include'` requests plus a `localStorage`-backed `X-Fallback-Cookies` mechanism that keeps sessions working when third-party cookies are blocked. SDK 30 targets Appwrite server 2.7.x as shipped on Cloud.

The trade-off: under cross-site hosting (GitHub Pages frontend → `sgp.cloud.appwrite.io` API), if cookies are blocked the session lands in `localStorage`, which is readable by any XSS on the page. The SDK itself logs a warning recommending a custom API domain (first-party cookies) for higher security.

## Decision

Upgrade the frontend to `appwrite@^30.1.0` and adapt to its API surface:

1. `storage.createFile` migrates from the deprecated positional-argument form to the object-parameter form (SDK 30 inserted a `folder` parameter at the old progress-callback position).
2. All other used services (`Account`, `Databases`, `Storage`, `ID`, `Query`, `Role`, `Permission`, `Models` types) are unchanged at the call sites.
3. Accept the cookie + localStorage fallback session model for the GitHub Pages deployment. Revisit a custom Appwrite API domain (first-party cookies) if the security posture needs hardening.

## Alternatives Considered

- **Stay on `appwrite@17`:** rejected — live Appwrite mode is permanently non-functional (authentication impossible), verified live.
- **Custom API domain now:** rejected for this iteration — requires a domain the project controls plus DNS setup; deferred as a hardening step, not a blocker.
- **Session proxy through an Appwrite Function:** rejected — adds per-request execution cost, quota pressure, and latency, and fights the platform's intended model.

## Consequences

- Live mode works in browsers on GitHub Pages; demo mode is unaffected.
- Sessions may reside in `localStorage` under cross-site hosting; the app's XSS surface (no third-party scripts, no `dangerouslySetInnerHTML` usage in the archive UI) is the compensating control.
- Node-side scripts cannot exercise authenticated SDK flows (no browser environment); verification must use browser flows or cookie/header REST calls.
- Bundle size grew (~390 kB → ~484 kB raw) due to the larger SDK.
- The full OTP login path requires a real `@sgsits.ac.in` mailbox for end-to-end validation by the maintainer.
