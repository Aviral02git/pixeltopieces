import assert from 'node:assert';

const WEB_URL = 'http://localhost:13001';
const API_URL = 'http://localhost:13000';

console.log('================================================================================');
console.log('=== SPRINT 3 STEP 2: CART FRONTEND & DRAWER VERIFICATION SUITE ===');
console.log('================================================================================\n');

async function runStep2Tests() {
  let passed = 0;
  function pass(msg) {
    console.log(`  ✓ PASS: ${msg}`);
    passed++;
  }

  // 1. Verify frontend index serves correctly
  console.log('1. Verifying Storefront Root Delivery (GET /)...');
  const homeRes = await fetch(`${WEB_URL}/`);
  assert.strictEqual(homeRes.status, 200, 'Frontend should respond with 200');
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes('<!doctype html>') || homeHtml.includes('<div id="root">'), 'HTML shell must load');
  pass('Frontend SPA HTML served with HTTP 200 OK');

  // 2. Verify dedicated /cart route delivery
  console.log('\n2. Verifying Dedicated /cart Route Delivery (GET /cart)...');
  const cartRouteRes = await fetch(`${WEB_URL}/cart`);
  assert.strictEqual(cartRouteRes.status, 200, 'Cart route should respond with 200');
  const cartRouteHtml = await cartRouteRes.text();
  assert.ok(cartRouteHtml.includes('id="root"'), 'SPA shell renders for /cart');
  pass('/cart route served cleanly via React Router SPA fallback');

  // 3. Verify visiting cards route delivery
  console.log('\n3. Verifying Product Detail Page Delivery (GET /visiting-cards)...');
  const pdpRes = await fetch(`${WEB_URL}/visiting-cards`);
  assert.strictEqual(pdpRes.status, 200, 'PDP route should respond with 200');
  pass('Visiting cards category/product route served with HTTP 200 OK');

  // 4. Test Backend Upload & File Preview Endpoint (GET /api/v1/uploads/:fileId)
  console.log('\n4. Verifying Artwork Upload & Preview Streaming (GET /api/v1/uploads/:fileId)...');
  const png1x1 = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const formData = new FormData();
  const blob = new Blob([png1x1], { type: 'image/png' });
  formData.append('file', blob, 'thumbnail_test_card.png');

  const uploadRes = await fetch(`${API_URL}/api/v1/uploads`, {
    method: 'POST',
    body: formData,
  });
  assert.strictEqual(uploadRes.status, 200, 'Upload should succeed');
  const uploadData = await uploadRes.json();
  assert.ok(uploadData.fileId, 'File ID returned');
  pass(`Uploaded artwork proof stored in MinIO: ${uploadData.fileId}`);

  // Test streaming preview back from /uploads/:fileId
  const previewRes = await fetch(`${API_URL}/api/v1/uploads/${uploadData.fileId}`);
  assert.strictEqual(previewRes.status, 200, 'Preview endpoint should return 200');
  assert.strictEqual(previewRes.headers.get('content-type'), 'image/png', 'Content-Type should match image/png');
  const previewBuffer = Buffer.from(await previewRes.arrayBuffer());
  assert.strictEqual(previewBuffer.length, png1x1.length, 'Streamed bytes should match uploaded bytes');
  pass('Artwork preview endpoint (GET /api/v1/uploads/:fileId) streamed exact image bytes');

  // 5. Test Full Cart Lifecycle with Cookie Persistence
  console.log('\n5. Verifying Cart Persistence Lifecycle for Storefront UI...');
  const initCartRes = await fetch(`${API_URL}/api/v1/cart`);
  assert.strictEqual(initCartRes.status, 200);
  const cookieHeader = initCartRes.headers.get('set-cookie');
  const sessionCookie = cookieHeader ? cookieHeader.split(';')[0] : '';
  assert.ok(sessionCookie.includes('pxp_session'), 'Session cookie issued');
  pass(`Session cookie issued: ${sessionCookie.split('=')[0]}`);

  // Add Item to Cart
  const addItemRes = await fetch(`${API_URL}/api/v1/cart/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': sessionCookie,
    },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId: uploadData.fileId,
    }),
  });
  assert.strictEqual(addItemRes.status, 201);
  const cartAfterAdd = await addItemRes.json();
  assert.strictEqual(cartAfterAdd.items.length, 1);
  assert.strictEqual(cartAfterAdd.items[0].quantity, 1000);
  assert.strictEqual(cartAfterAdd.items[0].unitPrice, 1.6);
  assert.strictEqual(cartAfterAdd.subtotal, 1600);
  pass('Item added to cart with authoritative server pricing (1,000 Rounded = ₹1,600)');

  // Step quantity +1,000 (calls PATCH /api/v1/cart/items/:itemId)
  const itemId = cartAfterAdd.items[0].id;
  const updateRes = await fetch(`${API_URL}/api/v1/cart/items/${itemId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': sessionCookie,
    },
    body: JSON.stringify({ quantity: 2000 }),
  });
  assert.strictEqual(updateRes.status, 200);
  const cartAfterUpdate = await updateRes.json();
  assert.strictEqual(cartAfterUpdate.items[0].quantity, 2000);
  assert.strictEqual(cartAfterUpdate.items[0].unitPrice, 1.42);
  assert.strictEqual(cartAfterUpdate.subtotal, 2840);
  pass('Quantity stepped to 2,000: Unit price recalculated to ₹1.42, Subtotal ₹2,840');

  // Verify GET /cart reflects updated totals
  const getCartRes = await fetch(`${API_URL}/api/v1/cart`, {
    headers: { 'Cookie': sessionCookie },
  });
  assert.strictEqual(getCartRes.status, 200);
  const persistedCart = await getCartRes.json();
  assert.strictEqual(persistedCart.subtotal, 2840);
  assert.strictEqual(persistedCart.itemCount, 2000);
  pass('GET /cart returns persisted 2,000 units and subtotal ₹2,840');

  // Delete item
  const delItemRes = await fetch(`${API_URL}/api/v1/cart/items/${itemId}`, {
    method: 'DELETE',
    headers: { 'Cookie': sessionCookie },
  });
  assert.strictEqual(delItemRes.status, 200);
  const cartAfterDel = await delItemRes.json();
  assert.strictEqual(cartAfterDel.items.length, 0);
  assert.strictEqual(cartAfterDel.subtotal, 0);
  pass('DELETE /cart/items/:itemId resets cart to 0 items and ₹0 subtotal');

  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 3 STEP 2 TESTS: ${passed} PASSED, 0 FAILED`);
  console.log('================================================================================');
}

runStep2Tests().catch((err) => {
  console.error('Fatal Step 2 test error:', err);
  process.exit(1);
});
