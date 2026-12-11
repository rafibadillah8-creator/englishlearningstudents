const assert = require('node:assert/strict');
const test = require('node:test');
const chatHandler = require('../api/chat');

const providerEnvKeys = [
  'GEMINI_API_KEY',
  'GEMINI_MODELS',
  'OPENAI_API_KEY',
  'GROQ_API_KEY',
  'GROQ_MODEL'
];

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

function makeResponse(status, body) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function makeRequest(provider, ip) {
  return {
    method: 'POST',
    headers: {},
    socket: { remoteAddress: ip },
    body: { message: 'How do I say "I already ate" in English?', provider }
  };
}

function makeResult() {
  return {
    english_reply: 'You can say, "I have already eaten."',
    indo_translation: 'Kamu bisa bilang, "Saya sudah makan."',
    grammar_tip_id: '💡 Use the present perfect here.',
    is_mistake: false
  };
}

function makeMockRes() {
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

test('Groq uses the supported default model and parses its response', async () => {
  await withMockedProviders(
    { GROQ_API_KEY: 'test-key' },
    async (url, options) => {
      assert.equal(String(url), 'https://api.groq.com/openai/v1/chat/completions');
      const request = JSON.parse(options.body);
      assert.equal(request.model, 'openai/gpt-oss-20b');
      assert.deepEqual(request.response_format, { type: 'json_object' });
      assert.match(options.body, /You are \\"Milo\\"/);
      return makeResponse(200, {
        choices: [{ message: { content: JSON.stringify(makeResult()) } }]
      });
    },
    async () => {
      const res = makeMockRes();
      const req = makeRequest('groq', 'test-groq-default');
      req.body.assistant_name = 'Milo';
      await chatHandler(req, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, 'groq');
      assert.equal(res.body.english_reply, makeResult().english_reply);
    }
  );
});

test('Auto retries a Gemini 503 and falls back to Groq', async () => {
  const calls = [];
  await withMockedProviders(
    { GEMINI_API_KEY: 'test-key', GROQ_API_KEY: 'test-key' },
    async (url, options) => {
      calls.push(String(url));
      if (String(url).startsWith('https://generativelanguage.googleapis.com/')) {
        return makeResponse(503, { error: { message: 'temporarily unavailable' } });
      }

      const request = JSON.parse(options.body);
      assert.equal(request.model, 'openai/gpt-oss-20b');
      return makeResponse(200, {
        choices: [{ message: { content: JSON.stringify(makeResult()) } }]
      });
    },
    async () => {
      const res = makeMockRes();
      await chatHandler(makeRequest('auto', 'test-auto-fallback'), res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.provider, 'groq');
      assert.equal(calls.length, 4);
      assert.equal(calls.filter((url) => url.includes('gemini-3.8-flash')).length, 2);
      assert.equal(calls.filter((url) => url.includes('gemini-3.5-flash-lite')).length, 1);
    }
  );
});

test('Groq 404 errors identify the selected model and likely cause', async () => {
  await withMockedProviders(
    { GROQ_API_KEY: 'test-key' },
    async () => makeResponse(404, { error: { message: 'not found' } }),
    async () => {
      const res = makeMockRes();
      await chatHandler(makeRequest('groq', 'test-groq-error'), res);
      assert.equal(res.statusCode, 502);
      assert.match(res.body.error, /openai\/gpt-oss-20b/);
      assert.match(res.body.error, /model ID or endpoint was not found/i);
    }
  );
});

test('A selected provider timeout is reported as an upstream timeout', async () => {
  await withMockedProviders(
    { GROQ_API_KEY: 'test-key' },
    async () => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    },
    async () => {
      const res = makeMockRes();
      await chatHandler(makeRequest('groq', 'test-groq-timeout'), res);
      assert.equal(res.statusCode, 502);
      assert.match(res.body.error, /Groq \(openai\/gpt-oss-20b\) returned HTTP 504/i);
      assert.match(res.body.error, /timed out/i);
    }
  );
});
