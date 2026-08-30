import styles from './Header.module.css'

/**
 * Header — top branding bar
 * Left:  TinkerHub / Toc H Kochi
 * Right: Toc H Institute of Science & Technology logo/text
 */
export default function Header() {
  return (
    <header className={styles.header} role="banner">
      {/* ── Left brand ── */}
      <div className={styles.leftBrand}>
        {/* Lamp icon (inline SVG, Kerala traditional oil lamp) */}
        <div className={styles.lampIcon} aria-hidden="true">
          <svg width="32" height="38" viewBox="0 0 32 38" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Flame */}
            <ellipse cx="16" cy="5" rx="3.5" ry="5" fill="#F4A236" opacity="0.9"/>
            <ellipse cx="16" cy="6" rx="2" ry="3.5" fill="#FFD580"/>
            {/* Wick */}
            <rect x="15" y="9" width="2" height="4" rx="1" fill="#3D2A1E"/>
            {/* Bowl */}
            <ellipse cx="16" cy="16" rx="9" ry="5" fill="#C98218"/>
            <ellipse cx="16" cy="14.5" rx="7" ry="3.5" fill="#E0A43A"/>
            {/* Stand */}
            <rect x="14.5" y="21" width="3" height="8" rx="1.5" fill="#C98218"/>
            <ellipse cx="16" cy="30" rx="6" ry="2.5" fill="#C98218"/>
          </svg>
        </div>
        <div className={styles.leftText}>
          <span className={styles.tinkerhub}>TinkerHub</span>
          <span className={styles.tocH}>Toc H Kochi</span>
        </div>
      </div>

      {/* ── Right brand ── */}
      <div className={styles.rightBrand}>
        <div className={styles.rightText}>
          <span className={styles.instituteName}>Toc H Institute of</span>
          <span className={styles.instituteNameBold}>Science &amp; Technology</span>
          <span className={styles.instituteTagline}>Arakkunnam, Kochi</span>
        </div>
        {/* Decorative kolam circle */}
        <div className={styles.kolamCircle} aria-hidden="true">
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="22" cy="22" r="20" stroke="#C98218" strokeWidth="2" fill="#FFF4D6"/>
            <circle cx="22" cy="22" r="14" stroke="#E0A43A" strokeWidth="1.5" strokeDasharray="4 3" fill="none"/>
            <circle cx="22" cy="22" r="7"  fill="#E0A43A" opacity="0.3"/>
            <circle cx="22" cy="22" r="3"  fill="#C98218"/>
            {/* Petal marks */}
            {[0,45,90,135,180,225,270,315].map((angle, i) => {
              const r = 19
              const rad = (angle * Math.PI) / 180
              const x = 22 + r * Math.cos(rad)
              const y = 22 + r * Math.sin(rad)
              return <circle key={i} cx={x} cy={y} r="1.5" fill="#C98218" />
            })}
          </svg>
        </div>
      </div>
    </header>
  )
}
