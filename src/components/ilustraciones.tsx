/* Dibujos planos propios (estilo ilustración editorial), uno por situación. */

const TINTA = "#1E1A16";
const HOJA = "#FFFDF9";
const PAPEL = "#F4EDE0";
const PIEL_1 = "#E8A87C";
const PIEL_2 = "#A86B45";
const PIEL_3 = "#F3C9A3";
const PELO = "#2B211C";

type P = { className?: string };

export function IlusClaseVirtual({ className }: P) {
  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden>
      <ellipse cx="100" cy="119" rx="78" ry="6" fill={TINTA} opacity=".07" />
      <rect x="40" y="18" width="120" height="86" rx="7" fill={TINTA} />
      <rect x="45" y="23" width="110" height="76" rx="3" fill={PAPEL} />
      <path d="M28 104h144l-8 9H36z" fill="#3A332C" />
      <rect x="90" y="104" width="20" height="3" rx="1.5" fill="#5a5048" />
      {/* profesora */}
      <rect x="49" y="27" width="68" height="68" rx="4" fill="#D6EBE8" />
      <rect x="55" y="33" width="26" height="16" rx="2" fill={HOJA} />
      <path d="M59 38h15M59 42h10M59 45.5h13" stroke="#9fc9c3" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M66 95c0-13 7.8-20.5 17-20.5S100 82 100 95z" fill="#17635D" />
      <circle cx="83" cy="63" r="9.5" fill={PIEL_1} />
      <path d="M73.2 62.5c-.6-8.6 4.3-13.6 10.3-13.6 6.4 0 10.9 4.6 10.3 12-1.9-3.2-5.6-5.5-10.6-5.2-4.7.3-8 2.8-10 6.8z" fill={PELO} />
      <path d="M73.4 62c-2.6 7-1.2 13.6 3 17" stroke={PELO} strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <path d="M79.5 66.6c2.2 1.6 4.8 1.6 7 0" stroke={TINTA} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      {/* compañeros */}
      <rect x="121" y="27" width="30" height="21" rx="3" fill="#FDE3DC" />
      <path d="M128 48c0-5.5 3.4-8.5 8-8.5s8 3 8 8.5z" fill="#EF6F57" />
      <circle cx="136" cy="35.6" r="4.6" fill={PIEL_2} />
      <path d="M131.4 34.6c.4-3.6 2.5-5.2 4.8-5.2 2.6 0 4.5 1.7 4.6 4.6-1.6-1.4-5.8-2-9.4.6z" fill={PELO} />
      <rect x="121" y="51" width="30" height="21" rx="3" fill="#FBEED2" />
      <path d="M128 72c0-5.5 3.4-8.5 8-8.5s8 3 8 8.5z" fill="#3D8FD1" />
      <circle cx="136" cy="59.6" r="4.6" fill={PIEL_3} />
      <path d="M131.2 58.8c0-3.4 2-5.4 4.9-5.4s4.9 2 4.9 5.4c-1-2-2.8-2.6-4.9-2.6s-3.9.6-4.9 2.6z" fill="#7a4a2a" />
      <rect x="121" y="75" width="30" height="20" rx="3" fill={HOJA} />
      <circle cx="129" cy="85" r="3.6" fill="#EF6F57" />
      <rect x="136" y="83.2" width="10" height="3.6" rx="1.8" fill="#d8cfc0" />
      {/* grabando */}
      <rect x="52" y="78" width="27" height="12" rx="6" fill={HOJA} />
      <circle cx="59" cy="84" r="3" fill="#EF6F57" />
      <text x="64.5" y="86.6" fontSize="7" fontWeight="800" fill={TINTA} fontFamily="inherit">
        REC
      </text>
      {/* sonido */}
      <path d="M168 52c4.4 4.6 4.4 13.4 0 18" stroke="#EF6F57" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M176 45c8 8.6 8 23.4 0 32" stroke="#EF6F57" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".55" />
    </svg>
  );
}

