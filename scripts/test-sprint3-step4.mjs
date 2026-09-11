import assert from 'node:assert';
import { execSync } from 'node:child_process';

const API_URL = 'http://localhost:13000';
const WEB_URL = 'http://localhost:13001';
const MAILHOG_API = 'http://localhost:18025/api/v2/messages';

console.log('================================================================================');
console.log('=== SPRINT 3 STEP 4: ORDER PIPELINE & PAYMENT GATEWAY TEST SUITE ===');
console.log('================================================================================\n');

function runRedisCli(cmd) {
  try {
    return execSync(`docker compose -f E:\\pxp\\docker-compose.yml exec -T redis redis-cli ${cmd}`, {
      encoding: 'utf8',
    }).trim();
  } catch (e) {
    return '';
  }
}

async function runStep4Tests() {
  let passed = 0;
  function pass(msg) {
    console.log(`  ✓ PASS: ${msg}`);
    passed++;
  }

  // 1. Upload artwork proof
  console.log('1. Uploading Artwork Proof for Order Pipeline Testing...');
  const png1x1 = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const formData = new FormData();
  const blob = new Blob([png1x1], { type: 'image/png' });
  formData.append('file', blob, 'order_pipeline_proof.png');

  const uploadRes = await fetch(`${API_URL}/api/v1/uploads`, {
    method: 'POST',
    body: formData,
  });
  assert.strictEqual(uploadRes.status, 200);
  const uploadData = await uploadRes.json();
  const artworkFileId = uploadData.fileId;
  pass(`Artwork stored in MinIO: ${artworkFileId}`);

  // 2. Set up guest session with items in cart
  console.log('\n2. Populating Cart with Commercial Print Items...');
  const initCartRes = await fetch(`${API_URL}/api/v1/cart`);
  assert.strictEqual(initCartRes.status, 200);
  const cookieHeader = initCartRes.headers.get('set-cookie');
  const sessionCookie = cookieHeader.split(';')[0];

  // Add 1,000 Standard Cards (₹1,300)
  const addRes1 = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'standard' },
      artworkFileId,
    }),
  });
  assert.strictEqual(addRes1.status, 201);

  // Add 1,000 Rounded Cards (₹1,600) -> Subtotal = 2,900
  const addRes2 = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId,
    }),
  });
  assert.strictEqual(addRes2.status, 201);
  const cartData = await addRes2.json();
  assert.strictEqual(cartData.items.length, 2);
  assert.strictEqual(cartData.subtotal, 2900);
  pass('Cart contains 2 items with subtotal ₹2,900 (1k Standard + 1k Rounded)');

  // 3. Create Order via POST /api/v1/orders (PENDING_PAYMENT)
  console.log('\n3. Creating Order via POST /api/v1/orders...');
  const orderPayload = {
    customerName: 'Priya Sharma',
    customerEmail: 'priya@acmedesign.in',
    customerPhone: '9876543210',
    shippingAddress: {
      street: 'Tower B, RMZ Ecospace, Outer Ring Road',
      landmark: 'Near Bellandur Flyover',
      city: 'Bangalore',
      state: 'Karnataka',
      pincode: '560103',
      gstin: '29ABCDE1234F1Z5',
    },
    shippingMethod: 'standard', // Subtotal 2900 < 3000 -> Shipping = 150
  };

  const createOrderRes = await fetch(`${API_URL}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify(orderPayload),
  });
  assert.strictEqual(createOrderRes.status, 201);
  const createdOrder = await createOrderRes.json();
  assert.ok(createdOrder.orderId, 'Order ID must be generated');
  assert.ok(createdOrder.orderNumber.startsWith('PXP-2026-'), 'Order Number must follow PXP-2026-XXXX format');
  assert.strictEqual(createdOrder.status, 'PENDING_PAYMENT');
  assert.strictEqual(createdOrder.subtotal, 2900);
  assert.strictEqual(createdOrder.shippingFee, 150);
  // Taxable: 2900 + 150 = 3050. GST 18%: 549. Grand total: 3599
  assert.strictEqual(createdOrder.taxAmount, 549);
  assert.strictEqual(createdOrder.grandTotal, 3599);
  pass(`Order created in database: ${createdOrder.orderNumber} (ID: ${createdOrder.orderId}, Status: PENDING_PAYMENT)`);

  // 4. Retrieve Order via GET /api/v1/orders/:orderId
  console.log('\n4. Retrieving Order via GET /api/v1/orders/:orderId...');
  const getOrderRes = await fetch(`${API_URL}/api/v1/orders/${createdOrder.orderId}`);
  assert.strictEqual(getOrderRes.status, 200);
  const fetchedOrder = await getOrderRes.json();
  assert.strictEqual(fetchedOrder.orderNumber, createdOrder.orderNumber);
  assert.strictEqual(fetchedOrder.items.length, 2);
  assert.strictEqual(fetchedOrder.address.city, 'Bangalore');
  assert.strictEqual(fetchedOrder.address.gstin, '29ABCDE1234F1Z5');
  pass('GET /api/v1/orders/:orderId returned complete order hierarchy with items and address');

  // 5. Test Payment Decline Simulation
  console.log('\n5. Testing Payment Decline Simulation (POST .../simulate-payment with "decline")...');
  const declineRes = await fetch(`${API_URL}/api/v1/orders/${createdOrder.orderId}/simulate-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({ action: 'decline' }),
  });
  assert.strictEqual(declineRes.status, 400);
  const declineData = await declineRes.json();
  assert.strictEqual(declineData.status, 'CANCELLED');
  pass('Simulate payment with "decline" correctly transitioned order status to CANCELLED');

  // 6. Create Fresh Order for Approval Simulation
  console.log('\n6. Creating Fresh Order for Payment Approval Simulation...');
  const createOrder2Res = await fetch(`${API_URL}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify(orderPayload),
  });
  assert.strictEqual(createOrder2Res.status, 201);
  const approvedOrderTarget = await createOrder2Res.json();
  pass(`Second order created for approval test: ${approvedOrderTarget.orderNumber}`);

  // 7. Test Payment Approval Simulation
  console.log('\n7. Testing Payment Approval Simulation (POST .../simulate-payment with "approve")...');
  const approveRes = await fetch(`${API_URL}/api/v1/orders/${approvedOrderTarget.orderId}/simulate-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({ action: 'approve' }),
  });
  assert.strictEqual(approveRes.status, 200);
  const approveData = await approveRes.json();
  assert.strictEqual(approveData.status, 'PRODUCTION_QUEUED');
  assert.ok(approveData.paymentId.startsWith('PAY_SIM_'), 'Payment ID must follow PAY_SIM_ format');
  pass(`Payment approved: Order transitioned to PRODUCTION_QUEUED (PaymentRef: ${approveData.paymentId})`);

  // 8. Verify Cart is Cleared in Redis and API
  console.log('\n8. Verifying Active Cart Cleared upon Payment Approval...');
  const cartAfterPayRes = await fetch(`${API_URL}/api/v1/cart`, {
    headers: { Cookie: sessionCookie },
  });
  assert.strictEqual(cartAfterPayRes.status, 200);
  const cartAfterPay = await cartAfterPayRes.json();
  assert.strictEqual(cartAfterPay.items.length, 0);
  assert.strictEqual(cartAfterPay.subtotal, 0);
  pass('Active cart completely emptied and reset to ₹0 upon payment approval');

  // 9. Verify Confirmation Invoice Dispatched to Mailhog
  console.log('\n9. Verifying Order Invoice Email Delivery via Mailhog API...');
  const mailhogRes = await fetch(MAILHOG_API);
  assert.strictEqual(mailhogRes.status, 200);
  const mailhogData = await mailhogRes.json();
  const matchingEmail = mailhogData.items.find(
    (msg) =>
      msg.Content.Headers.Subject &&
      msg.Content.Headers.Subject[0].includes(approvedOrderTarget.orderNumber)
  );
  assert.ok(matchingEmail, `Mailhog must contain email with subject for ${approvedOrderTarget.orderNumber}`);
  const emailBody = matchingEmail.Content.Body;
  assert.ok(emailBody.includes(approveData.paymentId), 'Email body must include payment reference');
  assert.ok(emailBody.includes('PRODUCTION QUEUED'), 'Email body must indicate PRODUCTION QUEUED');
  assert.ok(emailBody.includes('3599'), 'Email body must state grand total');
  pass(`Mailhog captured commercial order confirmation invoice for ${approvedOrderTarget.orderNumber}`);

  // 10. Verify Frontend /order-confirmed/:orderId Route
  console.log('\n10. Verifying Frontend Confirmation Route (GET /order-confirmed/:id)...');
  const confirmRouteRes = await fetch(`${WEB_URL}/order-confirmed/${approvedOrderTarget.orderId}`);
  assert.strictEqual(confirmRouteRes.status, 200);
  const confirmHtml = await confirmRouteRes.text();
  assert.ok(confirmHtml.includes('id="root"'), 'SPA shell renders for order confirmed page');
  pass('/order-confirmed/:id route served cleanly with HTTP 200 OK');

  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 3 STEP 4 TESTS: ${passed} PASSED, 0 FAILED`);
  console.log('================================================================================');
}

runStep4Tests().catch((err) => {
  console.error('Fatal Step 4 test error:', err);
  process.exit(1);
});
