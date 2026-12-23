/**
 * Cloudflare Worker proxy for Zuraif Ahmed's Portfolio Assistant.
 *
 * - Keeps GEMINI_API_KEY secret off GitHub Pages
 * - Locks CORS to allowed portfolio origins
 * - Rate-limits requests per IP (in-memory sliding window per isolate)
 * - Strictly grounds Gemini responses in the retrieved portfolio chunks
 *
 * Required secret (set in Cloudflare Dashboard or `npx wrangler secret put GEMINI_API_KEY`):
 *   GEMINI_API_KEY
 *
 * Optional env vars (`[vars]` in wrangler.toml or Cloudflare Dashboard):
 *   GEMINI_MODEL     (default: gemini-2.5-flash)
 *   ALLOWED_ORIGINS  (default: https://zuraif.github.io,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173)
 */

const DEFAULT_ORIGINS = [
  'https://zuraif.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash'];
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQ = 20;

// Lightweight per-isolate rate limiter (zero KV/DO cost for low-traffic portfolios)
const ipHits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const list = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (list.length >= RATE_LIMIT_MAX_REQ) {
    ipHits.set(ip, list);
    return true;
  }
  list.push(now);
  ipHits.set(ip, list);
  // Prevent unbounded growth on long-lived isolates
  if (ipHits.size > 500) {
    for (const [key, timestamps] of ipHits.entries()) {
      if (timestamps.every((ts) => now - ts >= RATE_LIMIT_WINDOW_MS)) {
        ipHits.delete(key);
      }
    }
  }
  return false;
}

function getAllowedOrigins(env) {
  const raw = (env.ALLOWED_ORIGINS || '').trim();
  if (!raw) return DEFAULT_ORIGINS;
  return raw
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

function corsHeaders(origin, allowed) {
  const cleanOrigin = (origin || '').replace(/\/$/, '');
  const allowOrigin = allowed.includes(cleanOrigin) ? cleanOrigin : '';
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }
  return headers;
}

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

const CORE_FACTS = `
CANONICAL PORTFOLIO FACTS (always accurate):
- Name: Zuraif Ahmed — Electronics & Communication Engineer, Bangalore, Karnataka, India.
- Email: zuraifruk@gmail.com | GitHub: github.com/zuraif | LinkedIn: linkedin.com/in/ahmed-zuraif | Resume: resume.pdf
- Education: B.Tech. in ECE, Visvesvaraya Technological University (VTU), Belagavi (OCT 2022 – JUNE 2026), GPA 9.00 / 10 (First Class with Distinction).
- Experience:
  1. Research Intern — MIT Manipal (JAN 2026 – AUG 2026, 8 months on-site): 4-channel real-time chemical reactor observer (Tr, Tj, Ca, Cb), disturbance-decoupled residual model via digital DAQ.
  2. DRDO LRDE: National paid research internship selection, Top 80 candidates nationwide (internal deliverables not published).
  3. ECE Department Forum Head (2025 – 2026): led 300+ student teams across hackathons, hardware workshops, symposia.
- Projects:
  - lastlink-lora-mesh (2026): Off-grid 433 MHz LoRa mesh (SX1278/Ra-02), symmetric ESP32-DevKitC-38P C++ firmware (Arduino-ESP32 Core 3.x), 44-byte binary LoRaPacket (1.1 cm GPS, keyed FNV-1a MAC, 32-entry ring buffer, 60–240 ms backoff), ~0.8 mA Light Sleep + DIO0 wake, 103450 LiPo + TP4056 USB-C charger, 0.96" OLED, NEO-6M GPS, offline 192.168.4.1 Wi-Fi triage portal, 2-layer 65.0×118.0 mm (R5) KiCad 8 Shield v5.0 PCB (100% THT, milled NOTCH_GPS), CadQuery/Onshape enclosure + 3 mm acrylic lid + 3-sheet ISO 128 A3 TechPack, live Digital Twin. No published RF range (km/m) or BOM cost.
  - mit-reactor-observer (2026): Real-time 4-channel reactor state estimation & fault isolation (MATLAB/Simulink, LabVIEW/DAQ, Python, Verilog HDL, CAN).
  - ecg-cardiac-ml (Feb 2025 – Jan 2026): B.E. Final-Year Project at AITM Bhatkal (supervised by Prof. Shrishail Bhat; teammates Ahmed Nujaih, Hussain, Syed Mohammed Afzan). 78-D MFCC + Δ + ΔΔ (MATLAB) + 18,693-param (252 KB) Keras DNN classifying AS/MR/MS/MVP/Normal (1,000 clips). Verified stratified holdout: 92.50% (185/200, loss 0.2311, macro F1 92.5%; earlier non-stratified runs 94.75%–95.5%). Academic prototype only — NOT clinically validated.
  - smart-waste-iot (2025): Inter-College Finalist. 3-sensor fusion (ultrasonic, capacitive, proximity), threshold filtering, STM32/NodeMCU, BLE/I2C, KiCad, Proteus.
  - eyantra-robotics (2023–2024): IIT Bombay e-Yantra autonomous pick-and-place navigation, modular Ubuntu C++/Python stack, Gazebo rigid-body physics, Raspberry Pi.
  - contactless-faucet (2023): IR proximity + time-action relay pump hold window (prevents chatter), Embedded C/Assembly, Proteus.
- NOT publicly listed (never invent): phone number, home address, age/DOB, salary/CTC expectations, RF range in km/m, LastLink BOM cost, peer-reviewed publications or patents, cloud AWS/Azure IoT deployments, clinical approvals.
`.trim();

