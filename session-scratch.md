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
      - Square: 1,000 = ₹1,550 (₹1.55/card), 2,000 = ₹2,740 (₹1.37/card)
    - MinIO file upload pipeline verified with real multipart binary upload (`POST /api/v1/uploads`).
    - Contact form integration verified dispatching live emails to Mailhog (`POST /api/v1/contact`).
- [x] **Storefront & Accounts Verification Walkthrough (`docs/walkthroughs/storefront-accounts-walkthrough.md`):**
  - Documented system architecture, automated test suites, and 6-step manual UI reproduction guide.
- [x] **Spreadsheet Governance Closeout:**
  - `sheets/PixelToPieces_Sprint2.xlsx`: Updated all 5 rows to `Status = Done` and `Verified? = Yes`.

---

# Sprint 3 - Cart, Checkout & Order Pipeline [COMPLETED - 100% VERIFIED]
Date: 2026-09-10
Role: Dev B / Technical Collaborator
Goal: Build the end-to-end commercial print cart, checkout, order state machine, payment simulation, and customer order history.

## Sprint 3 Roadmap & Status:
- [x] **Step 1: Cart Architecture & Redis State Store** [COMPLETED & VERIFIED]
- [x] **Step 2: Cart Storefront UI, Slide-Out Drawer & Dedicated /cart Page** [COMPLETED & VERIFIED]
- [x] **Step 3: Checkout Flow, Delivery Form & Guest Cart Merge** [COMPLETED & VERIFIED]
- [x] **Step 4: Order Pipeline, State Machine & Simulated Payment Gateway** [COMPLETED & VERIFIED]
- [x] **Step 5: Final End-to-End Verification Pass & Sprint 3 Closeout** [COMPLETED & VERIFIED]

---

# Sprint 4 - Pre-Flight Engine, Admin Operator Portal & Fulfillment [ACTIVE]
Date: 2026-09-11
Goal: Build the commercial pre-flight analysis engine, operator production queue, press stage transitions, and automated dispatch fulfillment.

## Sprint 4 Roadmap & Status:
- [x] **Step 1: Pre-Flight Inspection Engine & Artwork Analysis Service (DPI check, bleed/dimensions, color space validation)** [COMPLETED & VERIFIED]
  - Image Inspection Service (`apps/api/src/services/PreflightService.ts`):
    - Powered by `sharp` reading MinIO artwork streams via `MinioStorageAdapter.getFileBuffer()`.
    - Calculates effective resolution (DPI) relative to $91 \times 56\text{ mm}$ canvas ($3.58 \times 2.20\text{ inches}$) with $\ge 300\text{ DPI}$ threshold enforcement.
    - Enforces 3mm full bleed canvas compliance (minimum $1075 \times 661\text{ px}$).
    - Detects color space (`cmyk`, `srgb`, `rgb`) and issues structured warnings when RGB profile is submitted.
    - Produces structured `PreflightReport` interface with status (`PASSED`, `WARNING`, `FAILED`), DPI metrics, dimensions, errors, and warnings.
  - Relational Schema Migration (`apps/api/prisma/schema.prisma`):
    - Added `preflightReport Json? @map("preflight_report")` to `OrderItem` model.
    - Applied PostgreSQL migration `20260911172725_add_preflight_report_to_order_item`.
    - Regenerated `@prisma/client` across Docker container and host.
  - Pre-Flight API Routes (`apps/api/src/routes/preflight.ts`):
    - Mounted router at `/api/v1/preflight`.
    - `POST /api/v1/preflight/inspect/:fileId`: Inspects MinIO file buffer and returns live `PreflightReport`.
  - Order Pipeline Integration (`apps/api/src/routes/orders.ts`):
    - Automatically executes pre-flight analysis during `POST /api/v1/orders` and persists `preflightReport` onto `OrderItem` record.
    - Exposes `preflightReport` in order retrieval endpoints (`GET /api/v1/orders/:orderId` and `GET /api/v1/orders/my-orders`).
  - Verification Pass:
    - Backend: `npx tsc --noEmit` verified 100% clean with 0 errors.
    - Frontend: `npm run build` (`tsc -b && vite build`) built in 612ms with 0 errors.
    - Automated test suite `scripts/test-sprint4-step1.mjs` executed and passed 29/29 assertions.
  - Spreadsheet Tracker (`sheets/PixelToPieces_Sprint4.xlsx`):
    - Row 4 (Step 1) updated to `Status = Done`, `Verified? = Yes`.

