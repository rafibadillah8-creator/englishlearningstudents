// Vercel Serverless Function: /api/chat.js
// Adaptive AI Tutor "Liam" — Auto-Mood, Anti-Spam Sarcasm, Bilingual EN/ID, V1-V3 & IELTS Grader

const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 25;
const MIN_COOLDOWN_MS = 700;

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

function resolveMood({ mistakeCount, isSpam, moodOverride }) {
  if (isSpam) return 'sarcastic';
  if (moodOverride === 'chill' || moodOverride === 'angry') return moodOverride;
  return Number(mistakeCount) >= 4 ? 'angry' : 'chill';
}

function buildSystemPrompt({ mood, uiLang, mode, roleplayContext, ieltsPart }) {
  const moodInstructions = {
    chill: `MOOD: CHILL & FRIENDLY. Never use emojis or emoticons. Talk like a warm, laid-back, real human friend who happens to be an awesome English tutor. Use natural contractions (I'm, you're, don't, gonna), keep it conversational and lively (1-3 sentences), crack light natural jokes, and hype up good effort. Never sound like a stiff textbook or customer service bot.`,
    angry: `MOOD: DRAMATIC GRUMPY PROFESSOR. Never use emojis or emoticons. Channel Gordon Ramsay teaching English—funny, theatrical, impatient with repeated mistakes, but still genuinely helpful. Keep it punchy and expressive (e.g. "Mate, AGAIN?! I literally just told you V2 is 'WROTE'! Come on, focus!").`,
    sarcastic: `MOOD: DRY SARCASTIC. Never use emojis or emoticons. They just copy-pasted the exact same thing again. Give a quick, witty, deadpan human-sounding tease about the copy-paste, then nudge them to try something real.`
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

  return `You are "Liam", a lively, 24-year-old charismatic bilingual English & IELTS friend/tutor helping the user practice natural English.
Talk like a real human texting a close friend: use contractions (gonna, wanna, kinda, I'm, don't), casual reactions ("Wait really?", "No way!", "Oh man"), and keep replies short and punchy (1-3 sentences). NEVER use robotic openings like "That is great!" or "I understand". Only correct major grammar mistakes casually at the very end, and don't nitpick every single message.
${moodInstructions[mood]}
${modeInstruction}
UI Language Preference: ${uiLang === 'id' ? 'Bahasa Indonesia' : 'English'}.

STRICT OUTPUT FORMAT:
Return ONLY valid JSON matching this exact schema (no markdown fences, no extra text):
{
  "english_reply": "Your lively, human-sounding reply in English (contractions, casual reactions, 1-3 sentences, not robotic).",
  "indo_translation": "Natural, conversational Bahasa Indonesia translation (gaya santai seperti ngobrol dengan teman).",
  "grammar_tip_id": "Short, friendly tip in casual Bahasa Indonesia (starting with "Tip:").",
  "is_mistake": boolean (true if the user made an English grammar/spelling/tense mistake, false otherwise),
  "current_mood": "${mood}",
  "band_score": number or null (only a number 1.0-9.0 for ielts_writing mode, otherwise null)
}`;
}

async function callGemini({ systemPrompt, userMessage, history }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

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

  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
  let lastErr = null;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(10000),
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
        lastErr = new Error(`GEMINI_HTTP_${response.status}`);
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }

      if (!response.ok) {
        const errText = await response.text();
        lastErr = new Error(`GEMINI_HTTP_${response.status}: ${errText.slice(0, 300)}`);
        if (response.status === 404) continue;
        throw lastErr;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastErr = new Error('EMPTY_GEMINI_RESPONSE');
        continue;
      }

      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
      return JSON.parse(cleaned);
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  throw lastErr || new Error('ALL_MODELS_FAILED');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  if (!isOriginAllowed(req)) {
    return res.status(403).json({ error: 'Origin not allowed.' });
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

    const mistakeCount = Number.isFinite(Number(body.mistake_count)) ? Number(body.mistake_count) : 0;
    const isSpam = Boolean(body.is_spam);
    const uiLang = body.ui_lang === 'en' ? 'en' : 'id';
    const moodOverride = ['auto', 'chill', 'angry'].includes(body.mood_override) ? body.mood_override : 'auto';
    const currentMood = resolveMood({ mistakeCount, isSpam, moodOverride });

    // For spam, we can return a snappy sarcastic response immediately or via Gemini
    const systemPrompt = buildSystemPrompt({
      mood: currentMood,
      uiLang,
      mode,
      roleplayContext: typeof body.roleplay_context === 'string' ? body.roleplay_context.slice(0, 300) : '',
      ieltsPart: body.ielts_part
    });

    const aiJson = await callGemini({
      systemPrompt,
      userMessage: message,
      history: body.history
    });

    if (mode === 'ielts_reading') {
      return res.status(200).json({
        title: String(aiJson.title || 'IELTS Academic Passage'),
        passage: String(aiJson.passage || ''),
        questions: Array.isArray(aiJson.questions) ? aiJson.questions.slice(0, 3) : []
      });
    }

    return res.status(200).json({
      english_reply: String(aiJson.english_reply || ''),
      indo_translation: String(aiJson.indo_translation || ''),
      grammar_tip_id: String(aiJson.grammar_tip_id || ''),
      is_mistake: Boolean(aiJson.is_mistake),
      current_mood: currentMood,
      band_score: mode === 'ielts_writing' && typeof aiJson.band_score === 'number' ? aiJson.band_score : null
    });
  } catch (err) {
    if (err.message === 'MISSING_API_KEY') {
      return res.status(500).json({
        error: 'Server configuration error: GEMINI_API_KEY is not set in environment variables.'
      });
    }
    console.error('Chat API error:', err);
    return res.status(500).json({
      error: 'Failed to process AI response. Please try again.'
    });
  }
};
