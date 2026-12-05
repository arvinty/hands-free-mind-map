/**
 * Clean, restrained editorial corner emblems for each mind-map node.
 * No jarring border kinks — keeps typography 100% unobstructed and crisp.
 */

export function OverviewArtAccent() {
  return (
    <>
      <div className="overview-inner-frame" aria-hidden="true" />
      <svg
        className="node-spiral-overlay"
        viewBox="0 0 344 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g fill="none" stroke="#E8DEC8" strokeWidth="0.9">
          <circle cx="304" cy="38" r="10" strokeOpacity="0.38" />
          <circle cx="304" cy="38" r="19" strokeOpacity="0.22" strokeDasharray="2 3" />
          <circle cx="304" cy="38" r="28" strokeOpacity="0.12" />
          <path d="M 304 22 L 304 54 M 288 38 L 320 38" strokeOpacity="0.2" />
        </g>
        <circle cx="304" cy="38" r="2.1" fill="#E8DEC8" fillOpacity="0.48" />
      </svg>
    </>
  );
}

export function NavigationArtAccent() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 332 226"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#B3543A" strokeWidth="0.9">
        <circle cx="308" cy="21" r="9.5" strokeOpacity="0.24" />
        <circle cx="308" cy="21" r="4.8" strokeOpacity="0.34" strokeDasharray="1.6 2" />
        <path d="M 308 8 L 308 34 M 295 21 L 321 21" strokeOpacity="0.2" />
        <path
          d="M 308 13.5 L 310 19 L 315.5 21 L 310 23 L 308 28.5 L 306 23 L 300.5 21 L 306 19 Z"
          strokeOpacity="0.32"
        />
      </g>
      <circle cx="308" cy="21" r="1.5" fill="#B3543A" fillOpacity="0.44" />
    </svg>
  );
}

export function WhyNowArtAccent() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 360 234"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#69577E" strokeWidth="1.05" strokeLinecap="round">
        <path d="M 294 30 Q 304 17, 314 30 T 334 30" strokeOpacity="0.32" />
        <path d="M 300 37 Q 310 26, 320 37 T 340 37" strokeOpacity="0.2" />
      </g>
      <circle cx="294" cy="30" r="1.7" fill="#69577E" fillOpacity="0.36" />
      <circle cx="334" cy="30" r="2.1" fill="#69577E" fillOpacity="0.44" />
    </svg>
  );
}

export function HowItWorksArtAccent() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 270 190"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#69577E" strokeWidth="0.9">
        <path d="M 216 24 C 225 11, 240 11, 252 17" strokeOpacity="0.32" />
        <circle cx="216" cy="24" r="2.3" strokeOpacity="0.38" />
        <circle cx="234" cy="14" r="2.8" strokeOpacity="0.44" />
        <circle cx="252" cy="17" r="3.4" strokeOpacity="0.28" strokeDasharray="1.8 2" />
      </g>
      <circle cx="234" cy="14" r="1.2" fill="#69577E" fillOpacity="0.46" />
      <circle cx="252" cy="17" r="1.5" fill="#69577E" fillOpacity="0.48" />
    </svg>
  );
}

export function CurveballArtAccent() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 292 144"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#9E622B" strokeWidth="0.9" strokeLinecap="round">
        <path d="M 262 40 L 262 60 M 252 50 L 272 50" strokeOpacity="0.26" />
        <path d="M 255 43 L 269 57 M 269 43 L 255 57" strokeOpacity="0.18" />
      </g>
      <path
        d="M 262 45 L 264 48 L 267 50 L 264 52 L 262 55 L 260 52 L 257 50 L 260 48 Z"
        fill="#9E622B"
        fillOpacity="0.36"
      />
    </svg>
  );
}

export function AchieveArtAccent() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 312 184"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#2B5B4E" strokeWidth="0.95" strokeLinecap="round">
        <circle cx="282" cy="24" r="10.5" strokeOpacity="0.22" />
        <circle cx="282" cy="24" r="16" strokeOpacity="0.14" strokeDasharray="2 2.5" />
        <path d="M 277 24 L 280.5 27.5 L 288 19.5" strokeWidth="1.3" strokeOpacity="0.45" />
      </g>
    </svg>
  );
}

export function BranchCornerFiligree() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 334 258"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#9E622B" strokeWidth="0.9">
        <path d="M 298 10 L 324 10 L 324 36" strokeOpacity="0.22" />
      </g>
      <path d="M 320 14 L 322 12 L 324 14 L 322 16 Z" fill="#9E622B" fillOpacity="0.32" />
    </svg>
  );
}