- [x] **Step 2: Admin Operator Auth & Production Queue Dashboard** [COMPLETED & VERIFIED]
  - Schema & Role-Based Access Control (RBAC):
    - Added `role String @default("CUSTOMER")` to `Customer` model in `apps/api/prisma/schema.prisma`.
    - Extended `OrderStatus` enum with press pipeline statuses: `PLATE_MAKING`, `ON_PRESS`, `DIE_CUTTING`, `READY_TO_SHIP`.
    - Applied PostgreSQL migration `20260911180200_add_customer_role_and_pipeline_statuses`.
    - Regenerated Prisma Client across Docker and host.
  - Authentication & Middleware (`apps/api/src/middleware/adminAuth.ts`):
    - Supports dual auth: `Authorization: Bearer ${ADMIN_API_TOKEN}` for machine tasks AND session cookies with `role === 'ADMIN'`.
    - Strict RBAC: Rejects unauthenticated requests with `401 Unauthorized` and customer sessions with `403 Forbidden`.
    - Exposed `ensureAdminUser()` seeding default operator account `admin@pixeltopieces.local` / `AdminPassword2026!`.
  - Production Queue API (`apps/api/src/routes/admin.ts`):
    - Mounted router at `/api/v1/admin`.
    - `GET /api/v1/admin/production/queue`:
      - Supports `shape` filtering (`standard`, `rounded`, `square`, `all`).
      - Supports `status` filtering (defaults to active production states: `PRODUCTION_QUEUED`, `PLATE_MAKING`, `ON_PRESS`, `DIE_CUTTING`).
      - FIFO priority ordering (`createdAt` ascending) for gang-run imposition.
      - Returns complete order models with items, `preflightReport`, delivery address, and live queue breakdown stats.
    - `PATCH /api/v1/admin/production/orders/:id/status`: Enables operator workflow status progression.
  - Frontend Admin Operator Dashboard (`apps/web/src/pages/admin/ProductionQueuePage.tsx`):
    - Mounted at `/admin/production` in `apps/web/src/App.tsx`.
    - Client-side Admin Route Guard: Redirects unauthenticated or customer users to `/login` with an unauthorized operator notice banner.
    - Industrial Heidelberg pressroom UI:
      - Live pipeline counter badges (`PRODUCTION_QUEUED`, `PLATE_MAKING`, `ON_PRESS`, `DIE_CUTTING`).
      - Die-cut shape filter tabs (`All Shapes`, `Standard Cut`, `Rounded Corners`, `Square Format`).
      - Pre-flight status filter buttons (`All`, `Passed/Warning`, `Failed`).
      - Search bar filtering by order number, customer name, email, or city.
      - Order cards with FIFO sequence, customer info, delivery destination city, and workflow state selector.
      - Pre-flight badges: Emerald `300 DPI - READY`, Amber `300 DPI - RGB WARNING`, Rose `FAIL (< 300 DPI)`.
      - Artwork proof preview thumbnail with "Download Hi-Res for CTP" link.
      - Collapsible Pre-Flight Inspector drawer detailing effective DPI, dimensions, bleed, and color space channels.
    - Updated `Navbar.tsx` and `LoginPage.tsx` for seamless admin navigation and login banner notifications.
  - Verification & Governance:
    - Backend build: `cd apps/api; npx tsc --noEmit` exited 0.
    - Frontend build: `cd apps/web; npm run build` built in 519ms with 0 errors.
    - Automated test suite `scripts/test-sprint4-step2.mjs` passed all 17/17 assertions (401 unauthenticated, 403 customer, 200 admin/token, shape filters, FIFO order, status updates, queue stats).
    - Spreadsheet Tracker (`sheets/PixelToPieces_Sprint4.xlsx`): Row 5 (Step 2) marked `Status = Done`, `Verified? = Yes`.

