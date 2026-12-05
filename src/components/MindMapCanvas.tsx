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

interface OrbitalBead {
  cx: number;
  cy: number;
  r: number;
  hollow?: boolean;
}

const CONNECTOR_SPECS: Record<
  RouteId,
  {
    d: string;
    spirals: Array<{ d: string; width: number; opacity: number }>;
    beads: OrbitalBead[];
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
    spirals: [
      { d: 'M 442 353 C 430 296, 424 236, 368 206', width: 1.65, opacity: 0.62 },
      { d: 'M 408 353 C 378 308, 376 268, 368 250', width: 1.35, opacity: 0.56 },
      { d: 'M 456 353 C 460 302, 444 248, 412 222', width: 1.05, opacity: 0.42 },
      { d: 'M 396 353 C 362 326, 344 294, 336 266', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 416, cy: 294, r: 4.4, hollow: true },
      { cx: 388, cy: 256, r: 3.6, hollow: false },
      { cx: 432, cy: 258, r: 2.6, hollow: false },
      { cx: 412, cy: 222, r: 3.2, hollow: true },
      { cx: 336, cy: 266, r: 2.4, hollow: false },
    ],
    start: [426, 353],
    end: [368, 228],
    color: '#B3543A',
    baseWidth: 3.6,
    activeWidth: 5.0,
  },
  // Centre (Hands-Free Mind Map) -> Why Now (muted violet)
  'overview->why-now': {
    d: 'M 622 353 C 656 294, 678 264, 718 288',
    spirals: [
      { d: 'M 604 353 C 624 282, 658 232, 704 246', width: 1.7, opacity: 0.64 },
      { d: 'M 644 353 C 682 308, 706 290, 744 288', width: 1.4, opacity: 0.58 },
      { d: 'M 588 353 C 594 292, 616 244, 646 218', width: 1.05, opacity: 0.42 },
      { d: 'M 662 353 C 708 328, 744 314, 774 316', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 646, cy: 292, r: 4.6, hollow: true },
      { cx: 676, cy: 268, r: 3.8, hollow: false },
      { cx: 616, cy: 264, r: 2.8, hollow: false },
      { cx: 646, cy: 218, r: 3.4, hollow: true },
      { cx: 774, cy: 316, r: 2.6, hollow: false },
    ],
    start: [622, 353],
    end: [718, 288],
    color: '#69577E',
    baseWidth: 3.6,
    activeWidth: 5.0,
  },
  // Why Now -> How It Works (smaller offshoot, muted violet)
  'why-now->how-it-works': {
    d: 'M 946 288 C 986 312, 1004 330, 1018 359',
    spirals: [
      { d: 'M 926 288 C 958 324, 974 342, 994 359', width: 1.5, opacity: 0.6 },
      { d: 'M 968 288 C 1012 304, 1034 324, 1044 359', width: 1.25, opacity: 0.52 },
      { d: 'M 986 288 C 1036 298, 1062 316, 1076 340', width: 0.95, opacity: 0.38 },
    ],
    beads: [
      { cx: 990, cy: 320, r: 4.0, hollow: true },
      { cx: 966, cy: 332, r: 3.0, hollow: false },
      { cx: 1034, cy: 328, r: 2.8, hollow: false },
      { cx: 1076, cy: 340, r: 3.1, hollow: true },
    ],
    start: [946, 288],
    end: [1018, 359],
    color: '#69577E',
    baseWidth: 3.0,
    activeWidth: 4.3,
  },
  // Centre (Hands-Free Mind Map) -> Curveball (warm antique ochre)
  'overview->curveball': {
    d: 'M 379 476 C 364 484, 355 486, 342 484',
    spirals: [
      { d: 'M 379 456 C 364 452, 354 456, 342 464', width: 1.55, opacity: 0.62 },
      { d: 'M 379 496 C 364 510, 354 512, 342 504', width: 1.35, opacity: 0.56 },
      { d: 'M 379 438 C 362 426, 348 424, 336 430', width: 1.0, opacity: 0.4 },
      { d: 'M 379 514 C 366 532, 352 542, 336 544', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 361, cy: 482, r: 4.0, hollow: true },
      { cx: 358, cy: 456, r: 2.8, hollow: false },
      { cx: 358, cy: 508, r: 3.0, hollow: false },
      { cx: 336, cy: 544, r: 2.8, hollow: true },
    ],
    start: [379, 476],
    end: [342, 484],
    color: '#9E622B',
    baseWidth: 3.4,
    activeWidth: 4.7,
  },
};

