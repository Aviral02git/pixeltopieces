const BASE_URL = 'http://localhost:13000';

async function runTests() {
  console.log('=== ACCOUNTS STEP 2 VERIFICATION SUITE ===\n');

  // Test 2: Weak Password
  console.log('--- Test Case 2: Weak Password (< 8 chars) ---');
  let res = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@example.com', password: 'Pass1', name: 'Weak Pass' }),
  });
  let body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  console.log('\n--- Test Case 2b: Weak Password (no numbers) ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@example.com', password: 'PasswordOnly', name: 'No Numbers' }),
  });
  body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  console.log('\n--- Test Case 2c: Weak Password (no uppercase) ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'user@example.com', password: 'password123', name: 'No Upper' }),
  });
  body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 3: Malformed Email
  console.log('\n--- Test Case 3: Malformed Email ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email', password: 'ValidPassword123', name: 'Malformed' }),
  });
  body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 7: Happy Path Signup
  console.log('\n--- Test Case 7a: Happy Path Valid Signup ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'ValidPassword123', name: 'Alice Smith' }),
  });
  body = await res.json();
  const signupCookie = res.headers.get('set-cookie');
  console.log(`Status: ${res.status}`);
  console.log(`Set-Cookie header present: ${Boolean(signupCookie)}`);
  if (signupCookie) console.log(`Set-Cookie: ${signupCookie.split(';')[0]}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 1: Duplicate Email
  console.log('\n--- Test Case 1: Duplicate Email ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'ValidPassword123', name: 'Alice Duplicate' }),
  });
  body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 4: Wrong Password
  console.log('\n--- Test Case 4: Wrong Password ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'WrongPassword999' }),
  });
  body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 5: Non-Existent Email
  console.log('\n--- Test Case 5: Non-Existent Email ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ghost@example.com', password: 'WrongPassword999' }),
  });
  body = await res.json();
  console.log(`Status: ${res.status}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 7b: Happy Path Login
  console.log('\n--- Test Case 7b: Happy Path Valid Login ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'ValidPassword123' }),
  });
  body = await res.json();
  const loginCookie = res.headers.get('set-cookie');
  console.log(`Status: ${res.status}`);
  console.log(`Set-Cookie header present: ${Boolean(loginCookie)}`);
  if (loginCookie) console.log(`Set-Cookie: ${loginCookie.split(';')[0]}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  // Test 6: Logout
  console.log('\n--- Test Case 6: Logout ---');
  res = await fetch(`${BASE_URL}/api/v1/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(loginCookie ? { Cookie: loginCookie } : {}),
    },
  });
  body = await res.json();
  const logoutCookie = res.headers.get('set-cookie');
  console.log(`Status: ${res.status}`);
  console.log(`Clear-Cookie header present: ${Boolean(logoutCookie)}`);
  if (logoutCookie) console.log(`Clear-Cookie: ${logoutCookie.split(';')[0]}`);
  console.log('Body:', JSON.stringify(body, null, 2));

  console.log('\n=== ALL STEP 2 CHECKS EXECUTED ===');
}

runTests().catch(console.error);