- [x] **Step 3: Order State Machine Transitions, Sequence Enforcement & Operator Audit Timeline** [COMPLETED & VERIFIED]
  - State Machine Service (`apps/api/src/services/OrderStateMachine.ts`):
    - Strict forward progression rules for commercial press operations:
      - `PRODUCTION_QUEUED` -> `PLATE_MAKING`
      - `PLATE_MAKING` -> `ON_PRESS`
      - `ON_PRESS` -> `DIE_CUTTING`
      - `DIE_CUTTING` -> `READY_TO_SHIP`
    - Emergency Floor Halt: Any active production state can transition to `CANCELLED` with mandatory operator floor reason.
    - Terminal State Protection: `SHIPPED` and `CANCELLED` are terminal and immutable; any modification attempts strictly rejected.
    - Backward / Illegal Jump Prevention: Directly jumping stages (e.g. `PRODUCTION_QUEUED` -> `ON_PRESS`) or reverting backward (e.g. `PLATE_MAKING` -> `PRODUCTION_QUEUED`) rejected with HTTP 400 and list of allowable next states.
  - Relational Schema Migration (`apps/api/prisma/schema.prisma`):
    - Added model `OrderStatusHistory` mapped to table `order_status_history` (`id`, `orderId`, `fromStatus`, `toStatus`, `operatorEmail`, `notes`, `createdAt`).
    - Added `statusHistory OrderStatusHistory[]` relation to `Order` model.
    - Synchronized database with `prisma db push` and regenerated `@prisma/client`.
  - Transactional API Endpoints (`apps/api/src/routes/admin.ts`):
    - `PATCH /api/v1/admin/production/orders/:id/status`: Validates transition sequence using `OrderStateMachine.validateTransition()` and executes atomic `prisma.$transaction` updating `Order.status` + inserting `OrderStatusHistory`.
    - `GET /api/v1/admin/production/orders/:id/timeline`: Returns chronological audit log with operator email, from/to states, timestamps, and floor notes.
    - Updated `GET /api/v1/orders/:orderId` and `GET /api/v1/orders/my-orders` in `apps/api/src/routes/orders.ts` to include `statusHistory`.
  - Frontend Admin Operator Dashboard (`apps/web/src/pages/admin/ProductionQueuePage.tsx`):
    - Guided progressive action buttons: `Advance to Plate Making` -> `Start Press Run` -> `Move to Die Cutting` -> `Ready to Ship`.
    - Emergency Floor Halt button opening operator modal with mandatory reason prompt.
    - Interactive slide-out Floor Audit Log timeline drawer showing full chronological operator history.
  - Customer Order Progress Tracker (`apps/web/src/pages/AccountPage.tsx`):
    - Multi-stage visual `PressroomTracker` progress bar: `Order Placed` -> `Plate Making` -> `On Press` -> `Die Cutting` -> `Ready to Ship` -> `Shipped`.
    - Real-time indicator of active press stage and latest operator timestamp.
  - Verification & Governance:
    - Backend build: `cd apps/api; npx tsc --noEmit` exited with 0 errors.
    - Frontend build: `cd apps/web; npm run build` built in 1.37s with 0 errors.
    - Automated test suite `scripts/test-sprint4-step3.mjs` passed all 17/17 assertions (RBAC 401/403, illegal jump rejection, backward transition rejection, valid forward progression, chronological audit log, customer visibility, emergency floor halt, terminal state enforcement).
    - Regression test `scripts/test-sprint4-step2.mjs` passed all 17/17 assertions.
    - Spreadsheet Tracker (`sheets/PixelToPieces_Sprint4.xlsx`): Row 6 (Step 3) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` green fill.

- [x] **Step 4: Dispatch & Shipping Fulfillment (Carrier Tracking, Transition to SHIPPED & Mailhog Dispatch)** [COMPLETED & VERIFIED]
  - Schema Fulfillment Enhancements (`apps/api/prisma/schema.prisma`):
    - Added `trackingNumber String? @map("tracking_number")`, `carrier String? @map("carrier")`, and `shippedAt DateTime? @map("shipped_at")` to model `Order`.
    - Applied migrations with `docker compose exec -T backend_api npx prisma db push` and regenerated `@prisma/client`.
  - Dispatch & Shipping API Route (`apps/api/src/routes/admin.ts`):
    - Added `POST /api/v1/admin/production/orders/:id/ship` (and alias `/orders/:id/ship`) guarded by `adminAuth`.
    - Payload validation: Requires non-empty `carrier` and `trackingNumber` (returns 400 on missing fields, 404 on missing order).
    - Strict sequence pre-condition: Enforces `order.status === 'READY_TO_SHIP'`, rejecting non-ready states (e.g., `PRODUCTION_QUEUED`) with HTTP 400.
    - Atomic execution: Updates `Order.status = 'SHIPPED'`, `carrier`, `trackingNumber`, `shippedAt = new Date()`, and creates `OrderStatusHistory` record `READY_TO_SHIP -> SHIPPED` with operator email and tracking notes.
    - Dispatches comprehensive dispatch notification email via `MailhogEmailAdapter` to customer email and internal team copy (`teampixeltopieces@gmail.com`).
  - Order Retrieval Payloads:
    - Updated `GET /api/v1/orders/my-orders` and `GET /api/v1/orders/:orderId` in `apps/api/src/routes/orders.ts` to include `carrier`, `trackingNumber`, and `shippedAt`.
  - Frontend Operator Dashboard (`apps/web/src/pages/admin/ProductionQueuePage.tsx`):
    - Added "Dispatch & Ship Order" action button for orders in `READY_TO_SHIP`.
    - Modal popup with carrier dropdown (`Blue Dart`, `Delhivery`, `DTDC`, `Speed Post`, `Bluedart Apex Cargo`), tracking number input, and fulfillment notes.
    - Rendered Courier Tracking Badge (`Carrier + AWB`) on shipped order cards.
  - Frontend Customer Account (`apps/web/src/pages/AccountPage.tsx`):
    - Updated `PressroomTracker` to mark Stage 6 ("Dispatched / Shipped") as fully completed when `status === 'SHIPPED'`.
    - Added styled courier dispatch banner displaying carrier partner, tracking AWB number, and dispatch date.
  - Verification & Governance:
    - Automated verification suite `scripts/test-sprint4-step4.mjs`: All 15/15 tests passed (RBAC 401/403, missing field validation, 404 missing order, rejection of non-READY_TO_SHIP orders, successful dispatch, status history logging, Mailhog email delivery, customer API exposure, terminal state immutability).
    - TypeScript compilation: `npx tsc --noEmit` on both `apps/api` and `apps/web` exited with 0 errors.
    - Production bundle build: `npm run build` on `apps/web` passed in 615ms with 0 errors.
    - Spreadsheet Tracker (`sheets/PixelToPieces_Sprint4.xlsx`): Row 7 (Step 4) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` green fill.

