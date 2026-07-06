'use client';

/* LoLô — logo oficial con paths SVG del brand book
 * dark=true  → fondo oscuro: Ls blancas, o teal claro, ô terra
 * dark=false → fondo claro: Ls navy, o teal, ô terra
 * wink=true  → el ô guiña (ojo y ceja se mueven juntos)
 */

// Ls (las dos "L")
const P1 = "M 540.0,38.0 L 533.0,47.0 L 532.0,234.0 L 534.0,235.0 L 534.0,244.0 L 542.0,263.0 L 550.0,274.0 L 565.0,287.0 L 579.0,295.0 L 596.0,300.0 L 699.0,301.0 L 709.0,297.0 L 716.0,289.0 L 717.0,279.0 L 713.0,270.0 L 704.0,264.0 L 609.0,264.0 L 608.0,262.0 L 599.0,260.0 L 590.0,255.0 L 582.0,247.0 L 577.0,237.0 L 576.0,230.0 L 574.0,229.0 L 574.0,48.0 L 567.0,38.0 L 560.0,35.0 L 551.0,34.0 L 550.0,36.0 L 547.0,35.0 Z M 28.0,38.0 L 23.0,44.0 L 20.0,52.0 L 20.0,232.0 L 22.0,233.0 L 21.0,239.0 L 23.0,247.0 L 30.0,263.0 L 38.0,274.0 L 46.0,282.0 L 50.0,283.0 L 51.0,286.0 L 78.0,299.0 L 88.0,299.0 L 89.0,301.0 L 191.0,301.0 L 198.0,299.0 L 206.0,292.0 L 209.0,286.0 L 209.0,278.0 L 205.0,270.0 L 196.0,264.0 L 97.0,264.0 L 96.0,262.0 L 82.0,258.0 L 71.0,249.0 L 65.0,238.0 L 64.0,232.0 L 62.0,231.0 L 63.0,53.0 L 61.0,52.0 L 61.0,46.0 L 51.0,36.0 L 38.0,34.0 Z";

// "o" (ojo izquierdo del ô — círculo teal)
const P2 = "M 352.0,108.0 L 350.0,110.0 L 341.0,109.0 L 340.0,111.0 L 332.0,111.0 L 317.0,116.0 L 303.0,124.0 L 285.0,140.0 L 276.0,152.0 L 269.0,165.0 L 269.0,169.0 L 267.0,170.0 L 265.0,176.0 L 266.0,179.0 L 264.0,180.0 L 264.0,188.0 L 262.0,189.0 L 263.0,196.0 L 261.0,197.0 L 261.0,210.0 L 263.0,211.0 L 263.0,224.0 L 266.0,228.0 L 265.0,231.0 L 268.0,240.0 L 279.0,260.0 L 282.0,261.0 L 283.0,265.0 L 287.0,267.0 L 287.0,270.0 L 292.0,275.0 L 296.0,276.0 L 299.0,281.0 L 303.0,282.0 L 303.0,284.0 L 322.0,294.0 L 332.0,297.0 L 335.0,296.0 L 336.0,298.0 L 340.0,297.0 L 341.0,299.0 L 360.0,300.0 L 361.0,298.0 L 377.0,298.0 L 378.0,296.0 L 381.0,297.0 L 390.0,294.0 L 392.0,291.0 L 395.0,292.0 L 411.0,283.0 L 429.0,267.0 L 430.0,263.0 L 433.0,262.0 L 446.0,238.0 L 448.0,232.0 L 447.0,229.0 L 449.0,228.0 L 448.0,225.0 L 450.0,224.0 L 449.0,220.0 L 451.0,219.0 L 450.0,212.0 L 452.0,211.0 L 452.0,198.0 L 450.0,197.0 L 450.0,185.0 L 448.0,184.0 L 449.0,181.0 L 447.0,180.0 L 448.0,177.0 L 445.0,173.0 L 443.0,164.0 L 439.0,160.0 L 434.0,149.0 L 427.0,143.0 L 427.0,140.0 L 421.0,134.0 L 416.0,132.0 L 415.0,129.0 L 394.0,116.0 L 391.0,117.0 L 389.0,114.0 L 380.0,111.0 L 377.0,112.0 L 376.0,110.0 L 372.0,111.0 L 371.0,109.0 Z M 343.0,141.0 L 370.0,141.0 L 371.0,143.0 L 391.0,151.0 L 405.0,164.0 L 415.0,180.0 L 415.0,185.0 L 418.0,189.0 L 419.0,215.0 L 417.0,216.0 L 410.0,237.0 L 398.0,251.0 L 388.0,258.0 L 373.0,263.0 L 372.0,265.0 L 345.0,266.0 L 344.0,264.0 L 340.0,265.0 L 339.0,263.0 L 320.0,255.0 L 310.0,247.0 L 297.0,224.0 L 298.0,221.0 L 295.0,216.0 L 296.0,210.0 L 294.0,209.0 L 294.0,199.0 L 296.0,198.0 L 296.0,187.0 L 298.0,186.0 L 300.0,177.0 L 308.0,164.0 L 327.0,147.0 L 342.0,143.0 Z";

