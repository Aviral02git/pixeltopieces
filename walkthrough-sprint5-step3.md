# Walkthrough: Sprint 5 Step 3 — Gang-Run Imposition Layout Generator & Heidelberg Sheet Planner

## Executive Summary
- **Authoritative Reference:** [`sheets/PixelToPieces_Sprint5.xlsx`](file:///E:/pxp/sheets/PixelToPieces_Sprint5.xlsx) &rarr; Sheet `Sprint 5`, Row 6 (Step 3).
- **Goal:** Deliver an industrial gang-run imposition layout generator and Heidelberg sheet planner for offset lithographic press runs. Calculates optimal 2D bounding grid layouts for queued orders sharing GSM/finish across Heidelberg parent sheets (`SM74_HALF` and `CD102_FULL`), generates print-quality vector SVG formes complete with Polar guillotine crop marks, CMYK densitometer calibration strips, concentric circle registration targets, and gripper lead margins, and provides an interactive operator sheet planner in the pressroom queue dashboard with atomic batch advance to Computer-to-Plate (`PLATE_MAKING`).

---

## Technical Accomplishments

### 1. Gang-Run Imposition Engine ([`ImpositionService.ts`](file:///E:/pxp/apps/api/src/services/ImpositionService.ts))
- **Press Sheet Profiles:**
  - **Heidelberg Speedmaster 74 (Half Sheet - `SM74_HALF`):**
    - Parent Dimensions: $736.6 \times 508.0\text{ mm}$ ($29 \times 20\text{ in}$).
    - Press Margins: 15.0mm gripper lead margin (press cylinder clamp zone), 8.0mm tail margin, 8.0mm left/right side margins.
    - Active Printable Area: $720.6 \times 485.0\text{ mm}$.
  - **Heidelberg Speedmaster CD 102 (Full Sheet - `CD102_FULL`):**
    - Parent Dimensions: $1020.0 \times 720.0\text{ mm}$ ($40 \times 28.3\text{ in}$).
    - Press Margins: 15.0mm gripper lead margin, 8.0mm tail margin, 8.0mm left/right side margins.
    - Active Printable Area: $1004.0 \times 697.0\text{ mm}$.
- **2D Bounding Grid Placement & Orientation Optimization:**
  - Evaluates both Normal ($W_\text{cut} \times H_\text{cut}$) and $90^\circ$ Rotated ($H_\text{cut} \times W_\text{cut}$) orientations with cutter gutters to maximize $C_x \times C_y$ capacity.
  - Standard Visiting Cards ($85 \times 55\text{ mm}$ trim + 3mm bleed = $91 \times 61\text{ mm}$ cut):
    - On `SM74_HALF`: Rotated layout yields **55-up** ($11 \times 5$), surpassing normal 49-up ($7 \times 7$).
    - On `CD102_FULL`: Layout yields **105-up** ($15 \times 7$).
  - Layout Efficiency Metric: Calculates active grid print coverage against parent sheet area (**81.6%** on SM74 with visiting cards).
- **Press-Ready Vector SVG Forme Generation:**
  - Master sheet bounding box with 1:1 millimetric coordinates and user-select protection.
  - **15mm Lead Gripper Edge:** Hatched pattern band (`pattern id="gripperStripe"`) clearly denoting press cylinder clamp area where no artwork or cut lines may intrude.
  - **5mm L-Shaped Polar Guillotine Crop Marks:** High-precision corner ticks around finished trim boxes for cutter alignment.
  - **9-Patch CMYK Calibration Densitometer Strip:** Cyan 100%, Cyan 50%, Magenta 100%, Magenta 50%, Yellow 100%, Yellow 50%, Key 100%, Key 50%, and 3C Gray patches positioned along the lead gripper margin for press ink density calibration.
  - **Concentric Circle Registration Targets:** Multi-ring crosshair marks at all sheet midpoints (top, bottom, left, right) for 4-color plate registration.
  - **Press Slug Header:** Sheet metadata including press model, substrate, total up count, slot utilization, efficiency percentage, generation timestamp, and job ID reference labels.

---

### 2. Admin Imposition API Endpoints ([`admin.ts`](file:///E:/pxp/apps/api/src/routes/admin.ts))
- **`POST /api/v1/admin/production/imposition/calculate` & `POST /api/v1/admin/production/impose`:**
  - Guarded by `adminAuth` (returns HTTP 401 for unauthenticated requests, HTTP 403 for regular customers, HTTP 200 for admin operators).
  - Validates `sheetProfile` (`SM74_HALF` | `CD102_FULL`), rejecting invalid profile identifiers with HTTP 400 Bad Request.
  - Supports optional `substrate` filter to isolate orders by GSM matrix (e.g. `350 GSM Artboard` vs `100 GSM Bond`).
  - Supports optional `orderIds` filter; if omitted, queries active orders in `PRODUCTION_QUEUED` or `PLATE_MAKING` in FIFO sequence.
  - Normalizes substrate data across legacy and multi-product formats via `extractItemSubstrate()`.
  - Resolves product dimensions via `resolveDimensionProfile()` to guarantee accurate trim and bleed sizing.
- **`POST /api/v1/admin/production/imposition/batch-advance`:**
  - Accepts `{ orderIds: string[], targetStatus?: 'PLATE_MAKING' }`.
  - Validates non-empty `orderIds` array (rejects empty array with HTTP 400, non-existent orders with HTTP 404).
  - Executes atomic state transitions inside a single `prisma.$transaction`:
    - Updates `Order.status = 'PLATE_MAKING'`.
    - Creates `OrderStatusHistory` audit entries with operator email and CTP imposition notes.

---

### 3. Frontend Operator Sheet Planner ([`ProductionQueuePage.tsx`](file:///E:/pxp/apps/web/src/pages/admin/ProductionQueuePage.tsx))
- **Header Launch Button:** Prominently placed "Imposition Planner" button with grid icon alongside queue controls.
- **Page-Scoped Theme Integration:** Fully styled across both Dark (`#0B132B` pressroom blue) and Light operator themes.
- **Press Profile Segmented Toggle:** Instant switching between Heidelberg SM 74 (Half Sheet) and CD 102 (Full Sheet).
- **Dynamic Substrate Filters:** Auto-extracts unique substrates present in active queue orders (e.g., All, 350 GSM Artboard, 100 GSM Bond, 130 GSM Gloss Art).
- **Live Layout Efficiency Card:**
  - Visual efficiency gradient progress bar (81.6%).
  - Key metrics: Capacity (55-up), Utilized Slots, Grid Geometry ($11 \times 5$), Sheet Dimensions, and Gripper Lead Margin.
- **Interactive Queued Items Checklist:** Multi-select and "Select All" controls, showing order number, customer name, SKU, quantity, substrate badge, and "Placed" indicator.
- **Interactive Sheet Previewer:**
  - Pan/zoom toolbar: Zoom Out, Zoom Indicator (50% - 200%), Zoom In, and Reset Zoom (100%).
  - Renders live vector SVG forme with full color calibration bars, guillotine crop marks, lead gripper edge, and job labels.
  - Print quality legend bar with visual color indicators.
- **Pressroom Actions:**
  - **"Advance Forme to CTP Plate Making":** Batch advances all placed orders atomically and refreshes the operator queue.
  - **"Export Vector SVG Forme":** Downloads the complete, production-ready `.svg` file for direct ingestion into CTP plate-making equipment.

---

## Automated Verification Results

### Master Test Suite ([`scripts/test-sprint5-step3.mjs`](file:///E:/pxp/scripts/test-sprint5-step3.mjs))
The automated test runner executes 47 comprehensive assertions across 7 operational sections with **100% success rate**:

```
================================================================================
  PIXELTOPIECES — SPRINT 5 STEP 3 AUTOMATED VERIFICATION SUITE
  Gang-Run Imposition Layout Generator & Heidelberg Sheet Planner
================================================================================

--- SETUP: Customer Account & Production Queued Order ---
  [PASS] Customer account registered successfully
  [PASS] Admin authenticated successfully
  [PASS] Artwork uploaded to MinIO: 4f8d0e0d-6687-4ead-b493-a814e6727bc2.png
  [PASS] Added visiting cards to cart (201)
  [PASS] Created test order PXP-2026-1033 (bfb61cc7-930b-4eb7-8d82-5b9235cbbc7c)
  [PASS] Order advanced to PRODUCTION_QUEUED

--- SECTION 1: Admin RBAC & Route Access Guard ---
  [PASS] Unauthenticated request rejected with 401 Unauthorized
  [PASS] Customer session rejected with 403 Forbidden
  [PASS] Admin session authorized with 200 OK

--- SECTION 2: Heidelberg SM74_HALF Imposition Calculation ---
  [PASS] SM74_HALF calculation returned 200 OK
  [PASS] Sheet profile verified: SM74_HALF
  [PASS] Sheet dimensions verified: 736.6 x 508.0 mm
  [PASS] Printable area verified: 720.6 x 485.0 mm
  [PASS] Press margins verified: 15mm gripper lead, 8mm tail, 8mm sides
  [PASS] Heidelberg SM 74 total up count verified: 55-up (>= 48)
  [PASS] Grid geometry verified: 11 cols x 5 rows
  [PASS] Sheet layout efficiency verified: 81.6% (> 50%)
  [PASS] Total cells generated matches capacity: 55 cells
  [PASS] Queued test order PXP-2026-1033 included in imposition
  [PASS] Cell 0 respects lead margins: x=17.8mm (>=8mm), y=17mm (>=15mm gripper)

--- SECTION 3: Heidelberg CD102_FULL & /impose Alias Endpoint ---
  [PASS] POST /admin/production/impose alias returned 200 OK
  [PASS] CD102 profile verified: CD102_FULL
  [PASS] CD102 full sheet dimensions verified: 1020.0 x 720.0 mm
  [PASS] CD102 printable area verified: 1004.0 x 697.0 mm
  [PASS] CD 102 capacity verified: 105-up (>= 90)
  [PASS] CD 102 grid columns x rows matches total up count: 15 x 7 = 105

--- SECTION 4: Vector SVG Forme Structure & Press Quality Elements ---
  [PASS] Vector SVG forme generated and non-empty
  [PASS] SVG root contains valid viewBox matching Heidelberg sheet dimensions (736.6 x 508mm)
  [PASS] SVG contains 15mm lead edge hatched gripper zone pattern
  [PASS] SVG contains 5mm L-shaped Polar guillotine crop marks
  [PASS] SVG contains 9-patch CMYK calibration densitometer strip
  [PASS] SVG contains concentric circle crosshair registration targets
  [PASS] SVG contains job reference label for order PXP-2026-1033

--- SECTION 5: Substrate Isolation Filtering ---
  [PASS] Substrate filter '350 GSM Artboard' correctly includes matching test order
  [PASS] Utilized slots > 0 (1)
  [PASS] Substrate filter '100 GSM Bond' correctly isolates and excludes 350 GSM test order
  [PASS] Utilized slots is 0 for isolated substrate

--- SECTION 6: Atomic Batch Advance to CTP Plate Making ---
  [PASS] Batch advance API returned 200 OK
  [PASS] Batch advance confirms transition to PLATE_MAKING
  [PASS] Order bfb61cc7-930b-4eb7-8d82-5b9235cbbc7c included in batch update confirmation
  [PASS] Order status in PostgreSQL confirmed as PLATE_MAKING (was PRODUCTION_QUEUED)
  [PASS] OrderStatusHistory audit log record created for CTP plate making transition
  [PASS] Audit log records operator email: admin@pixeltopieces.local
  [PASS] Audit log contains CTP imposition notes: "Gang-run imposition layout generated (Heidelberg CTP Plate Making)"

--- SECTION 7: Input Validation & Error Guards ---
  [PASS] Invalid sheet profile rejected with 400 Bad Request
  [PASS] Empty batch advance orderIds rejected with 400 Bad Request
  [PASS] Non-existent orderId rejected with 404 Not Found

================================================================================
  SPRINT 5 STEP 3 TEST RESULTS: 47 PASSED | 0 FAILED
================================================================================
  ALL SPRINT 5 STEP 3 ACCEPTANCE CRITERIA VERIFIED SUCCESSFULLY!
```

### Full Regression Pass
- **Sprint 5 Step 1 ([`scripts/test-sprint5-step1.mjs`](file:///E:/pxp/scripts/test-sprint5-step1.mjs)):** 11/11 tests passed (0 failed).
- **Sprint 5 Step 2 ([`scripts/test-sprint5-step2.mjs`](file:///E:/pxp/scripts/test-sprint5-step2.mjs)):** 35/35 tests passed (0 failed).
- **Sprint 5 Step 3 ([`scripts/test-sprint5-step3.mjs`](file:///E:/pxp/scripts/test-sprint5-step3.mjs)):** 47/47 tests passed (0 failed).

### Typecheck and Build Verification
- **Backend API Typecheck:** `cd apps/api; npx tsc --noEmit` exited 0 with **0 errors**.
- **Frontend Production Bundle Build:** `cd apps/web; npm run build` (`tsc -b && vite build`) built in **888ms** with **0 errors**.

---

## Governance & State Sync
- [`sheets/PixelToPieces_Sprint5.xlsx`](file:///E:/pxp/sheets/PixelToPieces_Sprint5.xlsx): Row 6 (Step 3: Gang-Run Imposition Layout Generator) marked `Status = Done`, `Verified? = Yes` with `#C6E0B4` soft green fill.
- [`session-scratch.md`](file:///E:/pxp/session-scratch.md): Updated with completed Step 3 summary, verified status, and preparation for Step 4.
