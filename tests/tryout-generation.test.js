const assert = require('node:assert/strict');
const test = require('node:test');
const tryoutHandler = require('../api/tryout');

const providerEnvKeys = ['GEMINI_API_KEY', 'GEMINI_MODELS', 'GROQ_API_KEY', 'GROQ_MODEL', 'TRYOUT_SECRET'];

async function withMockedProviders(env, fetchMock, run) {
  const previousEnv = Object.fromEntries(
    providerEnvKeys.map((key) => [key, process.env[key]])
  );
  const previousFetch = global.fetch;

  for (const key of providerEnvKeys) {
    if (Object.prototype.hasOwnProperty.call(env, key)) {
      if (env[key] === null) delete process.env[key];
      else process.env[key] = env[key];
    } else {
      delete process.env[key];
    }
  }
  global.fetch = fetchMock;

  try {
    await run();
  } finally {
    global.fetch = previousFetch;
    for (const key of providerEnvKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
  }
}

function makeQuestions(prefix, count, duplicate = false) {
  return Array.from({ length: count }, (_, index) => {
    const number = duplicate ? 1 : index + 1;
    return {
      category: 'Grammar',
      question: `${prefix} question ${number}: choose the correct sentence.`,
      options: ['She has gone.', 'She have went.', 'She goes yesterday.', 'She going.'],
      correct_index: 0,
      explanation_id: 'Subjek ini memakai has dan V3.',
      explanation_en: 'Use has with the past participle.'
    };
  });
}

function mockedProviderResponse(provider, questions) {
  const content = JSON.stringify({ questions });
  if (provider === 'gemini') {
    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: content }] } }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  return new Response(JSON.stringify({
    choices: [{ message: { content } }]
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

function makeRequest(body, ip) {
  return { method: 'POST', headers: {}, socket: { remoteAddress: ip }, body };
}

function makeResponse() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('Ranked Tryout combines Gemini and Groq and remembers the generated set', async () => {
  let generation = 0;
  const calls = [];
  await withMockedProviders(
    { GEMINI_API_KEY: 'test-gemini-key', GROQ_API_KEY: 'test-groq-key' },
    async (url, options) => {
      const requestUrl = String(url);
      const provider = requestUrl.startsWith('https://generativelanguage.googleapis.com/')
        ? 'gemini'
        : 'groq';
      calls.push(provider);
      const requestBody = JSON.parse(options.body);
      const prompt = provider === 'gemini'
        ? requestBody.contents[0].parts[0].text
        : requestBody.messages[0].content;
      const count = Number(prompt.match(/Generate exactly (\d+)/)[1]);
      const hasHistory = !prompt.includes('list: []');
      const prefix = generation > 0 || hasHistory ? `Fresh ${provider}` : provider;
      return mockedProviderResponse(provider, makeQuestions(prefix, count));
    },
    async () => {
      const firstRes = makeResponse();
      await tryoutHandler(makeRequest({ action: 'start' }, 'test-combine-first'), firstRes);
      generation += 1;

      assert.equal(firstRes.statusCode, 200);
      assert.deepEqual(new Set(firstRes.body.models_used), new Set(['gemini', 'groq']));
      assert.equal(firstRes.body.questions.length, 10);
      assert.equal(new Set(firstRes.body.questions.map((question) => question.hash)).size, 10);
      assert.ok(firstRes.body.questions.every((question) => !('correct_index' in question)));
      assert.deepEqual(
        new Set(firstRes.body.questions.map((question) => question.question.split(' ')[0])),
        new Set(['gemini', 'groq'])
      );
      assert.equal(firstRes.body.questions.filter((question) => question.question.startsWith('gemini ')).length, 5);
      assert.equal(firstRes.body.questions.filter((question) => question.question.startsWith('groq ')).length, 5);
      assert.deepEqual(new Set(calls), new Set(['gemini', 'groq']));

      const secondRes = makeResponse();
      await tryoutHandler(makeRequest({
        action: 'start',
        seen_question_hashes: firstRes.body.questions.map((question) => question.hash),
        seen_questions: firstRes.body.questions.map((question) => question.question)
      }, 'test-combine-second'), secondRes);

      assert.equal(secondRes.statusCode, 200);
      assert.equal(secondRes.body.questions.length, 10);
      assert.equal(
        secondRes.body.questions.some((question) => firstRes.body.questions.some((previous) => previous.hash === question.hash)),
        false
      );
      assert.ok(secondRes.body.questions.every((question) => question.question.startsWith('Fresh ')));
    }
  );
});

test('Ranked Tryout fails clearly rather than padding a set with repeats', async () => {
  await withMockedProviders(
    { GEMINI_API_KEY: 'test-gemini-key', GROQ_API_KEY: 'test-groq-key' },
    async (url, options) => {
      const provider = String(url).startsWith('https://generativelanguage.googleapis.com/')
        ? 'gemini'
        : 'groq';
      const requestBody = JSON.parse(options.body);
      const prompt = provider === 'gemini'
        ? requestBody.contents[0].parts[0].text
        : requestBody.messages[0].content;
      const count = Number(prompt.match(/Generate exactly (\d+)/)[1]);
      return mockedProviderResponse(provider, makeQuestions('Repeated', count, true));
    },
    async () => {
      const res = makeResponse();
      await tryoutHandler(makeRequest({ action: 'start' }, 'test-no-padding'), res);
      assert.equal(res.statusCode, 503);
      assert.match(res.body.error, /could not create 10 new unique questions/i);
    }
  );
});

test('Ranked Tryout can generate ten questions from the only configured provider', async () => {
  await withMockedProviders(
    { GROQ_API_KEY: 'test-groq-key' },
    async (url, options) => {
      assert.equal(String(url), 'https://api.groq.com/openai/v1/chat/completions');
      const requestBody = JSON.parse(options.body);
      const count = Number(requestBody.messages[0].content.match(/Generate exactly (\d+)/)[1]);
      assert.equal(count, 10);
      return mockedProviderResponse('groq', makeQuestions('Groq', count));
    },
    async () => {
      const res = makeResponse();
      await tryoutHandler(makeRequest({ action: 'start' }, 'test-groq-only'), res);
      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.body.models_used, ['groq']);
      assert.equal(res.body.questions.length, 10);
    }
  );
});
