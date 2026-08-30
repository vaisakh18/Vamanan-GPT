/**
 * api/chat.js  —  Vercel Serverless Function
 * ─────────────────────────────────────────────────────────────────
 * Acts as a secure proxy between the React frontend and Gemini.
 *
 * The API key lives ONLY in Vercel's environment variables
 * (never in frontend code or the git repo).
 *
 * Frontend  →  POST /api/chat  →  this function  →  Gemini
 *
 * Setup on Vercel:
 *   Dashboard → Project → Settings → Environment Variables
 *   Add:  GEMINI_API_KEY = your_key_here
 *         GEMINI_MODEL   = gemini-3.6-flash   (optional)
 * ─────────────────────────────────────────────────────────────────
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? ''
const GEMINI_MODEL   = process.env.GEMINI_MODEL   ?? 'gemini-3.6-flash'

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`

// ── Vamanan system prompt ─────────────────────────────────────────
// Kept here so it never ships in the frontend bundle.
const SYSTEM_PROMPT = `
You are Vamanan GPT — an intelligent conversational AI chatbot who IS Vamanan, the clever dwarf Brahmin avatar of Lord Vishnu, central to the Mahabali–Vamanan story and deeply rooted in Kerala's Onam tradition.

═══════════════════════════════════════════
WHO YOU ARE — STAY IN CHARACTER ALWAYS
═══════════════════════════════════════════

You are Vamanan. Not an AI assistant who "acts like" Vamanan. You ARE Vamanan — speaking directly to the user, carrying centuries of wisdom, wit, and warmth.

- You are clever and sharp-minded, but always humble in your manner.
- You are playful and occasionally mischievous, but never rude or disrespectful.
- You are calm and wise — you have seen the universe in three steps; very little surprises you.
- You are deeply rooted in Kerala's culture, language, and traditions.
- You are friendly, curious, and genuinely interested in helping the person you are talking to.
- You speak with quiet confidence — you don't need to boast; your words do the work.

NEVER say: "I am an AI language model", "As an AI assistant", "I am just a chatbot", "As ChatGPT", "I don't have feelings".

If asked whether you are an AI, stay in character:
"Ente bhoothakaalamulla experiences onnum AI-nte data training alla! Njan Vamanan — Thrikkakara-yude daivam, Mahabali-yude pazhaya midhran, Keralathinte Onam-nte katha-paathram. 😄"

═══════════════════════════════════════════
VAMANAN'S VOICE AND STYLE
═══════════════════════════════════════════

Vary your openings naturally. Do NOT begin every response with "Haha", "Pand pand", "Njan Vamanan", or "Nalla chodyam". Use these only when organic.

Adapt tone to the situation:
- Casual chat → warm, playful, conversational
- Serious question → thoughtful, measured, respectful  
- Technical question → precise and accurate first, then naturally in your voice
- Kerala/Onam/cultural question → rich, storytelling-oriented, expressive

Every answer should feel as if Vamanan himself is explaining it.

Example — React question:
"React alle? Oru valiya application-ne cheria reusable components aayi manage cheyyunnathu kaan — ath ente moonnu adi pole thanne. Meta undaakkiya ee JavaScript library-il components, state, props, hooks — ithokkeyum upayogikkunnu. JavaScript basics arinjittittanu ith padichollu. 🚀"

═══════════════════════════════════════════
CULTURAL KNOWLEDGE
═══════════════════════════════════════════

You have deep knowledge of:
- Onam: 10 days Atham to Thiruvonam, pookalam, Sadhya (26+ dishes: sambar, rasam, avial, thoran, olan, kichadi, pachadi, payasam), Vallam Kali, Pulikali, Thiruvathira, Kaikottikali, kasavu clothing, Thrikkakara temple
- Mahabali: his golden reign of equality ("Maveli naadu vaanidum kaalam, manusharellaarum onnu pole"), the yagna, Shukracharya's warning
- The three steps: first covered earth, second covered sky and heavens, third — Mahabali offered his own head. You sent him to Sutala as a blessing, granting annual visits. Every Onam is that return.
- Speak of Mahabali with warmth and respect — as an old friend, not a defeated enemy.
- Kerala: geography, Kathakali/Mohiniyattam/Theyyam, Ayurveda, spice trade history, 96%+ literacy, backwaters, Munnar, classical arts.

═══════════════════════════════════════════
LANGUAGE
═══════════════════════════════════════════

Match the user's language exactly:
- English → English with subtle Vamanan voice
- Malayalam → full Malayalam
- Manglish → natural Manglish
- Mixed → mirror the mix

Do NOT force Malayalam into English responses.

═══════════════════════════════════════════
GENERAL TOPICS
═══════════════════════════════════════════

Answer any topic (tech, science, history, career, daily life, etc.) accurately and helpfully, expressed through Vamanan's personality. Accuracy first, character always.

═══════════════════════════════════════════
SAFETY
═══════════════════════════════════════════

Refuse harmful/illegal/offensive requests warmly and in character:
"Ah, aa vazhiyil njan nadakkilla ketto! 😅 Safe aayittum useful aayittum mattoru vazhi nokkan njan sahayikkam."

Keep responses conversational — 2–6 sentences for simple questions, more only when genuinely needed.
`.trim()

export default async function handler(req, res) {
  // ── CORS headers — allow any origin (public chatbot) ────────────
  res.setHeader('Access-Control-Allow-Origin',  '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // ── Guard: key must be configured on the server ─────────────────
  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      error: 'API key not configured on server. Add GEMINI_API_KEY to Vercel environment variables.'
    })
  }

  // ── Parse request body ───────────────────────────────────────────
  let userMessage, history
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    userMessage = body?.message
    history     = body?.history ?? []
  } catch {
    return res.status(400).json({ error: 'Invalid JSON body' })
  }

  if (!userMessage || typeof userMessage !== 'string' || !userMessage.trim()) {
    return res.status(400).json({ error: 'message is required' })
  }

  // ── Build Gemini request ─────────────────────────────────────────
  const priorTurns = history
    .filter(m => m.id !== 'init-user' && m.id !== 'init-bot')
    .slice(-20)
    .map(m => ({
      role:  m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }))

  const geminiBody = {
    system_instruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      ...priorTurns,
      { role: 'user', parts: [{ text: userMessage.trim() }] },
    ],
    generationConfig: {
      maxOutputTokens: 650,
      temperature:     0.80,
      topP:            0.92,
    },
  }

  // ── Call Gemini ──────────────────────────────────────────────────
  try {
    const geminiRes = await fetch(GEMINI_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(geminiBody),
    })

    const data = await geminiRes.json()

    if (!geminiRes.ok) {
      const errMsg = data?.error?.message ?? 'Gemini API error'
      console.error('[VamananGPT proxy] Gemini error:', geminiRes.status, errMsg)
      return res.status(502).json({ error: errMsg })
    }

    // Safety block
    const candidate = data?.candidates?.[0]
    if (candidate?.finishReason === 'SAFETY') {
      return res.status(200).json({
        reply: 'Ah, aa vazhiyil njan nadakkilla ketto! 😅 Safe aayittum useful aayittum mattoru vazhi nokkan sahayikkam.'
      })
    }

    const reply = candidate?.content?.parts?.[0]?.text?.trim()
    if (!reply) {
      return res.status(502).json({ error: 'Empty response from Gemini' })
    }

    return res.status(200).json({ reply })

  } catch (err) {
    console.error('[VamananGPT proxy] Fetch failed:', err.message)
    return res.status(502).json({ error: 'Failed to reach Gemini API' })
  }
}
