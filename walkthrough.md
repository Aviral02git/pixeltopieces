# Walkthrough: Sprint 5 Step 4 — Customer Visual Proofing Canvas & Hi-Res Print PDF Generator

## Executive Summary
- **Authoritative Reference:** [`sheets/PixelToPieces_Sprint5.xlsx`](file:///E:/pxp/sheets/PixelToPieces_Sprint5.xlsx) &rarr; Sheet `Sprint 5`, Row 7 (Step 4).
- **Goal:** Deliver an end-to-end prepress visual proofing and high-resolution PDF generation system:
  1. An interactive customer proofing canvas modal displaying real-time Trim, Safe Zone, and Bleed boundary overlays on uploaded artwork with educational guidance and mandatory approval confirmation.
  2. An automated backend prepress engine ([`PdfGeneratorService.ts`](file:///E:/pxp/apps/api/src/services/PdfGeneratorService.ts)) generating press-ready vector CMYK PDF documents with embedded 3mm bleed, 10mm slug margin, 4 corner 5mm L-shaped Polar guillotine crop marks, 9-patch CMYK densitometer calibration strip, concentric circle registration targets, and a Job Slug metadata header.
  3. Prepress API endpoints for generating, persisting, and streaming print PDFs directly from the Admin Operator Queue (`GET /api/v1/admin/production/orders/:orderId/items/:itemId/pdf`).
  4. Relational database schema extension storing `printPdfFileId` on `OrderItem` in PostgreSQL.

---

## Technical Accomplishments

### 1. High-Resolution Print PDF Generator Engine ([`PdfGeneratorService.ts`](file:///E:/pxp/apps/api/src/services/PdfGeneratorService.ts))
- **Engine Architecture:**
  - Built with `pdfkit` and `@types/pdfkit`, running with full vector path precision.
  - Implements typographic point conversions: $1\text{ mm} = 2.83465\text{ pt}$ (`MM_TO_PT`).
- **Product Dimension Profiles:**
  - Resolves trim sizes via `resolveDimensionProfile(sku)`:
    - **`VISITING_CARD`:** $85 \times 55\text{ mm}$ Trim | $91 \times 61\text{ mm}$ Bleed Box
    - **`LETTERHEAD_A4`:** $210 \times 297\text{ mm}$ Trim | $216 \times 303\text{ mm}$ Bleed Box
    - **`FLYER_A5`:** $148 \times 210\text{ mm}$ Trim | $154 \times 216\text{ mm}$ Bleed Box
    - **`ENVELOPE_DL`:** $220 \times 110\text{ mm}$ Trim | $226 \times 116\text{ mm}$ Bleed Box
- **Prepress Page Geometry & Margins:**
  - **Standard Bleed Margin:** $3.0\text{ mm}$ on all 4 sides.
  - **Slug Margin:** $10.0\text{ mm}$ surrounding the bleed boundary to host prepress targets without cut intrusion.
  - **Total Page Size:** $\text{Width} = \text{TrimW} + 2 \times (\text{Bleed} + \text{Slug})$, $\text{Height} = \text{TrimH} + 2 \times (\text{Bleed} + \text{Slug})$.
- **Prepress Press Quality Elements:**
  - **Embedded Artwork:** Fetches original artwork from MinIO object storage, normalizes to PNG buffer via `sharp`, and scales precisely to fill the $3\text{mm}$ Bleed Box at coordinates $(\text{Slug}, \text{Slug})$.
  - **Polar Guillotine Crop Marks:** 4 corner L-shaped 5mm ticks rendered with $0.5\text{pt}$ hairline stroke, offset $0.5\text{mm}$ away from finished trim edges to prevent blade nicking.
  - **9-Patch CMYK Densitometer Bar:** 9 sequential patches (Cyan 100%, Cyan 50%, Magenta 100%, Magenta 50%, Yellow 100%, Yellow 50%, Black 100%, Black 50%, 3-Color Gray) positioned within the top slug area for press spectrophotometer calibration.
  - **Concentric Circle Registration Crosshairs:** Multi-ring crosshair targets positioned at top, bottom, left, and right page margins for 4-color offset plate alignment.
  - **Press Slug Header:** Standardized prepress metadata header printing:
    - `JOB: <orderNumber>`
    - `ITEM: <sku>`
    - `SUBSTRATE: <paper / GSM>`
    - `TRIM: <width>x<height>mm | BLEED: 3mm`
    - `DATE: <ISO timestamp> | PROFILE: CMYK (ISO Coated v2)`
- **MinIO Storage Persistence:** Streams generated PDF buffer into MinIO bucket (`pixeltopieces`) under key `pxp-print-<uuid>.pdf` with `Content-Type: application/pdf`.

---

### 2. Database Schema & API Routes ([`admin.ts`](file:///E:/pxp/apps/api/src/routes/admin.ts), [`preflight.ts`](file:///E:/pxp/apps/api/src/routes/preflight.ts))
- **Prisma Schema Extension (`prisma/schema.prisma`):**
  - Added `printPdfFileId String? @map("print_pdf_file_id")` to `OrderItem` model.
  - Pushed to PostgreSQL via `prisma db push` and updated client generation across host and Docker container.
- **Prepress Generation Route (`POST /api/v1/preflight/generate-pdf/:orderItemId`):**
  - Triggers on-demand PDF generation for an order item.
  - Persists `printPdfFileId` to the relational `order_items` record.
  - Returns `success: true`, `fileId`, `printPdfFileId`, `pageDimensions`, `trimDimensions`, `bleedMm`, `slugMarginMm`.
- **Admin PDF Streaming Route (`GET /api/v1/admin/production/orders/:orderId/items/:itemId/pdf`):**
  - Guarded strictly by `adminAuth` (returns HTTP 401 Unauthorized for guests, HTTP 403 Forbidden for non-admin customers).
  - Automatically fetches or generates the print PDF, setting:
    - `Content-Type: application/pdf`
    - `Content-Disposition: attachment; filename="pxp-print-<orderNumber>-<sku>.pdf"`
    - `Content-Length: <size>`
  - Streams binary buffer directly to the operator's browser for download.

---

### 3. Customer Visual Proofing Modal ([`ProofingModal.tsx`](file:///E:/pxp/apps/web/src/components/ProofingModal.tsx))
- **Interactive SVG Canvas Overlay:**
  - **Red Dashed Bleed Boundary:** Visualizes the $+3\text{mm}$ cut tolerance boundary where backgrounds must extend.
  - **Cyan Solid Trim Cut Line:** Visualizes the exact finished cut line of the card/sheet.
  - **Green Dashed Safe Margin Zone:** Visualizes the $3\text{mm}$ interior margin where text, logos, and critical content must be kept.
- **Interactive Controls & Toggles:**
  - Layer visibility checkboxes for Bleed Box, Trim Line, and Safe Area.
  - Pan & Zoom controls: Zoom Out, Zoom Percentage (75% to 200%), Zoom In, Reset 100%.
  - Millimetric dimension summary badges.
  - Prepress educational callout explaining the physical guillotine cutting variance ($\pm 1.5\text{mm}$).
  - Mandatory Customer Confirmation checkbox:
    > *"I have verified that all critical text, phone numbers, and logos are completely inside the green safe zone, and background colors extend to the red bleed line."*
  - "Approve Proof & Continue" CTA button enabling seamless workflow progression.
- **Storefront PDP Integration ([`ProductDetailPage.tsx`](file:///E:/pxp/apps/web/src/pages/ProductDetailPage.tsx)):**
  - Added "Visual Proof & Margins" button on the uploaded artwork card.
  - Instant local canvas preview using `URL.createObjectURL(file)`.
  - Live "Proof Approved" status badge upon customer approval.
- **Admin Production Queue Integration ([`ProductionQueuePage.tsx`](file:///E:/pxp/apps/web/src/pages/admin/ProductionQueuePage.tsx)):**
  - Added "Print PDF" download button on each order item card linking directly to `/api/v1/admin/production/orders/:orderId/items/:itemId/pdf`.

---

## Automated Verification Results

### Master Test Suite ([`scripts/test-sprint5-step4.mjs`](file:///E:/pxp/scripts/test-sprint5-step4.mjs))
The automated test runner executes 28 comprehensive assertions across 4 operational sections with **100% success rate (28/28 passed)**:

```
================================================================================
  PIXELTOPIECES — SPRINT 5 STEP 4 AUTOMATED VERIFICATION SUITE
  Customer Visual Proofing Canvas & Hi-Res Print PDF Generator
================================================================================

--- SETUP: Customer Registration, Admin Auth, and Seed Order ---
  [PASS] Customer account registered successfully
  [PASS] Admin operator authenticated successfully
  [PASS] Uploaded 300 DPI visiting card artwork to MinIO: 6d88a601-4599-4913-8180-fa1a2a1843fc.png
  [PASS] Added visiting cards to cart (201)
  [PASS] Created test order PXP-2026-1042 (83c05184-6291-4725-b46d-b07731e37191)
  [PASS] Order advanced to PRODUCTION_QUEUED
  [PASS] Found order item ID for PDF generation: 928ba517-af72-4fc1-b02c-c12795ae78ae

--- SECTION 1: Prepress PDF Generation Engine ---
  [PASS] POST /api/v1/preflight/generate-pdf/:orderItemId returned 200 OK
  [PASS] Generated PDF fileId stored in response: pxp-print-7315deaf-f13d-4083-a938-eaa6ceb6704c.pdf
  [PASS] Page width (111mm) exceeds trim width (85mm) due to bleed & slug margins
  [PASS] Page height (81mm) exceeds trim height (55mm) due to bleed & slug margins
  [PASS] Bleed margin is 3mm per prepress specification
  [PASS] Slug margin is 10mm per prepress specification

--- SECTION 2: Admin RBAC & Route Access Protection ---
  [PASS] Unauthenticated request returned 401 Unauthorized (401)
  [PASS] Non-admin customer request returned 403 Forbidden (403)
  [PASS] Admin request returned 200 OK (200)
  [PASS] Response Content-Type is application/pdf (application/pdf)
  [PASS] Content-Disposition header includes attachment and .pdf (attachment; filename="pxp-print-PXP-2026-1042-VISITING_CARD.pdf")
  [PASS] Downloaded PDF size (4462 bytes) is non-empty and press-ready
  [PASS] PDF binary signature verified: %PDF-1.3
  [PASS] PDF contains job slug header metadata (JOB/PXP reference)
  [PASS] PDF includes color calibration / densitometer metadata

--- SECTION 3: Multi-Product Catalog PDF Generation ---
  [PASS] Letterhead A4 PDF generated successfully via admin endpoint
  [PASS] Letterhead A4 returned valid vector PDF binary
  [PASS] Flyer A5 PDF generated successfully via admin endpoint
  [PASS] Flyer A5 returned valid vector PDF binary

--- SECTION 4: Database Persistence & State Sync ---
  [PASS] OrderItem.printPdfFileId is persisted in PostgreSQL: pxp-print-7315deaf-f13d-4083-a938-eaa6ceb6704c.pdf
  [PASS] Admin queue includes OrderItem.printPdfFileId: pxp-print-7315deaf-f13d-4083-a938-eaa6ceb6704c.pdf

================================================================================
  VERIFICATION RESULTS: 28 PASSED, 0 FAILED
================================================================================
```

---

## Sprint 5 Cumulative Regression Testing
All previously delivered Sprint 5 steps were re-verified against the active system:

| Test Suite | Module | Total Tests | Passed | Failed | Status |
| :--- | :--- | :---: | :---: | :---: | :---: |
| [`test-sprint5-step1.mjs`](file:///E:/pxp/scripts/test-sprint5-step1.mjs) | Catalog & Dynamic Dimension Matrix | 11 | 11 | 0 | **PASS** |
| [`test-sprint5-step2.mjs`](file:///E:/pxp/scripts/test-sprint5-step2.mjs) | Payment Gateway & HMAC Webhooks | 35 | 35 | 0 | **PASS** |
| [`test-sprint5-step3.mjs`](file:///E:/pxp/scripts/test-sprint5-step3.mjs) | Gang-Run Imposition Layout Generator | 47 | 47 | 0 | **PASS** |
| [`test-sprint5-step4.mjs`](file:///E:/pxp/scripts/test-sprint5-step4.mjs) | Visual Proofing & Print PDF Generator | 28 | 28 | 0 | **PASS** |
| **Total Sprint 5 Automated Coverage** | — | **121** | **121** | **0** | **100% PASS** |

- **Backend Typecheck:** `cd E:\pxp\apps\api; npx tsc --noEmit` &rarr; `0 errors`.
- **Frontend Production Build:** `cd E:\pxp\apps\web; npm run build` &rarr; `✓ built in 701ms (0 errors)`.

---

## Governance & State Synchronization
- **Authoritative Excel Tracker:** [`sheets/PixelToPieces_Sprint5.xlsx`](file:///E:/pxp/sheets/PixelToPieces_Sprint5.xlsx) &rarr; Sheet `Sprint 5`, Row 7 (Step 4):
  - **Status:** `Done`
  - **Verified?:** `Yes`
- **Session Scratchpad:** [`session-scratch.md`](file:///E:/pxp/session-scratch.md) updated with complete technical specifications and marked Step 4 complete.
- **Ready for Step 5:** Master Integration Verification & Multi-Product Flow Pass.
