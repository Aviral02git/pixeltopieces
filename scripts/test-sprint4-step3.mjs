import assert from 'node:assert';

const API_URL = 'http://127.0.0.1:13000';
const ADMIN_API_TOKEN = 'admin-secret-token';

let passed = 0;
function pass(msg) {
  console.log(`  ✓ PASS: ${msg}`);
  passed++;
}

async function runStep3TestSuite() {
  console.log('================================================================================');
  console.log('  PIXELTOPIECES — SPRINT 4 STEP 3 VERIFICATION SUITE');
  console.log('  State Machine Sequence Enforcement, Transactional Auditing & Press Timeline');
  console.log('================================================================================\n');

  // 1. Admin Login & Session Setup
  console.log('1. Authenticating Admin Operator Session...');
  console.log('Calling POST /api/v1/admin/ensure-admin...');
  const ensureAdminRes = await fetch(`${API_URL}/api/v1/admin/ensure-admin`, { method: 'POST' });
  console.log('ensureAdminRes status:', ensureAdminRes.status);
  assert.strictEqual(ensureAdminRes.status, 200);

  console.log('Calling POST /api/v1/auth/login...');
  const adminLoginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@pixeltopieces.local',
      password: 'AdminPassword2026!',
    }),
  });
  console.log('adminLoginRes status:', adminLoginRes.status);
  assert.strictEqual(adminLoginRes.status, 200);
  const adminLoginData = await adminLoginRes.json();
  assert.strictEqual(adminLoginData.role, 'ADMIN');
  const adminCookie = adminLoginRes.headers.get('set-cookie')?.split(';')[0];
  assert.ok(adminCookie, 'Admin session cookie must be present');
  pass(`Admin authenticated as ${adminLoginData.email} (role: ${adminLoginData.role})`);

  // 2. Fetch Active Production Queue to select test order
  console.log('\n2. Retrieving Active Orders from Production Queue...');
  const queueRes = await fetch(`${API_URL}/api/v1/admin/production/queue?status=PRODUCTION_QUEUED`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(queueRes.status, 200);
  const queueData = await queueRes.json();
  assert.ok(queueData.orders.length > 0, 'Must have at least one order in PRODUCTION_QUEUED for state machine testing');
  const testOrder = queueData.orders[0];
  const orderId = testOrder.id;
  pass(`Selected target test order: ${testOrder.orderNumber} (ID: ${orderId}, Current: ${testOrder.status})`);

  // 3. RBAC Enforcement on Status Update Route
  console.log('\n3. Testing Role-Based Access Control on State Transition Endpoint...');
  // 3a. Unauthenticated -> 401
  const unauthRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'PLATE_MAKING' }),
  });
  assert.strictEqual(unauthRes.status, 401);
  pass('Unauthenticated status update rejected with 401 Unauthorized');

  // 3b. Customer Session -> 403
  const custEmail = `customer_${Date.now()}@test.local`;
  const custSignupRes = await fetch(`${API_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: custEmail, password: 'CustomerPass123!', name: 'Test Customer' }),
  });
  assert.strictEqual(custSignupRes.status, 201);
  const custCookie = custSignupRes.headers.get('set-cookie')?.split(';')[0];

  const custForbiddenRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: custCookie },
    body: JSON.stringify({ status: 'PLATE_MAKING' }),
  });
  assert.strictEqual(custForbiddenRes.status, 403);
  pass('Customer session rejected with 403 Forbidden on status update endpoint');

  // 4. State Machine Sequence Enforcement & Invalid Transition Rejections
  console.log('\n4. Testing State Machine Sequence Enforcement & Rejection Rules...');

  // 4a. Invalid forward jump: PRODUCTION_QUEUED -> ON_PRESS (skipping PLATE_MAKING)
  const invalidJumpRes1 = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'ON_PRESS' }),
  });
  assert.strictEqual(invalidJumpRes1.status, 400);
  const invalidJumpData1 = await invalidJumpRes1.json();
  assert.ok(invalidJumpData1.error.includes('Invalid state transition from PRODUCTION_QUEUED to ON_PRESS'));
  assert.ok(Array.isArray(invalidJumpData1.allowed));
  assert.ok(invalidJumpData1.allowed.includes('PLATE_MAKING'));
  pass('Direct jump from PRODUCTION_QUEUED -> ON_PRESS rejected with 400 and allowable next states');

  // 4b. Invalid forward jump: PRODUCTION_QUEUED -> READY_TO_SHIP
  const invalidJumpRes2 = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'READY_TO_SHIP' }),
  });
  assert.strictEqual(invalidJumpRes2.status, 400);
  pass('Direct jump from PRODUCTION_QUEUED -> READY_TO_SHIP rejected with 400');

  // 4c. Idempotent transition to same state rejected
  const sameStateRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'PRODUCTION_QUEUED' }),
  });
  assert.strictEqual(sameStateRes.status, 400);
  pass('Transition to identical state rejected with 400');

  // 5. Valid Forward Progression (Linear Offset Press Lifecycle)
  console.log('\n5. Executing Valid Forward Lifecycle State Transitions...');

  // 5a. PRODUCTION_QUEUED -> PLATE_MAKING
  const step1Res = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'PLATE_MAKING', notes: '4-Color CTP Aluminum plates exposed on Screen PT-R' }),
  });
  assert.strictEqual(step1Res.status, 200);
  const step1Data = await step1Res.json();
  assert.strictEqual(step1Data.order.status, 'PLATE_MAKING');
  assert.strictEqual(step1Data.historyItem.fromStatus, 'PRODUCTION_QUEUED');
  assert.strictEqual(step1Data.historyItem.toStatus, 'PLATE_MAKING');
  assert.strictEqual(step1Data.historyItem.operatorEmail, 'admin@pixeltopieces.local');
  assert.ok(step1Data.historyItem.notes.includes('Screen PT-R'));
  pass(`Transition 1: PRODUCTION_QUEUED -> PLATE_MAKING (Order: ${testOrder.orderNumber})`);

  // 5b. Backwards jump rejection: PLATE_MAKING -> PRODUCTION_QUEUED
  const backwardsRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'PRODUCTION_QUEUED' }),
  });
  assert.strictEqual(backwardsRes.status, 400);
  const backwardsData = await backwardsRes.json();
  assert.ok(backwardsData.error.includes('Invalid state transition from PLATE_MAKING to PRODUCTION_QUEUED'));
  pass('Backwards transition PLATE_MAKING -> PRODUCTION_QUEUED rejected with 400');

  // 5c. PLATE_MAKING -> ON_PRESS
  const step2Res = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'ON_PRESS', notes: 'Mounted on Heidelberg SM-74 4-color press, ink keys balanced' }),
  });
  assert.strictEqual(step2Res.status, 200);
  const step2Data = await step2Res.json();
  assert.strictEqual(step2Data.order.status, 'ON_PRESS');
  assert.strictEqual(step2Data.historyItem.fromStatus, 'PLATE_MAKING');
  assert.strictEqual(step2Data.historyItem.toStatus, 'ON_PRESS');
  pass(`Transition 2: PLATE_MAKING -> ON_PRESS (Order: ${testOrder.orderNumber})`);

  // 5d. ON_PRESS -> DIE_CUTTING
  const step3Res = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'DIE_CUTTING', notes: 'Press run dry; passed to Polar 115 guillotine and corner cutter' }),
  });
  assert.strictEqual(step3Res.status, 200);
  const step3Data = await step3Res.json();
  assert.strictEqual(step3Data.order.status, 'DIE_CUTTING');
  assert.strictEqual(step3Data.historyItem.fromStatus, 'ON_PRESS');
  assert.strictEqual(step3Data.historyItem.toStatus, 'DIE_CUTTING');
  pass(`Transition 3: ON_PRESS -> DIE_CUTTING (Order: ${testOrder.orderNumber})`);

  // 5e. DIE_CUTTING -> READY_TO_SHIP
  const step4Res = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'READY_TO_SHIP', notes: 'QA check passed; packaged in moisture-proof commercial carton' }),
  });
  assert.strictEqual(step4Res.status, 200);
  const step4Data = await step4Res.json();
  assert.strictEqual(step4Data.order.status, 'READY_TO_SHIP');
  assert.strictEqual(step4Data.historyItem.fromStatus, 'DIE_CUTTING');
  assert.strictEqual(step4Data.historyItem.toStatus, 'READY_TO_SHIP');
  pass(`Transition 4: DIE_CUTTING -> READY_TO_SHIP (Order: ${testOrder.orderNumber})`);

  // 6. Chronological Audit History Timeline API
  console.log('\n6. Verifying Chronological Operator Audit History Timeline API...');
  const timelineRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/timeline`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(timelineRes.status, 200);
  const timelineData = await timelineRes.json();
  assert.strictEqual(timelineData.orderId, orderId);
  assert.ok(Array.isArray(timelineData.timeline));
  assert.ok(timelineData.timeline.length >= 4, `Must have at least 4 audit events logged (found ${timelineData.timeline.length})`);

  // Verify chronological order
  for (let i = 0; i < timelineData.timeline.length - 1; i++) {
    const tCurrent = new Date(timelineData.timeline[i].createdAt).getTime();
    const tNext = new Date(timelineData.timeline[i + 1].createdAt).getTime();
    assert.ok(tCurrent <= tNext, 'Timeline events must be ordered chronologically ascending');
  }
  pass(`Verified chronological order across all ${timelineData.timeline.length} audit events`);

  // Verify audit fields
  const sampleEvent = timelineData.timeline[timelineData.timeline.length - 1];
  assert.strictEqual(sampleEvent.orderId, orderId);
  assert.ok(sampleEvent.fromStatus);
  assert.ok(sampleEvent.toStatus);
  assert.ok(sampleEvent.operatorEmail);
  assert.ok(sampleEvent.createdAt);
  pass(`Audit event contract verified: ${sampleEvent.fromStatus} -> ${sampleEvent.toStatus} by ${sampleEvent.operatorEmail}`);

  // 7. Customer Order Details & Live Press Progress Integration
  console.log('\n7. Verifying Customer Visibility into Status History & Press Progress...');
  const orderDetailsRes = await fetch(`${API_URL}/api/v1/orders/${orderId}`);
  assert.strictEqual(orderDetailsRes.status, 200);
  const orderDetails = await orderDetailsRes.json();
  assert.strictEqual(orderDetails.status, 'READY_TO_SHIP');
  assert.ok(Array.isArray(orderDetails.statusHistory), 'Order details must include statusHistory array');
  assert.ok(orderDetails.statusHistory.length >= 4);
  pass(`Customer endpoint GET /api/v1/orders/${orderId} includes ${orderDetails.statusHistory.length} status history records`);

  // 8. Emergency Floor Halt / Cancellation Test
  console.log('\n8. Testing Emergency Floor Halt / Cancellation Workflow...');
  // Halt target order
  const haltRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'CANCELLED', notes: 'Emergency test floor halt: customer color revision required' }),
  });
  assert.strictEqual(haltRes.status, 200);
  const haltData = await haltRes.json();
  assert.strictEqual(haltData.order.status, 'CANCELLED');
  assert.strictEqual(haltData.historyItem.toStatus, 'CANCELLED');
  pass('Emergency floor halt executed: Transitioned to CANCELLED with logged reason');

  // 9. Terminal State Enforcement (Cannot modify CANCELLED)
  console.log('\n9. Testing Terminal State Enforcement on Cancelled Order...');
  const terminalModifyRes = await fetch(`${API_URL}/api/v1/admin/production/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'PLATE_MAKING' }),
  });
  assert.strictEqual(terminalModifyRes.status, 400);
  const terminalData = await terminalModifyRes.json();
  assert.ok(terminalData.error.includes('terminal state and cannot be modified'));
  pass('Terminal state CANCELLED strictly prevented from any state modification');

  console.log('\n================================================================================');
  console.log(`  ALL ${passed} SPRINT 4 STEP 3 TESTS PASSED PERFECTLY!`);
  console.log('================================================================================\n');
}

runStep3TestSuite().catch((err) => {
  console.error('\n❌ STEP 3 TEST FAILED:', err);
  process.exit(1);
});
