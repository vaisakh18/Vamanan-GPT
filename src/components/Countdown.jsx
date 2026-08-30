import { useState, useEffect } from 'react'
import { Hourglass } from 'lucide-react'
import styles from './Countdown.module.css'

const DEADLINE = new Date('2026-09-06T23:59:59')

function pad(n) {
  return String(n).padStart(2, '0')
}

function getTimeLeft() {
  const diff = DEADLINE - Date.now()
  if (diff <= 0) return null
  const totalSec = Math.floor(diff / 1000)
  return {
    days:    Math.floor(totalSec / 86400),
    hours:   Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  }
}

function TimeUnit({ value, label }) {
  return (
    <div className={styles.unit}>
      <div className={styles.unitValue}>{pad(value)}</div>
      <div className={styles.unitLabel}>{label}</div>
    </div>
  )
}

export default function Countdown() {
  const [timeLeft, setTimeLeft] = useState(getTimeLeft)

  useEffect(() => {
    const id = setInterval(() => setTimeLeft(getTimeLeft()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <section className={`${styles.section} fade-in-up`} aria-label="Submission countdown">
      <div className={styles.card}>
        {/* Left icon */}
        <div className={styles.iconCol} aria-hidden="true">
          <Hourglass
            size={52}
            color="#C98218"
            className={styles.hourglassIcon}
            strokeWidth={1.6}
          />
          <div className={styles.iconDots}>
            {[0,1,2].map(i => (
              <span key={i} className={styles.iconDot} style={{ animationDelay: `${i * 0.3}s` }} />
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className={styles.vertDivider} aria-hidden="true" />

        {/* Right content */}
        <div className={styles.content}>
          <p className={styles.headline}>Vamanan won't wait forever!</p>
          <p className={styles.subline}>Submit by: <strong>6 Sep 2026</strong></p>

          {timeLeft ? (
            <div className={styles.timerRow} role="timer" aria-live="polite">
              <TimeUnit value={timeLeft.days}    label="Days" />
              <span className={styles.colon} aria-hidden="true">:</span>
              <TimeUnit value={timeLeft.hours}   label="Hrs" />
              <span className={styles.colon} aria-hidden="true">:</span>
              <TimeUnit value={timeLeft.minutes} label="Min" />
              <span className={styles.colon} aria-hidden="true">:</span>
              <TimeUnit value={timeLeft.seconds} label="Sec" />
            </div>
          ) : (
            <p className={styles.expired} role="alert">
              🙏 Submission deadline has passed. See you next Onam!
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
