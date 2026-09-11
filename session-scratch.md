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

# Sprint 3 - Cart, Checkout & Order Pipeline [COMPLETED - 100% VERIFIED]
Date: 2026-09-10
Goal: Execute Sprint 3 with mandatory step gates and end-to-end verification.

## Sprint 3 Roadmap & Status:
- [x] **Step 1: Cart Data Model & Session Storage (POST/GET/DELETE /api/v1/cart)** [COMPLETED & VERIFIED]
  - Redis session-backed carts keyed by `cart:{sessionId}` (guest) or `cart:{customerId}` (authenticated).
  - 7-day sliding TTL (604,800s) on every cart mutation/read.
  - Endpoints fully operational: `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:itemId`, `DELETE /cart/items/:itemId`, `DELETE /cart`.
  - Authoritative server-side tiered pricing recalculation engine enforces MOQ (min 1,000, multiples of 1,000) and accurate tier calculations (1,000 cards @ ₹1.30 vs 2,000 @ ₹1.20, shapes +₹0.30/card vs +₹0.22/card).
  - MinIO artwork existence verification rejects invalid/missing file uploads with 400 Bad Request.
  - TypeScript compilation verified 100% clean (`npx tsc --noEmit`).
  - Automated test suite `scripts/test-sprint3-step1.mjs` passed 41/41 assertions.
- [x] **Step 2: Cart Storefront UI & Drawer & Dedicated /cart Page** [COMPLETED & VERIFIED]
  - `CartContext` (`apps/web/src/context/CartContext.tsx`) built and wired in `App.tsx`: manages `items`, `itemCount`, `subtotal`, `loading`, `actionLoading`, `isDrawerOpen`, and exposes `addToCart`, `updateQuantity`, `removeItem`, `clearCart`, `openDrawer`, `closeDrawer`.
  - Navbar (`apps/web/src/components/Navbar.tsx`) wired to CartContext with dynamic cart badge indicator (hidden on 0, live count on addition) and drawer toggle.
  - Slide-out `CartDrawer` (`apps/web/src/components/CartDrawer.tsx`): smooth slide-in from right with backdrop overlay, live quantity steppers (+1,000 / -1,000 disabled at 1k MOQ), item removal, artwork thumbnail/MinIO verified proof badge, subtotal display, and empty state with "Browse Visiting Cards" CTA.
  - Dedicated `CartPage` (`apps/web/src/pages/CartPage.tsx`) mounted at `/cart`: tabular layout with product specs, artwork proof preview/inspect link, quantity steppers, unit prices, line totals, order summary card with 18% GST calculation, and empty cart return-to-shop screen.
  - `ProductDetailPage` (`apps/web/src/pages/ProductDetailPage.tsx`): wired "Add to Cart" to `addToCart` from CartContext, validates attached artwork proof, shows loading spinner, and automatically opens CartDrawer upon addition.
  - Production build clean: `tsc -b && vite build` built in 613ms with 0 errors.
  - Automated integration test suite `scripts/test-sprint3-step2.mjs` passed 10/10 assertions.
- [x] **Step 3: Checkout Flow, Delivery Form & Guest Cart Merge** [COMPLETED & VERIFIED]
  - Seamless Guest-to-Customer Cart Merge on Backend (`apps/api/src/routes/cart.ts` and `apps/api/src/routes/auth.ts`):
    - `mergeGuestCart` captures `req.sessionID` prior to session regeneration upon login and signup.
    - Automatically transfers line items into `cart:{customerId}`, combines quantities for identical products/shapes/artwork in 1k units, recalculates authoritative tier pricing (e.g. 1k + 1k = 2k units @ ₹1.42/card), and deletes the stale `cart:{sessionId}` key in Redis. Zero session fixation.
  - Delivery & Pricing Breakdown API (`POST /api/v1/checkout/quote` mounted at `/api/v1/checkout`):
    - Calculates server-side subtotal from Redis cart.
    - Validates 6-digit Indian PIN codes and optional 15-char GSTIN.
    - Computes Freight Fee: Standard = ₹150 (FREE on subtotal >= ₹3,000); Express = ₹350.
    - Computes 18% GST applied to taxable Subtotal + Shipping.
    - Computes accurate Grand Total.
  - Commercial Checkout Page (`apps/web/src/pages/CheckoutPage.tsx`) mounted at `/checkout`:
    - Responsive layout with breadcrumbs, order review, and empty cart guard.
    - Inline account login modal for guest users to immediately merge cart without navigating away.
    - Comprehensive delivery contact form: Full Name, Phone (+91 format), Work Email, Street/Unit, Landmark, City, State, PIN code, and Business GSTIN input credit field.
    - Radio selector for Standard Freight vs. Express Press Priority with live quote re-calculation.
    - Sticky order summary sidebar with line item thumbnails, subtotal, shipping fee, 18% GST breakdown, and Grand Total.
  - Automated test suite `scripts/test-sprint3-step3.mjs` passed 16/16 assertions.
  - Both backend (`npx tsc --noEmit`) and frontend (`npm run build`) pass cleanly with 0 errors.
