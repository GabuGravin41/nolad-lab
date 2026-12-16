export function CoupledMsdPreviewSvg() {
  return (
    <svg viewBox="0 0 300 130" className="w-full h-32 bg-[#F8F7F2] rounded border border-[#D8D5CC]">
      {/* Left wall + floor */}
      <line x1="26" y1="22" x2="26" y2="96" stroke="#1A1A1A" strokeWidth="1.8" />
      <line x1="26" y1="96" x2="280" y2="96" stroke="#1A1A1A" strokeWidth="1.8" />
      {[28, 38, 48, 58, 68, 78, 88].map((y) => (
        <line key={y} x1="26" y1={y} x2="18" y2={y + 8} stroke="#1A1A1A" strokeWidth="1" />
      ))}
      {[34, 52, 70, 88, 106, 124, 142, 160, 178, 196, 214, 232, 250, 268].map((x) => (
        <line key={x} x1={x} y1="96" x2={x - 7} y2="103" stroke="#1A1A1A" strokeWidth="1" />
      ))}

      {/* Spring k1 */}
      <polyline
        points="26,56 36,56 41,49 47,63 53,49 59,63 65,49 71,63 76,56 88,56"
        fill="none"
        stroke="#1A1A1A"
        strokeWidth="1.35"
      />
      {/* Damper c1 */}
      <line x1="26" y1="78" x2="48" y2="78" stroke="#4A7C59" strokeWidth="1.35" />
      <polyline points="62,72 48,72 48,84 62,84" fill="none" stroke="#4A7C59" strokeWidth="1.35" />
      <line x1="56" y1="74" x2="56" y2="82" stroke="#4A7C59" strokeWidth="1.35" />
      <line x1="56" y1="78" x2="88" y2="78" stroke="#4A7C59" strokeWidth="1.35" />

      {/* Mass m1 */}
      <rect x="88" y="44" width="44" height="46" fill="#F4DFDD" stroke="#1A1A1A" strokeWidth="1.75" />
      <text x="110" y="71" textAnchor="middle" fontFamily="STIX Two Text, Georgia, serif" fontStyle="italic" fontWeight="600" fontSize="14" fill="#1A1A1A">
        m₁
      </text>

      {/* Spring k2 */}
      <polyline
        points="132,56 142,56 147,49 153,63 159,49 165,63 171,49 177,63 182,56 194,56"
        fill="none"
        stroke="#3B6E8C"
        strokeWidth="1.35"
      />
      {/* Damper c2 */}
      <line x1="132" y1="78" x2="154" y2="78" stroke="#4A7C59" strokeWidth="1.35" />
      <polyline points="168,72 154,72 154,84 168,84" fill="none" stroke="#4A7C59" strokeWidth="1.35" />
      <line x1="162" y1="74" x2="162" y2="82" stroke="#4A7C59" strokeWidth="1.35" />
      <line x1="162" y1="78" x2="194" y2="78" stroke="#4A7C59" strokeWidth="1.35" />

      {/* Mass m2 */}
      <rect x="194" y="44" width="44" height="46" fill="#DFECF2" stroke="#1A1A1A" strokeWidth="1.75" />
      <text x="216" y="71" textAnchor="middle" fontFamily="STIX Two Text, Georgia, serif" fontStyle="italic" fontWeight="600" fontSize="14" fill="#1A1A1A">
        m₂
      </text>

      {/* Dimension labels */}
      <line x1="110" y1="28" x2="136" y2="28" stroke="#B83A3A" strokeWidth="1.2" />
      <text x="110" y="23" textAnchor="middle" fontFamily="STIX Two Text, Georgia, serif" fontStyle="italic" fontSize="11" fill="#B83A3A">
        x₁(t)
      </text>
      <line x1="216" y1="28" x2="242" y2="28" stroke="#3B6E8C" strokeWidth="1.2" />
      <text x="216" y="23" textAnchor="middle" fontFamily="STIX Two Text, Georgia, serif" fontStyle="italic" fontSize="11" fill="#3B6E8C">
        x₂(t)
      </text>
    </svg>
  );
}

