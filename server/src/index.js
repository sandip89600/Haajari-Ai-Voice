import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    if (process.env.MONGODB_URI) {
      await connectDB(process.env.MONGODB_URI);
      console.log('Connected to MongoDB');
    } else {
      console.warn('MONGODB_URI not set. API database endpoints will fail until MongoDB is configured.');
    }
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
  }

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Haajari Voice AI server listening on http://localhost:${PORT}`);
  });
}

start();
