import { Type, type FunctionDeclaration } from '@google/genai';
import { ALLOWED_DESTINATION_IDS, DESTINATIONS } from '../registry/destinations';

export const LIVE_SYSTEM_INSTRUCTION =
  'You navigate a live presentation ("On Cue") that starts zoomed in on the center title card. Follow these exact cue rules and stay completely silent after every tool call:\n' +
  '1. "So the problem we have is that we use an outdated presentation style" / "an outdated presentation style" -> call navigate_to("navigation").\n' +
  '2. "So why do this now?" / "Why Now?" -> call navigate_to("why-now").\n' +
  '3. "Imagine you are a game asset designer presenting on your latest creations" (or close phrasing) -> call navigate_to("how-it-works").\n' +
  '4. "Let\'s take a look New Assets I\'ve Made" / "Let\'s take a look at New Assets I\'ve Made" / "New Assets I\'ve Made" -> call navigate_to("artist-gallery"). Do NOT trigger on casual narration like "display your new assets in action".\n' +
  '5. "Gemini please scroll through the new assets I\'ve made" / "scroll through the new assets I\'ve made" -> call navigate_to("scroll-assets").\n' +
  '6. "Now back to the mindmap" / "Back to the mind map" / "Back to the map" -> call navigate_to("back-to-map").\n' +
  '7. "So let\'s say during the presentation you get a curveball" / "Curveball" -> call navigate_to("curveball"). Do NOT call answer_curveball for this navigation cue.\n' +
  '8. When the presenter introduces a client/audience question—for example "Let\'s say the client asks: [question]" (such as "So what was a hard part of this project you got working and how did you check it?") or "Gemini, looks like we just got a question we did not expect, [question]"—wait for the full question and immediately call answer_curveball once with that extracted question.\n' +
  '9. "So what does this achieve?" / "What does this achieve?" -> call navigate_to("what-this-achieves").\n' +
  '10. Only call navigate_to("overview") when the presenter says "That\'s the end of the presentation, thank you!" (or a clear closing equivalent) or explicitly asks for "Overview".\n' +
  'Also honor direct requests for any individual 3D asset (Mecha Bot, Stylized Fox, Combat Trooper). Ignore all other narration. Always remain silent.';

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