export function PlannedPreviewSvg({ kind }: { kind: 'pid' | 'pendulum' | 'motor' | 'disk' }) {
  return (
    <svg viewBox="0 0 300 130" className="w-full h-32 bg-[#F8F7F2]/75 rounded border border-dashed border-[#D8D5CC]">
      {kind === 'pid' && (
        <g stroke="#6E6B63" fill="none" strokeWidth="1.35">
          <rect x="34" y="48" width="42" height="32" rx="3" fill="#EFECE4" />
          <text x="55" y="68" textAnchor="middle" stroke="none" fill="#6E6B63" fontSize="11" fontFamily="JetBrains Mono, monospace">PID</text>
          <line x1="76" y1="64" x2="112" y2="64" />
          <rect x="112" y="44" width="54" height="40" fill="#EFECE4" />
          <text x="139" y="68" textAnchor="middle" stroke="none" fill="#6E6B63" fontSize="12" fontFamily="STIX Two Text, serif" fontStyle="italic">G(s)</text>
          <polyline points="166,64 218,64 218,104 20,104 20,64 34,64" />
        </g>
      )}
      {kind === 'pendulum' && (
        <g stroke="#6E6B63" fill="none" strokeWidth="1.5">
          <line x1="40" y1="98" x2="260" y2="98" />
          <rect x="115" y="70" width="60" height="26" fill="#EFECE4" />
          <line x1="145" y1="70" x2="178" y2="22" stroke="#B83A3A" strokeWidth="2" />
          <circle cx="178" cy="22" r="7" fill="#F4DFDD" stroke="#B83A3A" />
        </g>
      )}
      {kind === 'motor' && (
        <g stroke="#6E6B63" fill="none" strokeWidth="1.5">
          <rect x="44" y="44" width="56" height="42" fill="#EFECE4" />
          <line x1="100" y1="65" x2="146" y2="65" />
          <circle cx="164" cy="65" r="22" strokeDasharray="4 2" />
          <circle cx="210" cy="65" r="30" strokeDasharray="4 2" fill="#DFECF2" fillOpacity="0.4" />
        </g>
      )}
      {kind === 'disk' && (
        <g stroke="#6E6B63" fill="none" strokeWidth="1.5">
          <line x1="40" y1="96" x2="260" y2="96" />
          <polyline points="40,66 55,66 61,58 67,74 73,58 79,74 86,66 112,66" />
          <circle cx="148" cy="64" r="30" fill="#EFECE4" />
          <circle cx="166" cy="54" r="6" fill="#B83A3A" stroke="#1A1A1A" />
        </g>
      )}
    </svg>
  );
}

export function Flagship12DofPreviewSvg() {
  return (
    <svg viewBox="0 0 300 130" className="w-full h-32 bg-[#F8F7F2] rounded border border-[#D8D5CC]">
      {/* Ceiling */}
      <line x1="28" y1="14" x2="245" y2="14" stroke="#1A1A1A" strokeWidth="1.6" />
      {[36, 54, 72, 90, 108, 126, 144, 162, 180, 198, 216, 234].map((x) => (
        <line key={x} x1={x} y1="14" x2={x + 6} y2="8" stroke="#1A1A1A" strokeWidth="0.9" />
      ))}

      {/* Struts */}
      <line x1="62" y1="14" x2="66" y2="54" stroke="#1A1A1A" strokeWidth="1.2" />
      <line x1="210" y1="14" x2="206" y2="58" stroke="#3B6E8C" strokeWidth="1.2" strokeDasharray="3 2" />

      {/* Tilted main beam */}
      <polygon points="56,52 214,57 213,65 55,60" fill="#EFECE4" stroke="#1A1A1A" strokeWidth="1.5" />

      {/* Rolling disk m2 + mass m3 + m4 */}
      <circle cx="116" cy="40" r="14" fill="#EFECE4" stroke="#1A1A1A" strokeWidth="1.4" />
      <circle cx="122" cy="45" r="3" fill="#B83A3A" />
      <rect x="162" y="42" width="22" height="14" fill="#EFECE4" stroke="#1A1A1A" strokeWidth="1.2" />
      <rect x="166" y="21" width="14" height="11" fill="#F4DFDD" stroke="#B83A3A" strokeWidth="1.2" />
      <line x1="173" y1="32" x2="173" y2="42" stroke="#B83A3A" strokeWidth="1.1" />

      {/* Pulley + m5 + k4 */}
      <circle cx="222" cy="60" r="8" fill="#EFECE4" stroke="#1A1A1A" strokeWidth="1.2" />
      <line x1="230" y1="60" x2="230" y2="82" stroke="#1A1A1A" strokeWidth="1.1" />
      <rect x="223" y="82" width="14" height="14" fill="#EFECE4" stroke="#1A1A1A" strokeWidth="1.2" />
      <line x1="230" y1="96" x2="230" y2="116" stroke="#4A7C59" strokeWidth="1.2" />
      <line x1="216" y1="116" x2="244" y2="116" stroke="#1A1A1A" strokeWidth="1.3" />

      {/* Meshing gears under beam */}
      <circle cx="92" cy="76" r="11" fill="#EFECE4" stroke="#1A1A1A" strokeWidth="1.3" strokeDasharray="3 2" />
      <circle cx="110" cy="76" r="7" fill="#DFECF2" stroke="#3B6E8C" strokeWidth="1.2" strokeDasharray="2 2" />

      {/* Double pendulum + collar + bob m8 trail */}
      <path d="M 140 62 L 154 90 L 136 113" fill="none" stroke="#1A1A1A" strokeWidth="1.3" />
      <rect x="142" y="72" width="8" height="10" transform="rotate(-25 146 77)" fill="#E2ECE5" stroke="#4A7C59" strokeWidth="1.1" />
      <path d="M 96 105 C 122 124, 178 122, 166 100 C 154 84, 118 92, 136 113" fill="none" stroke="#B83A3A" strokeOpacity="0.4" strokeWidth="1" />
      <circle cx="136" cy="113" r="5" fill="#B83A3A" stroke="#1A1A1A" strokeWidth="1.1" />
    </svg>
  );
}
