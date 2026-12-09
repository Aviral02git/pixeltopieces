import crypto from 'crypto';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sharp = require('../apps/api/node_modules/sharp');

const API_BASE = 'http://127.0.0.1:13000/api/v1';
const MAILHOG_API = 'http://127.0.0.1:18025/api/v2/messages';
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_webhook_secret_test_2026';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_key';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failed++;
  }
}

function computeHmacSha256(payload, secret) {
  const buf = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : payload;
  return crypto.createHmac('sha256', secret).update(buf).digest('hex');
}

async function uploadImageBuffer(buffer, filename) {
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

async function runTests() {
  console.log('='.repeat(80));
  console.log('  PIXELTOPIECES — SPRINT 5 STEP 2 AUTOMATED VERIFICATION SUITE');
  console.log('  Payment Gateway Order Creation, Cryptographic HMAC Webhooks & Idempotency');
  console.log('='.repeat(80));

  const runId = Date.now();
  const customerAEmail = `paytest_${runId}@pixeltopieces.local`;
  const customerBEmail = `paytest_other_${runId}@pixeltopieces.local`;
  const password = 'SecurePassword2026!';

  let cookieA = '';
  let cookieB = '';
  let orderAId = '';
  let orderANumber = '';
  let gatewayOrderIdA = '';

  try {
    // ------------------------------------------------------------------------
    // SETUP: Catalog Products & Real Artwork Upload
    // ------------------------------------------------------------------------
    const prodsRes = await fetch(`${API_BASE}/products`);
    const prods = await prodsRes.json();
    const lhProd = prods.find((p) => p.sku === 'LETTERHEAD_A4') || prods[0];
    const envProd = prods.find((p) => p.sku === 'ENVELOPE_DL') || prods[0];
    const flyerProd = prods.find((p) => p.sku === 'FLYER_A5') || prods[0];

    // Create a valid A4 buffer and upload to MinIO
    const a4Buffer = await sharp({
      create: {
        width: 2551,
        height: 3579,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    const artworkFileId = await uploadImageBuffer(a4Buffer, 'corporate-letterhead.png');
    assert(artworkFileId, `Uploaded artwork to MinIO, fileId: ${artworkFileId}`);

    // Customer A Signup
    const signupARes = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: customerAEmail, password, name: 'Pay Test Customer A' }),
    });
    assert(signupARes.status === 201, `Customer A signed up successfully (${signupARes.status})`);
    cookieA = signupARes.headers.get('set-cookie') || '';

    // Customer B Signup
    const signupBRes = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: customerBEmail, password, name: 'Pay Test Customer B' }),
    });
    cookieB = signupBRes.headers.get('set-cookie') || '';

    // Add Letterhead to Cart for Customer A
    const addCartRes = await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        productId: lhProd.id,
        quantity: 500,
        options: { paper: '100gsm' },
        artworkFileId,
      }),
    });
    assert(addCartRes.ok, `Added product to cart for Customer A (${addCartRes.status})`);

    // Create Order for Customer A
    const createOrderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        customerName: 'Pay Test Customer A',
        customerEmail: customerAEmail,
        customerPhone: '9876543210',
        shippingAddress: {
          street: '123 MG Road',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560001',
        },
        shippingMethod: 'standard',
      }),
    });
    const orderAData = await createOrderRes.json();
    assert(createOrderRes.status === 201, `Initial Order created in PENDING_PAYMENT (${createOrderRes.status})`);
    orderAId = orderAData.orderId;
    orderANumber = orderAData.orderNumber;
    assert(orderAData.status === 'PENDING_PAYMENT', 'Order initial status is PENDING_PAYMENT');

    // ========================================================================
    // SECTION 1: Server-Side Gateway Order Initialization (POST /create-order)
    // ========================================================================
    console.log('\n--- SECTION 1: Gateway Order Creation & Access Controls ---');

    // 1.1 Reject unauthenticated
    const noAuthRes = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: orderAId }),
    });
    assert(noAuthRes.status === 401, `Unauthenticated request rejected with 401 Unauthorized (${noAuthRes.status})`);

    // 1.2 Reject unauthorized owner
    const wrongOwnerRes = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ orderId: orderAId }),
    });
    assert(wrongOwnerRes.status === 403, `Non-owner rejected with 403 Forbidden (${wrongOwnerRes.status})`);

    // 1.3 Authorized creation
    const createGwRes = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId: orderAId }),
    });
    const gwData = await createGwRes.json();
    assert(createGwRes.status === 200, `Gateway order created with 200 OK (${createGwRes.status})`);
    assert(gwData.gatewayOrderId && gwData.gatewayOrderId.startsWith('order_'), `Generated gatewayOrderId: ${gwData.gatewayOrderId}`);
    assert(gwData.amount > 0, `Amount in smallest currency unit (paise): ${gwData.amount}`);
    assert(gwData.currency === 'INR', 'Currency is INR');
    gatewayOrderIdA = gwData.gatewayOrderId;

    // Verify DB persistence of gatewayOrderId
    const checkOrderRes = await fetch(`${API_BASE}/orders/${orderAId}`, {
      headers: { Cookie: cookieA },
    });
    const dbOrder = await checkOrderRes.json();
    assert(dbOrder.gatewayOrderId === gatewayOrderIdA, `Database Order record has persisted gatewayOrderId: ${dbOrder.gatewayOrderId}`);

    // ========================================================================
    // SECTION 2: Cryptographic Webhook HMAC Signature Engine
    // ========================================================================
    console.log('\n--- SECTION 2: HMAC Webhook Signature Engine & Anti-Tampering ---');

    const paymentCaptureEvent = {
      entity: 'event',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_rzp_${runId}_001`,
            order_id: gatewayOrderIdA,
            amount: gwData.amount,
            currency: 'INR',
            status: 'captured',
            method: 'upi',
          },
        },
      },
      created_at: Math.floor(Date.now() / 1000),
    };
    const validRawBody = JSON.stringify(paymentCaptureEvent);
    const validSignature = computeHmacSha256(validRawBody, WEBHOOK_SECRET);

    // 2.1 Reject missing signature header
    const missingSigRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: validRawBody,
    });
    assert(missingSigRes.status === 400, `Missing signature header rejected with 400 Bad Request (${missingSigRes.status})`);

    // 2.2 Reject forged / invalid signature
    const forgedSigRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      },
      body: validRawBody,
    });
    assert(forgedSigRes.status === 400, `Forged signature rejected with 400 Bad Request (${forgedSigRes.status})`);

    // 2.3 Reject tampered payload (signature from original, payload altered)
    const tamperedPayload = JSON.stringify({ ...paymentCaptureEvent, created_at: 999999999 });
    const tamperedRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSignature,
      },
      body: tamperedPayload,
    });
    assert(tamperedRes.status === 400, `Tampered payload rejected with 400 Bad Request (${tamperedRes.status})`);

    // ========================================================================
    // SECTION 3: payment.captured Lifecycle & State Advance
    // ========================================================================
    console.log('\n--- SECTION 3: payment.captured Lifecycle & Mailhog Invoice ---');

    const validWebhookRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSignature,
      },
      body: validRawBody,
    });
    const webhookResult = await validWebhookRes.json();
    assert(validWebhookRes.status === 200, `Valid webhook accepted with 200 OK (${validWebhookRes.status})`);
    assert(webhookResult.status === 'PRODUCTION_QUEUED', `Webhook transitioned order to PRODUCTION_QUEUED`);

    // Inspect Order in DB
    const orderAfterPaidRes = await fetch(`${API_BASE}/orders/${orderAId}`, {
      headers: { Cookie: cookieA },
    });
    const orderAfterPaid = await orderAfterPaidRes.json();
    assert(orderAfterPaid.status === 'PRODUCTION_QUEUED', 'Order status in DB is PRODUCTION_QUEUED');
    assert(orderAfterPaid.paymentId === `pay_rzp_${runId}_001`, `Payment ID recorded: ${orderAfterPaid.paymentId}`);
    assert(orderAfterPaid.paymentSignature === validSignature, 'HMAC payment signature saved in DB');
    assert(orderAfterPaid.paymentMethod === 'RAZORPAY', 'Payment method is RAZORPAY');

    const lastHistory = orderAfterPaid.statusHistory[orderAfterPaid.statusHistory.length - 1];
    assert(lastHistory.toStatus === 'PRODUCTION_QUEUED', 'OrderStatusHistory contains transition to PRODUCTION_QUEUED');
    assert(lastHistory.notes.includes('Razorpay webhook payment captured'), 'Status history recorded Razorpay webhook notes');

    // Confirm Mailhog email received
    await new Promise((r) => setTimeout(r, 600));
    const mailhogRes = await fetch(MAILHOG_API);
    if (mailhogRes.ok) {
      const mailData = await mailhogRes.json();
      const customerEmailReceived = mailData.items?.find((m) =>
        m.To?.some((to) => to.Mailbox === customerAEmail.split('@')[0])
      );
      assert(
        !!customerEmailReceived,
        `Mailhog confirmed order invoice email dispatched to ${customerAEmail}`
      );
    } else {
      console.log('  [WARN] Mailhog API not reachable directly; skipping mail check');
    }

    // ========================================================================
    // SECTION 4: Webhook Idempotency Protection
    // ========================================================================
    console.log('\n--- SECTION 4: Idempotency Safeguard Against Duplicate Webhooks ---');

    const historyCountBefore = orderAfterPaid.statusHistory.length;

    // Resend the exact same webhook
    const duplicateRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validSignature,
      },
      body: validRawBody,
    });
    const dupResult = await duplicateRes.json();
    assert(duplicateRes.status === 200, `Duplicate webhook returned 200 OK (${duplicateRes.status})`);
    assert(dupResult.alreadyProcessed === true, 'Duplicate response flagged alreadyProcessed: true');

    const orderAfterDupRes = await fetch(`${API_BASE}/orders/${orderAId}`, {
      headers: { Cookie: cookieA },
    });
    const orderAfterDup = await orderAfterDupRes.json();
    assert(
      orderAfterDup.statusHistory.length === historyCountBefore,
      `Idempotency verified: Status history count remains ${historyCountBefore} (no duplicates)`
    );

    // ========================================================================
    // SECTION 5: payment.failed Webhook Handling
    // ========================================================================
    console.log('\n--- SECTION 5: payment.failed Webhook Handling ---');

    // Add Envelope to Cart for Customer A
    await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        productId: envProd.id,
        quantity: 500,
        options: { shape: 'standard' },
        artworkFileId,
      }),
    });

    // Create fresh order to test failure
    const failOrderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        customerName: 'Pay Test Customer A',
        customerEmail: customerAEmail,
        customerPhone: '9876543210',
        shippingAddress: {
          street: '123 MG Road',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560001',
        },
        shippingMethod: 'standard',
      }),
    });
    const failOrderData = await failOrderRes.json();
    const failOrderId = failOrderData.orderId;

    const createGwFailRes = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId: failOrderId }),
    });
    const gwFailData = await createGwFailRes.json();
    const failGwOrderId = gwFailData.gatewayOrderId;

    const failedPaymentEvent = {
      entity: 'event',
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: `pay_fail_${runId}`,
            order_id: failGwOrderId,
            error_code: 'INSUFFICIENT_FUNDS',
            error_description: 'Issuer reported insufficient funds on card',
          },
        },
      },
      created_at: Math.floor(Date.now() / 1000),
    };
    const failRawBody = JSON.stringify(failedPaymentEvent);
    const failSig = computeHmacSha256(failRawBody, WEBHOOK_SECRET);

    const failWebhookRes = await fetch(`${API_BASE}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': failSig,
      },
      body: failRawBody,
    });
    const failResult = await failWebhookRes.json();
    assert(failWebhookRes.status === 200, `Failed payment webhook acknowledged with 200 OK (${failWebhookRes.status})`);
    assert(failResult.status === 'PAYMENT_FAILED', 'Webhook status transitioned order to PAYMENT_FAILED');

    // Confirm database record
    const checkFailedOrderRes = await fetch(`${API_BASE}/orders/${failOrderId}`, {
      headers: { Cookie: cookieA },
    });
    const checkFailedOrder = await checkFailedOrderRes.json();
    assert(checkFailedOrder.status === 'PAYMENT_FAILED', 'Order status in PostgreSQL updated to PAYMENT_FAILED');
    const failHistory = checkFailedOrder.statusHistory[checkFailedOrder.statusHistory.length - 1];
    assert(failHistory.toStatus === 'PAYMENT_FAILED', 'OrderStatusHistory logged transition to PAYMENT_FAILED');
    assert(failHistory.notes.includes('INSUFFICIENT_FUNDS'), 'Status history recorded error code INSUFFICIENT_FUNDS');

    // ========================================================================
    // SECTION 6: Client-Side Callback Verification (POST /verify)
    // ========================================================================
    console.log('\n--- SECTION 6: Client-Side Callback Signature Verification ---');

    // Add Flyer to Cart for Customer A
    await fetch(`${API_BASE}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        productId: flyerProd.id,
        quantity: 500,
        options: { paper: '130gsm' },
        artworkFileId,
      }),
    });

    // Create 3rd order for client callback test
    const clientOrderRes = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        customerName: 'Pay Test Customer A',
        customerEmail: customerAEmail,
        customerPhone: '9876543210',
        shippingAddress: {
          street: '123 MG Road',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560001',
        },
        shippingMethod: 'standard',
      }),
    });
    const clientOrderData = await clientOrderRes.json();
    const clientOrderId = clientOrderData.orderId;

    const gwClientRes = await fetch(`${API_BASE}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ orderId: clientOrderId }),
    });
    const gwClientData = await gwClientRes.json();
    const clientGwOrderId = gwClientData.gatewayOrderId;
    const clientPaymentId = `pay_client_${runId}`;

    const validClientSignature = crypto
      .createHmac('sha256', KEY_SECRET)
      .update(`${clientGwOrderId}|${clientPaymentId}`)
      .digest('hex');

    // 6.1 Reject bad signature
    const badClientSigRes = await fetch(`${API_BASE}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        orderId: clientOrderId,
        paymentId: clientPaymentId,
        signature: 'invalid_client_sig_hash',
      }),
    });
    assert(badClientSigRes.status === 400, `Invalid client signature rejected with 400 Bad Request (${badClientSigRes.status})`);

    // 6.2 Accept valid signature
    const goodClientSigRes = await fetch(`${API_BASE}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        orderId: clientOrderId,
        paymentId: clientPaymentId,
        signature: validClientSignature,
      }),
    });
    const goodClientData = await goodClientSigRes.json();
    assert(goodClientSigRes.status === 200, `Valid client callback verified with 200 OK (${goodClientSigRes.status})`);
    assert(goodClientData.status === 'PRODUCTION_QUEUED', 'Order advanced to PRODUCTION_QUEUED via client verification');

  } catch (err) {
    console.error('Unhandled test execution error:', err);
    failed++;
  }

  console.log('\n' + '='.repeat(80));
  console.log(`TOTAL SPRINT 5 STEP 2 TESTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('='.repeat(80));

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
