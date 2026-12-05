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
      viewBox="0 0 298 245"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#B3543A" strokeWidth="0.95">
        <circle cx="264" cy="32" r="13" strokeOpacity="0.22" />
        <circle cx="264" cy="32" r="6.5" strokeOpacity="0.32" strokeDasharray="1.8 2.2" />
        <path d="M 264 15 L 264 49 M 247 32 L 281 32" strokeOpacity="0.2" />
        <path
          d="M 264 22 L 266.8 29.2 L 274 32 L 266.8 34.8 L 264 42 L 261.2 34.8 L 254 32 L 261.2 29.2 Z"
          strokeOpacity="0.32"
        />
      </g>
      <circle cx="264" cy="32" r="1.7" fill="#B3543A" fillOpacity="0.42" />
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
      viewBox="0 0 264 230"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#69577E" strokeWidth="0.95">
        <path d="M 206 36 C 216 19, 232 19, 244 25" strokeOpacity="0.32" />
        <circle cx="206" cy="36" r="2.6" strokeOpacity="0.38" />
        <circle cx="225" cy="22" r="3.1" strokeOpacity="0.44" />
        <circle cx="244" cy="25" r="3.8" strokeOpacity="0.28" strokeDasharray="1.8 2" />
      </g>
      <circle cx="225" cy="22" r="1.3" fill="#69577E" fillOpacity="0.46" />
      <circle cx="244" cy="25" r="1.7" fill="#69577E" fillOpacity="0.48" />
    </svg>
  );
}

export function CurveballArtAccent() {
  return (
    <svg
      className="node-spiral-overlay"
      viewBox="0 0 278 214"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#9E622B" strokeWidth="0.9" strokeLinecap="round">
        <path d="M 248 36 L 248 58 M 237 47 L 259 47" strokeOpacity="0.26" />
        <path d="M 240 39 L 256 55 M 256 39 L 240 55" strokeOpacity="0.18" />
      </g>
      <path
        d="M 248 42 L 250 45 L 253 47 L 250 49 L 248 52 L 246 49 L 243 47 L 246 45 Z"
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
      viewBox="0 0 256 224"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill="none" stroke="#2B5B4E" strokeWidth="0.95" strokeLinecap="round">
        <circle cx="222" cy="30" r="12" strokeOpacity="0.22" />
        <circle cx="222" cy="30" r="18" strokeOpacity="0.14" strokeDasharray="2 2.5" />
        <path d="M 216 30 L 220 34 L 229 25" strokeWidth="1.35" strokeOpacity="0.45" />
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
