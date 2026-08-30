import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot } from 'lucide-react'
import { getVamananResponse, INITIAL_MESSAGES } from '../services/chatService'
import styles from './Chatbot.module.css'

/* ─────────────────────────────────────────────
   USER AVATAR  — golden circle with silhouette
   ───────────────────────────────────────────── */
function UserAvatar() {
  return (
    <div className={styles.avatarUser} aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="20" fill="#C98218"/>
        {/* head */}
        <circle cx="20" cy="15" r="7.5" fill="#FFF4D6"/>
        {/* shoulders */}
        <path d="M6 38 Q6 27 20 27 Q34 27 34 38Z" fill="#FFF4D6"/>
      </svg>
    </div>
  )
}

/* ─────────────────────────────────────────────
   BOT AVATAR — Vamanan face in a round frame
   ───────────────────────────────────────────── */
function BotAvatar({ size = 36 }) {
  return (
    <div
      className={styles.avatarBot}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '100%', height: '100%' }}
      >
        {/* background circle */}
        <circle cx="40" cy="40" r="40" fill="#F5E6B8"/>

        {/* hair / top-knot */}
        <ellipse cx="40" cy="26" rx="16" ry="9"  fill="#2C1A0E"/>
        <ellipse cx="40" cy="19" rx="7"  ry="8" fill="#2C1A0E"/>
        <ellipse cx="40" cy="15" rx="4"  ry="5"  fill="#4A2C12"/>

        {/* face */}
        <ellipse cx="40" cy="42" rx="19" ry="20" fill="#F5C98A"/>

        {/* ears */}
        <ellipse cx="21" cy="43" rx="4" ry="5.5" fill="#F5C98A"/>
        <ellipse cx="59" cy="43" rx="4" ry="5.5" fill="#F5C98A"/>
        {/* ear rings */}
        <circle cx="21" cy="46" r="2.5" fill="none" stroke="#D4960E" strokeWidth="1.5"/>
        <circle cx="59" cy="46" r="2.5" fill="none" stroke="#D4960E" strokeWidth="1.5"/>

        {/* tilak */}
        <path d="M37.5 33 L40 26 L42.5 33Z" fill="#D4960E" opacity="0.85"/>
        <rect x="39" y="27" width="2" height="6" rx="1" fill="white" opacity="0.5"/>

        {/* eyes — whites */}
        <ellipse cx="33" cy="40" rx="4.5" ry="5"   fill="white"/>
        <ellipse cx="47" cy="40" rx="4.5" ry="5"   fill="white"/>
        {/* pupils */}
        <circle cx="33.8" cy="41" r="3"   fill="#1A1208"/>
        <circle cx="47.8" cy="41" r="3"   fill="#1A1208"/>
        {/* shine */}
        <circle cx="34.8" cy="39.5" r="1.1" fill="white"/>
        <circle cx="48.8" cy="39.5" r="1.1" fill="white"/>

        {/* eyebrows */}
        <path d="M29 35.5 Q33 32.5 37.5 35.5" stroke="#2C1A0E" strokeWidth="1.8" strokeLinecap="round" fill="none"/>
        <path d="M42.5 35.5 Q47 32.5 51 35.5" stroke="#2C1A0E" strokeWidth="1.8" strokeLinecap="round" fill="none"/>

        {/* nose */}
        <ellipse cx="40" cy="48" rx="3" ry="2.5" fill="#E5A870"/>

        {/* smile */}
        <path d="M32 55 Q40 62 48 55" stroke="#C97840" strokeWidth="2.2" strokeLinecap="round" fill="none"/>

        {/* cheek blush */}
        <ellipse cx="27" cy="52" rx="5" ry="3.5" fill="#F4A0A0" opacity="0.3"/>
        <ellipse cx="53" cy="52" rx="5" ry="3.5" fill="#F4A0A0" opacity="0.3"/>

        {/* necklace hint */}
        <path d="M27 66 Q40 72 53 66" stroke="#D4960E" strokeWidth="2" strokeLinecap="round" fill="none"/>
        {[31,37,40,43,49].map((x, i) => (
          <circle key={i} cx={x} cy={68} r="2" fill="#D4960E"/>
        ))}

        {/* collar / top of shirt */}
        <path d="M24 70 Q24 80 40 80 Q56 80 56 70 Q48 65 40 65 Q32 65 24 70Z" fill="#FFFBF0"/>
        <line x1="24" y1="70" x2="24" y2="80" stroke="#D4960E" strokeWidth="1.2"/>
        <line x1="56" y1="70" x2="56" y2="80" stroke="#D4960E" strokeWidth="1.2"/>
      </svg>
    </div>
  )
}

/* ─────────────────────────────────────────────
   HEADER AVATAR — slightly larger, same face
   ───────────────────────────────────────────── */
