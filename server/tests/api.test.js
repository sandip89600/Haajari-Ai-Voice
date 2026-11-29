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
    assert.equal(typeof body.data.dbStatus, 'string');
  } finally {
    server.close();
  }
});

test('POST /api/v1/commands/parse rejects empty transcript via Zod', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/commands/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: '', siteId: 'site-skh' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.data, null);
    assert.equal(body.error.message, 'Validation failed');
  } finally {
    server.close();
  }
});

test('POST /api/v1/commands/confirm rejects invalid UUID requestId', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/commands/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ previewToken: 'tok', requestId: 'not-a-uuid' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error.message, 'Validation failed');
  } finally {
    server.close();
  }
});

test('POST /api/v1/commands/cancel returns cancelled: true', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/commands/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ previewToken: 'sample-token' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.data, { cancelled: true });
  } finally {
    server.close();
  }
});

test('unknown route returns 404 JSON', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/v1/nonexistent`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.data, null);
    assert.equal(body.error.message, 'Not found');
  } finally {
    server.close();
  }
});
