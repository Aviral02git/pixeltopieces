# storefront.md — Storefront & Customer Navigation Specification

Companion to `PIXELTOPIECES.md`, `docs/architecture_parameters.yaml`, and `docs/specs/product-catalog.md`. Authoritative specification for the PixelToPieces customer-facing storefront, navigation shell, category landing, and product configurator.

## 1. Scope & Boundaries

- **BUILD NOW (Sprint 2):**
  - **Step 0:** Routing setup with `react-router-dom`, purge demo boilerplate (Completed).
  - **Step 1:** Homepage hero + featured category section + responsive Navigation shell with live Accounts auth-state integration (`GET /api/v1/auth/me`).
  - **Step 2:** Category landing page (`/visiting-cards`) populated dynamically from catalog API.
  - **Step 3:** Product detail configurator (`/visiting-cards/:slug`) with live quantity-tier pricing and print file upload.
  - **Step 4:** Account dashboard (`/account`) displaying authenticated customer details.
- **BUILD LATER:** Cart & checkout flows (per `cart-checkout.md`), in-browser design editor (Phase 2).
- **NEVER RULES ENFORCEMENT:**
  - Never store session tokens or credentials in browser `localStorage` (use `httpOnly` Redis session cookies with `credentials: 'include'`).
  - Never hardcode product pricing, dimensions, or variant price deltas in UI components — load dynamically from product catalog API.
  - Never allow non-multiple of 1000 quantities or below 1000 units.

## 2. Homepage & Navigation Shell (§2)

### Header & Navigation
- **Brand Logo:** "PixelToPieces" with press icon, linking to `/`.
- **Category Navigation Links:** "Home" (`/`), "Visiting Cards" (`/visiting-cards`).
- **Auth-State-Aware Account Section:**
  - Authenticates against real backend via `GET /api/v1/auth/me` with `credentials: 'include'`.
  - **Logged-Out State (401 / null):**
    - "Log In" button/link (`/login`).
    - "Sign Up" button/link (`/signup`).
  - **Logged-In State (200 with customer data):**
    - Customer badge / greeting displaying customer `name` or `email`.
    - "My Account" link (`/account`).
    - "Log Out" button that invokes `POST /api/v1/auth/logout` and immediately reflects unauthenticated state.
- **Cart Indicator:** Placeholder cart icon with "0" item count badge (non-functional stub for Sprint 3 cart build).

### Homepage Hero
- **Headline:** High-impact commercial printing press positioning: "Precision Commercial Printing, Direct From the Press".
- **Subheadline:** In-house Heidelberg offset quality, wholesale volume tier pricing, and verified print-ready file ingestion.
- **Primary CTA:** "Explore Visiting Cards" linking directly to `/visiting-cards`.
- **Secondary CTA:** "Sign In to Your Account" / "View My Account" depending on auth state.
- **Press Capabilities Badges:**
  - 1,000-Unit Minimum Wholesale Pricing (?1.30/unit base).
  - In-House Production & Quality Trimming.
  - 30MB Print-Ready Ingestion (PDF, PNG, JPG, TIFF).

### Featured Category Section (§2)
- **Category Card:** Highlight the Visiting Cards product line.
- **Shape Variants Preview:** Visual cards for Standard (90x54mm), Rounded Corners, Square (65x65mm).
- **Finishes & Papers Preview:** Matte, Glossy, Spot UV, Raised Foil; Standard, Premium Plus, Kraft, Pearl.
- **Pricing Callout:** Starting at ?1,300 per 1,000 cards (?1.30/card).
- **Direct Navigation:** "Configure Visiting Cards" button linking to `/visiting-cards`.

## 3. Category Landing Page (§3)
- Dynamic listing from `GET /api/v1/products?category=visiting_cards`.
- Shape cards linking to `/visiting-cards/:slug`.

## 4. Product Detail & Configurator (§4)
- Live configuration of shape, paper, finish, specialty.
- Live calculation via `POST /api/v1/products/:category/calculate`.
- File upload via `POST /api/v1/uploads`.

## 5. Security & Authentication Contract
- All auth operations communicate with `/api/v1/auth/*` using session cookies.
- No JWTs or tokens in client storage.
- Auth state dynamically shared across components via `AuthContext`.
