import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  checkRateLimit,
  friendlyProviderError,
  getGeminiApiKey,
  runChatStream,
  sanitizeMessages,
  sanitizeNgnRate,
} from '../lib/chatCore.js';

export const config = {
  maxDuration: 60,
};

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
}

function sendJson(res: VercelLikeResponse, status: number, payload: Record<string, unknown>) {
  if (typeof res.status === 'function') {
    const next = res.status(status);
    if (typeof next.json === 'function') {
      next.json(payload);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>;
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > 100_000) throw new Error('Payload too large');
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!getGeminiApiKey()) {
    sendJson(res, 503, {
      error:
        'GEMINI_API_KEY1 (or GEMINI_API_KEY) is not configured. Add it in Vercel Settings → Environment Variables and redeploy.',
    });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientKey =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) ||
    req.socket?.remoteAddress ||
    'unknown';

  const limitCheck = checkRateLimit(clientKey);
  if (!limitCheck.allowed) {
    res.setHeader('Retry-After', String(limitCheck.retryAfterSec ?? 30));
    sendJson(res, 429, {
      error: `Too many messages sent quickly. Please wait ${limitCheck.retryAfterSec ?? 30}s and try again.`,
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const messages = sanitizeMessages(body.messages);
  if (!messages) {
    sendJson(res, 400, { error: 'Please send a valid non-empty chat message.' });
    return;
  }

  const ngnRate = sanitizeNgnRate(body.ngnRate);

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
    console.error('Vercel /api/chat error:', error instanceof Error ? error.message : error);
    writeEvent({ type: 'error', error: mapped.message });
    res.end();
  }
}
