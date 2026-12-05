import { useEffect, useMemo, useRef, useState } from 'react';
import cornerFlourishUrl from '../assets/ornaments/corner-flourish.svg';
import scrollRuleUrl from '../assets/ornaments/scroll-rule.svg';
import {
  DESTINATION_BY_ID,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type DestinationId,
  type MapDestinationId,
} from '../registry/destinations';
import type { NavigationSource, RouteId, VoiceCommandRecord } from '../state/useNavigationController';
import type { CurveballBranch } from '../types/curveball';
import { CurveballVisualCard } from './CurveballVisualCard';
import {
  BranchCornerFiligree,
  CurveballArtAccent,
  HowItWorksArtAccent,
  NavigationArtAccent,
  OverviewArtAccent,
  WhyNowArtAccent,
} from './NodeArtAccents';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface MindMapCanvasProps {
  visible: boolean;
  activeDestination: MapDestinationId;
  activeRoute: RouteId | null;
  routePulseKey: number;
  lastVoiceCommand: VoiceCommandRecord | null;
  curveballBranches: CurveballBranch[];
  activeCurveballId: string | null;
  onNavigate: (destination: DestinationId, source: NavigationSource) => void;
  onFocusCurveball: (branchId: string, source: NavigationSource) => void;
}

interface CameraPose {
  x: number;
  y: number;
  scale: number;
}

function computeTargetPose(
  destination: MapDestinationId,
  activeCurveballBranch: CurveballBranch | undefined,
  viewportW: number,
  viewportH: number,
): CameraPose {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(240, viewportH);

  if (activeCurveballBranch) {
    const r = activeCurveballBranch.rect;
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    const scale = Math.min((safeW * 0.72) / r.width, (safeH * 0.72) / r.height);
    return { x: cx, y: cy, scale };
  }

  if (destination === 'overview') {
    const margin = 0.94;
    const scale = Math.min((safeW * margin) / WORLD_WIDTH, (safeH * margin) / WORLD_HEIGHT);
    return {
      x: WORLD_WIDTH / 2,
      y: WORLD_HEIGHT / 2,
      scale,
    };
  }

  const rect = DESTINATION_BY_ID[destination].rect!;
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;

  const targetFillW = safeW * 0.72;
  const targetFillH = safeH * 0.72;
  const scale = Math.min(targetFillW / rect.width, targetFillH / rect.height);

  return { x: cx, y: cy, scale };
}

const CONNECTOR_SPECS: Record<
  RouteId,
  {
    d: string;
    start: [number, number];
    end: [number, number];
    color: string;
    baseWidth: number;
    activeWidth: number;
  }
> = {
  // Centre (Hands-Free Mind Map) -> The Navigation Problem (terracotta)
  'overview->navigation': {
    d: 'M 426 353 C 402 292, 396 250, 368 228',
    start: [426, 353],
    end: [368, 228],
    color: '#B3543A',
    baseWidth: 2.8,
    activeWidth: 4.0,
  },
  // Centre (Hands-Free Mind Map) -> Why Now (muted violet)
  'overview->why-now': {
    d: 'M 622 353 C 656 294, 678 264, 718 288',
    start: [622, 353],
    end: [718, 288],
    color: '#69577E',
    baseWidth: 2.8,
    activeWidth: 4.0,
  },
  // Why Now -> How It Works (smaller offshoot, muted violet)
  'why-now->how-it-works': {
    d: 'M 946 288 C 986 312, 1004 330, 1018 359',
    start: [946, 288],
    end: [1018, 359],
    color: '#69577E',
    baseWidth: 2.1,
    activeWidth: 3.2,
  },
  // Centre (Hands-Free Mind Map) -> Curveball (warm antique ochre)
  'overview->curveball': {
    d: 'M 379 476 C 364 484, 355 486, 342 484',
    start: [379, 476],
    end: [342, 484],
    color: '#9E622B',
    baseWidth: 2.6,
    activeWidth: 3.8,
  },
};

