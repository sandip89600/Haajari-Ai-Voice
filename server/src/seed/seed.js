import 'dotenv/config';
import mongoose from 'mongoose';
import { createSeedData } from '@haajari/shared';
import { connectDB } from '../config/db.js';
import { Site, Worker, Attendance, Payment, Activity, CommandReceipt } from '../models/index.js';

export async function seedDatabase({ reset = false } = {}) {
  const existingSites = await Site.countDocuments();
  if (existingSites > 0 && !reset) {
    console.log('Seed skipped: database already contains sites. Pass --reset to overwrite.');
    return { skipped: true };
  }

  if (reset) {
    await Promise.all([
      Site.deleteMany({}),
      Worker.deleteMany({}),
      Attendance.deleteMany({}),
      Payment.deleteMany({}),
      Activity.deleteMany({}),
      CommandReceipt.deleteMany({}),
    ]);
  }

  const data = createSeedData();
  await Site.insertMany(data.sites);
  await Worker.insertMany(data.workers);
  await Attendance.insertMany(data.attendance);
  await Payment.insertMany(data.payments);
  await Activity.insertMany(data.activities);

  console.log(
    `Seeded ${data.sites.length} sites, ${data.workers.length} workers, ${data.attendance.length} attendance, ${data.payments.length} payments.`
  );
  return { skipped: false, counts: { sites: data.sites.length, workers: data.workers.length } };
}

// Run when invoked directly via `npm run seed`
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  const reset = process.argv.includes('--reset');
  connectDB()
    .then(() => seedDatabase({ reset }))
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
