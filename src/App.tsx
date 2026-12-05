import { useCallback, useEffect, useRef, useState } from 'react';
import { DESTINATIONS, type DestinationId } from './registry/destinations';
import { useNavigationController } from './state/useNavigationController';
import { GeminiLiveClient, type VoiceConnectionState } from './voice/geminiLiveClient';
import { MindMapCanvas } from './components/MindMapCanvas';
import { ArtistGallery } from './components/ArtistGallery';
import { PresentationHud } from './components/PresentationHud';

declare global {
  interface Window {
    __presentation?: {
      dispatch: (destination: string, source?: 'voice' | 'click' | 'keyboard', cue?: string) => unknown;
      spawnCurveball: (question: string, source?: 'voice' | 'click' | 'keyboard') => Promise<unknown>;
      getState: () => unknown;
    };
  }
}

export function App() {
  const nav = useNavigationController();
  const [hasStarted, setHasStarted] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceConnectionState>('idle');
  const [voiceMessage, setVoiceMessage] = useState<string | undefined>(undefined);
  const [micLevel, setMicLevel] = useState(0);
  const [traceOpen, setTraceOpen] = useState(false);

  const liveClientRef = useRef<GeminiLiveClient | null>(null);
  const dispatchRef = useRef(nav.dispatchNavigation);
  dispatchRef.current = nav.dispatchNavigation;
  const spawnCurveballRef = useRef(nav.spawnCurveball);
  spawnCurveballRef.current = nav.spawnCurveball;

  const activeDestinationRef = useRef(nav.activeDestination);
  activeDestinationRef.current = nav.activeDestination;

  useEffect(() => {
    const client = new GeminiLiveClient({
      onStatusChange: (status, message) => {
        setVoiceStatus(status);
        setVoiceMessage(message);
      },
      onMicLevel: (level) => setMicLevel(level),
      onNavigateToolCall: ({ destination, spokenCue }) => {
        return dispatchRef.current(destination, 'voice', spokenCue);
      },
      onCurveballToolCall: (question) => {
        // Allow spawning dynamic Curveball branches smoothly from any section
        void spawnCurveballRef.current(question, 'voice');
        return true;
      },
    });
    liveClientRef.current = client;

    return () => {
      client.stop();
      liveClientRef.current = null;
    };
  }, []);

  // Optional URL demo trigger (?curveball=...) for instant live rehearsal
  const didRunUrlDemoRef = useRef(false);
  useEffect(() => {
    if (didRunUrlDemoRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const demoQ = params.get('curveball');
    if (!demoQ) return;
    didRunUrlDemoRef.current = true;
    setHasStarted(true);
    const t1 = window.setTimeout(() => {
      dispatchRef.current('curveball', 'voice', 'Curveball');
    }, 550);
    const t2 = window.setTimeout(() => {
      void spawnCurveballRef.current(demoQ, 'voice');
    }, 1500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Keyboard shortcuts routed through the same navigation dispatcher
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (event.key.toLowerCase() === 't') {
        setTraceOpen((prev) => !prev);
        return;
      }

      if (event.key === 'Escape') {
        if (nav.activeView === 'gallery') {
          nav.dispatchNavigation('back-to-map', 'keyboard');
        } else if (nav.activeDestination !== 'overview') {
          nav.dispatchNavigation('overview', 'keyboard');
        }
        return;
      }

      const match = DESTINATIONS.find((d) => d.shortcutKey === event.key);
      if (match) {
        nav.dispatchNavigation(match.id, 'keyboard');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nav]);

  // Expose read/rehearsal handle for automated verification (contains zero credentials)
  useEffect(() => {
    window.__presentation = {
      dispatch: (dest, source = 'click', cue) => nav.dispatchNavigation(dest, source, cue),
      spawnCurveball: (question, source = 'voice') => nav.spawnCurveball(question, source),
      getState: () => ({
        activeView: nav.activeView,
        activeDestination: nav.activeDestination,
        activeCurveballId: nav.activeCurveballId,
        curveballCount: nav.curveballBranches.length,
        curveballBranches: nav.curveballBranches,
        lastMapSection: nav.lastMapSection,
        lastVoiceCommand: nav.lastVoiceCommand,
        traceCount: nav.trace.length,
        latestTrace: nav.trace[0] ?? null,
      }),
    };
    return () => {
      delete window.__presentation;
    };
  }, [nav]);

  const handleStartPresentation = useCallback(async () => {
    setHasStarted(true);
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fullscreen may be blocked in non-interactive environments
    }

    try {
      await liveClientRef.current?.start();
    } catch {
      // Error state is already shown in the discreet listening indicator
    }
  }, []);

  const handleStartRehearsalOnly = useCallback(() => {
    setHasStarted(true);
  }, []);

  const handleReconnectVoice = useCallback(() => {
    if (voiceStatus === 'idle') {
      void liveClientRef.current?.start().catch(() => {});
    } else {
      void liveClientRef.current?.reconnect();
    }
  }, [voiceStatus]);

  const handleNavigate = useCallback(
    (destination: DestinationId, source: 'voice' | 'click' | 'keyboard') => {
      nav.dispatchNavigation(destination, source);
    },
    [nav],
  );

  return (
    <main className="presentation-shell">
      <MindMapCanvas
        visible={nav.activeView === 'map'}
        activeDestination={nav.currentMapDestination}
        activeRoute={nav.activeRoute}
        revealedRoutes={nav.revealedRoutes}
        routePulseKey={nav.routePulseKey}
        lastVoiceCommand={nav.lastVoiceCommand}
        curveballBranches={nav.curveballBranches}
        activeCurveballId={nav.activeCurveballId}
        onNavigate={handleNavigate}
        onSpawnCurveball={(q, source) => {
          void nav.spawnCurveball(q, source);
        }}
        onFocusCurveball={nav.focusCurveballBranch}
      />

      <ArtistGallery
        visible={nav.activeView === 'gallery'}
        activeDestination={nav.currentGalleryDestination}
        onNavigate={handleNavigate}
      />

      <PresentationHud
        hasStarted={hasStarted}
        voiceStatus={voiceStatus}
        voiceMessage={voiceMessage}
        micLevel={micLevel}
        activeDestination={nav.activeDestination}
        activeView={nav.activeView}
        lastVoiceCommand={nav.lastVoiceCommand}
        traceOpen={traceOpen}
        trace={nav.trace}
        onStartPresentation={handleStartPresentation}
        onStartRehearsalOnly={handleStartRehearsalOnly}
        onReconnectVoice={handleReconnectVoice}
        onNavigate={handleNavigate}
        onToggleTrace={() => setTraceOpen((prev) => !prev)}
      />
    </main>
  );
}

export default App;
