const assert = require('node:assert/strict');
const test = require('node:test');
const ttsHandler = require('../api/tts');

function makeMockRes() {
  return {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    send(body) {
      this.body = body;
      return this;
    }
  };
}

test('TTS provider discovery reports availability without exposing credentials', async () => {
  const previousKeys = {
    ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY,
    CARTESIA_API_KEY: process.env.CARTESIA_API_KEY
  };
  try {
    process.env.ELEVENLABS_API_KEY = 'test-eleven-secret';
    process.env.CARTESIA_API_KEY = 'test-cartesia-secret';
    const configuredRes = makeMockRes();
    await ttsHandler({ method: 'GET' }, configuredRes);

    assert.equal(configuredRes.statusCode, 200);
    assert.deepEqual(configuredRes.body.providers, [
      { id: 'elevenlabs', label: 'ElevenLabs', available: true },
      { id: 'cartesia', label: 'Cartesia', available: true },
      { id: 'browser', label: 'Browser voice', available: true }
    ]);
    const publicResponse = JSON.stringify(configuredRes.body);
    assert.equal(publicResponse.includes('test-eleven-secret'), false);
    assert.equal(publicResponse.includes('test-cartesia-secret'), false);

    delete process.env.ELEVENLABS_API_KEY;
    delete process.env.CARTESIA_API_KEY;
    const unconfiguredRes = makeMockRes();
    await ttsHandler({ method: 'GET' }, unconfiguredRes);
    assert.equal(unconfiguredRes.body.providers[0].available, false);
    assert.equal(unconfiguredRes.body.providers[1].available, false);
  } finally {
    for (const [key, value] of Object.entries(previousKeys)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('Cartesia TTS sends one versioned POST and returns raw WAV bytes', async () => {
  const previousKey = process.env.CARTESIA_API_KEY;
  const previousFetch = global.fetch;
  const audioBytes = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00]);
  let callCount = 0;

  process.env.CARTESIA_API_KEY = 'test-cartesia-secret';
  global.fetch = async (url, options) => {
    callCount += 1;
    assert.equal(String(url), 'https://api.cartesia.ai/tts/bytes');
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.headers, {
      'Content-Type': 'application/json',
      'X-API-Key': 'test-cartesia-secret',
      'Cartesia-Version': '2026-08-14'
    });
    assert.deepEqual(JSON.parse(options.body), {
      model_id: 'sonic-3.6',
      transcript: 'Hi, thanks for calling Cartesia. How can I help you today?',
      voice: '8f703c45-8cb6-4e0c-8015-5e8a9e260a8a',
      output_format: {
        container: 'wav',
        encoding: 'pcm_s16le',
        sample_rate: 44100
      },
      generation_config: {
        speed: 1,
        volume: 1
      }
    });
    return new Response(audioBytes, {
      status: 200,
      headers: { 'Content-Type': 'audio/wav' }
    });
  };

  try {
    const res = makeMockRes();
    await ttsHandler({
      method: 'POST',
      body: {
        provider: 'cartesia',
        text: 'Hi, thanks for calling Cartesia. How can I help you today?',
        lang: 'en-US'
      }
    }, res);

    assert.equal(callCount, 1);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Content-Type'], 'audio/wav');
    assert.deepEqual(res.body, audioBytes);
  } finally {
    global.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.CARTESIA_API_KEY;
    else process.env.CARTESIA_API_KEY = previousKey;
  }
});
