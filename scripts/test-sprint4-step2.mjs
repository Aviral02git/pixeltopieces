import assert from 'node:assert';

const API_URL = 'http://127.0.0.1:13000';
const ADMIN_API_TOKEN = 'admin-secret-token';

let passed = 0;
function pass(msg) {
  console.log(`  ✓ PASS: ${msg}`);
  passed++;
}

async function runStep2TestSuite() {
  console.log('===============================================================');
  console.log('  PIXELTOPIECES — SPRINT 4 STEP 2 VERIFICATION SUITE');
  console.log('  Admin Operator Auth, RBAC Guard & Production Queue Dashboard');
  console.log('===============================================================\n');

  // 1. Unauthenticated request to /admin/production/queue -> 401 Unauthorized
  console.log('1. Testing Unauthenticated Access Security Guard...');
  const unauthRes = await fetch(`${API_URL}/api/v1/admin/production/queue`);
  assert.strictEqual(unauthRes.status, 401, 'Unauthenticated request must return 401');
  const unauthData = await unauthRes.json();
  assert.ok(unauthData.error, 'Should return error message');
  pass('Unauthenticated request rejected with 401 Unauthorized');

  // 2. Regular customer session access -> 403 Forbidden
  console.log('\n2. Testing Customer Role-Based Access Control (RBAC Guard)...');
  const regularCustomerEmail = `customer_${Date.now()}@testprints.local`;
  const custSignupRes = await fetch(`${API_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: regularCustomerEmail,
      password: 'CustomerPass123!',
      name: 'Rohan Deshmukh',
    }),
  });
  assert.strictEqual(custSignupRes.status, 201);
  const custSignupData = await custSignupRes.json();
  assert.strictEqual(custSignupData.role, 'CUSTOMER');
  const customerCookie = custSignupRes.headers.get('set-cookie')?.split(';')[0];
  assert.ok(customerCookie, 'Customer session cookie must be set');
  pass(`Created regular customer session (${regularCustomerEmail}, role: CUSTOMER)`);

  const custForbiddenRes = await fetch(`${API_URL}/api/v1/admin/production/queue`, {
    headers: { Cookie: customerCookie },
  });
  assert.strictEqual(custForbiddenRes.status, 403, 'Regular customer must be rejected with 403 Forbidden');
  const custForbiddenData = await custForbiddenRes.json();
  assert.ok(custForbiddenData.error.includes('Forbidden') || custForbiddenData.error.includes('admin'), 'Error message must specify admin privileges');
  pass('Customer session correctly rejected with 403 Forbidden on /admin/production/queue');

  // 3. Machine-to-Machine Token Security
  console.log('\n3. Testing Machine-to-Machine Bearer Token Authentication...');
  const invalidBearerRes = await fetch(`${API_URL}/api/v1/admin/production/queue`, {
    headers: { Authorization: 'Bearer invalid-secret-token' },
  });
  assert.strictEqual(invalidBearerRes.status, 403, 'Invalid Bearer token must return 403 Forbidden');
  pass('Invalid Bearer token rejected with 403 Forbidden');

  const validBearerRes = await fetch(`${API_URL}/api/v1/admin/production/queue`, {
    headers: { Authorization: `Bearer ${ADMIN_API_TOKEN}` },
  });
  assert.strictEqual(validBearerRes.status, 200, 'Valid Bearer token must return 200 OK');
  const validBearerData = await validBearerRes.json();
  assert.ok(Array.isArray(validBearerData.orders), 'Response must contain orders array');
  assert.ok(validBearerData.queueStats, 'Response must contain queueStats object');
  pass(`Valid Bearer token authorized (200 OK, retrieved ${validBearerData.orders.length} orders)`);

  // 4. Admin User Seeding & Session Authentication
  console.log('\n4. Testing Admin User Session Login & Clearance...');
  const ensureAdminRes = await fetch(`${API_URL}/api/v1/admin/ensure-admin`, {
    method: 'POST',
  });
  assert.strictEqual(ensureAdminRes.status, 200);
  pass('Admin user existence guaranteed via ensure-admin endpoint');

  const adminLoginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@pixeltopieces.local',
      password: 'AdminPassword2026!',
    }),
  });
  assert.strictEqual(adminLoginRes.status, 200, 'Admin login must succeed');
  const adminLoginData = await adminLoginRes.json();
  assert.strictEqual(adminLoginData.role, 'ADMIN', 'Admin user role must be ADMIN');
  const adminCookie = adminLoginRes.headers.get('set-cookie')?.split(';')[0];
  assert.ok(adminCookie, 'Admin session cookie must be established');
  pass(`Admin authenticated successfully as ${adminLoginData.email} (role: ${adminLoginData.role})`);

  // Verify GET /api/v1/auth/me returns role: ADMIN
  const adminMeRes = await fetch(`${API_URL}/api/v1/auth/me`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(adminMeRes.status, 200);
  const adminMeData = await adminMeRes.json();
  assert.strictEqual(adminMeData.role, 'ADMIN', 'GET /api/v1/auth/me must return role: ADMIN');
  pass('GET /api/v1/auth/me returns role: ADMIN for authenticated operator session');

  // Access /admin/production/queue with admin cookie
  const adminQueueRes = await fetch(`${API_URL}/api/v1/admin/production/queue`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(adminQueueRes.status, 200, 'Admin session must be authorized for production queue');
  const adminQueueData = await adminQueueRes.json();
  assert.ok(adminQueueData.totalCount >= 1, 'Production queue must contain active commercial print jobs');
  pass(`Admin session accessed queue (200 OK, totalCount: ${adminQueueData.totalCount})`);

  // 5. FIFO Order Verification
  console.log('\n5. Verifying FIFO Queue Ordering (Oldest Print Jobs First)...');
  const orders = adminQueueData.orders;
  for (let i = 0; i < orders.length - 1; i++) {
    const currentOrderTime = new Date(orders[i].createdAt).getTime();
    const nextOrderTime = new Date(orders[i + 1].createdAt).getTime();
    assert.ok(
      currentOrderTime <= nextOrderTime,
      `Orders must be sorted FIFO: order[${i}] (${orders[i].orderNumber}, ${orders[i].createdAt}) <= order[${i+1}] (${orders[i+1].orderNumber}, ${orders[i+1].createdAt})`
    );
  }
  pass(`Verified FIFO queue order across all ${orders.length} production jobs`);

  // 6. Shape Filtering Verification
  console.log('\n6. Testing Die-Cut Shape Filters (Standard, Rounded, Square)...');
  
  // 6a. Standard Cut Filter
  const standardRes = await fetch(`${API_URL}/api/v1/admin/production/queue?shape=standard`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(standardRes.status, 200);
  const standardData = await standardRes.json();
  assert.ok(standardData.orders.length > 0, 'Standard filter must return standard orders');
  for (const o of standardData.orders) {
    const hasStandard = o.items.some((item) => {
      const s = String(item.options?.shape || item.options?.dieCut || '').toLowerCase();
      return s === 'standard' || s.includes('standard');
    });
    assert.ok(hasStandard, `Order ${o.orderNumber} must contain standard cut items`);
  }
  pass(`Filter ?shape=standard returned ${standardData.orders.length} standard die-cut orders`);

  // 6b. Rounded Cut Filter
  const roundedRes = await fetch(`${API_URL}/api/v1/admin/production/queue?shape=rounded`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(roundedRes.status, 200);
  const roundedData = await roundedRes.json();
  assert.ok(roundedData.orders.length > 0, 'Rounded filter must return rounded orders');
  for (const o of roundedData.orders) {
    const hasRounded = o.items.some((item) => {
      const s = String(item.options?.shape || item.options?.dieCut || '').toLowerCase();
      return s === 'rounded' || s.includes('round');
    });
    assert.ok(hasRounded, `Order ${o.orderNumber} must contain rounded corner items`);
  }
  pass(`Filter ?shape=rounded returned ${roundedData.orders.length} rounded corners orders`);

  // 6c. Square Format Filter
  const squareRes = await fetch(`${API_URL}/api/v1/admin/production/queue?shape=square`, {
    headers: { Cookie: adminCookie },
  });
  assert.strictEqual(squareRes.status, 200);
  const squareData = await squareRes.json();
  pass(`Filter ?shape=square returned ${squareData.orders.length} square format orders`);

  // 7. Data Contract & Payload Integrity
  console.log('\n7. Verifying Production Queue Data Payload Integrity...');
  const firstOrder = orders[0];
  assert.ok(firstOrder.orderNumber.startsWith('PXP-2026-'), 'Order number format PXP-2026-XXXX');
  assert.ok(firstOrder.customerName, 'Customer name must be present');
  assert.ok(firstOrder.customerEmail, 'Customer email must be present');
  assert.ok(firstOrder.customerPhone, 'Customer phone must be present');
  assert.ok(firstOrder.address, 'Shipping address must be present');
  assert.ok(firstOrder.address.city, 'City must be present on address');
  assert.ok(firstOrder.items.length >= 1, 'Order must contain items');
  
  const firstItem = firstOrder.items[0];
  assert.ok(firstItem.productId, 'Item must have productId');
  assert.ok(firstItem.productName, 'Item must have productName');
  assert.ok(firstItem.quantity > 0, 'Item quantity must be positive');
  assert.ok(firstItem.artworkFileId, 'Item must have artworkFileId for CTP plates');
  assert.ok(firstItem.options, 'Item options must be present');
  assert.ok('preflightReport' in firstItem, 'preflightReport field must exist on item');
  pass(`Validated order payload contract for order ${firstOrder.orderNumber} (${firstOrder.items.length} items)`);

  // 8. Workflow State Transition Verification
  console.log('\n8. Testing Pressroom Operator Workflow State Transition...');
  const targetOrder = adminQueueData.orders.find((o) => o.status === 'PRODUCTION_QUEUED') || firstOrder;
  const targetOrderId = targetOrder.id;
  const originalStatus = targetOrder.status;
  const nextStatus = targetOrder.status === 'PRODUCTION_QUEUED' ? 'PLATE_MAKING' : 'ON_PRESS';

  // Advance to next valid state
  const updateRes1 = await fetch(`${API_URL}/api/v1/admin/production/orders/${targetOrderId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
    },
    body: JSON.stringify({ status: nextStatus }),
  });
  assert.strictEqual(updateRes1.status, 200);
  const updateData1 = await updateRes1.json();
  assert.strictEqual(updateData1.order.status, nextStatus);
  pass(`Order ${targetOrder.orderNumber} transitioned to ${nextStatus}`);

  // Under Sprint 4 Step 3 state machine, backwards transitions are rejected
  const updateRes2 = await fetch(`${API_URL}/api/v1/admin/production/orders/${targetOrderId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
    },
    body: JSON.stringify({ status: originalStatus }),
  });
  assert.strictEqual(updateRes2.status, 400);
  pass(`Order ${firstOrder.orderNumber} backwards transition to ${originalStatus} correctly rejected with 400`);

  // 9. Queue Statistics Breakdown
  console.log('\n9. Verifying Live Production Queue Statistics Breakdown...');
  const stats = adminQueueData.queueStats;
  assert.ok(typeof stats.totalActive === 'number', 'totalActive must be number');
  assert.ok(stats.byStatus.PRODUCTION_QUEUED !== undefined, 'byStatus.PRODUCTION_QUEUED must be defined');
  assert.ok(stats.byStatus.PLATE_MAKING !== undefined, 'byStatus.PLATE_MAKING must be defined');
  assert.ok(stats.byShape.standard !== undefined, 'byShape.standard must be defined');
  assert.ok(stats.byShape.rounded !== undefined, 'byShape.rounded must be defined');
  pass(`Queue Stats: Active=${stats.totalActive}, Queued=${stats.byStatus.PRODUCTION_QUEUED}, Standard=${stats.byShape.standard}, Rounded=${stats.byShape.rounded}`);

  console.log('\n===============================================================');
  console.log(`  ALL ${passed} SPRINT 4 STEP 2 TESTS PASSED PERFECTLY!`);
  console.log('===============================================================\n');
}

runStep2TestSuite().catch((err) => {
  console.error('\n❌ STEP 2 TEST FAILED:', err);
  process.exit(1);
});
