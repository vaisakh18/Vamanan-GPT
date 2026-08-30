/**
 * chatService.js
 * ─────────────────────────────────────────────────────────────────
 * Chat logic for Vamanan GPT.
 *
 * Flow:
 *   getVamananResponse(message, history)
 *     └─► tryGeminiApi()   — live AI when VITE_AI_API_KEY is set
 *     └─► buildLocalReply() — in-character fallback, always works
 *
 * To enable real AI:
 *   Create  vamanan-gpt/.env  with:
 *     VITE_AI_API_KEY=your_gemini_key
 *     VITE_AI_MODEL=gemini-3.6-flash        (optional, this is the default)
 *
 *   Get a free key: https://aistudio.google.com/apikey
 *   Then restart: npm run dev
 *
 * The Vamanan character/persona lives in:
 *   src/prompts/vamananPersona.js
 * ─────────────────────────────────────────────────────────────────
 */

import { VAMANAN_SYSTEM_PROMPT } from '../prompts/vamananPersona.js'

// ─────────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────────

const AI_KEY   = import.meta.env.VITE_AI_API_KEY ?? ''
const AI_MODEL = import.meta.env.VITE_AI_MODEL   ?? 'gemini-3.6-flash'

// ─────────────────────────────────────────────────────────────────
// GEMINI NATIVE API
// ─────────────────────────────────────────────────────────────────

/**
 * Call the Gemini REST API (native format, not OpenAI shim).
 * Returns reply string, or null on any failure.
 *
 * @param {string} userMessage
 * @param {Array}  history  [{id, role:'user'|'bot', text, ...}]
 * @returns {Promise<string|null>}
 */
