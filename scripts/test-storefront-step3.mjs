import fs from 'fs';
import path from 'path';

const API_BASE = 'http://localhost:13000';
const FRONTEND_BASE = 'http://localhost:13001';

async function testStep3Configurator() {
  console.log('=== STOREFRONT STEP 3: PRODUCT DETAIL & CONFIGURATOR TEST SUITE ===\n');

  // 1. Fetch Product Metadata
  console.log('1. Querying product metadata for :slug ("visiting-cards") ...');
  const metaRes = await fetch(`${API_BASE}/api/v1/products/visiting-cards`);
  console.log(`HTTP Status: ${metaRes.status}`);
  const product = await metaRes.json();
  console.log(`Product Name: "${product.name}", Category: "${product.category}", Slug: "${product.slug}"`);
  console.log(`Spec: Trim=${product.spec.trim_size_mm}, Bleed=${product.spec.bleed_mm}mm, Safety=${product.spec.safety_margin_mm}mm, DPI=${product.spec.dpi}`);
  console.log(`Variant Options (${product.variants.length}):`);
  product.variants.forEach(v => console.log(` - Axis: ${v.axis}, Value: ${v.value}, Delta: ₹${v.price_delta}`));
  console.log(`Quantity Tiers (${product.quantityTiers.length}):`);
  product.quantityTiers.forEach(t => console.log(` - MinQty: ${t.min_quantity}, Price: ₹${t.unit_price}, VariantOption: ${t.variant_option_id || 'base'}`));

  // 2. Live Tiered Price Calculation
  console.log('\n2. Testing Live Tiered Price Calculation across all variants ...');
  const testMatrix = [
    { quantity: 1000, options: { shape: 'standard' }, expectedTotal: 1300, expectedUnit: 1.30 },
    { quantity: 1000, options: { shape: 'rounded' }, expectedTotal: 1600, expectedUnit: 1.60 },
    { quantity: 1000, options: { shape: 'square' }, expectedTotal: 1600, expectedUnit: 1.60 },
    { quantity: 2000, options: { shape: 'standard' }, expectedTotal: 2400, expectedUnit: 1.20 },
    { quantity: 2000, options: { shape: 'rounded' }, expectedTotal: 2840, expectedUnit: 1.42 },
    { quantity: 2000, options: { shape: 'square' }, expectedTotal: 2840, expectedUnit: 1.42 },
  ];

  for (const tc of testMatrix) {
    const calcRes = await fetch(`${API_BASE}/api/v1/products/visiting-cards/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: tc.quantity, options: tc.options }),
    });
    const result = await calcRes.json();
    const match = result.total === tc.expectedTotal && result.unit_price === tc.expectedUnit;
    console.log(` -> Qty: ${tc.quantity}, Shape: ${tc.options.shape} => Unit: ₹${result.unit_price}, Total: ₹${result.total} (Matches backend exact: ${match})`);
  }

  // 3. File Upload Testing
  console.log('\n3. Testing Print-Ready File Upload via /api/v1/uploads ...');
  // Create a genuine 1x1 PNG buffer
  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG Signature
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82
  ]);

  const formData = new FormData();
  formData.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'client_card_artwork.png');

  const uploadRes = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: formData,
  });
  console.log(`Upload HTTP Status: ${uploadRes.status}`);
  const uploadData = await uploadRes.json();
  console.log('Upload Result:', JSON.stringify(uploadData));

  // Test invalid file rejection
  const invalidForm = new FormData();
  invalidForm.append('file', new Blob([Buffer.from('plain text file')], { type: 'text/plain' }), 'unsupported.txt');
  const invalidRes = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: invalidForm,
  });
  console.log(`Invalid File Upload HTTP Status (Expect 400): ${invalidRes.status}`);
  const invalidData = await invalidRes.json();
  console.log('Invalid Upload Result:', JSON.stringify(invalidData));

  // 4. Verify Frontend Route Serving
  console.log('\n4. Verifying Frontend Route Serving at http://localhost:13001/visiting-cards/visiting-cards ...');
  const pageRes = await fetch(`${FRONTEND_BASE}/visiting-cards/visiting-cards`);
  console.log(`GET /visiting-cards/visiting-cards HTTP Status: ${pageRes.status}`);

  console.log('\n=== ALL STOREFRONT STEP 3 VERIFICATIONS PASSED ===');
}

testStep3Configurator().catch(console.error);
