// ============================================================
// services/llm.ts — provider-agnostic text generation (fetch only, no SDK)
// offline-first: if no real provider key is set, callers use a local fallback.
// EchoPersona-ს llm.ts პატერნის მიხედვით (provider switch + parseJson + fallback).
// ============================================================
import { config, llmActive } from '../config.js';

export interface CompletionOpts {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
}

/** Returns model text, or null on any failure / when no provider is active. */
export async function complete(opts: CompletionOpts): Promise<string | null> {
  if (!llmActive()) return null;
  const { system, user, maxTokens = 1200, temperature = 0.85 } = opts;
  try {
    switch (config.gen.provider) {
      case 'gemini': return await callGemini(system, user, temperature);
      case 'groq': return await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        config.gen.groqKey, config.gen.groqModel, system, user, maxTokens, temperature);
      case 'openai': return await callOpenAICompatible(
        'https://api.openai.com/v1/chat/completions',
        config.gen.openaiKey, config.gen.openaiModel, system, user, maxTokens, temperature);
      case 'anthropic': return await callAnthropic(system, user, maxTokens, temperature);
      default: return null;
    }
  } catch (err) {
    console.error('[llm] generation failed, using local fallback:', (err as Error).message);
    return null;
  }
}

/**
 * Ask the model for JSON; parse it. If no provider is active or anything
 * fails, return the deterministic local fallback. This is the main entry point
 * used by the generator so the whole app works offline & free by default.
 */
export async function generateJSON<T>(
  system: string,
  user: string,
  fallback: () => T,
): Promise<T> {
  const raw = await complete({ system: system + '\n\nReturn ONLY valid JSON, no prose, no code fences.', user });
  if (!raw) return fallback();
  const parsed = parseJson<T | null>(raw, null);
  return parsed ?? fallback();
}

/** Parse a JSON object/array from a model response, tolerating fences/prose. */
export function parseJson<T>(raw: string, fallback: T): T {
  try {
    const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const match = cleaned.match(/[[{][\s\S]*[\]}]/);
    if (!match) return fallback;
    return JSON.parse(match[0]) as T;
  } catch {
    return fallback;
  }
}

// ---- providers ----

async function callGemini(system: string, user: string, temperature: number): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.gen.geminiModel}:generateContent?key=${config.gen.geminiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { temperature, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) throw new Error(`gemini ${res.status}`);
  const data: any = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

async function callOpenAICompatible(
  url: string, key: string, model: string,
  system: string, user: string, maxTokens: number, temperature: number,
): Promise<string> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const data: any = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

async function callAnthropic(system: string, user: string, maxTokens: number, temperature: number): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.gen.anthropicKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.gen.anthropicModel,
      max_tokens: maxTokens,
      temperature,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error(`anthropic ${res.status}`);
  const data: any = await res.json();
  const block = (data?.content ?? []).find((b: any) => b.type === 'text');
  return block?.text ?? '';
}
