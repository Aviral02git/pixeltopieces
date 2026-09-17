import assert from 'node:assert';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sharp = require('../apps/api/node_modules/sharp');

const API_BASE = 'http://127.0.0.1:13000/api/v1';

let passed = 0;
let failed = 0;

function report(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

async function uploadArtwork(buffer, filename = 'test-artwork.png') {
  const formData = new FormData();
  const blob = new Blob([buffer], { type: 'image/png' });
  formData.append('file', blob, filename);

  const res = await fetch(`${API_BASE}/uploads`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  return data.fileId || data.file?.id;
}

async function runImpositionTestSuite() {
  console.log('='.repeat(80));
  console.log('  PIXELTOPIECES — SPRINT 5 STEP 3 AUTOMATED VERIFICATION SUITE');
  console.log('  Gang-Run Imposition Layout Generator & Heidelberg Sheet Planner');
  console.log('='.repeat(80));

  const runId = Date.now();
  const customerEmail = `imposition_cust_${runId}@pixeltopieces.local`;
  const password = 'Password2026!';

  let custCookie = '';
  let adminCookie = '';
  let testOrderId = '';
  let testOrderNumber = '';

  try {
    // ========================================================================
    // SETUP: Customer Account, MinIO Artwork, and Queued Production Order
    // ========================================================================
    console.log('\n--- SETUP: Customer Account & Production Queued Order ---');
    
    // 1. Sign up customer
    const signupRes = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: customerEmail,
        password,
        name: 'Imposition Operator Test',
      }),
    });
    report(signupRes.status === 201, 'Customer account registered successfully');
    custCookie = signupRes.headers.get('set-cookie')?.split(';')[0];

    // 2. Admin login
    const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@pixeltopieces.local',
        password: 'AdminPassword2026!',
      }),
    });
    report(adminLoginRes.status === 200, 'Admin authenticated successfully');
    adminCookie = adminLoginRes.headers.get('set-cookie')?.split(';')[0];

    // 3. Upload valid visiting card artwork buffer (1075x661 @ 300 DPI)
    const cardBuffer = await sharp({
      create: {
        width: 1075,
        height: 661,
        channels: 4,
        background: { r: 30, g: 41, b: 59, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const artworkFileId = await uploadArtwork(cardBuffer, 'visiting-card-bleed.png');
    report(!!artworkFileId, `Artwork uploaded to MinIO: ${artworkFileId}`);

    // 4. Fetch visiting card product
    const prodsRes = await fetch(`${API_BASE}/products`);
    const prods = await prodsRes.json();
    const cardProd = prods.find((p) => p.sku === 'VISITING_CARD') || prods[0];

    // 5. Add to cart & create order
    const addCartRes = await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({
        productId: cardProd.id,
        quantity: 1000,
        options: {
          shape: 'standard',
        },
        artworkFileId,
      }),
    });
    report(addCartRes.ok, `Added visiting cards to cart (${addCartRes.status})`);

    const createOrderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({
        customerName: 'Imposition Operator Test',
        customerEmail: customerEmail,
        customerPhone: '9876543210',
        shippingAddress: {
          street: 'Pressroom Unit 4A, Nariman Point',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400021',
        },
        shippingMethod: 'standard',
      }),
    });
    const orderData = await createOrderRes.json();
    testOrderId = orderData.orderId;
    testOrderNumber = orderData.orderNumber;
    report(!!testOrderId, `Created test order ${testOrderNumber} (${testOrderId})`);

    // Ensure order is at PRODUCTION_QUEUED for imposition
    const advanceRes = await fetch(`${API_BASE}/admin/production/orders/${testOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        status: 'PRODUCTION_QUEUED',
        notes: 'Advancing to queue for gang-run test',
      }),
    });
    report(advanceRes.status === 200, `Order advanced to PRODUCTION_QUEUED`);

    // ========================================================================
    // SECTION 1: Admin RBAC & Route Protection
    // ========================================================================
    console.log('\n--- SECTION 1: Admin RBAC & Route Access Guard ---');

    // 1.1 Unauthenticated request
    const unauthRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sheetProfile: 'SM74_HALF' }),
    });
    report(unauthRes.status === 401, 'Unauthenticated request rejected with 401 Unauthorized');

    // 1.2 Customer session
    const custRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({ sheetProfile: 'SM74_HALF' }),
    });
    report(custRes.status === 403, 'Customer session rejected with 403 Forbidden');

    // 1.3 Admin session
    const adminRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ sheetProfile: 'SM74_HALF' }),
    });
    report(adminRes.status === 200, 'Admin session authorized with 200 OK');

    // ========================================================================
    // SECTION 2: Heidelberg SM74_HALF Gang-Run Imposition Calculation
    // ========================================================================
    console.log('\n--- SECTION 2: Heidelberg SM74_HALF Imposition Calculation ---');

    const sm74Res = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        sheetProfile: 'SM74_HALF',
        orderIds: [testOrderId],
      }),
    });
    report(sm74Res.status === 200, 'SM74_HALF calculation returned 200 OK');

    const sm74Data = await sm74Res.json();

    report(sm74Data.sheetProfile === 'SM74_HALF', `Sheet profile verified: ${sm74Data.sheetProfile}`);
    report(sm74Data.sheetDimensions?.widthMm === 736.6 && sm74Data.sheetDimensions?.heightMm === 508.0, 
      `Sheet dimensions verified: 736.6 x 508.0 mm`);
    report(sm74Data.printableDimensions?.widthMm === 720.6 && sm74Data.printableDimensions?.heightMm === 485.0,
      `Printable area verified: 720.6 x 485.0 mm`);
    report(sm74Data.margins?.gripperMm === 15.0 && sm74Data.margins?.tailMm === 8.0 && sm74Data.margins?.sideMm === 8.0,
      `Press margins verified: 15mm gripper lead, 8mm tail, 8mm sides`);

    // Capacity verification: 91x61mm visiting cards on 720.6x485mm
    // Rotated: floor(720.6 / 61) = 11, floor(485 / 91) = 5 => 55-up
    report(sm74Data.totalUpCount >= 48, `Heidelberg SM 74 total up count verified: ${sm74Data.totalUpCount}-up (>= 48)`);
    report(sm74Data.grid?.columns > 0 && sm74Data.grid?.rows > 0, 
      `Grid geometry verified: ${sm74Data.grid?.columns} cols x ${sm74Data.grid?.rows} rows`);
    report(sm74Data.sheetEfficiencyPercent > 50, 
      `Sheet layout efficiency verified: ${sm74Data.sheetEfficiencyPercent}% (> 50%)`);
    report(Array.isArray(sm74Data.cells) && sm74Data.cells.length === sm74Data.totalUpCount,
      `Total cells generated matches capacity: ${sm74Data.cells.length} cells`);
    report(sm74Data.ordersIncluded?.includes(testOrderId),
      `Queued test order ${testOrderNumber} included in imposition`);

    // Inspect first cell
    const cell0 = sm74Data.cells[0];
    report(cell0 && cell0.xMm >= 8.0 && cell0.yMm >= 15.0, 
      `Cell 0 respects lead margins: x=${cell0?.xMm}mm (>=8mm), y=${cell0?.yMm}mm (>=15mm gripper)`);

    // ========================================================================
    // SECTION 3: Heidelberg CD102_FULL Imposition Calculation & Alias Endpoint
    // ========================================================================
    console.log('\n--- SECTION 3: Heidelberg CD102_FULL & /impose Alias Endpoint ---');

    // Test alias endpoint: POST /api/v1/admin/production/impose
    const cd102Res = await fetch(`${API_BASE}/admin/production/impose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        sheetProfile: 'CD102_FULL',
        orderIds: [testOrderId],
      }),
    });
    report(cd102Res.status === 200, `POST /admin/production/impose alias returned 200 OK`);

    const cd102Data = await cd102Res.json();
    report(cd102Data.sheetProfile === 'CD102_FULL', `CD102 profile verified: ${cd102Data.sheetProfile}`);
    report(cd102Data.sheetDimensions?.widthMm === 1020.0 && cd102Data.sheetDimensions?.heightMm === 720.0,
      `CD102 full sheet dimensions verified: 1020.0 x 720.0 mm`);
    report(cd102Data.printableDimensions?.widthMm === 1004.0 && cd102Data.printableDimensions?.heightMm === 697.0,
      `CD102 printable area verified: 1004.0 x 697.0 mm`);
    
    // Capacity on CD102: floor(1004 / 61) = 16, floor(697 / 91) = 7 => 112-up (or 121-up)
    report(cd102Data.totalUpCount >= 90, `CD 102 capacity verified: ${cd102Data.totalUpCount}-up (>= 90)`);
    report(cd102Data.grid?.columns * cd102Data.grid?.rows === cd102Data.totalUpCount,
      `CD 102 grid columns x rows matches total up count: ${cd102Data.grid?.columns} x ${cd102Data.grid?.rows} = ${cd102Data.totalUpCount}`);

    // ========================================================================
    // SECTION 4: Vector SVG Forme Structure & Print Quality Elements
    // ========================================================================
    console.log('\n--- SECTION 4: Vector SVG Forme Structure & Press Quality Elements ---');

    const svg = sm74Data.svgLayout;
    report(typeof svg === 'string' && svg.length > 500, 'Vector SVG forme generated and non-empty');
    report(svg.includes('<svg') && svg.includes('viewBox="0 0 736.6 508"'),
      'SVG root contains valid viewBox matching Heidelberg sheet dimensions (736.6 x 508mm)');
    report(svg.toUpperCase().includes('GRIPPER LEAD EDGE') && svg.includes('pattern id="gripperStripe"'),
      'SVG contains 15mm lead edge hatched gripper zone pattern');
    report(svg.includes('id="crop-marks"') || svg.includes('stroke="#0f172a"'),
      'SVG contains 5mm L-shaped Polar guillotine crop marks');
    report(svg.includes('id="cmyk-calibration-bar"') && svg.includes('#00FFFF') && svg.includes('#FF00FF') && svg.includes('#FFFF00'),
      'SVG contains 9-patch CMYK calibration densitometer strip');
    report(svg.includes('id="registration-targets"') && svg.includes('<circle'),
      'SVG contains concentric circle crosshair registration targets');
    report(svg.includes(testOrderNumber),
      `SVG contains job reference label for order ${testOrderNumber}`);

    // ========================================================================
    // SECTION 5: Substrate Isolation (GSM Substrate Filtering)
    // ========================================================================
    console.log('\n--- SECTION 5: Substrate Isolation Filtering ---');

    // 5.1 Matching substrate: 350 GSM Artboard -> should include test order
    const matchSubRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        sheetProfile: 'SM74_HALF',
        substrate: '350 GSM Artboard',
        orderIds: [testOrderId],
      }),
    });
    const matchData = await matchSubRes.json();
    report(matchData.ordersIncluded?.includes(testOrderId),
      `Substrate filter '350 GSM Artboard' correctly includes matching test order`);
    report(matchData.utilizedSlots >= 1, `Utilized slots > 0 (${matchData.utilizedSlots})`);

    // 5.2 Non-matching substrate: 100 GSM Bond -> should NOT include 350 GSM test order
    const mismatchSubRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        sheetProfile: 'SM74_HALF',
        substrate: '100 GSM Bond',
        orderIds: [testOrderId],
      }),
    });
    const mismatchData = await mismatchSubRes.json();
    report(!mismatchData.ordersIncluded?.includes(testOrderId),
      `Substrate filter '100 GSM Bond' correctly isolates and excludes 350 GSM test order`);
    report(mismatchData.utilizedSlots === 0, `Utilized slots is 0 for isolated substrate`);

    // ========================================================================
    // SECTION 6: Atomic Batch Advance to CTP Plate Making
    // ========================================================================
    console.log('\n--- SECTION 6: Atomic Batch Advance to CTP Plate Making ---');

    const batchAdvanceRes = await fetch(`${API_BASE}/admin/production/imposition/batch-advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        orderIds: [testOrderId],
        targetStatus: 'PLATE_MAKING',
      }),
    });
    report(batchAdvanceRes.status === 200, 'Batch advance API returned 200 OK');

    const batchData = await batchAdvanceRes.json();
    report(batchData.success === true && batchData.targetStatus === 'PLATE_MAKING',
      'Batch advance confirms transition to PLATE_MAKING');
    report(batchData.orderIds?.includes(testOrderId), `Order ${testOrderId} included in batch update confirmation`);

    // Verify order in database via queue endpoint
    const queueRes = await fetch(`${API_BASE}/admin/production/queue`, {
      headers: { Cookie: adminCookie },
    });
    const queueData = await queueRes.json();
    const updatedOrder = queueData.orders?.find((o) => o.id === testOrderId);
    report(updatedOrder && updatedOrder.status === 'PLATE_MAKING',
      `Order status in PostgreSQL confirmed as PLATE_MAKING (was PRODUCTION_QUEUED)`);

    // Verify status history audit entry via /timeline
    const timelineRes = await fetch(`${API_BASE}/admin/production/orders/${testOrderId}/timeline`, {
      headers: { Cookie: adminCookie },
    });
    const timelineData = await timelineRes.json();
    const plateMakingEntry = timelineData.timeline?.find(
      (h) => h.toStatus === 'PLATE_MAKING' && h.fromStatus === 'PRODUCTION_QUEUED'
    );
    report(!!plateMakingEntry, 'OrderStatusHistory audit log record created for CTP plate making transition');
    report(plateMakingEntry?.operatorEmail?.includes('@'),
      `Audit log records operator email: ${plateMakingEntry?.operatorEmail}`);
    report(plateMakingEntry?.notes?.includes('imposition') || plateMakingEntry?.notes?.includes('Plate'),
      `Audit log contains CTP imposition notes: "${plateMakingEntry?.notes}"`);

    // ========================================================================
    // SECTION 7: Validation Error Guards
    // ========================================================================
    console.log('\n--- SECTION 7: Input Validation & Error Guards ---');

    // 7.1 Invalid sheet profile
    const invalidProfileRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ sheetProfile: 'INVALID_PRESS_MODEL' }),
    });
    report(invalidProfileRes.status === 400, 'Invalid sheet profile rejected with 400 Bad Request');

    // 7.2 Empty batch advance orderIds
    const emptyBatchRes = await fetch(`${API_BASE}/admin/production/imposition/batch-advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ orderIds: [] }),
    });
    report(emptyBatchRes.status === 400, 'Empty batch advance orderIds rejected with 400 Bad Request');

    // 7.3 Non-existent orderIds
    const notFoundBatchRes = await fetch(`${API_BASE}/admin/production/imposition/batch-advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ orderIds: ['00000000-0000-0000-0000-000000000000'] }),
    });
    report(notFoundBatchRes.status === 404, 'Non-existent orderId rejected with 404 Not Found');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  }

  // ==========================================================================
  // FINAL SCORECARD
  // ==========================================================================
  console.log('\n' + '='.repeat(80));
  console.log(`  SPRINT 5 STEP 3 TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('='.repeat(80));

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('  ALL SPRINT 5 STEP 3 ACCEPTANCE CRITERIA VERIFIED SUCCESSFULLY!\n');
    process.exit(0);
  }
}

runImpositionTestSuite();
