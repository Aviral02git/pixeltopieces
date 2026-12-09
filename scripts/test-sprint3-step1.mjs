import { execSync } from 'child_process';

const API_BASE = 'http://localhost:13000';

async function testSprint3Step1() {
  console.log('================================================================================');
  console.log('=== SPRINT 3 STEP 1: CART INFRASTRUCTURE & DATA MODEL TEST SUITE ===');
  console.log('================================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  // 1. Initial Guest Session & Empty Cart
  console.log('1. Initializing Guest Session & Retrieving Empty Cart (GET /api/v1/cart)...');
  const initRes = await fetch(`${API_BASE}/api/v1/cart`);
  const initData = await initRes.json();
  const rawCookieHeader = initRes.headers.get('set-cookie') || '';
  const guestCookie = rawCookieHeader.split(';')[0];

  assert(initRes.status === 200, `GET /cart returns HTTP 200 OK (received ${initRes.status})`);
  assert(Array.isArray(initData.items) && initData.items.length === 0, 'Cart items initialized to empty array []');
  assert(initData.subtotal === 0, 'Initial cart subtotal is 0');
  assert(initData.itemCount === 0, 'Initial cart itemCount is 0');
  assert(Boolean(guestCookie), `Guest session cookie issued (${guestCookie.split('=')[0]})`);

  // 2. Upload Genuine Artwork File to MinIO
  console.log('\n2. Uploading Genuine Artwork Proof to MinIO (POST /api/v1/uploads)...');
  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82
  ]);

  const uploadFormData = new FormData();
  uploadFormData.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'cart_test_artwork.png');

  const uploadRes = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: uploadFormData,
  });
  const uploadData = await uploadRes.json();
  const artworkFileId = uploadData.fileId;
  assert(uploadRes.status === 200 && Boolean(artworkFileId), `Artwork stored in MinIO with object key: "${artworkFileId}"`);

  // 3. Reject Missing or Invalid Artwork
  console.log('\n3. Testing Rejection of Non-Existent Artwork (POST /api/v1/cart/items)...');
  const fakeArtworkRes = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'standard' },
      artworkFileId: 'non-existent-file-id.png',
    }),
  });
  assert(fakeArtworkRes.status === 400, `Rejects fake artwork with HTTP 400 (received ${fakeArtworkRes.status})`);

  // 4. Reject Invalid Quantity Rules (< 1000 or non-multiple of 1000)
  console.log('\n4. Testing Rejection of Invalid Quantities (POST /api/v1/cart/items)...');
  const lowQtyRes = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 500,
      options: { shape: 'standard' },
      artworkFileId,
    }),
  });
  assert(lowQtyRes.status === 400, `Rejects quantity < 1000 with HTTP 400 (received ${lowQtyRes.status})`);

  const oddQtyRes = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1500,
      options: { shape: 'standard' },
      artworkFileId,
    }),
  });
  assert(oddQtyRes.status === 400, `Rejects non-multiple of 1000 (1,500) with HTTP 400 (received ${oddQtyRes.status})`);

  // 5. Add First Line Item (Standard Visiting Cards: 1,000 @ ₹1.30 = ₹1,300)
  console.log('\n5. Adding First Line Item: 1,000 Standard Cards (POST /api/v1/cart/items)...');
  const addItem1Res = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'standard' },
      artworkFileId,
    }),
  });
  const addItem1Data = await addItem1Res.json();
  assert(addItem1Res.status === 201, `Item 1 added with HTTP 201 Created (received ${addItem1Res.status})`);
  assert(addItem1Data.items.length === 1, 'Cart contains 1 item');
  assert(addItem1Data.items[0].unitPrice === 1.30, `Item 1 unitPrice calculated by server: ₹${addItem1Data.items[0].unitPrice} (expected 1.30)`);
  assert(addItem1Data.items[0].total === 1300, `Item 1 total calculated by server: ₹${addItem1Data.items[0].total} (expected 1300)`);
  assert(addItem1Data.subtotal === 1300, `Cart subtotal is ₹${addItem1Data.subtotal}`);
  assert(addItem1Data.itemCount === 1000, `Cart itemCount is ${addItem1Data.itemCount}`);

  const item1Id = addItem1Data.items[0].id;

  // 6. Add Second Line Item (Rounded Visiting Cards: 1,000 @ ₹1.60 = ₹1,600)
  console.log('\n6. Adding Second Line Item: 1,000 Rounded Cards (POST /api/v1/cart/items)...');
  const addItem2Res = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'rounded' },
      artworkFileId,
    }),
  });
  const addItem2Data = await addItem2Res.json();
  assert(addItem2Res.status === 201, `Item 2 added with HTTP 201 Created (received ${addItem2Res.status})`);
  assert(addItem2Data.items.length === 2, 'Cart contains 2 distinct items');
  assert(addItem2Data.subtotal === 2900, `Cart subtotal dynamically updated: ₹${addItem2Data.subtotal} (1300 + 1600 = 2900)`);
  assert(addItem2Data.itemCount === 2000, `Cart total units dynamically updated: ${addItem2Data.itemCount}`);

  const item2Id = addItem2Data.items.find(it => it.options.shape === 'rounded')?.id;

  // 7. Update Item Quantity & Recalculate Price Matrix (PATCH /api/v1/cart/items/:itemId)
  console.log('\n7. Updating Item 2 Quantity from 1,000 to 2,000 (PATCH /api/v1/cart/items/:itemId)...');
  const patchRes = await fetch(`${API_BASE}/api/v1/cart/items/${item2Id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: guestCookie },
    body: JSON.stringify({ quantity: 2000 }),
  });
  const patchData = await patchRes.json();
  const updatedItem2 = patchData.items.find(it => it.id === item2Id);

  assert(patchRes.status === 200, `Item updated with HTTP 200 OK (received ${patchRes.status})`);
  assert(updatedItem2.quantity === 2000, 'Item 2 quantity updated to 2,000');
  assert(updatedItem2.unitPrice === 1.42, `Server recalculated unitPrice for 2,000 tier: ₹${updatedItem2.unitPrice} (expected 1.42)`);
  assert(updatedItem2.total === 2840, `Server recalculated total for 2,000 tier: ₹${updatedItem2.total} (expected 2840)`);
  assert(patchData.subtotal === 4140, `Cart subtotal recalculated: ₹${patchData.subtotal} (1300 + 2840 = 4140)`);
  assert(patchData.itemCount === 3000, `Cart itemCount recalculated: ${patchData.itemCount} (1000 + 2000 = 3000)`);

  // 8. Retrieve Persistent Cart (GET /api/v1/cart)
  console.log('\n8. Retrieving Persistent Cart State (GET /api/v1/cart)...');
  const getCartRes = await fetch(`${API_BASE}/api/v1/cart`, {
    headers: { Cookie: guestCookie },
  });
  const getCartData = await getCartRes.json();
  assert(getCartRes.status === 200, `GET /cart returns HTTP 200 OK`);
  assert(getCartData.items.length === 2, 'Retrieved cart maintains 2 line items');
  assert(getCartData.subtotal === 4140, 'Retrieved cart subtotal matches ₹4,140');

  // 9. Verify Redis Storage Key & 7-Day Sliding TTL
  console.log('\n9. Verifying Redis Storage Key & 7-Day Sliding TTL...');
  try {
    const redisKeysOutput = execSync(
      `docker compose -f E:\\pxp\\docker-compose.yml exec redis redis-cli keys "cart:*"`,
      { encoding: 'utf8' }
    ).trim();
    assert(redisKeysOutput.includes('cart:'), `Redis contains cart key matching pattern "cart:*" (${redisKeysOutput.split('\n')[0]})`);

    const cartKey = redisKeysOutput.split('\r\n')[0].split('\n')[0].trim();
    const ttlOutput = execSync(
      `docker compose -f E:\\pxp\\docker-compose.yml exec redis redis-cli ttl "${cartKey}"`,
      { encoding: 'utf8' }
    ).trim();
    const ttlSeconds = parseInt(ttlOutput, 10);
    assert(ttlSeconds > 600000 && ttlSeconds <= 604800, `Redis sliding TTL is ~7 days (${ttlSeconds}s remaining, max 604,800s)`);
  } catch (err) {
    assert(false, `Redis check failed: ${err.message}`);
  }

  // 10. Remove Single Line Item (DELETE /api/v1/cart/items/:itemId)
  console.log('\n10. Removing Single Line Item (DELETE /api/v1/cart/items/:itemId)...');
  const deleteItemRes = await fetch(`${API_BASE}/api/v1/cart/items/${item1Id}`, {
    method: 'DELETE',
    headers: { Cookie: guestCookie },
  });
  const deleteItemData = await deleteItemRes.json();
  assert(deleteItemRes.status === 200, `Item removed with HTTP 200 OK (received ${deleteItemRes.status})`);
  assert(deleteItemData.items.length === 1, 'Cart now contains 1 item');
  assert(deleteItemData.items[0].id === item2Id, 'Remaining item is Item 2');
  assert(deleteItemData.subtotal === 2840, `Subtotal updated to ₹${deleteItemData.subtotal}`);
  assert(deleteItemData.itemCount === 2000, `ItemCount updated to ${deleteItemData.itemCount}`);

  // 11. Clear Entire Cart (DELETE /api/v1/cart)
  console.log('\n11. Clearing Entire Cart (DELETE /api/v1/cart)...');
  const clearCartRes = await fetch(`${API_BASE}/api/v1/cart`, {
    method: 'DELETE',
    headers: { Cookie: guestCookie },
  });
  const clearCartData = await clearCartRes.json();
  assert(clearCartRes.status === 200, `Cart cleared with HTTP 200 OK (received ${clearCartRes.status})`);
  assert(clearCartData.items.length === 0, 'Cart items array is empty []');
  assert(clearCartData.subtotal === 0, 'Cart subtotal reset to 0');
  assert(clearCartData.itemCount === 0, 'Cart itemCount reset to 0');

  // 12. Authenticated Customer Cart Keying Strategy
  console.log('\n12. Testing Authenticated Customer Cart Keying Strategy...');
  const authEmail = `cart_user_${Date.now()}@pixeltopieces.local`;
  const signupRes = await fetch(`${API_BASE}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: authEmail, password: 'Password123!', name: 'Cart Tester' }),
  });
  const signupData = await signupRes.json();
  const authCookie = (signupRes.headers.get('set-cookie') || '').split(';')[0];
  const customerId = signupData.id;

  const authAddRes = await fetch(`${API_BASE}/api/v1/cart/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: authCookie },
    body: JSON.stringify({
      productId: 'visiting-cards',
      quantity: 1000,
      options: { shape: 'square' },
      artworkFileId,
    }),
  });
  const authAddData = await authAddRes.json();
  assert(authAddRes.status === 201, `Authenticated item added with HTTP 201 Created (received ${authAddRes.status})`);

  try {
    const customerKeyCheck = execSync(
      `docker compose -f E:\\pxp\\docker-compose.yml exec redis redis-cli exists "cart:${customerId}"`,
      { encoding: 'utf8' }
    ).trim();
    assert(customerKeyCheck === '1', `Redis key for authenticated customer is keyed by customerId: "cart:${customerId}"`);
  } catch (err) {
    assert(false, `Authenticated cart key check failed: ${err.message}`);
  }

  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 3 STEP 1 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

testSprint3Step1().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
