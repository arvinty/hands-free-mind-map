import {
  EndSensitivity,
  GoogleGenAI,
  Modality,
  StartSensitivity,
  type LiveServerMessage,
  type Session,
} from '@google/genai';
import {
  buildAnswerCurveballToolDeclaration,
  buildNavigateToToolDeclaration,
  LIVE_SYSTEM_INSTRUCTION,
} from './navigationTool';

export type VoiceConnectionState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'reconnecting'
  | 'error';

export interface ToolNavigationEvent {
  destination: string;
  spokenCue?: string;
}

export interface GeminiLiveClientOptions {
  onStatusChange: (status: VoiceConnectionState, message?: string) => void;
  onMicLevel?: (level: number) => void;
  onNavigateToolCall: (event: ToolNavigationEvent) => {
    ok: boolean;
    status: string;
    resolvedDestination: string | null;
  };
  onCurveballToolCall: (question: string) => boolean;
}

interface TokenResponse {
  token: string;
  model: string;
  expiresAt?: string;
}

const TARGET_SAMPLE_RATE = 16000;

function downsampleTo16kPcm16(input: Float32Array, inputSampleRate: number): ArrayBuffer {
  if (inputSampleRate === TARGET_SAMPLE_RATE) {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      const sample = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
    return buffer;
  }

  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const outputLength = Math.floor(input.length / ratio);
  const buffer = new ArrayBuffer(outputLength * 2);
  const view = new DataView(buffer);

  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < outputLength) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    const avg = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, avg));
    view.setInt16(offsetResult * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  return buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

const AUDIO_WORKLET_SOURCE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(512);
    this.offset = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) return true;
    const channel = input[0];
    let i = 0;
    while (i < channel.length) {
      const remaining = this.buffer.length - this.offset;
      const toCopy = Math.min(remaining, channel.length - i);
      this.buffer.set(channel.subarray(i, i + toCopy), this.offset);
      this.offset += toCopy;
      i += toCopy;
      if (this.offset >= this.buffer.length) {
        this.port.postMessage(this.buffer.slice());
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('pcm-capture-processor', PcmCaptureProcessor);
`;

export class GeminiLiveClient {
  private readonly options: GeminiLiveClientOptions;
  private session: Session | null = null;
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private scriptNode: ScriptProcessorNode | null = null;
  private silentGain: GainNode | null = null;
  private isConnecting = false;
  private intentionalClose = false;

  constructor(options: GeminiLiveClientOptions) {
    this.options = options;
  }

  async start(): Promise<void> {
    if (this.isConnecting) return;
    this.isConnecting = true;
    this.intentionalClose = false;
    this.options.onStatusChange('connecting', 'Requesting microphone and Live session…');

    try {
      await this.ensureMicrophone();
      await this.connectSession();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start voice navigation';
      this.options.onStatusChange('error', msg);
      throw err;
    } finally {
      this.isConnecting = false;
    }
  }

  async reconnect(): Promise<void> {
    if (this.isConnecting) return;
    this.isConnecting = true;
    this.intentionalClose = false;
    this.options.onStatusChange('reconnecting', 'Reconnecting Gemini Live session…');

    try {
      this.closeSessionOnly();
      await this.ensureMicrophone();
      await this.connectSession();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reconnect failed';
      this.options.onStatusChange('error', msg);
    } finally {
      this.isConnecting = false;
    }
  }

  stop(): void {
    this.intentionalClose = true;
    this.closeSessionOnly();
    this.stopAudioCapture();
    this.options.onStatusChange('idle');
  }

  private async ensureMicrophone(): Promise<void> {
    if (this.mediaStream && this.audioContext) {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone API is unavailable in this browser context.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.mediaStream = stream;

    const audioCtx = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
    this.audioContext = audioCtx;
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    const source = audioCtx.createMediaStreamSource(stream);
    this.sourceNode = source;

    const silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;
    silentGain.connect(audioCtx.destination);
    this.silentGain = silentGain;

    const handlePcmFrame = (samples: Float32Array) => {
      let sumSquares = 0;
      for (let i = 0; i < samples.length; i++) {
        sumSquares += samples[i] * samples[i];
      }
      const rms = Math.sqrt(sumSquares / Math.max(1, samples.length));
      this.options.onMicLevel?.(Math.min(1, rms * 8));

      if (!this.session) return;
      const pcmBuffer = downsampleTo16kPcm16(samples, audioCtx.sampleRate);
      const base64 = arrayBufferToBase64(pcmBuffer);
      try {
        this.session.sendRealtimeInput({
          audio: {
            data: base64,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
      } catch {
        // Ignore transient send errors during reconnect
      }
    };

    if (audioCtx.audioWorklet) {
      try {
        const blob = new Blob([AUDIO_WORKLET_SOURCE], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        try {
          await audioCtx.audioWorklet.addModule(url);
        } finally {
          URL.revokeObjectURL(url);
        }
        const worklet = new AudioWorkletNode(audioCtx, 'pcm-capture-processor');
        worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
          handlePcmFrame(event.data);
        };
        source.connect(worklet);
        worklet.connect(silentGain);
        this.workletNode = worklet;
        return;
      } catch {
        // Fallback to ScriptProcessorNode below
      }
    }

    const processor = audioCtx.createScriptProcessor(2048, 1, 1);
    processor.onaudioprocess = (event) => {
      const channelData = event.inputBuffer.getChannelData(0);
      handlePcmFrame(channelData);
    };
    source.connect(processor);
    processor.connect(silentGain);
    this.scriptNode = processor;
  }

  private async connectSession(): Promise<void> {
    const res = await fetch('/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Token endpoint failed' }));
      throw new Error(errBody.error || `Token request failed (${res.status})`);
    }

    const { token, model } = (await res.json()) as TokenResponse;

    const ai = new GoogleGenAI({
      apiKey: token,
      httpOptions: { apiVersion: 'v1alpha' },
    });

    const navToolDeclaration = buildNavigateToToolDeclaration();
    const curveballToolDeclaration = buildAnswerCurveballToolDeclaration();

    const session = await ai.live.connect({
      model,
      config: {
        // Keep spoken assistant output muted during presentation by never playing output audio.
        responseModalities: [Modality.AUDIO],
        temperature: 0,
        thinkingConfig: {
          thinkingBudget: 0,
        },
        realtimeInputConfig: {
          automaticActivityDetection: {
            startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_HIGH,
            endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
            prefixPaddingMs: 60,
            silenceDurationMs: 180,
          },
        },
        systemInstruction: {
          parts: [{ text: LIVE_SYSTEM_INSTRUCTION }],
        },
        tools: [{ functionDeclarations: [navToolDeclaration, curveballToolDeclaration] }],
      },
      callbacks: {
        onopen: () => {
          this.options.onStatusChange('listening', `Listening (${model})`);
        },
        onmessage: (message: LiveServerMessage) => {
          this.handleServerMessage(message);
        },
        onerror: (event: ErrorEvent) => {
          const msg = event?.message || 'Gemini Live connection error';
          this.options.onStatusChange('error', msg);
        },
        onclose: () => {
          this.session = null;
          if (!this.intentionalClose) {
            this.options.onStatusChange('error', 'Live session closed. Click Reconnect to resume.');
          }
        },
      },
    });

    this.session = session;
  }

  private handleServerMessage(message: LiveServerMessage): void {
    // Intentionally ignore server audio output so assistant stays silent during presentation.
    const calls = message.toolCall?.functionCalls;
    if (!calls || calls.length === 0) return;

    const responses = calls.map((call) => {
      if (call.name === 'navigate_to') {
        const args = (call.args ?? {}) as Record<string, unknown>;
        const destination = typeof args.destination === 'string' ? args.destination : '';
        const spokenCue = typeof args.spoken_cue === 'string' ? args.spoken_cue : undefined;

        // Immediately move the camera BEFORE sending the tool response
        const result = this.options.onNavigateToolCall({ destination, spokenCue });

        return {
          id: call.id,
          name: call.name,
          response: {
            ok: result.ok,
            status: result.status,
            destination: result.resolvedDestination,
            instruction: 'Navigation completed. Remain silent.',
          },
        };
      }

      if (call.name === 'answer_curveball') {
        const args = (call.args ?? {}) as Record<string, unknown>;
        const question = typeof args.question === 'string' ? args.question.trim() : '';
        const spawned = question ? this.options.onCurveballToolCall(question) : false;
        return {
          id: call.id,
          name: call.name,
          response: {
            ok: spawned,
            status: spawned ? 'curveball-spawned' : 'invalid-question',
            instruction: spawned
              ? 'Curveball sub-agent launched and camera moved. Remain silent.'
              : 'No valid question extracted. Remain silent.',
          },
        };
      }

      return {
        id: call.id,
        name: call.name,
        response: { ok: false, error: `Unknown tool: ${call.name}` },
      };
    });

    if (this.session && responses.length > 0) {
      this.session.sendToolResponse({ functionResponses: responses });
    }
  }

  private closeSessionOnly(): void {
    if (this.session) {
      try {
        this.session.close();
      } catch {
        // Ignore close errors
      }
      this.session = null;
    }
  }

  private stopAudioCapture(): void {
    this.workletNode?.disconnect();
    this.scriptNode?.disconnect();
    this.sourceNode?.disconnect();
    this.silentGain?.disconnect();
    this.workletNode = null;
    this.scriptNode = null;
    this.sourceNode = null;
    this.silentGain = null;

    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        track.stop();
      }
      this.mediaStream = null;
    }

    if (this.audioContext) {
      void this.audioContext.close();
      this.audioContext = null;
    }
  }
}
