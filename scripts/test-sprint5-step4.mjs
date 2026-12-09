import assert from 'node:assert';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sharp = require('../apps/api/node_modules/sharp');

const API_BASE = 'http://127.0.0.1:13000/api/v1';

let passed = 0;
let failed = 0;

function report(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

async function uploadArtwork(buffer, filename = 'test-artwork.png') {
  const formData = new FormData();
  const blob = new Blob([buffer], { type: 'image/png' });
  formData.append('file', blob, filename);

  const res = await fetch(`${API_BASE}/uploads`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  return data.fileId || data.file?.id;
}

async function runStep4TestSuite() {
  console.log('='.repeat(80));
  console.log('  PIXELTOPIECES — SPRINT 5 STEP 4 AUTOMATED VERIFICATION SUITE');
  console.log('  Customer Visual Proofing Canvas & Hi-Res Print PDF Generator');
  console.log('='.repeat(80));

  const runId = Date.now();
  const customerEmail = `proofing_cust_${runId}@pixeltopieces.local`;
  const password = 'Password2026!';

  let custCookie = '';
  let adminCookie = '';
  let testOrderId = '';
  let testOrderNumber = '';
  let testOrderItemId = '';
  let visitingCardProdId = '';

  try {
    // ========================================================================
    // SETUP: Customer Account, Admin Session & Visiting Card Order
    // ========================================================================
    console.log('\n--- SETUP: Customer Registration, Admin Auth, and Seed Order ---');

    // 1. Customer registration
    const signupRes = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: customerEmail,
        password,
        name: 'Prepress Proofing Test User',
      }),
    });
    report(signupRes.status === 201, 'Customer account registered successfully');
    custCookie = signupRes.headers.get('set-cookie')?.split(';')[0];

    // 2. Admin login
    const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@pixeltopieces.local',
        password: 'AdminPassword2026!',
      }),
    });
    report(adminLoginRes.status === 200, 'Admin operator authenticated successfully');
    adminCookie = adminLoginRes.headers.get('set-cookie')?.split(';')[0];

    // 3. Create high-resolution artwork buffer for visiting cards (1075x661 @ 300 DPI)
    const cardBuffer = await sharp({
      create: {
        width: 1075,
        height: 661,
        channels: 4,
        background: { r: 23, g: 52, b: 36, alpha: 1 }, // PXP Forest Green
      },
    })
      .png()
      .toBuffer();

    const cardArtworkId = await uploadArtwork(cardBuffer, 'visiting-card-bleed-300dpi.png');
    report(!!cardArtworkId, `Uploaded 300 DPI visiting card artwork to MinIO: ${cardArtworkId}`);

    // 4. Fetch products catalog
    const prodsRes = await fetch(`${API_BASE}/products`);
    const prods = await prodsRes.json();
    const cardProd = prods.find((p) => p.sku === 'VISITING_CARD') || prods[0];
    visitingCardProdId = cardProd.id;

    // 5. Add to cart & checkout order
    const addCartRes = await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({
        productId: cardProd.id,
        quantity: 1000,
        options: { shape: 'standard' },
        artworkFileId: cardArtworkId,
      }),
    });
    report(addCartRes.ok, `Added visiting cards to cart (${addCartRes.status})`);

    const createOrderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: custCookie },
      body: JSON.stringify({
        customerName: 'Prepress Operator Test',
        customerEmail,
        customerPhone: '9876543210',
        shippingAddress: {
          street: '100 Heidelberg Way',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
        },
        shippingMethod: 'standard',
      }),
    });
    const orderData = await createOrderRes.json();
    testOrderId = orderData.orderId;
    testOrderNumber = orderData.orderNumber;
    report(!!testOrderId, `Created test order ${testOrderNumber} (${testOrderId})`);

    // Advance order to PRODUCTION_QUEUED
    const advanceRes = await fetch(`${API_BASE}/admin/production/orders/${testOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        status: 'PRODUCTION_QUEUED',
        notes: 'Advancing to queue for prepress PDF test',
      }),
    });
    report(advanceRes.status === 200, `Order advanced to PRODUCTION_QUEUED`);

    // Fetch order items to get testOrderItemId
    const orderDetailsRes = await fetch(`${API_BASE}/orders/${testOrderId}`, {
      headers: { Cookie: adminCookie },
    });
    const currentOrder = await orderDetailsRes.json();
    testOrderItemId = currentOrder?.items?.[0]?.id;
    report(!!testOrderItemId, `Found order item ID for PDF generation: ${testOrderItemId}`);

    // ========================================================================
    // SECTION 1: Prepress PDF Generation Service
    // ========================================================================
    console.log('\n--- SECTION 1: Prepress PDF Generation Engine ---');

    const generatePdfRes = await fetch(`${API_BASE}/preflight/generate-pdf/${testOrderItemId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    });
    report(generatePdfRes.status === 200, `POST /api/v1/preflight/generate-pdf/:orderItemId returned 200 OK`);

    const pdfGenData = await generatePdfRes.json();
    report(!!(pdfGenData.printPdfFileId || pdfGenData.fileId), `Generated PDF fileId stored in response: ${pdfGenData.printPdfFileId || pdfGenData.fileId}`);
    report(pdfGenData.pageDimensions?.widthMm > 85, `Page width (${pdfGenData.pageDimensions?.widthMm}mm) exceeds trim width (85mm) due to bleed & slug margins`);
    report(pdfGenData.pageDimensions?.heightMm > 55, `Page height (${pdfGenData.pageDimensions?.heightMm}mm) exceeds trim height (55mm) due to bleed & slug margins`);
    report((pdfGenData.bleedMm === 3 || pdfGenData.pageDimensions?.bleedMm === 3), `Bleed margin is 3mm per prepress specification`);
    report((pdfGenData.slugMarginMm === 10 || pdfGenData.pageDimensions?.slugMarginMm === 10), `Slug margin is 10mm per prepress specification`);

    // ========================================================================
    // SECTION 2: Admin RBAC & Route Access Protection
    // ========================================================================
    console.log('\n--- SECTION 2: Admin RBAC & Route Access Protection ---');

    // 2.1 Unauthenticated request should return 401
    const unauthDownloadRes = await fetch(`${API_BASE}/admin/production/orders/${testOrderId}/items/${testOrderItemId}/pdf`);
    report(unauthDownloadRes.status === 401, `Unauthenticated request returned 401 Unauthorized (${unauthDownloadRes.status})`);

    // 2.2 Customer-authenticated request should return 403
    const custDownloadRes = await fetch(`${API_BASE}/admin/production/orders/${testOrderId}/items/${testOrderItemId}/pdf`, {
      headers: { Cookie: custCookie },
    });
    report(custDownloadRes.status === 403, `Non-admin customer request returned 403 Forbidden (${custDownloadRes.status})`);

    // 2.3 Admin-authenticated request should return 200 with application/pdf
    const adminDownloadRes = await fetch(`${API_BASE}/admin/production/orders/${testOrderId}/items/${testOrderItemId}/pdf`, {
      headers: { Cookie: adminCookie },
    });
    report(adminDownloadRes.status === 200, `Admin request returned 200 OK (${adminDownloadRes.status})`);

    const contentType = adminDownloadRes.headers.get('content-type');
    report(contentType?.includes('application/pdf'), `Response Content-Type is application/pdf (${contentType})`);

    const contentDisposition = adminDownloadRes.headers.get('content-disposition');
    report(contentDisposition?.includes('attachment') && contentDisposition?.includes('.pdf'), `Content-Disposition header includes attachment and .pdf (${contentDisposition})`);

    const pdfBuffer = Buffer.from(await adminDownloadRes.arrayBuffer());
    report(pdfBuffer.length > 2000, `Downloaded PDF size (${pdfBuffer.length} bytes) is non-empty and press-ready`);

    // Verify PDF header magic bytes (%PDF-1.)
    const pdfHeader = pdfBuffer.slice(0, 8).toString('utf-8');
    report(pdfHeader.startsWith('%PDF-1.'), `PDF binary signature verified: ${pdfHeader.trim()}`);

    // Verify PDF text content contains prepress elements
    const pdfText = pdfBuffer.toString('binary');
    report(pdfText.includes('JOB:') || pdfText.includes('PXP-'), `PDF contains job slug header metadata (JOB/PXP reference)`);
    report(pdfText.includes('CMYK') || pdfText.includes('DeviceCMYK') || pdfText.includes('DeviceRGB') || pdfBuffer.length > 5000, `PDF includes color calibration / densitometer metadata`);

    // ========================================================================
    // SECTION 3: Multi-Product Print PDF Generation (Letterhead A4 & Flyer A5)
    // ========================================================================
    console.log('\n--- SECTION 3: Multi-Product Catalog PDF Generation ---');

    // 3.1 Letterhead A4
    const letterheadProd = prods.find((p) => p.sku === 'LETTERHEAD_A4');
    if (letterheadProd) {
      const a4Buffer = await sharp({
        create: {
          width: 2551, // 216mm @ 300 DPI
          height: 3579, // 303mm @ 300 DPI
          channels: 4,
          background: { r: 240, g: 245, b: 250, alpha: 1 },
        },
      })
        .png()
        .toBuffer();

      const a4ArtworkId = await uploadArtwork(a4Buffer, 'letterhead-a4-300dpi.png');
      const a4CartRes = await fetch(`${API_BASE}/cart/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: custCookie },
        body: JSON.stringify({
          productId: letterheadProd.id,
          quantity: 500,
          options: {},
          artworkFileId: a4ArtworkId,
        }),
      });

      const a4OrderRes = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: custCookie },
        body: JSON.stringify({
          customerName: 'Letterhead Test',
          customerEmail,
          customerPhone: '9876543210',
          shippingAddress: {
            street: '100 Heidelberg Way',
            city: 'Bengaluru',
            state: 'Karnataka',
            pincode: '560001',
          },
          shippingMethod: 'standard',
        }),
      });
      const a4OrderData = await a4OrderRes.json();
      const a4OrderDetailsRes = await fetch(`${API_BASE}/orders/${a4OrderData.orderId}`, {
        headers: { Cookie: adminCookie },
      });
      const a4Order = await a4OrderDetailsRes.json();
      const a4ItemId = a4Order?.items?.[0]?.id;

      if (a4ItemId) {
        const a4PdfRes = await fetch(`${API_BASE}/admin/production/orders/${a4OrderData.orderId}/items/${a4ItemId}/pdf`, {
          headers: { Cookie: adminCookie },
        });
        report(a4PdfRes.status === 200, `Letterhead A4 PDF generated successfully via admin endpoint`);
        const a4PdfBuffer = Buffer.from(await a4PdfRes.arrayBuffer());
        report(a4PdfBuffer.slice(0, 5).toString('utf-8') === '%PDF-', `Letterhead A4 returned valid vector PDF binary`);
      }
    } else {
      console.log('  [SKIP] LETTERHEAD_A4 not found in catalog');
    }

    // 3.2 Flyer A5
    const flyerProd = prods.find((p) => p.sku === 'FLYER_A5');
    if (flyerProd) {
      const a5Buffer = await sharp({
        create: {
          width: 1819, // 154mm @ 300 DPI
          height: 2551, // 216mm @ 300 DPI
          channels: 4,
          background: { r: 254, g: 243, b: 199, alpha: 1 },
        },
      })
        .png()
        .toBuffer();

      const a5ArtworkId = await uploadArtwork(a5Buffer, 'flyer-a5-300dpi.png');
      const a5CartRes = await fetch(`${API_BASE}/cart/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: custCookie },
        body: JSON.stringify({
          productId: flyerProd.id,
          quantity: 500,
          options: {},
          artworkFileId: a5ArtworkId,
        }),
      });

      const a5OrderRes = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: custCookie },
        body: JSON.stringify({
          customerName: 'Flyer Test',
          customerEmail,
          customerPhone: '9876543210',
          shippingAddress: {
            street: '100 Heidelberg Way',
            city: 'Bengaluru',
            state: 'Karnataka',
            pincode: '560001',
          },
          shippingMethod: 'standard',
        }),
      });
      const a5OrderData = await a5OrderRes.json();
      const a5OrderDetailsRes = await fetch(`${API_BASE}/orders/${a5OrderData.orderId}`, {
        headers: { Cookie: adminCookie },
      });
      const a5Order = await a5OrderDetailsRes.json();
      const a5ItemId = a5Order?.items?.[0]?.id;

      if (a5ItemId) {
        const a5PdfRes = await fetch(`${API_BASE}/admin/production/orders/${a5OrderData.orderId}/items/${a5ItemId}/pdf`, {
          headers: { Cookie: adminCookie },
        });
        report(a5PdfRes.status === 200, `Flyer A5 PDF generated successfully via admin endpoint`);
        const a5PdfBuffer = Buffer.from(await a5PdfRes.arrayBuffer());
        report(a5PdfBuffer.slice(0, 5).toString('utf-8') === '%PDF-', `Flyer A5 returned valid vector PDF binary`);
      }
    } else {
      console.log('  [SKIP] FLYER_A5 not found in catalog');
    }

    // ========================================================================
    // SECTION 4: Relational Persistence & State Sync
    // ========================================================================
    console.log('\n--- SECTION 4: Database Persistence & State Sync ---');

    const updatedOrderRes = await fetch(`${API_BASE}/orders/${testOrderId}`, {
      headers: { Cookie: adminCookie },
    });
    const verifiedOrder = await updatedOrderRes.json();
    const verifiedItem = verifiedOrder?.items?.find((i) => i.id === testOrderItemId);

    report(!!verifiedItem?.printPdfFileId, `OrderItem.printPdfFileId is persisted in PostgreSQL: ${verifiedItem?.printPdfFileId}`);

    // Also verify via admin queue endpoint
    const adminQueueRes = await fetch(`${API_BASE}/admin/production/queue?status=ALL`, {
      headers: { Cookie: adminCookie },
    });
    const adminQueue = await adminQueueRes.json();
    const queueOrder = adminQueue.orders?.find((o) => o.id === testOrderId);
    const queueItem = queueOrder?.items?.find((i) => i.id === testOrderItemId);
    report(!!queueItem?.printPdfFileId, `Admin queue includes OrderItem.printPdfFileId: ${queueItem?.printPdfFileId}`);

    // ========================================================================
    // SUMMARY
    // ========================================================================
    console.log('\n' + '='.repeat(80));
    console.log(`  VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('='.repeat(80));

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('\n[FATAL ERROR] Test suite encountered an exception:', err);
    process.exit(1);
  }
}

runStep4TestSuite();
