// Vercel Serverless Function: /api/tts.js
// ElevenLabs and Cartesia text-to-speech providers

const DEFAULT_VOICE_ID = 'TX3LPaxmHKxFdv7VOQHJ'; // ElevenLabs "Liam" (natural, friendly)
const CARTESIA_VOICE_ID = '8f703c45-8cb6-4e0c-8015-5e8a9e260a8a';

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({
      providers: [
        { id: 'elevenlabs', label: 'ElevenLabs', available: Boolean(process.env.ELEVENLABS_API_KEY) },
        { id: 'cartesia', label: 'Cartesia', available: Boolean(process.env.CARTESIA_API_KEY) },
        { id: 'browser', label: 'Browser voice', available: true }
      ]
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const rawText = typeof body.text === 'string' ? body.text : '';
    const cleaned = rawText
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
      .replace(/[*_`#]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 800);

    if (!cleaned) {
      return res.status(400).json({ error: 'Text cannot be empty.' });
    }

    const provider = typeof body.provider === 'string' ? body.provider : 'elevenlabs';
    if (provider !== 'elevenlabs' && provider !== 'cartesia') {
      return res.status(400).json({ error: 'Unsupported TTS provider.' });
    }

    if (provider === 'cartesia') {
      const apiKey = process.env.CARTESIA_API_KEY;
      if (!apiKey) {
        return res.status(501).json({ error: 'CARTESIA_API_KEY not configured.' });
      }

      const response = await fetch('https://api.cartesia.ai/tts/bytes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': apiKey,
          'Cartesia-Version': '2026-08-14'
        },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          model_id: 'sonic-3.6',
          transcript: cleaned,
          voice: CARTESIA_VOICE_ID,
          output_format: {
            container: 'wav',
            encoding: 'pcm_s16le',
            sample_rate: 44100
          },
          generation_config: {
            speed: 1,
            volume: 1
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        return res.status(response.status).json({ error: `Cartesia error: ${errText.slice(0, 200)}` });
      }

      const audioBuffer = Buffer.from(await response.arrayBuffer());
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(audioBuffer);
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      return res.status(501).json({ error: 'ELEVENLABS_API_KEY not configured.' });
    }

    const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg'
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        text: cleaned,
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.45,
          similarity_boost: 0.78,
          style: 0.35,
          use_speaker_boost: true
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `ElevenLabs error: ${errText.slice(0, 200)}` });
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(audioBuffer);
  } catch (err) {
    console.error('TTS API error:', err);
    return res.status(500).json({ error: 'Failed to generate speech.' });
  }
};
