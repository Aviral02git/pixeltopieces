# accounts.md — Customer Accounts & Authentication Specification

Companion to `PIXELTOPIECES.md` and `docs/architecture_parameters.yaml`. Authoritative specification for customer registration, authentication, Redis-backed session management, and auth guard middleware.

## 1. Scope

**BUILD NOW:** Customer model & migration, signup, login, logout, Redis-backed session persistence, auth guard middleware (`requireAuth`), current user endpoint (`GET /api/v1/auth/me`).
**BUILD LATER (stub):** Password reset, email verification, social login / OAuth.
**DO NOT TOUCH:** `apps/api/src/middleware/adminAuth.ts` — that is a separate, intentionally temporary mechanism for press operators and admin CRUD.

## 2. Authentication Architecture (Session-Based vs JWT)

Per `PIXELTOPIECES.md` NEVER rules, credentials and access tokens must never be stored in browser `localStorage` (vulnerable to XSS). 
We use server-side session-based authentication:
- **Session Store:** Redis (using `connect-redis` connected to the existing `redis` service).
- **Session Cookie:**
  - `httpOnly: true` (inaccessible to JavaScript)
  - `sameSite: 'lax'` (CSRF defense for top-level navigations)
  - `secure: process.env.NODE_ENV === 'production'`
  - `maxAge: 7 * 24 * 60 * 60 * 1000` (7-day sliding TTL)
- **Session Destruction:** Logout destroys the session server-side in Redis and clears the client-side cookie.

## 3. Data Model

### Customer
| Field | Type | Attributes | Notes |
|---|---|---|---|
| `id` | UUID | `@id @default(uuid()) @db.Uuid` | Primary key |
| `email` | String | `@unique` | Lowercased, trimmed |
| `password_hash` | String | | bcrypt hash (work factor 12) |
| `name` | String? | Optional | Customer display name |
| `created_at` | DateTime | `@default(now())` | Registration timestamp |
| `updated_at` | DateTime | `@updatedAt` | Profile update timestamp |

Table mapping: `@@map("customers")`.

## 4. API Endpoints

### `POST /api/v1/auth/signup`
- **Body:** `{ "email": string, "password": string, "name"?: string }`
- **Validation:**
  - Email: RFC 5322 format, normalized to lowercase and trimmed.
  - Password: Minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, and 1 number.
- **Processing:** Check duplicate email. Hash password with bcrypt cost 12. Create `Customer` in database.
- **Session:** Automatically establish session in Redis (`req.session.customerId = customer.id`).
- **Response (201 Created):** `{ "id": string, "email": string, "name": string | null, "created_at": string }`

### `POST /api/v1/auth/login`
- **Body:** `{ "email": string, "password": string }`
- **Validation:** Validate input presence and format.
- **Verification:** Compare password against `password_hash` using bcrypt.
- **Security Constraint:** Non-existent email and incorrect password MUST return identical generic 401 error: `"Invalid email or password"` (prevents user enumeration).
- **Session:** Regenerate / establish session in Redis (`req.session.customerId = customer.id`).
- **Response (200 OK):** `{ "id": string, "email": string, "name": string | null, "created_at": string }`

### `POST /api/v1/auth/logout`
- **Session:** Call `req.session.destroy()` to remove the session key from Redis, clear session cookie (`res.clearCookie`).
- **Response (200 OK):** `{ "message": "Logged out successfully" }`

## 5. Auth Guard Middleware & Profile Endpoint

### `requireAuth` Middleware
- Inspects incoming session cookie.
- If `req.session?.customerId` is missing or the customer record no longer exists:
  - Return **`401 Unauthorized`**: `{ "error": "Unauthorized: Please log in" }`
- If valid: attach `req.customer` to request context and call `next()`.

### `GET /api/v1/auth/me`
- Guarded by `requireAuth`.
- Fetches fresh customer record from DB (excluding `password_hash`).
- **Response (200 OK):** `{ "id": string, "email": string, "name": string | null, "created_at": string }`

## 6. Test Rejection Cases

The build must verify all 7 cases:
1. **Duplicate Email:** Signup with an email that already exists ? 409 Conflict `{ "error": "Email already registered" }`.
2. **Weak Password:** Signup with password failing complexity rules (e.g. < 8 chars or no numbers/uppercase) ? 400 Bad Request.
3. **Malformed Email:** Signup with invalid email syntax ? 400 Bad Request.
4. **Wrong Password:** Login with correct email but wrong password ? 401 Unauthorized `{ "error": "Invalid email or password" }`.
5. **Non-Existent Email:** Login with unregistered email ? 401 Unauthorized with identical message: `{ "error": "Invalid email or password" }`.
6. **Logout-then-Access:** Call `/auth/me` with cookie from a destroyed session ? 401 Unauthorized (proves Redis session destroyed).
7. **Happy Path:** Valid signup, verify session persistence, login, call `/auth/me` returning 200.
