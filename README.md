# Hands-Free Mind Map

A voice-navigated browser presentation that explains and demonstrates itself on one continuous, asymmetric mind map—with a live transition into a 3D artist portfolio gallery powered by **Gemini 4 Live**, React, TypeScript, Vite, React Three Fiber, and Node.js.

## Architecture

- **Single Cloud Run service**: The Node/Express server (`server/index.ts`) serves the built Vite frontend (`dist/`) and the ephemeral token endpoint (`POST /api/token`) on `process.env.PORT || 8080`.
- **Credential isolation**: `GEMINI_API_KEY` stays strictly on the Node server. The browser requests a single-use, short-lived ephemeral token (`ai.authTokens.create`) and connects directly to `gemini-4-live` over WebSocket.
- **Deterministic navigation**: All map rectangles, 3D camera presets, spoken cues, aliases, and keyboard shortcuts are derived from one typed destination registry (`src/registry/destinations.ts`). Gemini selects a destination ID via `navigate_to`; the app validates the ID and animates all geometry.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a local `.env` file from `.env.example` (or export `GEMINI_API_KEY` in your shell):
   ```bash
   cp .env.example .env
   ```
3. Build and run the single-service production server:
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
| `GEMINI_API_KEY` | Yes (for voice) | — | Server-only Google AI / Gemini API key used to mint ephemeral Live tokens. Never bundled into the frontend. |
| `PORT` | No | `8080` | Listening port (automatically injected by Cloud Run). |
| `GEMINI_LIVE_MODEL` | No | `gemini-4-live` | Gemini Live model identifier. |
| `GEMINI_SUBAGENT_MODEL` | No | `gemini-4-hydrogen` | Fastest Gemini 4 model (`thinkingLevel: LOW`) used by the Curveball sub-agent endpoint (`POST /api/curveball`) with Google Search grounding. |

## Voice Cue List

Say any canonical cue or alias on its own (or with a short phrase like *"Show Ceramic Vessel"* or *"Go to Why Now"*). Incidental mentions during narration leave the camera where it is.

| Canonical Cue | Destination ID | Aliases | Keyboard Shortcut |
| --- | --- | --- | --- |
| **Overview** | `overview` | Hands-Free Mind Map, Full Map, Start, Home | `1` |
| **The Navigation Problem** | `navigation` | Navigation Problem, Problem, Navigation | `2` |
| **Why Now** | `why-now` | Gemini 4 Live | `3` |
| **How It Works** | `how-it-works` | Workflow, Architecture | `4` |
| **Curveball** | `curveball` | Curveball Questions, Q&A, Sub-agents | `5` |
| **Artist Gallery** | `artist-gallery` | Gallery, 3D Gallery, Portfolio | `6` |
| **Glass Sculpture** | `glass-sculpture` | Glass, Sculpture, Glass Ribbon | `7` |
| **Ceramic Vessel** | `ceramic-vessel` | Ceramic, Vessel, Vase | `8` |
| **Mechanical Core** | `mechanical-core` | Mechanical, Core, Rings | `9` |
| **Back to the map** | `back-to-map` | Back, Return to map | `Esc` |

For unexpected judge or audience questions outside the existing map, say a curveball question (e.g., *"Curveball: How does this handle latency on Cloud Run?"*) or type it inside the **Curveball** card. Gemini 4 Live invokes `answer_curveball`, spinning up a fast `gemini-4-hydrogen` (`thinkingLevel: LOW`) sub-agent with project data and Google Search grounding to dynamically branch a new visual section off **Curveball**.

Press `T` at any time to toggle the navigation debug trace drawer (shows `VOICE`, `CLICK`, and `KEYBOARD` events, plus skipped duplicates).

## Replacing Images & Ornaments

- **Mind-map overview thumbnail** (shown inside *The Navigation Problem*): replace `public/images/map-overview-thumb.png` (recommended 16:9 or 1240×630 PNG).
- **Artist Gallery thumbnail** (shown inside *How It Works*): replace `public/images/gallery-opening-thumb.png` (captured from the opening camera angle `[0, 4.6, 12]` looking at `[0, 1.4, 0]`).
- **World-space SVG ornaments**: stored in `src/assets/ornaments/` (`corner-flourish.svg` and `scroll-rule.svg`). See [ASSET_CREDITS.md](./ASSET_CREDITS.md) for source URLs and CC0 public domain rights.

## Deploy to Cloud Run

Deploy as one container service using the included `Dockerfile`:

```bash
gcloud run deploy hands-free-mind-map \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
```

Alternatively, pass `--set-env-vars GEMINI_API_KEY=...` for a quick staging test (use Secret Manager for production).