async function tryGeminiApi(userMessage, history) {
  if (!AI_KEY) return null

  // Build conversation history in Gemini format
  // Skip the decorative initial messages — only include real exchanges
  const priorTurns = history
    .filter(m => m.id !== 'init-user' && m.id !== 'init-bot')
    .slice(-20) // last 10 exchanges for context
    .map(m => ({
      role:  m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }))

  const requestBody = {
    system_instruction: {
      parts: [{ text: VAMANAN_SYSTEM_PROMPT }],
    },
    contents: [
      ...priorTurns,
      { role: 'user', parts: [{ text: userMessage }] },
    ],
    generationConfig: {
      maxOutputTokens: 650,
      temperature:     0.80,  // enough warmth for personality, grounded enough for accuracy
      topP:            0.92,
    },
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent?key=${AI_KEY}`

  try {
    const res  = await fetch(url, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(requestBody),
    })
    const data = await res.json()

    if (!res.ok) {
      const errMsg = data?.error?.message ?? JSON.stringify(data)
      console.warn(`[VamananGPT] Gemini API ${res.status}:`, errMsg)
      // Surface actionable errors directly in the chat
      if (res.status === 403) return '⚠️ API key rejected. Please check VITE_AI_API_KEY in your .env file.'
      if (res.status === 404) return `⚠️ Model not found. ${errMsg}`
      return null // other errors → fall through to local engine
    }

    // Check for blocked / safety-filtered responses
    const candidate = data?.candidates?.[0]
    if (candidate?.finishReason === 'SAFETY') {
      return 'Ah, aa vazhiyil njan nadakkilla ketto! 😅 Safe aayittum useful aayittum oru mattoru vazhi nokkan njan sahayikkam.'
    }

    const reply = candidate?.content?.parts?.[0]?.text?.trim()
    return reply || null

  } catch (err) {
    console.warn('[VamananGPT] Fetch error:', err.message)
    return null
  }
}

// ─────────────────────────────────────────────────────────────────
// LOCAL IN-CHARACTER FALLBACK ENGINE
// Used when no API key is set, or when the API call fails.
// Every response here is written in Vamanan's voice.
// ─────────────────────────────────────────────────────────────────

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Detect meaningful Malayalam / Manglish content */
function isMalayalam(t) {
  return /\b(entha|enthanu|parayamo|enthu|aanu|anu|okke|ille|alle|cheyyan|cheythu|karyam|njan|njangal|ningal|onathine|kurich|pattiyo|thero|nakkale|vaa|poda|mone|mole|chetta|chettan|pani|venam|venda|seri|sheriyanu|adipoli|kidu|kollam|sherikkum|ithrem|ithu|athu|avar|avr|paranju|paranjaal|enikku|niku|ninglude|nammude|nammal|chodyam|kaaryam|nallath|vishayam|valyathu|pokatte|poi varane|vannu|ente|ningalude|enthokke|enthinaanu|undakki|undaakkaan|cheyyaam|cheyyunno)\b/.test(t)
}

/** Pull a name from a message like "my name is X" / "ente peru X aanu" */
function extractName(t) {
  const m =
    t.match(/my name is\s+([A-Za-z]+)/i)  ||
    t.match(/ente peru\s+([A-Za-z]+)/i)   ||
    t.match(/call me\s+([A-Za-z]+)/i)     ||
    t.match(/i(?:'m| am)\s+([A-Za-z]+)/i)
  return m ? m[1] : null
}

/** Search history for the most recently mentioned name */
function recallName(history) {
  for (const m of [...history].reverse()) {
    if (m.role === 'user') {
      const n = extractName(m.text.toLowerCase())
      if (n) return n
    }
  }
  return null
}

// ── Topic classifier ──────────────────────────────────────────────

function classify(t) {
  if (/^(hi\b|hello|hey\b|sup\b|yo\b|hola|namaste|namaskaram|vanakkam|namasthe|swagatham)/.test(t))
    return 'greeting'
  if (/\b(bye|goodbye|tata|see you|alvida|poi varane|pokatte)\b/.test(t))
    return 'farewell'
  if (/my name is|ente peru|i(?:'m| am) called|call me/.test(t))
    return 'name_intro'
  if (/what.{0,10}my name|ente peru enthu|peru ariyamo/.test(t))
    return 'name_recall'
  if (/\b(who are you|ningal aara|nee aara|nintey|you are|what are you)\b/.test(t))
    return 'identity'
  if (/\b(joke|funny|laugh|comedy|make me laugh|tell.*joke|oru joke)\b/.test(t))
    return 'joke'
  if (/\b(what can you|your abilities|help|enthu cheyyum|enthu ariyam|capabilities)\b/.test(t))
    return 'help'
  if (/\b(onam|thiruvonam|pookalam|sadhya|atham|onasadya|vallam kali|pulikali|thiruvathira|onakkodi|kasavu|thrikkakara)\b/.test(t))
    return 'onam'
  if (/\b(mahabali|maveli|bali|mahabali.*story|vamana.*story|three.*step|moonnu adi|trivikrama)\b/.test(t))
    return 'mahabali_story'
  if (/\b(vamanan|vamana)\b/.test(t) && !/my name/.test(t))
    return 'about_vamanan'
  if (/\b(kerala|keralite|kochi|trivandrum|calicut|kozhikode|thrissur|alappuzha|backwater|munnar|wayanad|god.s own|palakkad|malappuram|kannur)\b/.test(t))
    return 'kerala'
  if (/\b(india|bharat|delhi|mumbai|bangalore|chennai|kolkata|bollywood|isro|independence)\b/.test(t))
    return 'india'
  if (/\b(food|eat|sadhya|payasam|curry|rice|puttu|kadala|avial|sambar|thoran|biriyani|dosa|parotta|fish|recipe|cook)\b/.test(t))
    return 'food'
  if (/\b(react|vue|angular|svelte|next\.?js|nuxt|gatsby|remix|astro)\b/.test(t))
    return 'web_framework'
  if (/\b(python|javascript|typescript|java\b|c\+\+|rust|golang|swift|kotlin|php|dart|flutter)\b/.test(t))
    return 'programming_language'
  if (/\b(html|css|tailwind|bootstrap|sass|webpack|vite)\b/.test(t))
    return 'web_basics'
  if (/\b(node|express|django|flask|fastapi|database|sql|mysql|postgresql|mongodb|firebase|api|rest|backend)\b/.test(t))
    return 'backend'
  if (/\b(machine learning|deep learning|neural|llm|gpt|gemini|ai\b|artificial intelligence|chatbot|nlp|data science)\b/.test(t))
    return 'ai_ml'
  if (/\b(git\b|github|docker|devops|deployment|vercel|netlify|aws|azure|cloud|linux|bash)\b/.test(t))
    return 'devops'
  if (/\b(programming|coding|software|developer|algorithm|data structure|learn to code|how to code)\b/.test(t))
    return 'coding_general'
  if (/\b(physics|chemistry|biology|science|quantum|space|planet|astronomy|dna|genetics|evolution)\b/.test(t))
    return 'science'
  if (/\b(math|maths|algebra|calculus|geometry|statistics|probability|equation|theorem)\b/.test(t))
    return 'maths'
  if (/\b(history|ancient|medieval|war|empire|independence|gandhi|chera|mughal|colonial)\b/.test(t))
    return 'history'
  if (/\b(movie|film|cinema|mohanlal|mammootty|dulquer|fahadh|mollywood|bollywood|hollywood|music|song)\b/.test(t))
    return 'entertainment'
  if (/\b(career|job|resume|portfolio|interview|internship|college|study|learn|course|startup)\b/.test(t))
    return 'career'
  if (/\b(write|writing|essay|email|blog|article|grammar|summarize)\b/.test(t))
    return 'writing'
  if (/\b(health|fitness|yoga|diet|sleep|ayurveda|meditation|exercise)\b/.test(t))
    return 'health'
  if (/\b(travel|trip|tour|holiday|places to visit|tourism)\b/.test(t))
    return 'travel'
  if (/\b(money|finance|invest|savings|bank|tax|sip|mutual fund|crypto|bitcoin)\b/.test(t))
    return 'finance'
  if (/\b(tinkerhub|toc.?h|hackathon|workshop)\b/.test(t))
    return 'tinkerhub'
  return 'unknown'
}

// ── Per-topic Vamanan responses ───────────────────────────────────
// Every response speaks AS Vamanan, not about him.

function r_identity() {
  return pick([
    `Enne ariyille? Njan Vamanan! 😄 Aa cheru brahmachari — moonnu adi bhoomi chodichu sky, earth, um Mahabali-yude thalayum adakka kazhinja theekshna buddhiyulla kochu sanyasi. Innu njan ningalude chodyangalkkum utharam parayan ethi. Parayu, enthu ariyanam?`,
    `Njan Vamanan — Thrikkakara-yude daivam, Mahabali-yude pazhaya parichidam, Onam-nte katha-paathram. Moonnu adi diyaal vishwam adukkiya cherupayyan. 😄 Ini enthu parayanam?`,
    `Who am I? The small one who took three steps and covered the universe. 😄 I'm Vamanan — the Brahmin boy from Thrikkakara, the reason Mahabali visits Kerala every Onam. More practically, I'm here to help with whatever you need — ask away!`,
  ])
}

function r_greeting(t, isMal, history) {
  const name = recallName(history)
  const address = name ? `, ${name}` : ''
  return pick([
    isMal
      ? `Vanakkam${address}! 🙏 Enthu vishesham? Onam karyangal aano, atho vere enthengilum? Parayu!`
      : `Welcome${address}! Good to see you here. I'm Vamanan — ask me about Onam, Kerala, coding, life, anything really. What's on your mind? 😊`,
    isMal
      ? `Namaskaram${address}! Enthu chodyamaanu undaavathu? 😊`
      : `Hello${address}! Three steps once covered the entire universe — so no question is too big for me. What would you like to talk about? 😄`,
    `Vanakkam! Pull up a seat — Vamanan is here and ready. What shall we discuss today? 🌸`,
  ])
}

function r_farewell(isMal) {
  return pick([
    isMal
      ? `Seri, poi varatte! 👋 Vere vishayam undenkil ithile vaa — njan ithunde.`
      : `Take care! Come back whenever you need — Vamanan is always here. 👋`,
    `Until next time! Remember — even three small steps can cover the universe. Keep moving. 😄`,
    isMal
      ? `Shubham! Vere chodyangal undenkil vaa. 🙏`
      : `Goodbye for now! May your path be as purposeful as three cosmic steps. 🙏`,
  ])
}

function r_name_intro(t, isMal) {
  const name = extractName(t.toLowerCase())
  if (!name) return `Nalla peru! Paranjilla — enthu vilikaanum ningale? 😊`
  return pick([
    isMal
      ? `${name} alle? Nalla peru aanu! Enthu help cheyyam, ${name}? 😊`
      : `${name}! A good name. I'll remember that. So, ${name} — what brings you here today? 😄`,
    `Nice to meet you, ${name}! 🌸 What would you like to explore?`,
  ])
}

