import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

function startTestServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('GET /api/v1/health returns structured JSON', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.error, null);
    assert.equal(body.data.service, 'haajari-voice-ai-api');
  } finally {
    server.close();
  }
});

test('protected routes reject unauthenticated requests with 401', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    for (const path of [
      '/api/auth/me',
      '/api/v1/sites',
      '/api/v1/dashboard',
      '/api/v1/workers',
      '/api/v1/attendance/monthly',
    ]) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 401, `Expected 401 for ${path}`);
    }
    const delRes = await fetch(`${baseUrl}/api/auth/account`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'any' }),
    });
    assert.equal(delRes.status, 401);
  } finally {
    server.close();
  }
});

test('POST /api/auth/register rejects mismatched passwords via Zod', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test User',
        email: 'test@example.com',
        mobile: '9876543210',
        companyName: 'Test Builders',
        role: 'contractor',
        password: 'password123',
        confirmPassword: 'different123',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error.message, 'Validation failed');
  } finally {
    server.close();
  }
});

test('POST /api/auth/logout returns loggedOut: true', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.data, { loggedOut: true });
  } finally {
    server.close();
  }
});

test('unknown route returns 404 JSON', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/unknown-route`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.data, null);
    assert.equal(body.error.message, 'Not found');
  } finally {
    server.close();
  }
});
