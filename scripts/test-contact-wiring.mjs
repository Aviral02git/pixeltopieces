import fs from 'fs';

const API_BASE = 'http://localhost:13000';
const FRONTEND_BASE = 'http://localhost:13001';
const MAILHOG_BASE = 'http://localhost:18025';

async function testContactWiring() {
  console.log('=================================================================');
  console.log('=== STOREFRONT: CONTACT FORM & MAILHOG EMAIL WIRING TEST ===');
  console.log('=================================================================\n');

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

  // 0. Clear existing Mailhog messages for clean verification
  try {
    await fetch(`${MAILHOG_BASE}/api/v1/messages`, { method: 'DELETE' });
    console.log('Mailhog mailbox cleared for clean test run.\n');
  } catch (e) {
    console.log('Notice: Could not clear Mailhog mailbox, proceeding.\n');
  }

  // 1. Test Backend Validation Failures
  console.log('1. Testing Backend Validation (POST /api/v1/contact):');
  const invalidCases = [
    {
      payload: { name: '', email: 'valid@example.com', company: 'Co', quantityRange: '1000', message: 'Hi' },
      label: 'empty name',
    },
    {
      payload: { name: 'Priya', email: 'not-an-email', company: 'Co', quantityRange: '1000', message: 'Hi' },
      label: 'invalid email',
    },
    {
      payload: { name: 'Priya', email: 'priya@example.com', company: '', quantityRange: '1000', message: 'Hi' },
      label: 'empty company',
    },
    {
      payload: { name: 'Priya', email: 'priya@example.com', company: 'Co', quantityRange: '', message: 'Hi' },
      label: 'empty quantityRange',
    },
    {
      payload: { name: 'Priya', email: 'priya@example.com', company: 'Co', quantityRange: '1000', message: '' },
      label: 'empty message',
    },
  ];

  for (const tc of invalidCases) {
    const res = await fetch(`${API_BASE}/api/v1/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tc.payload),
    });
    const body = await res.json();
    assert(res.status === 400, `Rejects ${tc.label} with HTTP 400 (received ${res.status})`);
    assert(body.error === 'Validation error', `Returns error="Validation error" for ${tc.label}`);
  }

  // 2. Test Direct Backend Success
  console.log('\n2. Testing Direct Backend Submission (POST /api/v1/contact):');
  const testInquiry = {
    name: 'Ananya Deshmukh',
    email: 'ananya@studiovert.design',
    company: 'Studio Vert Design',
    quantityRange: '5000-10000',
    message: 'Requesting quote for 5,000 corporate cards on 400 GSM soft-touch cotton stock with copper foil edges.',
  };

  const directRes = await fetch(`${API_BASE}/api/v1/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testInquiry),
  });
  const directBody = await directRes.json();
  assert(directRes.status === 200, `Direct submission returns HTTP 200 (received ${directRes.status})`);
  assert(directBody.message === 'Inquiry sent successfully', `Response message is "Inquiry sent successfully"`);

  // 3. Test Frontend Vite Reverse Proxy (/api/v1/contact)
  console.log('\n3. Testing Frontend Reverse Proxy Path (http://localhost:13001/api/v1/contact):');
  const proxyInquiry = {
    name: 'Karan Singhania',
    email: 'karan@singhaniatech.com',
    company: 'Singhania Technologies',
    quantityRange: '10000+',
    message: 'Need annual retainer pricing for 10,000+ cards per quarter across our Bangalore engineering hubs.',
  };

  const proxyRes = await fetch(`${FRONTEND_BASE}/api/v1/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(proxyInquiry),
  });
  const proxyBody = await proxyRes.json();
  assert(proxyRes.status === 200, `Vite proxy submission returns HTTP 200 (received ${proxyRes.status})`);
  assert(proxyBody.message === 'Inquiry sent successfully', `Proxy response is "Inquiry sent successfully"`);

  // 4. Verify Mailhog Messages
  console.log('\n4. Verifying Mailhog Email Delivery & Headers:');
  const mailhogRes = await fetch(`${MAILHOG_BASE}/api/v2/messages`);
  const mailData = await mailhogRes.json();
  assert(mailData.total >= 2, `Mailhog captured at least 2 emails (total: ${mailData.total})`);

  if (mailData.items && mailData.items.length >= 2) {
    const latest = mailData.items[0]; // Karan Singhania inquiry
    const prev = mailData.items[1];   // Ananya Deshmukh inquiry

    // Check latest message
    const toHeaders = latest.Content.Headers.To || [];
    const fromHeaders = latest.Content.Headers.From || [];
    const subjectHeaders = latest.Content.Headers.Subject || [];

    assert(toHeaders.some(h => h.includes('teampixeltopieces@gmail.com')), `Recipient To: teampixeltopieces@gmail.com (received: ${toHeaders.join(', ')})`);
    assert(fromHeaders.some(h => h.includes('no-reply@pixeltopieces.local')), `Sender From: no-reply@pixeltopieces.local (received: ${fromHeaders.join(', ')})`);
    assert(subjectHeaders.some(h => h.includes('New Commercial Production Inquiry - Singhania Technologies')), `Subject includes company name: "${subjectHeaders.join(', ')}"`);

    const rawBody = latest.Content.Body || '';
    assert(rawBody.includes('Karan Singhania'), 'Email body contains sender name');
    assert(rawBody.includes('karan@singhaniatech.com'), 'Email body contains work email');
    assert(rawBody.includes('Singhania Technologies'), 'Email body contains company');
    assert(rawBody.includes('10000+'), 'Email body contains target quantity');
    assert(rawBody.includes('annual retainer pricing'), 'Email body contains inquiry message text');
  }

  // 5. Verify Contact Page Rendering
  console.log('\n5. Verifying Frontend Route Rendering:');
  const pageRes = await fetch(`${FRONTEND_BASE}/contact`);
  assert(pageRes.status === 200, `GET /contact returns HTTP 200 OK`);

  console.log('\n=================================================================');
  console.log(`TOTAL RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('=================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

testContactWiring();