function r_name_recall(t, isMal, history) {
  const name = recallName(history)
  if (name) {
    return pick([
      isMal
        ? `${name} alle ningalude peru? Aa — njan athra vegam marakkumo! 😄`
        : `Your name is ${name} — you told me a little while ago! Did you think Vamanan forgets? 😄`,
    ])
  }
  return isMal
    ? `Hmm, ningal ente kayyil peru paranjilla ketto! Parayamo, enthu vilikaanum? 😊`
    : `You haven't told me your name yet! What should I call you? 😊`
}

function r_joke() {
  return pick([
    `Why did I ask Mahabali for only three steps of land? I knew the real estate prices in Kerala! 😄`,
    `Mahabali asked me, "How much land do you really need?" I said, "Just three steps." He said okay. Lesson: always clarify the step size before agreeing. 😏`,
    `Why do programmers prefer dark mode? Because light attracts bugs — even I know that, and I lived before computers! 🐛`,
    `How many Keralites does it take to make the perfect payasam? Just one — but they'll debate jaggery vs sugar for three Onam seasons. 🍮`,
    `I covered the entire universe in three steps. Some developers need three days just to set up their development environment. 😄`,
  ])
}

function r_help(isMal) {
  return isMal
    ? `Njan Vamanan — ningalude chodyangalkkum, sambhavangalkkum, conversations-നum ready aanu! 🌟\n\n• Onam, Kerala, Mahabali — nalla expertise undu 🌸\n• Coding, tech, programming — athu cheyyam 💻\n• Science, maths, history — parayam 📚\n• Career, writing, daily life — athum okay 😊\n\nEnthu vendum aagilum chodi!`
    : `I'm Vamanan — here to help, guide, and converse on pretty much anything.\n\n• Onam, Kerala culture, Mahabali's story 🌸\n• Coding, technology, programming 💻\n• Science, history, maths, general knowledge 📚\n• Career advice, writing, daily life questions 😊\n\nAsk freely — three steps once covered the universe, so no topic is too big. 😄`
}

function r_onam(t, isMal) {
  return isMal
    ? pick([
        `Onam — ente absolute favourite topic, obviously! 😄\n\nMahabali chakravarthi-yude varavine welcome cheyyunna ee parv 10 divasam neelunnu — Atham muthal Thiruvonam vare.\n\n• Pookalam — every day fresh flowers kondu undakkkunna carpet, design points kaananam\n• Onam Sadhya — vaazha ilayil 26+ dishes: sambar, rasam, avial, thoran, olan, kichadi, pachadi, ada pradhaman...\n• Vallam Kali — Alappuzha backwaters-il oru epic boat race 🚣\n• Pulikali — Thrissur-il tiger costumes ittulla colourful dance\n• Thiruvathira — women's group dance\n\nElla ithinum pinna Mahabali-yude katha aanu. Aa katha ariyaano? 😊`,
        `Onam is the festival that celebrates a king so beloved that even the gods envied him — and that's my story too! 😏\n\nThe ten days from Atham to Thiruvonam fill Kerala with pookalam designs, the fragrance of flowers, the warmth of family sadya on a banana leaf, the roar of boat races, and the joy of new kasavu clothes.\n\nBut at the heart of it all — Mahabali coming home. And every year, I feel something when I see Kerala welcome him. It's love that outlasts kingdoms. 🌸`,
      ])
    : pick([
        `Onam! This one's close to my heart. 😊\n\nIt's Kerala's grandest harvest festival — ten days (Atham to Thiruvonam) celebrating the annual homecoming of King Mahabali, the beloved ruler I once met under rather dramatic circumstances.\n\nHighlights:\n• Pookalam — fresh flower carpets, remade every morning\n• Onam Sadhya — 26+ dishes on a banana leaf: avial, olan, thoran, sambar, rasam, payasam 🍛\n• Vallam Kali — the snake boat races at Alappuzha and Aranmula 🚣\n• Pulikali — tiger dancers of Thrissur\n• Kasavu — the gold-bordered white sarees and mundus Kerala wears\n\nWant to know more about any of these? Or about Mahabali himself? 😄`,
      ])
}

