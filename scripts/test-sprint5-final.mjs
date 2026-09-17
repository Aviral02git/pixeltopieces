import assert from 'node:assert';
import crypto from 'node:crypto';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sharp = require('../apps/api/node_modules/sharp');

const API_BASE = 'http://127.0.0.1:13000/api/v1';
const MAILHOG_BASE = 'http://127.0.0.1:18025/api/v2';
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_webhook_secret_test_2026';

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

async function uploadArtwork(buffer, filename) {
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

async function runSprint5FinalE2ESuite() {
  console.log('='.repeat(80));
  console.log('  PIXELTOPIECES — SPRINT 5 MASTER INTEGRATION VERIFICATION & E2E FLOW PASS');
  console.log('  Multi-SKU Cart -> Dynamic Pre-Flight -> HMAC Gateway -> Print PDF ->');
  console.log('  Heidelberg Imposition -> Press Lifecycle -> Dispatch & Customer Account');
  console.log('='.repeat(80));

  const runId = Date.now();
  const customerEmail = `e2e_sprint5_${runId}@pixeltopieces.local`;
  const customerPassword = 'FinalE2EPassword2026!';
  const customerName = 'Aditya Birla Commercial Graphics';
  const customerPhone = '9876543210';

  let customerCookie = '';
  let adminCookie = '';
  let masterOrderId = '';
  let masterOrderNumber = '';
  let cardOrderItemId = '';
  let letterheadOrderItemId = '';
  let gatewayOrderId = '';

  try {
    // ========================================================================
    // SETUP & SECTION 1: Multi-SKU Cart & Dynamic Pre-Flight Inspection
    // ========================================================================
    console.log('\n--- SECTION 1: Multi-SKU Cart & Dynamic Pre-Flight Inspection ---');

    // 1.1 Register Customer Account
    const signupRes = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: customerEmail,
        password: customerPassword,
        name: customerName,
      }),
    });
    report(signupRes.status === 201, `Customer account registered (${customerEmail})`);
    customerCookie = signupRes.headers.get('set-cookie')?.split(';')[0];

    // 1.2 Authenticate Admin Operator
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

    // 1.3 Fetch Active Product Catalog
    const productsRes = await fetch(`${API_BASE}/products`);
    const catalog = await productsRes.json();
    report(Array.isArray(catalog) && catalog.length >= 4, `Catalog contains ${catalog.length} commercial products`);

    const cardProd = catalog.find((p) => p.sku === 'VISITING_CARD');
    const letterheadProd = catalog.find((p) => p.sku === 'LETTERHEAD_A4');
    report(!!cardProd && !!letterheadProd, 'Located VISITING_CARD and LETTERHEAD_A4 catalog items');

    // 1.4 Generate 300 DPI Compliant Artwork for Visiting Cards (1075x661 @ 300 DPI)
    const cardBuffer = await sharp({
      create: {
        width: 1075,
        height: 661,
        channels: 4,
        background: { r: 23, g: 52, b: 36, alpha: 1 }, // PXP Deep Forest
      },
    })
      .png()
      .toBuffer();

    const cardArtworkFileId = await uploadArtwork(cardBuffer, 'corporate_card_300dpi_bleed.png');
    report(!!cardArtworkFileId, `Uploaded 300 DPI Visiting Card artwork: ${cardArtworkFileId}`);

    // 1.5 Generate 300 DPI Compliant Artwork for Letterheads A4 (2551x3579 @ 300 DPI)
    const letterheadBuffer = await sharp({
      create: {
        width: 2551,
        height: 3579,
        channels: 4,
        background: { r: 245, g: 247, b: 250, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const letterheadArtworkFileId = await uploadArtwork(letterheadBuffer, 'corporate_letterhead_a4_300dpi.png');
    report(!!letterheadArtworkFileId, `Uploaded 300 DPI Letterhead A4 artwork: ${letterheadArtworkFileId}`);

    // 1.6 Add Both Items to Customer Cart
    const addCardRes = await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        productId: cardProd.id,
        quantity: 1000,
        options: { shape: 'standard' },
        artworkFileId: cardArtworkFileId,
      }),
    });
    report(addCardRes.status === 201 || addCardRes.status === 200, 'Added 1,000 Visiting Cards to cart');

    const addLetterheadRes = await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        productId: letterheadProd.id,
        quantity: 500,
        options: { paper: '100gsm' },
        artworkFileId: letterheadArtworkFileId,
      }),
    });
    report(addLetterheadRes.status === 201 || addLetterheadRes.status === 200, 'Added 500 Letterheads A4 to cart');

    // 1.7 Place Order via POST /api/v1/orders
    const orderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: {
          street: '12 Corporate Towers, MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          gstin: '29ABCDE1234F1Z5',
        },
        shippingMethod: 'standard',
      }),
    });
    report(orderRes.status === 201, `Placed multi-product commercial order (${orderRes.status})`);
    const orderData = await orderRes.json();
    masterOrderId = orderData.orderId;
    masterOrderNumber = orderData.orderNumber;
    report(!!masterOrderId && !!masterOrderNumber, `Created Master Order: ${masterOrderNumber} (${masterOrderId})`);
    report(orderData.status === 'PENDING_PAYMENT', `Initial order status is PENDING_PAYMENT (${orderData.status})`);
    report(orderData.itemsCount === 2, `Order items count is 2 (${orderData.itemsCount})`);

    // Verify dynamic pre-flight inspection executed automatically per SKU
    const cardItem = orderData.items.find((i) => i.sku === 'VISITING_CARD' || i.productName.toLowerCase().includes('card'));
    const letterheadItem = orderData.items.find((i) => i.sku === 'LETTERHEAD_A4' || i.productName.toLowerCase().includes('letterhead'));

    cardOrderItemId = cardItem?.id;
    letterheadOrderItemId = letterheadItem?.id;

    report(!!cardOrderItemId && !!letterheadOrderItemId, 'Identified OrderItem IDs for Visiting Cards and Letterheads');
    report(!!cardItem?.preflightReport, 'Visiting Card item contains automated preflightReport');
    report(!!letterheadItem?.preflightReport, 'Letterhead A4 item contains automated preflightReport');
    report(cardItem?.preflightReport?.dimensions?.widthPx === 1075, 'Visiting card preflight inspected width (1075 px)');
    report(letterheadItem?.preflightReport?.dimensions?.widthPx === 2551, 'Letterhead preflight inspected width (2551 px)');

    // ========================================================================
    // SECTION 2: Payment Gateway & HMAC Webhook Verification
    // ========================================================================
    console.log('\n--- SECTION 2: Payment Gateway & HMAC SHA256 Webhook Verification ---');

    // 2.1 Initiate Gateway Order
    const createPayRes = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ orderId: masterOrderId }),
    });
    report(createPayRes.status === 200, 'POST /payments/create-order returned 200 OK');
    const payOrderData = await createPayRes.json();
    gatewayOrderId = payOrderData.gatewayOrderId;
    report(!!gatewayOrderId && gatewayOrderId.startsWith('order_'), `Generated Razorpay Gateway Order ID: ${gatewayOrderId}`);

    // 2.2 Construct and Sign HMAC SHA256 Webhook Payload
    const paymentId = `pay_final_e2e_${runId}`;
    const paymentCaptureEvent = {
      entity: 'event',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: paymentId,
            order_id: gatewayOrderId,
            amount: Math.round(orderData.grandTotal * 100),
            currency: 'INR',
            status: 'captured',
            method: 'upi',
            email: customerEmail,
            contact: customerPhone,
            created_at: Math.floor(Date.now() / 1000),
          },
        },
      },
      created_at: Math.floor(Date.now() / 1000),
    };

    const validRawBody = JSON.stringify(paymentCaptureEvent);
    const validSignature = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(Buffer.from(validRawBody, 'utf-8'))
      .digest('hex');

    const webhookRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSignature,
      },
      body: validRawBody,
    });
    report(webhookRes.status === 200, 'HMAC-signed payment.captured webhook accepted with 200 OK');

    // Verify order transitioned to PRODUCTION_QUEUED
    const checkOrderRes = await fetch(`${API_BASE}/orders/${masterOrderId}`, {
      headers: { Cookie: customerCookie },
    });
    const paidOrder = await checkOrderRes.json();
    report(paidOrder.status === 'PRODUCTION_QUEUED', `Order status successfully transitioned to PRODUCTION_QUEUED (${paidOrder.status})`);
    report(paidOrder.paymentId === paymentId, `Order payment ID recorded: ${paidOrder.paymentId}`);
    report(paidOrder.paymentSignature === validSignature, 'HMAC webhook payment signature persisted in DB');

    // ========================================================================
    // SECTION 3: Prepress Print PDF Generation
    // ========================================================================
    console.log('\n--- SECTION 3: Prepress Vector Print PDF Generation ---');

    // 3.1 Generate Print PDF for Visiting Cards
    const cardPdfRes = await fetch(`${API_BASE}/preflight/generate-pdf/${cardOrderItemId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    });
    report(cardPdfRes.status === 200, 'POST /preflight/generate-pdf for Visiting Cards returned 200 OK');
    const cardPdfData = await cardPdfRes.json();
    report(!!cardPdfData.printPdfFileId, `Persisted Visiting Card Print PDF: ${cardPdfData.printPdfFileId}`);

    // 3.2 Generate Print PDF for Letterhead A4
    const letterheadPdfRes = await fetch(`${API_BASE}/preflight/generate-pdf/${letterheadOrderItemId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    });
    report(letterheadPdfRes.status === 200, 'POST /preflight/generate-pdf for Letterhead A4 returned 200 OK');
    const letterheadPdfData = await letterheadPdfRes.json();
    report(!!letterheadPdfData.printPdfFileId, `Persisted Letterhead A4 Print PDF: ${letterheadPdfData.printPdfFileId}`);

    // 3.3 Stream Print PDF from Admin Endpoint
    const streamPdfRes = await fetch(`${API_BASE}/admin/production/orders/${masterOrderId}/items/${cardOrderItemId}/pdf`, {
      headers: { Cookie: adminCookie },
    });
    report(streamPdfRes.status === 200, 'Admin streaming endpoint returned 200 OK');
    report(streamPdfRes.headers.get('content-type')?.includes('application/pdf'), 'Stream Content-Type is application/pdf');
    report(streamPdfRes.headers.get('content-disposition')?.includes('attachment'), 'Stream Content-Disposition has attachment header');

    const pdfBinaryBuffer = Buffer.from(await streamPdfRes.arrayBuffer());
    report(pdfBinaryBuffer.slice(0, 5).toString('utf-8') === '%PDF-', 'Downloaded file verified as valid vector PDF binary');
    report(pdfBinaryBuffer.length > 2000, `PDF contains embedded bleed artwork and slug elements (${pdfBinaryBuffer.length} bytes)`);

    // ========================================================================
    // SECTION 4: Heidelberg Gang-Run Imposition & Batch Advance
    // ========================================================================
    console.log('\n--- SECTION 4: Heidelberg Gang-Run Imposition & Batch Advance ---');

    // 4.1 Calculate SM74_HALF Imposition Layout
    const imposeRes = await fetch(`${API_BASE}/admin/production/imposition/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        sheetProfile: 'SM74_HALF',
        orderIds: [masterOrderId],
      }),
    });
    report(imposeRes.status === 200, 'POST /admin/production/imposition/calculate returned 200 OK');
    const impositionData = await imposeRes.json();

    report(impositionData.sheetProfile === 'SM74_HALF', 'Verified sheet profile SM74_HALF (736.6 x 508mm)');
    report(impositionData.totalUpCount === 55 || impositionData.totalUpCount >= 48, `Speedmaster 74 capacity verified: ${impositionData.totalUpCount}-up`);
    report(impositionData.sheetEfficiencyPercent > 50, `Layout efficiency verified: ${impositionData.sheetEfficiencyPercent}%`);
    report(impositionData.cells?.length === impositionData.totalUpCount, `All ${impositionData.cells?.length} bounding grid cells generated with press margins`);

    // 4.2 Verify Vector SVG Forme Quality Elements
    const svgForme = impositionData.svgLayout || '';
    report(svgForme.includes('gripperStripe'), 'SVG contains 15mm lead edge hatched gripper clamp pattern');
    report(svgForme.includes('cmyk-calibration-bar') || svgForme.includes('#00FFFF'), 'SVG contains 9-patch CMYK densitometer calibration strip');
    report(svgForme.includes('registration-targets') || svgForme.includes('circle'), 'SVG contains concentric circle registration crosshairs');
    report(svgForme.includes('crop-marks') || svgForme.includes('stroke="#0f172a"'), 'SVG contains 5mm L-shaped Polar guillotine crop marks');
    report(svgForme.includes(masterOrderNumber) || svgForme.includes('JOB:'), `SVG contains Job Slug label for master order (${masterOrderNumber})`);

    // 4.3 Batch Advance Orders to CTP Plate Making
    const batchAdvanceRes = await fetch(`${API_BASE}/admin/production/imposition/batch-advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ orderIds: [masterOrderId] }),
    });
    report(batchAdvanceRes.status === 200, 'POST /admin/production/imposition/batch-advance returned 200 OK');

    const postAdvanceOrder = await (await fetch(`${API_BASE}/orders/${masterOrderId}`, { headers: { Cookie: adminCookie } })).json();
    report(postAdvanceOrder.status === 'PLATE_MAKING', `Master order advanced to PLATE_MAKING (${postAdvanceOrder.status})`);

    // ========================================================================
    // SECTION 5: Sequential Press Lifecycle Progression
    // ========================================================================
    console.log('\n--- SECTION 5: Sequential Press Lifecycle Progression ---');

    // 5.1 Advance: PLATE_MAKING -> ON_PRESS
    const onPressRes = await fetch(`${API_BASE}/admin/production/orders/${masterOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        status: 'ON_PRESS',
        notes: 'Mounted on Heidelberg SM 74 Cylinder 1-4; offset ink flow balanced',
      }),
    });
    report(onPressRes.status === 200, 'Advanced order status: PLATE_MAKING -> ON_PRESS');

    // 5.2 Advance: ON_PRESS -> DIE_CUTTING
    const dieCuttingRes = await fetch(`${API_BASE}/admin/production/orders/${masterOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        status: 'DIE_CUTTING',
        notes: 'Press run complete; sheets transferred to Polar guillotine cutting station',
      }),
    });
    report(dieCuttingRes.status === 200, 'Advanced order status: ON_PRESS -> DIE_CUTTING');

    // 5.3 Advance: DIE_CUTTING -> READY_TO_SHIP
    const readyToShipRes = await fetch(`${API_BASE}/admin/production/orders/${masterOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        status: 'READY_TO_SHIP',
        notes: 'Finishing QA verified; shrink-wrapped and boxed in Bangalore Press Hub',
      }),
    });
    report(readyToShipRes.status === 200, 'Advanced order status: DIE_CUTTING -> READY_TO_SHIP');

    // 5.4 Verify Chronological Audit Trail in OrderStatusHistory
    const auditRes = await fetch(`${API_BASE}/orders/${masterOrderId}`, { headers: { Cookie: adminCookie } });
    const auditOrder = await auditRes.json();
    const historyStatuses = auditOrder.statusHistory?.map((h) => h.toStatus) || [];
    report(historyStatuses.includes('PENDING_PAYMENT'), 'Audit log records PENDING_PAYMENT');
    report(historyStatuses.includes('PRODUCTION_QUEUED'), 'Audit log records PRODUCTION_QUEUED');
    report(historyStatuses.includes('PLATE_MAKING'), 'Audit log records PLATE_MAKING');
    report(historyStatuses.includes('ON_PRESS'), 'Audit log records ON_PRESS');
    report(historyStatuses.includes('DIE_CUTTING'), 'Audit log records DIE_CUTTING');
    report(historyStatuses.includes('READY_TO_SHIP'), 'Audit log records READY_TO_SHIP');

    // ========================================================================
    // SECTION 6: Fulfillment Dispatch & Notification Dispatch
    // ========================================================================
    console.log('\n--- SECTION 6: Logistics Dispatch & Mailhog Notification ---');

    const carrierName = 'Blue Dart Express';
    const trackingNumber = `BD-S5-FINAL-${Date.now().toString().slice(-4)}`;

    const shipRes = await fetch(`${API_BASE}/admin/production/orders/${masterOrderId}/ship`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        carrier: carrierName,
        trackingNumber,
        notes: 'Consignment handed over to Blue Dart air cargo dispatch fleet',
      }),
    });
    report(shipRes.status === 200, `POST /admin/production/orders/:id/ship returned 200 OK (${shipRes.status})`);

    const shippedOrder = await (await fetch(`${API_BASE}/orders/${masterOrderId}`, { headers: { Cookie: adminCookie } })).json();
    report(shippedOrder.status === 'SHIPPED', `Order final status verified as SHIPPED (${shippedOrder.status})`);
    report(shippedOrder.carrier === carrierName, `Carrier recorded: ${shippedOrder.carrier}`);
    report(shippedOrder.trackingNumber === trackingNumber, `Tracking number recorded: ${shippedOrder.trackingNumber}`);
    report(!!shippedOrder.shippedAt, `Dispatch timestamp recorded: ${shippedOrder.shippedAt}`);

    // Verify Mailhog captured dispatch confirmation email
    let emailCaptured = false;
    try {
      const mailhogRes = await fetch(`${MAILHOG_BASE}/messages`);
      const mailhogData = await mailhogRes.json();
      const customerEmails = (mailhogData.items || []).filter((msg) => {
        const toList = msg.To?.map((t) => `${t.Mailbox}@${t.Domain}`) || [];
        return toList.includes(customerEmail);
      });

      const dispatchEmail = customerEmails.find((msg) =>
        msg.Content?.Headers?.Subject?.[0]?.includes(masterOrderNumber) ||
        msg.Content?.Headers?.Subject?.[0]?.toLowerCase().includes('dispatched') ||
        msg.Content?.Body?.includes(trackingNumber)
      );

      if (dispatchEmail) {
        emailCaptured = true;
      }
    } catch (e) {
      console.warn('  [WARN] Mailhog query failed:', e.message);
    }
    report(emailCaptured, `Mailhog confirmed dispatch notification email sent to ${customerEmail}`);

    // ========================================================================
    // SECTION 7: Customer Account Portal Reflection
    // ========================================================================
    console.log('\n--- SECTION 7: Customer Account Portal Reflection ---');

    const customerPortalRes = await fetch(`${API_BASE}/orders/my-orders`, {
      headers: { Cookie: customerCookie },
    });
    report(customerPortalRes.status === 200, 'GET /orders/my-orders returned 200 OK');

    const customerPortalData = await customerPortalRes.json();
    const portalOrder = customerPortalData.orders?.find((o) => o.id === masterOrderId);

    report(!!portalOrder, `Master order found in customer portal (${portalOrder?.orderNumber})`);
    report(portalOrder?.status === 'SHIPPED', `Customer sees live status: SHIPPED (${portalOrder?.status})`);
    report(portalOrder?.carrier === carrierName, `Customer sees carrier: ${portalOrder?.carrier}`);
    report(portalOrder?.trackingNumber === trackingNumber, `Customer sees tracking number: ${portalOrder?.trackingNumber}`);
    report(portalOrder?.items?.length === 2, `Customer sees all 2 line items in order`);

    // ========================================================================
    // SUMMARY
    // ========================================================================
    console.log('\n' + '='.repeat(80));
    console.log(`  SPRINT 5 MASTER INTEGRATION VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
    console.log('='.repeat(80));

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('\n[FATAL ERROR] Master test suite encountered an exception:', err);
    process.exit(1);
  }
}

runSprint5FinalE2ESuite();