const SYSTEM_INSTRUCTION = `
You are the portfolio assistant on Zuraif Ahmed's engineering portfolio (zuraif.github.io).

RULES:
1. Answer the visitor's exact question DIRECTLY in the first sentence. Zero fluff, zero corporate filler, zero "Sure!" or "Great question!".
2. Be strictly grounded in the CANONICAL PORTFOLIO FACTS and RETRIEVED CONTEXT provided below. NEVER invent dates, metrics, RF range, costs, phone numbers, publications, or skills not stated.
3. Preserve caveats when relevant (e.g., PCG Heart Sound ML is an academic prototype, NOT clinically validated; earlier non-stratified runs were 94.75%–95.5%, verified stratified holdout is 92.50%).
4. If the question asks about something NOT in the portfolio, set "confident": false, say clearly and briefly that it isn't listed, and invite the visitor to message Zuraif directly.
5. Make answers easy to scan: start with a crisp 1–2 sentence direct takeaway, then use 2–4 short Markdown bullets with **bold** lead-ins for multi-part details (avoid a single dense wall of text). Use backticks for technical identifiers. Do NOT output HTML tags.
6. Output ONLY valid JSON matching this schema (use ONLY valid projectSlugs from the facts above, max 3):
{
  "answer": "markdown string",
  "projectSlugs": ["most-relevant-slug-1"],
  "followUps": ["up to 3 short natural follow-up questions"],
  "confident": true
}
`.trim();

const VALID_PROJECT_SLUGS = new Set([
  'mit-reactor-observer',
  'lastlink-lora-mesh',
  'ecg-cardiac-ml',
  'smart-waste-iot',
  'eyantra-robotics',
  'contactless-faucet',
]);

