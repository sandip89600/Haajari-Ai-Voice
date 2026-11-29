import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://localhost:5173';
const OUT_DIR = path.resolve('public/captures');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  // 1. Go to app and check auth state
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  if (page.url().includes('/login')) {
    console.log('Not logged in, registering/logging in demo contractor...');
    // Try registering a demo account via API in browser context so cookie is set
    const ts = Date.now();
    const email = `demo.contractor.${ts}@haajari.in`;
    const password = 'DemoPassword123!';
    const regRes = await page.evaluate(async ({ email, password }) => {
      const r = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: 'Rajesh Sharma',
          email,
          mobile: '9876543210',
          companyName: 'Sharma Infra Builders',
          role: 'contractor',
          password,
          confirmPassword: password,
        }),
      });
      return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
    }, { email, password });

    console.log('Register result:', regRes.status, regRes.ok);

    // Ensure site & workers exist (including two Rameshs for disambiguation!)
    const sitesRes = await page.evaluate(async () => {
      const r = await fetch('/api/v1/sites', { credentials: 'include' });
      return r.json();
    });
    let siteId = sitesRes?.data?.[0]?.id;
    if (!siteId) {
      const s = await page.evaluate(async () => {
        const r = await fetch('/api/v1/sites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ name: 'Metro Phase 2 - Pune', location: 'Pune, MH' }),
        });
        return r.json();
      });
      siteId = s?.data?.id;
    }

    // Check workers
    const workersRes = await page.evaluate(async (sid) => {
      const r = await fetch(`/api/v1/workers?siteId=${encodeURIComponent(sid)}`, { credentials: 'include' });
      return r.json();
    }, siteId);
    const existingNames = new Set((workersRes?.data || []).map((w) => w.name));
    const seedWorkers = [
      { name: 'Ramesh Kumar', profession: 'Mason', dailyWagePaise: 75000, aliases: ['रमेश', 'रमेश कुमार'] },
      { name: 'Ramesh Patil', profession: 'Helper', dailyWagePaise: 55000, aliases: ['रमेश', 'रमेश पाटिल'] },
      { name: 'Suresh Yadav', profession: 'Carpenter', dailyWagePaise: 80000, aliases: ['सुरेश'] },
      { name: 'Amit Verma', profession: 'Electrician', dailyWagePaise: 85000, aliases: ['अमित'] },
      { name: 'Manoj Singh', profession: 'Welder', dailyWagePaise: 78000, aliases: ['मनोज'] },
    ];
    for (const w of seedWorkers) {
      if (!existingNames.has(w.name)) {
        await page.evaluate(async ({ w, siteId }) => {
          await fetch('/api/v1/workers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ ...w, siteId }),
          });
        }, { w, siteId });
      }
    }

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
  }

  console.log('Current URL:', page.url());

  // Capture 1: Initial Dashboard
  await page.screenshot({ path: path.join(OUT_DIR, '01_dashboard_initial.png') });
  console.log('Saved 01_dashboard_initial.png');

  // Capture 2: Welcome / Language Selection
  await page.goto(`${BASE_URL}/welcome`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT_DIR, '02_welcome_languages.png') });
  console.log('Saved 02_welcome_languages.png');

  // Capture 3: Voice Assistant Idle (select Hindi locale)
  await page.goto(`${BASE_URL}/voice`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const langSelect = page.locator('select[aria-label="Speech recognition language"]');
  if (await langSelect.count()) {
    await langSelect.selectOption('hi-IN');
    await page.waitForTimeout(200);
  }
  await page.screenshot({ path: path.join(OUT_DIR, '03_voice_idle.png') });
  console.log('Saved 03_voice_idle.png');

  // Capture 4: Voice Assistant with unclear command -> Clarification state
  const editToggle = page.locator('button:has-text("Edit"), button:has-text("Type Instead")').first();
  await editToggle.click();
  await page.waitForTimeout(300);

  const inputBox = page.locator('input[aria-label="Editable command transcript"]');
  const submitBtn = page.locator('form button[type="submit"]').first();

  await inputBox.fill('blah blah unclear noise');
  await submitBtn.click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '04_voice_unclear.png') });
  console.log('Saved 04_voice_unclear.png');

  // Capture 5: Voice command triggering duplicate-worker disambiguation ("आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो।")
  await inputBox.fill('आज रमेश की हाजिरी लगाओ और 500 रुपये एडवांस दर्ज करो।');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, '05_voice_transcript.png') });
  console.log('Saved 05_voice_transcript.png');

  await submitBtn.click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT_DIR, '06_disambiguation.png') });
  console.log('Saved 06_disambiguation.png (URL: ' + page.url() + ')');

  // Click Ramesh Kumar to proceed to Smart Confirmation
  const rameshBtn = page.locator('button:has-text("Ramesh Kumar")').first();
  if (await rameshBtn.count()) {
    await rameshBtn.click();
    await page.waitForTimeout(900);
  }

  // Capture 7: Smart Confirmation (/confirm)
  await page.screenshot({ path: path.join(OUT_DIR, '07_smart_confirmation.png') });
  console.log('Saved 07_smart_confirmation.png (URL: ' + page.url() + ')');

  // Click Confirm & Save
  const confirmBtn = page.locator('button:has-text("Confirm")').first();
  if (await confirmBtn.count()) {
    await confirmBtn.click();
    await page.waitForTimeout(1000);
  }

  // Capture 8: Success Screen (/success)
  await page.screenshot({ path: path.join(OUT_DIR, '08_success.png') });
  console.log('Saved 08_success.png (URL: ' + page.url() + ')');

  // Capture 9: Updated Dashboard (/)
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, '09_dashboard_updated.png') });
  console.log('Saved 09_dashboard_updated.png');

  // Capture 10: Attendance Records (/attendance)
  await page.goto(`${BASE_URL}/attendance`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT_DIR, '10_attendance_records.png') });
  console.log('Saved 10_attendance_records.png');

  // Capture 11: Payments & Advances (/payments)
  await page.goto(`${BASE_URL}/payments`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT_DIR, '11_payments_history.png') });
  console.log('Saved 11_payments_history.png');

  // Capture 12: Voice States (/voice-states)
  await page.goto(`${BASE_URL}/voice-states`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT_DIR, '12_voice_states.png') });
  console.log('Saved 12_voice_states.png');

  await browser.close();
  console.log('All captures complete!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
