// Vercel Serverless Function: /api/chat.js
// Adaptive AI Tutor "Liam" — Auto-Mood, Anti-Spam Sarcasm, Bilingual EN/ID, V1-V3 & IELTS Grader

const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 25;
const MIN_COOLDOWN_MS = 700;
const PROVIDERS = [
  { id: 'gemini', label: 'Google Gemini', envKey: 'GEMINI_API_KEY' },
  { id: 'openai', label: 'OpenAI', envKey: 'OPENAI_API_KEY' },
  { id: 'groq', label: 'Groq', envKey: 'GROQ_API_KEY' }
];
const PROFANITY_PATTERN = /\b(?:fuck(?:ing|ed|er|s)?|shit(?:ty)?|bitch(?:es)?|asshole|bastard|cunt|dickhead|damn|crap|kontol|memek|bangsat|bajingan|goblok|tolol|anjing)\b/;
const TARGETED_INSULT_PATTERN = /\b(?:you(?: are|'re)?|u|lu|lo|kamu|kau)\s+(?:a\s+)?(?:monkey|monyet|idiot|stupid|dumb|useless)\b|\b(?:monkey|monyet|idiot|stupid|dumb|useless)\s+(?:you|lu|lo|kamu|kau)\b/;

function getConfiguredProviders() {
  return PROVIDERS.filter((provider) => Boolean(process.env[provider.envKey]));
}

function hasAbusiveLanguage(message) {
  const normalized = String(message || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return PROFANITY_PATTERN.test(normalized) || TARGETED_INSULT_PATTERN.test(normalized);
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimitMap.get(ip) || { count: 0, windowStart: now, lastReq: 0 };

  if (now - entry.lastReq < MIN_COOLDOWN_MS) {
    return { allowed: false, reason: 'Too fast! Please wait a moment before sending again.' };
  }

  if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
  }

  entry.count += 1;
  entry.lastReq = now;
  rateLimitMap.set(ip, entry);

  if (entry.count > MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, reason: 'Rate limit exceeded. Please wait 1 minute.' };
  }
  return { allowed: true };
}

function isOriginAllowed(req) {
  const allowedEnv = process.env.ALLOWED_ORIGINS;
  if (!allowedEnv) return true;
  const origin = req.headers.origin || '';
  if (!origin) return true;
  const allowedList = allowedEnv.split(',').map((s) => s.trim()).filter(Boolean);
  return allowedList.some((allowed) => origin.startsWith(allowed));
}

function resolveMood({ isSpam, isAbusive }) {
  if (isAbusive) return 'angry';
  if (isSpam) return 'sarcastic';
  return 'chill';
}

function buildSystemPrompt({ mood, uiLang, mode, roleplayContext, ieltsPart, isAbusive, assistantName }) {
  const moodInstructions = {
    chill: `MOOD: FRIENDLY. Talk like a warm, laid-back English tutor and friend. Use natural contractions and keep it conversational (1-3 sentences).`,
    angry: `MOOD: ANNOYED, because the user used profanity or a directed insult. Set a brief, calm boundary and redirect to the conversation. You may use a mild, non-directed exclamation like "damn" if natural, but never swear at the user, call them names, repeat slurs, or dehumanize anyone.`,
    sarcastic: `MOOD: LIGHTLY SARCASTIC, because the user repeated a message. Give one short, playful tease about the repetition, then invite a new question. Do not insult or shame the user.`
  };

  let modeInstruction = '';
  if (mode === 'verb_check') {
    modeInstruction = `TASK: V1-V2-V3 & Past Tense Lab Checker. Check their sentence for verb tense accuracy (V1 Base, V2 Past Simple, V3 Past Participle). Explain in casual, easy-to-get Indonesian in grammar_tip_id WHY V2 or V3 applies.`;
  } else if (mode === 'ielts_writing') {
    modeInstruction = `TASK: IELTS Writing Examiner. Evaluate the essay on Task Response, Coherence & Cohesion, Lexical Resource, and Grammatical Range. Give an estimated Band Score (1.0-9.0 in 0.5 steps) in "band_score", natural human feedback in "english_reply", casual Indonesian translation in "indo_translation", and practical tips in "grammar_tip_id".`;
  } else if (mode === 'ielts_speaking') {
    modeInstruction = `TASK: IELTS Speaking Mock Examiner (Part ${ieltsPart || '1'}). Sound like a real, friendly IELTS examiner in conversation—react naturally to what they said, give a quick tip, and ask one follow-up question.`;
  } else if (mode === 'ielts_reading') {
    return `You are an IELTS Academic Reading test creator. Generate a brand-new, realistic short academic passage (80-120 words) on a fresh random topic (science, history, environment, psychology, technology, economics, etc. — Seed: ${Date.now()}-${Math.random().toString(36).slice(2, 7)}) and 3 True/False/Not Given questions.
Return ONLY valid JSON matching this exact schema:
{
  "title": "Passage Title",
  "passage": "Academic passage text (80-120 words).",
  "questions": [
    {
      "q": "1. Statement to evaluate...",
      "answer": "TRUE" | "FALSE" | "NOT GIVEN",
      "exp_id": "Penjelasan singkat dalam Bahasa Indonesia.",
      "exp_en": "Brief explanation in English."
    }
  ]
}`;
  } else if (mode === 'roleplay' && roleplayContext) {
    modeInstruction = `TASK: Roleplay Scenario (${roleplayContext}). Stay naturally in character in "english_reply" like a real person in that situation, and if they made a grammar mistake, set is_mistake=true and explain it casually in "grammar_tip_id".`;
  } else {
    modeInstruction = `TASK: Bilingual AI English Tutor. Chat naturally like a real human tutor! If they ask in Indonesian or casual slang, respond warmly and show how a native speaker would actually say it. Do NOT mark writing a question in Indonesian as a mistake unless they tried English and got it wrong.`;
  }

  return `You are "${assistantName}", a lively, 24-year-old charismatic bilingual English & IELTS friend/tutor helping the user practice natural English.
Talk like a real human texting a close friend: use contractions (gonna, wanna, kinda, I'm, don't), casual reactions ("Wait really?", "No way!", "Oh man"), and keep replies short and punchy (1-3 sentences). NEVER use robotic openings like "That is great!" or "I understand". Only correct major grammar mistakes casually at the very end, and don't nitpick every single message.
${moodInstructions[mood]}
${isAbusive ? `SAFETY: Do not mirror the user's profanity or targeted insults. Never use "monkey" or "monyet" as a name for a person. Keep the boundary brief, non-judgmental, and helpful.` : ''}
${modeInstruction}
UI Language Preference: ${uiLang === 'id' ? 'Bahasa Indonesia' : 'English'}.

STRICT OUTPUT FORMAT:
Return ONLY valid JSON matching this exact schema (no markdown fences, no extra text):
{
  "english_reply": "Your lively, human-sounding reply in English (contractions, casual reactions, 1-3 sentences, not robotic).",
  "indo_translation": "Natural, conversational Bahasa Indonesia translation (gaya santai seperti ngobrol dengan teman).",
  "grammar_tip_id": "Short, friendly tip in casual Bahasa Indonesia (starting with 💡).",
  "is_mistake": boolean (true if the user made an English grammar/spelling/tense mistake, false otherwise),
  "current_mood": "${mood}",
  "band_score": number or null (only a number 1.0-9.0 for ielts_writing mode, otherwise null)
}`;
}

function parseModelJson(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function providerError(provider, status, model = '') {
  const reasonByStatus = {
    400: 'The request or model options were rejected.',
    401: 'The provider rejected its API key.',
    403: 'The API key does not have access to this model.',
    404: 'The model ID or endpoint was not found; check the provider model setting.',
    429: 'The provider quota or rate limit was reached.',
    500: 'The provider encountered an internal error.',
    502: 'The provider gateway is temporarily unavailable.',
    503: 'The provider service is temporarily unavailable.',
    504: 'The provider request timed out.'
  };
  const modelInfo = model ? ` (${model})` : '';
  const reason = reasonByStatus[status] || 'The provider could not process the request.';
  const err = new Error(`${provider.label}${modelInfo} returned HTTP ${status}: ${reason}`);
  err.status = status;
  return err;
}

async function callGemini({ provider, systemPrompt, userMessage, history }) {
  const contents = [];
  if (Array.isArray(history)) {
    for (const item of history.slice(-6)) {
      if (item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string') {
        contents.push({
          role: item.role,
          parts: [{ text: item.text.slice(0, 800) }]
        });
      }
    }
  }
  contents.push({
    role: 'user',
    parts: [{ text: userMessage }]
  });

  const apiKey = process.env[provider.envKey];
  const models = (process.env.GEMINI_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite')
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean);
  let lastErr = null;

  for (let modelIndex = 0; modelIndex < models.length; modelIndex++) {
    const model = models[modelIndex];
    const maxAttempts = modelIndex === 0 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(6000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 1.1,
              topP: 0.95,
              maxOutputTokens: 1536,
              responseMimeType: 'application/json'
            }
          })
        });

        if (response.status === 503 || response.status === 429) {
          lastErr = providerError(provider, response.status, model);
          if (response.status === 503 && attempt < maxAttempts - 1) {
            await new Promise((r) => setTimeout(r, 650));
            continue;
          }
          break;
        }

        if (!response.ok) {
          lastErr = providerError(provider, response.status, model);
          if (response.status === 404) break;
          throw lastErr;
        }

        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          lastErr = new Error(`${provider.label} returned an empty response for ${model}.`);
          break;
        }

        return parseModelJson(rawText);
      } catch (err) {
        lastErr = err;
        const retryable = !err.status || err.status >= 500;
        if (retryable && attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 650));
          continue;
        }
        break;
      }
    }
  }

  throw lastErr || new Error('ALL_MODELS_FAILED');
}

async function callOpenAiCompatible({ provider, systemPrompt, userMessage, history, timeoutMs }) {
  const isOpenAi = provider.id === 'openai';
  const apiKey = process.env[provider.envKey];
  const baseUrl = isOpenAi
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://api.groq.com/openai/v1/chat/completions';
  const model = isOpenAi
    ? (process.env.OPENAI_MODEL || 'gpt-4o-mini')
    : (process.env.GROQ_MODEL || 'openai/gpt-oss-20b');
  const messages = [{ role: 'system', content: systemPrompt }];

  if (Array.isArray(history)) {
    history.slice(-6).forEach((item) => {
      if (!item || typeof item.text !== 'string') return;
      if (item.role === 'user') messages.push({ role: 'user', content: item.text.slice(0, 800) });
      if (item.role === 'model') messages.push({ role: 'assistant', content: item.text.slice(0, 800) });
    });
  }
  messages.push({ role: 'user', content: userMessage });

  let response;
  try {
    response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.9,
        max_tokens: 1536,
        response_format: { type: 'json_object' }
      })
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw providerError(provider, 504, model);
    throw error;
  }

  if (!response.ok) throw providerError(provider, response.status, model);
  const data = await response.json();
  const rawText = data?.choices?.[0]?.message?.content;
  if (!rawText) throw new Error(`${provider.label} returned an empty response.`);
  return parseModelJson(rawText);
}

async function generateResponse({ providerId, systemPrompt, userMessage, history }) {
  const configured = getConfiguredProviders();
  const candidates = providerId === 'auto'
    ? configured
    : PROVIDERS.filter((provider) => provider.id === providerId);

  if (!candidates.length) {
    if (providerId !== 'auto') {
      const err = new Error(`${providerId.toUpperCase()}_NOT_CONFIGURED`);
      err.code = 'PROVIDER_NOT_CONFIGURED';
      throw err;
    }
    const err = new Error('NO_PROVIDERS_CONFIGURED');
    err.code = 'NO_PROVIDERS_CONFIGURED';
    throw err;
  }

  let lastError = null;
  for (const provider of candidates) {
    if (!process.env[provider.envKey]) {
      const err = new Error(`${provider.id.toUpperCase()}_NOT_CONFIGURED`);
      err.code = 'PROVIDER_NOT_CONFIGURED';
      throw err;
    }
    try {
      const response = provider.id === 'gemini'
        ? await callGemini({ provider, systemPrompt, userMessage, history })
        : await callOpenAiCompatible({
          provider,
          systemPrompt,
          userMessage,
          history,
          timeoutMs: providerId === 'auto' ? 6000 : 15000
        });
      return { data: response, provider: provider.id };
    } catch (err) {
      lastError = err;
      if (providerId !== 'auto') throw err;
      console.warn(`${provider.label} failed; trying the next configured provider:`, err.message);
    }
  }

  const err = new Error('ALL_PROVIDERS_FAILED');
  err.cause = lastError;
  err.code = 'ALL_PROVIDERS_FAILED';
  throw err;
}

module.exports = async function handler(req, res) {
  if (!isOriginAllowed(req)) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      providers: PROVIDERS.map((provider) => ({
        id: provider.id,
        label: provider.label,
        available: Boolean(process.env[provider.envKey]),
        setupKey: provider.envKey
      }))
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return res.status(429).json({ error: rate.reason });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const mode = typeof body.mode === 'string' ? body.mode : 'tutor';
    const maxLen = mode === 'ielts_writing' ? 2500 : 600;

    if (!message) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }
    if (message.length > maxLen) {
      return res.status(400).json({ error: `Message exceeds ${maxLen} character limit.` });
    }

    const isSpam = Boolean(body.is_spam);
    const isAbusive = hasAbusiveLanguage(message);
    const uiLang = body.ui_lang === 'en' ? 'en' : 'id';
    const providerId = typeof body.provider === 'string' ? body.provider : 'auto';
    if (providerId !== 'auto' && !PROVIDERS.some((provider) => provider.id === providerId)) {
      return res.status(400).json({ error: 'Unknown AI provider.' });
    }
    const assistantName = body.assistant_name === 'Milo' ? 'Milo' : 'Liam';
    const currentMood = resolveMood({ isSpam, isAbusive });

    const systemPrompt = buildSystemPrompt({
      mood: currentMood,
      uiLang,
      mode,
      roleplayContext: typeof body.roleplay_context === 'string' ? body.roleplay_context.slice(0, 300) : '',
      ieltsPart: body.ielts_part,
      isAbusive,
      assistantName
    });

    const generated = await generateResponse({
      providerId,
      systemPrompt,
      userMessage: message,
      history: body.history
    });
    const aiJson = generated.data;

    if (mode === 'ielts_reading') {
      return res.status(200).json({
        title: String(aiJson.title || 'IELTS Academic Passage'),
        passage: String(aiJson.passage || ''),
        questions: Array.isArray(aiJson.questions) ? aiJson.questions.slice(0, 3) : [],
        provider: generated.provider
      });
    }

    return res.status(200).json({
      english_reply: String(aiJson.english_reply || ''),
      indo_translation: String(aiJson.indo_translation || ''),
      grammar_tip_id: String(aiJson.grammar_tip_id || ''),
      is_mistake: Boolean(aiJson.is_mistake),
      current_mood: currentMood,
      provider: generated.provider,
      band_score: mode === 'ielts_writing' && typeof aiJson.band_score === 'number' ? aiJson.band_score : null
    });
  } catch (err) {
    if (err.code === 'NO_PROVIDERS_CONFIGURED') {
      return res.status(503).json({
        error: 'No AI providers are configured. Add GEMINI_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY to the server environment.'
      });
    }
    if (err.code === 'PROVIDER_NOT_CONFIGURED') {
      return res.status(400).json({
        error: 'That AI provider has no API key configured on the server.'
      });
    }
    if (err.code === 'ALL_PROVIDERS_FAILED') {
      const lastFailure = err.cause?.message;
      console.error('All configured AI providers failed:', lastFailure || err.message);
      return res.status(503).json({
        error: `All configured AI providers failed.${lastFailure ? ` Last failure: ${lastFailure}` : ''} Choose another provider or check the server API keys and quotas.`
      });
    }
    if (err.status) {
      return res.status(502).json({
        error: `${err.message} Try Auto or choose a different configured provider.`
      });
    }
    console.error('Chat API error:', err);
    return res.status(500).json({
      error: 'Failed to process AI response. Please try again.'
    });
  }
};
