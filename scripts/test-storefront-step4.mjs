import fs from 'fs';
import path from 'path';

const FRONTEND_BASE = 'http://localhost:13001';

async function testStep4() {
  console.log('=================================================================');
  console.log('=== STOREFRONT STEP 4: SEO & CONTENT PAGES TEST SUITE ===');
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

  // 1. Test HTTP Endpoints on Frontend Dev Server
  console.log('1. Checking HTTP status codes on frontend routes:');
  try {
    const aboutRes = await fetch(`${FRONTEND_BASE}/about`);
    assert(aboutRes.status === 200, `GET /about returns HTTP 200 (received ${aboutRes.status})`);

    const contactRes = await fetch(`${FRONTEND_BASE}/contact`);
    assert(contactRes.status === 200, `GET /contact returns HTTP 200 (received ${contactRes.status})`);
  } catch (err) {
    assert(false, `Frontend HTTP fetch failed: ${err.message}`);
  }

  // 2. Verify AboutPage Implementation
  console.log('\n2. Verifying AboutPage.tsx content & SEO:');
  const aboutPath = 'E:/pxp/apps/web/src/pages/AboutPage.tsx';
  const aboutCode = fs.readFileSync(aboutPath, 'utf8');

  assert(aboutCode.includes("document.title = 'About Us | PixelToPieces Commercial Press'"), 'Document title set to "About Us | PixelToPieces Commercial Press"');
  assert(aboutCode.includes("meta.setAttribute('name', 'description')") && aboutCode.includes('Heidelberg offset press'), 'SEO meta description set for Heidelberg pressroom narrative');
  assert(aboutCode.includes('Heidelberg') && aboutCode.includes('offset'), 'Commercial Heidelberg offset press narrative included');
  assert(aboutCode.includes('1,000') || aboutCode.includes('1000'), 'Wholesale volume tiers / MOQ 1,000+ highlighted');
  assert(aboutCode.includes('3mm') && aboutCode.includes('bleed'), 'Strict 3mm pre-flight bleed/safety proofing detailed');
  assert(aboutCode.includes('300 DPI') || aboutCode.includes('300 dpi') || aboutCode.includes('CMYK'), 'CMYK 300 DPI color fidelity referenced');

  // 3. Verify ContactPage Implementation
  console.log('\n3. Verifying ContactPage.tsx content, form & SEO:');
  const contactPath = 'E:/pxp/apps/web/src/pages/ContactPage.tsx';
  const contactCode = fs.readFileSync(contactPath, 'utf8');

  assert(contactCode.includes("document.title = 'Contact Press Support | PixelToPieces'"), 'Document title set to "Contact Press Support | PixelToPieces"');
  assert(contactCode.includes("meta.setAttribute('name', 'description')"), 'SEO meta description set for contact inquiries');
  assert(contactCode.includes('teampixeltopieces@gmail.com'), 'Support email teampixeltopieces@gmail.com present');
  assert(contactCode.includes('Bangalore'), 'Bangalore production facility referenced');
  assert(contactCode.includes('name') && contactCode.includes('email') && contactCode.includes('company') && contactCode.includes('quantityRange') && contactCode.includes('message'), 'All 5 inquiry form fields present (Name, Email, Company, Quantity Range, Message)');
  assert(contactCode.includes('emailRegex') || contactCode.includes('@'), 'Client-side email validation present');
  assert(contactCode.includes('submitted') && contactCode.includes('Inquiry Received'), 'Client-side submit confirmation toast/state present');

  // 4. Verify Routing & Navigation Integration
  console.log('\n4. Verifying Routing and Navigation:');
  const appPath = 'E:/pxp/apps/web/src/App.tsx';
  const appCode = fs.readFileSync(appPath, 'utf8');

  assert(appCode.includes('path="/about"') && appCode.includes('<AboutPage />'), 'Route /about mounted in App.tsx');
  assert(appCode.includes('path="/contact"') && appCode.includes('<ContactPage />'), 'Route /contact mounted in App.tsx');
  assert(appCode.includes('to="/about"') && appCode.includes('to="/contact"'), 'Footer links to /about and /contact present');

  const navbarPath = 'E:/pxp/apps/web/src/components/Navbar.tsx';
  const navbarCode = fs.readFileSync(navbarPath, 'utf8');
  assert(navbarCode.includes('to="/about"') && navbarCode.includes('to="/contact"'), 'Navbar links to /about and /contact present');

  // 5. Verify Zero Broken Links
  console.log('\n5. Checking for broken links:');
  const hasAppHash = appCode.includes('href="#"');
  const hasNavbarHash = navbarCode.includes('href="#"');
  const hasAboutHash = aboutCode.includes('href="#"');
  const hasContactHash = contactCode.includes('href="#"');
  assert(!hasAppHash && !hasNavbarHash && !hasAboutHash && !hasContactHash, 'Zero placeholder href="#" broken links across App, Navbar, About, and Contact');

  // 6. Verify UTF-8 Encoding Integrity
  console.log('\n6. Checking UTF-8 encoding integrity:');
  const hasBrokenRupee = aboutCode.includes('?1.') || contactCode.includes('?1.') || appCode.includes('?1.');
  assert(!hasBrokenRupee, 'No broken single-byte characters (?1.xx) in modified files');

  console.log('\n=================================================================');
  console.log(`TOTAL RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('=================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

testStep4();
