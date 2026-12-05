import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 8080;
const GEMINI_LIVE_MODEL = process.env.GEMINI_LIVE_MODEL || 'gemini-4-live';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    model: GEMINI_LIVE_MODEL,
    configured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/token', async (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1alpha' },
    });

    const now = Date.now();
    const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();

    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
      },
    });

    if (!authToken?.name) {
      res.status(502).json({ error: 'Failed to mint ephemeral Live token.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      token: authToken.name,
      model: GEMINI_LIVE_MODEL,
      expiresAt: expireTime,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[token] Ephemeral token creation failed:', message);
    res.status(502).json({
      error: 'Could not create ephemeral Gemini Live token.',
    });
  }
});

const distDir = path.resolve(__dirname, '../dist');
app.use(express.static(distDir, { index: false }));

app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Hands-Free Mind Map server listening on http://0.0.0.0:${PORT}`);
});