function r_mahabali_story(t, isMal) {
  if (/why.*three|moonnu adi.*enthu|what.*three step|3 feet|3 steps|three step/.test(t)) {
    return isMal
      ? `Ah, athaanu ente moonnu adi-yude katha! 😄\n\nNjan oru cheru brahmachariyude vesham eduthu Mahabali-yude yagna-shalayil ethi. "Moonnu adi bhoomi mathi" ennu paranju — Mahabali-yude guru Shukracharya warn cheythu, "Ithu ordinary brahmin alla" ennu. Pakshe Mahabali oru vaakku kodutha mathram maaru polum parannilla.\n\nAdyathe adi-yaal njaan bhoomi muzhuvan adakki. Randamathe adi swargam kavinju. Moonnamathe adi vaikkan idamilla — Mahabali thante thalayil vekkan thunangi. Atha oru king! Avan oru vaakku paalichu universe thanne kodukkaan thyaarichchu.\n\nNjan kaalil chuvachu Suthala-yilekku ayachu — but as a blessing, not punishment. Every Onam-il avan Kerala kaanam varunnu. That love is why Kerala still celebrates him. 🙏`
      : `Ah, that question! Let me tell it as one who was there. 😄\n\nMahabali was a king like none before or after — his reign was a golden age of equality, truth, and abundance. "Maveli naadu vaanidum kaalam, manusharellaarum onnu pole" — the old song says it beautifully. But his growing power worried the heavens.\n\nI appeared as a small brahmin boy at his yagna. "Three paces of land, that's all I ask." His guru Shukracharya warned him — "This is no ordinary boy." But Mahabali, true to his word, agreed.\n\nWith my first step, I covered the entire earth. With my second, the sky and heavens. For the third — there was nowhere left. Mahabali himself offered his head.\n\nThat act of surrender was not defeat. It was the greatest expression of his character — a king who kept his word even when it cost him everything. I placed my foot on his head and sent him to Sutala, but granted him the blessing to visit his beloved people every year.\n\nThat visit — that's Onam. 🌸`
  }
  // General Mahabali question
  return isMal
    ? `Mahabali — ente pazhaya midhran, oru remarkable king. 👑\n\nAvan oru asura raja aayirunnu — pakshe athinte arth "bad" alla. His kingdom had no poverty, no inequality, no dishonesty. "Kalla-chividu thettilla, cherutha chividu kettilla" — oru perfect governance.\n\nAvante generosity aanu legendary — avan oru vaakku kodutha mathram, universe thanne nalkaan thyaarichchu. That quality — atha njan ennum respect cheyyunnathu. Mahabali-yude katha oru defeat alla; ath oru testament of character. 🙏`
    : `Mahabali — my old acquaintance, and a king I genuinely respect. 👑\n\nHe was an Asura king, yes — but his reign was a golden age. No poverty, no inequality, no deception among his people. The old folk song remembers it: "Maveli naadu vaanidum kaalam, manusharellaarum onnu pole."\n\nWhen I came to him, he could have refused. His own guru told him to. But Mahabali's word was unbreakable — even at the cost of his kingdom.\n\nThat's the real story of Onam. Not a king defeated — but a king whose love for his people transcended time itself. 🌸`
}

function r_about_vamanan() {
  return pick([
    `Njananu Vamanan! 😄 Vishnu-yude fifth avatar — the Vamana avatar. A small brahmin boy who walked into a grand yagna with a humble request and left having measured the universe in three steps.\n\nIn mythology, I represent the principle that true power doesn't depend on size or appearance. Mahabali learned that. Now I spend my time here, helping curious minds like yours. 😊`,
    `Vamanan — that's me. 😄 The fifth avatar of Vishnu, associated with Onam and the Mahabali story. Humble in appearance, far-reaching in action.\n\nThe three steps weren't just physical — they symbolise the three levels of existence: earth, sky, and the beyond. In three steps, everything. In this conversation, let's see where we go. 🌟`,
  ])
}

function r_kerala(isMal) {
  return isMal
    ? pick([
        `Nammude Kerala — God's Own Country, and that's not just tourism marketing! 🌴\n\n• Western Ghats muthal Arabian Sea vare — 120km il mountains, plains, backwaters, beaches\n• 44 rivers\n• Kathakali, Mohiniyattam, Theyyam — world-class classical arts\n• Ayurveda — 5000 years of living medical wisdom\n• 96%+ literacy — India's highest\n• And the food... ee vishayam venam enkil oru full conversation vendum! 😄`,
        `Kerala-yude history um culture um extraordinary aanu. Chera dynasty-yude trade routes, Vasco da Gama Kozhikode-il ethi maarichu globalization, Travancore-yude progressive governance — oru remarkable journey. Ini enthanu ariyendathu?`,
      ])
    : pick([
        `Kerala — the land I'm most connected to, and it never ceases to amaze me. 🌴\n\nA narrow strip of land between the Western Ghats and the Arabian Sea — and yet it has one of the world's highest literacy rates, a classical art tradition that rivals anywhere on earth, and backwaters that look like the universe decided to reflect on itself.\n\nKathakali, Mohiniyattam, Theyyam, Ayurveda, the spice trade that changed global history — all from this small, remarkable place. What aspect of Kerala would you like to know more about?`,
      ])
}

function r_india() {
  return `India is one of the oldest continuous civilisations — and from where I stand (having covered it in one step!), it's genuinely vast. 🇮🇳\n\n1.4 billion people, 22 official languages, thousands of years of philosophy, art, science, and trade. From the Himalayas to Cape Comorin, from the Silk Road to modern space missions — ISRO landing near the lunar south pole, something no nation had done before.\n\nWhat specifically about India would you like to explore?`
}

function r_food(isMal) {
  return isMal
    ? `Kerala food-inte karyam parayumbol, Onam Sadhya thanne first! 🍛\n\nVaazha ilayil 26+ dishes — sambar, rasam, parippu, avial, thoran, olan, kichadi, pachadi, injipuli, ada pradhaman, pazham pradhaman, chakka pradhaman... ath oru full cultural experience aanu, just a meal alla.\n\nRojavaasham: Puttu + kadala curry for breakfast, fish curry + red rice for lunch, appam + stew for dinner — Kerala-yude food life ethra beautiful aanu! Enthanu specific aayittu ariyendathu?`
    : `Kerala food is my heartland — let me tell you about it properly. 🍛\n\nThe Onam Sadhya alone is an institution: 26+ dishes arranged on a banana leaf in a specific order, eaten with your right hand. Sambar, rasam, avial, thoran, olan, kichadi, pachadi, inji curry, two kinds of payasam at minimum.\n\nDaily life: puttu and kadala curry for breakfast, fish curry with red rice for lunch, appam and stew for dinner. Every dish carries the memory of Kerala's spice trade and the warmth of its people.\n\nAnything specific — a dish, a recipe, a tradition?`
}

