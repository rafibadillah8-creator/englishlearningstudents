// Vercel Serverless Function: /api/tryout.js
// Anti-Repeat Ranked Question Generator & Server-Side Grader (Anti-Cheat)

const crypto = require('crypto');

function getSigningSecret() {
  if (process.env.TRYOUT_SECRET) return process.env.TRYOUT_SECRET;
  const providerKey = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || 'local-dev-fallback-secret';
  return crypto.createHash('sha256')
    .update(`tryout-signing:${providerKey}`)
    .digest('hex');
}

function hashQuestion(questionText) {
  const normalized = String(questionText || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
}

function signToken(payloadObj) {
  const data = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function calculateRankTier(score) {
  if (score >= 900) return 'Diamond';
  if (score >= 750) return 'Platinum';
  if (score >= 550) return 'Gold';
  if (score >= 300) return 'Silver';
  return 'Bronze';
}

function buildQuestionPrompt(count, seed, seenQuestions) {
  const exclusions = seenQuestions.length
    ? JSON.stringify(seenQuestions.slice(-30))
    : '[]';
  return `Generate exactly ${count} fresh, challenging English & IELTS multiple-choice questions for Indonesian learners.
Unique generation seed: ${seed}
Do not repeat or lightly rephrase any question in this exclusion list: ${exclusions}
Vary topics across irregular verbs and tenses, IELTS vocabulary/collocations, grammar and sentence structure, and short reading comprehension.
Every question must have four distinct options and exactly one correct answer. Keep explanations accurate and concise.

Return ONLY valid JSON with this structure (no markdown):
{
  "questions": [
    {
      "category": "V1-V2-V3 | Grammar | IELTS Vocab | Reading",
      "question": "Clear question text in English",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation_id": "Penjelasan singkat dalam Bahasa Indonesia.",
      "explanation_en": "Brief explanation in English."
    }
  ]
}`;
}

function parseGeneratedQuestions(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed.questions)) throw new Error('INVALID_QUESTIONS_FORMAT');

  return parsed.questions.map((item) => {
    if (!item || typeof item.question !== 'string' || !Array.isArray(item.options)) return null;
    const options = item.options.slice(0, 4).map((option) => String(option || '').trim());
    const correctIndex = Number(item.correct_index);
    if (
      item.question.trim().length < 8 ||
      options.length !== 4 ||
      options.some((option) => !option) ||
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex > 3
    ) return null;

    return {
      category: String(item.category || 'English').slice(0, 40),
      question: item.question.trim().slice(0, 500),
      options,
      correct_index: correctIndex,
      explanation_id: String(item.explanation_id || '').slice(0, 500),
      explanation_en: String(item.explanation_en || '').slice(0, 500)
    };
  }).filter(Boolean);
}

async function generateQuestionsFromGemini({ count, seed, seenQuestions }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = (process.env.GEMINI_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite')
    .split(',')[0].trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildQuestionPrompt(count, seed, seenQuestions) }] }],
      generationConfig: {
        temperature: 1.1,
        maxOutputTokens: 3000,
        responseMimeType: 'application/json'
      }
    })
  });
  if (!response.ok) throw new Error(`Google Gemini returned HTTP ${response.status} for ${model}.`);
  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return { provider: 'gemini', model, questions: parseGeneratedQuestions(rawText).slice(0, count) };
}

async function generateQuestionsFromGroq({ count, seed, seenQuestions }) {
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: buildQuestionPrompt(count, seed, seenQuestions) }],
      temperature: 1,
      max_tokens: 3000,
      response_format: { type: 'json_object' }
    })
  });
  if (!response.ok) throw new Error(`Groq returned HTTP ${response.status} for ${model}.`);
  const data = await response.json();
  const rawText = data?.choices?.[0]?.message?.content;
  return { provider: 'groq', model, questions: parseGeneratedQuestions(rawText).slice(0, count) };
}