function buildBranchConnectorPaths(branch: CurveballBranch): {
  primary: string;
  spirals: string[];
  beads: OrbitalBead[];
} {
  const cbRect = DESTINATION_BY_ID['curveball'].rect!;
  const cbLeft = cbRect.x;
  const cbBottom = cbRect.y + cbRect.height;
  const cbMidY = cbRect.y + cbRect.height / 2;
  const cbMidX = cbRect.x + cbRect.width / 2;

  const br = branch.rect;
  if (br.x + br.width <= cbLeft + 10) {
    const endX = br.x + br.width;
    const endY = br.y + br.height / 2;
    const midX = (cbLeft + endX) / 2;
    return {
      primary: `M ${cbLeft} ${cbMidY} C ${cbLeft - 24} ${cbMidY}, ${endX + 24} ${endY}, ${endX} ${endY}`,
      spirals: [
        `M ${cbLeft} ${cbMidY - 18} C ${cbLeft - 22} ${cbMidY - 28}, ${endX + 22} ${endY - 24}, ${endX} ${endY - 14}`,
        `M ${cbLeft} ${cbMidY + 18} C ${cbLeft - 22} ${cbMidY + 28}, ${endX + 22} ${endY + 24}, ${endX} ${endY + 14}`,
      ],
      beads: [
        { cx: midX, cy: (cbMidY + endY) / 2, r: 4.0, hollow: true },
        { cx: midX - 8, cy: (cbMidY + endY) / 2 - 20, r: 2.8, hollow: false },
        { cx: midX + 8, cy: (cbMidY + endY) / 2 + 20, r: 2.8, hollow: false },
      ],
    };
  }
  const endX = br.x + br.width / 2;
  const endY = br.y;
  const midY = (cbBottom + endY) / 2;
  return {
    primary: `M ${cbMidX} ${cbBottom} C ${cbMidX} ${cbBottom + 28}, ${endX} ${endY - 28}, ${endX} ${endY}`,
    spirals: [
      `M ${cbMidX - 20} ${cbBottom} C ${cbMidX - 32} ${cbBottom + 26}, ${endX - 26} ${endY - 24}, ${endX - 16} ${endY}`,
      `M ${cbMidX + 20} ${cbBottom} C ${cbMidX + 32} ${cbBottom + 26}, ${endX + 26} ${endY - 24}, ${endX + 16} ${endY}`,
    ],
    beads: [
      { cx: (cbMidX + endX) / 2, cy: midY, r: 4.0, hollow: true },
      { cx: (cbMidX + endX) / 2 - 22, cy: midY - 4, r: 2.8, hollow: false },
      { cx: (cbMidX + endX) / 2 + 22, cy: midY + 4, r: 2.8, hollow: false },
    ],
  };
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
                {/* Companion spiraling tendrils */}
                {spec.spirals.map((sp, i) => (
                  <path
                    key={i}
                    d={sp.d}
                    className="connector-base"
                    stroke={spec.color}
                    strokeWidth={isActive ? sp.width + 0.55 : sp.width}
                    strokeOpacity={isActive ? Math.min(0.95, sp.opacity + 0.25) : sp.opacity}
                  />
                ))}
                {/* Strong primary connection strand */}
                <path
                  d={spec.d}
                  className="connector-base"
                  stroke={spec.color}
                  strokeWidth={isActive ? spec.activeWidth : spec.baseWidth}
                  strokeOpacity={isActive ? 0.98 : 0.78}
                />
                {isActive && !reducedMotion && (
                  <path
                    key={`${routeId}-${routePulseKey}`}
                    d={spec.d}
                    pathLength={100}
                    className="connector-pulse"
                    stroke="#FFFDF8"
                    strokeWidth={spec.activeWidth + 1.2}
                  />
                )}
                {/* Filled & hollow orbital beads along the spiral strands */}
                {spec.beads.map((bead, idx) => (
                  <circle
                    key={idx}
                    cx={bead.cx}
                    cy={bead.cy}
                    r={isActive ? bead.r + 0.5 : bead.r}
                    fill={bead.hollow ? '#F6F1E7' : spec.color}
                    fillOpacity={bead.hollow ? 1 : isActive ? 0.96 : 0.8}
                    stroke={spec.color}
                    strokeWidth={bead.hollow ? 1.5 : 1.0}
                    strokeOpacity={isActive ? 0.98 : 0.78}
                  />
                ))}
                <circle
                  cx={spec.start[0]}
                  cy={spec.start[1]}
                  r={isActive ? 4.2 : 3.4}
                  fill={spec.color}
                  fillOpacity={isActive ? 0.98 : 0.82}
                  stroke="#F6F1E7"
                  strokeWidth="1.4"
                />
                <circle
                  cx={spec.end[0]}
                  cy={spec.end[1]}
                  r={isActive ? 4.2 : 3.4}
                  fill={spec.color}
                  fillOpacity={isActive ? 0.98 : 0.82}
                  stroke="#F6F1E7"
                  strokeWidth="1.4"
                />
              </g>
            );
          })}

          {curveballBranches.map((branch) => {
            const paths = buildBranchConnectorPaths(branch);
            const isActive = activeCurveballId === branch.id;
            return (
              <g key={branch.id}>
                {paths.spirals.map((sp, i) => (
                  <path
                    key={i}
                    d={sp}
                    className="connector-base"
                    stroke="#9E622B"
                    strokeWidth={isActive ? 1.8 : 1.35}
                    strokeOpacity={isActive ? 0.78 : 0.55}
                    strokeDasharray={branch.status === 'loading' ? '5 4' : undefined}
                  />
                ))}
                <path
                  d={paths.primary}
                  className="connector-base"
                  stroke="#9E622B"
                  strokeWidth={isActive ? 4.4 : 3.2}
                  strokeOpacity={isActive ? 0.96 : 0.78}
                  strokeDasharray={branch.status === 'loading' ? '6 5' : undefined}
                />
                {isActive && !reducedMotion && (
                  <path
                    key={`${branch.id}-${routePulseKey}`}
                    d={paths.primary}
                    pathLength={100}
                    className="connector-pulse"
                    stroke="#FFFDF8"
                    strokeWidth={5.2}
                  />
                )}
                {paths.beads.map((bead, idx) => (
                  <circle
                    key={idx}
                    cx={bead.cx}
                    cy={bead.cy}
                    r={bead.r}
                    fill={bead.hollow ? '#F6F1E7' : '#9E622B'}
                    stroke="#9E622B"
                    strokeWidth={bead.hollow ? 1.4 : 1.0}
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {/* 1. Overview / Title (Centre) */}
        <section
          role="button"
          tabIndex={0}
          aria-label="On Cue"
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
          <span className="map-card__eyebrow">A hands-free presentation navigator</span>
          <h1 className="map-card__title">On Cue</h1>
          <p className="map-card__body">
            Say goodbye to clunky, static presentation slides.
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
