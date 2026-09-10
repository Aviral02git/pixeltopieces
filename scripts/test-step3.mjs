const BASE_URL = 'http://localhost:13000';

async function runStep3Tests() {
  console.log('=== ACCOUNTS STEP 3 VERIFICATION SUITE ===\n');

  // Test 1: Access /me with No Session
  console.log('--- Test 1: GET /api/v1/auth/me with NO Session ---');
  let res = await fetch(`${BASE_URL}/api/v1/auth/me`);
  let body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 2: Login and Access /me with Valid Session
  console.log('\n--- Test 2: Login -> Valid Session -> GET /api/v1/auth/me ---');
  let loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'ValidPassword123' }),
  });
  let loginBody = await loginRes.json();
  let sessionCookie = loginRes.headers.get('set-cookie');
  console.log(`Login Status: ${loginRes.status}`);
  console.log(`Set-Cookie: ${sessionCookie ? sessionCookie.split(';')[0] : 'NONE'}`);

  res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  body = await res.json();
  console.log(`/me Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 3: Signup with session.regenerate() -> GET /api/v1/auth/me
  console.log('\n--- Test 3: Signup (with regenerate) -> GET /api/v1/auth/me ---');
  const uniqueEmail = `bob_${Date.now()}@example.com`;
  let signupRes = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: uniqueEmail, password: 'SecurePassword123', name: 'Bob Tester' }),
  });
  let signupCookie = signupRes.headers.get('set-cookie');
  console.log(`Signup Status: ${signupRes.status}`);

  res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
    headers: { Cookie: signupCookie },
  });
  body = await res.json();
  console.log(`/me with Signup Cookie Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 4: Logout -> Call /me with same (now-destroyed) cookie
  console.log('\n--- Test 4: Logout -> Re-call /me with OLD valid cookie (Proves Server-Side Destruction) ---');
  let logoutRes = await fetch(`${BASE_URL}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { Cookie: sessionCookie },
  });
  let logoutBody = await logoutRes.json();
  let clearCookie = logoutRes.headers.get('set-cookie');
  console.log(`Logout Status: ${logoutRes.status}`);
  console.log('Logout Body:', JSON.stringify(logoutBody));
  console.log(`Logout Clear-Cookie: ${clearCookie ? clearCookie.split(';')[0] : 'NONE'}`);

  // Now call /me using the OLD sessionCookie that worked in Test 2
  console.log('\nCalling /me using the pre-logout session cookie:');
  res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
    headers: { Cookie: sessionCookie },
  });
  body = await res.json();
  console.log(`Old Cookie /me Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 5: Call /me using the cleared cookie header
  console.log('\nCalling /me using the cleared cookie header:');
  res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
    headers: { Cookie: clearCookie },
  });
  body = await res.json();
  console.log(`Cleared Cookie /me Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  console.log('\n=== ALL STEP 3 TESTS COMPLETE ===');
}

runStep3Tests().catch(console.error);