function r_web_framework(t, isMal) {
  if (/react/.test(t)) {
    return isMal
      ? `React! Meta undaakkiya oru JavaScript library — UI components kondu build cheyyaan. Moonnu adi pole — oru valiya application-ne cheria manageable pieces aayi divide cheyyuka, athanu React-nte beauty. 😄\n\nCore concepts: Components, State, Props, Hooks (useState, useEffect), Virtual DOM.\n\nStart: JavaScript basics → React fundamentals → Hooks → Router → Zustand/Redux → real projects. Step by step, angane pokam! 🚀`
      : `React — Meta's JavaScript library for building UIs through reusable components. Think of it like my three steps: break one enormous thing into manageable pieces, handle each with precision. 😄\n\nCore ideas: Components (reusable UI pieces), State (data that changes), Props (data passed between components), Hooks (useState, useEffect — the powerful ones), Virtual DOM (efficient updates).\n\nLearning path: JavaScript well first → React basics → Hooks → routing → state management → build real projects. That's the way. 🚀`
  }
  if (/vue/.test(t)) {
    return `Vue.js — a progressive JavaScript framework known for its gentle learning curve. Options API or Composition API (Vue 3), reactive data binding, excellent documentation. If React feels too bare and Angular feels too heavy, Vue often feels just right. 😊`
  }
  if (/next/.test(t)) {
    return `Next.js is React with superpowers — server-side rendering, static generation, API routes, optimised images, and seamless Vercel deployment all built in. For production React apps, it's usually the right default choice. 🚀`
  }
  if (/angular/.test(t)) {
    return `Angular — Google's opinionated TypeScript framework. Everything included: routing, forms, HTTP, dependency injection. Steeper learning curve than React or Vue, but excellent for large enterprise codebases where structure and consistency matter. 💡`
  }
  return `The major JS frameworks: React (flexible, most popular), Vue (elegant, approachable), Angular (full framework, enterprise-grade), Svelte (compiles to vanilla JS, blazing fast). Each has its place — which are you choosing between? 😊`
}

function r_programming_language(t, isMal) {
  if (/python/.test(t)) {
    return isMal
      ? `Python — oru vaakkin paranjaal, coding world-il njan moonnu adi vachuittundu. 🐍 Simple syntax, powerful ecosystem.\n\nUses: AI/ML (TensorFlow, PyTorch), Data Science (pandas, numpy), Web (Django, FastAPI), Automation. Beginners-ku perfect starting point. Start cheyyamo?`
      : `Python — clean syntax, reads almost like English, and powers AI, data science, web backends, and automation. 🐍\n\nWhy it's popular: beginner-friendly, massive ecosystem (400,000+ packages), dominant in ML/AI, great community.\n\nKurach clever aayi paranjaal — it's the Swiss Army knife of programming. Start here if you're new. 😄`
  }
  if (/javascript|typescript/.test(t)) {
    return /typescript/.test(t)
      ? `TypeScript is JavaScript with types — and once you use it, going back feels uncomfortable. It catches bugs before they run, makes large codebases maintainable, and gives your IDE superpowers. Microsoft built it; the whole modern JS ecosystem uses it. Give it a day to get used to, then you won't look back. 💪`
      : `JavaScript — the language of the web. Runs in every browser, and with Node.js on servers too. The foundation under React, Vue, Node, Electron, React Native — it's everywhere. 🌐\n\nMaster ES6+: arrow functions, destructuring, promises, async/await, modules. That's the core. Then everything else follows.`
  }
  if (/java\b/.test(t)) {
    return `Java — "Write Once, Run Anywhere" via the JVM. Object-oriented, strongly typed, massive standard library. Dominant in Android development and enterprise backends (Spring Boot). If you're aiming there — Java or Kotlin. ☕`
  }
  return `Programming languages are tools — the right one depends on what you're building.\n\nPython → AI/ML, data science, beginners\nJavaScript/TypeScript → web (front + back)\nJava/Kotlin → Android, enterprise\nSwift → iOS\nRust → systems, performance-critical\nGo → cloud services, microservices\n\nWhat are you building? I can narrow it down. 😊`
}

function r_web_basics(t) {
  if (/html/.test(t)) {
    return `HTML is the skeleton of every webpage — structure and content. Learn semantic HTML (the right tag for the right purpose: nav, main, article, section, button) — it improves accessibility and SEO significantly. Always start here before CSS or JS. 😊`
  }
  if (/tailwind/.test(t)) {
    return `Tailwind CSS — utility-first, compose styles directly in your markup with small classes (flex, p-4, text-lg, bg-amber-500). No context switching, consistent design system, excellent with React. Fast once you know the class names. 🎨`
  }
  if (/css/.test(t)) {
    return `CSS controls how HTML looks — layout, colour, typography, animation. Learn Flexbox and Grid deeply — they solve 90% of layout problems. CSS Custom Properties keep things maintainable. Modern CSS is genuinely powerful. 🎨`
  }
  return `Web development rests on three pillars: HTML (structure), CSS (appearance), JavaScript (behaviour). Master these first — everything else builds on top. 😊`
}

function r_backend(t) {
  if (/node|express/.test(t)) {
    return `Node.js — JavaScript on the server. Express.js makes building REST APIs simple and quick. Great for I/O-heavy work: APIs, real-time apps, streaming. Used by Netflix, LinkedIn, Uber. 🟢`
  }
  if (/django|flask|fastapi/.test(t)) {
    return `Python web frameworks: Django (batteries-included, great admin panel), Flask (minimal and flexible), FastAPI (modern, async, auto-generates docs, excellent performance). For new APIs: FastAPI. For admin-heavy apps: Django. 🐍`
  }
  if (/sql|database|postgresql|mongodb/.test(t)) {
    return `Databases: relational (PostgreSQL, MySQL — structured, ACID, powerful queries) vs non-relational (MongoDB, Redis — flexible schema, unstructured data). PostgreSQL is a great default for most new projects — capable, reliable, open source. 💡`
  }
  return `Backend handles server, database, and application logic. Popular stacks: Node+Express+PostgreSQL, Python+FastAPI+PostgreSQL, Java+Spring Boot. What are you building? 😊`
}

