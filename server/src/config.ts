import dotenv from 'dotenv';
dotenv.config();

const bool = (v: string | undefined, def: boolean) =>
  v === undefined || v === '' ? def : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
const int = (v: string | undefined, def: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
};

export type GenProvider = 'local' | 'gemini' | 'groq' | 'openai' | 'anthropic';

export const config = {
  port: int(process.env.PORT, 4000),
  env: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  // libSQL/Turso: local = file:, production = Turso URL + token
  dbUrl: process.env.DATABASE_URL ?? process.env.TURSO_DATABASE_URL ?? 'file:.data/app.db',
  dbAuthToken: process.env.TURSO_AUTH_TOKEN ?? '',

  gen: {
    provider: (process.env.GEN_PROVIDER ?? 'local') as GenProvider,
    geminiKey: process.env.GEMINI_API_KEY ?? '',
    geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.0-flash',
    groqKey: process.env.GROQ_API_KEY ?? '',
    groqModel: process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile',
    openaiKey: process.env.OPENAI_API_KEY ?? '',
    openaiModel: process.env.OPENAI_MODEL ?? 'gpt-4.1',
    anthropicKey: process.env.ANTHROPIC_API_KEY ?? '',
    anthropicModel: process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-8',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? 'http://localhost:4000/api/calendar/callback',
  },

  schedulerEnabled: bool(process.env.SCHEDULER_ENABLED, true),
};

/** True when a real (non-local) LLM provider is configured with a key. */
export function llmActive(): boolean {
  const g = config.gen;
  switch (g.provider) {
    case 'gemini': return !!g.geminiKey;
    case 'groq': return !!g.groqKey;
    case 'openai': return !!g.openaiKey;
    case 'anthropic': return !!g.anthropicKey;
    default: return false;
  }
}

/** True when real Google OAuth credentials are present. */
export function googleActive(): boolean {
  return !!config.google.clientId && !!config.google.clientSecret;
}