// "ô" — ceja (circumflejo/acento ^ encima del ojo)
const P3_BROW = "M 794.0,71.0 L 795.0,82.0 L 805.0,90.0 L 816.0,90.0 L 859.0,56.0 L 862.0,56.0 L 897.0,85.0 L 906.0,90.0 L 916.0,90.0 L 921.0,88.0 L 928.0,77.0 L 928.0,71.0 L 920.0,60.0 L 876.0,25.0 L 867.0,20.0 L 855.0,20.0 L 847.0,24.0 L 804.0,58.0 L 796.0,66.0 Z";

// "ô" — ojo (anillo: outer - inner con fill-rule evenodd)
const P3_EYE_OUTER = "M 830.0,111.0 L 811.0,119.0 L 794.0,131.0 L 782.0,144.0 L 772.0,159.0 L 765.0,176.0 L 761.0,197.0 L 761.0,210.0 L 763.0,211.0 L 762.0,219.0 L 765.0,232.0 L 775.0,255.0 L 783.0,266.0 L 797.0,280.0 L 812.0,290.0 L 838.0,299.0 L 843.0,298.0 L 845.0,300.0 L 872.0,300.0 L 873.0,298.0 L 884.0,298.0 L 903.0,291.0 L 915.0,284.0 L 935.0,266.0 L 944.0,253.0 L 950.0,241.0 L 956.0,218.0 L 955.0,211.0 L 957.0,209.0 L 957.0,199.0 L 955.0,198.0 L 956.0,190.0 L 949.0,166.0 L 937.0,146.0 L 925.0,133.0 L 907.0,120.0 L 885.0,111.0 L 870.0,108.0 L 845.0,108.0 Z";
const P3_EYE_INNER = "M 851.0,140.0 L 873.0,141.0 L 895.0,151.0 L 914.0,171.0 L 923.0,195.0 L 923.0,214.0 L 921.0,223.0 L 911.0,242.0 L 891.0,259.0 L 876.0,265.0 L 865.0,267.0 L 841.0,265.0 L 832.0,262.0 L 819.0,254.0 L 806.0,240.0 L 799.0,226.0 L 796.0,214.0 L 795.0,197.0 L 797.0,196.0 L 800.0,181.0 L 809.0,165.0 L 828.0,148.0 Z";

// path completo P3 (sin animación, para uso estático)
const P3 = P3_EYE_OUTER + ' ' + P3_EYE_INNER + ' ' + P3_BROW;

export function LoloLogo({
  width  = 120,
  dark   = false,
  mono   = false,
  color  = '#FFFFFF',
  wink   = false,
}: {
  width?:  number;
  dark?:   boolean;
  mono?:   boolean;
  color?:  string;
  wink?:   boolean;
}) {
  const navy  = mono ? color : dark ? '#FFFFFF' : '#11386A';
  const teal  = mono ? color : dark ? '#7EC9C3' : '#4DA2A8';
  const terra = mono ? color : '#F96F53';
  const h = Math.round(width * (310 / 977));

  if (!wink) {
    return (
      <svg viewBox="0 0 977 310" width={width} height={h} aria-label="LoLô" fill="none">
        <path d={P1}  fill={navy}  fillRule="evenodd" />
        <path d={P2}  fill={teal}  fillRule="evenodd" />
        <path d={P3}  fill={terra} fillRule="evenodd" />
      </svg>
    );
  }

  /* ── MODO GUIÑO ──────────────────────────────────────────────── */
  return (
    <svg viewBox="0 0 977 310" width={width} height={h} aria-label="LoLô" fill="none">
      <style>{`
        @keyframes lolo-wink-eye {
          0%,  78% { transform: scaleY(1);    }
          84%       { transform: scaleY(0.04); }
          92%       { transform: scaleY(0.04); }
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
        .lolo-eye-ring {
          transform-box:    fill-box;
          transform-origin: center;
          animation: lolo-wink-eye 4.5s cubic-bezier(.45,0,.55,1) infinite;
        }
        .lolo-brow-ring {
          transform-box:    fill-box;
          transform-origin: center bottom;
          animation: lolo-wink-brow 4.5s cubic-bezier(.45,0,.55,1) infinite;
        }
      `}</style>

      {/* Ls */}
      <path d={P1} fill={navy} fillRule="evenodd" />

      {/* "o" — sin animación */}
      <path d={P2} fill={teal} fillRule="evenodd" />

      {/* "ô" ceja — baja con el ojo */}
      <path className="lolo-brow-ring" d={P3_BROW} fill={terra} fillRule="evenodd" />

      {/* "ô" ojo — cierra */}
      <path className="lolo-eye-ring" d={P3_EYE_OUTER + ' ' + P3_EYE_INNER} fill={terra} fillRule="evenodd" />
    </svg>
  );
}

