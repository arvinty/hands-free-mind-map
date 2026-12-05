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

export type NavigationSource = 'voice' | 'click' | 'keyboard';

export type RouteId =
  | 'overview->navigation'
  | 'overview->why-now'
  | 'why-now->how-it-works';

export interface VoiceCommandRecord {
  spokenCue: string;
  destination: DestinationId;
  timestamp: number;
}

export interface NavigationTraceEntry {
  id: number;
  source: NavigationSource;
  requested: string;
  resolved: MapDestinationId | GalleryDestinationId | null;
  status: 'navigated' | 'duplicate-skipped' | 'invalid';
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
    case 'overview':
    default:
      return null;
  }
}

export function useNavigationController() {
  const [activeDestination, setActiveDestination] = useState<
    MapDestinationId | GalleryDestinationId
  >('overview');
  const [lastMapSection, setLastMapSection] = useState<MapDestinationId>('overview');
  const [activeRoute, setActiveRoute] = useState<RouteId | null>(null);
  const [routePulseKey, setRoutePulseKey] = useState(0);
  const [lastVoiceCommand, setLastVoiceCommand] = useState<VoiceCommandRecord | null>(null);
  const [trace, setTrace] = useState<NavigationTraceEntry[]>([]);

  const activeDestinationRef = useRef<MapDestinationId | GalleryDestinationId>('overview');
  const lastMapSectionRef = useRef<MapDestinationId>('overview');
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
        resolved = lastMapSectionRef.current;
      } else {
        resolved = rawDestination;
      }

      if (resolved === activeDestinationRef.current) {
        appendTrace({
          source,
          requested: rawDestination,
          resolved,
          status: 'duplicate-skipped',
          note: 'Already at destination',
        });
        return { ok: true, status: 'duplicate-skipped', resolvedDestination: resolved };
      }

      activeDestinationRef.current = resolved;
      setActiveDestination(resolved);

      if (isMapDestination(resolved)) {
        lastMapSectionRef.current = resolved;
        setLastMapSection(resolved);
        const route = resolveRouteForMapDestination(resolved);
        setActiveRoute(route);
        if (route) {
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
      routePulseKey,
      lastVoiceCommand,
      trace,
      dispatchNavigation,
    }),
    [
      activeView,
      activeDestination,
      currentMapDestination,
      currentGalleryDestination,
      lastMapSection,
      activeRoute,
      routePulseKey,
      lastVoiceCommand,
      trace,
      dispatchNavigation,
    ],
  );
}
