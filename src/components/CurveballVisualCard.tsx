import type { CurveballVisual } from '../types/curveball';

export function CurveballVisualCard({ visual }: { visual: CurveballVisual }) {
  if (visual.type === 'bars') {
    const items = Array.isArray(visual.items) ? visual.items.slice(0, 4) : [];
    return (
      <div className="cb-visual cb-visual--bars" aria-label={visual.caption}>
        <div className="cb-visual__caption">{visual.caption}</div>
        <div className="cb-bars">
          {items.map((item, idx) => {
            const pct = Math.max(12, Math.min(100, Number(item.value) || 50));
            return (
              <div key={idx} className="cb-bar-row">
                <span className="cb-bar-label">{item.label}</span>
                <div className="cb-bar-track">
                  <div
                    className={`cb-bar-fill ${item.highlight ? 'cb-bar-fill--highlight' : ''}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="cb-bar-val">{item.displayValue}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (visual.type === 'diagram') {
    const nodes = Array.isArray(visual.nodes) ? visual.nodes.slice(0, 3) : [];
    return (
      <div className="cb-visual cb-visual--diagram" aria-label={visual.caption}>
        <div className="cb-visual__caption">{visual.caption}</div>
        <div className="cb-diagram">
          {nodes.map((node, idx) => (
            <div key={idx} className="cb-diagram-step">
              <div className="cb-diagram-node">
                <span className="cb-diagram-num">0{idx + 1}</span>
                <span className="cb-diagram-title">{node.label}</span>
                <span className="cb-diagram-detail">{node.detail}</span>
              </div>
              {idx < nodes.length - 1 && (
                <span className="cb-diagram-arrow" aria-hidden="true">
                  →
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 'stat' dominant visual
  const metrics = Array.isArray(visual.metrics) ? visual.metrics.slice(0, 2) : [];
  return (
    <div className="cb-visual cb-visual--stat" aria-label={visual.caption}>
      <div className="cb-visual__caption">{visual.caption}</div>
      <div className="cb-stat-grid">
        <div className="cb-stat-hero">
          <div className="cb-stat-hero-val">{visual.heroValue}</div>
          <div className="cb-stat-hero-label">{visual.heroLabel}</div>
        </div>
        <div className="cb-stat-side">
          {metrics.map((m, idx) => (
            <div key={idx} className="cb-stat-mini">
              <span className="cb-stat-mini-label">{m.label}</span>
              <span className="cb-stat-mini-val">{m.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
