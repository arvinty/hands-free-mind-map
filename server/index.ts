import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 8080;
const GEMINI_LIVE_MODEL = process.env.GEMINI_LIVE_MODEL || 'gemini-4-live';
// Fastest Gemini 4 model & thinking configuration verified via API:
// gemini-4-hydrogen + ThinkingLevel.LOW + Google Search grounding.
const GEMINI_SUBAGENT_MODEL = process.env.GEMINI_SUBAGENT_MODEL || 'gemini-4-hydrogen';

const PROJECT_DOSSIER = `
PRESENTED PROJECT: On Cue — A Hands-Free Presentation Navigator
- Purpose: A voice-navigated browser presentation that replaces clunky slide-by-slide PowerPoint decks with one continuous spatial mind map, a live 3D game-asset showcase, and real-time Curveball Q&A sub-agents.
- Core Stack: React 19, TypeScript, Vite 6, React Three Fiber + Three.js, Express/Node 22, packaged as one single Google Cloud Run container service (serving static dist/ + API endpoints on process.env.PORT).
- Voice Architecture:
  - Browser captures 16 kHz 16-bit PCM mono audio via batched 1024-sample AudioWorklet frames (with ScriptProcessorNode fallback) and streams directly to Gemini 4 Live (gemini-4-live) over WebSocket.
  - Credential security: GEMINI_API_KEY lives strictly on the Node server. Browser requests a single-use, short-lived ephemeral token from POST /api/token (ai.authTokens.create via v1alpha). Zero keys in frontend bundle or public repo.
  - Deterministic navigation: Single typed destination registry (src/registry/destinations.ts) owns all map rectangles, 3D camera presets, aliases, and shortcuts. Gemini Live calls navigate_to({ destination }) and the app validates IDs, skips duplicate trips, retargets mid-animation smoothly, and keeps spoken assistant audio muted.
- Mind-Map Sections:
  1. On Cue (title / overview) — centre ink-green anchor.
  2. The Navigation Problem — work PowerPoint decks lock presenters into a rigid slide-by-slide flow.
  3. Why Now? — Gemini 4 Live updates instructions and tools mid-conversation instantly for seamless voice-cued transitions.
  4. As a Game Asset Designer — showcases live 3D asset navigation ("New Assets I've Made").
  5. What does this achieve? — presentations that move at the speed of conversation.
  6. Curveball — Gemini 4 Live spins up fast Gemini 4 Hydrogen sub-agents (thinkingLevel: LOW) with full project context + live Google Search grounding to dynamically branch the mind map for unexpected judge/audience questions.
- 3D Game Asset Showcase ("New Assets I've Made"):
  - Persistent Three.js Canvas with 3 rigged, animated open-licensed GLB game assets in distinct side-by-side 3D environments:
    - Mecha Bot (RobotExpressive.glb in Spaceship Corridor) — 14 blended character animations
    - Stylized Fox (Fox.glb in Snowy Pine Forest) — wildlife locomotion cycles
    - Combat Trooper (Soldier.glb in Rundown Urban Combat Arena) — realistic PBR tactical rig
  - Supports voice-triggered continuous auto-tour ("scroll through the new assets I've made") with pop-out asset description cards; same Gemini Live session persists across 2D mind map and 3D WebGL space.
- Hardest Technical Challenges & How We Verified Them:
  1. Cue vs. Narration disambiguation with zero API keys in the browser: Solved by streaming batched 1024-sample (64ms) 16 kHz PCM audio via AudioWorklet to gemini-4-live using server-minted single-use ephemeral tokens (POST /api/token), keeping assistant audio muted, and validating every navigate_to tool call against a single typed destination registry (src/registry/destinations.ts) with duplicate skipping and smooth mid-flight camera retargeting.
  2. Seamless 2D Canvas <-> Persistent 3D WebGL handoff: Solved by keeping one persistent React Three Fiber <Canvas> with preloaded Draco-compressed GLB models and crossfading skeletal animations inside the exact same Gemini 4 Live session.
  3. Verification: Verified live using the built-in Navigation Trace drawer (press T to inspect VOICE / CLICK / duplicate-skipped / curveball-spawned events), the live Gemini 4 Live tool-call toast, GET /api/health, and end-to-end live voice walkthroughs on Google Cloud Run.
`;

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Sub-agent response did not contain a JSON object.');
  }
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    model: GEMINI_LIVE_MODEL,
    subagentModel: GEMINI_SUBAGENT_MODEL,
    configured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/token', async (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1alpha' },
    });

    const now = Date.now();
    const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();

    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
      },
    });

    if (!authToken?.name) {
      res.status(502).json({ error: 'Failed to mint ephemeral Live token.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      token: authToken.name,
      model: GEMINI_LIVE_MODEL,
      expiresAt: expireTime,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[token] Ephemeral token creation failed:', message);
    res.status(502).json({
      error: 'Could not create ephemeral Gemini Live token.',
    });
  }
});

