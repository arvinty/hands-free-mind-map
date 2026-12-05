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
  AchieveArtAccent,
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
  revealedRoutes: RouteId[];
  routePulseKey: number;
  lastVoiceCommand: VoiceCommandRecord | null;
  curveballBranches: CurveballBranch[];
  activeCurveballId: string | null;
  onNavigate: (destination: DestinationId, source: NavigationSource) => void;
  onSpawnCurveball: (question: string, source: NavigationSource) => void;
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
    gradCoords: [number, number, number, number];
    color: string;
    baseWidth: number;
    activeWidth: number;
  }
> = {
  // Centre (518..862, 386..606) -> The Navigation Problem (78..376, 76..321)
  // Smooth horizontal-to-horizontal S-curve ribbon (C1 tangent at both edges)
  'overview->navigation': {
    d: 'M 518 424 C 446 424, 448 258, 376 258',
    spirals: [
      { d: 'M 518 411 C 454 411, 456 245, 376 245', width: 1.5, opacity: 0.56 },
      { d: 'M 518 437 C 438 437, 440 271, 376 271', width: 1.25, opacity: 0.46 },
    ],
    beads: [
      { cx: 447, cy: 341, r: 4.5, hollow: true },
      { cx: 462, cy: 368, r: 2.9, hollow: false },
      { cx: 432, cy: 314, r: 2.9, hollow: false },
    ],
    gradCoords: [518, 424, 376, 258],
    color: '#B3543A',
    baseWidth: 3.4,
    activeWidth: 4.8,
  },
  // Centre (518..862, 386..606) -> Why Now (742..1102, 58..292)
  // Smooth vertical-to-vertical S-curve ribbon
  'overview->why-now': {
    d: 'M 786 386 C 786 336, 858 342, 858 292',
    spirals: [
      { d: 'M 773 386 C 773 328, 845 334, 845 292', width: 1.5, opacity: 0.56 },
      { d: 'M 799 386 C 799 344, 871 350, 871 292', width: 1.25, opacity: 0.46 },
    ],
    beads: [
      { cx: 822, cy: 339, r: 4.5, hollow: true },
      { cx: 798, cy: 346, r: 2.9, hollow: false },
      { cx: 846, cy: 332, r: 2.9, hollow: false },
    ],
    gradCoords: [786, 386, 858, 292],
    color: '#69577E',
    baseWidth: 3.4,
    activeWidth: 4.8,
  },
  // Why Now (742..1102, 58..292) -> How It Works (1036..1300, 404..634)
  // Smooth vertical-to-vertical S-curve offshoot ribbon
  'why-now->how-it-works': {
    d: 'M 1046 292 C 1046 352, 1152 344, 1152 404',
    spirals: [
      { d: 'M 1034 292 C 1034 360, 1140 352, 1140 404', width: 1.4, opacity: 0.54 },
      { d: 'M 1058 292 C 1058 344, 1164 336, 1164 404', width: 1.15, opacity: 0.44 },
    ],
    beads: [
      { cx: 1099, cy: 348, r: 4.2, hollow: true },
      { cx: 1072, cy: 339, r: 2.7, hollow: false },
      { cx: 1126, cy: 357, r: 2.7, hollow: false },
    ],
    gradCoords: [1046, 292, 1152, 404],
    color: '#69577E',
    baseWidth: 3.0,
    activeWidth: 4.2,
  },
  // Centre (518..862, 386..606) -> Curveball (74..352, 416..630)
  // Smooth horizontal-to-horizontal gentle wave ribbon
  'overview->curveball': {
    d: 'M 518 524 C 458 524, 412 520, 352 520',
    spirals: [
      { d: 'M 518 511 C 458 511, 412 507, 352 507', width: 1.45, opacity: 0.56 },
      { d: 'M 518 537 C 458 537, 412 533, 352 533', width: 1.2, opacity: 0.46 },
    ],
    beads: [
      { cx: 435, cy: 522, r: 4.3, hollow: true },
      { cx: 458, cy: 510, r: 2.8, hollow: false },
      { cx: 412, cy: 534, r: 2.8, hollow: false },
    ],
    gradCoords: [518, 524, 352, 520],
    color: '#9E622B',
    baseWidth: 3.2,
    activeWidth: 4.6,
  },
  // As a Game Asset Designer (1036..1300, 404..634) -> What does this achieve? (544..836, 694..898)
  // Smooth sweeping vertical-to-horizontal ribbon connecting section 3 to section 4
  'how-it-works->what-this-achieves': {
    d: 'M 1124 634 C 1124 760, 960 796, 836 796',
    spirals: [
      { d: 'M 1138 634 C 1138 772, 968 809, 836 809', width: 1.45, opacity: 0.56 },
      { d: 'M 1110 634 C 1110 748, 952 783, 836 783', width: 1.2, opacity: 0.46 },
    ],
    beads: [
      { cx: 1026, cy: 762, r: 4.3, hollow: true },
      { cx: 1054, cy: 742, r: 2.8, hollow: false },
      { cx: 994, cy: 778, r: 2.8, hollow: false },
    ],
    gradCoords: [1124, 634, 836, 796],
    color: '#2B5B4E',
    baseWidth: 3.3,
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
  revealedRoutes,
  routePulseKey,
  lastVoiceCommand,
  curveballBranches,
  activeCurveballId,
  onNavigate,
  onSpawnCurveball,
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

  // Manual mouse drag-to-pan + wheel-to-zoom state
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    totalDist: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0, totalDist: 0 });
  const suppressClickRef = useRef(false);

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
      const lambda = 8.6;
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
  const achieveRect = DESTINATION_BY_ID['what-this-achieves'].rect!;

  const isFocused = activeDestination !== 'overview' || activeCurveballId !== null;
  const [mapThumbMissing, setMapThumbMissing] = useState(false);
  const [galleryThumbMissing, setGalleryThumbMissing] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      totalDist: 0,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.totalDist += Math.hypot(dx, dy);

    if (drag.totalDist > 5) {
      if (!isDragging) {
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      suppressClickRef.current = true;

      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const cur = currentPoseRef.current;
      cur.x -= dx / cur.scale;
      cur.y -= dy / cur.scale;
      targetPoseRef.current = { ...cur };
      applyTransform(cur, viewport.w, viewport.h);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    if (isDragging) {
      setIsDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!visible) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const cur = currentPoseRef.current;
    const zoomFactor = Math.exp(-e.deltaY * 0.0012);
    const nextScale = Math.max(0.32, Math.min(3.2, cur.scale * zoomFactor));

    // Zoom toward the cursor position
    const worldXAtCursor = (e.clientX - viewport.w / 2) / cur.scale + cur.x;
    const worldYAtCursor = (e.clientY - viewport.h / 2) / cur.scale + cur.y;

    cur.x = worldXAtCursor - (e.clientX - viewport.w / 2) / nextScale;
    cur.y = worldYAtCursor - (e.clientY - viewport.h / 2) / nextScale;
    cur.scale = nextScale;

    targetPoseRef.current = { ...cur };
    applyTransform(cur, viewport.w, viewport.h);
  };

  return (
    <div
      className={`mindmap-viewport ${visible ? '' : 'mindmap-viewport--hidden'} ${isDragging ? 'mindmap-viewport--dragging' : ''}`}
      aria-hidden={!visible}
      data-active-destination={activeCurveballId ?? activeDestination}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClickCapture={handleClickCapture}
      onWheel={handleWheel}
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
            {(Object.keys(CONNECTOR_SPECS) as RouteId[]).map((routeId) => {
              const spec = CONNECTOR_SPECS[routeId];
              const [x1, y1, x2, y2] = spec.gradCoords;
              return (
                <linearGradient
                  key={routeId}
                  id={`grad-${routeId}`}
                  gradientUnits="userSpaceOnUse"
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                >
                  <stop offset="0%" stopColor={spec.color} stopOpacity="0.12" />
                  <stop offset="18%" stopColor={spec.color} stopOpacity="0.92" />
                  <stop offset="82%" stopColor={spec.color} stopOpacity="0.92" />
                  <stop offset="100%" stopColor={spec.color} stopOpacity="0.12" />
                </linearGradient>
              );
            })}
          </defs>

          {(Object.keys(CONNECTOR_SPECS) as RouteId[]).map((routeId) => {
            if (!revealedRoutes.includes(routeId)) return null;
            const spec = CONNECTOR_SPECS[routeId];
            const isActive = activeRoute === routeId;
            const gradStroke = `url(#grad-${routeId})`;
            return (
              <g key={routeId}>
                {/* Companion strands draw smoothly out when this route is first navigated to */}
                {spec.spirals.map((sp, i) => (
                  <path
                    key={i}
                    d={sp.d}
                    pathLength={100}
                    className="connector-base connector-draw"
                    style={{ animationDelay: `${(i + 1) * 70}ms` }}
                    stroke={gradStroke}
                    strokeWidth={isActive ? sp.width + 0.5 : sp.width}
                    strokeOpacity={isActive ? Math.min(0.95, sp.opacity + 0.22) : sp.opacity}
                  />
                ))}
                {/* Primary connection strand draws smoothly out on navigation */}
                <path
                  d={spec.d}
                  pathLength={100}
                  className="connector-base connector-draw"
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
                {/* Filled & hollow orbital beads fade in as the connector draws */}
                {spec.beads.map((bead, idx) => (
                  <circle
                    key={idx}
                    cx={bead.cx}
                    cy={bead.cy}
                    r={isActive ? bead.r + 0.45 : bead.r}
                    className="connector-bead"
                    style={{ animationDelay: `${260 + idx * 90}ms` }}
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
          <span className="map-card__eyebrow">The Problem</span>
          <h2 className="map-card__title">The Navigation Problem</h2>
          <p className="map-card__body">
            Using PowerPoint decks for work presentations have always been clunky, locking you into
            a rigid slide-by-slide flow. When a conversation jumps ahead or circles back, you’re
            stuck clicking through slides while trying to keep talking.
          </p>
          <div className="problem-thumb-wrap">
            <div className="problem-thumb-frame">
              {!mapThumbMissing ? (
                <img
                  src="/images/powerpoint-deck-thumb.jpg"
                  alt="PowerPoint presentation deck with a linear slide-by-slide sidebar"
                  className="problem-thumb-img"
                  onError={() => setMapThumbMissing(true)}
                />
              ) : (
                <svg viewBox="0 0 124 63" width="100%" height="100%" aria-hidden="true">
                  <rect width="124" height="63" fill="#F6F1E7" />
                  <rect width="124" height="10" fill="#B3543A" />
                  <rect x="4" y="14" width="22" height="12" rx="1.5" fill="#E8DFD1" stroke="#B3543A" strokeWidth="1" />
                  <rect x="4" y="29" width="22" height="12" rx="1.5" fill="#EDE6DA" />
                  <rect x="4" y="44" width="22" height="12" rx="1.5" fill="#EDE6DA" />
                  <rect x="32" y="14" width="86" height="44" rx="2" fill="#FFFDF8" stroke="#D9CEBD" />
                </svg>
              )}
            </div>
            <span className="problem-thumb-caption">
              Clicking backward and forward through a rigid deck breaks the flow.
            </span>
          </div>
        </section>

        {/* 3. Why Now */}
        <section
          role="button"
          tabIndex={0}
          aria-label="Why Now?"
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
          <span className="map-card__eyebrow">Responsiveness</span>
          <h2 className="map-card__title">Why Now?</h2>
          <p className="map-card__body">
            Gemini 4 Live now allows apps to update instructions and tools mid-conversation
            instantly, enabling seamless transitions between presentation sections. The app has
            mapped out exact coordinates within the mind map to navigate to on voice cues—like now:
            “Imagine you are a game asset designer presenting on your latest creations.”
          </p>

          <div className={`tool-example-box ${lastVoiceCommand ? 'tool-example-box--live' : ''}`}>
            <div className="tool-example-header">
              <span className="tool-example-badge">
                {lastVoiceCommand ? 'Live Voice Result' : 'Example'}
              </span>
              <span style={{ fontSize: '9px', color: 'var(--ink-muted)' }}>
                {lastVoiceCommand
                  ? 'gemini-4-live · 16 kHz PCM · silent'
                  : 'gemini-4-live · 16 kHz PCM audio'}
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

        {/* 4. As a Game Asset Designer */}
        <section
          role="button"
          tabIndex={0}
          aria-label="As a Game Asset Designer"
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
          <span className="map-card__eyebrow">3D Showcase</span>
          <h2 className="map-card__title">As a Game Asset Designer</h2>
          <p className="map-card__body">
            Easily navigate through a complex 3D environment to display your new assets in action.
          </p>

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
                  src="/images/new-assets-thumb.jpg"
                  alt="3D game asset showcase featuring Mecha Bot, Stylized Fox, and Combat Trooper in their worlds"
                  onError={() => setGalleryThumbMissing(true)}
                />
              ) : (
                <svg viewBox="0 0 82 48" width="100%" height="100%" aria-hidden="true">
                  <rect width="82" height="48" fill="#E8E0D2" />
                </svg>
              )}
            </div>
            <div className="gallery-entry-meta">
              <span className="gallery-entry-label">New Assets I&apos;ve Made</span>
              <span className="gallery-entry-cue">Say “New Assets I&apos;ve Made” anytime</span>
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
            <span className="map-card__eyebrow">Two-Model Split</span>
            <span className="curveball-model-pill">live → hydrogen · LOW + Search</span>
          </div>
          <h2 className="map-card__title">Curveball</h2>
          <p className="map-card__body">
            Gemini 4 Live streams 16 kHz audio silently; on unexpected questions it delegates to
            Gemini 4 Hydrogen (thinkingLevel: LOW) + Google Search to branch a cited visual card.
          </p>

          <div className="curveball-voice-cue">
            <div className="curveball-voice-cue__top">
              <span className="curveball-voice-cue__label">
                {curveballBranches.length > 0
                  ? `${curveballBranches.length} live ${curveballBranches.length === 1 ? 'branch' : 'branches'} spawned`
                  : 'Demo Curveball'}
              </span>
              <button
                type="button"
                className="curveball-demo-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onSpawnCurveball(
                    'What was a hard part you got working and how did you check it?',
                    'click',
                  );
                }}
              >
                Run Demo
              </button>
            </div>
            <span className="curveball-voice-cue__phrase">
              “What was a hard part you got working and how did you check it?”
            </span>
          </div>
        </section>

        {/* 6. Final Section: What does this achieve? */}
        <section
          role="button"
          tabIndex={0}
          aria-label="What does this achieve?"
          className={`map-card map-card--achieve ${activeDestination === 'what-this-achieves' ? 'map-card--active' : ''}`}
          style={{
            left: achieveRect.x,
            top: achieveRect.y,
            width: achieveRect.width,
            height: achieveRect.height,
          }}
          onClick={() => onNavigate('what-this-achieves', 'click')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('what-this-achieves', 'keyboard');
            }
          }}
        >
          <AchieveArtAccent />
          <span className="map-card__eyebrow">Presentations Revolutionised</span>
          <h2 className="map-card__title">What does this achieve?</h2>
          <p className="map-card__body">
            Presenters can now navigate precisely through a complete picture of their ideas at the
            speed of conversation, without ever touching a clicker. Transitions between ideas are
            natural and how everything connects is clearly visible.
          </p>
          <div className="achieve-pills">
            <span className="achieve-pill">Stay in flow</span>
            <span className="achieve-pill">Live 3D control</span>
            <span className="achieve-pill">Instant Q&amp;A</span>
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