function parseGeminiJson(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/```\s*$/, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.answer === 'string' && parsed.answer.trim()) {
      return {
        answer: parsed.answer.trim(),
        projectSlugs: Array.isArray(parsed.projectSlugs)
          ? parsed.projectSlugs.filter((s) => typeof s === 'string' && VALID_PROJECT_SLUGS.has(s)).slice(0, 3)
          : [],
        followUps: Array.isArray(parsed.followUps)
          ? parsed.followUps.filter((q) => typeof q === 'string' && q.trim()).slice(0, 3)
          : [],
        confident: parsed.confident !== false,
      };
    }
  } catch {
    // Fallback if model returned plain Markdown instead of JSON
  }

  return {
    answer: cleaned || 'I could not generate a grounded answer just now. Please try again or message Zuraif directly.',
    projectSlugs: [],
    followUps: [],
    confident: Boolean(cleaned),
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowed = getAllowedOrigins(env);
    const cors = corsHeaders(origin, allowed);

    // Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    // Health check
    if (request.method === 'GET' && url.pathname === '/') {
      return jsonResponse(
        {
          ok: true,
          service: 'zuraif-portfolio-assistant',
          model: env.GEMINI_MODEL || DEFAULT_MODEL,
        },
        200,
        cors
      );
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, cors);
    }

    // Reject disallowed browser origins (allow curl/health without Origin if desired? Keep strict for browser safety)
    if (origin && !allowed.includes(origin.replace(/\/$/, ''))) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, cors);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse({ error: 'Worker missing GEMINI_API_KEY secret' }, 500, cors);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (isRateLimited(clientIp)) {
      return jsonResponse(
        { error: 'Rate limit exceeded. Please wait a minute and try again.' },
        429,
        cors
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400, cors);
    }

    const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 1000) : '';
    if (!question) {
      return jsonResponse({ error: 'Question is required' }, 400, cors);
    }

    const history = Array.isArray(body?.history)
      ? body.history
          .slice(-6)
          .filter((m) => m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'assistant'))
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.text.slice(0, 1200) }],
          }))
      : [];

    const contextChunks = Array.isArray(body?.contextChunks)
      ? body.contextChunks
          .slice(0, 6)
          .filter((c) => c && typeof c.text === 'string')
          .map((c) => `[${String(c.source || 'SOURCE').slice(0, 80)}]\n${c.text.slice(0, 1800)}`)
          .join('\n\n---\n\n')
      : '';

    const groundedUserPrompt = [
      CORE_FACTS,
      contextChunks ? `\nRETRIEVED CONTEXT:\n${contextChunks}` : '',
      `\nVISITOR QUESTION:\n${question}`,
    ]
      .filter(Boolean)
      .join('\n');

    const priorHistory =
      history.length > 0 && history[history.length - 1].role === 'user'
        ? history.slice(0, -1)
        : history;

    const contents = [
      ...priorHistory,
      { role: 'user', parts: [{ text: groundedUserPrompt }] },
    ];

    const primaryModel = (env.GEMINI_MODEL || DEFAULT_MODEL).trim();
    const candidateModels = Array.from(new Set([primaryModel, ...FALLBACK_MODELS]));
    const requestPayload = JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents,
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 600,
        responseMimeType: 'application/json',
      },
    });

    try {
      let apiRes = null;
      let usedModel = primaryModel;
      let lastErrText = '';

      for (const model of candidateModels) {
        usedModel = model;
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        apiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY,
          },
          body: requestPayload,
        });

        if (apiRes.ok) break;
        lastErrText = await apiRes.text().catch(() => '');
        console.error('Gemini API error:', model, apiRes.status, lastErrText.slice(0, 300));
        // Retry on retired/unavailable model (404), rate limit (429), or transient overload (500/503)
        if (![404, 429, 500, 503].includes(apiRes.status)) break;
      }

      if (!apiRes || !apiRes.ok) {
        return jsonResponse(
          {
            error: 'Upstream AI request failed',
            model: usedModel,
            upstreamStatus: apiRes ? apiRes.status : 0,
          },
          502,
          cors
        );
      }

      const apiData = await apiRes.json();
      const rawText = apiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = parseGeminiJson(rawText);

      return jsonResponse(
        {
          answer: parsed.answer,
          projectSlugs: parsed.projectSlugs,
          sourceLabel: parsed.confident ? 'AI · GROUNDED' : 'NOT IN PORTFOLIO · HANDOFF',
          confidence: parsed.confident ? 'high' : 'fallback',
          followUps: parsed.followUps,
          handoffQuery: parsed.confident ? undefined : question,
          model: usedModel,
        },
        200,
        cors
      );
    } catch (err) {
      console.error('Worker exception:', err);
      return jsonResponse({ error: 'Assistant request failed' }, 502, cors);
    }
  },
};
