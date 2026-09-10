# Session Scratch - Storefront & Accounts Module Build

Date: 2026-09-09
Role: Dev B / Technical Collaborator
Goal: Execute Storefront Module Build (Step 1 to completion with mandatory human confirmation gates)

## Accounts Module (Prerequisite) [COMPLETED]
- [x] Step 1: Prisma Customer model, migrations, Redis session infrastructure, ADR-0002.
- [x] Step 2: Signup, login, logout routes with bcrypt cost 12 and rejection tests.
- [x] Step 3: Auth guard `requireAuth`, `GET /api/v1/auth/me`, server-side session destruction verified.

## Storefront Module - Step 0 [COMPLETED]
- [x] Removed old demo boilerplate, installed and configured `react-router-dom` in `apps/web`.

## Storefront Module - Step 1: Homepage + Nav Shell [COMPLETED]
- [x] Authoritative specification created: `docs/specs/storefront.md`.
- [x] Configured Vite reverse proxy in `apps/web/vite.config.ts` mapping `/api` to `http://backend_api:3000`.
- [x] Implemented `apps/web/src/context/AuthContext.tsx` with live Accounts API session integration.
- [x] Implemented `apps/web/src/components/Navbar.tsx` with live auth-state awareness.
- [x] Implemented `apps/web/src/pages/HomePage.tsx` with commercial press hero and featured category section.
- [x] Verified full build and live auth state transitions.

## Storefront Module - Step 2: Category Listing Page [COMPLETED]
- [x] Logged administrative entry in `docs/ai-feedback.md` regarding Missing Spec Reconstruction Pattern and UTF-8 encoding rule.
- [x] Built production `apps/web/src/pages/CategoryPage.tsx` with dynamic category querying, strict product isolation, and dedicated empty state.
- [x] Verified acceptance tests via `scripts/test-storefront-step2.mjs`.

## Storefront Module - Step 3: Product Detail Page & Configurator [COMPLETED]
- [x] Pre-step quick fix: Replaced raw `?1.30/card` characters in `apps/web/src/pages/HomePage.tsx` with standard `&#8377;` HTML entities.
- [x] Replaced minimal Sprint 1 verification layout in `apps/web/src/pages/ProductDetailPage.tsx` with production commercial print customizer:
  - **Dynamic Catalog Fetching:** Queries `/api/v1/products/:slug` on mount. Extracts dimensions, bleed, DPI specs, variants, and quantity tiers without hardcoded pricing or variant IDs.
  - **Live Tiered Pricing Calculation:** Sends debounced calculation requests to `POST /api/v1/products/:slug/calculate` upon variant or quantity change. Displays live batch total (with `&#8377;`), unit cost, and price breakdown.
  - **Quantity Selector:** Enforces minimum 1,000 units and strictly increments/decrements in multiples of 1,000.
  - **Interactive Visual Preview:** Left column card graphic updates die-cut geometry live when toggling Standard (guillotine cut), Rounded (6mm radius), or Square (1:1 square ratio) shapes.
  - **Commercial Guidelines:** Displays trim size, bleed margin, safety margin, and DPI requirements.
  - **Print-Ready File Upload:** Handles PDF, PNG, JPG, TIFF up to 30MB via `POST /api/v1/uploads` (`multipart/form-data`) with progress state, file verification, and size/type validation.
  - **Add to Cart CTA:** Dispatches clean toast confirmation for Sprint 3 cart integration.
- [x] Verified frontend build: `tsc -b && vite build` built in 357ms with 0 errors.
- [x] Verified end-to-end test suite (`scripts/test-storefront-step3.mjs`):
  - Catalog metadata queries succeed.
  - Live calculations match backend exactly across all variant combinations (1000/2000 units, standard/rounded/square).
  - Valid print file uploads to MinIO with 200 OK. Disallowed file type rejected with 400.
  - Frontend route `/visiting-cards/visiting-cards` served with 200 OK.

## Storefront Module - Step 4: Basic SEO & Content Pages (About, Contact, Meta Tags) [COMPLETED]
- [x] Implemented `apps/web/src/pages/AboutPage.tsx`:
  - Commercial offset press brand story (in-house Heidelberg industrial press, precision cutting, bulk wholesale pricing).
  - Core capabilities highlighted: wholesale tiers (1,000+ MOQ), 3mm pre-flight bleed/safe-zone proofing, CMYK 300 DPI fidelity, and 350+ GSM substrates.
  - Dynamic SEO metadata: document title `About Us | PixelToPieces Commercial Press` and `<meta name="description">`.
- [x] Implemented `apps/web/src/pages/ContactPage.tsx`:
  - Press facility details: commercial inquiries, volume quote support, file proofing assistance.
  - Inquiry contact form with 5 fields: Name, Work Email, Company, Order Quantity Range, Message.
  - Client-side validation (required fields + email regex) with submission confirmation state.
  - Direct contact info block with official email `teampixeltopieces@gmail.com` and Bangalore production hub.
  - Dynamic SEO metadata: document title `Contact Press Support | PixelToPieces` and `<meta name="description">`.
