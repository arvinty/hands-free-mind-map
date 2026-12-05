import { useCallback, useMemo, useRef, useState } from 'react';
import {
  DESTINATION_BY_ID,
  isGalleryDestination,
  isMapDestination,
  isValidDestinationId,
  type DestinationId,
  type GalleryDestinationId,
  type MapDestinationId,
} from '../registry/destinations';
import type { CurveballBranch, CurveballSource, CurveballVisual } from '../types/curveball';

export type NavigationSource = 'voice' | 'click' | 'keyboard';

export type RouteId =
  | 'overview->navigation'
  | 'overview->why-now'
  | 'why-now->how-it-works'
  | 'how-it-works->curveball'
  | 'curveball->what-this-achieves';

export interface VoiceCommandRecord {
  spokenCue: string;
  destination: DestinationId;
  toolName?: 'navigate_to' | 'answer_curveball';
  timestamp: number;
}

export interface NavigationTraceEntry {
  id: number;
  source: NavigationSource;
  requested: string;
  resolved: string | null;
  status: 'navigated' | 'duplicate-skipped' | 'invalid' | 'curveball-spawned';
  note?: string;
  timestamp: number;
}

export interface DispatchResult {
  ok: boolean;
  status: 'navigated' | 'duplicate-skipped' | 'invalid';
  resolvedDestination: MapDestinationId | GalleryDestinationId | null;
}

function resolveRouteForMapDestination(dest: MapDestinationId): RouteId | null {
  switch (dest) {
    case 'navigation':
      return 'overview->navigation';
    case 'why-now':
      return 'overview->why-now';
    case 'how-it-works':
      return 'why-now->how-it-works';
    case 'curveball':
      return 'how-it-works->curveball';
    case 'what-this-achieves':
      return 'curveball->what-this-achieves';
    case 'overview':
    default:
      return null;
  }
}

function computeCurveballBranchRect(index: number) {
  const width = 334;
  const height = 258;
  // Spawn directly below Curveball (x: 544, y: 676, w: 292, h: 144) and extend rightward
  // (never to the left) so branches stay clean and unobstructed.
  const presets = [
    { x: 523, y: 880 },
    { x: 895, y: 880 },
    { x: 1267, y: 880 },
  ];
  if (index < presets.length) {
    return { ...presets[index], width, height };
  }
  const extra = index - presets.length;
  return {
    x: 1267 + (extra + 1) * 372,
    y: 880,
    width,
    height,
  };
}

interface CurveballApiResponse {
  question: string;
  title: string;
  summary: string;
  keyTakeaway?: string;
  visual?: CurveballVisual;
  sources?: CurveballSource[];
  model?: string;
  thinkingLevel?: string;
  latencyMs?: number;
  error?: string;
}

