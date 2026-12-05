import { Type, type FunctionDeclaration } from '@google/genai';
import { ALLOWED_DESTINATION_IDS, DESTINATIONS } from '../registry/destinations';

export const LIVE_SYSTEM_INSTRUCTION =
  'You navigate a live presentation ("On Cue") that starts on the center title card. Fire navigate_to IMMEDIATELY as soon as you hear the end-of-section cue (or the section title) so the camera moves with zero perceived delay. Always stay completely silent after every tool call:\n' +
  '1. "presentation-ception" OR "an outdated presentation style" -> navigate_to("navigation").\n' +
  '2. "breaking the flow" OR "So why do this now?" / "Why Now?" -> navigate_to("why-now").\n' +
  '3. "Imagine you are a game asset designer presenting on your latest creations" -> navigate_to("how-it-works").\n' +
  '4. "display your new assets in action" OR "New Assets I\'ve Made" -> navigate_to("artist-gallery").\n' +
  '5. "scroll through the new assets I\'ve made" -> navigate_to("scroll-assets").\n' +
  '6. "all hands-free" OR "Now back to the mindmap" / "Back to the map" -> navigate_to("back-to-map").\n' +
  '7. "get a curveball" OR "Curveball" -> navigate_to("curveball"). (Do NOT call answer_curveball here.)\n' +
  '8. When the presenter asks a client question (e.g., "Let\'s say the client asks: [question]" such as "what was a hard part of this project you got working and how did you check it?"), immediately call answer_curveball once with that extracted question.\n' +
  '9. "right on the map" / "brand-new visual branch" OR "So what does this achieve?" -> navigate_to("what-this-achieves").\n' +
  '10. "clearly visible" OR "That\'s the end of the presentation, thank you!" / "Overview" -> navigate_to("overview").\n' +
  'Ignore all other narration. Never speak.';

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
      'Use whenever the presenter introduces a client, judge, or audience question outside the map (e.g., "Let\'s say the client asks: [question]" or "Gemini, looks like we just got a question we did not expect, [question]"). Spins up a fast Gemini 4 Hydrogen sub-agent with project data and Google Search to dynamically branch a new visual section off Curveball.',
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