function buildBranchConnectorPath(branch: CurveballBranch): string {
  const cbRect = DESTINATION_BY_ID['curveball'].rect!;
  const cbLeft = cbRect.x;
  const cbBottom = cbRect.y + cbRect.height;
  const cbMidY = cbRect.y + cbRect.height / 2;
  const cbMidX = cbRect.x + cbRect.width / 2;

  const br = branch.rect;
  // Branch to the left of Curveball
  if (br.x + br.width <= cbLeft + 10) {
    const endX = br.x + br.width;
    const endY = br.y + br.height / 2;
    return `M ${cbLeft} ${cbMidY} C ${cbLeft - 24} ${cbMidY}, ${endX + 24} ${endY}, ${endX} ${endY}`;
  }
  // Branch below Curveball
  const endX = br.x + br.width / 2;
  const endY = br.y;
  return `M ${cbMidX} ${cbBottom} C ${cbMidX} ${cbBottom + 28}, ${endX} ${endY - 28}, ${endX} ${endY}`;
}

export function MindMapCanvas({
  visible,
  activeDestination,
  activeRoute,
  routePulseKey,
  lastVoiceCommand,
  curveballBranches,
  activeCurveballId,
  onNavigate,
  onFocusCurveball,
}: MindMapCanvasProps) {
  const reducedMotion = useReducedMotion();
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const activeCurveballBranch = useMemo(
    () => curveballBranches.find((b) => b.id === activeCurveballId),
    [curveballBranches, activeCurveballId],
  );

  const targetPose = useMemo(
    () => computeTargetPose(activeDestination, activeCurveballBranch, viewport.w, viewport.h),
    [activeDestination, activeCurveballBranch, viewport.w, viewport.h],
  );

  const worldRef = useRef<HTMLDivElement | null>(null);
  const currentPoseRef = useRef<CameraPose>(targetPose);
  const targetPoseRef = useRef<CameraPose>(targetPose);
  const rafRef = useRef<number | null>(null);

  const applyTransform = (pose: CameraPose, vpW: number, vpH: number) => {
    const el = worldRef.current;
    if (!el) return;
    const tx = vpW / 2 - pose.x * pose.scale;
    const ty = vpH / 2 - pose.y * pose.scale;
    el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${pose.scale.toFixed(4)})`;
  };

  useEffect(() => {
    targetPoseRef.current = targetPose;

    if (reducedMotion) {
      currentPoseRef.current = { ...targetPose };
      applyTransform(currentPoseRef.current, viewport.w, viewport.h);
      return;
    }

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const cur = currentPoseRef.current;
      const tgt = targetPoseRef.current;
      const lambda = 7.2;
      const alpha = 1 - Math.exp(-lambda * dt);

      cur.x += (tgt.x - cur.x) * alpha;
      cur.y += (tgt.y - cur.y) * alpha;
      cur.scale += (tgt.scale - cur.scale) * alpha;

      applyTransform(cur, viewport.w, viewport.h);

      const dx = Math.abs(tgt.x - cur.x);
      const dy = Math.abs(tgt.y - cur.y);
      const ds = Math.abs(tgt.scale - cur.scale);

      if (dx < 0.15 && dy < 0.15 && ds < 0.0008) {
        currentPoseRef.current = { ...tgt };
        applyTransform(tgt, viewport.w, viewport.h);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetPose, viewport.w, viewport.h, reducedMotion]);

  useEffect(() => {
    applyTransform(currentPoseRef.current, viewport.w, viewport.h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overviewRect = DESTINATION_BY_ID['title'].rect!;
  const navRect = DESTINATION_BY_ID['navigation'].rect!;
  const whyRect = DESTINATION_BY_ID['why-now'].rect!;
  const howRect = DESTINATION_BY_ID['how-it-works'].rect!;
  const curveballRect = DESTINATION_BY_ID['curveball'].rect!;

  const isFocused = activeDestination !== 'overview' || activeCurveballId !== null;
  const [mapThumbMissing, setMapThumbMissing] = useState(false);
  const [galleryThumbMissing, setGalleryThumbMissing] = useState(false);

  return (
    <div
      className={`mindmap-viewport ${visible ? '' : 'mindmap-viewport--hidden'}`}
      aria-hidden={!visible}
      data-active-destination={activeCurveballId ?? activeDestination}
    >
      <div
        ref={worldRef}
        className={`mindmap-world ${isFocused ? 'mindmap-world--focused' : ''}`}
      >
        <div className="mindmap-paper-frame" />

        {/* Local Openclipart decorative ornaments in world space */}
        <img
          src={cornerFlourishUrl}
          alt=""
          aria-hidden="true"
          className="world-ornament world-ornament--corner-tl"
        />
        <img
          src={cornerFlourishUrl}
          alt=""
          aria-hidden="true"
          className="world-ornament world-ornament--corner-br"
        />
        <img
          src={scrollRuleUrl}
          alt=""
          aria-hidden="true"
          className="world-ornament world-ornament--scroll-bl"
        />

        {/* Inline SVG asymmetric connectors + dynamic curveball branch curves */}
        <svg
          className="mindmap-connectors"
          viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
          aria-hidden="true"
        >
          {(Object.keys(CONNECTOR_SPECS) as RouteId[]).map((routeId) => {
            const spec = CONNECTOR_SPECS[routeId];
            const isActive = activeRoute === routeId;
            return (
              <g key={routeId}>
                <path
                  d={spec.d}
                  className="connector-base"
                  stroke={spec.color}
                  strokeWidth={isActive ? spec.activeWidth : spec.baseWidth}
                  strokeOpacity={isActive ? 0.92 : 0.42}
                />
                {isActive && !reducedMotion && (
                  <path
                    key={`${routeId}-${routePulseKey}`}
                    d={spec.d}
                    pathLength={100}
                    className="connector-pulse"
                    stroke="#FFFDF8"
                    strokeWidth={spec.activeWidth + 1.1}
                  />
                )}
                <circle
                  cx={spec.start[0]}
                  cy={spec.start[1]}
                  r={isActive ? 3.4 : 2.6}
                  fill={spec.color}
                  fillOpacity={isActive ? 0.9 : 0.5}
                  stroke="#F6F1E7"
                  strokeWidth="1.2"
                />
                <circle
                  cx={spec.end[0]}
                  cy={spec.end[1]}
                  r={isActive ? 3.4 : 2.6}
                  fill={spec.color}
                  fillOpacity={isActive ? 0.9 : 0.5}
                  stroke="#F6F1E7"
                  strokeWidth="1.2"
                />
              </g>
            );
          })}

          {curveballBranches.map((branch) => {
            const d = buildBranchConnectorPath(branch);
            const isActive = activeCurveballId === branch.id;
            return (
              <g key={branch.id}>
                <path
                  d={d}
                  className="connector-base"
                  stroke="#9E622B"
                  strokeWidth={isActive ? 3.6 : 2.3}
                  strokeOpacity={isActive ? 0.94 : 0.52}
                  strokeDasharray={branch.status === 'loading' ? '6 5' : undefined}
                />
                {isActive && !reducedMotion && (
                  <path
                    key={`${branch.id}-${routePulseKey}`}
                    d={d}
                    pathLength={100}
                    className="connector-pulse"
                    stroke="#FFFDF8"
                    strokeWidth={4.4}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* 1. Overview / Title (Centre) */}
        <section
          role="button"
          tabIndex={0}
          aria-label="Hands-Free Mind Map"
          className={`map-card map-card--overview ${(activeDestination === 'title' || activeDestination === 'overview') && !activeCurveballId ? 'map-card--active' : ''}`}
          style={{
            left: overviewRect.x,
            top: overviewRect.y,
            width: overviewRect.width,
            height: overviewRect.height,
          }}
          onClick={() => onNavigate('title', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('title', 'keyboard');
            }
          }}
        >
          <OverviewArtAccent />
          <span className="map-card__eyebrow">Voice-Guided Presentation</span>
          <h1 className="map-card__title">Hands-Free Mind Map</h1>
          <p className="map-card__body">
            A mind-map presentation you navigate by voice. Say a topic and the map takes you there.
          </p>
        </section>

        {/* 2. The Navigation Problem */}
        <section
          role="button"
          tabIndex={0}
          aria-label="The Navigation Problem"
          className={`map-card map-card--navigation ${activeDestination === 'navigation' ? 'map-card--active' : ''}`}
          style={{
            left: navRect.x,
            top: navRect.y,
            width: navRect.width,
            height: navRect.height,
          }}
          onClick={() => onNavigate('navigation', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('navigation', 'keyboard');
            }
          }}
        >
          <NavigationArtAccent />
          <span className="map-card__eyebrow">01 · The Problem</span>
          <h2 className="map-card__title">The Navigation Problem</h2>
          <p className="map-card__body">
            A non-linear presentation can follow the conversation anywhere. When someone asks about
            an earlier detail, the presenter has to remember where it lives, find it on the map, and
            move the view while still speaking.
          </p>
          <div className="problem-thumb-wrap">
            <div className="problem-thumb-frame">
              {!mapThumbMissing ? (
                <img
                  src="/images/map-overview-thumb.png"
                  alt="Full mind-map overview showing non-linear branches"
                  className="problem-thumb-img"
                  onError={() => setMapThumbMissing(true)}
                />
              ) : (
                <svg viewBox="0 0 124 63" width="100%" height="100%" aria-hidden="true">
                  <rect width="124" height="63" fill="#F6F1E7" />
                  <rect x="38" y="35" width="34" height="22" rx="2" fill="#1E3A32" />
                </svg>
              )}
            </div>
            <span className="problem-thumb-caption">
              Locating a detail across an open canvas interrupts the flow of speech.
            </span>
          </div>
        </section>

        {/* 3. Why Now */}
        <section
          role="button"
          tabIndex={0}
          aria-label="Why Now"
          className={`map-card map-card--why-now ${activeDestination === 'why-now' ? 'map-card--active' : ''}`}
          style={{
            left: whyRect.x,
            top: whyRect.y,
            width: whyRect.width,
            height: whyRect.height,
          }}
          onClick={() => onNavigate('why-now', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('why-now', 'keyboard');
            }
          }}
        >
          <WhyNowArtAccent />
          <span className="map-card__eyebrow">02 · Responsiveness</span>
          <h2 className="map-card__title">Why Now</h2>
          <p className="map-card__body">
            Gemini 4 Live listens as you present and resolves a spoken topic into a navigation
            action. Faster voice interaction makes this feel natural in a live talk.
          </p>

          <div className={`tool-example-box ${lastVoiceCommand ? 'tool-example-box--live' : ''}`}>
            <div className="tool-example-header">
              <span className="tool-example-badge">
                {lastVoiceCommand ? 'Live Voice Result' : 'Example'}
              </span>
              <span style={{ fontSize: '9px', color: 'var(--ink-muted)' }}>
                {lastVoiceCommand ? 'Gemini 4 Live tool call' : 'Before first voice cue'}
              </span>
            </div>
            <div className="tool-example-row">
              <span className="tool-cue-pill">
                “{lastVoiceCommand ? lastVoiceCommand.spokenCue : 'Why Now'}”
              </span>
              <span className="tool-arrow" aria-hidden="true">
                →
              </span>
              <code className="tool-call-code">
                navigate_to(&#123;destination:&quot;
                {lastVoiceCommand ? lastVoiceCommand.destination : 'why-now'}&quot;&#125;)
              </code>
            </div>
          </div>
        </section>

        {/* 4. How It Works */}
        <section
          role="button"
          tabIndex={0}
          aria-label="How It Works"
          className={`map-card map-card--how-it-works ${activeDestination === 'how-it-works' ? 'map-card--active' : ''}`}
          style={{
            left: howRect.x,
            top: howRect.y,
            width: howRect.width,
            height: howRect.height,
          }}
          onClick={() => onNavigate('how-it-works', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('how-it-works', 'keyboard');
            }
          }}
        >
          <HowItWorksArtAccent />
          <span className="map-card__eyebrow">03 · Workflow</span>
          <h2 className="map-card__title">How It Works</h2>
          <p className="map-card__body">
            Say a title. Gemini selects the destination. The app moves the camera.
          </p>

          <div className="workflow-steps" aria-label="Three-step workflow">
            <span className="workflow-step-pill">1. Speak</span>
            <span aria-hidden="true">→</span>
            <span className="workflow-step-pill">2. Resolve</span>
            <span aria-hidden="true">→</span>
            <span className="workflow-step-pill">3. Move</span>
          </div>

          <button
            type="button"
            className="gallery-entry-btn"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate('artist-gallery', 'click');
            }}
          >
            <div className="gallery-entry-thumb">
              {!galleryThumbMissing ? (
                <img
                  src="/images/gallery-opening-thumb.png"
                  alt="3D Artist Gallery opening view with three sculptures on plinths"
                  onError={() => setGalleryThumbMissing(true)}
                />
              ) : (
                <svg viewBox="0 0 82 48" width="100%" height="100%" aria-hidden="true">
                  <rect width="82" height="48" fill="#E8E0D2" />
                </svg>
              )}
            </div>
            <div className="gallery-entry-meta">
              <span className="gallery-entry-label">Artist Gallery</span>
              <span className="gallery-entry-cue">Say “Artist Gallery” anytime</span>
            </div>
          </button>
        </section>

        {/* 5. Curveball (Dynamic Gemini 4 Hydrogen Sub-Agent Expansion) */}
        <section
          role="button"
          tabIndex={0}
          aria-label="Curveball"
          className={`map-card map-card--curveball ${activeDestination === 'curveball' && !activeCurveballId ? 'map-card--active' : ''}`}
          style={{
            left: curveballRect.x,
            top: curveballRect.y,
            width: curveballRect.width,
            height: curveballRect.height,
          }}
          onClick={() => onNavigate('curveball', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('curveball', 'keyboard');
            }
          }}
        >
          <CurveballArtAccent />
          <div className="curveball-header-row">
            <span className="map-card__eyebrow">04 · Live Sub-Agents</span>
            <span className="curveball-model-pill">gemini-4-hydrogen · LOW</span>
          </div>
          <h2 className="map-card__title">Curveball</h2>
          <p className="map-card__body">
            When a judge asks a question outside the map, Gemini 4 Live spins up a fast Gemini 4
            sub-agent—with full project data and live web search—to branch a new visual answer.
          </p>

          <div className="curveball-voice-cue">
            <span className="curveball-voice-cue__label">
              {curveballBranches.length > 0
                ? `${curveballBranches.length} live ${curveballBranches.length === 1 ? 'branch' : 'branches'} spawned`
                : 'Voice trigger'}
            </span>
            <span className="curveball-voice-cue__phrase">
              “Gemini, looks like we just got a question we did not expect, …”
            </span>
          </div>
        </section>

        {/* Dynamically branched Curveball Extension Cards */}
        {curveballBranches.map((branch) => {
          const isActive = activeCurveballId === branch.id;
          return (
            <section
              key={branch.id}
              role="button"
              tabIndex={0}
              aria-label={`Curveball answer: ${branch.title}`}
              className={`map-card map-card--curveball-branch ${isActive ? 'map-card--active' : ''}`}
              style={{
                left: branch.rect.x,
                top: branch.rect.y,
                width: branch.rect.width,
                height: branch.rect.height,
              }}
              onClick={() => onFocusCurveball(branch.id, 'click')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onFocusCurveball(branch.id, 'keyboard');
                }
              }}
            >
              <BranchCornerFiligree />
              <div className="cb-branch-top">
                <span className="cb-branch-eyebrow">
                  Curveball · {branch.model}
                  {branch.latencyMs ? ` · ${(branch.latencyMs / 1000).toFixed(1)}s` : ''}
                </span>
                {branch.sources.length > 0 && (
                  <span className="cb-branch-grounded">Web Grounded</span>
                )}
              </div>

              <h3 className="cb-branch-title">{branch.title}</h3>

              {/* Dominant Visual */}
              {branch.status === 'loading' ? (
                <div className="cb-visual cb-visual--loading">
                  <div className="cb-loading-pulse" />
                  <span>Synthesizing project data &amp; live search…</span>
                </div>
              ) : branch.visual ? (
                <CurveballVisualCard visual={branch.visual} />
              ) : null}

              <p className="cb-branch-summary">{branch.summary}</p>

              <div className="cb-branch-footer">
                <span className="cb-branch-q" title={branch.question}>
                  Q: “{branch.question}”
                </span>
                {branch.sources.length > 0 && (
                  <span className="cb-branch-sources">
                    {branch.sources.map((s) => s.title).join(' · ')}
                  </span>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