- [x] **Step 5: Minimal verification pass across Pre-Flight, Operator Queue & Dispatch Notifications** [COMPLETED & VERIFIED — SPRINT 4 100% CLOSEOUT]
  - Master End-to-End Test Suite (`scripts/test-sprint4-final.mjs`):
    - Executed 19 exhaustive assertions across all 5 operational sections with 100% success rate:
      - **Section 1: Customer Order & Pre-Flight Analysis:** Registered fresh customer, generated 300 DPI bleed-compliant image buffer ($1075 \times 661\text{ px}$), uploaded to MinIO, populated cart with rounded visiting cards, placed order, verified preflightReport persisted on `OrderItem` with 300 DPI, bleed compliance, sRGB advisory, and simulated payment approval to `PRODUCTION_QUEUED`.
      - **Section 2: Operator RBAC & Queue Filtering:** Authenticated admin operator session, verified customer 403 Forbidden rejection on operator queue, verified FIFO queue order (oldest timestamp first across 15 active orders), and verified die-cut shape filtering (`?shape=rounded`).
      - **Section 3: Pressroom State Transitions & Audit Timeline:** Step-by-step state machine advance: `PRODUCTION_QUEUED` &rarr; `PLATE_MAKING` &rarr; `ON_PRESS` &rarr; `DIE_CUTTING` &rarr; `READY_TO_SHIP`, and verified complete chronological operator audit timeline with operator email and machine station notes.
      - **Section 4: Shipping Fulfillment & Mailhog Verification:** Dispatched order via `POST /api/v1/admin/production/orders/:id/ship` with carrier `"Blue Dart"` and AWB `"BD-FINAL-2026-0001"`. Queried Mailhog REST API confirming customer dispatch email delivery with matching order number, carrier, and tracking AWB.
      - **Section 5: Customer Account Order Reflection:** Customer queried `GET /api/v1/orders/my-orders` confirming `SHIPPED` status with carrier and AWB, and single order detail query confirming 6 press stages completed and complete audit history.
  - Zero Mock Data: Real PostgreSQL relational persistence, real Redis sessions, real MinIO object storage, and real Mailhog SMTP transmission.
  - Build & Type Verification:
    - Backend API: `cd apps/api; npx tsc --noEmit` exited 0 (0 errors).
    - Frontend Web: `cd apps/web; npm run build` (`tsc -b && vite build`) built in 615ms with 0 errors.
  - Governance Workbook (`sheets/PixelToPieces_Sprint4.xlsx`):
    - All 5 steps (Row 4 to Row 8) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` soft green fill. Sprint 4 is 100% complete.

## Sprint 5: Catalog Expansion, Dynamic Pre-Flight, Gateway Integration & Imposition [ACTIVE]
Date: 2026-09-17
Goal: Expand commercial catalog with dynamic dimension matrices (Letterheads, Flyers, Envelopes), dynamic SKU preflight inspection, production payment gateway with HMAC verification, and gang-run imposition layout generator with Heidelberg sheet planner.

- [x] **Step 1: Multi-Product Catalog & Dimension Matrix (Letterheads A4, Marketing Flyers A5/A4, Envelopes DL)** [COMPLETED & VERIFIED]
  - Schema & Database Updates (`apps/api/prisma/schema.prisma`):
    - Extended `ProductCategory` enum: `visiting_cards`, `stationery_letterheads`, `stationery`, `marketing_flyers`, `marketing`, `envelopes`, `packaging_labels`.
    - Extended `Product` model: `sku` (`String? @unique`), `trimWidthMm`, `trimHeightMm`, `bleedMm` (default 3), `defaultDpi` (default 300), and `pricingMatrix` (`Json?`).
    - Added `sku String?` to `OrderItem` model.
    - Synchronized schema via `prisma db push` and generated Prisma Client across host and Docker container.
  - Multi-Product Catalog Seeding (`apps/api/prisma/seed.ts`):
    - `VISITING_CARD`: 85 × 55 mm (3mm bleed, 91 × 61 mm canvas), 350 GSM Art Card, MOQ 1,000 (step 1,000), die-cut variants (Standard, Rounded, Square), starting ₹1.30/card.
    - `LETTERHEAD_A4`: 210 × 297 mm (3mm bleed, 216 × 303 mm canvas), 100 GSM / 120 GSM Executive Bond, MOQ 500 (step 500), starting ₹3.20/sheet.
    - `FLYER_A5`: 148 × 210 mm (3mm bleed, 154 × 216 mm canvas), 130 GSM Gloss / 170 GSM Matte Art Paper, MOQ 500 (step 500), starting ₹1.80/flyer.
    - `ENVELOPE_DL`: 110 × 220 mm (3mm bleed, 116 × 226 mm canvas), 100 GSM Royal Executive Bond (Standard & Window cut), MOQ 500 (step 500), starting ₹3.80/env.
  - Dynamic Pre-Flight Engine (`apps/api/src/services/PreflightService.ts`):
    - Added `ProductDimensionProfile` and `PRODUCT_PROFILES` map.
    - Dynamic calculation of required bleed canvas and resolution (DPI) thresholds tailored to product trim dimensions + 3mm bleed margin.
    - Added orientation flexibility and backwards compatibility for standard card sizes (89 × 51 mm and 85 × 55 mm).
    - Aliased `analyzeArtwork` and updated `inspectArtwork` to accept SKU / custom profiles.
  - API Routes Integration:
    - `preflight.ts`: Accepts `?sku=` query or body parameter.
    - `products.ts`: Returns `sku`, dimensions, and `pricingMatrix`.
    - `cart.ts`: Dynamically validates MOQ (500 vs 1000) and step increments based on product base tiers.
    - `orders.ts`: Populates `sku` on `OrderItem`, runs dynamic SKU-specific pre-flight inspection, and serializes `sku` on retrieval endpoints.
  - Frontend Storefront (`apps/web/src/pages/ProductDetailPage.tsx`):
    - Dynamic geometry preview supporting A4 Letterhead sheet, A5 Flyer sheet, DL Wallet Envelope, and Visiting Card die-cut shapes.
    - Dynamic MOQ stepper adapting to 500 vs 1,000 unit increments.
    - Dynamic paper finish notes and unit pricing labels (`card`, `sheet`, `env`, `unit`).
  - Verification & Governance:
    - Automated verification suite `scripts/test-sprint5-step1.mjs`: All 11/11 tests passed across 4 sections.
    - Backend build: `cd apps/api; npx tsc --noEmit` exited 0 (0 errors).
    - Frontend build: `cd apps/web; npm run build` (`tsc -b && vite build`) built in 462ms with 0 errors.
    - Spreadsheet Tracker (`sheets/PixelToPieces_Sprint5.xlsx`): Row 4 (Step 1) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` green fill.

