# ADR-0002: Use Redis-Backed Session Authentication for Customer Accounts

## Metadata

| Field | Value |
|---|---|
| Status | Accepted |
| Date | 2026-09-09 |
| Authors | Dev B |
| Affects | apps/api, apps/web, platform-wide |

## 1. Context

Sprint 2 introduces Customer Accounts (registration, login, profile, and order association). The platform needs an authentication mechanism that works across our React storefront and Express backend API. We must choose between stateless JSON Web Tokens (JWT) and server-side session cookies backed by our existing Redis infrastructure.

A critical security constraint in `PIXELTOPIECES.md` NEVER rules dictates that customer credentials, sensitive session tokens, and payment-related authorizations must never be exposed to browser `localStorage` or `sessionStorage` due to cross-site scripting (XSS) token exfiltration risks.

## 2. Decision

We will use server-side session-based authentication using `express-session` with `connect-redis`, stored in our existing Redis 7 service.

Sessions will be transmitted via an `httpOnly`, `sameSite: 'lax'` cookie with a 7-day sliding window expiration (`maxAge: 7 * 24 * 60 * 60 * 1000`) and the `secure` flag enabled in production.

| Parameter | Value | Notes |
|---|---|---|
| `tool` | express-session + connect-redis | Redis 7 container |
| `cookie.httpOnly` | true | Protects against XSS token theft |
| `cookie.sameSite` | lax | CSRF defense for top-level navigations |
| `cookie.secure` | conditional on production | Allows local HTTP dev |
| `session_ttl` | 7 days sliding | Rolling window |

## 3. Alternatives Considered

- **Stateless JWT in localStorage:** Storing bearer tokens in client `localStorage` is vulnerable to XSS token theft. Revoking JWTs immediately upon logout or compromise requires maintaining an ad-hoc token blocklist in Redis anyway, which forfeits statelessness while keeping all the security risks. Rejected per NEVER rules.
- **JWT in httpOnly Cookie:** Avoids localStorage XSS risk, but still requires token refresh rotations, blacklisting in Redis for instant logout, and complex token validation logic. Rejected in favor of native session management where Redis is already a core stack dependency.
- **Do Nothing (Basic Auth / Static Tokens):** Acceptable for temporary machine-to-machine admin routes (`adminAuth.ts`), but completely unacceptable for consumer e-commerce. Rejected.

## 4. Consequences

**Positive:**
- **Instant Revocation:** Calling logout destroys the session in Redis immediately; stolen or obsolete sessions cannot be reused.
- **XSS Immunity:** JavaScript cannot read `httpOnly` session cookies.
- **Shared Infrastructure:** Leverages the Redis container already present in `docker-compose.yml` (which also handles cart storage and rate limiting).
- **Simplicity:** No asymmetric key rotations or refresh token rotation dances.

**Negative:**
- Backend API must remain connected to Redis to authenticate requests (Redis is already a critical dependency for cart and health checks).
- Adds minimal memory footprint in Redis per active session.

**Follow-up:**
- Configure `express-session` and `connect-redis` in `apps/api/src/index.ts`.
- Add `SESSION_SECRET` to `.env` and `.env.example`.

## 5. Compliance

Enforced by `requireAuth` middleware inspecting `req.session.customerId`. Code review checklist confirms that no JWT libraries are introduced for customer auth and no tokens are persisted in browser `localStorage`.

## 6. Related

- `architecture_parameters.yaml` keys updated: `cache_and_sessions.purpose` (includes `customer_auth_sessions`)
- Spec docs updated: `docs/specs/accounts.md` §2
- Prior ADRs this supersedes: none

---
End of ADR-0002.
