export type CurveballVisual =
  | {
      type: 'bars';
      caption: string;
      items: Array<{
        label: string;
        value: number; // 0..100 normalized bar length
        displayValue: string;
        highlight?: boolean;
      }>;
    }
  | {
      type: 'diagram';
      caption: string;
      nodes: Array<{
        label: string;
        detail: string;
      }>;
    }
  | {
      type: 'stat';
      caption: string;
      heroValue: string;
      heroLabel: string;
      metrics: Array<{
        label: string;
        value: string;
      }>;
    };

export interface CurveballSource {
  title: string;
  uri?: string;
}

export interface CurveballBranch {
  id: string;
  question: string;
  status: 'loading' | 'ready' | 'error';
  title: string;
  summary: string;
  keyTakeaway?: string;
  visual?: CurveballVisual;
  sources: CurveballSource[];
  model: string;
  thinkingLevel: string;
  latencyMs?: number;
  errorMessage?: string;
  rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}