- [x] **Step 2: Production Payment Gateway & Webhook Signature Engine (Razorpay HMAC Verification)** [COMPLETED & VERIFIED]
  - Relational Schema & Enum Updates (`apps/api/prisma/schema.prisma`):
    - Added `PAYMENT_FAILED` to `OrderStatus` enum.
    - Added `gatewayOrderId String? @map("gateway_order_id")` and `paymentSignature String? @map("payment_signature")` to `Order` model.
    - Synchronized schema via `prisma db push` and regenerated Prisma Client on host and container.
  - Payment Service & Cryptographic HMAC Verification (`apps/api/src/services/PaymentService.ts`):
    - `createPaymentOrder(orderId, amountInr, currency)`: Generates gateway order ID (`order_<hex>`) and saves `gatewayOrderId` on Order record.
    - `verifyWebhookSignature(rawBody, signature, secret)`: Computes HMAC-SHA256 digest over the raw payload buffer using `crypto.createHmac('sha256', secret)` and performs timing-safe buffer comparison via `crypto.timingSafeEqual`.
    - `verifyPaymentSignature(orderId, paymentId, signature, secret)`: Validates client callback signature `HMAC-SHA256(orderId|paymentId)` using timing-safe comparison.
  - Webhook & Payment API Endpoints (`apps/api/src/routes/payments.ts`):
    - Mounted at `/api/v1/payments`.
    - `POST /api/v1/payments/create-order`: Guarded by `requireAuth`. Enforces order ownership, verifies `PENDING_PAYMENT` state, and returns gateway credentials.
    - `POST /api/v1/payments/webhook`: Captures `req.rawBody` buffer, verifies `x-razorpay-signature`, rejecting tampered/forged/missing signatures with HTTP 400.
      - `payment.captured` / `order.paid`: Matches order by `gatewayOrderId`, enforces idempotency guard (returns 200 with `alreadyProcessed: true` if already handled), atomically updates status to `PRODUCTION_QUEUED`, sets `paymentId` and `paymentSignature`, logs `OrderStatusHistory` entry, and dispatches invoice email via `MailhogEmailAdapter`.
      - `payment.failed`: Transitions order to `PAYMENT_FAILED` and records failure reason and error code in `OrderStatusHistory`.
    - `POST /api/v1/payments/verify`: Guarded by `requireAuth`. Validates client checkout callback signature and advances order if not already processed.
  - State Machine Synchronization (`apps/api/src/services/OrderStateMachine.ts`):
    - Added `PAYMENT_FAILED` transitions: `PENDING_PAYMENT` &rarr; `PAYMENT_FAILED`, and `PAYMENT_FAILED` &rarr; `[PENDING_PAYMENT, PRODUCTION_QUEUED, CANCELLED]`.
  - Frontend Checkout & Sandbox Integration (`apps/web/src/components/PaymentModal.tsx`):
    - Automatically initializes gateway order via `POST /api/v1/payments/create-order` on modal mount.
    - Displays Gateway Order ID, Razorpay Key ID, and HMAC SHA256 timing-safe security badge.
    - Provides interactive controls to simulate authorized payment (advancing to `PRODUCTION_QUEUED`) or test card failure (advancing to `PAYMENT_FAILED`).
  - Verification & Governance:
    - Master automated test suite `scripts/test-sprint5-step2.mjs`: All 35/35 assertions passed (0 failed) across 6 operational sections.
    - Regression test `scripts/test-sprint5-step1.mjs`: 11/11 tests passed.
    - TypeScript compilation: `cd apps/api; npx tsc --noEmit` &rarr; 0 errors.
    - Frontend bundle build: `cd apps/web; npm run build` &rarr; 0 errors (built in 452ms).
    - Governance Tracker (`sheets/PixelToPieces_Sprint5.xlsx`): Row 5 (Step 2) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` soft green fill.

- [x] **Step 3: Gang-Run Imposition Layout Generator & Heidelberg Sheet Planner** [COMPLETED & VERIFIED]
  - Imposition Engine (`apps/api/src/services/ImpositionService.ts`):
    - Configured Heidelberg industrial parent sheet profiles:
      - `SM74_HALF`: 736.6 × 508 mm (29 × 20 in), Gripper lead margin: 15mm, Tail margin: 8mm, Side margins: 8mm. Printable area: 720.6 × 485 mm.
      - `CD102_FULL`: 1020 × 720 mm (40 × 28 in), Gripper lead margin: 15mm, Tail margin: 8mm, Side margins: 8mm. Printable area: 1004 × 697 mm.
    - 2D grid placement algorithm with orientation optimization: compares normal vs 90° rotated layout to maximize capacity (yields 55-up for standard visiting cards on SM74_HALF, and 105-up on CD102_FULL).
    - Computes exact slot coordinates (xMm, yMm, widthMm, heightMm), trim box, 3mm bleed box, and layout efficiency percentage (81.6%).
    - Generates complete, scalable vector SVG containing:
      - Master sheet bounding box with 15mm gripper lead edge hatched pattern (`gripperStripe`).
      - 5mm L-shaped Polar guillotine corner crop marks (`crop-marks`).
      - 9-patch CMYK densitometer calibration strip (Cyan, Magenta, Yellow, Key, 3C Gray) (`cmyk-calibration-bar`).
      - Concentric circle crosshair registration targets at sheet midpoints (`registration-targets`).
      - Text slug header with press model, substrate, total up count, slot utilization, efficiency, and job ID reference labels.
  - Admin API Routes (`apps/api/src/routes/admin.ts`):
    - `POST /api/v1/admin/production/imposition/calculate` & alias `POST /api/v1/admin/production/impose`:
      - Guarded by `adminAuth` (401 unauthenticated, 403 customer, 200 admin).
      - Validates `sheetProfile` (`SM74_HALF` | `CD102_FULL`), rejecting invalid profiles with 400 Bad Request.
      - Supports optional substrate filter and optional `orderIds` filter; otherwise queries queued orders in `PRODUCTION_QUEUED` / `PLATE_MAKING`.
      - Extracts substrate via `extractItemSubstrate` and resolves dimensions via `resolveDimensionProfile`.
    - `POST /api/v1/admin/production/imposition/batch-advance`:
      - Validates non-empty `orderIds` array (400 on empty, 404 on missing orders).
      - Atomically transitions all specified orders to `PLATE_MAKING` in a single `prisma.$transaction`.
      - Automatically logs `OrderStatusHistory` audit entries with operator email and CTP imposition notes.
  - Frontend Operator Sheet Planner (`apps/web/src/pages/admin/ProductionQueuePage.tsx`):
    - Header button: "Imposition Planner" launches full-screen modal with page-scoped dark/light theme support.
    - Interactive Heidelberg profile toggle: SM 74 Half (736.6 × 508mm) vs CD 102 Full (1020 × 720mm).
    - Substrate filter tabs: dynamically derived from active orders in the queue (e.g. 350 GSM Artboard, 100 GSM Bond, 130 GSM Gloss Art).
    - Live layout efficiency metrics card: efficiency progress bar (81.6%), capacity badge (55-up), utilized slots count, and grid geometry (11 × 5).
    - Candidate items checklist with multi-select / select all controls, order badge, customer info, SKU, and placed status.
    - Interactive vector SVG viewer with pan/zoom controls (Zoom In, Zoom Out, Reset 100%), print quality legend, and export SVG forme button (`.svg` download).
    - "Advance Forme to CTP Plate Making" batch button that advances all placed orders atomically and updates the live queue.
  - Verification & Governance:
    - Master automated test suite `scripts/test-sprint5-step3.mjs`: All 47/47 assertions passed (0 failed) across all 7 sections (RBAC, SM74 calculation, CD102 calculation & alias endpoint, SVG structure & quality marks, substrate isolation, batch advance to CTP plate making, error guards).
    - Regression test suites passed: `test-sprint5-step1.mjs` (11/11 passed) and `test-sprint5-step2.mjs` (35/35 passed).
    - TypeScript compilation: `cd apps/api; npx tsc --noEmit` &rarr; 0 errors.
    - Frontend bundle build: `cd apps/web; npm run build` &rarr; 0 errors (built in 888ms).
    - Governance Tracker (`sheets/PixelToPieces_Sprint5.xlsx`): Row 6 (Step 3) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` soft green fill.

