export type MapDestinationId =
  | 'title'
  | 'overview'
  | 'navigation'
  | 'why-now'
  | 'how-it-works'
  | 'curveball';
export type GalleryDestinationId =
  | 'artist-gallery'
  | 'glass-sculpture'
  | 'ceramic-vessel'
  | 'mechanical-core';
export type ActionDestinationId = 'back-to-map';

export type DestinationId = MapDestinationId | GalleryDestinationId | ActionDestinationId;

export interface WorldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export interface DestinationDefinition {
  id: DestinationId;
  kind: 'map' | 'gallery' | 'action';
  canonicalCue: string;
  visibleHeading: string;
  aliases: string[];
  shortcutKey?: string;
  rect?: WorldRect;
  camera?: CameraPreset;
  accentColor?: string;
}

export const WORLD_WIDTH = 1380;
export const WORLD_HEIGHT = 720;
export const GALLERY_FOV = 42;

export const DESTINATIONS: readonly DestinationDefinition[] = [
  {
    id: 'title',
    kind: 'map',
    canonicalCue: 'On Cue',
    visibleHeading: 'On Cue',
    aliases: ['Hands-Free Mind Map', 'Center', 'Title', 'Start', 'Home'],
    shortcutKey: '0',
    rect: { x: 518, y: 386, width: 344, height: 220 },
    accentColor: '#1E3A32',
  },
  {
    id: 'overview',
    kind: 'map',
    canonicalCue: 'Overview',
    visibleHeading: 'On Cue',
    aliases: [
      "That's the end of the presentation, thank you!",
      "That's the end of the presentation",
      'End of presentation',
      'Full Map',
      'Zoom out',
    ],
    shortcutKey: '1',
    rect: { x: 518, y: 386, width: 344, height: 220 },
    accentColor: '#1E3A32',
  },
  {
    id: 'navigation',
    kind: 'map',
    canonicalCue: 'The Navigation Problem',
    visibleHeading: 'The Navigation Problem',
    aliases: ['Navigation Problem', 'Problem', 'Navigation'],
    shortcutKey: '2',
    rect: { x: 78, y: 76, width: 298, height: 245 },
    accentColor: '#B3543A',
  },
  {
    id: 'why-now',
    kind: 'map',
    canonicalCue: 'Why Now?',
    visibleHeading: 'Why Now?',
    aliases: ['Why Now', 'Gemini 4 Live'],
    shortcutKey: '3',
    rect: { x: 742, y: 58, width: 360, height: 234 },
    accentColor: '#69577E',
  },
  {
    id: 'how-it-works',
    kind: 'map',
    canonicalCue: 'How It Works',
    visibleHeading: 'How It Works',
    aliases: [
      'Workflow',
      'Architecture',
      'Imagine you are a game asset designer presenting on your latest creations',
      'game asset designer presenting on your latest creations',
    ],
    shortcutKey: '4',
    rect: { x: 1036, y: 404, width: 264, height: 230 },
    accentColor: '#69577E',
  },
  {
    id: 'curveball',
    kind: 'map',
    canonicalCue: 'Curveball',
    visibleHeading: 'Curveball',
    aliases: ['Curveball Questions', 'Q&A', 'Sub-agents', 'Dynamic Branch'],
    shortcutKey: '5',
    rect: { x: 74, y: 416, width: 278, height: 214 },
    accentColor: '#9E622B',
  },
  {
    id: 'artist-gallery',
    kind: 'gallery',
    canonicalCue: 'Artist Gallery',
    visibleHeading: 'Artist Gallery',
    aliases: ['Gallery', '3D Gallery', 'Portfolio', '3D Artist Gallery'],
    shortcutKey: '6',
    camera: { position: [0, 4.6, 12], target: [0, 1.4, 0] },
    accentColor: '#69577E',
  },
  {
    id: 'glass-sculpture',
    kind: 'gallery',
    canonicalCue: 'Glass Sculpture',
    visibleHeading: 'Glass Sculpture',
    aliases: ['Glass', 'Sculpture', 'Glass Ribbon'],
    shortcutKey: '7',
    camera: { position: [-5, 2.6, 5.5], target: [-5, 1.6, 0] },
    accentColor: '#4A7C8C',
  },
  {
    id: 'ceramic-vessel',
    kind: 'gallery',
    canonicalCue: 'Ceramic Vessel',
    visibleHeading: 'Ceramic Vessel',
    aliases: ['Ceramic', 'Vessel', 'Vase'],
    shortcutKey: '8',
    camera: { position: [0, 2.5, 5.4], target: [0, 1.6, 0] },
    accentColor: '#B3543A',
  },
  {
    id: 'mechanical-core',
    kind: 'gallery',
    canonicalCue: 'Mechanical Core',
    visibleHeading: 'Mechanical Core',
    aliases: ['Mechanical', 'Core', 'Rings'],
    shortcutKey: '9',
    camera: { position: [5, 2.7, 5.5], target: [5, 1.6, 0] },
    accentColor: '#8B6D3B',
  },
  {
    id: 'back-to-map',
    kind: 'action',
    canonicalCue: 'Back to the map',
    visibleHeading: 'Back to the map',
    aliases: ['Back', 'Return to map', 'Back to map', 'Return to the map'],
    shortcutKey: 'Escape',
  },
] as const;

export const DESTINATION_BY_ID: Record<DestinationId, DestinationDefinition> =
  Object.fromEntries(DESTINATIONS.map((d) => [d.id, d])) as Record<
    DestinationId,
    DestinationDefinition
  >;

export const ALLOWED_DESTINATION_IDS: readonly DestinationId[] = DESTINATIONS.map((d) => d.id);

export const MAP_DESTINATIONS = DESTINATIONS.filter(
  (d): d is DestinationDefinition & { id: MapDestinationId; rect: WorldRect } => d.kind === 'map',
);

export const GALLERY_DESTINATIONS = DESTINATIONS.filter(
  (d): d is DestinationDefinition & { id: GalleryDestinationId; camera: CameraPreset } =>
    d.kind === 'gallery',
);

export function isValidDestinationId(value: unknown): value is DestinationId {
  return typeof value === 'string' && value in DESTINATION_BY_ID;
}

export function isMapDestination(id: DestinationId): id is MapDestinationId {
  return DESTINATION_BY_ID[id].kind === 'map';
}

export function isGalleryDestination(id: DestinationId): id is GalleryDestinationId {
  return DESTINATION_BY_ID[id].kind === 'gallery';
}
