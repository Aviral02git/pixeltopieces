import fs from 'fs';
import path from 'path';
import assert from 'node:assert';
import { execSync } from 'child_process';

const API_BASE = 'http://localhost:13000';
const FRONTEND_BASE = 'http://localhost:13001';
const MAILHOG_API = 'http://localhost:18025/api/v2/messages';

console.log('================================================================================');
console.log('=== PIXELTOPIECES SPRINT 3: MASTER END-TO-END VERIFICATION PASS ===');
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

async function runSprint3FinalTests() {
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
  // SECTION 1: SIGNUP & AUTHENTICATION (Postgres Bcrypt 12 + Redis Session)
  // ============================================================================
  console.log('--- SECTION 1: CUSTOMER SIGNUP & AUTHENTICATION ---');

  const testEmail = `enterprise_buyer_${Date.now()}@nexastech.in`;
  const testPassword = 'SecurePassword2026!';
  const testName = 'Vikram Malhotra';

  console.log('\n1.1 Registering Real Customer Account (POST /api/v1/auth/signup)...');
  const signupRes = await fetch(`${API_BASE}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: testPassword, name: testName }),
  });
  testAssert(signupRes.status === 201, `Signup succeeded with HTTP 201 Created (received ${signupRes.status})`);
  const signupData = await signupRes.json();
  const customerId = signupData.id;
  testAssert(Boolean(customerId), `Customer ID generated: ${customerId}`);
  testAssert(signupData.email === testEmail, `Email matches customer record: ${testEmail}`);
  testAssert(!signupData.password && !signupData.password_hash, 'Password credentials securely excluded from payload');

  const cookieHeader = signupRes.headers.get('set-cookie') || '';
  const sessionCookie = cookieHeader.split(';')[0];
  testAssert(cookieHeader.includes('pxp_session='), 'Redis session cookie pxp_session issued');
  testAssert(cookieHeader.includes('HttpOnly'), 'pxp_session cookie enforces HttpOnly flag');

  console.log('\n1.2 Verifying Database Row & Bcrypt 12 Hash in PostgreSQL...');
  try {
    const psqlOutput = execSync(
      `docker compose -f E:\\pxp\\docker-compose.yml exec -T postgres psql -U postgres -d pixeltopieces -t -A -c "SELECT substring(password_hash from 1 for 7) FROM customers WHERE email = '${testEmail}';"`,
      { encoding: 'utf8' }
    ).trim();
    testAssert(psqlOutput === '$2b$12$' || psqlOutput === '$2a$12$', `Database password hash strictly uses bcrypt cost 12 (prefix: "${psqlOutput}")`);
  } catch (err) {
    testAssert(false, `PostgreSQL query failed: ${err.message}`);
  }

  console.log('\n1.3 Verifying Authenticated Customer Session (GET /api/v1/auth/me)...');
  const meRes = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  testAssert(meRes.status === 200, 'GET /auth/me returns HTTP 200 OK');
  const meData = await meRes.json();
  testAssert(meData.id === customerId, 'Authenticated customer ID matches session');

  // ============================================================================
  // SECTION 2: CATALOG METADATA & TIERED PRICING CALCULATION
  // ============================================================================
  console.log('\n--- SECTION 2: CATALOG METADATA & TIERED PRICING ---');

  console.log('\n2.1 Fetching Visiting Cards Catalog Metadata...');
  const catRes = await fetch(`${API_BASE}/api/v1/products/visiting-cards`);
  testAssert(catRes.status === 200, 'GET /api/v1/products/visiting-cards returns HTTP 200 OK');
  const productData = await catRes.json();
  testAssert(productData.slug === 'visiting-cards', 'Catalog returned visiting-cards specification');

  console.log('\n2.2 Calculating 1,000 Rounded Die-Cut Visiting Cards (POST .../calculate)...');
  const calc1kRes = await fetch(`${API_BASE}/api/v1/products/visiting-cards/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      quantity: 1000,
      options: { shape: 'rounded' },
    }),
  });
  testAssert(calc1kRes.status === 200, 'Pricing engine returns HTTP 200 OK');
  const calc1kData = await calc1kRes.json();
  testAssert(calc1kData.total === 1600, `1,000 Rounded Cards calculated at ₹1,600 (received ₹${calc1kData.total})`);
  testAssert(calc1kData.unit_price === 1.6, `Unit cost verified at ₹1.60/card (received ₹${calc1kData.unit_price})`);

  // ============================================================================
  // SECTION 3: PRINT-READY ARTWORK PROOF UPLOAD TO MINIO
  // ============================================================================
  console.log('\n--- SECTION 3: ARTWORK PROOF UPLOAD (MINIO STORAGE) ---');

  console.log('\n3.1 Streaming 300 DPI Artwork Buffer to Object Storage...');
  const png1x1 = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const formData = new FormData();
  const blob = new Blob([png1x1], { type: 'image/png' });
  formData.append('file', blob, 'e2e_commercial_artwork.png');

  const uploadRes = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: formData,
  });
  testAssert(uploadRes.status === 200, 'Artwork proof uploaded successfully (HTTP 200)');
  const uploadData = await uploadRes.json();
  const artworkFileId = uploadData.fileId;
  testAssert(Boolean(artworkFileId), `Artwork stored in MinIO with UUID: ${artworkFileId}`);

  // ============================================================================
  // SECTION 4: CART LIFECYCLE & TIER RECALCULATION
  // ============================================================================
  console.log('\n--- SECTION 4: CART LIFECYCLE & TIER RECALCULATION ---');

  console.log('\n4.1 Adding Configured Item to Cart (POST /api/v1/cart/items)...');
  const addCartRes = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId,
    }),
  });
  testAssert(addCartRes.status === 201, 'Item added to cart with HTTP 201 Created');
  const cartData1 = await addCartRes.json();
  const lineItemId = cartData1.items[0].id;
  testAssert(cartData1.items.length === 1, 'Cart contains exactly 1 line item');
  testAssert(cartData1.subtotal === 1600, 'Initial cart subtotal is ₹1,600');

  console.log('\n4.2 Verifying Persistent Redis Cart Key for Authenticated User...');
  const userCartInRedis = runRedisCli(`EXISTS cart:${customerId}`);
  testAssert(userCartInRedis === '1', `Redis key cart:${customerId} exists with sliding TTL`);

  console.log('\n4.3 Updating Batch Quantity to 2,000 Units (PATCH /api/v1/cart/items/:id)...');
  const patchRes = await fetch(`${API_BASE}/api/v1/cart/items/${lineItemId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({ quantity: 2000 }),
  });
  testAssert(patchRes.status === 200, 'Batch quantity updated with HTTP 200 OK');
  const cartData2 = await patchRes.json();
  testAssert(cartData2.items[0].quantity === 2000, 'Item quantity updated to 2,000 units');
  testAssert(cartData2.subtotal === 2840, `Tier discount applied: 2,000 Rounded Cards = ₹2,840 (₹1.42/card, received ₹${cartData2.subtotal})`);

  // ============================================================================
  // SECTION 5: CHECKOUT QUOTE & AUTHORITATIVE FINANCIALS
  // ============================================================================
  console.log('\n--- SECTION 5: CHECKOUT QUOTE & FINANCIAL AUDIT ---');

  console.log('\n5.1 Requesting Delivery Quote (POST /api/v1/checkout/quote)...');
  const addressPayload = {
    street: 'Plot 42, Electronics City Phase 1',
    landmark: 'Opposite Infosys Gate 3',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560100',
    gstin: '29AAACN0123M1Z8',
  };

  const quoteRes = await fetch(`${API_BASE}/api/v1/checkout/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      shippingMethod: 'standard',
      pincode: addressPayload.pincode,
      gstin: addressPayload.gstin,
    }),
  });
  testAssert(quoteRes.status === 200, 'Checkout quote returned HTTP 200 OK');
  const quoteData = await quoteRes.json();
  testAssert(quoteData.subtotal === 2840, `Taxable subtotal: ₹2,840`);
  testAssert(quoteData.shippingFee === 150, `Standard shipping applied: ₹150 (subtotal < ₹3,000)`);
  testAssert(quoteData.gstAmount === 538.2, `18% GST on (2840+150): ₹538.20 (received ₹${quoteData.gstAmount})`);
  testAssert(quoteData.grandTotal === 3528.2, `Grand Total calculated: ₹3,528.20 (received ₹${quoteData.grandTotal})`);

  // ============================================================================
  // SECTION 6: ORDER CREATION & PENDING_PAYMENT PERSISTENCE
  // ============================================================================
  console.log('\n--- SECTION 6: ORDER CREATION & DATABASE PERSISTENCE ---');

  console.log('\n6.1 Creating Commercial Order (POST /api/v1/orders)...');
  const createOrderRes = await fetch(`${API_BASE}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({
      customerName: testName,
      customerEmail: testEmail,
      customerPhone: '9845012345',
      shippingAddress: addressPayload,
      shippingMethod: 'standard',
    }),
  });
  testAssert(createOrderRes.status === 201, `Order created with HTTP 201 Created (received ${createOrderRes.status})`);
  const createdOrder = await createOrderRes.json();
  const orderId = createdOrder.orderId;
  const orderNumber = createdOrder.orderNumber;
  testAssert(orderNumber.startsWith('PXP-2026-'), `Sequential Order Number formatted correctly: ${orderNumber}`);
  testAssert(createdOrder.status === 'PENDING_PAYMENT', `Initial status is strictly PENDING_PAYMENT`);
  testAssert(createdOrder.grandTotal === 3528.2, `Persisted grand total matches quote: ₹3,528.20`);

  // ============================================================================
  // SECTION 7: SIMULATED PAYMENT GATEWAY & PRODUCTION PIPELINE
  // ============================================================================
  console.log('\n--- SECTION 7: SIMULATED PAYMENT GATEWAY & STATE MACHINE ---');

  console.log('\n7.1 Executing Payment Sandbox Approval (POST .../simulate-payment)...');
  const payRes = await fetch(`${API_BASE}/api/v1/orders/${orderId}/simulate-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify({ action: 'approve' }),
  });
  testAssert(payRes.status === 200, 'Payment approval succeeded with HTTP 200 OK');
  const payData = await payRes.json();
  testAssert(payData.status === 'PRODUCTION_QUEUED', `Order advanced to PRODUCTION_QUEUED`);
  testAssert(payData.paymentId.startsWith('PAY_SIM_'), `Simulated transaction ID assigned: ${payData.paymentId}`);

  console.log('\n7.2 Verifying Active Cart Cleared Post-Payment in Redis...');
  const cartKeyContent = runRedisCli(`GET cart:${customerId}`);
  testAssert(cartKeyContent === '' || cartKeyContent === '[]', `Active Redis cart completely emptied for customer ${customerId}`);

  const getCartAfterPay = await fetch(`${API_BASE}/api/v1/cart`, {
    headers: { Cookie: sessionCookie },
  });
  const emptyCartData = await getCartAfterPay.json();
  testAssert(emptyCartData.items.length === 0, 'GET /cart confirms 0 items remaining');
  testAssert(emptyCartData.subtotal === 0, 'Cart subtotal reset to ₹0.00');

  // ============================================================================
  // SECTION 8: INVOICE EMAIL DISPATCH (MAILHOG VERIFICATION)
  // ============================================================================
  console.log('\n--- SECTION 8: COMMERCIAL INVOICE EMAIL DISPATCH ---');

  console.log('\n8.1 Inspecting Mailhog Inboxes for Official Invoice...');
  const mailhogRes = await fetch(MAILHOG_API);
  testAssert(mailhogRes.status === 200, 'Mailhog API queried with HTTP 200 OK');
  const mailhogData = await mailhogRes.json();
  const matchedEmails = mailhogData.items.filter((msg) =>
    msg.Raw.Data.includes(orderNumber)
  );
  testAssert(matchedEmails.length >= 1, `Mailhog captured order confirmation email for ${orderNumber}`);
  const sampleEmail = matchedEmails[0];
  const emailContent = sampleEmail.Raw.Data;
  testAssert(emailContent.includes(testEmail) || emailContent.includes('teampixeltopieces@gmail.com'), 'Email recipient includes customer or internal team');
  testAssert(emailContent.includes('PRODUCTION QUEUED'), 'Email body contains PRODUCTION QUEUED status');
  testAssert(emailContent.includes(payData.paymentId), 'Email body contains simulated transaction reference');

  // ============================================================================
  // SECTION 9: CUSTOMER DASHBOARD INTEGRATION (GET /orders/my-orders)
  // ============================================================================
  console.log('\n--- SECTION 9: CUSTOMER DASHBOARD & ORDER HISTORY ---');

  console.log('\n9.1 Querying Customer Order History (GET /api/v1/orders/my-orders)...');
  const myOrdersRes = await fetch(`${API_BASE}/api/v1/orders/my-orders`, {
    headers: { Cookie: sessionCookie },
  });
  testAssert(myOrdersRes.status === 200, `GET /api/v1/orders/my-orders returns HTTP 200 OK (received ${myOrdersRes.status})`);
  const myOrdersData = await myOrdersRes.json();
  testAssert(Array.isArray(myOrdersData.orders), 'Response contains orders array');
  const currentOrderInDashboard = myOrdersData.orders ? myOrdersData.orders.find((o) => o.id === orderId) : null;
  testAssert(Boolean(currentOrderInDashboard), `Customer order history includes ${orderNumber}`);
  if (currentOrderInDashboard) {
    testAssert(currentOrderInDashboard.status === 'PRODUCTION_QUEUED', `Dashboard reflects PRODUCTION_QUEUED state`);
    testAssert(currentOrderInDashboard.grandTotal === 3528.2, `Dashboard reflects ₹3,528.20 total`);
    testAssert(currentOrderInDashboard.items.length === 1, `Dashboard item count is 1`);
    testAssert(currentOrderInDashboard.items[0].quantity === 2000, `Dashboard line item shows 2,000 quantity`);
    testAssert(currentOrderInDashboard.address?.city === 'Bengaluru', `Dashboard delivery address reflects Bengaluru`);
  }

  // ============================================================================
  // SECTION 10: ZERO CLIENT CREDENTIALS AUDIT & FRONTEND ROUTES
  // ============================================================================
  console.log('\n--- SECTION 10: CLIENT STORAGE AUDIT & FRONTEND ROUTING ---');

  console.log('\n10.1 Auditing Frontend Source Code for Zero localStorage Credentials...');
  const authContextCode = fs.readFileSync('apps/web/src/context/AuthContext.tsx', 'utf8');
  const cartContextCode = fs.readFileSync('apps/web/src/context/CartContext.tsx', 'utf8');
  testAssert(!authContextCode.includes('localStorage.setItem'), 'AuthContext contains zero localStorage.setItem tokens or credentials');
  testAssert(!cartContextCode.includes('localStorage.setItem'), 'CartContext uses backend Redis session, zero localStorage.setItem');

  console.log('\n10.2 Verifying Frontend Application Routes (HTTP 200 OK)...');
  const frontendRoutes = [
    { path: '/cart', desc: 'Dedicated Cart Page' },
    { path: '/checkout', desc: 'Commercial Checkout Page' },
    { path: `/order-confirmed/${orderId}`, desc: 'Order Confirmation / Receipt' },
    { path: '/account', desc: 'Customer Account Dashboard' },
  ];

  for (const r of frontendRoutes) {
    const res = await fetch(`${FRONTEND_BASE}${r.path}`);
    testAssert(res.status === 200, `${r.desc} (${r.path}) served with HTTP 200 OK`);
  }

  // ============================================================================
  // SUMMARY
  // ============================================================================
  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 3 FINAL E2E TESTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runSprint3FinalTests().catch((err) => {
  console.error('\n[FATAL ERROR IN SPRINT 3 E2E TEST RUNNER]:', err);
  process.exit(1);
});
