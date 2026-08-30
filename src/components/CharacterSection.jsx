import VamananCharacter from './VamananCharacter'
import styles from './CharacterSection.module.css'

/**
 * CharacterSection — Vamanan illustration + speech bubble
 * Sits on the LEFT column of the main content area (desktop)
 */
export default function CharacterSection() {
  return (
    <div className={`${styles.wrapper} slide-left`}>
      {/* Speech bubble */}
      <div className={styles.bubbleWrapper} aria-label="Vamanan speaking">
        <div className={styles.bubble}>
          <p className={styles.bubbleText}>
            <span className={styles.bubbleMalayalam}>"nakkale,</span>{' '}
            korach 3 feet land thero?"
          </p>
          {/* Bubble tail (CSS triangle via ::after in module) */}
        </div>
        <div className={styles.bubbleTail} aria-hidden="true" />
      </div>

      {/* Character illustration */}
      <div className={styles.characterWrapper}>
        <VamananCharacter className={styles.character} />

        {/* Floating sparkles */}
        <span className={`${styles.sparkle} ${styles.sparkle1}`} aria-hidden="true">✨</span>
        <span className={`${styles.sparkle} ${styles.sparkle2}`} aria-hidden="true">🌟</span>
        <span className={`${styles.sparkle} ${styles.sparkle3}`} aria-hidden="true">⭐</span>
      </div>

      {/* Name badge */}
      <div className={styles.nameBadge}>
        <span className={styles.nameBadgeIcon} aria-hidden="true">🪔</span>
        <span className={styles.nameBadgeText}>Vamanan</span>
        <span className={styles.nameBadgeSub}>The Clever Little Guide</span>
      </div>
    </div>
  )
}
