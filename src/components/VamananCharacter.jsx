/**
 * VamananCharacter — inline SVG illustration
 * A stylised cartoon Vamanan (dwarf Brahmin avatar of Vishnu)
 * wearing traditional Kerala attire: dhoti, tilak, holding an umbrella.
 */
export default function VamananCharacter({ className = '', style = {} }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 240 380"
      className={className}
      style={style}
      aria-label="Vamanan – the clever little guide"
      role="img"
    >
      {/* ── Shadow ── */}
      <ellipse cx="120" cy="370" rx="55" ry="8" fill="rgba(61,42,30,0.15)" />

      {/* ── Umbrella (top) ── */}
      {/* Handle */}
      <path d="M148 108 Q160 120 155 160" stroke="#5C3B1E" strokeWidth="4" strokeLinecap="round" fill="none"/>
      {/* Canopy */}
      <path
        d="M90 108 Q120 68 155 108 Q138 100 120 104 Q102 100 90 108Z"
        fill="#E0A43A"
        stroke="#C98218"
        strokeWidth="1.5"
      />
      <path
        d="M90 108 Q120 72 155 108"
        stroke="#C98218"
        strokeWidth="1"
        fill="none"
      />
      {/* Umbrella ribs */}
      {[90, 103, 116, 129, 142, 155].map((x, i) => (
        <line
          key={i}
          x1={x} y1={108}
          x2={120} y2={84}
          stroke="#C98218"
          strokeWidth="0.8"
          opacity="0.6"
        />
      ))}
      {/* Canopy fringe */}
      {[92, 102, 112, 122, 132, 142, 152].map((x, i) => (
        <circle key={i} cx={x} cy={109} r="2.5" fill="#C98218" />
      ))}

      {/* ── Head ── */}
      <ellipse cx="120" cy="138" rx="28" ry="30" fill="#F5C98A" />
      {/* Ear */}
      <ellipse cx="92" cy="140" rx="5" ry="7" fill="#F5C98A" />
      <ellipse cx="148" cy="140" rx="5" ry="7" fill="#F5C98A" />
      {/* Ear gold ring */}
      <circle cx="92" cy="143" r="3" fill="none" stroke="#E0A43A" strokeWidth="1.5"/>
      <circle cx="148" cy="143" r="3" fill="none" stroke="#E0A43A" strokeWidth="1.5"/>

      {/* ── Hair / top-knot ── */}
      <ellipse cx="120" cy="114" rx="18" ry="10" fill="#3D2A1E" />
      {/* Top-knot */}
      <ellipse cx="120" cy="107" rx="7" ry="9" fill="#3D2A1E" />
      <ellipse cx="120" cy="103" rx="4" ry="5" fill="#5C3B1E" />

      {/* ── Tilak (forehead mark) ── */}
      <path d="M117 124 L120 116 L123 124" fill="#E0A43A" opacity="0.9" />
      <rect x="119" y="116" width="2" height="8" rx="1" fill="#fff" opacity="0.5" />

      {/* ── Face ── */}
      {/* Eyes */}
      <ellipse cx="111" cy="136" rx="5" ry="5.5" fill="white" />
      <ellipse cx="129" cy="136" rx="5" ry="5.5" fill="white" />
      <circle cx="112" cy="137" r="3.2" fill="#3D2A1E" />
      <circle cx="130" cy="137" r="3.2" fill="#3D2A1E" />
      {/* Eye shine */}
      <circle cx="113" cy="135.5" r="1.2" fill="white" />
      <circle cx="131" cy="135.5" r="1.2" fill="white" />
      {/* Eyebrows */}
      <path d="M107 130 Q111 127 116 130" stroke="#3D2A1E" strokeWidth="1.8" strokeLinecap="round" fill="none"/>
      <path d="M124 130 Q129 127 133 130" stroke="#3D2A1E" strokeWidth="1.8" strokeLinecap="round" fill="none"/>
      {/* Nose */}
      <circle cx="120" cy="146" r="3.5" fill="#E5B07A" />
      {/* Smile */}
      <path d="M110 155 Q120 163 130 155" stroke="#C97840" strokeWidth="2" strokeLinecap="round" fill="none"/>
      {/* Cheek blush */}
      <ellipse cx="104" cy="150" rx="5" ry="3.5" fill="#F4A0A0" opacity="0.35"/>
      <ellipse cx="136" cy="150" rx="5" ry="3.5" fill="#F4A0A0" opacity="0.35"/>

      {/* ── Neck / collar decoration ── */}
      <rect x="112" y="165" width="16" height="10" rx="2" fill="#F5C98A" />
      {/* Necklace */}
      <path d="M104 173 Q120 180 136 173" stroke="#E0A43A" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
      {[108, 116, 120, 124, 132].map((x, i) => (
        <circle key={i} cx={x} cy={175} r="2" fill="#E0A43A" />
      ))}

      {/* ── Body (mundu/dhoti top) ── */}
      {/* Shirt / uttariyam — off-white with gold border */}
      <path
        d="M88 175 Q80 185 78 220 L162 220 Q160 185 152 175 Q136 170 120 170 Q104 170 88 175Z"
        fill="#FFFBF0"
        stroke="#E0A43A"
        strokeWidth="1.5"
      />
      {/* Gold border on shirt */}
      <path
        d="M88 175 Q80 185 78 220"
        stroke="#E0A43A" strokeWidth="2" fill="none"
      />
      <path
        d="M152 175 Q160 185 162 220"
        stroke="#E0A43A" strokeWidth="2" fill="none"
      />
      {/* Shirt center line */}
      <line x1="120" y1="175" x2="120" y2="220" stroke="#E0A43A" strokeWidth="1" opacity="0.4"/>
      {/* Decorative chest motif */}
      <circle cx="120" cy="195" r="6" fill="none" stroke="#E0A43A" strokeWidth="1.5"/>
      <circle cx="120" cy="195" r="3" fill="#E0A43A" opacity="0.5"/>

      {/* ── Arms ── */}
      {/* Left arm */}
      <path
        d="M88 178 Q72 196 68 218 Q66 224 72 226"
        stroke="#F5C98A" strokeWidth="16" strokeLinecap="round" fill="none"
      />
      {/* Right arm (holding umbrella handle) */}
      <path
        d="M152 178 Q162 196 158 218"
        stroke="#F5C98A" strokeWidth="16" strokeLinecap="round" fill="none"
      />
      {/* Left hand */}
      <ellipse cx="72" cy="228" rx="8" ry="7" fill="#F5C98A"/>
      {/* Right hand */}
      <ellipse cx="158" cy="220" rx="8" ry="7" fill="#F5C98A"/>
      {/* Gold bangles */}
      <rect x="64" y="218" width="16" height="4" rx="2" fill="#E0A43A" opacity="0.7"/>
      <rect x="150" y="210" width="16" height="4" rx="2" fill="#E0A43A" opacity="0.7"/>

      {/* ── Dhoti (lower body) ── */}
      {/* Main dhoti — white with gold border */}
      <path
        d="M78 220 Q76 260 80 300 L160 300 Q164 260 162 220Z"
        fill="#FFFBF0"
        stroke="#E0A43A"
        strokeWidth="1.5"
      />
      {/* Gold border bottom */}
      <line x1="78" y1="297" x2="162" y2="297" stroke="#E0A43A" strokeWidth="3.5"/>
      <line x1="78" y1="292" x2="162" y2="292" stroke="#E0A43A" strokeWidth="1.5" opacity="0.5"/>
      {/* Dhoti folds */}
      <line x1="100" y1="220" x2="100" y2="295" stroke="#E0A43A" strokeWidth="0.8" opacity="0.3"/>
      <line x1="120" y1="220" x2="120" y2="295" stroke="#E0A43A" strokeWidth="0.8" opacity="0.3"/>
      <line x1="140" y1="220" x2="140" y2="295" stroke="#E0A43A" strokeWidth="0.8" opacity="0.3"/>

      {/* ── Feet ── */}
      {/* Legs */}
      <rect x="90" y="298" width="22" height="30" rx="8" fill="#F5C98A"/>
      <rect x="128" y="298" width="22" height="30" rx="8" fill="#F5C98A"/>
      {/* Feet */}
      <ellipse cx="101" cy="330" rx="16" ry="8" fill="#F5C98A"/>
      <ellipse cx="139" cy="330" rx="16" ry="8" fill="#F5C98A"/>
      {/* Sandal strap */}
      <path d="M88 328 Q101 334 114 328" stroke="#C98218" strokeWidth="2" fill="none"/>
      <path d="M126 328 Q139 334 152 328" stroke="#C98218" strokeWidth="2" fill="none"/>
      {/* Toe details */}
      {[92, 98, 104, 110].map((x, i) => (
        <circle key={i} cx={x} cy={334} r="2.2" fill="#E5B07A"/>
      ))}
      {[130, 136, 142, 148].map((x, i) => (
        <circle key={i} cx={x} cy={334} r="2.2" fill="#E5B07A"/>
      ))}

      {/* ── Decorative dotted border around figure ── */}
      <rect
        x="62" y="100" width="116" height="268"
        rx="16"
        fill="none"
        stroke="#E0A43A"
        strokeWidth="1"
        strokeDasharray="5 4"
        opacity="0.3"
      />
    </svg>
  )
}
