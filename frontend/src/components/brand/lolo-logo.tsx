'use client';

/* LoLô — nuevo logo stroke-based (2026)
 * dark=true  → strokes blancos (fondo oscuro)
 * dark=false → strokes negro #1D1D1F (fondo claro)
 * wink=true  → el ô guiña (ceja baja + ojo cierra)
 */

const BLUE = '#0071E3';

export function LoloLogo({
  width = 120,
  dark  = false,
  mono  = false,
  color = '#FFFFFF',
  wink  = false,
}: {
  width?:  number;
  dark?:   boolean;
  mono?:   boolean;
  color?:  string;
  wink?:   boolean;
}) {
  const stroke = mono ? color : dark ? '#FFFFFF' : '#1D1D1F';
  const h = Math.round(width * (300 / 900));

  if (!wink) {
    return (
      <svg viewBox="0 0 900 300" width={width} height={h} aria-label="LoLô" fill="none">
        <g stroke={stroke} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
          <path d="M120 60 V220 Q120 240 140 240 H210" />
          <rect x="250" y="95" width="120" height="145" rx="50" ry="50" />
          <path d="M430 60 V220 Q430 240 450 240 H520" />
          <rect x="560" y="95" width="120" height="145" rx="50" ry="50" />
        </g>
        <path
          d="M585 68 L620 42 L655 68"
          stroke={BLUE} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
    );
  }

  /* ── MODO GUIÑO ─────────────────────────────────────────────── */
  return (
    <svg viewBox="0 0 900 300" width={width} height={h} aria-label="LoLô" fill="none">
      <style>{`
        @keyframes lolo-wink-eye {
          0%,  78% { transform: scaleY(1);    }
          84%       { transform: scaleY(0.05); }
          92%       { transform: scaleY(0.05); }
          97%       { transform: scaleY(1);    }
          100%      { transform: scaleY(1);    }
        }
        @keyframes lolo-wink-brow {
          0%,  78% { transform: translateY(0px);  }
          84%       { transform: translateY(10px); }
          92%       { transform: translateY(10px); }
          97%       { transform: translateY(0px);  }
          100%      { transform: translateY(0px);  }
        }
        .lolo-wink-eye {
          transform-box:    fill-box;
          transform-origin: center;
          animation: lolo-wink-eye 4.5s cubic-bezier(.45,0,.55,1) infinite;
        }
        .lolo-wink-brow {
          transform-box:    fill-box;
          transform-origin: center bottom;
          animation: lolo-wink-brow 4.5s cubic-bezier(.45,0,.55,1) infinite;
        }
      `}</style>

      <g stroke={stroke} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
        <path d="M120 60 V220 Q120 240 140 240 H210" />
        <rect x="250" y="95" width="120" height="145" rx="50" ry="50" />
        <path d="M430 60 V220 Q430 240 450 240 H520" />
        <rect className="lolo-wink-eye" x="560" y="95" width="120" height="145" rx="50" ry="50" />
      </g>
      <path
        className="lolo-wink-brow"
        d="M585 68 L620 42 L655 68"
        stroke={BLUE} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}

export function LoloLogoWink({
  width = 210,
  bg    = '#FFFFFF',
  dark  = false,
}: {
  width?: number;
  bg?:    string;
  dark?:  boolean;
}) {
  void bg;
  return <LoloLogo width={width} dark={dark} wink />;
}
