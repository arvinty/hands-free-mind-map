import { useEffect, useState } from 'react';
import {
  DESTINATIONS,
  type DestinationId,
  type GalleryDestinationId,
  type MapDestinationId,
} from '../registry/destinations';
import type {
  NavigationSource,
  NavigationTraceEntry,
  VoiceCommandRecord,
} from '../state/useNavigationController';
import type { VoiceConnectionState } from '../voice/geminiLiveClient';

interface PresentationHudProps {
  hasStarted: boolean;
  voiceStatus: VoiceConnectionState;
  voiceMessage?: string;
  micLevel: number;
  activeDestination: MapDestinationId | GalleryDestinationId;
  activeView: 'map' | 'gallery';
  lastVoiceCommand: VoiceCommandRecord | null;
  traceOpen: boolean;
  trace: NavigationTraceEntry[];
  onStartPresentation: () => void;
  onStartRehearsalOnly: () => void;
  onReconnectVoice: () => void;
  onNavigate: (destination: DestinationId, source: NavigationSource) => void;
  onToggleTrace: () => void;
}

export function PresentationHud({
  hasStarted,
  voiceStatus,
  voiceMessage,
  micLevel,
  activeDestination,
  activeView,
  lastVoiceCommand,
  traceOpen,
  trace,
  onStartPresentation,
  onStartRehearsalOnly,
  onReconnectVoice,
  onNavigate,
  onToggleTrace,
}: PresentationHudProps) {
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    if (!lastVoiceCommand) return;
    setToastVisible(true);
    const timer = window.setTimeout(() => setToastVisible(false), 3400);
    return () => window.clearTimeout(timer);
  }, [lastVoiceCommand]);
  const dotClass =
    voiceStatus === 'listening'
      ? 'mic-dot mic-dot--listening'
      : voiceStatus === 'connecting' || voiceStatus === 'reconnecting'
        ? 'mic-dot mic-dot--connecting'
        : voiceStatus === 'error'
          ? 'mic-dot mic-dot--error'
          : 'mic-dot';

  const statusLabel =
    voiceStatus === 'listening'
      ? 'Listening'
      : voiceStatus === 'connecting'
        ? 'Connecting…'
        : voiceStatus === 'reconnecting'
          ? 'Reconnecting…'
          : voiceStatus === 'error'
            ? voiceMessage || 'Voice disconnected'
            : 'Mic paused';

  return (
    <>
      {!hasStarted && (
        <div className="start-overlay">
          <div className="start-bar">
            <div className="start-bar__text">
              <strong>On Cue</strong> · Click once to enable microphone, fullscreen, and Gemini 4
              Live voice navigation.
            </div>
            <button type="button" className="btn-primary" onClick={onStartPresentation}>
              Start Presentation
            </button>
            <button type="button" className="btn-secondary" onClick={onStartRehearsalOnly}>
              Rehearse without mic
            </button>
          </div>
        </div>
      )}

      {/* Subtle live indicator whenever Gemini 4 Live fires a tool call */}
      {toastVisible && lastVoiceCommand && (
        <div
          key={lastVoiceCommand.timestamp}
          className="live-tool-toast"
          role="status"
          aria-live="polite"
        >
          <span className="live-tool-toast__dot" aria-hidden="true" />
          <span className="live-tool-toast__label">
            {lastVoiceCommand.toolName === 'answer_curveball'
              ? 'Gemini 4 Live → Hydrogen · Database + Search'
              : 'Gemini 4 Live · 16 kHz PCM'}
          </span>
          <code className="live-tool-toast__call">
            {lastVoiceCommand.toolName === 'answer_curveball'
              ? `answer_curveball("${lastVoiceCommand.spokenCue.slice(0, 38)}${lastVoiceCommand.spokenCue.length > 38 ? '…' : ''}")`
              : `navigate_to("${lastVoiceCommand.destination}")`}
          </code>
        </div>
      )}

      {/* Discreet listening indicator + reconnect action */}
      <div className="hud-bottom-left" role="status" aria-live="polite">
        <span
          className={dotClass}
          style={{
            transform:
              voiceStatus === 'listening' ? `scale(${(1 + micLevel * 0.45).toFixed(2)})` : undefined,
          }}
        />
        <span>{statusLabel}</span>
        {hasStarted && (
          <button type="button" className="hud-pill-btn" onClick={onReconnectVoice}>
            {voiceStatus === 'idle' ? 'Enable mic' : 'Reconnect'}
          </button>
        )}
      </div>

      {/* On-screen controls derived from the single destination registry */}
      <div className="hud-bottom-right">
        <nav className="hud-nav-bar" aria-label="Presentation destinations">
          {(() => {
            const visible = DESTINATIONS.filter(
              (d) =>
                d.id !== 'scroll-assets' &&
                (d.id !== 'back-to-map' || activeView === 'gallery'),
            );
            const rest = visible.filter(
              (d) =>
                d.id !== 'curveball' &&
                d.id !== 'what-this-achieves' &&
                d.id !== 'overview',
            );
            const curveball = visible.find((d) => d.id === 'curveball');
            const achieve = visible.find((d) => d.id === 'what-this-achieves');
            const overview = visible.find((d) => d.id === 'overview');
            return [
              ...rest,
              ...(curveball ? [curveball] : []),
              ...(achieve ? [achieve] : []),
              ...(overview ? [overview] : []),
            ];
          })().map(
            (dest) => {
              const isActive = dest.id === activeDestination;
              return (
                <button
                  key={dest.id}
                  type="button"
                  className={`hud-nav-btn ${isActive ? 'hud-nav-btn--active' : ''}`}
                  onClick={() => onNavigate(dest.id, 'click')}
                  title={`Say "${dest.canonicalCue}"${dest.shortcutKey ? ` (Key ${dest.shortcutKey})` : ''}`}
                >
                  {dest.canonicalCue}
                </button>
              );
            },
          )}
        </nav>

        <button
          type="button"
          className="hud-pill-btn"
          style={{ height: 34, padding: '0 12px', background: 'rgba(251, 248, 242, 0.9)' }}
          onClick={onToggleTrace}
          aria-expanded={traceOpen}
        >
          Trace ({trace.length})
        </button>
      </div>

      {traceOpen && (
        <aside className="trace-drawer" aria-label="Navigation debug trace">
          <div className="trace-drawer__header">
            <span>Navigation Trace</span>
            <button type="button" className="hud-pill-btn" onClick={onToggleTrace}>
              Close
            </button>
          </div>
          <div className="trace-drawer__list">
            {trace.length === 0 ? (
              <div style={{ fontSize: 11, color: 'var(--ink-muted)', padding: '8px 4px' }}>
                No navigation events yet. Say a section title or click a destination.
              </div>
            ) : (
              trace.map((entry) => (
                <div key={entry.id} className="trace-row">
                  <div className="trace-row__top">
                    <span className={`trace-source trace-source--${entry.source}`}>
                      {entry.source}
                    </span>
                    <span className="trace-status">{entry.status}</span>
                  </div>
                  <div className="trace-dest">
                    {entry.requested}
                    {entry.resolved && entry.resolved !== entry.requested
                      ? ` → ${entry.resolved}`
                      : ''}
                  </div>
                  {entry.note && (
                    <div style={{ fontSize: 10, color: 'var(--ink-secondary)' }}>{entry.note}</div>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>
      )}
    </>
  );
}