- [x] **Step 4: Order Pipeline, State Machine & Simulated Payment Gateway** [COMPLETED & VERIFIED]
  - **Prisma Schema & Migrations (`apps/api/prisma/schema.prisma`):**
    - Added `OrderStatus` enum (`PENDING_PAYMENT`, `PAID`, `PREFLIGHT_PENDING`, `PRODUCTION_QUEUED`, `SHIPPED`, `CANCELLED`).
    - Added models: `Order`, `OrderItem`, and `OrderAddress`.
    - Applied migration `20260910185156_add_order_pipeline_models` in PostgreSQL.
    - Regenerated `@prisma/client` and verified database schema synchronization.
  - **Order Pipeline API Routes (`apps/api/src/routes/orders.ts`):**
    - Mounted router at `/api/v1/orders`.
    - `POST /api/v1/orders`: Validates delivery payload with Zod, reads active cart from Redis (`cart:{sessionId}` or `cart:{customerId}`), generates sequential order identifier (`PXP-2026-XXXX`), calculates authoritative financials (Subtotal + Freight + 18% GST), and persists `Order`, `OrderAddress`, and `OrderItem` records with status `PENDING_PAYMENT`.
    - `POST /api/v1/orders/:orderId/simulate-payment`:
      - Handles `{ action: 'decline' }`: transitions order status to `CANCELLED` and returns HTTP 400 with payment rejection details.
      - Handles `{ action: 'approve' }`: transitions order status to `PAID` and immediately advances pipeline state to `PRODUCTION_QUEUED`, assigns transaction ref `PAY_SIM_...`, wipes the active Redis cart, and dispatches an HTML/text commercial invoice email via `MailhogEmailAdapter` to both customer and `teampixeltopieces@gmail.com`.
    - `GET /api/v1/orders/:orderId`: Returns complete order hierarchy with items, address, and live status.
  - **Payment Sandbox Frontend Flow (`apps/web/src/components/PaymentModal.tsx` & `CheckoutPage.tsx`):**
    - Checkout "Place Order & Proceed to Payment" creates the order and opens the sandbox modal with order number, customer name/email, and Grand Total formatted with `&#8377;`.
    - Provides simulated action buttons: "Simulate Successful Payment" (emerald) and "Simulate Failed Payment" (rose).
    - Failed payment shows an inline error alert banner with retry capability.
    - Successful payment clears local `CartContext` and redirects to `/order-confirmed/:orderId`.
  - **Order Confirmed Page (`apps/web/src/pages/OrderConfirmedPage.tsx`):**
    - Mounted at `/order-confirmed/:orderId` with breadcrumbs, production queue badge, full order summary, delivery destination, payment transaction ID, and Heidelberg offset press guarantee.
  - **Verification Pass:**
    - Backend: `npx tsc --noEmit` verified 100% clean with 0 errors.
    - Frontend: `npm run build` (`tsc -b && vite build`) completed with 0 errors.
    - Automated test suite `scripts/test-sprint3-step4.mjs` executed and passed 10/10 assertions.
- [x] **Step 5: Final End-to-End Verification Pass & Sprint 3 Closeout** [COMPLETED & VERIFIED]
  - **Customer Order Endpoint (`apps/api/src/routes/orders.ts`):**
    - Added `GET /api/v1/orders/my-orders` guarded by `requireAuth`.
    - Queries PostgreSQL Prisma `Order` model filtered by customer session ID, ordered by `createdAt` descending.
    - Includes `items` and `address`, returning `{ orders: [...] }`.
  - **Frontend Account Dashboard Integration (`apps/web/src/pages/AccountPage.tsx`):**
    - Dynamically queries `/api/v1/orders/my-orders` for authenticated customers.
    - Displays detailed commercial order cards with Order Number, Date, Status Badges (`PRODUCTION_QUEUED`, `PAID`, `SHIPPED`, etc.), Grand Total with `&#8377;`, Delivery City, Line Items with Die-Cut shape and MinIO artwork proof tags.
    - Provides a direct "View Confirmation / Invoice" action linking to `/order-confirmed/:orderId`.
    - Retains clean empty state with "Browse Visiting Cards" CTA when no orders exist.
  - **Master End-to-End Test Suite (`scripts/test-sprint3-final.mjs`):**
    - 57/57 assertions passed:
      1. Signup & bcrypt cost 12 database hash verification with HttpOnly session cookie.
      2. Catalog metadata & tiered calculation for 1,000 units.
      3. MinIO artwork upload and UUID verification.
      4. Cart addition, Redis key sliding TTL, quantity patch to 2,000 units, and tier recalculation.
      5. Delivery quote computation with freight rules and 18% GST.
      6. Sequential order creation (`PXP-2026-XXXX`) with `PENDING_PAYMENT` persistence.
      7. Simulated payment approval, state transition to `PRODUCTION_QUEUED`, and Redis cart flush.
      8. Mailhog invoice email capture and recipient verification.
      9. Authenticated customer dashboard query via `GET /api/v1/orders/my-orders`.
      10. Zero client credentials audit in `localStorage` and verification of all frontend application routes.
  - **Spreadsheet Tracker (`sheets/PixelToPieces_Sprint3.xlsx`):**
    - Updated all 5 rows (Steps 1-5) to `Status = Done` and `Verified? = Yes`.
