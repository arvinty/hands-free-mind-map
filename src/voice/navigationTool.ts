import { Type, type FunctionDeclaration } from '@google/genai';
import { ALLOWED_DESTINATION_IDS, DESTINATIONS } from '../registry/destinations';

export const LIVE_SYSTEM_INSTRUCTION =
  'You navigate a live presentation. When the presenter says a destination title on its own or directly asks to go there, call navigate_to once with the matching ID. Why Now and Show Ceramic Vessel are cues. Well get to Why Now later and I made the ceramic vessel last week are narration. If the request is ambiguous, stay where you are. Keep quiet after navigation.';

export function buildNavigateToToolDeclaration(): FunctionDeclaration {
  const cueMapping = DESTINATIONS.map((d) => {
    const aliasText = d.aliases.length > 0 ? ` (aliases: ${d.aliases.join(', ')})` : '';
    return `- "${d.id}": ${d.canonicalCue}${aliasText}`;
  }).join('\n');

  return {
    name: 'navigate_to',
    description: `Move the presentation camera to a destination on the mind map or inside the 3D artist gallery. Allowed destination IDs:\n${cueMapping}`,
    parameters: {
      type: Type.OBJECT,
      properties: {
        destination: {
          type: Type.STRING,
          enum: [...ALLOWED_DESTINATION_IDS],
          description: 'The exact destination ID to navigate to.',
        },
        spoken_cue: {
          type: Type.STRING,
          description: 'Optional short phrase the presenter said to trigger navigation.',
        },
      },
      required: ['destination'],
    },
  };
}
