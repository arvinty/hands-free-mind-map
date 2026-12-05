/**
 * Seamless spiral-growth & editorial line-art accents for every mind-map node.
 * Each SVG uses the exact card dimensions as its viewBox so the external
 * multi-strand spiraling connectors continue pixel-accurately across the border
 * and curl softly inside the card margins without obstructing text.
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
        {/* Seamless spiral growth from top-left (38, 0), top-right (238, 0), and left (0, 124) */}
        <g fill="none" stroke="#E8DEC8" strokeLinecap="round">
          {/* Entering from Navigation Problem (top-left) */}
          <path d="M 38 0 C 46 22, 62 34, 86 38" strokeWidth="1.5" strokeOpacity="0.28" />
          <path d="M 62 0 C 74 18, 92 24, 114 22" strokeWidth="1.05" strokeOpacity="0.22" />
          <path d="M 14 0 C 20 26, 36 44, 58 52" strokeWidth="0.95" strokeOpacity="0.18" />

          {/* Entering from Why Now (top-right) */}
          <path d="M 238 0 C 228 24, 212 36, 188 40" strokeWidth="1.5" strokeOpacity="0.28" />
          <path d="M 212 0 C 204 18, 190 26, 168 24" strokeWidth="1.05" strokeOpacity="0.22" />
          <path d="M 266 0 C 258 28, 240 48, 214 58" strokeWidth="0.95" strokeOpacity="0.18" />

          {/* Entering from Curveball (left edge) */}
          <path d="M 0 124 C 22 120, 36 130, 44 150" strokeWidth="1.4" strokeOpacity="0.26" />
          <path d="M 0 100 C 18 96, 34 102, 46 114" strokeWidth="1.0" strokeOpacity="0.2" />
          <path d="M 0 148 C 24 152, 42 164, 56 184" strokeWidth="0.95" strokeOpacity="0.18" />
        </g>

        {/* Orbital beads inside the centre hub */}
        <circle cx="86" cy="38" r="2.6" fill="#E8DEC8" fillOpacity="0.34" />
        <circle cx="58" cy="52" r="3.2" fill="#1B342D" stroke="#E8DEC8" strokeWidth="1.1" strokeOpacity="0.36" />
        <circle cx="188" cy="40" r="2.6" fill="#E8DEC8" fillOpacity="0.34" />
        <circle cx="44" cy="150" r="2.5" fill="#E8DEC8" fillOpacity="0.3" />
        <circle cx="56" cy="184" r="3.0" fill="#1B342D" stroke="#E8DEC8" strokeWidth="1.1" strokeOpacity="0.32" />

        {/* Concentric acoustic-compass emblem in upper-right */}
        <g fill="none" stroke="#E8DEC8" strokeWidth="0.9">
          <circle cx="304" cy="38" r="10" strokeOpacity="0.4" />
          <circle cx="304" cy="38" r="19" strokeOpacity="0.24" strokeDasharray="2 3" />
          <circle cx="304" cy="38" r="29" strokeOpacity="0.14" />
          <path d="M 304 20 L 304 56 M 286 38 L 322 38" strokeOpacity="0.22" />
          <path d="M 297 38 L 304 31 L 311 38 L 304 45 Z" strokeOpacity="0.38" />
        </g>
        <circle cx="304" cy="38" r="2.2" fill="#E8DEC8" fillOpacity="0.52" />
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
      {/* Seamless terracotta spiral tendrils growing in from right edge (y = 114, 142, 172) */}
      <g fill="none" stroke="#B3543A" strokeLinecap="round">
        <path d="M 298 142 C 268 134, 248 116, 242 86" strokeWidth="1.65" strokeOpacity="0.32" />
        <path d="M 298 114 C 272 104, 258 84, 260 56" strokeWidth="1.2" strokeOpacity="0.26" />
        <path d="M 298 172 C 272 178, 254 194, 246 218" strokeWidth="1.15" strokeOpacity="0.24" />
        <path d="M 298 142 C 262 146, 236 164, 218 192" strokeWidth="0.95" strokeOpacity="0.18" />
      </g>
      <circle cx="242" cy="86" r="3.4" fill="#FBF8F2" stroke="#B3543A" strokeWidth="1.3" strokeOpacity="0.42" />
      <circle cx="246" cy="218" r="2.6" fill="#B3543A" fillOpacity="0.35" />
      <circle cx="218" cy="192" r="2.2" fill="#B3543A" fillOpacity="0.26" />

      {/* Cartographer's compass rose in upper-right */}
      <g fill="none" stroke="#B3543A" strokeWidth="1">
        <circle cx="264" cy="32" r="14" strokeOpacity="0.24" />
        <circle cx="264" cy="32" r="7" strokeOpacity="0.34" strokeDasharray="1.8 2.2" />
        <path d="M 264 14 L 264 50 M 246 32 L 282 32" strokeOpacity="0.22" />
        <path d="M 264 21 L 267 29 L 275 32 L 267 35 L 264 43 L 261 35 L 253 32 L 261 29 Z" strokeOpacity="0.36" />
      </g>
      <circle cx="264" cy="32" r="1.8" fill="#B3543A" fillOpacity="0.45" />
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
      {/* Seamless violet spiral tendrils growing in from bottom-left (x=120, y=234) & bottom-right (x=296, y=234) */}
      <g fill="none" stroke="#69577E" strokeLinecap="round">
        {/* From centre hub */}
        <path d="M 120 234 C 102 214, 72 208, 42 214" strokeWidth="1.5" strokeOpacity="0.28" />
        <path d="M 160 234 C 142 218, 126 212, 102 212" strokeWidth="1.05" strokeOpacity="0.22" />
        <path d="M 80 234 C 54 222, 30 202, 16 174" strokeWidth="1.05" strokeOpacity="0.22" />

        {/* Flowing out toward How It Works (bottom-right) */}
        <path d="M 296 234 C 312 206, 330 184, 348 154" strokeWidth="1.5" strokeOpacity="0.28" />
        <path d="M 268 234 C 288 214, 314 202, 344 196" strokeWidth="1.1" strokeOpacity="0.22" />
        <path d="M 326 234 C 338 206, 348 176, 348 134" strokeWidth="0.95" strokeOpacity="0.18" />
      </g>
      <circle cx="16" cy="174" r="3.0" fill="#FBF8F2" stroke="#69577E" strokeWidth="1.2" strokeOpacity="0.38" />
      <circle cx="348" cy="154" r="3.2" fill="#FBF8F2" stroke="#69577E" strokeWidth="1.2" strokeOpacity="0.38" />
      <circle cx="344" cy="196" r="2.4" fill="#69577E" fillOpacity="0.32" />

      {/* Voice resonance wave in upper-right */}
      <g fill="none" stroke="#69577E" strokeWidth="1.05" strokeLinecap="round">
        <path d="M 294 30 Q 304 16, 314 30 T 334 30" strokeOpacity="0.34" />
        <path d="M 300 38 Q 310 26, 320 38 T 340 38" strokeOpacity="0.22" />
        <path d="M 320 17 A 14 14 0 0 1 336 31" strokeOpacity="0.26" strokeDasharray="2 2.5" />
      </g>
      <circle cx="294" cy="30" r="1.8" fill="#69577E" fillOpacity="0.42" />
      <circle cx="334" cy="30" r="2.2" fill="#69577E" fillOpacity="0.48" />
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
      {/* Seamless violet spiral tendrils growing in from top edge (x = 76, 108, 142, y = 0) */}
      <g fill="none" stroke="#69577E" strokeLinecap="round">
        <path d="M 108 0 C 128 24, 156 36, 194 36" strokeWidth="1.5" strokeOpacity="0.28" />
        <path d="M 142 0 C 166 20, 194 26, 224 18" strokeWidth="1.15" strokeOpacity="0.24" />
        <path d="M 76 0 C 96 18, 122 26, 152 24" strokeWidth="1.0" strokeOpacity="0.2" />
        <path d="M 142 0 C 176 28, 214 52, 246 88" strokeWidth="0.95" strokeOpacity="0.18" />
      </g>
      <circle cx="194" cy="36" r="3.2" fill="#FBF8F2" stroke="#69577E" strokeWidth="1.2" strokeOpacity="0.4" />
      <circle cx="246" cy="88" r="2.5" fill="#69577E" fillOpacity="0.34" />

      {/* Three-node constellation arc in upper-right */}
      <g fill="none" stroke="#69577E" strokeWidth="0.95">
        <path d="M 206 36 C 216 18, 232 18, 244 24" strokeOpacity="0.34" />
        <circle cx="206" cy="36" r="2.8" strokeOpacity="0.42" />
        <circle cx="225" cy="21" r="3.3" strokeOpacity="0.48" />
        <circle cx="244" cy="24" r="4.0" strokeOpacity="0.32" strokeDasharray="1.8 2" />
      </g>
      <circle cx="225" cy="21" r="1.4" fill="#69577E" fillOpacity="0.5" />
      <circle cx="244" cy="24" r="1.8" fill="#69577E" fillOpacity="0.52" />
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
      {/* Seamless ochre spiral tendrils growing in from right edge (y = 78, 102, 128) */}
      <g fill="none" stroke="#9E622B" strokeLinecap="round">
        <path d="M 278 102 C 248 96, 228 80, 220 54" strokeWidth="1.55" strokeOpacity="0.3" />
        <path d="M 278 78 C 254 70, 238 56, 234 36" strokeWidth="1.15" strokeOpacity="0.24" />
        <path d="M 278 128 C 252 138, 234 156, 226 182" strokeWidth="1.15" strokeOpacity="0.24" />
        <path d="M 278 102 C 246 112, 224 128, 208 150" strokeWidth="0.95" strokeOpacity="0.18" />
      </g>
      <circle cx="220" cy="54" r="3.2" fill="#FBF8F2" stroke="#9E622B" strokeWidth="1.2" strokeOpacity="0.42" />
      <circle cx="226" cy="182" r="2.5" fill="#9E622B" fillOpacity="0.34" />
      <circle cx="208" cy="150" r="2.2" fill="#9E622B" fillOpacity="0.28" />

      {/* Subtle radiating starburst filigree in upper-right */}
      <g fill="none" stroke="#9E622B" strokeWidth="0.95" strokeLinecap="round">
        <path d="M 248 36 L 248 60 M 236 48 L 260 48" strokeOpacity="0.28" />
        <path d="M 240 40 L 256 56 M 256 40 L 240 56" strokeOpacity="0.2" />
      </g>
      <path d="M 248 43 L 250 46 L 253 48 L 250 50 L 248 53 L 246 50 L 243 48 L 246 46 Z" fill="#9E622B" fillOpacity="0.36" />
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
      {/* Seamless ochre tendrils growing in from right & top edges */}
      <g fill="none" stroke="#9E622B" strokeLinecap="round">
        <path d="M 334 129 C 306 118, 290 98, 286 68" strokeWidth="1.4" strokeOpacity="0.26" />
        <path d="M 334 115 C 312 104, 300 84, 302 58" strokeWidth="1.0" strokeOpacity="0.2" />
        <path d="M 334 143 C 312 154, 298 176, 294 206" strokeWidth="1.05" strokeOpacity="0.22" />
      </g>
      <circle cx="286" cy="68" r="3.0" fill="#FDF9F2" stroke="#9E622B" strokeWidth="1.1" strokeOpacity="0.38" />
      <circle cx="294" cy="206" r="2.4" fill="#9E622B" fillOpacity="0.32" />
    </svg>
  );
}
