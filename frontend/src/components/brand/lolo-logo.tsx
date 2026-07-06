'use client';

/* LoLô — logo oficial stroke-based (2026)
 * "o" y "ô" = forma de casa/arco (bezier, como favicon)
 * dark=true  → strokes blancos  | dark=false → #1D1D1F
 * wink=true  → guiño animado en el ô
 */

const BLUE = '#0071E3';

// Casa/arco izquierdo (la "o") — x: 250-370, y: 95-240
const O_PATH =
  'M310,95 C328,95 341,106 354,121 C366,136 370,145 370,160' +
  ' L370,201 C370,225 352,240 329,240 L291,240' +
  ' C268,240 250,225 250,201 L250,160' +
  ' C250,145 254,136 266,121 C279,106 292,95 310,95 Z';

// Casa/arco derecho (el "ô") — x: 560-680, y: 95-240
const O_HAT_PATH =
  'M620,95 C638,95 651,106 664,121 C676,136 680,145 680,160' +
  ' L680,201 C680,225 662,240 639,240 L601,240' +
  ' C578,240 560,225 560,201 L560,160' +
  ' C560,145 564,136 576,121 C589,106 602,95 620,95 Z';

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
          <path d={O_PATH} />
          <path d="M430 60 V220 Q430 240 450 240 H520" />
          <path d={O_HAT_PATH} />
        </g>
        <path
          d="M585,68 L620,42 L655,68"
          fill="none" stroke={BLUE}
          strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"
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
          84%       { transform: scaleY(0.06); }
          92%       { transform: scaleY(0.06); }
          97%       { transform: scaleY(1);    }
          100%      { transform: scaleY(1);    }
        }
        @keyframes lolo-wink-brow {
          0%,  78% { transform: translateY(0px);  }
          84%       { transform: translateY(12px); }
          92%       { transform: translateY(12px); }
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
        <path d={O_PATH} />
        <path d="M430 60 V220 Q430 240 450 240 H520" />
        <path className="lolo-wink-eye" d={O_HAT_PATH} />
      </g>
      <path
        className="lolo-wink-brow"
        d="M585,68 L620,42 L655,68"
        fill="none" stroke={BLUE}
        strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"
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
