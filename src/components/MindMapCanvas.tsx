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
import { useReducedMotion } from '../hooks/useReducedMotion';

interface MindMapCanvasProps {
  visible: boolean;
  activeDestination: MapDestinationId;
  activeRoute: RouteId | null;
  routePulseKey: number;
  lastVoiceCommand: VoiceCommandRecord | null;
  onNavigate: (destination: DestinationId, source: NavigationSource) => void;
}

interface CameraPose {
  x: number; // world x at viewport center
  y: number; // world y at viewport center
  scale: number;
}

function computeTargetPose(
  destination: MapDestinationId,
  viewportW: number,
  viewportH: number,
): CameraPose {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(240, viewportH);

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

  // Comfortable margin so the focused card fills ~72% of viewport width/height cleanly on a projector
  const targetFillW = safeW * 0.72;
  const targetFillH = safeH * 0.72;
  const scale = Math.min(targetFillW / rect.width, targetFillH / rect.height);

  return { x: cx, y: cy, scale };
}

// Asymmetric sweeping curves adapted from Openclipart 324229 (arrowhead removed)
// connecting the exact card edges in 1240x630 world space.
const CONNECTOR_PATHS: Record<
  RouteId,
  {
    d: string;
    color: string;
    baseWidth: number;
    activeWidth: number;
  }
> = {
  // Centre (Hands-Free Mind Map) -> The Navigation Problem (terracotta)
  'overview->navigation': {
    d: 'M 432 353 C 392 276, 368 232, 304 202 C 282 191, 268 188, 254 186',
    color: '#B3543A',
    baseWidth: 2.8,
    activeWidth: 4.0,
  },
  // Centre (Hands-Free Mind Map) -> Why Now (muted violet)
  'overview->why-now': {
    d: 'M 638 353 C 674 282, 706 238, 766 202',
    color: '#69577E',
    baseWidth: 2.8,
    activeWidth: 4.0,
  },
  // Why Now -> How It Works (smaller offshoot, muted violet)
  'why-now->how-it-works': {
    d: 'M 946 288 C 974 318, 996 334, 1024 359',
    color: '#69577E',
    baseWidth: 2.1,
    activeWidth: 3.2,
  },
};

// Keep connector endpoints cleanly attached to card edges
const REFINED_CONNECTOR_PATHS: Record<RouteId, string> = {
  'overview->navigation': 'M 426 353 C 402 292, 396 250, 368 228',
  'overview->why-now': 'M 622 353 C 656 294, 678 264, 718 288',
  'why-now->how-it-works': 'M 946 288 C 986 312, 1004 330, 1018 359',
};

export function MindMapCanvas({
  visible,
  activeDestination,
  activeRoute,
  routePulseKey,
  lastVoiceCommand,
  onNavigate,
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

  const targetPose = useMemo(
    () => computeTargetPose(activeDestination, viewport.w, viewport.h),
    [activeDestination, viewport.w, viewport.h],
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
      // Exponential smoothing from current pose -> seamlessly retargets mid-animation without snapping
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

  // Apply initial transform immediately on mount
  useEffect(() => {
    applyTransform(currentPoseRef.current, viewport.w, viewport.h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overviewRect = DESTINATION_BY_ID['overview'].rect!;
  const navRect = DESTINATION_BY_ID['navigation'].rect!;
  const whyRect = DESTINATION_BY_ID['why-now'].rect!;
  const howRect = DESTINATION_BY_ID['how-it-works'].rect!;

  const isFocused = activeDestination !== 'overview';
  const [mapThumbMissing, setMapThumbMissing] = useState(false);
  const [galleryThumbMissing, setGalleryThumbMissing] = useState(false);

  return (
    <div
      className={`mindmap-viewport ${visible ? '' : 'mindmap-viewport--hidden'}`}
      aria-hidden={!visible}
      data-active-destination={activeDestination}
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

        {/* Inline SVG asymmetric connectors with route highlight and single pulse */}
        <svg
          className="mindmap-connectors"
          viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`}
          aria-hidden="true"
        >
          {(Object.keys(CONNECTOR_PATHS) as RouteId[]).map((routeId) => {
            const spec = CONNECTOR_PATHS[routeId];
            const pathD = REFINED_CONNECTOR_PATHS[routeId];
            const isActive = activeRoute === routeId;
            return (
              <g key={routeId}>
                <path
                  d={pathD}
                  className="connector-base"
                  stroke={spec.color}
                  strokeWidth={isActive ? spec.activeWidth : spec.baseWidth}
                  strokeOpacity={isActive ? 0.92 : 0.42}
                />
                {isActive && !reducedMotion && (
                  <path
                    key={`${routeId}-${routePulseKey}`}
                    d={pathD}
                    pathLength={100}
                    className="connector-pulse"
                    stroke="#FFFDF8"
                    strokeWidth={spec.activeWidth + 1.1}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* 1. Overview (Centre) */}
        <section
          role="button"
          tabIndex={0}
          aria-label="Overview: Hands-Free Mind Map"
          className={`map-card map-card--overview ${activeDestination === 'overview' ? 'map-card--active' : ''}`}
          style={{
            left: overviewRect.x,
            top: overviewRect.y,
            width: overviewRect.width,
            height: overviewRect.height,
          }}
          onClick={() => onNavigate('overview', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('overview', 'keyboard');
            }
          }}
        >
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
                  <path d="M43 35 C40 28 38 24 36 22" stroke="#B3543A" strokeWidth="1.2" fill="none" />
                  <path d="M62 35 C66 29 68 27 72 29" stroke="#69577E" strokeWidth="1.2" fill="none" />
                  <path d="M95 29 C99 31 101 33 102 36" stroke="#69577E" strokeWidth="1" fill="none" />
                  <rect x="38" y="35" width="34" height="22" rx="2" fill="#1E3A32" />
                  <rect x="7" y="9" width="30" height="24" rx="2" fill="#FBF8F2" stroke="#B3543A" strokeWidth="1" />
                  <rect x="65" y="5" width="36" height="23" rx="2" fill="#FBF8F2" stroke="#69577E" strokeWidth="1" />
                  <rect x="91" y="36" width="26" height="23" rx="2" fill="#FBF8F2" stroke="#69577E" strokeWidth="1" />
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

        {/* 4. How It Works (smaller offshoot of Why Now + Artist Gallery entry) */}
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
                  <rect x="0" y="34" width="82" height="14" fill="#D4C8B4" />
                  <rect x="13" y="24" width="12" height="14" fill="#FBF8F2" stroke="#C5B9A5" />
                  <rect x="35" y="24" width="12" height="14" fill="#FBF8F2" stroke="#C5B9A5" />
                  <rect x="57" y="24" width="12" height="14" fill="#FBF8F2" stroke="#C5B9A5" />
                  <circle cx="19" cy="18" r="4.5" fill="#77AAB5" fillOpacity="0.7" />
                  <ellipse cx="41" cy="18" rx="3.8" ry="5.5" fill="#B3543A" />
                  <circle cx="63" cy="18" r="4.5" fill="none" stroke="#8B6D3B" strokeWidth="2" />
                </svg>
              )}
            </div>
            <div className="gallery-entry-meta">
              <span className="gallery-entry-label">Artist Gallery</span>
              <span className="gallery-entry-cue">Say “Artist Gallery” anytime</span>
            </div>
          </button>
        </section>
      </div>
    </div>
  );
}