/**
 * Logo PNG oficial con guiño coordinado: ceja baja + ojo cierra al mismo tiempo.
 * bg  = color exacto del fondo (para que los overlays sean invisibles).
 * dark = true invierte a blanco para fondos oscuros.
 */
export function LoloLogoWink({
  width = 210,
  bg    = '#F8F6F2',
  dark  = false,
}: {
  width?: number;
  bg?:    string;
  dark?:  boolean;
}) {
  const height = Math.round(width * 440 / 760);
  const imgFilter = dark ? 'brightness(0) invert(1)' : undefined;

  // Ceja: zona x=63-90%, y=9-31% del PNG
  const browL = Math.round(width  * 0.63);
  const browT = Math.round(height * 0.09);
  const browW = Math.round(width  * 0.27);
  const browH = Math.round(height * 0.22);
  // Mínimo 8px de bajada para que sea visible en logos pequeños
  const travel = Math.max(8, Math.round(browH * 0.40));

  // Párpado: zona x=66.5-77.7%, y=49.8-72.8%
  const lidL = Math.round(width  * 0.665);
  const lidT = Math.round(height * 0.498);
  const lidW = Math.round(width  * 0.112);
  const lidH = Math.round(height * 0.230);

  return (
    <div style={{ position: 'relative', display: 'inline-block', width, height }}>

      {/* Logo base */}
      <img
        src="/images/lolo_logo_transparente.png"
        width={width} height={height} alt="LoLô" draggable={false}
        style={{ display: 'block', filter: imgFilter }}
      />

      {/* Cubre la ceja estática del PNG con el color del fondo */}
      <div style={{
        position: 'absolute', pointerEvents: 'none',
        left: browL, top: browT, width: browW, height: browH,
        background: bg,
      }} />

      {/* Ceja animada — div small con background-image recortado, se mueve como unidad */}
      <div
        className="lolo-png-brow"
        style={{
          position: 'absolute', pointerEvents: 'none',
          left: browL, top: browT, width: browW, height: browH,
          backgroundImage: 'url(/images/lolo_logo_transparente.png)',
          backgroundSize:     `${width}px ${height}px`,
          backgroundPosition: `-${browL}px -${browT}px`,
          backgroundRepeat:   'no-repeat',
          filter: imgFilter,
          ['--lolo-brow-travel' as string]: `${travel}px`,
        }}
      />

      {/* Párpado — tapa el interior del ô desde arriba */}
      <div
        className="lolo-png-lid"
        style={{
          position: 'absolute', pointerEvents: 'none',
          left: lidL, top: lidT, width: lidW, height: lidH,
          background: bg,
          borderRadius: '50%',
        }}
      />
    </div>
  );
}

/** Ícono pequeño para sidebar colapsado — solo el ô */
export function LoloMark({ size = 32, dark = false }: { size?: number; dark?: boolean }) {
  const teal  = dark ? '#7EC9C3' : '#4DA2A8';
  const terra = '#F96F53';
  const h = Math.round(size * (310 / 977));
  return (
    <svg viewBox="0 0 977 310" width={size} height={h} aria-label="LoLô" fill="none">
      <path d={P2} fill={teal}  fillRule="evenodd" />
      <path d={P3} fill={terra} fillRule="evenodd" />
    </svg>
  );
}
