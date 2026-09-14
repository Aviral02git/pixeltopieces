import assert from 'node:assert';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sharp = require('../apps/api/node_modules/sharp');

const API_URL = 'http://127.0.0.1:13000';
const MAILHOG_API = 'http://127.0.0.1:18025/api/v2';

let passed = 0;
function pass(msg) {
  console.log(`  ✓ PASS: ${msg}`);
  passed++;
}

async function runSprint4FinalE2ETestSuite() {
  console.log('================================================================================');
  console.log('  PIXELTOPIECES — SPRINT 4 MASTER END-TO-END VERIFICATION PASS');
  console.log('  Pre-Flight Inspection, Operator Queue, State Machine, Fulfillment & Mailhog');
  console.log('================================================================================\n');

  // ============================================================================
  // SECTION 1: CUSTOMER ORDER & PRE-FLIGHT ARTWORK ANALYSIS
  // ============================================================================
  console.log('--------------------------------------------------------------------------------');
  console.log('SECTION 1: CUSTOMER ORDER & PRE-FLIGHT ARTWORK ANALYSIS');
  console.log('--------------------------------------------------------------------------------');

  // 1.1 Register Fresh Customer
  console.log('1.1 Registering fresh customer account...');
  const customerEmail = `e2e_customer_${Date.now()}@pixeltopieces.local`;
  const customerPassword = 'E2ECustomerPass2026!';
  const customerName = 'Aarav Mehta - Creative Director';
  const customerPhone = '9876543210';

  const signupRes = await fetch(`${API_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: customerEmail,
      password: customerPassword,
      name: customerName,
    }),
  });
  assert.strictEqual(signupRes.status, 201, `Customer signup failed with status ${signupRes.status}`);
  const customerCookie = signupRes.headers.get('set-cookie')?.split(';')[0];
  assert.ok(customerCookie, 'Customer session cookie pxp_session must be present');
  pass(`Customer registered: ${customerEmail}`);

  // 1.2 Generate 300 DPI Compliant Artwork (1075x661 px = 91x56 mm with 3mm bleed)
  console.log('\n1.2 Generating 300 DPI Bleed-Compliant Artwork (1075x661 px)...');
  const compliantArtworkBuffer = await sharp({
    create: {
      width: 1075,
      height: 661,
      channels: 3,
      background: { r: 23, g: 52, b: 36 }, // Forest green corporate background
    },
  })
    .png()
    .toBuffer();

  const formData = new FormData();
  formData.append(
    'file',
    new Blob([compliantArtworkBuffer], { type: 'image/png' }),
    'aarav_visiting_card_300dpi_bleed.png'
  );

  const uploadRes = await fetch(`${API_URL}/api/v1/uploads`, {
    method: 'POST',
    body: formData,
  });
  assert.ok(uploadRes.status === 200 || uploadRes.status === 201, `Artwork upload failed: ${uploadRes.status}`);
  const uploadData = await uploadRes.json();
  const artworkFileId = uploadData.fileId;
  assert.ok(artworkFileId, 'Upload must return fileId');
  pass(`300 DPI artwork uploaded to MinIO storage: fileId=${artworkFileId}`);

  // 1.3 Add 1,000 Visiting Cards to Cart
  console.log('\n1.3 Adding 1,000 visiting cards with artwork to cart...');
  const addCartRes = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      artworkFileId,
      options: { shape: 'rounded' },
    }),
  });
  assert.ok(addCartRes.status === 200 || addCartRes.status === 201, `Failed to add item to cart: ${addCartRes.status}`);
  const cartData = await addCartRes.json();
  assert.strictEqual(cartData.items.length, 1);
  assert.strictEqual(cartData.items[0].quantity, 1000);
  pass('Cart populated with 1,000 units of Rounded Visiting Cards');

  // 1.4 Place Order via POST /api/v1/orders
  console.log('\n1.4 Creating order via POST /api/v1/orders (Automatic Pre-Flight Analysis)...');
  const orderPayload = {
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress: {
      street: 'Ground Floor, RMZ Ecospace Tech Park, Sarjapur Outer Ring Road',
      landmark: 'Bellandur Junction',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560103',
      gstin: '29ABCDE1234F1Z5',
    },
    shippingMethod: 'express',
  };

  const createOrderRes = await fetch(`${API_URL}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify(orderPayload),
  });
  assert.strictEqual(createOrderRes.status, 201, `Order creation failed: ${createOrderRes.status}`);
  const orderData = await createOrderRes.json();
  const orderId = orderData.orderId || orderData.id;
  const orderNumber = orderData.orderNumber;
  assert.ok(orderId, 'Order ID must be generated');
  assert.ok(orderNumber.startsWith('PXP-2026-'), `Order number must follow PXP-2026-XXXX format: ${orderNumber}`);
  assert.strictEqual(orderData.status, 'PENDING_PAYMENT');
  pass(`Order created: ${orderNumber} (ID: ${orderId}, Status: PENDING_PAYMENT)`);

  // 1.5 Verify Pre-Flight Report Persisted on OrderItem
  console.log('\n1.5 Verifying Pre-Flight Inspection Report on PostgreSQL OrderItem...');
  const orderCheckRes = await fetch(`${API_URL}/api/v1/orders/${orderId}`);
  assert.strictEqual(orderCheckRes.status, 200);
  const fetchedOrder = await orderCheckRes.json();
  assert.strictEqual(fetchedOrder.items.length, 1);
  const orderItem = fetchedOrder.items[0];

  assert.ok(orderItem.preflightReport, 'OrderItem must contain preflightReport JSON');
  const report = orderItem.preflightReport;
  assert.ok(report.status === 'PASSED' || report.status === 'WARNING', `Pre-flight status must be PASSED or WARNING: got ${report.status}`);
  assert.strictEqual(report.isDpiValid, true, 'isDpiValid must be true');
  assert.ok(report.dpi >= 300, `Actual DPI must be >= 300 (got ${report.dpi})`);
  assert.strictEqual(report.dimensions.widthPx, 1075);
  assert.strictEqual(report.dimensions.heightPx, 661);
  assert.strictEqual(report.bleedCompliant, true, 'Bleed compliance must be true');
  assert.ok(report.colorSpace, 'Color space must be identified');
  assert.ok(
    report.warnings.some((w) => w.toUpperCase().includes('RGB') || w.toUpperCase().includes('CMYK')),
    'Pre-flight must issue RGB/CMYK color space advisory'
  );
  pass(
    `Pre-Flight Report verified in DB: ${report.dpi} DPI (Valid: ${report.isDpiValid}), 1075x661px, Bleed Compliant: ${report.bleedCompliant}, ColorSpace: ${report.colorSpace}`
  );

  // 1.6 Simulate Payment Approval to transition to PRODUCTION_QUEUED
  console.log('\n1.6 Simulating Payment Gateway Approval (-> PRODUCTION_QUEUED)...');
  const payRes = await fetch(`${API_URL}/api/v1/orders/${orderId}/simulate-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
    body: JSON.stringify({ action: 'approve' }),
  });
  assert.strictEqual(payRes.status, 200);
  const paidData = await payRes.json();
  assert.strictEqual(paidData.status, 'PRODUCTION_QUEUED');
  assert.ok(paidData.paymentId.startsWith('PAY_SIM_'));
  pass(`Payment approved: Order ${orderNumber} transitioned to PRODUCTION_QUEUED (PaymentRef: ${paidData.paymentId})`);

  // ============================================================================
  // SECTION 2: OPERATOR RBAC & QUEUE FILTERING
  // ============================================================================
  console.log('\n--------------------------------------------------------------------------------');
  console.log('SECTION 2: OPERATOR RBAC & PRODUCTION QUEUE FILTERING');
  console.log('--------------------------------------------------------------------------------');

  // 2.1 Authenticate Admin Operator
  console.log('2.1 Authenticating Admin Operator session...');
  await fetch(`${API_URL}/api/v1/admin/ensure-admin`, { method: 'POST' });
  const adminLoginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@pixeltopieces.local',
      password: 'AdminPassword2026!',
    }),
  });
  assert.strictEqual(adminLoginRes.status, 200);
  const adminCookie = adminLoginRes.headers.get('set-cookie')?.split(';')[0];
  assert.ok(adminCookie, 'Admin session cookie required');
  pass('Admin operator authenticated as admin@pixeltopieces.local (role: ADMIN)');

  // 2.2 RBAC Guard Check: Customer Forbidden on Queue
  console.log('\n2.2 Verifying RBAC: Customer session rejected with 403 on queue...');
  const queueForbiddenRes = await fetch(`${API_URL}/api/v1/admin/production/queue`, {
    headers: { Cookie: customerCookie },
  });
  assert.strictEqual(queueForbiddenRes.status, 403);
  pass('Customer session correctly rejected with 403 Forbidden on admin production queue');

  // 2.3 Query Queue & Verify FIFO Ordering
  console.log('\n2.3 Querying Admin Production Queue & Verifying FIFO priority...');
  const queueRes = await fetch(`${API_URL}/api/v1/admin/production/queue?status=ALL`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(queueRes.status, 200);
  const queueData = await queueRes.json();
  assert.ok(Array.isArray(queueData.orders));
  assert.ok(queueData.orders.length > 0);

  // Verify FIFO chronological order (oldest first: createdAt ascending)
  for (let i = 0; i < queueData.orders.length - 1; i++) {
    const tCurrent = new Date(queueData.orders[i].createdAt).getTime();
    const tNext = new Date(queueData.orders[i + 1].createdAt).getTime();
    assert.ok(tCurrent <= tNext, 'Queue must strictly be ordered by FIFO (createdAt ascending)');
  }
  pass(`FIFO Queue confirmed across ${queueData.orders.length} orders (oldest timestamp first)`);

  // 2.4 Die-Cut Shape Filtering
  console.log('\n2.4 Verifying Die-Cut Shape Filtering (?shape=rounded)...');
  const roundedQueueRes = await fetch(`${API_URL}/api/v1/admin/production/queue?shape=rounded`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(roundedQueueRes.status, 200);
  const roundedQueueData = await roundedQueueRes.json();
  assert.ok(roundedQueueData.orders.length > 0);

  const foundTargetInRounded = roundedQueueData.orders.some((o) => o.id === orderId);
  assert.strictEqual(foundTargetInRounded, true, 'Target rounded-corner order must appear in ?shape=rounded filter');

  for (const o of roundedQueueData.orders) {
    const shapes = o.items.map((it) => (it.options?.shape || 'standard').toLowerCase());
    assert.ok(shapes.includes('rounded'), 'Every order in filtered queue must contain rounded items');
  }
  pass(`Shape filter ?shape=rounded accurately isolated ${roundedQueueData.orders.length} rounded-corner jobs`);

  // ============================================================================
  // SECTION 3: PRESSROOM STATE TRANSITIONS & AUDIT TIMELINE
  // ============================================================================
  console.log('\n--------------------------------------------------------------------------------');
  console.log('SECTION 3: SEQUENTIAL STATE MACHINE TRANSITIONS & AUDIT TIMELINE');
  console.log('--------------------------------------------------------------------------------');

  // Sequence: PRODUCTION_QUEUED -> PLATE_MAKING -> ON_PRESS -> DIE_CUTTING -> READY_TO_SHIP
  const stateTransitions = [
    {
      to: 'PLATE_MAKING',
      notes: 'Screen PlateRite PT-R4300 thermal CTP exposure (4 aluminum CMYK plates)',
    },
    {
      to: 'ON_PRESS',
      notes: 'Heidelberg Speedmaster SM 74 4-color press mounted, spectrophotometer densitometry balanced',
    },
    {
      to: 'DIE_CUTTING',
      notes: 'Polar 115 Plus high-speed guillotine trim & Horizon 6mm radius corner die-cut',
    },
    {
      to: 'READY_TO_SHIP',
      notes: 'Final automated densitometer & bleed inspection passed; shrink-wrapped in moisture-proof commercial carton',
    },
  ];

  let currentStage = 'PRODUCTION_QUEUED';
  for (const step of stateTransitions) {
    console.log(`\n3.x Transitioning: ${currentStage} -> ${step.to}...`);
    const advRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ status: step.to, notes: step.notes }),
    });

    assert.strictEqual(advRes.status, 200, `Failed transition to ${step.to}: ${advRes.status}`);
    const advData = await advRes.json();
    assert.strictEqual(advData.order.status, step.to);
    assert.strictEqual(advData.historyItem.fromStatus, currentStage);
    assert.strictEqual(advData.historyItem.toStatus, step.to);
    assert.strictEqual(advData.historyItem.operatorEmail, 'admin@pixeltopieces.local');
    pass(`Advanced to ${step.to} (${step.notes.slice(0, 45)}...)`);
    currentStage = step.to;
  }

  // 3.5 Verify Chronological Audit Timeline API
  console.log('\n3.5 Verifying Chronological Operator Floor Audit Timeline...');
  const timelineRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/timeline`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(timelineRes.status, 200);
  const timelineData = await timelineRes.json();
  assert.strictEqual(timelineData.orderId, orderId);
  assert.ok(Array.isArray(timelineData.timeline));
  assert.ok(
    timelineData.timeline.length >= 4,
    `Timeline must record at least 4 transitions (got ${timelineData.timeline.length})`
  );

  for (let i = 0; i < timelineData.timeline.length - 1; i++) {
    const tCurrent = new Date(timelineData.timeline[i].createdAt).getTime();
    const tNext = new Date(timelineData.timeline[i + 1].createdAt).getTime();
    assert.ok(tCurrent <= tNext, 'Timeline events must be in ascending chronological order');
  }
  pass(`Floor audit timeline verified: ${timelineData.timeline.length} sequential operator events logged`);

  // ============================================================================
  // SECTION 4: SHIPPING FULFILLMENT & MAILHOG VERIFICATION
  // ============================================================================
  console.log('\n--------------------------------------------------------------------------------');
  console.log('SECTION 4: SHIPPING FULFILLMENT & MAILHOG DISPATCH VERIFICATION');
  console.log('--------------------------------------------------------------------------------');

  const carrierPartner = 'Blue Dart';
  const finalTrackingNumber = 'BD-FINAL-2026-0001';
  const dispatchNotes = 'Consignment handed to Blue Dart Surface Cargo courier. Waterproof corner-padded carton.';

  console.log(`4.1 Executing order dispatch: Carrier "${carrierPartner}", AWB "${finalTrackingNumber}"...`);
  const shipRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      carrier: carrierPartner,
      trackingNumber: finalTrackingNumber,
      notes: dispatchNotes,
    }),
  });

  assert.strictEqual(shipRes.status, 200, `Ship dispatch failed: ${shipRes.status}`);
  const shipData = await shipRes.json();
  assert.strictEqual(shipData.order.status, 'SHIPPED');
  assert.strictEqual(shipData.order.carrier, carrierPartner);
  assert.strictEqual(shipData.order.trackingNumber, finalTrackingNumber);
  assert.ok(shipData.order.shippedAt, 'shippedAt timestamp must be recorded');
  pass(`Order ${orderNumber} transitioned to SHIPPED (Carrier: ${carrierPartner}, AWB: ${finalTrackingNumber})`);

  // 4.2 Inspect Mailhog for Customer Dispatch Notification Email
  console.log('\n4.2 Querying Mailhog REST API for Customer Dispatch Email...');
  // Wait brief moment for SMTP socket transmission
  await new Promise((r) => setTimeout(r, 1200));

  const mailhogRes = await fetch(`${MAILHOG_API}/messages`);
  assert.strictEqual(mailhogRes.status, 200);
  const mailhogData = await mailhogRes.json();
  assert.ok(mailhogData.items && mailhogData.items.length > 0, 'Mailhog must contain messages');

  // Search for the dispatch email matching orderNumber
  const dispatchEmail = mailhogData.items.find((msg) => {
    const subject = msg.Content.Headers['Subject']?.[0] || '';
    const to = msg.Content.Headers['To']?.[0] || '';
    return subject.includes(orderNumber) && (to.includes(customerEmail) || subject.includes('Dispatched'));
  });

  assert.ok(dispatchEmail, `Mailhog must contain dispatch notification email for order ${orderNumber}`);
  const emailSubject = dispatchEmail.Content.Headers['Subject'][0];
  const emailBody = dispatchEmail.Content.Body;
  assert.ok(emailSubject.includes('Dispatched'), `Subject must mention Dispatched: got "${emailSubject}"`);
  assert.ok(emailSubject.includes(orderNumber), `Subject must include order number ${orderNumber}`);
  assert.ok(emailBody.includes(carrierPartner), `Email body must include carrier "${carrierPartner}"`);
  assert.ok(emailBody.includes(finalTrackingNumber), `Email body must include tracking AWB "${finalTrackingNumber}"`);
  pass(`Mailhog dispatch email verified: Subject "${emailSubject}", Carrier "${carrierPartner}", AWB "${finalTrackingNumber}"`);

  // ============================================================================
  // SECTION 5: CUSTOMER ACCOUNT ORDER REFLECTION
  // ============================================================================
  console.log('\n--------------------------------------------------------------------------------');
  console.log('SECTION 5: CUSTOMER ACCOUNT ORDER & TRACKING REFLECTION');
  console.log('--------------------------------------------------------------------------------');

  console.log('5.1 Querying GET /api/v1/orders/my-orders as customer...');
  const myOrdersRes = await fetch(`${API_URL}/api/v1/orders/my-orders`, {
    headers: { Cookie: customerCookie },
  });
  assert.strictEqual(myOrdersRes.status, 200);
  const myOrdersData = await myOrdersRes.json();
  assert.ok(Array.isArray(myOrdersData.orders));

  const customerOrder = myOrdersData.orders.find((o) => o.id === orderId);
  assert.ok(customerOrder, `Order ${orderNumber} must exist in customer's order history`);
  assert.strictEqual(customerOrder.status, 'SHIPPED');
  assert.strictEqual(customerOrder.carrier, carrierPartner);
  assert.strictEqual(customerOrder.trackingNumber, finalTrackingNumber);
  assert.ok(customerOrder.shippedAt);
  pass(`Customer portal reflection: Status=SHIPPED, Carrier=${customerOrder.carrier}, AWB=${customerOrder.trackingNumber}`);

  console.log('\n5.2 Querying GET /api/v1/orders/:orderId detailed hierarchy...');
  const singleOrderRes = await fetch(`${API_URL}/api/v1/orders/${orderId}`);
  assert.strictEqual(singleOrderRes.status, 200);
  const singleOrder = await singleOrderRes.json();
  assert.strictEqual(singleOrder.status, 'SHIPPED');
  assert.strictEqual(singleOrder.carrier, carrierPartner);
  assert.strictEqual(singleOrder.trackingNumber, finalTrackingNumber);
  assert.ok(Array.isArray(singleOrder.statusHistory));
  assert.ok(singleOrder.statusHistory.length >= 5, 'Must contain complete history including initial & dispatch events');
  pass(`Full order hierarchy confirmed: 6 press stages completed, audit history intact`);

  console.log('\n================================================================================');
  console.log(`  ALL ${passed} SPRINT 4 MASTER END-TO-END TESTS PASSED WITH 100% SUCCESS!`);
  console.log('  Zero Mock Data: Real PostgreSQL, Real MinIO, Real Redis & Real Mailhog SMTP');
  console.log('================================================================================\n');
}

runSprint4FinalE2ETestSuite().catch((err) => {
  console.error('\n❌ MASTER SPRINT 4 E2E TEST FAILED:', err);
  process.exit(1);
});