app.post('/api/curveball', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question) {
    res.status(400).json({ error: 'Missing required "question" field.' });
    return;
  }

  const startedAt = Date.now();

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are a fast Gemini 4 sub-agent expanding a live mind-map presentation to answer an unexpected judge or audience curveball question.

PROJECT CONTEXT:
${PROJECT_DOSSIER}

CURVEBALL QUESTION:
"${question}"

INSTRUCTIONS:
1. Answer using the project context above. If the question asks about external facts, benchmarks, competitors, pricing, or recent web info, use Google Search grounding to verify facts.
2. Keep text crisp and projector-readable (short headline, 1-2 sentence summary under 190 chars).
3. Design ONE dominant visual that carries the answer at a glance. Choose the single best visual type from:
   - "bars": 3 to 4 horizontal comparison bars (normalized value 15..100, concise label <= 18 chars, crisp displayValue <= 14 chars, mark the best/featured bar with highlight: true)
   - "diagram": 3 connected architecture/workflow steps (each node: label <= 16 chars, detail <= 28 chars)
   - "stat": 1 hero metric (heroValue <= 12 chars, heroLabel <= 28 chars) + 2 supporting mini-metrics (label <= 18 chars, value <= 16 chars)
4. Respond with ONLY a valid JSON object matching this exact schema (no prose outside JSON):
{
  "title": "2 to 5 word section title",
  "summary": "Clear 1-2 sentence answer under 190 characters.",
  "keyTakeaway": "Short punchy takeaway under 70 characters.",
  "visual": {
    "type": "bars" | "diagram" | "stat",
    "caption": "Short visual title under 38 chars",
    ...fields for chosen type
  }
}`;

    const response = await ai.models.generateContent({
      model: GEMINI_SUBAGENT_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ googleSearch: {} }],
        temperature: 0.3,
      },
    });

    const rawText = response.text ?? '';
    const parsed = extractJsonObject(rawText);

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: Array<{ title: string; uri?: string }> = [];
    const seen = new Set<string>();
    for (const chunk of groundingChunks) {
      const web = chunk.web;
      if (web?.title && !seen.has(web.title)) {
        seen.add(web.title);
        sources.push({ title: web.title, uri: web.uri });
        if (sources.length >= 2) break;
      }
    }

    const title =
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim()
        : question.slice(0, 36);
    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : 'Generated live by the Gemini 4 Hydrogen sub-agent.';
    const keyTakeaway =
      typeof parsed.keyTakeaway === 'string' && parsed.keyTakeaway.trim()
        ? parsed.keyTakeaway.trim()
        : undefined;

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      question,
      title,
      summary,
      keyTakeaway,
      visual: parsed.visual ?? {
        type: 'stat',
        caption: 'Live Sub-Agent Answer',
        heroValue: 'G4',
        heroLabel: 'Hydrogen Sub-Agent',
        metrics: [
          { label: 'Model', value: GEMINI_SUBAGENT_MODEL },
          { label: 'Grounding', value: sources.length > 0 ? 'Google Search' : 'Project Data' },
        ],
      },
      sources,
      model: GEMINI_SUBAGENT_MODEL,
      thinkingLevel: 'LOW',
      latencyMs: Date.now() - startedAt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[curveball] Sub-agent generation failed:', message);
    res.status(502).json({
      error: 'Curveball sub-agent failed to expand the mind map.',
    });
  }
});

const distDir = path.resolve(__dirname, '../dist');
app.use(express.static(distDir, { index: false }));

app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Hands-Free Mind Map server listening on http://0.0.0.0:${PORT}`);
});