export function IlusGrabacion({ className }: P) {
  const barras = [8, 16, 11, 22, 14, 26, 12, 19, 9, 15, 7];
  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden>
      <ellipse cx="100" cy="121" rx="74" ry="5.5" fill={TINTA} opacity=".07" />
      {/* planta */}
      <path d="M30 96c-6-12-4-26 3-34 2 10 1 22-3 34z" fill="#4FA67A" />
      <path d="M33 97c2-14 9-23 19-27-2 11-8 21-19 27z" fill="#3e8a63" />
      <path d="M31 98c-9-6-14-15-13-25 8 5 12 14 13 25z" fill="#6cbf93" />
      <path d="M22 96h22l-3 20H25z" fill="#3A332C" />
      {/* teléfono */}
      <rect x="70" y="10" width="46" height="108" rx="11" fill={TINTA} />
      <rect x="74.5" y="18" width="37" height="92" rx="6" fill={PAPEL} />
      <rect x="86" y="13" width="14" height="2.6" rx="1.3" fill="#4a423b" />
      <circle cx="93" cy="47" r="14" fill="#8C7AE6" />
      <rect x="89.4" y="38.5" width="7.2" height="12" rx="3.6" fill={HOJA} />
      <path d="M86.6 47.2a6.4 6.4 0 0 0 12.8 0M93 53.6v3" stroke={HOJA} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {barras.map((h, i) => (
        <rect key={i} x={78.4 + i * 2.9} y={80 - h / 2} width="1.7" height={h} rx=".85" fill={i < 6 ? "#8C7AE6" : "#c9c0f2"} />
      ))}
      <text x="93" y="100" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={TINTA} fontFamily="inherit">
        42:18
      </text>
      {/* archivo que sube */}
      <g filter="url(#sombraG)">
        <rect x="122" y="44" width="58" height="34" rx="7" fill={HOJA} />
      </g>
      <rect x="128" y="51" width="20" height="20" rx="5" fill="#E9E5FB" />
      <path d="M140.6 55v10.2a2.6 2.6 0 1 1-1.6-2.4V57l4.6-1.2" stroke="#4E3FA6" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="152" y="54" width="22" height="4" rx="2" fill="#3A332C" />
      <rect x="152" y="62" width="15" height="3.4" rx="1.7" fill="#d8cfc0" />
      <circle cx="171" cy="30" r="11" fill="#8C7AE6" />
      <path d="M171 35.5v-11M166.4 29l4.6-4.6 4.6 4.6" stroke={HOJA} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <filter id="sombraG" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1E1A16" floodOpacity=".14" />
        </filter>
      </defs>
    </svg>
  );
}

export function IlusDocumentos({ className }: P) {
  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden>
      <ellipse cx="102" cy="121" rx="76" ry="5.5" fill={TINTA} opacity=".07" />
      <rect x="34" y="22" width="62" height="86" rx="5" fill="#EBE2D1" transform="rotate(-9 65 65)" />
      <g filter="url(#sombraD)">
        <rect x="46" y="16" width="64" height="92" rx="5" fill={HOJA} />
      </g>
      <rect x="53" y="24" width="20" height="9" rx="2.5" fill="#EF6F57" />
      <text x="63" y="31" textAnchor="middle" fontSize="6.4" fontWeight="800" fill={HOJA} fontFamily="inherit">
        PDF
      </text>
      <rect x="53" y="40" width="48" height="3.6" rx="1.8" fill="#3A332C" />
      <rect x="53" y="48" width="42" height="3" rx="1.5" fill="#d8cfc0" />
      <rect x="53" y="55" width="46" height="3" rx="1.5" fill="#d8cfc0" />
      <rect x="53" y="62" width="30" height="3" rx="1.5" fill="#d8cfc0" />
      <rect x="55" y="84" width="7" height="14" rx="1.5" fill="#3D8FD1" />
      <rect x="65" y="77" width="7" height="21" rx="1.5" fill="#E5A436" />
      <rect x="75" y="88" width="7" height="10" rx="1.5" fill="#4FA67A" />
      <rect x="85" y="72" width="7" height="26" rx="1.5" fill="#3D8FD1" />
      {/* foto de la pizarra */}
      <g transform="rotate(8 140 76)" filter="url(#sombraD)">
        <rect x="106" y="38" width="68" height="76" rx="4" fill={HOJA} />
        <rect x="112" y="44" width="56" height="48" rx="2" fill="#2E5A4C" />
        <text x="117" y="57" fontSize="7.2" fontWeight="700" fill="#EAF2EE" fontFamily="inherit">
          Qd = Qs
        </text>
        <path d="M118 84c8-1 14-9 20-16s12-10 24-11" stroke="#EAF2EE" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M118 62c10 2 18 9 24 15s12 8 22 8" stroke="#F2C66D" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M116 88h48M118 88V60" stroke="#EAF2EE" strokeWidth="1.1" opacity=".7" />
        <rect x="126" y="98" width="28" height="3.4" rx="1.7" fill="#d8cfc0" />
      </g>
      <circle cx="44" cy="30" r="4" fill="#3D8FD1" opacity=".45" />
      <circle cx="178" cy="34" r="3" fill="#E5A436" opacity=".6" />
      <defs>
        <filter id="sombraD" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1E1A16" floodOpacity=".14" />
        </filter>
      </defs>
    </svg>
  );
}

