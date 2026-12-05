/**
 * Restrained, bespoke editorial line-art accents for each mind-map node.
 * Rendered at low opacity in the upper-right corner (and inner border for the centre card)
 * so headings and body copy remain unobstructed and projector-readable.
 */

export function OverviewArtAccent() {
  return (
    <>
      <div className="overview-inner-frame" aria-hidden="true" />
      <svg
        className="node-accent node-accent--overview"
        viewBox="0 0 96 96"
        aria-hidden="true"
      >
        <g fill="none" stroke="#E8DEC8" strokeWidth="0.9">
          <circle cx="72" cy="24" r="10" strokeOpacity="0.45" />
          <circle cx="72" cy="24" r="19" strokeOpacity="0.28" strokeDasharray="2 3" />
          <circle cx="72" cy="24" r="30" strokeOpacity="0.18" />
          <path d="M 72 6 L 72 42 M 54 24 L 90 24" strokeOpacity="0.24" />
          <path d="M 65 24 L 72 17 L 79 24 L 72 31 Z" strokeOpacity="0.42" />
        </g>
        <circle cx="72" cy="24" r="2.2" fill="#E8DEC8" fillOpacity="0.55" />
      </svg>
    </>
  );
}

export function NavigationArtAccent() {
  return (
    <svg
      className="node-accent node-accent--navigation"
      viewBox="0 0 72 72"
      aria-hidden="true"
    >
      <g fill="none" stroke="#B3543A" strokeWidth="1">
        <circle cx="48" cy="24" r="14" strokeOpacity="0.24" />
        <circle cx="48" cy="24" r="7" strokeOpacity="0.34" strokeDasharray="1.8 2.2" />
        <path d="M 48 6 L 48 42 M 30 24 L 66 24" strokeOpacity="0.22" />
        <path d="M 48 13 L 51 21 L 59 24 L 51 27 L 48 35 L 45 27 L 37 24 L 45 21 Z" strokeOpacity="0.36" />
      </g>
      <circle cx="48" cy="24" r="1.8" fill="#B3543A" fillOpacity="0.45" />
    </svg>
  );
}

export function WhyNowArtAccent() {
  return (
    <svg
      className="node-accent node-accent--why-now"
      viewBox="0 0 84 64"
      aria-hidden="true"
    >
      <g fill="none" stroke="#69577E" strokeWidth="1.05" strokeLinecap="round">
        <path d="M 26 26 Q 36 12, 46 26 T 66 26" strokeOpacity="0.34" />
        <path d="M 32 34 Q 42 22, 52 34 T 72 34" strokeOpacity="0.22" />
        <path d="M 52 13 A 14 14 0 0 1 68 27" strokeOpacity="0.26" strokeDasharray="2 2.5" />
      </g>
      <circle cx="26" cy="26" r="1.8" fill="#69577E" fillOpacity="0.42" />
      <circle cx="66" cy="26" r="2.2" fill="#69577E" fillOpacity="0.48" />
    </svg>
  );
}

export function HowItWorksArtAccent() {
  return (
    <svg
      className="node-accent node-accent--how-it-works"
      viewBox="0 0 68 56"
      aria-hidden="true"
    >
      <g fill="none" stroke="#69577E" strokeWidth="0.95">
        <path d="M 14 34 C 24 14, 42 14, 54 22" strokeOpacity="0.32" />
        <circle cx="14" cy="34" r="3" strokeOpacity="0.42" />
        <circle cx="34" cy="18" r="3.5" strokeOpacity="0.48" />
        <circle cx="54" cy="22" r="4.2" strokeOpacity="0.32" strokeDasharray="1.8 2" />
      </g>
      <circle cx="34" cy="18" r="1.4" fill="#69577E" fillOpacity="0.5" />
      <circle cx="54" cy="22" r="1.8" fill="#69577E" fillOpacity="0.52" />
    </svg>
  );
}

export function CurveballArtAccent() {
  return (
    <svg
      className="node-accent node-accent--curveball"
      viewBox="0 0 68 60"
      aria-hidden="true"
    >
      <g fill="none" stroke="#9E622B" strokeWidth="0.95" strokeLinecap="round">
        <path d="M 44 10 L 44 38 M 30 24 L 58 24" strokeOpacity="0.28" />
        <path d="M 35 15 L 53 33 M 53 15 L 35 33" strokeOpacity="0.22" />
        <path d="M 44 24 C 34 32, 26 38, 16 44" strokeOpacity="0.32" strokeDasharray="2 2.2" />
      </g>
      <path d="M 44 18 L 46.2 21.8 L 50 24 L 46.2 26.2 L 44 30 L 41.8 26.2 L 38 24 L 41.8 21.8 Z" fill="#9E622B" fillOpacity="0.36" />
      <circle cx="16" cy="44" r="1.8" fill="#9E622B" fillOpacity="0.42" />
    </svg>
  );
}

export function BranchCornerFiligree() {
  return (
    <svg
      className="node-accent node-accent--branch"
      viewBox="0 0 44 44"
      aria-hidden="true"
    >
      <g fill="none" stroke="#9E622B" strokeWidth="0.9">
        <path d="M 10 8 L 36 8 L 36 34" strokeOpacity="0.26" />
        <path d="M 18 12 L 32 12 L 32 26" strokeOpacity="0.18" />
      </g>
      <path d="M 32 12 L 34 10 L 36 12 L 34 14 Z" fill="#9E622B" fillOpacity="0.34" />
    </svg>
  );
}
