import { Type, type FunctionDeclaration } from '@google/genai';
import { ALLOWED_DESTINATION_IDS, DESTINATIONS } from '../registry/destinations';

export const LIVE_SYSTEM_INSTRUCTION =
  'You navigate a live presentation that starts zoomed in on the center title card. When the presenter says a destination title on its own or directly asks to go there, call navigate_to once with the matching ID. Why Now and Show Ceramic Vessel are cues. Well get to Why Now later and I made the ceramic vessel last week are narration. When the presenter says "Imagine you are a game asset designer presenting on your latest creations" (or a close phrasing about a game asset designer presenting their latest creations), immediately call navigate_to once with destination "how-it-works". Only call navigate_to with destination "overview" to zoom out wide to the full map when the presenter says "That\'s the end of the presentation, thank you!" (or a clear closing equivalent like "that\'s the end of the presentation") or explicitly asks for "Overview". When the presenter is on the Curveball section and introduces an unexpected question—for example saying "Gemini, looks like we just got a question we did not expect, [question]" or similar phrasing—immediately call answer_curveball once with the extracted question. If the request is ambiguous, stay where you are. Keep quiet after navigation or spawning a curveball.';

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

export function buildAnswerCurveballToolDeclaration(): FunctionDeclaration {
  return {
    name: 'answer_curveball',
    description:
      'Use ONLY when on the Curveball section and the presenter introduces an unexpected question (e.g., "Gemini, looks like we just got a question we did not expect, [question]"). Spins up a fast Gemini 4 Hydrogen sub-agent with project data and Google Search to dynamically branch a new visual section off Curveball.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        question: {
          type: Type.STRING,
          description: 'The exact unexpected question extracted from the presenter\'s speech.',
        },
      },
      required: ['question'],
    },
  };
}