export function IlusTexto({ className }: P) {
  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden>
      <ellipse cx="100" cy="120" rx="70" ry="5.5" fill={TINTA} opacity=".07" />
      <g filter="url(#sombraT)">
        <rect x="48" y="16" width="104" height="94" rx="9" fill={HOJA} />
      </g>
      <rect x="60" y="30" width="26" height="6" rx="3" fill="#17635D" opacity=".85" />
      <text x="92" y="35.8" fontSize="6.6" fontWeight="700" fill="#6f665b" fontFamily="inherit">
        [12:30]
      </text>
      {[44, 52, 60, 68, 76, 84, 92].map((y, i) => (
        <rect key={y} x="60" y={y} width={[78, 70, 80, 52, 74, 66, 40][i]} height="3.2" rx="1.6" fill={i === 3 ? "#E5A436" : "#d8cfc0"} />
      ))}
      <path d="M140 92l16-16 6 6-16 16-8 2z" fill="#E5A436" stroke={TINTA} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M152 80l6 6" stroke={TINTA} strokeWidth="1.6" />
      <defs>
        <filter id="sombraT" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#1E1A16" floodOpacity=".12" />
        </filter>
      </defs>
    </svg>
  );
}

export function IlusCuadernoVacio({ className }: P) {
  return (
    <svg viewBox="0 0 220 130" className={className} aria-hidden>
      <ellipse cx="110" cy="117" rx="84" ry="6" fill={TINTA} opacity=".07" />
      <path d="M40 34c22-8 46-8 70 2v74c-24-10-48-10-70-2z" fill={HOJA} stroke="#e4dacb" strokeWidth="1.5" />
      <path d="M180 34c-22-8-46-8-70 2v74c24-10 48-10 70-2z" fill="#FFF8EC" stroke="#e4dacb" strokeWidth="1.5" />
      <path d="M110 36v74" stroke="#d8cdbd" strokeWidth="1.5" />
      {[50, 60, 70, 80, 90].map((y) => (
        <path key={y} d={`M52 ${y}c16-4 32-4 48 1`} stroke="#ece3d5" strokeWidth="1.6" fill="none" />
      ))}
      <path d="M122 52c14-4 30-4 46 0" stroke="#E5A436" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M122 62c10-3 22-3 34 0" stroke="#ece3d5" strokeWidth="1.6" fill="none" />
      <path d="M122 72c14-3 28-3 42 0" stroke="#ece3d5" strokeWidth="1.6" fill="none" />
      <g transform="rotate(-32 150 86)">
        <rect x="128" y="82" width="44" height="7" rx="1.4" fill="#3D8FD1" stroke={TINTA} strokeWidth="1.5" />
        <path d="M172 82l8 3.5-8 3.5z" fill="#F3C9A3" stroke={TINTA} strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="124" y="82" width="5" height="7" rx="1.2" fill="#EF6F57" stroke={TINTA} strokeWidth="1.5" />
      </g>
      <path d="M190 74h14l-2 22h-10z" fill="#E0699A" />
      <path d="M204 78c6 0 6 10 0 10" stroke="#E0699A" strokeWidth="2.4" fill="none" />
      <path d="M195 66c-2-3 2-5 0-8M200 66c-2-3 2-5 0-8" stroke="#b9ad9c" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <circle cx="30" cy="50" r="5" fill="#4FA67A" opacity=".35" />
      <circle cx="24" cy="66" r="3" fill="#E5A436" opacity=".5" />
    </svg>
  );
}
