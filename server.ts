import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express, { Request, Response } from 'express';
import {
  checkRateLimit,
  friendlyProviderError,
  getGeminiApiKey,
  runChatStream,
  sanitizeMessages,
  sanitizeNgnRate,
} from './lib/chatCore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/chat', async (req: Request, res: Response) => {
    if (!getGeminiApiKey()) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY1 (or GEMINI_API_KEY) is not configured on the server yet. Please set it in Settings > Secrets.',
      });
      return;
    }

    const clientKey = req.ip || 'unknown';
    const limitCheck = checkRateLimit(clientKey);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec ?? 30));
      res.status(429).json({
        error: `Too many messages sent quickly. Please wait ${limitCheck.retryAfterSec ?? 30}s and try again.`,
      });
      return;
    }

    const messages = sanitizeMessages(req.body?.messages);
    if (!messages) {
      res.status(400).json({ error: 'Please send a valid non-empty chat message.' });
      return;
    }

    const ngnRate = sanitizeNgnRate(req.body?.ngnRate);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) clientDisconnected = true;
    });

    try {
      await runChatStream(
        messages,
        ngnRate,
        (text) => writeEvent({ type: 'delta', text }),
        () => clientDisconnected || res.writableEnded
      );
      writeEvent({ type: 'done' });
      res.end();
    } catch (error) {
      const mapped = friendlyProviderError(error);
      console.error('Gemini /api/chat error:', error instanceof Error ? error.message : error);
      writeEvent({ type: 'error', error: mapped.message });
      res.end();
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AscendX+ Tech Home server listening on http://localhost:${PORT}`);
  });
}

void startServer();