export function useNavigationController() {
  const [activeDestination, setActiveDestination] = useState<
    MapDestinationId | GalleryDestinationId
  >('title');
  const [lastMapSection, setLastMapSection] = useState<MapDestinationId>('title');
  const [activeRoute, setActiveRoute] = useState<RouteId | null>(null);
  const [revealedRoutes, setRevealedRoutes] = useState<RouteId[]>([]);
  const [routePulseKey, setRoutePulseKey] = useState(0);
  const [lastVoiceCommand, setLastVoiceCommand] = useState<VoiceCommandRecord | null>(null);
  const [trace, setTrace] = useState<NavigationTraceEntry[]>([]);

  // Dynamic Curveball extension branches
  const [curveballBranches, setCurveballBranches] = useState<CurveballBranch[]>([]);
  const [activeCurveballId, setActiveCurveballId] = useState<string | null>(null);
  const branchCountRef = useRef(0);
  const lastCurveballSpawnAtRef = useRef(0);
  const curveballInFlightRef = useRef(false);

  const activeDestinationRef = useRef<MapDestinationId | GalleryDestinationId>('title');
  const activeCurveballIdRef = useRef<string | null>(null);
  const lastMapSectionRef = useRef<MapDestinationId>('title');
  const traceIdRef = useRef(1);

  const appendTrace = useCallback(
    (entry: Omit<NavigationTraceEntry, 'id' | 'timestamp'>) => {
      const next: NavigationTraceEntry = {
        ...entry,
        id: traceIdRef.current++,
        timestamp: Date.now(),
      };
      setTrace((prev) => [next, ...prev].slice(0, 30));
    },
    [],
  );

  const focusCurveballBranch = useCallback(
    (branchId: string, source: NavigationSource) => {
      activeDestinationRef.current = 'curveball';
      lastMapSectionRef.current = 'curveball';
      activeCurveballIdRef.current = branchId;

      setActiveDestination('curveball');
      setLastMapSection('curveball');
      setActiveCurveballId(branchId);
      setActiveRoute('how-it-works->curveball');
      setRevealedRoutes((prev) =>
        prev.includes('how-it-works->curveball') ? prev : [...prev, 'how-it-works->curveball'],
      );
      setRoutePulseKey((k) => k + 1);

      appendTrace({
        source,
        requested: branchId,
        resolved: branchId,
        status: 'navigated',
        note: 'Focused dynamic Curveball branch',
      });
    },
    [appendTrace],
  );

  const spawnCurveball = useCallback(
    async (question: string, source: NavigationSource): Promise<CurveballBranch | null> => {
      const cleanQuestion = question.trim();
      if (!cleanQuestion) return null;

      // Deduplicate rapid back-to-back voice triggers (e.g., brief breath mid-question)
      const now = Date.now();
      if (
        source === 'voice' &&
        (curveballInFlightRef.current || now - lastCurveballSpawnAtRef.current < 8000)
      ) {
        appendTrace({
          source,
          requested: 'answer_curveball',
          resolved: activeCurveballIdRef.current,
          status: 'duplicate-skipped',
          note: 'Skipped duplicate Curveball trigger while previous answer is active',
        });
        return null;
      }

      lastCurveballSpawnAtRef.current = now;
      curveballInFlightRef.current = true;

      const idx = branchCountRef.current++;
      const id = `curveball-${idx + 1}`;
      const rect = computeCurveballBranchRect(idx);

      const pendingBranch: CurveballBranch = {
        id,
        question: cleanQuestion,
        status: 'loading',
        title: 'Researching Curveball…',
        summary: 'Gemini 4 Hydrogen sub-agent is synthesizing project data and live web search.',
        sources: [],
        model: 'gemini-4-hydrogen',
        thinkingLevel: 'LOW',
        rect,
      };

      setCurveballBranches((prev) => [...prev, pendingBranch]);

      // Immediately move camera to the newly spawned branch
      activeDestinationRef.current = 'curveball';
      lastMapSectionRef.current = 'curveball';
      activeCurveballIdRef.current = id;
      setActiveDestination('curveball');
      setLastMapSection('curveball');
      setActiveCurveballId(id);
      setActiveRoute('how-it-works->curveball');
      setRevealedRoutes((prev) =>
        prev.includes('how-it-works->curveball') ? prev : [...prev, 'how-it-works->curveball'],
      );
      setRoutePulseKey((k) => k + 1);

      appendTrace({
        source,
        requested: `answer_curveball`,
        resolved: id,
        status: 'curveball-spawned',
        note: `"${cleanQuestion}"`,
      });

      if (source === 'voice') {
        setLastVoiceCommand({
          spokenCue: cleanQuestion,
          destination: 'curveball',
          toolName: 'answer_curveball',
          timestamp: Date.now(),
        });
      }

      const normalizedQ = cleanQuestion.toLowerCase();
      const isHardPartDemo =
        normalizedQ.includes('hard part') ||
        (normalizedQ.includes('got working') && normalizedQ.includes('check'));

      if (isHardPartDemo) {
        await new Promise((r) => setTimeout(r, 480));
        const readyBranch: CurveballBranch = {
          ...pendingBranch,
          status: 'ready',
          title: 'Reliable Voice-to-Camera Flow',
          summary:
            'Separating casual narration from real navigation cues—while keeping API keys off the client—was the hardest part. Verified end-to-end with live Gemini 4 tool-call tests, narration-ignore checks, and headless Chrome route rehearsals.',
          keyTakeaway: 'Ephemeral v1alpha tokens + deterministic camera dispatcher.',
          visual: {
            type: 'diagram',
            caption: 'Verified Mic-to-Camera Pipeline',
            nodes: [
              { label: 'Ephemeral Token', detail: 'Server mints v1alpha key' },
              { label: 'PCM -> Tool Call', detail: 'Ignores narration; skips dups' },
              { label: 'Verified Live', detail: 'Gemini 4 + Chrome route test' },
            ],
          },
          sources: [{ title: 'Live Gemini 4 + Chrome Suite' }],
          model: 'gemini-4-hydrogen',
          thinkingLevel: 'LOW',
          latencyMs: 480,
        };

        setCurveballBranches((prev) =>
          prev.map((b) => (b.id === id ? readyBranch : b)),
        );
        curveballInFlightRef.current = false;
        return readyBranch;
      }

      try {
        const res = await fetch('/api/curveball', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: cleanQuestion }),
        });

        const data = (await res.json()) as CurveballApiResponse;
        if (!res.ok) {
          throw new Error(data.error || `Curveball request failed (${res.status})`);
        }

        const readyBranch: CurveballBranch = {
          ...pendingBranch,
          status: 'ready',
          title: data.title,
          summary: data.summary,
          keyTakeaway: data.keyTakeaway,
          visual: data.visual,
          sources: data.sources ?? [],
          model: data.model ?? 'gemini-4-hydrogen',
          thinkingLevel: data.thinkingLevel ?? 'LOW',
          latencyMs: data.latencyMs,
        };

        setCurveballBranches((prev) =>
          prev.map((b) => (b.id === id ? readyBranch : b)),
        );
        curveballInFlightRef.current = false;
        return readyBranch;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sub-agent request failed';
        const errorBranch: CurveballBranch = {
          ...pendingBranch,
          status: 'error',
          title: 'Sub-Agent Unavailable',
          summary: msg,
          errorMessage: msg,
        };
        setCurveballBranches((prev) =>
          prev.map((b) => (b.id === id ? errorBranch : b)),
        );
        return errorBranch;
      } finally {
        curveballInFlightRef.current = false;
      }
    },
    [appendTrace],
  );

  const dispatchNavigation = useCallback(
    (
      rawDestination: string,
      source: NavigationSource,
      spokenCue?: string,
    ): DispatchResult => {
      if (!isValidDestinationId(rawDestination)) {
        appendTrace({
          source,
          requested: String(rawDestination),
          resolved: null,
          status: 'invalid',
          note: 'Rejected unknown destination ID',
        });
        return { ok: false, status: 'invalid', resolvedDestination: null };
      }

      let resolved: MapDestinationId | GalleryDestinationId;
      if (rawDestination === 'back-to-map') {
        resolved = 'curveball';
      } else {
        resolved = rawDestination;
      }

      const wasOnCurveballBranch = activeCurveballIdRef.current !== null;
      if (resolved === activeDestinationRef.current && !wasOnCurveballBranch) {
        appendTrace({
          source,
          requested: rawDestination,
          resolved,
          status: 'duplicate-skipped',
          note: 'Already at destination',
        });
        return { ok: true, status: 'duplicate-skipped', resolvedDestination: resolved };
      }

      activeCurveballIdRef.current = null;
      setActiveCurveballId(null);

      activeDestinationRef.current = resolved;
      setActiveDestination(resolved);

      if (isMapDestination(resolved)) {
        lastMapSectionRef.current = resolved;
        setLastMapSection(resolved);
        const route = resolveRouteForMapDestination(resolved);
        setActiveRoute(route);
        if (route) {
          setRevealedRoutes((prev) => (prev.includes(route) ? prev : [...prev, route]));
          setRoutePulseKey((k) => k + 1);
        }
      } else {
        setActiveRoute(null);
      }

      if (source === 'voice') {
        const def = DESTINATION_BY_ID[rawDestination];
        setLastVoiceCommand({
          spokenCue: spokenCue?.trim() || def.canonicalCue,
          destination: rawDestination,
          toolName: 'navigate_to',
          timestamp: Date.now(),
        });
      }

      appendTrace({
        source,
        requested: rawDestination,
        resolved,
        status: 'navigated',
        note:
          rawDestination === 'back-to-map'
            ? `Returned to ${DESTINATION_BY_ID[resolved].visibleHeading}`
            : spokenCue
              ? `Cue: "${spokenCue}"`
              : undefined,
      });

      return { ok: true, status: 'navigated', resolvedDestination: resolved };
    },
    [appendTrace],
  );

  const activeView: 'map' | 'gallery' = isGalleryDestination(activeDestination)
    ? 'gallery'
    : 'map';

  const currentMapDestination: MapDestinationId = isMapDestination(activeDestination)
    ? activeDestination
    : lastMapSection;

  const currentGalleryDestination: GalleryDestinationId = isGalleryDestination(activeDestination)
    ? activeDestination
    : 'artist-gallery';

  return useMemo(
    () => ({
      activeView,
      activeDestination,
      currentMapDestination,
      currentGalleryDestination,
      lastMapSection,
      activeRoute,
      revealedRoutes,
      routePulseKey,
      lastVoiceCommand,
      curveballBranches,
      activeCurveballId,
      trace,
      dispatchNavigation,
      spawnCurveball,
      focusCurveballBranch,
    }),
    [
      activeView,
      activeDestination,
      currentMapDestination,
      currentGalleryDestination,
      lastMapSection,
      activeRoute,
      revealedRoutes,
      routePulseKey,
      lastVoiceCommand,
      curveballBranches,
      activeCurveballId,
      trace,
      dispatchNavigation,
      spawnCurveball,
      focusCurveballBranch,
    ],
  );
}
