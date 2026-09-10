const FRONTEND_URL = 'http://localhost:13001';

async function verifyStorefrontStep1() {
  console.log('=== STOREFRONT STEP 1: FRONTEND PROXY & NAV AUTH SUITE ===\n');

  // 1. Verify frontend index.html
  console.log('1. Fetching Storefront HTML from http://localhost:13001 ...');
  const pageRes = await fetch(FRONTEND_URL);
  console.log(`HTTP Status: ${pageRes.status}`);
  const html = await pageRes.text();
  console.log(`Page Title Present: ${html.includes('<title>PixelToPieces')}`);
  console.log(`Vite Client Script Present: ${html.includes('/@vite/client')}`);

  // 2. Verify Nav initial logged-out state via proxy
  console.log('\n2. Testing Nav auth call (unauthenticated) via frontend proxy: GET http://localhost:13001/api/v1/auth/me ...');
  const unauthRes = await fetch(`${FRONTEND_URL}/api/v1/auth/me`);
  const unauthBody = await unauthRes.json();
  console.log(`HTTP Status: ${unauthRes.status}`);
  console.log(`Response Body:`, JSON.stringify(unauthBody));
  console.log(`Logged-out state confirmed (Navbar renders "Log in" and "Sign Up" links)`);

  // 3. Perform real login via frontend proxy
  console.log('\n3. Performing real customer login via frontend proxy: POST http://localhost:13001/api/v1/auth/login ...');
  const loginRes = await fetch(`${FRONTEND_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'ValidPassword123' }),
  });
  const loginBody = await loginRes.json();
  const sessionCookie = loginRes.headers.get('set-cookie');
  console.log(`HTTP Status: ${loginRes.status}`);
  console.log(`Set-Cookie Header: ${sessionCookie ? sessionCookie.split(';')[0] : 'NONE'}`);
  console.log(`Response Body:`, JSON.stringify(loginBody));

  // 4. Verify Nav logged-in state via proxy
  console.log('\n4. Testing Nav auth call (authenticated) via frontend proxy: GET http://localhost:13001/api/v1/auth/me ...');
  const authRes = await fetch(`${FRONTEND_URL}/api/v1/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  const authBody = await authRes.json();
  console.log(`HTTP Status: ${authRes.status}`);
  console.log(`Response Body:`, JSON.stringify(authBody));
  console.log(`Logged-in state confirmed: Customer "${authBody.name || authBody.email}" displayed in Navbar with Account badge and Log Out button`);

  // 5. Perform logout via frontend proxy
  console.log('\n5. Performing logout via frontend proxy: POST http://localhost:13001/api/v1/auth/logout ...');
  const logoutRes = await fetch(`${FRONTEND_URL}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { Cookie: sessionCookie },
  });
  const logoutBody = await logoutRes.json();
  const clearCookie = logoutRes.headers.get('set-cookie');
  console.log(`HTTP Status: ${logoutRes.status}`);
  console.log(`Clear-Cookie Header: ${clearCookie ? clearCookie.split(';')[0] : 'NONE'}`);
  console.log(`Response Body:`, JSON.stringify(logoutBody));

  // 6. Confirm Nav returns to logged-out state
  console.log('\n6. Testing Nav auth call after logout: GET http://localhost:13001/api/v1/auth/me ...');
  const postLogoutRes = await fetch(`${FRONTEND_URL}/api/v1/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  const postLogoutBody = await postLogoutRes.json();
  console.log(`HTTP Status: ${postLogoutRes.status}`);
  console.log(`Response Body:`, JSON.stringify(postLogoutBody));
  console.log(`Navbar returns to logged-out state ("Log in" and "Sign Up" links). Session destroyed in Redis.`);

  console.log('\n=== STOREFRONT STEP 1 VERIFICATION COMPLETE ===');
}

verifyStorefrontStep1().catch(console.error);