- [x] Mounted routing and integrated navigation:
  - Added `/about` and `/contact` routes in `apps/web/src/App.tsx`.
  - Added "About" and "Contact" nav links to `apps/web/src/components/Navbar.tsx` with active state highlighting.
  - Updated footer in `apps/web/src/App.tsx` with structured catalog, company, and press facility links.
  - Verified zero broken `href="#"` placeholder links across all pages and navigation shells.
  - Maintained clean UTF-8 encoding across all files.
- [x] Verified production build: `npm run build` (`tsc -b && vite build`) completed with 0 errors.
- [x] Verified automated test suite (`scripts/test-storefront-step4.mjs`): 21/21 assertions passed (HTTP 200 on routes, SEO meta titles and descriptions, form validation, navigation links, zero broken links).

## Storefront Module - Contact Form & Mailhog Backend Wiring [COMPLETED]
- [x] Backend Route `apps/api/src/routes/contact.ts`:
  - `POST /api/v1/contact` endpoint with strict Zod validation (`name`, `email`, `company`, `quantityRange`, `message`).
  - Validation error handling returning HTTP 400 with `{ error: "Validation error", details: ... }`.
  - Dispatches commercial inquiry notification via `MailhogEmailAdapter`.
    - Recipient To: `teampixeltopieces@gmail.com`
    - Sender From: `no-reply@pixeltopieces.local`
    - Subject: `New Commercial Production Inquiry - [company]`
    - Body: Includes sender name, work email, company, target quantity, and message text.
  - Returns HTTP 200 with `{ message: "Inquiry sent successfully" }`.
- [x] Route Mount in `apps/api/src/index.ts`: Mounted at `/api/v1/contact` and verified live on `backend_api` container.
- [x] Frontend Integration `apps/web/src/pages/ContactPage.tsx`:
  - Wired `handleSubmit` to transmit `POST /api/v1/contact` via Vite reverse proxy.
  - Added submitting loading state with spinner on the submission button.
  - Dispatches clean confirmation toast view on HTTP 200 response and handles reset for subsequent inquiries.
  - Displays styled error banner upon API validation or transmission failure.
- [x] Verified production build: `npm run build` (`tsc -b && vite build`) completed in 668ms with 0 errors.
- [x] Verified automated test suite (`scripts/test-contact-wiring.mjs`): 24/24 assertions passed (validation errors, direct API, Vite proxy, Mailhog message capture and headers).

## Sprint 2 Step 5: Final End-to-End Verification Pass & Governance Closeout [COMPLETED - 100% VERIFIED]
- [x] **Master End-to-End Automated Test Suite (`scripts/test-sprint2-final.mjs`):**
  - Executed 44 comprehensive assertions across both Accounts and Storefront flows.
  - **Accounts Verification:**
    - User signup (`POST /api/v1/auth/signup`) verified. PostgreSQL confirms user stored with bcrypt cost 12 (`$2b$12$` prefix).
    - Redis session infrastructure verified (`pxp_session` HttpOnly cookie established).
    - Authenticated query (`GET /api/v1/auth/me`) succeeds with customer profile.
    - User logout (`POST /api/v1/auth/logout`) destroys session server-side in Redis and clears cookie header.
    - Subsequent `GET /api/v1/auth/me` correctly rejected with HTTP 401 Unauthorized.
    - Re-login (`POST /api/v1/auth/login`) verified with session ID regeneration preventing session fixation.
    - Zero client credentials audit: Confirmed 0 tokens, passwords, or customer credentials in client `localStorage`.
  - **Storefront Verification:**
    - Homepage (`/`) verified loading active categories and dynamic navbar auth states.
    - Category listing (`/visiting-cards`) queries `GET /api/v1/products?category=visiting_cards` with active category filtering.
    - Unpopulated category (`/category/stationery_letterheads`) renders clean empty state UI without error.
    - Product detail configurator (`/visiting-cards/visiting-cards`) verifies live price matrix:
      - Standard: 1,000 = ₹1,300 (₹1.30/card), 2,000 = ₹2,400 (₹1.20/card)
      - Rounded: 1,000 = ₹1,600 (₹1.60/card), 2,000 = ₹2,840 (₹1.42/card)
      - Square: 1,000 = ₹1,600 (₹1.60/card), 2,000 = ₹2,840 (₹1.42/card)
    - File upload (`POST /api/v1/uploads`) verified with 30MB multipart buffer upload to MinIO object storage.
    - Static SEO pages (`/about`, `/contact`) verified returning HTTP 200 with dynamic document titles and meta descriptions.
    - Contact form submission (`POST /api/v1/contact`) verified with email delivery captured in Mailhog (`teampixeltopieces@gmail.com`).
- [x] **Spreadsheet Status Update (`sheets/PixelToPieces_Sprint2.xlsx`):**
  - Updated all 10 tasks across Storefront (Steps 1-5) and Accounts (Steps 1-5) to `Status = Done` and `Verified? = Yes`.
  - Maintained all existing formatting, column widths, and notes.
- [x] **Sprint 2 Status:** 100% Complete & Verified. Zero mocked data, zero localStorage tokens, all Docker services healthy.