- [x] **Step 4: Customer Visual Proofing Canvas & Hi-Res Print PDF Generator** [COMPLETED & VERIFIED]
  - Prepress Vector PDF Generation Engine (`apps/api/src/services/PdfGeneratorService.ts`):
    - Powered by vector PDF engine (`pdfkit` / `@types/pdfkit`) with precise metric-to-point conversions (1 mm = 2.83465 pt).
    - Resolves product dimension profile dynamically (`resolveDimensionProfile(sku)`):
      - VISITING_CARD: 85 × 55 mm trim
      - LETTERHEAD_A4: 210 × 297 mm trim
      - FLYER_A5: 148 × 210 mm trim
      - ENVELOPE_DL: 220 × 110 mm trim
    - Computes 1:1 Page Size = Trim + 2 × Bleed (3mm) + 2 × Slug Margin (10mm).
    - Fetches and normalizes artwork buffer from MinIO storage, embedding into the exact 3mm Bleed Box.
    - Draws 4 corner L-shaped 5mm Polar guillotine crop marks positioned outside trim lines with a 0.5mm clearance offset.
    - Renders 9-patch CMYK calibration densitometer strip (Cyan, Magenta, Yellow, Key, 3C Neutral Gray).
    - Draws concentric circle registration crosshair targets at page edge midpoints.
    - Adds Press Slug metadata header: Job ID, SKU, Substrate, Prepress Timestamp, and Color Profile (ISO Coated v2 / SWOP CMYK).
    - Uploads generated PDF to MinIO bucket (`pixeltopieces`) as `pxp-print-<uuid>.pdf`.
  - Database Schema & Relational Storage (`apps/api/prisma/schema.prisma`):
    - Added `printPdfFileId String? @map("print_pdf_file_id")` to `OrderItem` model.
    - Synchronized schema via `prisma db push` and regenerated Prisma Client on host and Docker container.
  - Backend Prepress API Endpoints (`apps/api/src/routes/admin.ts`, `apps/api/src/routes/preflight.ts`):
    - `POST /api/v1/preflight/generate-pdf/:orderItemId`: Prepress generation endpoint that triggers `PdfGeneratorService.generatePrintReadyPdf` and persists `printPdfFileId` to PostgreSQL `order_items`.
    - `GET /api/v1/admin/production/orders/:orderId/items/:itemId/pdf` (and alias `/orders/:orderId/items/:itemId/pdf`):
      - Strictly guarded by `adminAuth` (401 Unauthorized for unauthenticated, 403 Forbidden for customer).
      - If PDF is already generated, streams file directly from MinIO; otherwise generates on-the-fly, persists to DB, and streams.
      - Sets headers: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="pxp-print-<orderNumber>-<sku>.pdf"`, and `Content-Length`.
  - Frontend Interactive Visual Proofing Canvas (`apps/web/src/components/ProofingModal.tsx`):
    - Modal dialog displaying interactive SVG overlay over the customer's high-resolution artwork:
      - Red dashed Bleed Boundary (+3mm cut tolerance zone).
      - Cyan solid Trim Cut Line (final finished size).
      - Green dashed Safe Margin Zone (3mm inside trim where text and logos must remain).
    - Real-time dimension indicators displaying Trim, Bleed, and Safe dimensions in millimeters.
    - Layer visibility toggles: Bleed Box, Trim Line, Safe Area.
    - Pan/Zoom controls (Zoom In, Zoom Out, Reset 100%) and responsive canvas scaling.
    - Educational warning banner explaining the purpose of bleed and safe zones to avoid text clipping.
    - Mandatory Customer Proof Approval checkbox ("I have verified that all critical text is within the green safe zone...").
  - Storefront & Operator Integration:
    - `ProductDetailPage.tsx`: Added "Visual Proof & Margins" button on uploaded artwork card, launching `ProofingModal` with live preview and approval state badge.
    - `ProductionQueuePage.tsx`: Added "Print PDF" download button on order item cards linking directly to `/api/v1/admin/production/orders/:orderId/items/:itemId/pdf`.
  - Verification & Governance:
    - Master automated test suite `scripts/test-sprint5-step4.mjs`: All 28/28 assertions passed (0 failed) across all 4 sections (Prepress PDF generation, Admin RBAC & PDF streaming, Multi-Product catalog generation for Letterhead A4 & Flyer A5, Database persistence & admin queue sync).
    - Full regression suite passed: `test-sprint5-step1.mjs` (11/11 passed), `test-sprint5-step2.mjs` (35/35 passed), `test-sprint5-step3.mjs` (47/47 passed).
    - TypeScript compilation: `cd apps/api; npx tsc --noEmit` &rarr; 0 errors.
    - Frontend bundle build: `cd apps/web; npm run build` &rarr; 0 errors (built in 701ms).
    - Governance Tracker (`sheets/PixelToPieces_Sprint5.xlsx`): Row 7 (Step 4) marked `Status = Done`, `Verified? = Yes`.

- [x] **Step 5: Master Integration Verification & Multi-Product Flow Pass** [COMPLETED & VERIFIED - SPRINT 5 100% CLOSEOUT]
  - Master Integration Automated Test Suite (`scripts/test-sprint5-final.mjs`):
    - Executed 65 comprehensive, real-world integration assertions across all 7 operational sections with 100% pass rate (0 failed, 0 mocks):
      - **Section 1 (Multi-SKU Cart & Dynamic Pre-Flight):** Registered customer, generated and uploaded 300 DPI compliant artwork for Visiting Cards (1075x661) and Letterheads A4 (2551x3579) to MinIO, added both to Redis cart, placed commercial order, and verified dynamic pre-flight inspection executed automatically per SKU.
      - **Section 2 (Payment Gateway & HMAC Webhook):** Created gateway payment order (`POST /api/v1/payments/create-order`), generated valid HMAC-SHA256 signature using `WEBHOOK_SECRET`, dispatched `payment.captured` webhook, verified atomic status advance to `PRODUCTION_QUEUED`, and confirmed payment signature and payment ID relational persistence.
      - **Section 3 (Prepress Print PDF Generation):** Generated press-ready vector PDFs for Visiting Cards and Letterheads A4, verified `printPdfFileId` persistence, and streamed PDF via Admin endpoint with valid `%PDF-1.` binary header, crop marks, slug metadata, and CMYK calibration bar.
      - **Section 4 (Heidelberg Gang-Run Imposition & Batch Advance):** Queried `POST /api/v1/admin/production/imposition/calculate` for `SM74_HALF`, verified 55-up grid capacity, verified 81.6% layout efficiency, verified vector SVG forme containing 15mm lead edge gripper pattern, 5mm Polar guillotine crop marks, 9-patch CMYK densitometer strip, registration crosshairs, and Job Slug label. Executed `POST /api/v1/admin/production/imposition/batch-advance` to advance order to `PLATE_MAKING`.
      - **Section 5 (Sequential Press Lifecycle):** Sequentially advanced order through `PLATE_MAKING` &rarr; `ON_PRESS` &rarr; `DIE_CUTTING` &rarr; `READY_TO_SHIP` with operator notes, verifying complete chronological audit trail in `OrderStatusHistory`.
      - **Section 6 (Logistics Dispatch & Mailhog Notification):** Dispatched order via `POST /api/v1/admin/production/orders/:id/ship` with Blue Dart Express carrier and AWB tracking number, verified order status updated to `SHIPPED` with `shippedAt` timestamp, and confirmed Mailhog captured customer dispatch email notification.
      - **Section 7 (Customer Account Portal Reflection):** Queried `GET /api/v1/orders/my-orders`, verified customer sees live status `SHIPPED`, carrier details, tracking number, and all 2 line items.
  - Regression Testing:
    - `test-sprint5-step1.mjs`: 11/11 tests passed.
    - `test-sprint5-step2.mjs`: 35/35 tests passed.
    - `test-sprint5-step3.mjs`: 47/47 tests passed.
    - `test-sprint5-step4.mjs`: 28/28 tests passed.
    - `test-sprint5-final.mjs`: 65/65 tests passed.
    - **Total Cumulative Automated Coverage for Sprint 5:** 186/186 assertions passed (100%).
  - Build & Typecheck Verifications:
    - Backend Typecheck: `cd apps/api; npx tsc --noEmit` &rarr; 0 errors.
    - Frontend Production Bundle: `cd apps/web; npm run build` &rarr; 0 errors (built in 468ms).
  - Governance Workbook Synchronization:
    - Authoritative tracker `sheets/PixelToPieces_Sprint5.xlsx`: Row 8 (Step 5) marked `Status = Done`, `Verified? = Yes` with soft green fill `#C6E0B4`.
    - Entire Sprint 5 backlog (Steps 1 through 5) is 100% Completed, Verified, and Ready for Deployment.




