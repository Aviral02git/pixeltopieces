import assert from 'node:assert';

const API_URL = 'http://127.0.0.1:13000';
const MAILHOG_API = 'http://127.0.0.1:18025/api/v2';

let passed = 0;
function pass(msg) {
  console.log(`  ✓ PASS: ${msg}`);
  passed++;
}

async function runStep4TestSuite() {
  console.log('================================================================================');
  console.log('  PIXELTOPIECES — SPRINT 4 STEP 4 VERIFICATION SUITE');
  console.log('  Dispatch & Shipping Fulfillment: Carrier Tracking, State SHIPPED & Mailhog');
  console.log('================================================================================\n');

  // 1. Authenticate Admin Operator
  console.log('1. Authenticating Admin Operator Session...');
  const ensureAdminRes = await fetch(`${API_URL}/api/v1/admin/ensure-admin`, { method: 'POST' });
  assert.strictEqual(ensureAdminRes.status, 200);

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
  assert.ok(adminCookie, 'Admin session cookie must be present');
  pass('Admin operator authenticated with role ADMIN');

  // 2. Authenticate Customer Session for RBAC Testing
  console.log('\n2. Authenticating Customer Session for RBAC tests...');
  const custEmail = `customer_dispatch_${Date.now()}@test.local`;
  const custSignupRes = await fetch(`${API_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: custEmail,
      password: 'CustomerPass123!',
      name: 'Dispatch Customer',
    }),
  });
  assert.strictEqual(custSignupRes.status, 201);
  const custCookie = custSignupRes.headers.get('set-cookie')?.split(';')[0];
  pass(`Customer registered & session active (${custEmail})`);

  // 3. Acquire or Advance a Target Order to READY_TO_SHIP
  console.log('\n3. Preparing Target Order in READY_TO_SHIP state...');
  // Check if an order is already READY_TO_SHIP
  const queueReadyRes = await fetch(`${API_URL}/api/v1/admin/production/queue?status=READY_TO_SHIP`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(queueReadyRes.status, 200);
  const queueReadyData = await queueReadyRes.json();

  let targetOrder = null;
  if (queueReadyData.orders && queueReadyData.orders.length > 0) {
    targetOrder = queueReadyData.orders[0];
  } else {
    // Find an active order in earlier states and advance it
    const allQueueRes = await fetch(`${API_URL}/api/v1/admin/production/queue?status=ACTIVE`, {
      headers: { Cookie: adminCookie },
    });
    const eligibleOrders = allQueueData.orders?.filter(
      (o) => o.status !== 'SHIPPED' && o.status !== 'CANCELLED'
    ) || [];
    assert.ok(eligibleOrders.length > 0, 'Must have at least one un-shipped active order in production queue');
    targetOrder = eligibleOrders[0];

    // Progress targetOrder sequentially to READY_TO_SHIP
    const stages = ['PRODUCTION_QUEUED', 'PLATE_MAKING', 'ON_PRESS', 'DIE_CUTTING', 'READY_TO_SHIP'];
    let currentIdx = stages.indexOf(targetOrder.status);
    if (currentIdx === -1) currentIdx = 0;

    for (let i = currentIdx; i < stages.length - 1; i++) {
      const nextStage = stages[i + 1];
      const advRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${targetOrder.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({
          status: nextStage,
          notes: `Advancing to ${nextStage} for Sprint 4 Step 4 shipping tests`,
        }),
      });
      assert.strictEqual(advRes.status, 200);
    }
  }

  const orderId = targetOrder.id;
  pass(`Target order prepared: ${targetOrder.orderNumber} (ID: ${orderId}) is now READY_TO_SHIP`);

  // 4. Role-Based Access Control on POST /ship
  console.log('\n4. Verifying RBAC Guard on POST /api/v1/admin/production/orders/:id/ship...');

  // 4a. Unauthenticated -> 401
  const unauthRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ carrier: 'Blue Dart', trackingNumber: 'BDX-TEST-001' }),
  });
  assert.strictEqual(unauthRes.status, 401);
  pass('Unauthenticated request rejected with 401 Unauthorized');

  // 4b. Customer Session -> 403
  const custRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: custCookie },
    body: JSON.stringify({ carrier: 'Blue Dart', trackingNumber: 'BDX-TEST-001' }),
  });
  assert.strictEqual(custRes.status, 403);
  pass('Customer session rejected with 403 Forbidden');

  // 5. Validation Rules on POST /ship
  console.log('\n5. Verifying Payload Validation Rules...');

  // 5a. Missing carrier
  const missingCarrierRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ trackingNumber: 'BDX-TEST-001' }),
  });
  assert.strictEqual(missingCarrierRes.status, 400);
  const missingCarrierData = await missingCarrierRes.json();
  assert.ok(missingCarrierData.error.toLowerCase().includes('carrier'));
  pass('Missing carrier rejected with 400 Bad Request');

  // 5b. Missing trackingNumber
  const missingTrackingRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ carrier: 'Blue Dart' }),
  });
  assert.strictEqual(missingTrackingRes.status, 400);
  const missingTrackingData = await missingTrackingRes.json();
  assert.ok(missingTrackingData.error.toLowerCase().includes('tracking'));
  pass('Missing trackingNumber rejected with 400 Bad Request');

  // 5c. Non-existent order
  const nonExistentRes = await fetch(`${API_URL}/api/v1/admin/production/orders/00000000-0000-0000-0000-000000000000/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ carrier: 'Blue Dart', trackingNumber: 'BDX-TEST-001' }),
  });
  assert.strictEqual(nonExistentRes.status, 404);
  pass('Non-existent order ID returns 404 Not Found');

  // 6. Pre-requisite State Enforcement: Orders NOT in READY_TO_SHIP cannot be shipped
  console.log('\n6. Verifying Strict Pre-requisite State Enforcement (Non-READY_TO_SHIP Rejection)...');

  // Check queue for any non-READY_TO_SHIP active order
  const activeOrdersRes = await fetch(`${API_URL}/api/v1/admin/production/queue?status=ACTIVE`, {
    headers: { Cookie: adminCookie },
  });
  const activeOrdersData = await activeOrdersRes.json();
  let earlyOrder = activeOrdersData.orders?.find((o) => o.status !== 'READY_TO_SHIP' && o.status !== 'SHIPPED');

  if (!earlyOrder) {
    // Upload artwork and create one
    const png1x1 = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );
    const formData = new FormData();
    const blob = new Blob([png1x1], { type: 'image/png' });
    formData.append('file', blob, 'test_proof.png');
    const uploadRes = await fetch(`${API_URL}/api/v1/uploads`, { method: 'POST', body: formData });
    assert.ok(uploadRes.status === 200 || uploadRes.status === 201, `Upload failed with ${uploadRes.status}`);
    const uploadData = await uploadRes.json();

    const addCartRes = await fetch(`${API_URL}/api/v1/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({
        productId: 'visiting-cards',
        quantity: 1000,
        artworkFileId: uploadData.fileId,
        options: { shape: 'standard' },
      }),
    });
    assert.ok(addCartRes.status === 200 || addCartRes.status === 201, `Cart add failed with ${addCartRes.status}`);

    const orderPayload = {
      customerName: 'Dispatch Validation Tester',
      customerEmail: custEmail,
      customerPhone: '9876543210',
      shippingAddress: {
        street: '42 Industrial Park, Phase 2',
        landmark: 'Near Bellandur',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560100',
      },
      shippingMethod: 'standard',
    };

    const createOrderRes = await fetch(`${API_URL}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify(orderPayload),
    });
    assert.strictEqual(createOrderRes.status, 201);
    const createdOrderData = await createOrderRes.json();
    const earlyOrderId = createdOrderData.orderId || createdOrderData.id;

    // Approve payment so order becomes PRODUCTION_QUEUED
    const approveRes = await fetch(`${API_URL}/api/v1/orders/${earlyOrderId}/simulate-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({ action: 'approve' }),
    });
    assert.strictEqual(approveRes.status, 200);
    earlyOrder = { id: earlyOrderId, status: 'PRODUCTION_QUEUED' };
  }

  // Now attempt to ship this earlyOrder which is in non-ready status
  const prematureShipRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${earlyOrder.id}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ carrier: 'Delhivery', trackingNumber: 'DEL-EARLY-999' }),
  });
  assert.strictEqual(prematureShipRes.status, 400);
  const prematureShipData = await prematureShipRes.json();
  assert.ok(
    prematureShipData.error.includes('READY_TO_SHIP'),
    `Error message must enforce READY_TO_SHIP: got "${prematureShipData.error}"`
  );
  pass(`Premature dispatch of order in status ${earlyOrder.status} correctly rejected with 400: "${prematureShipData.error}"`);

  // 7. Execute Dispatch & Shipping Fulfillment on targetOrder (in READY_TO_SHIP)
  console.log('\n7. Executing Legitimate Order Dispatch & Shipping Fulfillment...');
  const testCarrier = 'Blue Dart';
  const testTrackingNumber = `BDX-${Date.now()}`;
  const testNotes = 'Commercial carton sealed with water-activated reinforced gummed tape. Handed over to courier.';

  const shipRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      carrier: testCarrier,
      trackingNumber: testTrackingNumber,
      notes: testNotes,
    }),
  });

  assert.strictEqual(shipRes.status, 200);
  const shipData = await shipRes.json();
  assert.strictEqual(shipData.order.status, 'SHIPPED');
  assert.strictEqual(shipData.order.carrier, testCarrier);
  assert.strictEqual(shipData.order.trackingNumber, testTrackingNumber);
  assert.ok(shipData.order.shippedAt, 'Order must have shippedAt timestamp');
  assert.strictEqual(shipData.historyItem.fromStatus, 'READY_TO_SHIP');
  assert.strictEqual(shipData.historyItem.toStatus, 'SHIPPED');
  assert.strictEqual(shipData.historyItem.operatorEmail, 'admin@pixeltopieces.local');
  assert.ok(shipData.historyItem.notes.includes(testTrackingNumber));
  pass(`Order ${targetOrder.orderNumber} successfully transitioned to SHIPPED with tracking ${testTrackingNumber}`);

  // 8. Verify Floor Audit Timeline Logs the Shipping Transition
  console.log('\n8. Verifying Transactional Floor Audit Timeline for Dispatch Event...');
  const timelineRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/timeline`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(timelineRes.status, 200);
  const timelineData = await timelineRes.json();
  assert.ok(timelineData.timeline.length > 0);
  const latestEvent = timelineData.timeline[timelineData.timeline.length - 1];
  assert.strictEqual(latestEvent.fromStatus, 'READY_TO_SHIP');
  assert.strictEqual(latestEvent.toStatus, 'SHIPPED');
  assert.strictEqual(latestEvent.operatorEmail, 'admin@pixeltopieces.local');
  assert.ok(latestEvent.notes.includes(testCarrier));
  assert.ok(latestEvent.notes.includes(testTrackingNumber));
  pass(`Floor audit log contains READY_TO_SHIP -> SHIPPED event with operator and tracking details`);

  // 9. Verify Mailhog Email Dispatch
  console.log('\n9. Inspecting Mailhog for Customer Dispatch Notification Email...');
  // Wait brief moment for SMTP transmission
  await new Promise((r) => setTimeout(r, 1000));
  const mailhogRes = await fetch(`${MAILHOG_API}/messages`);
  assert.strictEqual(mailhogRes.status, 200);
  const mailhogData = await mailhogRes.json();
  assert.ok(mailhogData.items && mailhogData.items.length > 0, 'Mailhog must contain sent messages');

  // Find the dispatch notification email for targetOrder
  const matchingEmail = mailhogData.items.find((msg) => {
    const subject = msg.Content.Headers['Subject']?.[0] || '';
    return subject.includes(targetOrder.orderNumber) && subject.includes('Dispatched');
  });

  assert.ok(
    matchingEmail,
    `Mailhog must contain dispatch email for order ${targetOrder.orderNumber}`
  );
  const emailSubject = matchingEmail.Content.Headers['Subject'][0];
  const emailBody = matchingEmail.Content.Body;
  assert.ok(emailSubject.includes(`Dispatched: Your PixelToPieces Order ${targetOrder.orderNumber}`));
  assert.ok(emailBody.includes(testCarrier), 'Email body must include carrier name');
  assert.ok(emailBody.includes(testTrackingNumber), 'Email body must include tracking number');
  pass(`Mailhog dispatch email confirmed: Subject "${emailSubject}", Carrier "${testCarrier}", AWB "${testTrackingNumber}"`);

  // 10. Verify Customer Order Endpoints Expose Tracking Information
  console.log('\n10. Verifying Tracking & Carrier Fields in Customer Endpoints...');
  const customerOrderRes = await fetch(`${API_URL}/api/v1/orders/${orderId}`);
  assert.strictEqual(customerOrderRes.status, 200);
  const custOrderData = await customerOrderRes.json();
  assert.strictEqual(custOrderData.status, 'SHIPPED');
  assert.strictEqual(custOrderData.carrier, testCarrier);
  assert.strictEqual(custOrderData.trackingNumber, testTrackingNumber);
  assert.ok(custOrderData.shippedAt);
  pass(`GET /api/v1/orders/${orderId} accurately exposes carrier, trackingNumber, and shippedAt`);

  // 11. Terminal State Immutability Enforcement
  console.log('\n11. Verifying Terminal State Immutability for SHIPPED Orders...');
  // 11a. Re-shipping an already shipped order
  const reshipRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/ship`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ carrier: 'Delhivery', trackingNumber: 'DEL-AGAIN-000' }),
  });
  assert.strictEqual(reshipRes.status, 400);
  pass('Attempt to re-ship an already SHIPPED order rejected with 400');

  // 11b. Changing status of a SHIPPED order via PATCH /status
  const modifyShippedRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'READY_TO_SHIP' }),
  });
  assert.strictEqual(modifyShippedRes.status, 400);
  const modifyShippedData = await modifyShippedRes.json();
  assert.ok(modifyShippedData.error.includes('terminal state'));
  pass('PATCH /status on terminal state SHIPPED strictly rejected with 400');

  console.log('\n================================================================================');
  console.log(`  ALL ${passed} SPRINT 4 STEP 4 TESTS PASSED PERFECTLY!`);
  console.log('================================================================================\n');
}

runStep4TestSuite().catch((err) => {
  console.error('\n❌ STEP 4 TEST FAILED:', err);
  process.exit(1);
});