function HeaderAvatar() {
  return (
    <div className={styles.headerAvatarWrap} aria-hidden="true">
      <BotAvatar size={48} />
    </div>
  )
}

/* ─────────────────────────────────────────────
   TYPING INDICATOR
   ───────────────────────────────────────────── */
function TypingIndicator() {
  return (
    <div
      className={`${styles.row} ${styles.rowBot}`}
      role="status"
      aria-label="Vamanan is typing"
    >
      <BotAvatar size={32} />
      <div className={styles.bubbleCol}>
        <span className={styles.senderLabel}>Vamanan GPT</span>
        <div className={`${styles.bubble} ${styles.bubbleBot} ${styles.typingBubble}`}>
          <span className={styles.dot} style={{ animationDelay: '0ms'   }} />
          <span className={styles.dot} style={{ animationDelay: '160ms' }} />
          <span className={styles.dot} style={{ animationDelay: '320ms' }} />
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   SINGLE MESSAGE
   ───────────────────────────────────────────── */
function Message({ msg }) {
  const isUser = msg.role === 'user'
  const lines  = msg.text.split('\n')

  return (
    <div
      className={`${styles.row} ${isUser ? styles.rowUser : styles.rowBot}`}
      role="article"
      aria-label={isUser ? 'Your message' : 'Vamanan GPT reply'}
    >
      {/* Bot avatar on the left */}
      {!isUser && <BotAvatar size={32} />}

      <div className={`${styles.bubbleCol} ${isUser ? styles.bubbleColUser : ''}`}>
        <span className={styles.senderLabel}>
          {isUser ? 'You' : 'Vamanan GPT'}
        </span>
        <div className={`${styles.bubble} ${isUser ? styles.bubbleUser : styles.bubbleBot}`}>
          {lines.map((line, i) =>
            line.trim() === ''
              ? <br key={i} />
              : <p key={i} className={styles.msgLine}>{line}</p>
          )}
        </div>
      </div>

      {/* User avatar on the right */}
      {isUser && <UserAvatar />}
    </div>
  )
}

/* ─────────────────────────────────────────────
   MAIN CHATBOT COMPONENT
   ───────────────────────────────────────────── */
export default function Chatbot() {
  const [messages, setMessages]   = useState(INITIAL_MESSAGES)
  const [inputText, setInputText] = useState('')
  const [isTyping,  setIsTyping]  = useState(false)
  const bottomRef                 = useRef(null)
  const inputRef                  = useRef(null)

  /* auto-scroll on every new message / typing state change */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const sendMessage = useCallback(async () => {
    const text = inputText.trim()
    if (!text || isTyping) return

    const userMsg = {
      id:   `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMsg])
    setInputText('')
    setIsTyping(true)

    try {
      const reply  = await getVamananResponse(text, messages)
      const botMsg = {
        id:   `b-${Date.now()}`,
        role: 'bot',
        text: reply,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, botMsg])
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id:   `err-${Date.now()}`,
          role: 'bot',
          text: 'Ayyo! Something went wrong. Try again, nakkale! 😄',
          timestamp: new Date(),
        },
      ])
    } finally {
      setIsTyping(false)
      inputRef.current?.focus()
    }
  }, [inputText, isTyping])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className={styles.card} role="region" aria-label="Vamanan GPT chat">

      {/* ── HEADER ── */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <HeaderAvatar />
          <div className={styles.headerInfo}>
            <span className={styles.headerName}>Vamanan GPT</span>
            <span className={styles.headerSub}>The Clever Little Guide</span>
          </div>
        </div>
        <div className={styles.headerRight}>
          {/* Online dot */}
          <span className={styles.onlineDot} aria-label="Online" />
          {/* Bot icon */}
          <div className={styles.botIconWrap} aria-hidden="true">
            <Bot size={20} strokeWidth={1.8} color="#B87A10" />
          </div>
        </div>
      </div>

      {/* ── DIVIDER ── */}
      <div className={styles.divider} role="separator" />

      {/* ── MESSAGES ── */}
      <div
        className={styles.messages}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.map(msg => (
          <Message key={msg.id} msg={msg} />
        ))}
        {isTyping && <TypingIndicator />}
        <div ref={bottomRef} aria-hidden="true" />
      </div>

      {/* ── DIVIDER ── */}
      <div className={styles.divider} role="separator" />

      {/* ── INPUT ── */}
      <div className={styles.inputRow}>
        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          placeholder="Ask Vamanan anything....."
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isTyping}
          aria-label="Type your message to Vamanan"
          maxLength={500}
          autoComplete="off"
        />
        <button
          className={styles.sendBtn}
          onClick={sendMessage}
          disabled={isTyping || !inputText.trim()}
          aria-label="Send message"
          title="Send"
        >
          <Send size={16} strokeWidth={2.2} />
        </button>
      </div>

    </div>
  )
}