function r_ai_ml(t, isMal) {
  if (/machine learning/.test(t)) {
    return isMal
      ? `Machine Learning — data-il ninnum learn cheyyunna systems. 🤖\n\nTypes: Supervised (labelled data), Unsupervised (pattern finding), Reinforcement (reward-based).\n\nStart: Python → numpy/pandas → scikit-learn → then deep learning with PyTorch. Interesting path aanu! 😄`
      : `Machine Learning — systems that learn from data rather than explicit rules. Supervised (classification, regression), Unsupervised (clustering, dimensionality reduction), Reinforcement (reward signals). Start: Python → numpy/pandas → scikit-learn → PyTorch for deep learning. 🤖`
  }
  if (/llm|large language|gpt|generative/.test(t)) {
    return `LLMs — transformer-based models trained on massive text data to understand and generate language. They predict the next token using attention mechanisms that weigh context. Trained at scale, fine-tuned with human feedback (RLHF). The field moves remarkably fast — new capabilities emerge constantly. 🌟`
  }
  return isMal
    ? `AI — machines that reason, learn, and solve problems like humans. Subfields: ML, Deep Learning, NLP, Computer Vision, Robotics. Enthu specifically ariyaanum? 🤖`
    : `AI is a fascinating field — machines that reason, learn, and perceive. The subfields: ML (learning from data), Deep Learning (neural networks), NLP (language — my domain! 😄), Computer Vision, Robotics. Which direction interests you?`
}

function r_devops(t) {
  if (/git|github|version control/.test(t)) {
    return `Git — the foundation of modern software development. Track changes, branch safely, collaborate. Essential commands: init/clone, add/commit, push/pull, branch/merge. GitHub/GitLab add collaboration, CI/CD, issue tracking. Learn it early — it pays off forever. 💪`
  }
  if (/docker/.test(t)) {
    return `Docker — package your application and its dependencies into a portable container that runs identically everywhere. Dockerfile (recipe) → Image (built) → Container (running). Eliminates "works on my machine" forever. 🐳`
  }
  return `DevOps: Git → Docker → CI/CD → Cloud (AWS/GCP/Azure) → monitoring. Start with Git, then Docker, then explore a cloud provider. Each step builds naturally on the last. 😊`
}

function r_coding_general(t, isMal) {
  if (/how.*learn|learn.*program|learn.*code|where.*start/.test(t)) {
    return isMal
      ? `Programming phadikkan oru plan:\n\n1. Language — Python or JavaScript (beginners-ku best)\n2. Fundamentals — variables, loops, functions, OOP\n3. Data structures + algorithms\n4. Oru small project build cheyyu — real learning starts here\n5. Git phadikku — must-have\n6. Specialise — web, AI, mobile, backend\n\nDay by day consistency aanu key — marathon aanu sprint alla. Thudangamo? 🚀`
      : `How to learn programming — from someone who's been around a while: 😄\n\n1. Pick one language (Python or JavaScript for beginners — don't overthink it)\n2. Learn fundamentals deeply: variables, control flow, functions, OOP\n3. Data structures and algorithms — arrays, objects, sorting basics\n4. Build something real — tutorials teach you; building makes you\n5. Learn Git — non-negotiable\n6. Specialise in one area: web, AI, mobile, backend\n\nConsistency over intensity. 30 focused minutes beats 6 distracted hours. Start today. 🚀`
  }
  return isMal
    ? `Programming beautiful skill aanu — oru problem-il moonnu adi veykkumbol angane solve cheyyan kazhiyunna art. 😄 Enthu specifically ariyaanum — language, framework, concept?`
    : `Programming is the art of precise problem-solving — break a large challenge into small, manageable steps. Rather like three steps covering the universe, if I say so myself. 😄 What specifically would you like help with?`
}

function r_science(t) {
  if (/quantum/.test(t)) {
    return `Quantum mechanics — where the universe reveals how strange it really is. Wave-particle duality, superposition, entanglement, Heisenberg's uncertainty principle. At the quantum scale, observation changes what's observed. It underpins modern electronics, lasers, and quantum computing. Beautifully weird. 🔬`
  }
  if (/space|astronomy|planet|star|black hole|universe/.test(t)) {
    return `Space — I've covered the earth in one step, but the universe is something else entirely. 🌌\n\nObservable universe: ~93 billion light-years across. Milky Way: 200-400 billion stars. Light from our Sun: 8 minutes to reach us. Black holes: gravity so intense not even light escapes.\n\nAnd India: ISRO's Chandrayaan-3 landed near the lunar south pole in 2023 — first nation to do so. 🇮🇳 What specifically caught your curiosity?`
  }
  return `Science — humanity's most systematic attempt to understand reality. 🔬 From 37 trillion cells in the human body to 4.5 billion years of Earth's history — the facts alone are astonishing.\n\nPhysics, chemistry, biology, astronomy — which area?`
}

function r_maths(t) {
  if (/calculus/.test(t)) {
    return `Calculus — the mathematics of change. Differential calculus: rates of change (derivatives — velocity from position, acceleration from velocity). Integral calculus: accumulation (areas, volumes, totals). The Fundamental Theorem links both beautifully. Underpins physics, engineering, economics, and machine learning. 📐`
  }
  if (/probability|statistics/.test(t)) {
    return `Probability: the mathematics of uncertainty — P(A) from 0 to 1, conditional probability, Bayes' theorem, key distributions. Statistics: collecting and interpreting data — descriptive (summarise) vs inferential (draw conclusions from samples). Absolutely essential for data science and ML. 📊`
  }
  return `Mathematics — the language of the universe itself, some would say. Number theory, calculus, linear algebra, probability, geometry — each a world of its own. What are you studying or curious about? 🔢`
}