function shuffleQuestions(questions) {
  const shuffled = questions.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

async function generateFreshQuestions({ seenHashes, seenQuestions, seed }) {
  const providers = [];
  if (process.env.GEMINI_API_KEY) providers.push(generateQuestionsFromGemini);
  if (process.env.GROQ_API_KEY) providers.push(generateQuestionsFromGroq);
  if (providers.length === 0) {
    const err = new Error('NO_GENERATION_PROVIDERS');
    err.code = 'NO_GENERATION_PROVIDERS';
    throw err;
  }

  const initialCount = providers.length > 1 ? 5 : 10;
  const firstRound = await Promise.allSettled(providers.map((generate, index) => generate({
    count: initialCount,
    seed: `${seed}-${index}`,
    seenQuestions
  })));
  const successful = firstRound
    .filter((result) => result.status === 'fulfilled' && result.value.questions.length > 0)
    .map((result) => result.value);

  if (successful.length === 0) {
    const err = new Error('ALL_QUESTION_MODELS_FAILED');
    err.cause = firstRound.find((result) => result.status === 'rejected')?.reason;
    throw err;
  }

  const seen = new Set(seenHashes);
  const uniqueQuestions = [];
  const addFreshQuestions = (batches) => {
    for (const batch of batches) {
      for (const question of batch.questions) {
        const hash = hashQuestion(question.question);
        if (seen.has(hash)) continue;
        seen.add(hash);
        uniqueQuestions.push({ ...question, hash, provider: batch.provider });
      }
    }
  };
  addFreshQuestions(successful);

  const successfulProviders = successful.map((batch) => (
    batch.provider === 'gemini' ? generateQuestionsFromGemini : generateQuestionsFromGroq
  ));
  if (uniqueQuestions.length < 10) {
    const exclusionList = [...seenQuestions, ...uniqueQuestions.map((question) => question.question)];
    const countPerProvider = Math.max(1, Math.ceil((10 - uniqueQuestions.length) / successfulProviders.length));
    const secondRound = await Promise.allSettled(successfulProviders.map((generate, index) => generate({
      count: countPerProvider,
      seed: `${seed}-fresh-${index}`,
      seenQuestions: exclusionList
    })));
    const moreSuccessful = secondRound
      .filter((result) => result.status === 'fulfilled')
      .map((result) => result.value);
    addFreshQuestions(moreSuccessful);
  }

  if (uniqueQuestions.length < 10) {
    const err = new Error('NOT_ENOUGH_UNIQUE_QUESTIONS');
    err.code = 'NOT_ENOUGH_UNIQUE_QUESTIONS';
    throw err;
  }

  return {
    questions: shuffleQuestions(uniqueQuestions).slice(0, 10),
    modelsUsed: Array.from(new Set(uniqueQuestions.map((question) => question.provider)))
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const action = body.action;

    if (action === 'start') {
      const seenHashes = Array.isArray(body.seen_question_hashes)
        ? body.seen_question_hashes.filter((hash) => typeof hash === 'string' && /^[a-f0-9]{16}$/i.test(hash)).slice(-200)
        : [];
      const seenQuestions = Array.isArray(body.seen_questions)
        ? body.seen_questions
          .filter((question) => typeof question === 'string' && question.trim())
          .slice(-30)
          .map((question) => question.trim().slice(0, 220))
        : [];
      const seed = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}`;
      const generated = await generateFreshQuestions({ seenHashes, seenQuestions, seed });
      const uniqueQuestions = generated.questions;

      // Strip answers & explanations before sending to browser (Anti-Cheat)
      const clientQuestions = uniqueQuestions.map((q, idx) => ({
        index: idx,
        category: q.category || 'English',
        question: q.question,
        options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
        hash: q.hash
      }));

      // Sign answer key on server
      const tokenPayload = {
        issuedAt: Date.now(),
        hashes: uniqueQuestions.map((q) => q.hash),
        answerKey: uniqueQuestions.map((q) => Number(q.correct_index) || 0),
        explanations: uniqueQuestions.map((q) => ({
          id: q.explanation_id || '',
          en: q.explanation_en || ''
        }))
      };

      const sessionToken = signToken(tokenPayload);
      return res.status(200).json({
        session_token: sessionToken,
        questions: clientQuestions,
        models_used: generated.modelsUsed,
        time_limit_seconds: 300
      });
    }

    if (action === 'submit') {
      const tokenData = verifyToken(body.session_token);
      if (!tokenData) {
        return res.status(400).json({ error: 'Invalid or tampered tryout session token.' });
      }

      // Check token expiry (35 minutes max)
      if (Date.now() - tokenData.issuedAt > 35 * 60 * 1000) {
        return res.status(400).json({ error: 'Tryout session expired. Please start a new test.' });
      }

      const userAnswers = Array.isArray(body.answers) ? body.answers : [];
      const serverElapsed = Math.max(1, Math.round((Date.now() - tokenData.issuedAt) / 1000));
      const total = tokenData.answerKey.length;
      let correctCount = 0;

      const results = tokenData.answerKey.map((correctIdx, idx) => {
        const userAns = typeof userAnswers[idx] === 'number' ? userAnswers[idx] : -1;
        const isCorrect = userAns === correctIdx;
        if (isCorrect) correctCount += 1;
        return {
          index: idx,
          user_answer: userAns,
          correct_answer: correctIdx,
          is_correct: isCorrect,
          explanation_id: tokenData.explanations[idx]?.id || '',
          explanation_en: tokenData.explanations[idx]?.en || ''
        };
      });

      // Calculate Rank Points (RP): accuracy (up to 900) + speed bonus (up to 150)
      const accuracyPoints = Math.round((correctCount / total) * 900);
      const speedBonus = correctCount >= 5 && serverElapsed < 240
        ? Math.round(((240 - serverElapsed) / 240) * 150)
        : 0;
      const totalScore = Math.min(1050, accuracyPoints + speedBonus);
      const rankTier = calculateRankTier(totalScore);

      return res.status(200).json({
        score: totalScore,
        correct_count: correctCount,
        total,
        elapsed_seconds: serverElapsed,
        rank_tier: rankTier,
        results,
        new_hashes: tokenData.hashes
      });
    }

    return res.status(400).json({ error: 'Invalid action. Use "start" or "submit".' });
  } catch (err) {
    if (err.code === 'NO_GENERATION_PROVIDERS') {
      return res.status(500).json({
        error: 'Configure at least one of GEMINI_API_KEY or GROQ_API_KEY on the server to generate Ranked Tryout questions.'
      });
    }
    if (err.code === 'NOT_ENOUGH_UNIQUE_QUESTIONS') {
      return res.status(503).json({
        error: 'The models could not create 10 new unique questions this time. Please generate another set and try again.'
      });
    }
    if (err.message === 'ALL_QUESTION_MODELS_FAILED') {
      const detail = err.cause?.message || 'Both configured question providers failed.';
      console.error('Ranked Tryout providers failed:', detail);
      return res.status(502).json({
        error: `Question providers failed: ${detail} Check the configured API keys and try again.`
      });
    }
    console.error('Tryout API error:', err);
    return res.status(500).json({
      error: 'Failed to process tryout request. Please try again.'
    });
  }
};
