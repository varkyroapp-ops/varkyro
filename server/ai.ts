import { GoogleGenAI } from '@google/genai';

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const rateBuckets = new Map<string, number[]>();

export function checkAiRateLimit(key: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

export interface AiHelpAction {
  label: string;
  route: string;
}

export interface AiHelpResponse {
  reply: string;
  provider: 'policy' | 'gemini' | 'openai';
  actions?: AiHelpAction[];
}

const FORTY_PLUS_REGEX = /\b(400|4\d{2}|5\d{2}|hundreds|many|more than 5|over 5|extra pages|bulk pages|unlimited pages)\b/i;

export async function generateHelpReply(params: {
  message: string;
  pricePerPageInr: number;
  siteCount: number;
  userContext?: { name: string; mySitesCount: number; walletBalanceInr: number } | null;
}): Promise<AiHelpResponse> {
  const text = params.message.trim();

  // Exact policy response for 400+ / bulk page queries (never handles money)
  if (FORTY_PLUS_REGEX.test(text) && /page/i.test(text)) {
    return {
      reply:
        'Free listing covers 5 pages. Log in, open your Wallet, add money, then add the rest of your pages. The cost is deducted from your wallet when you confirm.',
      provider: 'policy',
      actions: [
        { label: 'Log in', route: '/login' },
        { label: 'Open wallet', route: '/wallet' },
      ],
    };
  }

  const systemPrompt = [
    'You are the varkyro support assistant for varkyro.online.',
    'Keep answers concise (2-4 sentences), factual, and strictly in English.',
    `Gallery stats: ${params.siteCount} verified sites listed.`,
    `Pricing policy: Every verified site includes 5 free pages. Extra pages cost ₹${params.pricePerPageInr} INR per page, deducted atomically from the user's Wallet after Razorpay top-up.`,
    'Verification methods: HTML meta tag (<meta name="varkyro-verify" content="CODE">), /varkyro-verify.txt file, or DNS TXT record. Server checks every 30s for 5 minutes and keeps checking for 24 hours if pending.',
    'Important rules: Never handle or execute payments yourself, never promise refunds outside policy, and direct billing or sponsor enquiries to VARKYRO.app@gmail.com.',
    params.userContext
      ? `Current signed-in user summary: ${params.userContext.name}, ${params.userContext.mySitesCount} submitted sites, wallet balance ₹${params.userContext.walletBalanceInr} INR.`
      : 'Visitor is currently not signed in.',
  ].join('\n');

  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim() &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );

  // Auto-route: use OpenAI for technical/DNS/meta verification syntax queries when configured; Gemini for general/design/portal queries
  const preferOpenAi =
    hasOpenAi &&
    (!hasGemini || /\b(dns|txt|meta|vercel|netlify|render|cloudflare|razorpay|webhook)\b/i.test(text));

  if (preferOpenAi) {
    try {
      const openAiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(10_000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: text },
          ],
          max_tokens: 260,
        }),
      });
      if (openAiRes.ok) {
        const data = (await openAiRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          return { reply, provider: 'openai' };
        }
      }
    } catch {
      // Fallback to Gemini below
    }
  }

  if (hasGemini) {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: text,
        config: {
          systemInstruction: systemPrompt,
        },
      });
      const reply = response.text?.trim();
      if (reply) {
        return { reply, provider: 'gemini' };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI service error';
      throw new Error(`Unable to reach AI assistant (${msg}). Please email VARKYRO.app@gmail.com for direct support.`);
    }
  }

  throw new Error('AI assistant is not configured yet. Please set GEMINI_API_KEY or OPENAI_API_KEY in Settings > Secrets.');
}