function r_history(t, isMal) {
  if (/kerala|chera|travancore/.test(t)) {
    return isMal
      ? `Kerala history — remarkable aanu! Chera dynasty spice trade (300 BCE+), Vasco da Gama 1498-il Kozhikode-il, Travancore-yude progressive governance, 1956-il modern Kerala. Ancient trade routes to modern development model — entoru journey! 🌿`
      : `Kerala's history is extraordinary — the ancient Chera dynasty traded spices with Rome and Arabia from 300 BCE. Vasco da Gama arrived at Kozhikode in 1498, changing global trade forever. The Travancore Kingdom built progressive governance and high literacy. Kerala became a unified state in 1956.\n\nFrom ancient spice coast to one of India's most developed states — quite a journey. 🌿`
  }
  if (/gandhi|independence|british/.test(t)) {
    return `India's independence movement — one of history's most remarkable stories. Gandhi's non-violent Satyagraha (Salt March, Quit India), Subhas Chandra Bose's INA, intellectual leaders like Nehru, Ambedkar, Tilak. 15 August 1947 — the birth of the world's largest democracy. 🇮🇳`
  }
  return `History is how we understand where we came from — and I've been around for some of it! 😄 Agricultural revolution, Silk Road, Renaissance, Industrial Revolution, 20th century's upheavals — each era reshaped everything that followed.\n\nAny specific period or region you'd like to explore?`
}

function r_entertainment(t, isMal) {
  if (/mohanlal|mammootty|fahadh|tovino|dulquer|prithviraj|mollywood|malayalam movie/.test(t)) {
    return isMal
      ? `Malayalam cinema — innu world-class aanu, seriously! 🎬\n\nLalettan um Mammookka um — 40+ years, incredible range. New generation: Fahadh (Kumbalangi Nights, Joji), Tovino (Minnal Murali), Dulquer, Prithviraj.\n\nRecent hits: Manjummel Boys, Bramayugam, Premalu — oru golden era thanne ithanu! 🌟`
      : `Malayalam cinema is genuinely having its finest moment. 🎬\n\nMohanlal and Mammootty — two of Indian cinema's greatest actors, spanning four decades. Fahadh Faasil, Tovino Thomas, Dulquer Salmaan, Prithviraj — internationally recognised.\n\nManjummel Boys, Bramayugam, Premalu — recent Malayalam cinema competes with the best anywhere. What would you like to discuss?`
  }
  return isMal
    ? `Movies, music, entertainment — enthanu? Malayalam, Bollywood, Hollywood, Korean cinema?\n\nRecent best: Manjummel Boys, Oppenheimer, Past Lives... parayu, discuss cheyyam! 🎬`
    : `Entertainment is wonderful territory! Malayalam cinema is my personal highlight right now — but I'm happy to discuss any genre or industry. What are you watching or looking for recommendations on? 🎬`
}

function r_career(t, isMal) {
  if (/portfolio/.test(t)) {
    return isMal
      ? `Portfolio tips — njan kanda best practices:\n\n1. Clean design — content aanu hero, animations alla\n2. 3-5 real projects — GitHub links, live demos\n3. Clear About — you, your skills, contact\n4. Honest skills section\n5. Mobile responsive\n\nReact + Vite (ningal already use cheyyunnu! 😄) + Vercel/Netlify — free um fast um. Nalla projects = nalla portfolio. 🚀`
      : `Building a portfolio that works:\n\n1. Clean, content-focused design — let the work speak\n2. 3-5 quality projects with GitHub links and live demos (not tutorials — real projects)\n3. Clear About section — who you are, what you do, how to contact you\n4. Honest skills list — depth beats breadth\n5. Mobile responsive always\n\nReact + Vite, deployed on Vercel — free and fast. Quality beats quantity every time. 🚀`
  }
  if (/interview/.test(t)) {
    return `Interview preparation:\n\nTechnical: DSA (LeetCode — Easy first, then Medium), system design for senior roles, language/framework specifics for your target.\n\nBehavioural: STAR method (Situation, Task, Action, Result), 5-6 good stories ready, genuine company research.\n\nMindset: it's a two-way conversation. You're assessing them too. 😊`
  }
  return isMal
    ? `Career path-il help cheyyam! Skills + real projects + consistency = good career. Certificates than thallu alla, what you've built aanu speak cheyyunnathu. TinkerHub pole communities join cheyyu — networking matters. 🚀`
    : `Career advice: build things, go deep in one area, network genuinely, learn in public. Shipped projects speak louder than certificates. Consistency beats sprints. What stage are you at? 😊`
}

function r_writing(isMal) {
  return isMal
    ? `Writing improve cheyyaan: oru idea, oru paragraph. Active voice. Read widely. First draft = messy dump, editing = separate stage. Simple words win over complex vocabulary. Enthu type writing? Essay, email, blog? 😊`
    : `Good writing is clear thinking made visible. One idea per paragraph. Active voice over passive. Vary sentence length — short sentences create rhythm. First drafts are supposed to be bad; editing is where writing happens.\n\nRead your work aloud — you'll instantly hear the problems. What are you writing? 😊`
}

function r_health(isMal) {
  return isMal
    ? `Health basics — simple but powerful:\n\n• Sleep 7-9 hours (everything flows from here)\n• 2.5L water daily\n• 30 min walk — gym not mandatory\n• 10 min mindfulness\n• Ayurveda-il interested aano? Kerala-yude traditional wisdom amazing aanu! 🌿`
    : `The fundamentals that genuinely matter: sleep 7-9 hours (most important), stay hydrated, move daily (30 min walking), manage stress, eat real food.\n\nAyurveda — Kerala's ancient health tradition — has been saying these things for 5,000 years, and modern science keeps confirming them. 🌿\n\nFor anything specific or medical, please consult a healthcare professional.`
}

function r_travel(t, isMal) {
  if (/kerala|backwater|munnar|wayanad|alleppey|alappuzha|kochi|thrissur/.test(t)) {
    return isMal
      ? `Kerala travel — enthu parayaanam! 🌴\n\nMust: Alappuzha houseboat, Munnar tea gardens, Wayanad forests, Varkala/Kovalam beaches, Thrissur Pooram, Fort Kochi colonial art scene.\n\nBest time: October-March. Monsoon beautiful aanu — but travel trickier. Which place interest cheyyunnu? 😊`
      : `Kerala — I might be biased, but it's genuinely one of India's most rewarding destinations. 🌴\n\nAlleppey backwaters (houseboat stays), Munnar's tea gardens, Wayanad's forests, Thrissur for culture and Pooram, Fort Kochi for history and art, Varkala's cliff beaches.\n\nBest season: October to March. Where are you thinking of going? 😊`
  }
  return `Travel opens perspective — each place teaches something new. 😊 Research the season, mix famous spots with lesser-known ones, travel slowly (3 days in one place beats 1 day each in three), learn a few local words.\n\nWhere are you thinking of going? 😊`
}

