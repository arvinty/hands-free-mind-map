# On Cue — A Hands-Free Presentation Navigator

Built for **JustBuildLah with Gemini 4 for Everyone**, **On Cue** is a voice-navigated browser presentation that replaces clunky slide-by-slide decks with a continuous spatial mind map, a live 3D game-asset showcase, and real-time Curveball Q&A sub-agents—powered by **Gemini 4 Live**, **Gemini 4 Hydrogen** with Google Search grounding, React, TypeScript, Vite, React Three Fiber, and Node.js on **Google Cloud Run**.

## How Gemini 4 & Google Cloud Power This App

- **Gemini 4 Live (`gemini-4-live`)**: Streams 16 kHz PCM microphone audio from the browser over WebSocket and resolves spoken presentation cues into deterministic `navigate_to` and `answer_curveball` tool calls in real time—without interrupting the presenter's speech.
- **Gemini 4 Hydrogen (`gemini-4-hydrogen`, `thinkingLevel: LOW`) + Google Search Grounding**: When an unexpected audience or judge question comes up on the **Curveball** section, Gemini 4 Live delegates to a fast server-side sub-agent (`POST /api/curveball`) that synthesizes project context + live Google Search results and dynamically branches a new visual card onto the mind map.
- **Single Google Cloud Run Service**: Express (`server/index.ts`) serves the built Vite frontend (`dist/`) and server-only API endpoints (`POST /api/token`, `POST /api/curveball`, `GET /api/health`) on `process.env.PORT || 8080`.
- **Credential Isolation**: `GEMINI_API_KEY` stays strictly on the Cloud Run server (never bundled in frontend code or committed to Git). The browser requests short-lived, single-use ephemeral Live tokens from `POST /api/token` via `ai.authTokens.create`.

## Technical Merit & Verification

1. **Cue vs. Narration Disambiguation & Zero-Key Browser Audio**:
   - Captures raw 16 kHz 16-bit PCM mono audio in batched 1024-sample `AudioWorklet` frames (with `ScriptProcessorNode` fallback) to keep WebSocket overhead and main-thread GC minimal, streaming directly to Gemini 4 Live via server-minted single-use ephemeral tokens.
   - Routes every `navigate_to` tool call through a single typed destination registry (`src/registry/destinations.ts`) that validates destination IDs, deduplicates repeated cues, and smoothly retargets camera animations mid-flight without snapping.
2. **Seamless 2D Canvas ↔ Persistent 3D WebGL Handoff**:
   - Keeps one persistent React Three Fiber `<Canvas>` with preloaded Draco-compressed `.glb` assets and crossfading skeletal animations so voice cues transition straight from the 2D mind map into 3D game worlds inside the same Gemini 4 Live session.
3. **Verification**:
   - Press **`T`** at any time to open the live **Navigation Trace** drawer (`VOICE`, `CLICK`, `KEYBOARD`, `duplicate-skipped`, and `curveball-spawned` events), alongside the live **Gemini 4 Live** tool-call toast indicator and `GET /api/health` on Cloud Run.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a local `.env` file from `.env.example` (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Build and run the production single-service server:
   ```bash
   npm run build
   npm start
   ```
   Then open `http://localhost:8080`.

For local development with hot reload, run two terminals:
```bash
npm run dev:server
npm run dev
```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for voice & Curveball) | — | Server-only Google AI / Gemini API key. Never exposed to the browser or repo. |
| `PORT` | No | `8080` | Listening port (automatically injected by Cloud Run). |
| `GEMINI_LIVE_MODEL` | No | `gemini-4-live` | Gemini 4 Live audio model identifier. |
| `GEMINI_SUBAGENT_MODEL` | No | `gemini-4-hydrogen` | Fast Gemini 4 sub-agent model (`thinkingLevel: LOW`) with Google Search grounding. |

## Voice Cue List

Say any section title or natural cue on its own to move the camera; incidental mentions during narration leave the camera where it is.

| Spoken Cue | Destination ID | Shortcut |
| --- | --- | --- |
| **On Cue** / **Start** | `title` | `0` |
| **The Navigation Problem** / **Problem** | `navigation` | `2` |
| **Why Now?** | `why-now` | `3` |
| **As a Game Asset Designer** / *"Imagine you are a game asset designer presenting on your latest creations"* | `how-it-works` | `4` |
| **New Assets I've Made** | `artist-gallery` | `6` |
| *"Scroll through the new assets I've made"* | `scroll-assets` | `S` |
| **Mecha Bot** / **Stylized Fox** / **Combat Trooper** | `mecha-bot`, `wild-fox`, `combat-trooper` | `7`, `8`, `9` |
| **Back to the map** | `back-to-map` | `Esc` |
| **What does this achieve?** | `what-this-achieves` | `5` |
| **Overview** / *"That's the end of the presentation, thank you!"* | `overview` | `1` |
| *"Gemini, looks like we just got a question we did not expect, …"* (on Curveball) | `answer_curveball` | — |

Press `T` at any time to toggle the navigation debug trace drawer.

## Deploy to Google Cloud Run

Deploy as a single Cloud Run service using the included `Dockerfile`:

```bash
gcloud run deploy on-cue \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
```

## License & Asset Credits

- **Code License**: [MIT License](./LICENSE)
- **Third-Party 3D & SVG Assets**: All third-party assets are explicitly open-licensed (CC0 1.0, MIT, CC-BY 4.0) and documented with sources and licenses in [ASSET_CREDITS.md](./ASSET_CREDITS.md).
