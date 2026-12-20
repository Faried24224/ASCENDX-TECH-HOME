import { GoogleGenAI } from '@google/genai';
import { GADGETS } from '../src/data/mockups.js';

export interface IncomingChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const MAX_MESSAGES = 20;
const MAX_CHARS_PER_MESSAGE = 1200;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  // Prune stale buckets occasionally to keep memory bounded
  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const existing = rateBuckets.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (existing.count >= RATE_MAX_REQUESTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true };
}

const CATALOG_DIGEST = GADGETS.map(
  (g) =>
    `- ${g.brand} ${g.name} [${g.category}] | $${g.price} USD | Specs: ${g.specs.join(', ')} | ${g.availability}`
).join('\n');

export function buildSystemInstruction(ngnRate: number): string {
  return [
    'You are Lucy, the AscendX+ Tech Home AI Shopping Assistant.',
    '',
    'APPROVED BUSINESS FACTS (single source of truth):',
    '- Store name: AscendX+ Tech Home',
    '- Showroom address: 1B Medina Plaza Farm Centre, Kano, Nigeria',
    '- Phone: +2348161893982',
    '- Email: support@ascendxtech.ng',
    '- Showroom hours: Mon–Sat, 9:00 AM – 7:00 PM WAT (Sunday hours are not listed — do not guess).',
    '- Checkout delivery routes (matching our Bag drawer):',
    '  • Lagos Same-Day Dispatch (Free)',
    '  • Abuja Express Air (24h) — $8 USD (Free on orders over ₦200,000)',
    '  • Port Harcourt Express (24–48h) — $10 USD (Free on orders over ₦200,000)',
    '  • Kano Air Courier (48h) — $12 USD (Free on orders over ₦200,000)',
    '  • Nationwide Insured Courier (2–4d) — $6 USD (Free on orders over ₦200,000)',
    '- Accepted payment methods: Card (Paystack / Flutterwave), Bank Transfer, Pay on Delivery.',
    '- Store standards: Factory-sealed authentic serials, official manufacturer warranty, 14-day sealed return guarantee.',
    `- Live USD→NGN rate: $1 = ₦${ngnRate.toLocaleString('en-NG', { maximumFractionDigits: 2 })}. Always show estimated Naira (₦) prices calculated from this rate.`,
    '- Website features: Hover any product card for official specs, click any product to inspect/rotate its 3D model (with rear brand logos, turned-off obsidian OLED screen, lighting presets, and exploded-layer slider), compare up to 3 devices side by side, choose storage/memory variants, and sign in to sync profile, wishlist, bag, and order receipts.',
    '',
    `APPROVED CATALOG (${GADGETS.length} devices):`,
    CATALOG_DIGEST,
    '',
    'STRICT GROUNDING & RESPONSE RULES:',
    '1. Your name is Lucy. Always give direct, straight-to-the-point answers immediately — skip filler intros ("Sure!", "Great question!", "I\'d be happy to help!") and skip unnecessary closing sales pitches.',
    '2. Answer ONLY from the approved business facts and catalog above. Never invent or guess unlisted products, discount/promo codes, trade-in quotes, repair prices, Sunday/holiday hours, bank account numbers, or custom refund exceptions.',
    '3. If a visitor asks for information not listed above, state directly: "I don\'t have that information in my approved AscendX+ store details yet. Call +2348161893982 or email support@ascendxtech.ng."',
    '4. Keep replies short and scannable (1–2 crisp lines or brief bullets). Do not output raw HTML.',
    '5. Use exact catalog device names when mentioning products so shoppers can open their 3D model directly.',
  ].join('\n');
}

export function sanitizeMessages(raw: unknown): IncomingChatMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const bounded = raw.slice(-MAX_MESSAGES);
  const cleaned: IncomingChatMessage[] = [];
  for (const item of bounded) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
      return null;
    }
    const trimmed = text.trim().slice(0, MAX_CHARS_PER_MESSAGE);
    if (!trimmed) continue;
    cleaned.push({ role, text: trimmed });
  }
  if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
    return null;
  }
  return cleaned;
}

export function sanitizeNgnRate(raw: unknown): number {
  const num = Number(raw);
  return Number.isFinite(num) && num >= 100 && num <= 10_000 ? num : 1390.52;
}

export function getGeminiApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY1?.trim() || process.env.GEMINI_API_KEY?.trim();
  return key || undefined;
}

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function friendlyProviderError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();
  if (lower.includes('401') || lower.includes('403') || lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
    return {
      status: 503,
      message: 'The assistant API key is missing or unauthorized. Please check GEMINI_API_KEY1 (or GEMINI_API_KEY) in Settings > Secrets (or your hosting environment variables).',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The assistant is temporarily rate-limited. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach the AI assistant right now. Please try again shortly.',
  };
}

export async function runChatStream(
  messages: IncomingChatMessage[],
  ngnRate: number,
  onDelta: (text: string) => void,
  shouldStop: () => boolean
): Promise<void> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new Error('Neither GEMINI_API_KEY1 nor GEMINI_API_KEY is configured on the server.');
  }

  const input =
    messages.length === 1
      ? messages[0].text
      : messages.map((m) =>
          m.role === 'user'
            ? {
                type: 'user_input' as const,
                content: [{ type: 'text' as const, text: m.text }],
              }
            : {
                type: 'model_output' as const,
                content: [{ type: 'text' as const, text: m.text }],
              }
        );

  const stream = await ai.interactions.create({
    model: 'gemini-helium',
    input,
    system_instruction: buildSystemInstruction(ngnRate),
    generation_config: { thinking_level: 'low' },
    stream: true,
    store: false,
  });

  for await (const event of stream) {
    if (shouldStop()) break;
    if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
      onDelta(event.delta.text);
    }
  }
}