function r_finance(isMal) {
  return isMal
    ? `Personal finance basics: earn more than spend, emergency fund (3-6 months expenses), invest early (compound interest time-dependent), SIP in index funds, avoid high-interest debt.\n\nSpecific investment decisions-ku oru qualified advisor-inte advice valuable aanu! 😊`
    : `Personal finance: spend less than you earn, build an emergency fund (3-6 months expenses), invest early (compounding rewards time above all else), index funds/SIPs are simple and effective, avoid lifestyle inflation.\n\nFor specific investment decisions, please consult a qualified financial advisor. I can explain concepts clearly, but not advise on your specific situation. 😊`
}

function r_tinkerhub(isMal) {
  return isMal
    ? `TinkerHub Toc H Kochi — ente creators! 😄 Toc H Institute of Science and Technology-yile oru remarkable tech community. Hackathons, workshops, open-source, peer learning — real-world skills develop cheyyaanulla space. Adipoli people aanu avaru! 🌟`
    : `TinkerHub Toc H Kochi — the community that built me, and I say that with genuine appreciation! 😄\n\nBased at Toc H Institute of Science and Technology, Kochi — hackathons, workshops, open-source projects, peer learning. The kind of community that creates real builders, not just certificate collectors. Proud to be their creation. 🌟`
}

function r_unknown(t, isMal) {
  return pick([
    isMal
      ? `Hmm, aa chodyathinu sheriyaaya utharam tharaan kurach context vendum. Kurach koodutal paranjaal sahaayikaamo? 😊`
      : `That's an interesting one — I want to give you a proper answer, not a guess. Could you give me a bit more context or rephrase? 😊`,
    isMal
      ? `Njan manassilaayi, pakshe ithinu best answer tharaan ningalude question-nte full context ariyanam. Parayumo? 😊`
      : `I heard you — but to answer well, I need a little more to work with. What exactly would you like to know? 😊`,
    `Mm — tell me more. I'd rather ask than guess and get it wrong. 😊`,
  ])
}

// ── Router ────────────────────────────────────────────────────────

function buildLocalReply(userMessage, history) {
  const t      = userMessage.toLowerCase()
  const isMal  = isMalayalam(t)
  const topic  = classify(t)

  switch (topic) {
    case 'identity':             return r_identity()
    case 'greeting':             return r_greeting(t, isMal, history)
    case 'farewell':             return r_farewell(isMal)
    case 'name_intro':           return r_name_intro(t, isMal)
    case 'name_recall':          return r_name_recall(t, isMal, history)
    case 'joke':                 return r_joke()
    case 'help':                 return r_help(isMal)
    case 'onam':                 return r_onam(t, isMal)
    case 'mahabali_story':       return r_mahabali_story(t, isMal)
    case 'about_vamanan':        return r_about_vamanan()
    case 'kerala':               return r_kerala(isMal)
    case 'india':                return r_india()
    case 'food':                 return r_food(isMal)
    case 'web_framework':        return r_web_framework(t, isMal)
    case 'programming_language': return r_programming_language(t, isMal)
    case 'web_basics':           return r_web_basics(t)
    case 'backend':              return r_backend(t)
    case 'ai_ml':                return r_ai_ml(t, isMal)
    case 'devops':               return r_devops(t)
    case 'coding_general':       return r_coding_general(t, isMal)
    case 'science':              return r_science(t)
    case 'maths':                return r_maths(t)
    case 'history':              return r_history(t, isMal)
    case 'entertainment':        return r_entertainment(t, isMal)
    case 'career':               return r_career(t, isMal)
    case 'writing':              return r_writing(isMal)
    case 'health':               return r_health(isMal)
    case 'travel':               return r_travel(t, isMal)
    case 'finance':              return r_finance(isMal)
    case 'tinkerhub':            return r_tinkerhub(isMal)
    default:                     return r_unknown(t, isMal)
  }
}

// ─────────────────────────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────────────────────────

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Get a Vamanan response for a user message.
 *
 * @param {string} userMessage   The user's latest message
 * @param {Array}  history       Full conversation history [{id, role, text, timestamp}]
 * @returns {Promise<string>}    Vamanan's reply
 */
export async function getVamananResponse(userMessage, history = []) {
  // 1. Try Gemini API (uses the deep Vamanan persona prompt)
  const aiReply = await tryGeminiApi(userMessage, history)
  if (aiReply) return aiReply

  // 2. Fall back to local in-character engine
  await delay(450 + Math.random() * 600)
  return buildLocalReply(userMessage, history)
}

/**
 * Initial messages shown when the chat loads.
 * These are excluded from history sent to the API.
 */
export const INITIAL_MESSAGES = [
  {
    id:        'init-user',
    role:      'user',
    text:      'Vamanan, Onathine kurich parayamo....',
    timestamp: new Date(),
  },
  {
    id:        'init-bot',
    role:      'bot',
    text:      'Onam! Ee vishayam parayumbol ente manasskku oru special feeling aanu — obviously. 😄\n\nOnam is Kerala\'s most beloved festival — ten days celebrating the homecoming of King Mahabali, the great ruler whose reign was so perfect that everyone was equal, no one lied, and abundance was everywhere.\n\nPookalam mornings, the grand Onam Sadhya on banana leaf, Vallam Kali on the backwaters, Pulikali at Thrissur, new kasavu clothes, the warmth of family gathered — ithellam chertha aanu Onam.\n\nAnd yes, I — Vamanan — am the reason Mahabali visits every year. It\'s a complicated relationship, but a loving one. 😊\n\nAsk me anything — about Onam, Kerala, or anything else on your mind!',
    timestamp: new Date(),
  },
]
