import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const API_BASE = 'http://localhost:13000';
const FRONTEND_BASE = 'http://localhost:13001';
const MAILHOG_BASE = 'http://localhost:18025';

async function runSprint2FinalTests() {
  console.log('================================================================================');
  console.log('=== PIXELTOPIECES SPRINT 2: MASTER END-TO-END VERIFICATION PASS ===');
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

  // ==========================================
  // SECTION 1: ACCOUNTS MODULE FLOW
  // ==========================================
  console.log('--- SECTION 1: ACCOUNTS MODULE VERIFICATION ---');

  const testEmail = `e2e_customer_${Date.now()}@pixeltopieces.local`;
  const testPassword = 'Password123!';
  const testName = 'Verified Commercial Buyer';

  // 1.1 User Signup
  console.log('\n1.1 Testing User Signup (POST /api/v1/auth/signup)...');
  const signupRes = await fetch(`${API_BASE}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: testPassword, name: testName }),
  });
  const signupData = await signupRes.json();
  const signupCookieHeader = signupRes.headers.get('set-cookie') || '';
  const signupSessionCookie = signupCookieHeader.split(';')[0];

  assert(signupRes.status === 201, `Signup returned HTTP 201 Created (received ${signupRes.status})`);
  assert(signupData.email === testEmail, `Signup response contains customer email "${testEmail}"`);
  assert(signupData.name === testName, `Signup response contains customer name "${testName}"`);
  assert(!signupData.password && !signupData.password_hash, 'Password and password_hash are NEVER exposed in signup response');
  assert(signupCookieHeader.includes('pxp_session='), 'Redis session cookie "pxp_session" issued upon signup');
  assert(signupCookieHeader.includes('HttpOnly'), 'Session cookie is strictly HttpOnly');

  // 1.2 Persistent PostgreSQL Row & Bcrypt Cost 12
  console.log('\n1.2 Verifying Persistent Database Row & Bcrypt 12 Hash...');
  try {
    const psqlOutput = execSync(
      `docker compose -f E:\\pxp\\docker-compose.yml exec postgres psql -U postgres -d pixeltopieces -t -A -c "SELECT substring(password_hash from 1 for 7) FROM customers WHERE email = '${testEmail}';"`,
      { encoding: 'utf8' }
    ).trim();
    assert(psqlOutput === '$2b$12$' || psqlOutput === '$2a$12$', `Database password hash uses bcrypt cost 12 (prefix: "${psqlOutput}")`);
  } catch (err) {
    assert(false, `PostgreSQL query failed: ${err.message}`);
  }

  // 1.3 Authenticated Query (/api/v1/auth/me)
  console.log('\n1.3 Verifying Authenticated Query (GET /api/v1/auth/me)...');
  const meRes = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { Cookie: signupSessionCookie },
  });
  const meData = await meRes.json();
  assert(meRes.status === 200, `GET /auth/me returns HTTP 200 with valid session (received ${meRes.status})`);
  assert(meData.email === testEmail, `Profile matches authenticated customer email "${testEmail}"`);

  // 1.4 User Logout & Server-Side Session Destruction
  console.log('\n1.4 Testing User Logout (POST /api/v1/auth/logout)...');
  const logoutRes = await fetch(`${API_BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { Cookie: signupSessionCookie },
  });
  const logoutData = await logoutRes.json();
  const logoutCookieHeader = logoutRes.headers.get('set-cookie') || '';

  assert(logoutRes.status === 200, `Logout returns HTTP 200 (received ${logoutRes.status})`);
  assert(logoutData.message === 'Logged out successfully', 'Logout response message is "Logged out successfully"');
  assert(logoutCookieHeader.includes('pxp_session=;'), 'Logout clears client-side cookie header');

  // 1.5 Verify Session Invalidated
  console.log('\n1.5 Verifying Session Invalidation on Subsequent Request...');
  const postLogoutMeRes = await fetch(`${API_BASE}/api/v1/auth/me`, {
    headers: { Cookie: signupSessionCookie },
  });
  assert(postLogoutMeRes.status === 401, `GET /auth/me after logout returns HTTP 401 Unauthorized (received ${postLogoutMeRes.status})`);

  // 1.6 User Login & Session ID Regeneration (Anti-Fixation)
  console.log('\n1.6 Testing Re-Login with Session ID Regeneration (POST /api/v1/auth/login)...');
  const loginRes = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail, password: testPassword }),
  });
  const loginData = await loginRes.json();
  const loginCookieHeader = loginRes.headers.get('set-cookie') || '';
  const loginSessionCookie = loginCookieHeader.split(';')[0];

  assert(loginRes.status === 200, `Login returns HTTP 200 OK (received ${loginRes.status})`);
  assert(loginData.email === testEmail, 'Login response confirms customer data');
  assert(loginCookieHeader.includes('pxp_session='), 'Login issues fresh pxp_session cookie');
  assert(loginSessionCookie !== signupSessionCookie, 'Session ID was regenerated on login (session fixation prevention)');

  // 1.7 Zero localStorage Credential Leaks Audit
  console.log('\n1.7 Auditing Frontend Codebase for Zero localStorage Fake Auth...');
  function auditDir(dir) {
    let leaks = 0;
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const p = path.join(dir, item);
      const stat = fs.statSync(p);
      if (stat.isDirectory()) {
        leaks += auditDir(p);
      } else if (p.endsWith('.tsx') || p.endsWith('.ts')) {
        const text = fs.readFileSync(p, 'utf8');
        if (text.includes('localStorage.setItem') && (text.includes('token') || text.includes('auth') || text.includes('user') || text.includes('customer'))) {
          console.error(`  Leak found in ${p}`);
          leaks++;
        }
      }
    }
    return leaks;
  }
  const foundLeaks = auditDir('E:/pxp/apps/web/src');
  assert(foundLeaks === 0, 'Zero tokens, passwords, or auth credentials stored in client localStorage');

  // ==========================================
  // SECTION 2: STOREFRONT MODULE FLOW
  // ==========================================
  console.log('\n--- SECTION 2: STOREFRONT MODULE VERIFICATION ---');

  // 2.1 Homepage & Live Categories
  console.log('\n2.1 Verifying Homepage & Dynamic Catalog Data...');
  const homeRes = await fetch(`${FRONTEND_BASE}/`);
  assert(homeRes.status === 200, `Homepage serves HTTP 200 OK (received ${homeRes.status})`);

  const prodListRes = await fetch(`${API_BASE}/api/v1/products`);
  const prodList = await prodListRes.json();
  assert(prodListRes.status === 200, `GET /api/v1/products returns HTTP 200 OK`);
  assert(Array.isArray(prodList) && prodList.length > 0, `Catalog returns active products (${prodList.length} found)`);

  // 2.2 Category Listing Page
  console.log('\n2.2 Verifying Category Listing Page (/visiting-cards)...');
  const catPageRes = await fetch(`${FRONTEND_BASE}/visiting-cards`);
  assert(catPageRes.status === 200, `Category route /visiting-cards serves HTTP 200 OK`);

  const catFilterRes = await fetch(`${API_BASE}/api/v1/products?category=visiting_cards`);
  const catFilterList = await catFilterRes.json();
  assert(catFilterList.every(p => p.category === 'visiting_cards'), 'All products under /visiting-cards match category="visiting_cards"');

  // 2.3 Unpopulated Category Clean Empty State
  console.log('\n2.3 Verifying Empty State on Unpopulated Category...');
  const emptyCatPageRes = await fetch(`${FRONTEND_BASE}/category/stationery_letterheads`);
  assert(emptyCatPageRes.status === 200, `Unpopulated category route renders HTTP 200 without crash`);

  const emptyCatApiRes = await fetch(`${API_BASE}/api/v1/products?category=stationery_letterheads`);
  const emptyCatData = await emptyCatApiRes.json();
  assert(
    emptyCatApiRes.status === 400 || (Array.isArray(emptyCatData) && emptyCatData.length === 0),
    'Backend strictly restricts category query to active enum or returns empty results'
  );

  // 2.4 Product Detail Configurator & Live Price Calculation Matrix
  console.log('\n2.4 Verifying Product Detail Configurator & Live Price Matrix...');
  const pdpRes = await fetch(`${FRONTEND_BASE}/visiting-cards/visiting-cards`);
  assert(pdpRes.status === 200, `Product detail route /visiting-cards/visiting-cards serves HTTP 200 OK`);

  const priceMatrix = [
    { qty: 1000, shape: 'standard', expectedTotal: 1300, expectedUnit: 1.30 },
    { qty: 2000, shape: 'standard', expectedTotal: 2400, expectedUnit: 1.20 },
    { qty: 1000, shape: 'rounded', expectedTotal: 1600, expectedUnit: 1.60 },
    { qty: 2000, shape: 'rounded', expectedTotal: 2840, expectedUnit: 1.42 },
    { qty: 1000, shape: 'square', expectedTotal: 1600, expectedUnit: 1.60 },
    { qty: 2000, shape: 'square', expectedTotal: 2840, expectedUnit: 1.42 },
  ];

  for (const tc of priceMatrix) {
    const calcRes = await fetch(`${API_BASE}/api/v1/products/visiting-cards/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: tc.qty, options: { shape: tc.shape } }),
    });
    const calcData = await calcRes.json();
    assert(
      calcData.total === tc.expectedTotal && calcData.unit_price === tc.expectedUnit,
      `Matrix: ${tc.qty}x ${tc.shape} = ₹${tc.expectedTotal} (unit: ₹${tc.expectedUnit}) [Calculated: ₹${calcData.total}, unit: ₹${calcData.unit_price}]`
    );
  }

  // 2.5 30MB Print-Ready File Ingestion to MinIO
  console.log('\n2.5 Verifying Print-Ready File Upload Ingestion to MinIO...');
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
  uploadFormData.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'e2e_card_proof.png');

  const uploadRes = await fetch(`${API_BASE}/api/v1/uploads`, {
    method: 'POST',
    body: uploadFormData,
  });
  const uploadData = await uploadRes.json();
  assert(uploadRes.status === 200, `File upload returns HTTP 200 OK (received ${uploadRes.status})`);
  assert(uploadData.fileId && typeof uploadData.fileId === 'string', `Returns valid MinIO object key: ${uploadData.fileId}`);

  // 2.6 Static Brand & SEO Pages
  console.log('\n2.6 Verifying Static Brand & SEO Pages (/about, /contact)...');
  const aboutRes = await fetch(`${FRONTEND_BASE}/about`);
  assert(aboutRes.status === 200, `GET /about returns HTTP 200 OK`);

  const contactRes = await fetch(`${FRONTEND_BASE}/contact`);
  assert(contactRes.status === 200, `GET /contact returns HTTP 200 OK`);

  const aboutSrc = fs.readFileSync('E:/pxp/apps/web/src/pages/AboutPage.tsx', 'utf8');
  assert(aboutSrc.includes("document.title = 'About Us | PixelToPieces Commercial Press'"), 'AboutPage dynamically configures SEO document title');

  const contactSrc = fs.readFileSync('E:/pxp/apps/web/src/pages/ContactPage.tsx', 'utf8');
  assert(contactSrc.includes("document.title = 'Contact Press Support | PixelToPieces'"), 'ContactPage dynamically configures SEO document title');

  // 2.7 Contact Form Submission & Mailhog Notification Delivery
  console.log('\n2.7 Verifying Contact Form Submission & Mailhog Delivery...');
  const contactInquiry = {
    name: 'Vikram Seth',
    email: 'vikram@sethenterprises.in',
    company: 'Seth Enterprises',
    quantityRange: '5000-10000',
    message: 'Requesting wholesale offset pricing for 5,000 corporate identity cards on 350 GSM matte finish.',
  };

  const contactSubmitRes = await fetch(`${API_BASE}/api/v1/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(contactInquiry),
  });
  const contactSubmitData = await contactSubmitRes.json();
  assert(contactSubmitRes.status === 200, `Contact form submission returns HTTP 200 OK`);
  assert(contactSubmitData.message === 'Inquiry sent successfully', 'Contact response message confirms success');

  const mailhogCheckRes = await fetch(`${MAILHOG_BASE}/api/v2/messages`);
  const mailhogData = await mailhogCheckRes.json();
  const latestMail = mailhogData.items && mailhogData.items[0];

  assert(latestMail !== undefined, 'Inquiry email was captured by Mailhog service');
  if (latestMail) {
    const toH = latestMail.Content.Headers.To || [];
    const fromH = latestMail.Content.Headers.From || [];
    const subjH = latestMail.Content.Headers.Subject || [];
    assert(toH.some(h => h.includes('teampixeltopieces@gmail.com')), `Recipient is teampixeltopieces@gmail.com`);
    assert(fromH.some(h => h.includes('no-reply@pixeltopieces.local')), `Sender is no-reply@pixeltopieces.local`);
    assert(subjH.some(h => h.includes('Seth Enterprises')), `Subject contains company name: "${subjH.join(', ')}"`);
  }

  console.log('\n================================================================================');
  console.log(`TOTAL SPRINT 2 E2E TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runSprint2FinalTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
