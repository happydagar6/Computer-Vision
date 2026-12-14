import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import sharp from 'sharp';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

app.get('/api/health', async (req, res) => {
  const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  let sharpStatus = 'ok';
  try {
    // Verify sharp native binary loads properly
    await sharp({ create: { width: 10, height: 10, channels: 3, background: '#ffffff' } })
      .png()
      .toBuffer();
  } catch (err) {
    sharpStatus = `error: ${err.message}`;
  }

  res.json({
    status: 'ok',
    db: dbState,
    sharp: sharpStatus,
    model: process.env.OPENAI_MODEL || 'gpt-6-luna',
    hasOpenAiKey: Boolean(process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-')),
  });
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected:', process.env.MONGO_URI);
    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Startup failed:', error.message);
    process.exit(1);
  }
}

startServer();