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
  // Centre (On Cue: 518..862, 386..606) -> The Navigation Problem (78..376, 76..321)
  'overview->navigation': {
    d: 'M 556 386 C 510 304, 466 246, 376 218',
    spirals: [
      { d: 'M 580 386 C 546 296, 492 222, 376 190', width: 1.7, opacity: 0.62 },
      { d: 'M 532 386 C 482 322, 440 274, 376 248', width: 1.4, opacity: 0.56 },
      { d: 'M 602 386 C 578 308, 536 242, 468 202', width: 1.05, opacity: 0.42 },
      { d: 'M 518 408 C 462 362, 422 324, 396 286', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 486, cy: 288, r: 4.8, hollow: true },
      { cx: 444, cy: 244, r: 3.8, hollow: false },
      { cx: 526, cy: 256, r: 2.8, hollow: false },
      { cx: 468, cy: 202, r: 3.5, hollow: true },
      { cx: 396, cy: 286, r: 2.6, hollow: false },
    ],
    start: [556, 386],
    end: [376, 218],
    color: '#B3543A',
    baseWidth: 3.6,
    activeWidth: 5.0,
  },
  // Centre (On Cue: 518..862, 386..606) -> Why Now (742..1102, 58..292)
  'overview->why-now': {
    d: 'M 756 386 C 788 326, 816 300, 862 292',
    spirals: [
      { d: 'M 730 386 C 748 312, 774 268, 822 252', width: 1.7, opacity: 0.64 },
      { d: 'M 784 386 C 824 342, 858 316, 902 292', width: 1.4, opacity: 0.58 },
      { d: 'M 708 386 C 708 318, 720 264, 742 228', width: 1.05, opacity: 0.42 },
      { d: 'M 810 386 C 864 356, 906 336, 944 334', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 790, cy: 326, r: 4.8, hollow: true },
      { cx: 826, cy: 302, r: 3.8, hollow: false },
      { cx: 746, cy: 294, r: 2.8, hollow: false },
      { cx: 822, cy: 252, r: 3.4, hollow: true },
      { cx: 944, cy: 334, r: 2.7, hollow: false },
    ],
    start: [756, 386],
    end: [862, 292],
    color: '#69577E',
    baseWidth: 3.6,
    activeWidth: 5.0,
  },
  // Why Now (742..1102, 58..292) -> How It Works (1036..1300, 404..634)
  'why-now->how-it-works': {
    d: 'M 1038 292 C 1094 332, 1126 362, 1144 404',
    spirals: [
      { d: 'M 1010 292 C 1054 346, 1084 374, 1112 404', width: 1.55, opacity: 0.6 },
      { d: 'M 1068 292 C 1130 322, 1160 354, 1178 404', width: 1.3, opacity: 0.52 },
      { d: 'M 1092 292 C 1158 314, 1196 342, 1218 378', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 1106, cy: 344, r: 4.4, hollow: true },
      { cx: 1068, cy: 362, r: 3.2, hollow: false },
      { cx: 1152, cy: 356, r: 3.0, hollow: false },
      { cx: 1218, cy: 378, r: 3.3, hollow: true },
    ],
    start: [1038, 292],
    end: [1144, 404],
    color: '#69577E',
    baseWidth: 3.1,
    activeWidth: 4.4,
  },
  // Centre (On Cue: 518..862, 386..606) -> Curveball (74..352, 416..630)
  'overview->curveball': {
    d: 'M 518 510 C 460 526, 414 528, 352 518',
    spirals: [
      { d: 'M 518 486 C 466 476, 416 480, 352 494', width: 1.6, opacity: 0.62 },
      { d: 'M 518 534 C 464 558, 412 560, 352 544', width: 1.4, opacity: 0.56 },
      { d: 'M 518 464 C 472 444, 428 438, 386 446', width: 1.05, opacity: 0.4 },
      { d: 'M 518 556 C 474 584, 426 594, 380 588', width: 1.0, opacity: 0.38 },
    ],
    beads: [
      { cx: 438, cy: 522, r: 4.6, hollow: true },
      { cx: 432, cy: 482, r: 3.2, hollow: false },
      { cx: 434, cy: 556, r: 3.4, hollow: false },
      { cx: 386, cy: 446, r: 3.0, hollow: true },
      { cx: 380, cy: 588, r: 2.8, hollow: true },
    ],
    start: [518, 510],
    end: [352, 518],
    color: '#9E622B',
    baseWidth: 3.5,
    activeWidth: 4.8,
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
          <defs>
            {/* Soft opacity-fading gradients so connectors blend gently into every card outline */}
            <linearGradient id="grad-overview->navigation" gradientUnits="userSpaceOnUse" x1="556" y1="386" x2="376" y2="218">
              <stop offset="0%" stopColor="#B3543A" stopOpacity="0.34" />
              <stop offset="22%" stopColor="#B3543A" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#B3543A" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#B3543A" stopOpacity="0.38" />
            </linearGradient>
            <linearGradient id="grad-overview->why-now" gradientUnits="userSpaceOnUse" x1="756" y1="386" x2="862" y2="292">
              <stop offset="0%" stopColor="#69577E" stopOpacity="0.34" />
              <stop offset="22%" stopColor="#69577E" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#69577E" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#69577E" stopOpacity="0.38" />
            </linearGradient>
            <linearGradient id="grad-why-now->how-it-works" gradientUnits="userSpaceOnUse" x1="1038" y1="292" x2="1144" y2="404">
              <stop offset="0%" stopColor="#69577E" stopOpacity="0.36" />
              <stop offset="24%" stopColor="#69577E" stopOpacity="0.92" />
              <stop offset="76%" stopColor="#69577E" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#69577E" stopOpacity="0.38" />
            </linearGradient>
            <linearGradient id="grad-overview->curveball" gradientUnits="userSpaceOnUse" x1="518" y1="510" x2="352" y2="518">
              <stop offset="0%" stopColor="#9E622B" stopOpacity="0.34" />
              <stop offset="24%" stopColor="#9E622B" stopOpacity="0.95" />
              <stop offset="76%" stopColor="#9E622B" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#9E622B" stopOpacity="0.38" />
            </linearGradient>
          </defs>

          {(Object.keys(CONNECTOR_SPECS) as RouteId[]).map((routeId) => {
            const spec = CONNECTOR_SPECS[routeId];
            const isActive = activeRoute === routeId;
            const gradStroke = `url(#grad-${routeId})`;
            return (
              <g key={routeId}>
                {/* Companion spiraling tendrils fading gently into each box edge */}
                {spec.spirals.map((sp, i) => (
                  <path
                    key={i}
                    d={sp.d}
                    className="connector-base"
                    stroke={gradStroke}
                    strokeWidth={isActive ? sp.width + 0.5 : sp.width}
                    strokeOpacity={isActive ? Math.min(0.95, sp.opacity + 0.22) : sp.opacity}
                  />
                ))}
                {/* Strong primary connection strand fading smoothly into the box outlines */}
                <path
                  d={spec.d}
                  className="connector-base"
                  stroke={gradStroke}
                  strokeWidth={isActive ? spec.activeWidth : spec.baseWidth}
                  strokeOpacity={isActive ? 1 : 0.84}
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
                    r={isActive ? bead.r + 0.45 : bead.r}
                    fill={bead.hollow ? '#F6F1E7' : spec.color}
                    fillOpacity={bead.hollow ? 1 : isActive ? 0.94 : 0.76}
                    stroke={spec.color}
                    strokeWidth={bead.hollow ? 1.45 : 1.0}
                    strokeOpacity={isActive ? 0.96 : 0.74}
                  />
                ))}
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
