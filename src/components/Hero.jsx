import styles from './Hero.module.css'

/**
 * Hero — large title section
 * "Vamanan GPT" in script font + tagline
 */
export default function Hero() {
  return (
    <section className={`${styles.hero} fade-in-up`} aria-label="Page title">
      {/* Decorative flower row */}
      <div className={styles.flowerRow} aria-hidden="true">
        {['🌸', '🌼', '🌺', '🌸', '🌼', '🌺', '🌸'].map((f, i) => (
          <span key={i} className={styles.flower} style={{ animationDelay: `${i * 0.1}s` }}>
            {f}
          </span>
        ))}
      </div>

      {/* Main title */}
      <h1 className={styles.title}>
        <span className={styles.titleVamanan}>Vamanan</span>
        <span className={styles.titleGPT}>GPT</span>
      </h1>

      {/* Decorative underline */}
      <div className={styles.titleUnderline} aria-hidden="true">
        <svg viewBox="0 0 400 18" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
          <path
            d="M4 9 Q50 2 100 9 Q150 16 200 9 Q250 2 300 9 Q350 16 396 9"
            stroke="#C98218"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          {/* Small diamond accents */}
          <polygon points="200,3 206,9 200,15 194,9" fill="#E0A43A"/>
          <polygon points="100,5 104,9 100,13 96,9"  fill="#C98218" opacity="0.6"/>
          <polygon points="300,5 304,9 300,13 296,9" fill="#C98218" opacity="0.6"/>
        </svg>
      </div>

      {/* Tagline */}
      <p className={styles.tagline}>
        Bring Vamanan to life with AI!
      </p>
    </section>
  )
}
