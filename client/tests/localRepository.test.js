import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage for Node test environment
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const { localRepository } = await import('../src/services/localRepository.js');

test('localRepository combined command: previews without write, commits once idempotently', async () => {
  localRepository.resetDemo();

  const beforeDash = await localRepository.getDashboard('site-skh');
  const parsed = await localRepository.parseCommand({
    transcript: 'आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो',
    locale: 'hi-IN',
    siteId: 'site-skh',
    selectedWorkerId: 'HM-W-001',
  });

  assert.equal(parsed.status, 'preview');
  assert.ok(parsed.previewToken);

  // Nothing mutated during parse/preview
  const midDash = await localRepository.getDashboard('site-skh');
  assert.equal(midDash.metrics.todayAdvancesPaise, beforeDash.metrics.todayAdvancesPaise);

  const reqId = '11111111-1111-4111-8111-111111111111';
  const saved = await localRepository.confirmCommand({
    previewToken: parsed.previewToken,
    requestId: reqId,
  });
  assert.equal(saved.attendance.length, 1);
  assert.equal(saved.payments.length, 1);
  assert.equal(saved.payments[0].amountPaise, 50000);

  // Idempotent retry with same requestId returns deduplicated result
  const retry = await localRepository.confirmCommand({
    previewToken: parsed.previewToken,
    requestId: reqId,
  });
  assert.equal(retry.deduplicated, true);

  const afterDash = await localRepository.getDashboard('site-skh');
  assert.equal(
    afterDash.metrics.todayAdvancesPaise,
    beforeDash.metrics.todayAdvancesPaise + 50000
  );
});

test('localRepository cancelCommand invalidates preview token', async () => {
  localRepository.resetDemo();
  const parsed = await localRepository.parseCommand({
    transcript: 'Mark Amit present today',
    locale: 'en-IN',
    siteId: 'site-skh',
  });
  assert.equal(parsed.status, 'preview');

  await localRepository.cancelCommand({ previewToken: parsed.previewToken });

  await assert.rejects(
    () =>
      localRepository.confirmCommand({
        previewToken: parsed.previewToken,
        requestId: '22222222-2222-4222-8222-222222222222',
      }),
    /expired or was cancelled/
  );
});
