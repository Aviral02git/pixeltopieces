import assert from 'node:assert';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sharp = require('../apps/api/node_modules/sharp');

const API_BASE = 'http://127.0.0.1:13000';

console.log('================================================================================');
console.log('=== PIXELTOPIECES SPRINT 4 STEP 1: PRE-FLIGHT ENGINE TEST SUITE ===');
console.log('================================================================================\n');

async function runStep1Tests() {
  let passed = 0;
  let failed = 0;

  function testAssert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  // ============================================================================
  // SECTION 1: LOW-RESOLUTION / NON-COMPLIANT ARTWORK INSPECTION
  // ============================================================================
  console.log('--- SECTION 1: NON-COMPLIANT ARTWORK ANALYSIS (< 300 DPI & NO BLEED) ---');

  console.log('\n1.1 Generating Low-Res Non-Compliant Image (400x250 px)...');
  const lowResBuffer = await sharp({
    create: {
      width: 400,
      height: 250,
      channels: 3,
      background: { r: 255, g: 0, b: 0 },
    },
  })
    .png()
    .toBuffer();

  const formDataLow = new FormData();
  formDataLow.append('file', new Blob([lowResBuffer], { type: 'image/png' }), 'low_res_sample.png');

  const uploadLowRes = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: formDataLow,
  });
  testAssert(uploadLowRes.status === 200, 'Low-res file uploaded to MinIO');
  const lowResData = await uploadLowRes.json();
  const lowResFileId = lowResData.fileId;

  console.log('\n1.2 Executing Pre-Flight Inspection (POST /api/v1/preflight/inspect/:fileId)...');
  const inspectLowRes = await fetch(`${API_BASE}/api/v1/preflight/inspect/${lowResFileId}`, {
    method: 'POST',
  });
  testAssert(inspectLowRes.status === 200, 'Pre-flight inspect endpoint returned HTTP 200 OK');
  const lowReport = await inspectLowRes.json();

  testAssert(lowReport.status === 'FAILED', `Status is strictly FAILED (received "${lowReport.status}")`);
  testAssert(lowReport.isDpiValid === false, `isDpiValid is false (DPI calculated: ${lowReport.dpi})`);
  testAssert(lowReport.dpi < 300, `DPI (${lowReport.dpi}) is below 300 DPI threshold`);
  testAssert(lowReport.bleedCompliant === false, 'bleedCompliant is false (400x250 px < 1075x661 px)');
  testAssert(lowReport.errors.length >= 2, `Errors captured: ${lowReport.errors.length} (DPI & Bleed errors)`);
  testAssert(lowReport.warnings.length >= 1, `RGB warning issued: "${lowReport.warnings[0]}"`);

  // ============================================================================
  // SECTION 2: HIGH-RESOLUTION 300 DPI BLEED-COMPLIANT ARTWORK
  // ============================================================================
  console.log('\n--- SECTION 2: 300 DPI COMMERCIAL BLEED COMPLIANT ARTWORK ---');

  console.log('\n2.1 Generating 300 DPI Bleed-Compliant Canvas (1075x661 px, 91x56mm)...');
  const compliantBuffer = await sharp({
    create: {
      width: 1075,
      height: 661,
      channels: 3,
      background: { r: 23, g: 52, b: 36 },
    },
  })
    .png()
    .toBuffer();

  const formDataComp = new FormData();
  formDataComp.append('file', new Blob([compliantBuffer], { type: 'image/png' }), 'compliant_press_artwork.png');

  const uploadComp = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: formDataComp,
  });
  testAssert(uploadComp.status === 200, 'Compliant artwork uploaded to MinIO');
  const compData = await uploadComp.json();
  const compFileId = compData.fileId;

  console.log('\n2.2 Executing Pre-Flight Inspection on Compliant Artwork...');
  const inspectComp = await fetch(`${API_BASE}/api/v1/preflight/inspect/${compFileId}`, {
    method: 'POST',
  });
  testAssert(inspectComp.status === 200, 'Pre-flight inspect returned HTTP 200 OK');
  const compReport = await inspectComp.json();

  testAssert(compReport.status === 'WARNING', `Status is WARNING due to sRGB color space (received "${compReport.status}")`);
  testAssert(compReport.isDpiValid === true, `isDpiValid is true (DPI: ${compReport.dpi})`);
  testAssert(compReport.dpi >= 300, `DPI verified >= 300 (${compReport.dpi} DPI)`);
  testAssert(compReport.bleedCompliant === true, 'bleedCompliant is true (1075x661 px matches 3mm bleed)');
  testAssert(compReport.dimensions.widthPx === 1075 && compReport.dimensions.heightPx === 661, 'Exact dimensions matched 1075x661 px');
  testAssert(compReport.errors.length === 0, 'Zero errors on compliant artwork');
  testAssert(compReport.warnings.some((w) => w.includes('CMYK')), 'Warns that artwork is RGB and recommends CMYK');

  // ============================================================================
  // SECTION 3: NON-EXISTENT FILE ERROR HANDLING
  // ============================================================================
  console.log('\n--- SECTION 3: NON-EXISTENT FILE HANDLING ---');
  const missingRes = await fetch(`${API_BASE}/api/v1/preflight/inspect/non_existent_file.png`, {
    method: 'POST',
  });
  testAssert(missingRes.status === 200, 'Handled missing file with HTTP 200 report');
  const missingReport = await missingRes.json();
  testAssert(missingReport.status === 'FAILED', 'Missing file status is FAILED');
  testAssert(missingReport.errors[0].includes('not found'), `Reports missing file error: "${missingReport.errors[0]}"`);

  // ============================================================================
  // SECTION 4: INTEGRATION WITH ORDER CREATION PIPELINE
  // ============================================================================
  console.log('\n--- SECTION 4: ORDER CREATION PRE-FLIGHT INTEGRATION ---');

  console.log('\n4.1 Creating Cart Session and Adding Compliant Item...');
  const initCartRes = await fetch(`${API_BASE}/api/v1/cart`);
  const sessionCookie = initCartRes.headers.get('set-cookie').split(';')[0];

  const addItemRes = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId: compFileId,
    }),
  });
  testAssert(addItemRes.status === 201, 'Item added to cart with compliant artwork proof');

  console.log('\n4.2 Placing Order to Verify Automatic Pre-Flight Storage...');
  const orderRes = await fetch(`${API_BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      customerName: 'Ananya Deshmukh',
      customerEmail: 'ananya@indialogistics.in',
      customerPhone: '9820011223',
      shippingAddress: {
        street: 'Building 5, Mindspace IT Park, Airoli',
        landmark: 'Near Railway Station',
        city: 'Navi Mumbai',
        state: 'Maharashtra',
        pincode: '400708',
      },
      shippingMethod: 'standard',
    }),
  });
  testAssert(orderRes.status === 201, 'Order placed successfully (HTTP 201 Created)');
  const orderData = await orderRes.json();
  const orderId = orderData.orderId;
  const lineItem = orderData.items[0];

  testAssert(Boolean(lineItem.preflightReport), 'OrderItem contains persisted preflightReport JSON');
  testAssert(lineItem.preflightReport.isDpiValid === true, 'Stored preflight report confirms isDpiValid: true');
  testAssert(lineItem.preflightReport.bleedCompliant === true, 'Stored preflight report confirms bleedCompliant: true');

  console.log('\n4.3 Verifying Order Retrieval Hierarchy (GET /api/v1/orders/:id)...');
  const getOrderRes = await fetch(`${API_BASE}/api/v1/orders/${orderId}`);
  testAssert(getOrderRes.status === 200, 'GET /orders/:id returned HTTP 200 OK');
  const retrievedOrder = await getOrderRes.json();
  const retrievedItem = retrievedOrder.items[0];
  testAssert(Boolean(retrievedItem.preflightReport), 'Retrieved order item includes preflightReport');
  testAssert(retrievedItem.preflightReport.dpi >= 300, `Retrieved DPI is ${retrievedItem.preflightReport.dpi}`);
  testAssert(retrievedItem.preflightReport.dimensions.widthPx === 1075, 'Retrieved dimensions match 1075 px');

  // ============================================================================
  // SUMMARY
  // ============================================================================
  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 4 STEP 1 TESTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runStep1Tests().catch((err) => {
  console.error('\n[FATAL ERROR IN SPRINT 4 STEP 1 TEST RUNNER]:', err);
  process.exit(1);
});
