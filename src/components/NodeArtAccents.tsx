/**
 * Perimeter-hugging, opacity-fading spiral-border accents for every mind-map node.
 * Strands enter tangentially from the external connectors, follow the rounded box
 * outline, and dissolve smoothly via linear gradients so text stays 100% clear.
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
        <defs>
          <linearGradient id="ov-tl" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E8DEC8" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#E8DEC8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#E8DEC8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ov-tr" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#E8DEC8" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#E8DEC8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#E8DEC8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ov-left" x1="0%" y1="50%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E8DEC8" stopOpacity="0.44" />
            <stop offset="65%" stopColor="#E8DEC8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#E8DEC8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Strands hugging the rounded outline of On Cue and dissolving */}
        <g fill="none" strokeLinecap="round">
          {/* Top-left entry wrapping smoothly along top edge */}
          <path d="M 38 1 Q 44 5, 64 5 L 178 5" stroke="url(#ov-tl)" strokeWidth="1.6" />
          <path d="M 16 1 Q 10 8, 10 24 L 10 92" stroke="url(#ov-left)" strokeWidth="1.1" />

          {/* Top-right entry wrapping smoothly along top & right edge */}
          <path d="M 238 1 Q 228 5, 206 5 L 130 5" stroke="url(#ov-tr)" strokeWidth="1.6" />
          <path d="M 268 1 Q 334 2, 338 18 L 338 106" stroke="url(#ov-left)" strokeWidth="1.1" />

          {/* Left entry wrapping smoothly down the left & bottom outline */}
          <path d="M 1 124 Q 5 142, 5 198 Q 5 214, 22 214 L 136 214" stroke="url(#ov-left)" strokeWidth="1.5" />
        </g>

        {/* Subtle concentric acoustic-compass emblem in upper-right */}
        <g fill="none" stroke="#E8DEC8" strokeWidth="0.85">
          <circle cx="304" cy="38" r="10" strokeOpacity="0.34" />
          <circle cx="304" cy="38" r="19" strokeOpacity="0.2" strokeDasharray="2 3" />
          <path d="M 304 22 L 304 54 M 288 38 L 320 38" strokeOpacity="0.18" />
        </g>
        <circle cx="304" cy="38" r="2.0" fill="#E8DEC8" fillOpacity="0.42" />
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
      <defs>
        <linearGradient id="nav-up" x1="100%" y1="70%" x2="40%" y2="0%">
          <stop offset="0%" stopColor="#B3543A" stopOpacity="0.52" />
          <stop offset="60%" stopColor="#B3543A" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#B3543A" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="nav-down" x1="100%" y1="60%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#B3543A" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#B3543A" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#B3543A" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Terracotta strands entering right border & hugging the box outline */}
      <g fill="none" strokeLinecap="round">
        <path d="M 297 142 Q 294 126, 294 22 Q 294 4, 276 4 L 164 4" stroke="url(#nav-up)" strokeWidth="2.0" />
        <path d="M 297 172 Q 294 190, 294 228 Q 294 241, 278 241 L 128 241" stroke="url(#nav-down)" strokeWidth="1.8" />
        <path d="M 297 118 Q 290 96, 290 36 Q 290 10, 266 10 L 198 10" stroke="url(#nav-up)" strokeWidth="1.0" />
      </g>

      {/* Cartographer's compass rose in upper-right */}
      <g fill="none" stroke="#B3543A" strokeWidth="0.95">
        <circle cx="264" cy="32" r="13" strokeOpacity="0.2" />
        <circle cx="264" cy="32" r="6.5" strokeOpacity="0.28" strokeDasharray="1.8 2.2" />
        <path d="M 264 16 L 264 48 M 248 32 L 280 32" strokeOpacity="0.18" />
      </g>
      <circle cx="264" cy="32" r="1.7" fill="#B3543A" fillOpacity="0.38" />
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
      <defs>
        <linearGradient id="why-left" x1="40%" y1="100%" x2="0%" y2="35%">
          <stop offset="0%" stopColor="#69577E" stopOpacity="0.52" />
          <stop offset="65%" stopColor="#69577E" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#69577E" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="why-right" x1="80%" y1="100%" x2="100%" y2="25%">
          <stop offset="0%" stopColor="#69577E" stopOpacity="0.52" />
          <stop offset="65%" stopColor="#69577E" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#69577E" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Violet strands entering bottom border & hugging left/right box outlines */}
      <g fill="none" strokeLinecap="round">
        <path d="M 120 233 Q 96 230, 18 230 Q 4 230, 4 214 L 4 98" stroke="url(#why-left)" strokeWidth="2.0" />
        <path d="M 160 233 Q 112 226, 26 226 Q 10 226, 10 208 L 10 132" stroke="url(#why-left)" strokeWidth="1.05" />
        <path d="M 296 233 Q 320 230, 344 230 Q 356 230, 356 214 L 356 88" stroke="url(#why-right)" strokeWidth="2.0" />
        <path d="M 268 233 Q 308 226, 338 226 Q 350 226, 350 208 L 350 124" stroke="url(#why-right)" strokeWidth="1.05" />
      </g>

      {/* Voice resonance wave in upper-right */}
      <g fill="none" stroke="#69577E" strokeWidth="1.0" strokeLinecap="round">
        <path d="M 294 30 Q 304 17, 314 30 T 334 30" strokeOpacity="0.3" />
        <path d="M 300 37 Q 310 26, 320 37 T 340 37" strokeOpacity="0.18" />
      </g>
      <circle cx="334" cy="30" r="2.0" fill="#69577E" fillOpacity="0.4" />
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
      <defs>
        <linearGradient id="how-right" x1="40%" y1="0%" x2="100%" y2="70%">
          <stop offset="0%" stopColor="#69577E" stopOpacity="0.52" />
          <stop offset="65%" stopColor="#69577E" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#69577E" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="how-left" x1="45%" y1="0%" x2="0%" y2="55%">
          <stop offset="0%" stopColor="#69577E" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#69577E" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#69577E" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Violet strands entering top edge & hugging the rounded perimeter */}
      <g fill="none" strokeLinecap="round">
        <path d="M 108 1 Q 134 4, 246 4 Q 260 4, 260 20 L 260 144" stroke="url(#how-right)" strokeWidth="2.0" />
        <path d="M 142 1 Q 176 9, 240 9 Q 254 9, 254 26 L 254 114" stroke="url(#how-right)" strokeWidth="1.05" />
        <path d="M 76 1 Q 44 4, 16 4 Q 4 4, 4 20 L 4 112" stroke="url(#how-left)" strokeWidth="1.5" />
      </g>

      {/* Three-node constellation arc in upper-right */}
      <g fill="none" stroke="#69577E" strokeWidth="0.9">
        <path d="M 206 36 C 216 19, 232 19, 244 25" strokeOpacity="0.3" />
        <circle cx="206" cy="36" r="2.5" strokeOpacity="0.36" />
        <circle cx="225" cy="22" r="3.0" strokeOpacity="0.42" />
        <circle cx="244" cy="25" r="3.6" strokeOpacity="0.28" strokeDasharray="1.8 2" />
      </g>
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
      <defs>
        <linearGradient id="cb-up" x1="100%" y1="55%" x2="35%" y2="0%">
          <stop offset="0%" stopColor="#9E622B" stopOpacity="0.52" />
          <stop offset="65%" stopColor="#9E622B" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#9E622B" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cb-down" x1="100%" y1="55%" x2="25%" y2="100%">
          <stop offset="0%" stopColor="#9E622B" stopOpacity="0.5" />
          <stop offset="65%" stopColor="#9E622B" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#9E622B" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ochre strands entering right edge & hugging the box outline */}
      <g fill="none" strokeLinecap="round">
        <path d="M 277 102 Q 274 78, 274 18 Q 274 4, 258 4 L 144 4" stroke="url(#cb-up)" strokeWidth="2.0" />
        <path d="M 277 128 Q 274 152, 274 198 Q 274 210, 258 210 L 116 210" stroke="url(#cb-down)" strokeWidth="1.8" />
        <path d="M 277 82 Q 268 58, 268 24 Q 268 10, 250 10 L 182 10" stroke="url(#cb-up)" strokeWidth="1.0" />
      </g>

      {/* Subtle radiating starburst filigree */}
      <g fill="none" stroke="#9E622B" strokeWidth="0.9" strokeLinecap="round">
        <path d="M 248 36 L 248 58 M 237 47 L 259 47" strokeOpacity="0.24" />
      </g>
      <path d="M 248 42 L 250 45 L 253 47 L 250 49 L 248 52 L 246 49 L 243 47 L 246 45 Z" fill="#9E622B" fillOpacity="0.32" />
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
      <defs>
        <linearGradient id="br-fade" x1="100%" y1="50%" x2="35%" y2="0%">
          <stop offset="0%" stopColor="#9E622B" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#9E622B" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#9E622B" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        <path d="M 333 129 Q 330 96, 330 18 Q 330 4, 314 4 L 184 4" stroke="url(#br-fade)" strokeWidth="1.8" />
        <path d="M 333 145 Q 330 176, 330 242 Q 330 254, 314 254 L 184 254" stroke="url(#br-fade)" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
