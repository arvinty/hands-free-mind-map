export type MapDestinationId =
  | 'title'
  | 'overview'
  | 'navigation'
  | 'why-now'
  | 'how-it-works'
  | 'curveball'
  | 'what-this-achieves';
export type GalleryDestinationId =
  | 'artist-gallery'
  | 'scroll-assets'
  | 'mecha-bot'
  | 'wild-fox'
  | 'combat-trooper';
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
export const WORLD_HEIGHT = 870;
export const GALLERY_FOV = 42;

export const DESTINATIONS: readonly DestinationDefinition[] = [
  {
    id: 'title',
    kind: 'map',
    canonicalCue: 'On Cue',
    visibleHeading: 'On Cue',
    aliases: ['Hands-Free Mind Map', 'Center', 'Title', 'Start', 'Home'],
    shortcutKey: '0',
    rect: { x: 518, y: 392, width: 344, height: 196 },
    accentColor: '#1E3A32',
  },
  {
    id: 'navigation',
    kind: 'map',
    canonicalCue: 'An Outdated Presentation Style',
    visibleHeading: 'An Outdated Presentation Style',
    aliases: [
      'presentation-ception',
      'So the problem we have is that we use an outdated presentation style',
      'An outdated presentation style',
      'Outdated Presentation Style',
      'The Navigation Problem',
      'Navigation Problem',
      'Problem',
      'Navigation',
    ],
    shortcutKey: '2',
    rect: { x: 74, y: 68, width: 332, height: 226 },
    accentColor: '#B3543A',
  },
  {
    id: 'why-now',
    kind: 'map',
    canonicalCue: 'Why Now?',
    visibleHeading: 'Why Now?',
    aliases: ['breaking the flow', 'So why do this now?', 'Why do this now?', 'Why Now', 'Gemini 4 Live'],
    shortcutKey: '3',
    rect: { x: 742, y: 58, width: 360, height: 244 },
    accentColor: '#69577E',
  },
  {
    id: 'how-it-works',
    kind: 'map',
    canonicalCue: 'As a Game Asset Designer',
    visibleHeading: 'As a Game Asset Designer',
    aliases: [
      'Game Asset Designer',
      'How It Works',
      'Workflow',
      'Architecture',
      'Imagine you are a game asset designer presenting on your latest creations',
      'game asset designer presenting on your latest creations',
    ],
    shortcutKey: '4',
    rect: { x: 1036, y: 396, width: 270, height: 190 },
    accentColor: '#69577E',
  },
  {
    id: 'curveball',
    kind: 'map',
    canonicalCue: 'Curveball',
    visibleHeading: 'Curveball',
    aliases: [
      "So let's say during the presentation you get a curveball",
      'you get a curveball',
      'Curveball Questions',
      'Q&A',
      'Sub-agents',
      'Dynamic Branch',
    ],
    rect: { x: 544, y: 676, width: 292, height: 144 },
    accentColor: '#9E622B',
  },
  {
    id: 'artist-gallery',
    kind: 'gallery',
    canonicalCue: "New Assets I've Made",
    visibleHeading: "New Assets I've Made",
    aliases: [
      'display your new assets in action',
      "Let's take a look New Assets I've Made",
      "Let's take a look at New Assets I've Made",
      'My New Assets',
      '3D Assets',
      'Artist Gallery',
      'Gallery',
      '3D Gallery',
      'Portfolio',
    ],
    shortcutKey: '6',
    camera: { position: [0, 6.0, 13.8], target: [0, 1.5, 0] },
    accentColor: '#69577E',
  },
  {
    id: 'scroll-assets',
    kind: 'gallery',
    canonicalCue: "Scroll through the new assets I've made",
    visibleHeading: "Scrolling New Assets",
    aliases: [
      "Gemini please scroll through the new assets I've made",
      'Scroll through the new assets',
      "Scroll through the new asserts I've made",
      'Scroll through my assets',
      'Scroll through the assets',
      'Scroll assets',
      'Circle through the assets',
      'Cycle through the assets',
      'Tour the assets',
    ],
    shortcutKey: 's',
    camera: { position: [0, 2.55, 9.8], target: [0, 1.85, 4.6] },
    accentColor: '#69577E',
  },
  {
    id: 'mecha-bot',
    kind: 'gallery',
    canonicalCue: 'Mecha Bot',
    visibleHeading: 'Mecha Bot',
    aliases: ['Robot', 'Mecha', 'Bot', 'Expressive Robot'],
    shortcutKey: '7',
    camera: { position: [-5, 2.65, 5.4], target: [-5, 1.9, 0] },
    accentColor: '#4A7C8C',
  },
  {
    id: 'wild-fox',
    kind: 'gallery',
    canonicalCue: 'Stylized Fox',
    visibleHeading: 'Stylized Fox',
    aliases: ['Fox', 'Wild Fox', 'Creature'],
    shortcutKey: '8',
    camera: { position: [0, 2.35, 5.2], target: [0, 1.65, 0] },
    accentColor: '#B3543A',
  },
  {
    id: 'combat-trooper',
    kind: 'gallery',
    canonicalCue: 'Combat Trooper',
    visibleHeading: 'Combat Trooper',
    aliases: ['Trooper', 'Soldier', 'Combat Soldier', 'Character'],
    shortcutKey: '9',
    camera: { position: [5, 2.7, 5.4], target: [5, 1.95, 0] },
    accentColor: '#8B6D3B',
  },
  {
    id: 'back-to-map',
    kind: 'action',
    canonicalCue: 'Back to the map',
    visibleHeading: 'Back to the map',
    aliases: [
      'all hands-free',
      'Now back to the mindmap',
      'Back to the mindmap',
      'Back to the mind map',
      'Back',
      'Return to map',
      'Back to map',
      'Return to the map',
    ],
    shortcutKey: 'Escape',
  },
  {
    id: 'what-this-achieves',
    kind: 'map',
    canonicalCue: 'What does this achieve?',
    visibleHeading: 'What does this achieve?',
    aliases: [
      'brand-new visual branch right on the map',
      'right on the map',
      'So what does this achieve?',
      'What this achieve?',
      'What this achieves',
      'Impact',
      'Takeaway',
      'Summary',
    ],
    shortcutKey: '5',
    rect: { x: 74, y: 422, width: 312, height: 184 },
    accentColor: '#2B5B4E',
  },
  {
    id: 'overview',
    kind: 'map',
    canonicalCue: 'Overview',
    visibleHeading: 'On Cue',
    aliases: [
      'clearly visible',
      "That's the end of the presentation, thank you!",
      "That's the end of the presentation",
      'End of presentation',
      'Full Map',
      'Zoom out',
    ],
    shortcutKey: '1',
    rect: { x: 518, y: 392, width: 344, height: 196 },
    accentColor: '#1E3A32',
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
