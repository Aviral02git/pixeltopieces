import assert from 'node:assert';
import { execSync } from 'node:child_process';

const API_URL = 'http://localhost:13000';
const WEB_URL = 'http://localhost:13001';

console.log('================================================================================');
console.log('=== SPRINT 3 STEP 3: CHECKOUT FLOW & GUEST CART MERGE TEST SUITE ===');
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

async function runStep3Tests() {
  let passed = 0;
  function pass(msg) {
    console.log(`  ✓ PASS: ${msg}`);
    passed++;
  }

  // 1. Verify /checkout route delivery
  console.log('1. Verifying /checkout Route Delivery (GET /checkout)...');
  const checkoutRes = await fetch(`${WEB_URL}/checkout`);
  assert.strictEqual(checkoutRes.status, 200, 'Checkout route should return 200');
  const checkoutHtml = await checkoutRes.text();
  assert.ok(checkoutHtml.includes('id="root"'), 'SPA shell renders for /checkout');
  pass('/checkout route served cleanly via React Router SPA fallback');

  // 2. Upload artwork proof for test runs
  console.log('\n2. Uploading Artwork Proof for Cart & Checkout Testing...');
  const png1x1 = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const formData = new FormData();
  const blob = new Blob([png1x1], { type: 'image/png' });
  formData.append('file', blob, 'checkout_proof.png');

  const uploadRes = await fetch(`${API_URL}/api/v1/uploads`, {
    method: 'POST',
    body: formData,
  });
  assert.strictEqual(uploadRes.status, 200);
  const uploadData = await uploadRes.json();
  const artworkFileId = uploadData.fileId;
  pass(`Artwork proof stored in MinIO: ${artworkFileId}`);

  // 3. Guest Adds Item to Cart
  console.log('\n3. Initializing Guest Session & Adding Cart Items...');
  const initRes = await fetch(`${API_URL}/api/v1/cart`);
  assert.strictEqual(initRes.status, 200);
  const cookieHeader = initRes.headers.get('set-cookie');
  assert.ok(cookieHeader, 'Guest session cookie must be issued');
  const guestCookie = cookieHeader.split(';')[0];
  pass(`Guest session cookie established (${guestCookie.split('=')[0]})`);

  // Add 1,000 Rounded Cards to guest cart (₹1,600)
  const addRes1 = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId,
    }),
  });
  assert.strictEqual(addRes1.status, 201);
  const guestCart = await addRes1.json();
  assert.strictEqual(guestCart.items.length, 1);
  assert.strictEqual(guestCart.subtotal, 1600);
  pass('Guest added 1,000 Rounded Cards (₹1,600) to guest cart');

  // Verify guest cart exists in Redis
  const allCartKeys = runRedisCli('keys "cart:*"');
  assert.ok(allCartKeys.includes('cart:'), 'Redis should have cart keys');
  pass(`Verified Redis contains guest cart key`);

  // 4. Test Guest Cart Merge on Customer Login
  console.log('\n4. Testing Seamless Guest Cart Merge into Customer Account...');
  const testEmail = `merge_test_${Date.now()}@example.com`;
  const testPassword = 'Password123!';

  // Create account via signup
  const signupRes = await fetch(`${API_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
      name: 'Merge Test User',
    }),
  });
  assert.strictEqual(signupRes.status, 201);
  const signupData = await signupRes.json();
  const customerId = signupData.id;
  const authCookieHeader = signupRes.headers.get('set-cookie');
  assert.ok(authCookieHeader, 'Auth session cookie must be issued');
  const authCookie = authCookieHeader.split(';')[0];
  pass(`Customer account created: ${testEmail} (ID: ${customerId})`);

  // Verify customer cart key exists in Redis: cart:{customerId}
  const existsCustomerCart = runRedisCli(`exists "cart:${customerId}"`);
  assert.strictEqual(existsCustomerCart, '1', 'Customer cart key must exist in Redis after signup merge');
  pass(`Redis cart successfully migrated to customer key: "cart:${customerId}"`);

  // Verify GET /api/v1/cart with customer session returns merged items
  const authCartRes = await fetch(`${API_URL}/api/v1/cart`, {
    headers: { Cookie: authCookie },
  });
  assert.strictEqual(authCartRes.status, 200);
  const authCartData = await authCartRes.json();
  assert.strictEqual(authCartData.items.length, 1);
  assert.strictEqual(authCartData.subtotal, 1600);
  pass('GET /api/v1/cart with customer session returns merged cart items and subtotal');

  // 5. Test Duplicate Item Quantity Combining & Tier Price Recalculation on Login
  console.log('\n5. Testing Duplicate Item Merge & Quantity Tier Recalculation...');
  // Initialize a new guest session
  const guestRes2 = await fetch(`${API_URL}/api/v1/cart`);
  const guestCookie2 = guestRes2.headers.get('set-cookie').split(';')[0];
  // Add matching 1,000 Rounded Cards to this new guest session
  const addGuestRes2 = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie2 },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId,
    }),
  });
  assert.strictEqual(addGuestRes2.status, 201);
  pass('Second guest session added 1,000 matching Rounded Cards');

  // Login as our existing customer with the second guest session cookie
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie2 },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
    }),
  });
  assert.strictEqual(loginRes.status, 200);
  const reauthCookie = loginRes.headers.get('set-cookie').split(';')[0];
  pass('Customer logged in; triggered duplicate item cart merge');

  // Verify customer cart combined quantities: 1,000 + 1,000 = 2,000 units
  // Tier recalculation: 2,000 Rounded tier = ₹1.42/card -> ₹2,840
  const updatedAuthCartRes = await fetch(`${API_URL}/api/v1/cart`, {
    headers: { Cookie: reauthCookie },
  });
  assert.strictEqual(updatedAuthCartRes.status, 200);
  const updatedAuthCart = await updatedAuthCartRes.json();
  assert.strictEqual(updatedAuthCart.items.length, 1, 'Duplicate item should combine into 1 line item');
  assert.strictEqual(updatedAuthCart.items[0].quantity, 2000, 'Combined quantity should be 2,000 units');
  assert.strictEqual(updatedAuthCart.items[0].unitPrice, 1.42, 'Recalculated unit price for 2,000 tier must be ₹1.42');
  assert.strictEqual(updatedAuthCart.items[0].total, 2840, 'Recalculated total must be ₹2,840');
  assert.strictEqual(updatedAuthCart.subtotal, 2840, 'Cart subtotal must be ₹2,840');
  pass('Duplicate line items merged to 2,000 units and recalculated to ₹2,840 (₹1.42/card)');

  // 6. Test Checkout Quote Calculations (POST /api/v1/checkout/quote)
  console.log('\n6. Testing Checkout Quote Calculations (POST /api/v1/checkout/quote)...');

  // Test A: Standard Shipping under ₹3,000 (Subtotal ₹2,840 < ₹3,000 -> Shipping ₹150)
  // Taxable: 2840 + 150 = 2990. GST 18%: 538.20. Grand Total: 3528.20
  const quoteRes1 = await fetch(`${API_URL}/api/v1/checkout/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reauthCookie },
    body: JSON.stringify({
      shippingMethod: 'standard',
      pincode: '560001',
      gstin: '29AAAAA0000A1Z5',
    }),
  });
  assert.strictEqual(quoteRes1.status, 200);
  const quote1 = await quoteRes1.json();
  assert.strictEqual(quote1.subtotal, 2840);
  assert.strictEqual(quote1.shippingFee, 150);
  assert.strictEqual(quote1.isFreeShipping, false);
  assert.strictEqual(quote1.gstRate, 0.18);
  assert.strictEqual(quote1.gstAmount, 538.2);
  assert.strictEqual(quote1.grandTotal, 3528.2);
  assert.strictEqual(quote1.pincode, '560001');
  assert.strictEqual(quote1.gstin, '29AAAAA0000A1Z5');
  pass('Standard shipping under ₹3,000: Shipping ₹150, 18% GST ₹538.20, Grand Total ₹3,528.20');

  // Test B: Express Shipping (Shipping ₹350)
  // Taxable: 2840 + 350 = 3190. GST 18%: 574.20. Grand Total: 3764.20
  const quoteRes2 = await fetch(`${API_URL}/api/v1/checkout/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reauthCookie },
    body: JSON.stringify({
      shippingMethod: 'express',
      pincode: '560001',
    }),
  });
  assert.strictEqual(quoteRes2.status, 200);
  const quote2 = await quoteRes2.json();
  assert.strictEqual(quote2.shippingFee, 350);
  assert.strictEqual(quote2.gstAmount, 574.2);
  assert.strictEqual(quote2.grandTotal, 3764.2);
  pass('Express shipping: Shipping ₹350, 18% GST ₹574.20, Grand Total ₹3,764.20');

  // Test C: Free Shipping for Orders >= ₹3,000
  // Add 1,000 standard cards (₹1,300) -> Subtotal becomes 2840 + 1300 = 4140
  const addRes3 = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reauthCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'standard' },
      artworkFileId,
    }),
  });
  assert.strictEqual(addRes3.status, 201);
  const quoteRes3 = await fetch(`${API_URL}/api/v1/checkout/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reauthCookie },
    body: JSON.stringify({
      shippingMethod: 'standard',
      pincode: '560001',
    }),
  });
  assert.strictEqual(quoteRes3.status, 200);
  const quote3 = await quoteRes3.json();
  assert.strictEqual(quote3.subtotal, 4140);
  assert.strictEqual(quote3.shippingFee, 0, 'Shipping must be ₹0 when subtotal >= ₹3,000');
  assert.strictEqual(quote3.isFreeShipping, true);
  // Taxable: 4140. GST 18%: 745.20. Grand Total: 4885.20
  assert.strictEqual(quote3.gstAmount, 745.2);
  assert.strictEqual(quote3.grandTotal, 4885.2);
  pass('Orders >= ₹3,000 qualify for FREE standard shipping (₹0 shipping, ₹745.20 GST, ₹4,885.20 Total)');

  // 7. Test Validation Constraints
  console.log('\n7. Testing Pincode & GSTIN Validation Rules...');
  // Invalid PIN code (5 digits)
  const invPinRes = await fetch(`${API_URL}/api/v1/checkout/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reauthCookie },
    body: JSON.stringify({
      shippingMethod: 'standard',
      pincode: '56001', // Invalid
    }),
  });
  assert.strictEqual(invPinRes.status, 400);
  pass('Rejects invalid 5-digit PIN code with HTTP 400');

  // Invalid GSTIN format
  const invGstinRes = await fetch(`${API_URL}/api/v1/checkout/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reauthCookie },
    body: JSON.stringify({
      shippingMethod: 'standard',
      pincode: '560001',
      gstin: 'NOT_A_GSTIN',
    }),
  });
  assert.strictEqual(invGstinRes.status, 400);
  pass('Rejects invalid GSTIN with HTTP 400');

  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 3 STEP 3 TESTS: ${passed} PASSED, 0 FAILED`);
  console.log('================================================================================');
}

runStep3Tests().catch((err) => {
  console.error('Fatal Step 3 test error:', err);
  process.exit(1);
});
