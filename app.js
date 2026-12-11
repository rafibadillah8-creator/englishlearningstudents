// Bilingual AI English & IELTS Platform — Frontend Controller
// Zero-dependency Vanilla JS + Dual-Language Web Speech API + Firebase Firestore

// ---------------------------------------------------------------------------
// 1. FIREBASE WEB CONFIG
// ---------------------------------------------------------------------------
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCgpEnHj7Qj0JJIELdzwoNyDLUXvPuwGU",
  authDomain: "english-learning-student-a48f0.firebaseapp.com",
  projectId: "english-learning-student-a48f0",
  storageBucket: "english-learning-student-a48f0.firebasestorage.app",
  messagingSenderId: "87824250476",
  appId: "1:87824250476:web:56f219e155364e51c00a49"
};

let db = null;
let firebaseAuth = null;
if (
  typeof firebase !== "undefined" &&
  FIREBASE_CONFIG.apiKey &&
  FIREBASE_CONFIG.authDomain &&
  FIREBASE_CONFIG.projectId &&
  FIREBASE_CONFIG.appId
) {
  try {
    firebase.initializeApp(FIREBASE_CONFIG);
    db = firebase.firestore();
    firebaseAuth = firebase.auth();
  } catch (e) {
    console.warn("Firebase init skipped:", e);
  }
}

// ---------------------------------------------------------------------------
// 2. BILINGUAL UI DICTIONARY (ID / EN)
// ---------------------------------------------------------------------------
const I18N = {
  id: {
    subtitle: "Platform Belajar Bahasa Inggris & IELTS Bilingual",
    tabTutor: "AI Tutor Liam",
    tabLessons: "Lessons & Roleplay",
    tabVerbs: "V1-V2-V3 Lab",
    tabIelts: "IELTS Prep Zone",
    tabTryout: "Ranked Tryout",
    exitRoleplay: "Keluar Roleplay",
    resetSession: "Reset Kesalahan",
    chatPlaceholder: "Ketik bahasa Inggris atau Indonesia di sini...",
    sendBtn: "Kirim",
    lessonsTitle: "Pelajaran & Simulasi Percakapan AI",
    lessonsDesc: "Pilih skenario dunia nyata, pelajari kosakata & petunjuk Bahasa Indonesia, lalu mulai misi roleplay bersama Liam.",
    verbsTitle: "Lab Kata Kerja V1 – V2 – V3 & Past Tense",
    verbsDesc: "Pahami kapan memakai Base (V1), Past Simple (V2), dan Past Participle (V3) serta uji kalimatmu langsung.",
    guideV1: "Dipakai untuk fakta umum, kebiasaan (Present Simple), atau setelah 'to' & modal (can, will, must). Contoh: I write every day.",
    guideV2: "Dipakai untuk kejadian yang SUDAH SELESAI di masa lampau dengan waktu jelas (yesterday, last week, in 2020). Contoh: I wrote a book yesterday.",
    guideV3: "Dipakai setelah have/has/had (Present/Past Perfect) dan kalimat pasif (is/was + V3). Contoh: She has written three essays.",
    verbCheckerTitle: "Cek Kalimat Past Tense dengan Liam",
    verbCheckPlaceholder: "Contoh: Yesterday I have go to Jakarta / She writed an email...",
    checkBtn: "Periksa",
    verbSearchPlaceholder: "Cari kata kerja (misal: write, pergi, makan)...",
    filterAll: "Semua",
    colType: "Tipe",
    colMeaning: "Arti (ID)",
    colExample: "Contoh",
    ieltsTitle: "Zona Persiapan IELTS",
    ieltsDesc: "Latih Speaking Simulator, Writing Grader (Band 1.0–9.0), dan Reading Mini-Drills.",
    selectPart: "Pilih Bagian:",
    newPromptBtn: "Pertanyaan Baru",
    speakingPlaceholder: "Ucapkan atau ketik jawabanmu dalam bahasa Inggris...",
    submitAnswer: "Kirim Jawaban",
    writingTaskLabel: "Prompt Esai Task 2:",
    writingPlaceholder: "Tulis esaimu di sini (minimal 50 kata untuk penilaian akurat)...",
    gradeEssayBtn: "Nilai Esai (Band 1.0–9.0)",
    nextPassageBtn: "Ganti Bacaan",
    checkReadingBtn: "Cek Jawaban Reading",
    tryoutTitle: "Ranked Tryout Anti-Repeat",
    tryoutDesc: "10 soal baru yang dibuat Gemini + Groq jika keduanya dikonfigurasi (jawaban dinilai aman di server). Kumpulkan RP untuk naik dari Bronze ke Diamond!",
    usernameLabel: "Nama Pemain:",
    startTryoutBtn: "Mulai Ranked Tryout (10 Soal)",
    submitTryoutBtn: "Kirim & Nilai di Server",
    leaderboardTitle: "Top 10 Global Leaderboard",
    leaderboardLocalMode: "Mode lokal · perlu login",
    leaderboardEmpty: "Belum ada skor. Masuk untuk menjadi yang pertama.",
    authTitle: "Masuk / Daftar",
    authSignIn: "Masuk",
    authRegister: "Daftar dengan email",
    authGoogle: "Lanjutkan dengan Google",
    authEmail: "Email",
    authPassword: "Kata sandi",
    authOrEmail: "atau gunakan email",
    authCreateAccount: "Belum punya akun? Daftar",
    authHaveAccount: "Sudah punya akun? Masuk",
    authSignOut: "Keluar",
    authFirebaseMissing: "Firebase belum dikonfigurasi. Isi konfigurasi Firebase Web di app.js, lalu aktifkan Google dan Email/Password di Firebase Console."
  },
  en: {
    subtitle: "Bilingual AI English & IELTS Learning Platform",
    tabTutor: "AI Tutor Liam",
    tabLessons: "Lessons & Roleplay",
    tabVerbs: "V1-V2-V3 Lab",
    tabIelts: "IELTS Prep Zone",
    tabTryout: "Ranked Tryout",
    exitRoleplay: "Exit Roleplay",
    resetSession: "Reset Mistakes",
    chatPlaceholder: "Type in English or Indonesian here...",
    sendBtn: "Send",
    lessonsTitle: "Lessons & AI Voice Roleplay",
    lessonsDesc: "Pick a real-world scenario, review vocabulary & Indonesian hints, and start a live roleplay mission with Liam.",
    verbsTitle: "V1 – V2 – V3 & Past Tense Lab",
    verbsDesc: "Learn when to use Base (V1), Past Simple (V2), and Past Participle (V3) and test your own sentences.",
    guideV1: "Used for general facts, habits (Present Simple), or after 'to' & modals (can, will, must). Example: I write every day.",
    guideV2: "Used for COMPLETED past actions with a specific past time (yesterday, last week, in 2020). Example: I wrote a book yesterday.",
    guideV3: "Used after have/has/had (Present/Past Perfect) and in passive voice (is/was + V3). Example: She has written three essays.",
    verbCheckerTitle: "Check Past Tense Sentence with Liam",
    verbCheckPlaceholder: "e.g. Yesterday I have go to Jakarta / She writed an email...",
    checkBtn: "Check",
    verbSearchPlaceholder: "Search verbs (e.g. write, pergi, makan)...",
    filterAll: "All",
    colType: "Type",
    colMeaning: "Meaning (ID)",
    colExample: "Example",
    ieltsTitle: "IELTS Prep Zone",
    ieltsDesc: "Practice the Speaking Simulator, Writing Grader (Band 1.0–9.0), and Reading Mini-Drills.",
    selectPart: "Select Part:",
    newPromptBtn: "New Question",
    speakingPlaceholder: "Speak or type your answer in English...",
    submitAnswer: "Submit Answer",
    writingTaskLabel: "Task 2 Essay Prompt:",
    writingPlaceholder: "Write your essay here (at least 50 words for accurate grading)...",
    gradeEssayBtn: "Grade Essay (Band 1.0–9.0)",
    nextPassageBtn: "Switch Passage",
    checkReadingBtn: "Check Reading Answers",
    tryoutTitle: "Anti-Repeat Ranked Tryout",
    tryoutDesc: "10 fresh questions generated by Gemini + Groq when both are configured (answers are graded securely on the server). Earn RP from Bronze to Diamond!",
    usernameLabel: "Player Name:",
    startTryoutBtn: "Start Ranked Tryout (10 Questions)",
    submitTryoutBtn: "Submit & Grade on Server",
    leaderboardTitle: "Top 10 Global Leaderboard",
    leaderboardLocalMode: "Local mode · sign-in required",
    leaderboardEmpty: "No scores yet. Sign in to be the first.",
    authTitle: "Sign in / Register",
    authSignIn: "Sign in",
    authRegister: "Register with email",
    authGoogle: "Continue with Google",
    authEmail: "Email",
    authPassword: "Password",
    authOrEmail: "or use email",
    authCreateAccount: "New here? Create an account",
    authHaveAccount: "Already have an account? Sign in",
    authSignOut: "Sign out",
    authFirebaseMissing: "Firebase isn't configured. Add the Firebase web config in app.js, then enable Google and Email/Password sign-in in Firebase Console."
  }
};

// ---------------------------------------------------------------------------
// 3. GLOBAL STATE
// ---------------------------------------------------------------------------
const state = {
  ui_language: "id",
  mistake_count: 0,
  active_mood: "chill",  // chill | angry | sarcastic
  ai_provider: "auto",
  provider_catalog: [],
  available_providers: [],
  voice_provider: "auto",
  voice_provider_catalog: [],
  available_voice_providers: [],
  auth_user: null,
  auth_mode: "login",
  pending_leaderboard_score: null,
  recent_messages: [],
  chat_request_in_progress: false,
  chat_retry_message: null,
  chat_history: [],
  auto_speak: true,
  roleplay: null, // { id, title, mission, role }
  verbs: [],
  verb_filter: "all",
  tryout_token: null,
  tryout_timer_id: null,
  tryout_seconds_left: 300,
  tryout_questions: [],
  tryout_models_used: [],
  tryout_answers: [],
  tryout_current_index: 0,
  reading_index: 0,
  tryout_streak: 0,
  tryout_best_streak: 0,
  tryout_total_rp: 0
};

// ---------------------------------------------------------------------------
// 4. ANTI-SPAM & MOOD HELPERS
// ---------------------------------------------------------------------------
function normalizeText(str) {
  return String(str || "").toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

function similarityRatio(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const bigrams = (s) => {
    const set = new Set();
    for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
    return set;
  };
  const setA = bigrams(a);
  const setB = bigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach((bg) => { if (setB.has(bg)) intersection++; });
  return (2 * intersection) / (setA.size + setB.size);
}

function checkIsSpam(message) {
  const norm = normalizeText(message);
  if (!norm) return false;
  return state.recent_messages.some((prev) => similarityRatio(norm, prev) >= 0.85);
}

function recordRecentMessage(message) {
  const norm = normalizeText(message);
  if (!norm) return;
  state.recent_messages.push(norm);
  if (state.recent_messages.length > 3) state.recent_messages.shift();
}

function getTutorProfile() {
  const availableVoiceIds = state.available_voice_providers.map((provider) => provider.id);
  const activeVoiceProvider = state.voice_provider === "auto"
    ? (availableVoiceIds.includes("elevenlabs")
      ? "elevenlabs"
      : (availableVoiceIds.includes("cartesia") ? "cartesia" : "browser"))
    : state.voice_provider;

  if (activeVoiceProvider === "cartesia") {
    return { id: "milo", name: "Milo", avatar: "milo-avatar.svg" };
  }
  return { id: "liam", name: "Liam", avatar: "liam-avatar.svg" };
}

function tutorNamedText(text, tutorName = getTutorProfile().name) {
  return String(text || "").replace(/\bLiam\b/g, tutorName);
}

function renderTutorIdentity() {
  const profile = getTutorProfile();
  const nameElement = document.getElementById("tutor-name");
  const avatarElement = document.getElementById("tutor-avatar");
  if (nameElement) nameElement.textContent = profile.name;
  if (avatarElement && avatarElement.dataset.profile !== profile.id) {
    avatarElement.textContent = "";
    const image = document.createElement("img");
    image.src = profile.avatar;
    image.alt = "";
    image.draggable = false;
    avatarElement.appendChild(image);
    avatarElement.dataset.profile = profile.id;
  }
  if (avatarElement) avatarElement.setAttribute("aria-label", `${profile.name} avatar`);
  document.title = `${profile.name} AI — Bilingual English & IELTS Platform`;

  const tutorTab = document.querySelector('[data-i18n="tabTutor"]');
  if (tutorTab) {
    tutorTab.textContent = tutorNamedText(I18N[state.ui_language].tabTutor, profile.name);
  }
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const value = I18N[state.ui_language][element.getAttribute("data-i18n")];
    if (value && /\bLiam\b/.test(value)) element.textContent = tutorNamedText(value, profile.name);
  });

  const moodPill = document.getElementById("mood-pill");
  if (moodPill) {
    moodPill.title = state.ui_language === "id"
      ? `Nada ${profile.name} berubah mengikuti percakapan`
      : `${profile.name}'s tone adapts to the conversation`;
  }

  document.querySelectorAll(".msg-ai-header").forEach((header) => {
    const mood = header.dataset.mood || "chill";
    const moodLabel = {
      chill: state.ui_language === "id" ? "Ramah" : "Friendly",
      angry: state.ui_language === "id" ? "Kesal" : "Annoyed",
      sarcastic: state.ui_language === "id" ? "Menyindir" : "Teasing"
    }[mood] || (state.ui_language === "id" ? "Ramah" : "Friendly");
    const modelProvider = header.dataset.modelProvider;
    header.textContent = `${profile.name} • ${moodLabel}${modelProvider ? ` • ${modelProvider}` : ""}`;
  });

  document.querySelectorAll(".welcome-message-en").forEach((element) => {
    element.textContent = `Hey there! I'm ${profile.name}, your bilingual English & IELTS tutor. Say anything in English or Indonesian—let's practice!`;
  });
  document.querySelectorAll(".welcome-message-id").forEach((element) => {
    element.textContent = `ID · Halo! Aku ${profile.name}, tutor bahasa Inggris & IELTS bilingual kamu. Ketik apa saja dalam bahasa Inggris atau Indonesia—yuk latihan!`;
  });
}

function updateMoodUI(mood) {
  state.active_mood = mood;
  document.body.setAttribute("data-mood", mood);

  const emojiMap = { chill: "😄", angry: "😤", sarcastic: "🙄" };
  const labelMap = {
    chill: state.ui_language === "id" ? "Ramah" : "Friendly",
    angry: state.ui_language === "id" ? "Kesal" : "Annoyed",
    sarcastic: state.ui_language === "id" ? "Menyindir" : "Teasing"
  };

  document.getElementById("mood-emoji").textContent = emojiMap[mood] || "";
  document.getElementById("mood-label").textContent = labelMap[mood] || "Friendly";
  document.getElementById("mood-pill").title = state.ui_language === "id"
    ? `Nada ${getTutorProfile().name} berubah mengikuti percakapan`
    : `${getTutorProfile().name}'s tone adapts to the conversation`;
}

// ---------------------------------------------------------------------------
// 5. DUAL-LANGUAGE WEB SPEECH API (en-US & id-ID) — NATURAL VOICE SELECTION
// ---------------------------------------------------------------------------
let cachedVoices = [];
if ("speechSynthesis" in window) {
  const refreshVoices = () => { cachedVoices = window.speechSynthesis.getVoices(); };
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

function cleanSpeechText(text) {
  return String(text || "")
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function pickBestVoice(lang) {
  const voices = cachedVoices.length ? cachedVoices : window.speechSynthesis.getVoices();
  if (lang.startsWith("en")) {
    return (
      voices.find((v) => v.name.includes("Aria Online (Natural)")) ||
      voices.find((v) => v.name.includes("Guy Online (Natural)")) ||
      voices.find((v) => v.name.includes("Google US English")) ||
      voices.find((v) => v.lang === "en-US") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("en"))
    );
  }
  return (
    voices.find((v) => v.name.includes("Gadis Online (Natural)")) ||
    voices.find((v) => v.name.includes("Google Bahasa Indonesia")) ||
    voices.find((v) => v.lang === "id-ID") ||
    voices.find((v) => v.lang.toLowerCase().startsWith("id"))
  );
}

let activeAudio = null;
let activeAudioUrl = null;

function speakWithBrowserFallback(cleaned, lang = "en-US") {
  if (!("speechSynthesis" in window) || !cleaned) return;
  window.speechSynthesis.cancel();
  const best = pickBestVoice(lang);
  const chunks = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];

  chunks.forEach((chunk) => {
    const part = chunk.trim();
    if (!part) return;
    const utter = new SpeechSynthesisUtterance(part);
    utter.lang = lang;
    utter.rate = 1.05;
    utter.pitch = 1.05;
    if (best) utter.voice = best;
    window.speechSynthesis.speak(utter);
  });
}

async function speakText(text, lang = "en-US") {
  const cleaned = cleanSpeechText(text);
  if (!cleaned) return;

  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();

  const availableVoiceIds = state.available_voice_providers.map((provider) => provider.id);
  const providerToUse = state.voice_provider === "auto"
    ? (availableVoiceIds.includes("elevenlabs")
      ? "elevenlabs"
      : (availableVoiceIds.includes("cartesia") ? "cartesia" : "browser"))
    : state.voice_provider;
  if (providerToUse === "browser") {
    speakWithBrowserFallback(cleaned, lang);
    return;
  }

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: providerToUse, text: cleaned, lang })
    });
    if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
    const blob = await res.blob();
    activeAudioUrl = URL.createObjectURL(blob);
    activeAudio = new Audio(activeAudioUrl);
    await activeAudio.play();
  } catch (err) {
    console.warn(`${providerToUse} TTS unavailable, using browser voice:`, err.message);
    speakWithBrowserFallback(cleaned, lang);
  }
}

function attachSpeechRecognition(buttonEl, inputEl, getLangFn) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    buttonEl.title = "Speech Recognition not supported in this browser";
    buttonEl.disabled = true;
    return;
  }

  let recognition = null;
  let isListening = false;

  buttonEl.addEventListener("click", () => {
    if (isListening && recognition) {
      recognition.stop();
      return;
    }
    recognition = new SpeechRec();
    recognition.lang = getLangFn();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isListening = true;
      buttonEl.classList.add("listening");
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        inputEl.value = inputEl.value ? `${inputEl.value} ${transcript}` : transcript;
      }
    };
    recognition.onerror = () => {
      isListening = false;
      buttonEl.classList.remove("listening");
    };
    recognition.onend = () => {
      isListening = false;
      buttonEl.classList.remove("listening");
    };
    recognition.start();
  });
}

// ---------------------------------------------------------------------------
// 6. SAFE DOM RENDERING FOR CHAT BUBBLES (XSS PROTECTED)
// ---------------------------------------------------------------------------
function appendUserBubble(text) {
  const box = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "msg msg-user";
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function appendAiBubble(data) {
  const box = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "msg msg-ai";

  const header = document.createElement("div");
  header.className = "msg-ai-header";
  const moodLabel = {
    chill: state.ui_language === "id" ? "Ramah" : "Friendly",
    angry: state.ui_language === "id" ? "Kesal" : "Annoyed",
    sarcastic: state.ui_language === "id" ? "Menyindir" : "Teasing"
  }[data.current_mood] || (state.ui_language === "id" ? "Ramah" : "Friendly");
  const providerLabels = { gemini: "Gemini", groq: "Groq", openai: "OpenAI" };
  const providerLabel = providerLabels[data.provider];
  header.dataset.mood = data.current_mood || "chill";
  header.dataset.modelProvider = providerLabel || "";
  header.textContent = `${getTutorProfile().name} • ${moodLabel}${providerLabel ? ` • ${providerLabel}` : ""}`;
  div.appendChild(header);

  const engP = document.createElement("p");
  engP.textContent = noEmoji(data.english_reply || "");
  if (data.isWelcome) engP.classList.add("welcome-message-en");
  div.appendChild(engP);

  // Collapsible Indonesian Translation & Grammar Breakdown
  const indoBox = document.createElement("div");
  indoBox.className = "indo-box";
  indoBox.hidden = true;

  const indoText = document.createElement("p");
  indoText.textContent = `ID · ${noEmoji(data.indo_translation || "")}`;
  if (data.isWelcome) indoText.classList.add("welcome-message-id");
  indoBox.appendChild(indoText);

  if (data.grammar_tip_id) {
    const tipP = document.createElement("p");
    tipP.className = "tip-text";
    tipP.textContent = noEmoji(data.grammar_tip_id);
    indoBox.appendChild(tipP);
  }
  div.appendChild(indoBox);

  // Action buttons
  const actions = document.createElement("div");
  actions.className = "msg-actions";

  const btnTranslate = document.createElement("button");
  btnTranslate.type = "button";
  btnTranslate.className = "mini-btn";
  btnTranslate.textContent = "Artikan / Explain in Indo";
  btnTranslate.addEventListener("click", () => {
    indoBox.hidden = !indoBox.hidden;
  });

  const btnSpeakEn = document.createElement("button");
  btnSpeakEn.type = "button";
  btnSpeakEn.className = "mini-btn";
  btnSpeakEn.textContent = "Listen (EN)";
  btnSpeakEn.addEventListener("click", () => speakText(data.english_reply, "en-US"));

  const btnSpeakId = document.createElement("button");
  btnSpeakId.type = "button";
  btnSpeakId.className = "mini-btn";
  btnSpeakId.textContent = "Dengarkan (ID)";
  btnSpeakId.addEventListener("click", () => {
    indoBox.hidden = false;
    speakText(`${data.indo_translation || ""}. ${data.grammar_tip_id || ""}`, "id-ID");
  });

  actions.append(btnTranslate, btnSpeakEn, btnSpeakId);
  div.appendChild(actions);

  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

// ---------------------------------------------------------------------------
// 7. API CALLS (/api/chat.js & /api/tryout.js)
// ---------------------------------------------------------------------------
function renderChatProviderOptions() {
  const button = document.getElementById("chat-model-button");
  const buttonLabel = document.getElementById("chat-model-button-label");
  const menu = document.getElementById("chat-model-menu");
  if (!button || !buttonLabel || !menu) return;

  if (!state.available_providers.some((provider) => provider.id === state.ai_provider)) {
    state.ai_provider = "auto";
  }

  const isIndonesian = state.ui_language === "id";
  const autoLabel = isIndonesian ? "Otomatis" : "Auto";
  const selectedProvider = state.available_providers.find((provider) => provider.id === state.ai_provider);
  const selectedLabel = selectedProvider ? selectedProvider.label : autoLabel;
  const modelLabel = isIndonesian ? "Model AI" : "AI model";
  buttonLabel.textContent = `${modelLabel} · ${selectedLabel}`;
  button.setAttribute("aria-label", `${modelLabel}: ${selectedLabel}`);
  button.title = `${modelLabel}: ${selectedLabel}`;
  menu.setAttribute("aria-label", isIndonesian ? "Pilih model AI" : "Choose an AI model");
  menu.textContent = "";

  const addMenuOption = (providerId, label, available = true, title = "") => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "chat-model-option";
    option.role = "menuitemradio";
    option.dataset.provider = providerId;
    option.disabled = !available;
    option.setAttribute("aria-checked", String(state.ai_provider === providerId));
    if (title) option.title = title;

    const text = document.createElement("span");
    text.textContent = label;
    const check = document.createElement("span");
    check.className = "chat-model-check";
    check.textContent = state.ai_provider === providerId ? "✓" : "";
    option.append(text, check);
    menu.appendChild(option);
  };

  addMenuOption(
    "auto",
    isIndonesian ? "Otomatis · cadangan" : "Auto · failover"
  );
  state.provider_catalog.forEach((provider) => {
    const label = provider.available
      ? provider.label
      : `${provider.label} · ${isIndonesian ? "perlu key" : "key needed"}`;
    const title = provider.available
      ? ""
      : (isIndonesian
        ? "Tambahkan key provider ini di konfigurasi server untuk mengaktifkan"
        : "Add this provider's key in server settings to enable");
    addMenuOption(provider.id, label, provider.available, title);
  });
}

async function loadChatProviders() {
  if (!document.getElementById("chat-model-menu")) return;

  try {
    const res = await fetch("/api/chat", { method: "GET", cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load AI providers");

    state.provider_catalog = Array.isArray(data.providers) ? data.providers : [];
    state.available_providers = state.provider_catalog.filter((provider) => provider.available);

    let savedProvider = "auto";
    try {
      savedProvider = localStorage.getItem("chat_provider") || "auto";
    } catch (err) {
      console.warn("Could not read saved AI provider:", err.message);
    }

    state.ai_provider = savedProvider === "auto" ||
      state.available_providers.some((provider) => provider.id === savedProvider)
      ? savedProvider
      : "auto";
    renderChatProviderOptions();
  } catch (err) {
    console.warn("Could not load AI providers:", err.message);
    state.provider_catalog = [];
    state.available_providers = [];
    state.ai_provider = "auto";
    renderChatProviderOptions();
  }
}

function isVoiceProviderAvailable(provider) {
  return Boolean(provider.available) &&
    (provider.id !== "browser" || "speechSynthesis" in window);
}

function renderVoiceProviderOptions() {
  const button = document.getElementById("chat-voice-button");
  const buttonLabel = document.getElementById("chat-voice-button-label");
  const menu = document.getElementById("chat-voice-menu");
  if (!button || !buttonLabel || !menu) return;

  const isIndonesian = state.ui_language === "id";
  const availableVoiceIds = state.voice_provider_catalog
    .filter(isVoiceProviderAvailable)
    .map((provider) => provider.id);
  if (state.voice_provider !== "auto" && !availableVoiceIds.includes(state.voice_provider)) {
    state.voice_provider = "auto";
  }

  const elevenLabsAvailable = availableVoiceIds.includes("elevenlabs");
  const cartesiaAvailable = availableVoiceIds.includes("cartesia");
  const autoProviderLabel = elevenLabsAvailable
    ? "ElevenLabs"
    : (cartesiaAvailable ? "Cartesia" : (isIndonesian ? "suara perangkat" : "browser voice"));
  const autoLabel = isIndonesian
    ? `Otomatis · ${autoProviderLabel}`
    : `Auto · ${autoProviderLabel}`;
  const providerLabel = (provider) => provider.id === "browser"
    ? (isIndonesian ? "Suara perangkat" : "Browser voice")
    : provider.label;
  const selectedProvider = state.voice_provider_catalog.find((provider) => provider.id === state.voice_provider);
  const selectedLabel = state.voice_provider === "auto"
    ? autoLabel
    : (selectedProvider ? providerLabel(selectedProvider) : autoLabel);
  const voiceLabel = isIndonesian ? "Voice AI" : "AI voice";
  buttonLabel.textContent = `${voiceLabel} · ${selectedLabel}`;
  button.setAttribute("aria-label", `${voiceLabel}: ${selectedLabel}`);
  button.title = `${voiceLabel}: ${selectedLabel}`;
  menu.setAttribute("aria-label", isIndonesian ? "Pilih sumber Voice AI" : "Choose a voice provider");
  menu.textContent = "";

  const addMenuOption = (providerId, label, available = true) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "chat-model-option";
    option.role = "menuitemradio";
    option.dataset.voiceProvider = providerId;
    option.disabled = !available;
    option.setAttribute("aria-checked", String(state.voice_provider === providerId));

    const text = document.createElement("span");
    text.textContent = label;
    const check = document.createElement("span");
    check.className = "chat-model-check";
    check.textContent = state.voice_provider === providerId ? "✓" : "";
    option.append(text, check);
    menu.appendChild(option);
  };

  addMenuOption("auto", autoLabel);
  state.voice_provider_catalog.forEach((provider) => {
    const name = providerLabel(provider);
    const available = isVoiceProviderAvailable(provider);
    const label = available
      ? name
      : `${name} · ${provider.id === "browser"
        ? (isIndonesian ? "tidak didukung" : "not supported")
        : (isIndonesian ? "perlu API key" : "API key needed")}`;
    addMenuOption(provider.id, label, available);
  });
  renderTutorIdentity();
}

async function loadVoiceProviders() {
  if (!document.getElementById("chat-voice-menu")) return;

  try {
    const res = await fetch("/api/tts", { method: "GET", cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load voice providers");

    state.voice_provider_catalog = Array.isArray(data.providers) ? data.providers : [];
    state.available_voice_providers = state.voice_provider_catalog.filter(isVoiceProviderAvailable);
    let savedProvider = "auto";
    try {
      savedProvider = localStorage.getItem("voice_provider") || "auto";
    } catch (err) {
      console.warn("Could not read saved voice provider:", err.message);
    }

    state.voice_provider = savedProvider === "auto" ||
      state.available_voice_providers.some((provider) => provider.id === savedProvider)
      ? savedProvider
      : "auto";
    renderVoiceProviderOptions();
  } catch (err) {
    console.warn("Could not load voice providers:", err.message);
    state.voice_provider_catalog = [{ id: "browser", label: "Browser voice", available: true }];
    state.available_voice_providers = state.voice_provider_catalog.filter(isVoiceProviderAvailable);
    state.voice_provider = "auto";
    renderVoiceProviderOptions();
  }
}

async function callChatApi(payload) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      provider: state.ai_provider,
      assistant_name: getTutorProfile().name
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Chat API error");
  return data;
}

async function handleChatSubmit(messageText) {
  if (state.chat_request_in_progress) return;
  const trimmed = messageText.trim();
  if (!trimmed) return;

  state.chat_request_in_progress = true;
  const isSpam = checkIsSpam(trimmed);
  const isRetry = state.chat_retry_message === trimmed;
  if (!isRetry) appendUserBubble(trimmed);

  const sendBtn = document.getElementById("btn-send-chat");
  const chatInput = document.getElementById("chat-input");
  const chatForm = document.getElementById("chat-form");
  const quickPills = document.querySelectorAll(".quick-pill");
  sendBtn.disabled = true;
  chatInput.disabled = true;
  quickPills.forEach((pill) => { pill.disabled = true; });
  chatForm.setAttribute("aria-busy", "true");

  // Show instant typing indicator
  const chatBox = document.getElementById("chat-messages");
  const typingEl = document.createElement("div");
  typingEl.className = "msg msg-ai";
  typingEl.textContent = state.ui_language === "id"
    ? `${getTutorProfile().name} sedang mengetik...`
    : `${getTutorProfile().name} is typing...`;
  chatBox.appendChild(typingEl);
  chatBox.scrollTop = chatBox.scrollHeight;

  try {
    const mode = state.roleplay ? "roleplay" : "tutor";
    const roleplayContext = state.roleplay
      ? `${state.roleplay.role} — Mission: ${state.roleplay.mission}`
      : "";

    const data = await callChatApi({
      message: trimmed,
      mistake_count: state.mistake_count,
      is_spam: isSpam,
      ui_lang: state.ui_language,
      mode,
      roleplay_context: roleplayContext,
      history: state.chat_history
    });

    // Only record message in spam/chat history after a successful response
    recordRecentMessage(trimmed);
    state.chat_history.push({ role: "user", text: trimmed });
    state.chat_retry_message = null;

    if (data.is_mistake && !isSpam) {
      state.mistake_count += 1;
    }
    updateMoodUI(data.current_mood || state.active_mood);
    appendAiBubble(data);
    state.chat_history.push({ role: "model", text: data.english_reply });

    if (state.auto_speak && data.english_reply) {
      speakText(data.english_reply, "en-US");
    }
  } catch (err) {
    state.chat_retry_message = trimmed;
    if (!chatInput.value.trim()) chatInput.value = trimmed;
    appendAiBubble({
      english_reply: `Oops! Connection error: ${err.message}`,
      indo_translation: `Ups! Terjadi kesalahan koneksi: ${err.message}`,
      grammar_tip_id: state.ui_language === "id"
        ? "💡 Jika kuota provider habis, pilih provider lain. Provider harus memiliki API key di server."
        : "💡 If a provider runs out of quota, choose another one. Providers need an API key configured on the server.",
      current_mood: state.active_mood
    });
  } finally {
    typingEl.remove();
    state.chat_request_in_progress = false;
    sendBtn.disabled = false;
    chatInput.disabled = false;
    quickPills.forEach((pill) => { pill.disabled = false; });
    chatForm.removeAttribute("aria-busy");
    if (state.chat_retry_message) chatInput.focus();
  }
}

// ---------------------------------------------------------------------------
// 8. LESSONS & ROLEPLAY LOADER
// ---------------------------------------------------------------------------
async function loadLessons() {
  const grid = document.getElementById("lessons-grid");
  grid.textContent = "";
  try {
    const res = await fetch("data/lessons.json");
    const json = await res.json();
    const scenarios = json.scenarios || [];

    scenarios.forEach((sc) => {
      const card = document.createElement("div");
      card.className = "lesson-card";

      const top = document.createElement("div");
      top.className = "lesson-top";
      const icon = document.createElement("span");
      icon.className = "lesson-icon";
      icon.innerHTML = (window.UI_ICONS && window.UI_ICONS[sc.icon]) || "";
      const lvl = document.createElement("span");
      lvl.className = "level-tag";
      lvl.textContent = sc.level;
      top.append(icon, lvl);

      const title = document.createElement("h3");
      title.textContent = state.ui_language === "id" ? sc.title_id : sc.title_en;

      const desc = document.createElement("p");
      desc.style.fontSize = "0.86rem";
      desc.style.color = "var(--text-muted)";
      desc.textContent = state.ui_language === "id" ? sc.desc_id : sc.desc_en;

      const vocabUl = document.createElement("ul");
      vocabUl.className = "vocab-list";
      (sc.vocabulary || []).slice(0, 3).forEach((v) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = v.word;
        li.append(strong, document.createTextNode(` — ${v.meaning_id}`));
        vocabUl.appendChild(li);
      });

      const btn = document.createElement("button");
      btn.className = "btn-primary";
      btn.textContent = state.ui_language === "id" ? "Mulai Misi Roleplay" : "Start Roleplay Mission";
      btn.addEventListener("click", () => startRoleplay(sc));

      card.append(top, title, desc, vocabUl, btn);
      grid.appendChild(card);
    });
  } catch (err) {
    grid.textContent = "Failed to load lessons.";
  }
}

function startRoleplay(sc) {
  state.roleplay = {
    id: sc.id,
    title: state.ui_language === "id" ? sc.title_id : sc.title_en,
    mission: state.ui_language === "id" ? sc.mission_id : sc.mission_en,
    role: sc.role_en
  };
  document.getElementById("roleplay-banner").hidden = false;
  document.getElementById("roleplay-banner-title").textContent = `${sc.icon} ${state.roleplay.title}`;
  document.getElementById("roleplay-banner-mission").textContent = `Mission: ${state.roleplay.mission}`;

  switchTab("tutor");
  openGuide("lessons", {
    text: state.ui_language === "id"
      ? `Mission: ${state.roleplay.mission}\nJawablah dengan bahasa Inggris. Liam akan membalas dan memberi koreksi. Gunakan “Keluar Roleplay” untuk mengakhiri.`
      : `Mission: ${state.roleplay.mission}\nAnswer in English. Liam will reply and correct mistakes. Use “Exit Roleplay” to finish.`
  });
  appendAiBubble({
    english_reply: sc.starter_prompt,
    indo_translation: `(${sc.role_id}): ${sc.mission_id}`,
    grammar_tip_id: (sc.indo_hints && sc.indo_hints[0]) ? `Tips: ${sc.indo_hints[0]}` : "",
    current_mood: "chill"
  });
  if (state.auto_speak) speakText(sc.starter_prompt, "en-US");
}

// ---------------------------------------------------------------------------
// 9. V1-V2-V3 LAB
// ---------------------------------------------------------------------------
async function loadVerbs() {
  try {
    const res = await fetch("data/verbs.json");
    const json = await res.json();
    state.verbs = json.verbs || [];
    renderVerbsTable();
  } catch {
    console.warn("Could not load verbs.json");
  }
}

function renderVerbsTable() {
  const tbody = document.getElementById("verb-table-body");
  tbody.textContent = "";
  const query = normalizeText(document.getElementById("verb-search").value);

  const filtered = state.verbs.filter((v) => {
    if (state.verb_filter !== "all" && v.type !== state.verb_filter) return false;
    if (!query) return true;
    const hay = normalizeText(`${v.v1} ${v.v2} ${v.v3} ${v.meaning_id}`);
    return hay.includes(query);
  });

  filtered.forEach((v) => {
    const tr = document.createElement("tr");
    const cells = [
      v.v1,
      v.v2,
      v.v3,
      v.type === "irregular" ? "Irregular" : "Regular",
      v.meaning_id,
      v.example_v2
    ];
    cells.forEach((val) => {
      const td = document.createElement("td");
      td.textContent = val;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

// ---------------------------------------------------------------------------
// 10. IELTS PREP ZONE (SPEAKING, WRITING, READING)
// ---------------------------------------------------------------------------
const SPEAKING_PROMPTS = {
  "1": [
    "Tell me about your hometown. What do you like most about living there?",
    "Do you prefer studying in the morning or at night? Why?",
    "What kind of music or movies do you enjoy in your free time?"
  ],
  "2": [
    "Describe a skill you learned recently. You should say: what it is, how you learned it, and why it is useful.",
    "Describe a memorable trip you took. You should say: where you went, who you went with, and why you enjoyed it."
  ],
  "3": [
    "How has technology changed the way people learn foreign languages today?",
    "Do you think remote work will permanently replace traditional offices in the future?"
  ]
};

const READING_PASSAGES = [
  {
    title: "Passage 1: The Rise of Remote Work",
    text: "Over the past decade, advances in cloud computing and video conferencing have transformed how companies operate. While remote work offers employees greater flexibility and eliminates daily commuting, several studies indicate that prolonged isolation can reduce spontaneous team collaboration. Consequently, many organizations now adopt a hybrid model that combines two or three office days with remote work.",
    questions: [
      {
        q: "1. Remote work completely removes the need for daily commuting.",
        answer: "TRUE",
        exp: "The passage states that remote work 'eliminates daily commuting'."
      },
      {
        q: "2. All companies have abandoned traditional offices permanently.",
        answer: "FALSE",
        exp: "The passage says many organizations adopt a 'hybrid model' with 2–3 office days."
      },
      {
        q: "3. Remote workers earn higher salaries than office workers.",
        answer: "NOT GIVEN",
        exp: "Salaries are never mentioned in the passage."
      }
    ]
  },
  {
    title: "Passage 2: Urban Vertical Farming",
    text: "Vertical farming grows crops in stacked indoor layers using LED lighting and hydroponics instead of soil. Because water is recirculated, vertical farms use up to 95 percent less water than conventional agriculture. However, high electricity costs for artificial lighting currently limit most commercial vertical farms to fast-growing leafy greens and herbs rather than staple grains like wheat or rice.",
    questions: [
      {
        q: "1. Vertical farming uses traditional soil in outdoor fields.",
        answer: "FALSE",
        exp: "It grows crops indoors using hydroponics 'instead of soil'."
      },
      {
        q: "2. Vertical farms can save up to 95% of water compared to conventional farming.",
        answer: "TRUE",
        exp: "Explicitly stated: 'use up to 95 percent less water'."
      },
      {
        q: "3. Vertical farming will replace all rice farms by 2030.",
        answer: "NOT GIVEN",
        exp: "No prediction about 2030 is mentioned."
      }
    ]
  }
];

function renderReadingDrill() {
  const passage = READING_PASSAGES[state.reading_index % READING_PASSAGES.length];
  document.getElementById("reading-title").textContent = passage.title;
  document.getElementById("reading-passage").textContent = passage.text;
  document.getElementById("reading-result").hidden = true;

  const container = document.getElementById("reading-questions");
  container.textContent = "";

  passage.questions.forEach((item, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "reading-q-item";

    const qP = document.createElement("p");
    qP.textContent = item.q;
    wrap.appendChild(qP);

    const opts = document.createElement("div");
    opts.className = "reading-options";
    ["TRUE", "FALSE", "NOT GIVEN"].forEach((choice) => {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `reading-q-${idx}`;
      radio.value = choice;
      label.append(radio, document.createTextNode(` ${choice}`));
      opts.appendChild(label);
    });
    wrap.appendChild(opts);
    container.appendChild(wrap);
  });
}

// ---------------------------------------------------------------------------
// 11. RANKED TRYOUT & FIREBASE LEADERBOARD
// ---------------------------------------------------------------------------
function getSeenHashes() {
  try {
    return JSON.parse(localStorage.getItem("seen_question_hashes") || "[]");
  } catch {
    return [];
  }
}

function getSeenQuestions() {
  try {
    const saved = JSON.parse(localStorage.getItem("seen_question_texts") || "[]");
    return Array.isArray(saved)
      ? saved.filter((question) => typeof question === "string").slice(-30)
      : [];
  } catch {
    return [];
  }
}

function saveSeenHashes(newHashes) {
  const combined = Array.from(new Set([...getSeenHashes(), ...(newHashes || [])])).slice(-200);
  localStorage.setItem("seen_question_hashes", JSON.stringify(combined));
}

function saveSeenQuestions(newQuestions) {
  const questions = [...getSeenQuestions(), ...(newQuestions || [])]
    .filter((question) => typeof question === "string" && question.trim())
    .map((question) => question.trim().slice(0, 220));
  const unique = new Map();
  questions.forEach((question) => {
    const normalized = question.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalized) unique.set(normalized, question);
  });
  localStorage.setItem("seen_question_texts", JSON.stringify(Array.from(unique.values()).slice(-100)));
}

function updateTryoutModelLabel() {
  const label = document.getElementById("tryout-models-used");
  if (!label) return;
  const names = { gemini: "Gemini", groq: "Groq" };
  const models = (state.tryout_models_used || []).map((provider) => names[provider]).filter(Boolean);
  label.hidden = models.length === 0;
  label.textContent = models.length
    ? `${state.ui_language === "id" ? "Dibuat dengan" : "Generated with"} ${models.join(" + ")}`
    : "";
}

function setAuthMessage(message) {
  const messageEl = document.getElementById("auth-message");
  messageEl.textContent = message;
  messageEl.hidden = !message;
}

function renderAuthState() {
  const modalTitle = document.getElementById("auth-modal-title");
  const accountButton = document.getElementById("btn-account");
  const accountStatus = document.getElementById("auth-account-status");
  const formPanel = document.getElementById("auth-form-panel");
  const signedInPanel = document.getElementById("auth-signed-in-panel");
  const submitButton = document.getElementById("btn-email-auth");
  const googleButton = document.getElementById("btn-google-signin");
  const authModeButton = document.getElementById("btn-auth-mode");
  const passwordInput = document.getElementById("auth-password");

  const accountName = state.auth_user?.displayName || state.auth_user?.email;
  accountButton.setAttribute(
    "aria-label",
    accountName
      ? `${state.ui_language === "id" ? "Akun" : "Account"}: ${accountName}`
      : I18N[state.ui_language].authTitle
  );
  modalTitle.textContent = state.auth_user
    ? (state.ui_language === "id" ? "Akun" : "Account")
    : I18N[state.ui_language].authTitle;
  if (!firebaseAuth) {
    accountButton.textContent = I18N[state.ui_language].authTitle;
    accountStatus.textContent = I18N[state.ui_language].authFirebaseMissing;
    formPanel.hidden = false;
    signedInPanel.hidden = true;
    submitButton.disabled = true;
    googleButton.disabled = true;
    authModeButton.disabled = true;
    return;
  }

  submitButton.disabled = false;
  googleButton.disabled = false;
  authModeButton.disabled = false;
  if (state.auth_user) {
    const name = state.auth_user.displayName || state.auth_user.email || "Account";
    accountButton.textContent = name.length > 16 ? `${name.slice(0, 15)}…` : name;
    accountStatus.textContent = `${state.ui_language === "id" ? "Masuk sebagai" : "Signed in as"} ${name}`;
    formPanel.hidden = true;
    signedInPanel.hidden = false;
    return;
  }

  accountButton.textContent = I18N[state.ui_language].authTitle;
  accountStatus.textContent = state.ui_language === "id"
    ? "Masuk untuk menyimpan satu skor terbaik di leaderboard per akun."
    : "Sign in to keep one best leaderboard score per account.";
  formPanel.hidden = false;
  signedInPanel.hidden = true;
  document.getElementById("btn-email-auth").textContent =
    state.auth_mode === "register"
      ? I18N[state.ui_language].authRegister
      : I18N[state.ui_language].authSignIn;
  authModeButton.textContent =
    state.auth_mode === "register"
      ? I18N[state.ui_language].authHaveAccount
      : I18N[state.ui_language].authCreateAccount;
  passwordInput.autocomplete = state.auth_mode === "register" ? "new-password" : "current-password";
}

function openAuthModal() {
  setAuthMessage("");
  renderAuthState();
  document.getElementById("auth-modal").hidden = false;
  if (firebaseAuth && !state.auth_user) {
    document.getElementById("auth-email").focus();
  }
}

function closeAuthModal() {
  document.getElementById("auth-modal").hidden = true;
  setAuthMessage("");
}

function authErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": {
      id: "Email ini sudah terdaftar. Coba masuk, bukan daftar.",
      en: "That email already has an account. Sign in instead."
    },
    "auth/invalid-email": {
      id: "Masukkan alamat email yang valid.",
      en: "Enter a valid email address."
    },
    "auth/invalid-credential": {
      id: "Email atau kata sandi salah.",
      en: "The email or password is incorrect."
    },
    "auth/weak-password": {
      id: "Gunakan kata sandi minimal 6 karakter.",
      en: "Choose a password with at least 6 characters."
    },
    "auth/popup-blocked": {
      id: "Browser memblokir popup Google. Izinkan popup untuk localhost lalu coba lagi.",
      en: "Your browser blocked the Google sign-in popup. Allow popups for this site and try again."
    },
    "auth/popup-closed-by-user": {
      id: "Popup Google tertutup sebelum login selesai. Coba lagi; jika tertutup sendiri, cek provider Google dan domain yang diizinkan di Firebase.",
      en: "The Google popup closed before sign-in completed. Try again; if it closes by itself, check the Google provider and authorized domain in Firebase."
    },
    "auth/unauthorized-domain": {
      id: "Domain website belum diizinkan. Tambahkan localhost atau domain website di Authentication → Settings → Authorized domains.",
      en: "This website domain is not authorized. Add localhost or the site domain under Authentication → Settings → Authorized domains."
    },
    "auth/operation-not-allowed": {
      id: "Metode login ini belum aktif. Aktifkan Google atau Email/Password di Firebase Authentication.",
      en: "This sign-in method is disabled. Enable Google or Email/Password in Firebase Authentication."
    },
    "auth/network-request-failed": {
      id: "Koneksi ke Firebase gagal. Periksa internet/VPN lalu coba lagi.",
      en: "Firebase could not be reached. Check your internet connection or VPN and try again."
    },
    "auth/invalid-api-key": {
      id: "Firebase API key tidak valid. Periksa konfigurasi Firebase Web di app.js.",
      en: "The Firebase API key is invalid. Check the Firebase web config in app.js."
    }
  };
  const message = messages[error.code]?.[state.ui_language] || (
    state.ui_language === "id"
      ? "Login gagal. Periksa pengaturan Firebase dan coba lagi."
      : "Sign-in failed. Check your Firebase settings and try again."
  );
  return error.code ? `${message} (${error.code})` : message;
}

function initializeAuthUI() {
  document.getElementById("btn-account").addEventListener("click", openAuthModal);
  document.querySelectorAll("[data-close-auth]").forEach((element) => {
    element.addEventListener("click", closeAuthModal);
  });
  document.getElementById("btn-auth-mode").addEventListener("click", () => {
    state.auth_mode = state.auth_mode === "login" ? "register" : "login";
    setAuthMessage("");
    renderAuthState();
  });
  document.getElementById("btn-google-signin").addEventListener("click", async () => {
    if (!firebaseAuth) return;
    setAuthMessage("");
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await firebaseAuth.signInWithPopup(provider);
      closeAuthModal();
    } catch (error) {
      setAuthMessage(authErrorMessage(error));
    }
  });
  document.getElementById("auth-email-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!firebaseAuth) return;
    setAuthMessage("");
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    try {
      if (state.auth_mode === "register") {
        await firebaseAuth.createUserWithEmailAndPassword(email, password);
      } else {
        await firebaseAuth.signInWithEmailAndPassword(email, password);
      }
      closeAuthModal();
      event.target.reset();
    } catch (error) {
      setAuthMessage(authErrorMessage(error));
    }
  });
  document.getElementById("btn-sign-out").addEventListener("click", async () => {
    if (!firebaseAuth) return;
    try {
      await firebaseAuth.signOut();
      closeAuthModal();
    } catch (error) {
      setAuthMessage(authErrorMessage(error));
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.getElementById("auth-modal").hidden) closeAuthModal();
  });

  renderAuthState();
  if (firebaseAuth) {
    firebaseAuth.onAuthStateChanged((user) => {
      state.auth_user = user;
      renderAuthState();
      loadLeaderboard();
      if (user && state.pending_leaderboard_score) {
        const pending = state.pending_leaderboard_score;
        state.pending_leaderboard_score = null;
        saveScoreToLeaderboard(pending).then(() => {
          const notice = document.getElementById("leaderboard-save-notice");
          if (notice) {
            notice.textContent = state.ui_language === "id"
              ? "Skor berhasil disimpan ke leaderboard akunmu."
              : "Your score was saved to your account on the leaderboard.";
          }
          document.getElementById("btn-save-leaderboard-login")?.remove();
        }).catch((error) => {
          const notice = document.getElementById("leaderboard-save-notice");
          if (notice) notice.textContent = error.message;
        });
      }
    });
  }
}

function dedupeLeaderboardEntries(entries) {
  const bestByUser = new Map();
  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    if (!entry || typeof entry !== "object") return;
    const username = String(entry.username || "").trim().slice(0, 24) || "Anonymous";
    const score = Number(entry.score);
    if (!Number.isFinite(score) || score < 0) return;

    const userId = typeof entry.user_id === "string" && entry.user_id
      ? entry.user_id
      : (typeof entry.uid === "string" && entry.uid ? entry.uid : "");
    const identity = userId || `name:${username.toLowerCase()}`;
    const previous = bestByUser.get(identity);
    if (!previous || score > Number(previous.score)) {
      bestByUser.set(identity, { ...entry, username, score });
    }
  });
  return Array.from(bestByUser.values()).sort((a, b) => b.score - a.score);
}

async function loadLeaderboard() {
  const listEl = document.getElementById("leaderboard-list");
  const statusEl = document.getElementById("firebase-status");
  listEl.textContent = "";

  let entries = [];
  if (db) {
    try {
      const snap = await db.collection("leaderboard").orderBy("score", "desc").limit(100).get();
      entries = snap.docs.map((doc) => ({
        ...doc.data(),
        user_id: doc.data().user_id || null
      }));
      statusEl.textContent = state.ui_language === "id" ? "Firestore aktif" : "Firestore live";
    } catch (e) {
      statusEl.textContent = state.ui_language === "id" ? "Firestore belum siap" : "Firestore unavailable";
      console.warn("Firestore read failed:", e);
      try {
        entries = JSON.parse(localStorage.getItem("local_leaderboard") || "[]");
      } catch {
        entries = [];
      }
    }
  } else {
    statusEl.textContent = I18N[state.ui_language].leaderboardLocalMode;
    try {
      entries = JSON.parse(localStorage.getItem("local_leaderboard") || "[]");
    } catch {
      entries = [];
    }
  }

  const top10 = dedupeLeaderboardEntries(entries).slice(0, 10);

  if (top10.length > 0) {
    const champ = top10[0];
    document.getElementById("champion-name").textContent = champ.username;
    document.getElementById("champion-meta").textContent = `${champ.rank_tier} • ${champ.score} RP`;
  } else {
    document.getElementById("champion-name").textContent =
      state.ui_language === "id" ? "Belum ada skor" : "No scores yet";
    document.getElementById("champion-meta").textContent =
      state.ui_language === "id" ? "Masuk untuk menjadi yang pertama" : "Sign in to be the first";
    const empty = document.createElement("li");
    empty.className = "lb-item";
    empty.textContent = I18N[state.ui_language].leaderboardEmpty;
    listEl.appendChild(empty);
  }

  top10.forEach((entry, idx) => {
    const li = document.createElement("li");
    li.className = "lb-item";

    const left = document.createElement("span");
    left.className = "lb-left";
    left.textContent = `#${idx + 1} ${entry.username} (${entry.rank_tier})`;

    const right = document.createElement("span");
    right.className = "lb-score";
    right.textContent = `${entry.score} RP`;

    li.append(left, right);
    listEl.appendChild(li);
  });
}

async function saveScoreToLeaderboard({ username, rank_tier, score }) {
  if (!firebaseAuth || !state.auth_user) return false;
  const playerName = String(
    username || state.auth_user.displayName || state.auth_user.email?.split("@")[0] || "Player"
  ).trim().slice(0, 24) || "Player";
  const record = {
    username: playerName,
    rank_tier,
    score,
    updated_at: new Date().toISOString()
  };

  if (db) {
    try {
      const playerRef = db.collection("leaderboard").doc(state.auth_user.uid);
      await db.runTransaction(async (transaction) => {
        const existing = await transaction.get(playerRef);
        if (!existing.exists || Number(score) > Number(existing.data().score)) {
          transaction.set(playerRef, {
            ...record,
            user_id: state.auth_user.uid,
            updated_at: firebase.firestore.FieldValue.serverTimestamp()
          });
        }
      });
    } catch (e) {
      console.warn("Firestore write failed:", e);
      throw new Error("Could not save your score. Check your Firebase login and Firestore rules.");
    }
  } else {
    let local = [];
    try {
      local = JSON.parse(localStorage.getItem("local_leaderboard") || "[]");
    } catch (error) {
      console.warn("Could not read local leaderboard:", error.message);
    }
    const identity = state.auth_user.uid;
    const existing = (Array.isArray(local) ? local : []).find((entry) => entry.user_id === identity);
    const entries = [
      ...(Array.isArray(local) ? local.filter((entry) => entry.user_id !== identity) : []),
      ...(existing && Number(existing.score) > Number(score)
        ? [existing]
        : [{ ...record, user_id: identity }])
    ];
    localStorage.setItem("local_leaderboard", JSON.stringify(dedupeLeaderboardEntries(entries).slice(0, 20)));
  }
  await loadLeaderboard();
  return true;
}

function loadTryoutStats() {
  try {
    const stats = JSON.parse(localStorage.getItem("tryout_stats") || "{}");
    state.tryout_streak = Number(stats.streak) || 0;
    state.tryout_best_streak = Number(stats.best_streak) || 0;
    state.tryout_total_rp = Number(stats.best_rp) || 0;
  } catch {
    state.tryout_streak = 0;
    state.tryout_best_streak = 0;
    state.tryout_total_rp = 0;
  }
  updateTryoutStatsUI();
}

function updateTryoutStatsUI() {
  const streakEl = document.getElementById("tryout-streak-stat");
  const rpEl = document.getElementById("tryout-rp-stat");
  if (streakEl) streakEl.textContent = `${state.ui_language === "id" ? "Streak" : "Streak"}: ${state.tryout_streak}`;
  if (rpEl) rpEl.textContent = `${state.ui_language === "id" ? "Best RP" : "Best RP"}: ${state.tryout_total_rp}`;
}

function saveTryoutStats() {
  localStorage.setItem("tryout_stats", JSON.stringify({
    streak: state.tryout_streak,
    best_streak: state.tryout_best_streak,
    best_rp: state.tryout_total_rp
  }));
  updateTryoutStatsUI();
}

function saveTryoutSession() {
  sessionStorage.setItem("active_tryout", JSON.stringify({
    token: state.tryout_token,
    questions: state.tryout_questions,
    modelsUsed: state.tryout_models_used,
    answers: state.tryout_answers,
    currentIndex: state.tryout_current_index,
    secondsLeft: state.tryout_seconds_left,
    username: document.getElementById("tryout-username").value.trim()
  }));
}

function renderTryoutQuestion() {
  const container = document.getElementById("tryout-questions-container");
  container.textContent = "";
  const idx = state.tryout_current_index;
  const q = state.tryout_questions[idx];
  if (!q) return;

  const card = document.createElement("div");
  card.className = "tryout-q-card";

  const title = document.createElement("p");
  title.textContent = `${idx + 1}. [${q.category}] ${q.question}`;
  card.appendChild(title);

  (q.options || []).forEach((optText, optIdx) => {
    const label = document.createElement("label");
    label.className = "tryout-opt";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = `tryout-q-${idx}`;
    radio.value = String(optIdx);
    radio.checked = state.tryout_answers[idx] === optIdx;
    radio.addEventListener("change", () => {
      state.tryout_answers[idx] = optIdx;
      saveTryoutSession();
    });
    label.append(radio, document.createTextNode(` ${optText}`));
    card.appendChild(label);
  });

  const nav = document.createElement("div");
  nav.className = "tryout-question-nav";

  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "btn-secondary";
  prev.textContent = state.ui_language === "id" ? "← Sebelumnya" : "← Previous";
  prev.disabled = idx === 0;
  prev.addEventListener("click", () => {
    state.tryout_current_index -= 1;
    saveTryoutSession();
    renderTryoutQuestion();
  });

  const next = document.createElement("button");
  next.type = "button";
  next.className = "btn-primary";
  next.textContent = idx === state.tryout_questions.length - 1
    ? (state.ui_language === "id" ? "Review Jawaban" : "Review Answers")
    : (state.ui_language === "id" ? "Selanjutnya →" : "Next →");
  next.addEventListener("click", () => {
    if (idx < state.tryout_questions.length - 1) {
      state.tryout_current_index += 1;
    } else {
      const firstUnanswered = state.tryout_answers.findIndex((answer) => typeof answer !== "number");
      if (firstUnanswered >= 0) state.tryout_current_index = firstUnanswered;
    }
    saveTryoutSession();
    renderTryoutQuestion();
  });

  nav.append(prev, next);
  card.appendChild(nav);
  container.appendChild(card);
  document.getElementById("tryout-progress").textContent =
    `${idx + 1} / ${state.tryout_questions.length}`;
}

async function startRankedTryout() {
  const btn = document.getElementById("btn-start-tryout");
  btn.disabled = true;
  btn.textContent = state.ui_language === "id" ? "Membuat 10 Soal Unik..." : "Generating 10 Unique Questions...";

  try {
    const res = await fetch("/api/tryout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "start",
        seen_question_hashes: getSeenHashes(),
        seen_questions: getSeenQuestions(),
        ui_lang: state.ui_language
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to start tryout");

    state.tryout_token = data.session_token;
    state.tryout_seconds_left = data.time_limit_seconds || 300;
    state.tryout_questions = data.questions || [];
    state.tryout_models_used = Array.isArray(data.models_used) ? data.models_used : [];
    saveSeenHashes(state.tryout_questions.map((question) => question.hash));
    saveSeenQuestions(state.tryout_questions.map((question) => question.question));
    state.tryout_answers = new Array(state.tryout_questions.length);
    state.tryout_current_index = 0;
    updateTryoutModelLabel();
    renderTryoutQuestion();
    saveTryoutSession();

    document.getElementById("tryout-setup").hidden = true;
    document.getElementById("tryout-results").hidden = true;
    document.getElementById("tryout-active").hidden = false;
    clearInterval(state.tryout_timer_id);
    state.tryout_timer_id = setInterval(() => {
      state.tryout_seconds_left -= 1;
      saveTryoutSession();
      const mins = String(Math.floor(Math.max(0, state.tryout_seconds_left) / 60)).padStart(2, "0");
      const secs = String(Math.max(0, state.tryout_seconds_left) % 60).padStart(2, "0");
      document.getElementById("tryout-timer").textContent = `${mins}:${secs}`;
      if (state.tryout_seconds_left <= 0) {
        clearInterval(state.tryout_timer_id);
        submitRankedTryout();
      }
    }, 1000);
  } catch (err) {
    alert(`Error: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = I18N[state.ui_language].startTryoutBtn;
  }
}

async function submitRankedTryout() {
  clearInterval(state.tryout_timer_id);
  const btn = document.getElementById("btn-submit-tryout");
  btn.disabled = true;

  const answers = state.tryout_answers.map((answer) => typeof answer === "number" ? answer : -1);

  const username = document.getElementById("tryout-username").value.trim() || "Player";

  try {
    const res = await fetch("/api/tryout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        session_token: state.tryout_token,
        answers,
        username
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Grading failed");

    saveSeenHashes(data.new_hashes);
    let currentRun = 0;
    let longestRun = 0;
    (data.results || []).forEach((r) => {
      if (r.is_correct) {
        currentRun += 1;
        longestRun = Math.max(longestRun, currentRun);
      } else {
        currentRun = 0;
      }
    });
    state.tryout_streak = longestRun;
    state.tryout_best_streak = Math.max(state.tryout_best_streak, longestRun);
    state.tryout_total_rp = Math.max(state.tryout_total_rp, Number(data.score) || 0);
    saveTryoutStats();
    sessionStorage.removeItem("active_tryout");
    let leaderboardMessage = "";
    let loginRequired = false;
    try {
      const saved = await saveScoreToLeaderboard({
        username,
        rank_tier: data.rank_tier,
        score: data.score
      });
      loginRequired = saved === false;
      if (loginRequired) {
        state.pending_leaderboard_score = {
          username,
          rank_tier: data.rank_tier,
          score: data.score
        };
        leaderboardMessage = state.ui_language === "id"
          ? "Masuk untuk menyimpan skor di leaderboard global."
          : "Sign in to save your score to the global leaderboard.";
      }
    } catch (error) {
      leaderboardMessage = error.message;
    }

    const resultsEl = document.getElementById("tryout-results");
    resultsEl.textContent = "";

    const summary = document.createElement("div");
    summary.className = "prompt-box";
    summary.textContent = `Score: ${data.score} RP | Tier: ${data.rank_tier} | Correct: ${data.correct_count}/${data.total} (${data.elapsed_seconds}s)`;
    resultsEl.appendChild(summary);
    if (leaderboardMessage) {
      const notice = document.createElement("p");
      notice.className = "prompt-box";
      notice.id = "leaderboard-save-notice";
      notice.textContent = leaderboardMessage;
      resultsEl.appendChild(notice);
      if (loginRequired) {
        const signInButton = document.createElement("button");
        signInButton.type = "button";
        signInButton.className = "btn-secondary";
        signInButton.id = "btn-save-leaderboard-login";
        signInButton.textContent = state.ui_language === "id" ? "Masuk / Daftar" : "Sign in / Register";
        signInButton.addEventListener("click", openAuthModal);
        resultsEl.appendChild(signInButton);
      }
    }

    (data.results || []).forEach((r) => {
      const item = document.createElement("div");
      item.className = "tryout-q-card";
      const status = r.is_correct ? "Correct" : "Incorrect";
      const exp = state.ui_language === "id" ? r.explanation_id : r.explanation_en;
      item.textContent = `Q${r.index + 1}: ${status} — ${exp}`;
      resultsEl.appendChild(item);
    });

    const retryBtn = document.createElement("button");
    retryBtn.className = "btn-primary btn-lg";
    retryBtn.textContent = state.ui_language === "id" ? "Main Lagi (Soal Baru)" : "Play Again (New Questions)";
    retryBtn.addEventListener("click", () => {
      document.getElementById("tryout-results").hidden = true;
      document.getElementById("tryout-setup").hidden = false;
    });
    resultsEl.appendChild(retryBtn);

    document.getElementById("tryout-active").hidden = true;
    resultsEl.hidden = false;
  } catch (err) {
    alert(`Error: ${err.message}`);
  } finally {
    btn.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// 12. UI NAVIGATION & INITIALIZATION
// ---------------------------------------------------------------------------
function restoreTryoutSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem("active_tryout") || "null");
    if (!saved?.token || !Array.isArray(saved.questions) || saved.questions.length === 0) return;
    state.tryout_token = saved.token;
    state.tryout_questions = saved.questions;
    state.tryout_models_used = Array.isArray(saved.modelsUsed) ? saved.modelsUsed : [];
    updateTryoutModelLabel();
    state.tryout_answers = Array.isArray(saved.answers)
      ? saved.answers
      : new Array(saved.questions.length);
    state.tryout_current_index = Math.min(
      Math.max(Number(saved.currentIndex) || 0, 0),
      saved.questions.length - 1
    );
    state.tryout_seconds_left = Math.max(Number(saved.secondsLeft) || 300, 0);
    if (saved.username) document.getElementById("tryout-username").value = saved.username;

    document.getElementById("tryout-setup").hidden = true;
    document.getElementById("tryout-results").hidden = true;
    document.getElementById("tryout-active").hidden = false;
    renderTryoutQuestion();

    clearInterval(state.tryout_timer_id);
    state.tryout_timer_id = setInterval(() => {
      state.tryout_seconds_left -= 1;
      saveTryoutSession();
      const mins = String(Math.floor(Math.max(0, state.tryout_seconds_left) / 60)).padStart(2, "0");
      const secs = String(Math.max(0, state.tryout_seconds_left) % 60).padStart(2, "0");
      document.getElementById("tryout-timer").textContent = `${mins}:${secs}`;
      if (state.tryout_seconds_left <= 0) {
        clearInterval(state.tryout_timer_id);
        submitRankedTryout();
      }
    }, 1000);
  } catch {
    sessionStorage.removeItem("active_tryout");
  }
}

function applyLanguage(lang) {
  state.ui_language = lang;
  document.documentElement.lang = lang;
  document.getElementById("lang-code").textContent = lang.toUpperCase();

  const dict = I18N[lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (dict[key]) el.placeholder = dict[key];
  });

  renderChatProviderOptions();
  renderVoiceProviderOptions();
  updateMoodUI(state.active_mood);
  renderAuthState();
  updateTryoutModelLabel();
  loadLessons();
}

function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${tabId}`));
}

const SECTION_GUIDES = {
  lessons: {
    icon: "book",
    titleId: "Panduan Lessons & Roleplay",
    titleEn: "Lessons & Roleplay Guide",
    textId: "Pilih satu skenario, baca kosakata dan mission, lalu tekan “Mulai Misi Roleplay”. Kamu akan dipindahkan ke chat Liam untuk memulai percakapan.",
    textEn: "Choose a scenario, review the vocabulary and mission, then press “Start Roleplay Mission”. Liam will guide you in the chat."
  },
  verbs: {
    icon: "flask",
    titleId: "Panduan V1-V2-V3 Lab",
    titleEn: "V1-V2-V3 Lab Guide",
    textId: "Gunakan tiga kartu sebagai ringkasan tense, cari kata kerja, lalu cek kalimatmu untuk melihat pembetulan dan penjelasan Liam.",
    textEn: "Use the tense cards as a summary, search for a verb, and submit a sentence to Liam for correction and explanation."
  },
  ielts: {
    icon: "cap",
    titleId: "Panduan IELTS Prep",
    titleEn: "IELTS Prep Guide",
    textId: "Pilih Speaking, Writing, atau Reading. Kerjakan satu latihan, kirim jawabanmu, lalu baca feedback sebelum lanjut.",
    textEn: "Choose Speaking, Writing, or Reading. Complete a task, submit your answer, and review the feedback before moving on."
  },
  tryout: {
    icon: "trophy",
    titleId: "Panduan Ranked Tryout",
    titleEn: "Ranked Tryout Guide",
    textId: "Masukkan nama, kerjakan satu soal pada satu waktu, gunakan Next untuk berpindah, lalu kirim semua jawaban untuk skor dan streak.",
    textEn: "Enter a name, answer one question at a time, use Next to move between questions, then submit for your score and streak."
  }
};

function openGuide(key, options = {}) {
  const guide = SECTION_GUIDES[key];
  if (!guide) return;
  document.getElementById("guide-modal-icon").innerHTML = (window.UI_ICONS && window.UI_ICONS[guide.icon]) || "";
  document.getElementById("guide-modal-title").textContent =
    tutorNamedText(state.ui_language === "id" ? guide.titleId : guide.titleEn);
  document.getElementById("guide-modal-text").textContent =
    tutorNamedText(options.text || (state.ui_language === "id" ? guide.textId : guide.textEn));
  document.getElementById("guide-modal").hidden = false;
}

function closeGuide() {
  document.getElementById("guide-modal").hidden = true;
}

document.addEventListener("DOMContentLoaded", () => {
  // Tab switching
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tabId = btn.dataset.tab;
      switchTab(tabId);
      if (SECTION_GUIDES[tabId]) {
        const seenKey = `guide_seen_${tabId}`;
        if (!localStorage.getItem(seenKey)) {
          openGuide(tabId);
          localStorage.setItem(seenKey, "true");
        }
      }
    });
  });

  document.querySelectorAll("[data-close-guide]").forEach((el) => {
    el.addEventListener("click", closeGuide);
  });
  document.getElementById("guide-modal-start").addEventListener("click", closeGuide);

  // Language toggle
  document.getElementById("lang-toggle").addEventListener("click", () => {
    applyLanguage(state.ui_language === "id" ? "en" : "id");
  });

  // Auto-speak toggle
  document.getElementById("autospeak-toggle").addEventListener("click", (e) => {
    state.auto_speak = !state.auto_speak;
    e.currentTarget.classList.toggle("active", state.auto_speak);
    e.currentTarget.innerHTML = state.auto_speak ? UI_ICONS.speaker : UI_ICONS.speakerOff;
    e.currentTarget.setAttribute("aria-pressed", String(state.auto_speak));
  });

  const modelPicker = document.getElementById("chat-model-picker");
  const modelButton = document.getElementById("chat-model-button");
  const modelMenu = document.getElementById("chat-model-menu");
  const setModelMenuOpen = (open) => {
    modelMenu.hidden = !open;
    modelButton.setAttribute("aria-expanded", String(open));
  };

  modelButton.addEventListener("click", () => {
    setModelMenuOpen(modelMenu.hidden);
  });
  modelMenu.addEventListener("click", (e) => {
    const option = e.target.closest("[data-provider]");
    if (!option || option.disabled) return;
    state.ai_provider = option.dataset.provider;
    try {
      localStorage.setItem("chat_provider", state.ai_provider);
    } catch (err) {
      console.warn("Could not save AI provider:", err.message);
    }
    renderChatProviderOptions();
    setModelMenuOpen(false);
    modelButton.focus();
  });
  document.addEventListener("click", (e) => {
    if (!modelPicker.contains(e.target)) setModelMenuOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modelMenu.hidden) {
      setModelMenuOpen(false);
      modelButton.focus();
    }
  });

  const voicePicker = document.getElementById("chat-voice-picker");
  const voiceButton = document.getElementById("chat-voice-button");
  const voiceMenu = document.getElementById("chat-voice-menu");
  const setVoiceMenuOpen = (open) => {
    voiceMenu.hidden = !open;
    voiceButton.setAttribute("aria-expanded", String(open));
  };

  voiceButton.addEventListener("click", () => {
    setVoiceMenuOpen(voiceMenu.hidden);
  });
  voiceMenu.addEventListener("click", (e) => {
    const option = e.target.closest("[data-voice-provider]");
    if (!option || option.disabled) return;
    state.voice_provider = option.dataset.voiceProvider;
    try {
      localStorage.setItem("voice_provider", state.voice_provider);
    } catch (err) {
      console.warn("Could not save voice provider:", err.message);
    }
    renderVoiceProviderOptions();
    setVoiceMenuOpen(false);
    voiceButton.focus();
  });
  document.addEventListener("click", (e) => {
    if (!voicePicker.contains(e.target)) setVoiceMenuOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !voiceMenu.hidden) {
      setVoiceMenuOpen(false);
      voiceButton.focus();
    }
  });

  // Chat form & quick prompts
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.chat_request_in_progress) return;
    const msg = chatInput.value;
    chatInput.value = "";
    handleChatSubmit(msg);
  });

  document.querySelectorAll(".quick-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      chatInput.value = "";
      handleChatSubmit(pill.dataset.prompt);
    });
  });

  document.getElementById("btn-reset-session").addEventListener("click", () => {
    state.mistake_count = 0;
    state.recent_messages = [];
    updateMoodUI("chill");
  });

  document.getElementById("btn-exit-roleplay").addEventListener("click", () => {
    state.roleplay = null;
    document.getElementById("roleplay-banner").hidden = true;
  });

  // Speech Recognition on Chat & IELTS
  attachSpeechRecognition(
    document.getElementById("btn-mic-chat"),
    chatInput,
    () => (state.ui_language === "id" ? "id-ID" : "en-US")
  );
  attachSpeechRecognition(
    document.getElementById("btn-mic-ielts"),
    document.getElementById("ielts-speaking-input"),
    () => "en-US"
  );

  // V1-V2-V3 Lab listeners
  document.getElementById("verb-search").addEventListener("input", renderVerbsTable);
  document.querySelectorAll("[data-verb-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-verb-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.verb_filter = btn.dataset.verbFilter;
      renderVerbsTable();
    });
  });

  document.getElementById("verb-check-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("verb-check-input").value.trim();
    if (!input) return;
    const out = document.getElementById("verb-check-result");
    out.hidden = false;
    out.textContent = `Checking with ${getTutorProfile().name}...`;
    try {
      const data = await callChatApi({
        message: input,
        mode: "verb_check",
        mistake_count: state.mistake_count,
        ui_lang: state.ui_language
      });
      out.textContent = `${noEmoji(data.english_reply)}\n\nID · ${noEmoji(data.indo_translation)}\n${noEmoji(data.grammar_tip_id)}`;
      out.style.whiteSpace = "pre-line";
    } catch (err) {
      out.textContent = `Error: ${err.message}`;
    }
  });

  // IELTS Subtabs
  document.querySelectorAll("[data-ielts-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-ielts-tab]").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".ielts-subpanel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`ielts-${btn.dataset.ieltsTab}`).classList.add("active");
    });
  });

  document.getElementById("btn-new-speaking-q").addEventListener("click", () => {
    const part = document.getElementById("ielts-part-select").value;
    const list = SPEAKING_PROMPTS[part] || SPEAKING_PROMPTS["1"];
    const picked = list[Math.floor(Math.random() * list.length)];
    document.getElementById("ielts-speaking-prompt").textContent = picked;
    if (state.auto_speak) speakText(picked, "en-US");
  });

  document.getElementById("ielts-speaking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const ans = document.getElementById("ielts-speaking-input").value.trim();
    if (!ans) return;
    const out = document.getElementById("ielts-speaking-result");
    out.hidden = false;
    out.textContent = "Evaluating speaking response...";
    try {
      const data = await callChatApi({
        message: ans,
        mode: "ielts_speaking",
        ielts_part: document.getElementById("ielts-part-select").value,
        ui_lang: state.ui_language
      });
      out.textContent = `${noEmoji(data.english_reply)}\n\nID · ${noEmoji(data.indo_translation)}\n${noEmoji(data.grammar_tip_id)}`;
      out.style.whiteSpace = "pre-line";
      if (state.auto_speak) speakText(data.english_reply, "en-US");
    } catch (err) {
      out.textContent = `Error: ${err.message}`;
    }
  });

  const writingInput = document.getElementById("ielts-writing-input");
  writingInput.addEventListener("input", () => {
    const words = writingInput.value.trim() ? writingInput.value.trim().split(/\s+/).length : 0;
    document.getElementById("word-count").textContent = `${words} words`;
  });

  document.getElementById("btn-grade-writing").addEventListener("click", async () => {
    const essay = writingInput.value.trim();
    if (!essay) return;
    const out = document.getElementById("ielts-writing-result");
    out.hidden = false;
    out.textContent = "Grading IELTS essay...";
    try {
      const data = await callChatApi({
        message: essay,
        mode: "ielts_writing",
        ui_lang: state.ui_language
      });
      out.textContent = "";
      if (data.band_score !== null) {
        const badge = document.createElement("div");
        badge.className = "band-badge";
        badge.textContent = `Estimated Band Score: ${data.band_score.toFixed(1)}`;
        out.appendChild(badge);
      }
      const feedback = document.createElement("p");
      feedback.style.whiteSpace = "pre-line";
      feedback.textContent = `${noEmoji(data.english_reply)}\n\nID · ${noEmoji(data.indo_translation)}\n\n${noEmoji(data.grammar_tip_id)}`;
      out.appendChild(feedback);
    } catch (err) {
      out.textContent = `Error: ${err.message}`;
    }
  });

  document.getElementById("btn-switch-passage").addEventListener("click", () => {
    state.reading_index += 1;
    renderReadingDrill();
  });

  document.getElementById("btn-check-reading").addEventListener("click", () => {
    const passage = READING_PASSAGES[state.reading_index % READING_PASSAGES.length];
    const out = document.getElementById("reading-result");
    out.hidden = false;
    out.textContent = "";
    let score = 0;

    passage.questions.forEach((item, idx) => {
      const checked = document.querySelector(`input[name="reading-q-${idx}"]:checked`);
      const userAns = checked ? checked.value : "No answer";
      const ok = userAns === item.answer;
      if (ok) score += 1;

      const p = document.createElement("p");
      p.textContent = `Q${idx + 1} (${ok ? "Correct" : "Incorrect"}) · Your answer: ${userAns} (Correct: ${item.answer}) — ${item.exp}`;
      out.appendChild(p);
    });

    const totalP = document.createElement("strong");
    totalP.textContent = `Score: ${score} / ${passage.questions.length}`;
    out.prepend(totalP);
  });

  // Ranked Tryout listeners
  document.getElementById("btn-start-tryout").addEventListener("click", startRankedTryout);
  document.getElementById("btn-submit-tryout").addEventListener("click", submitRankedTryout);

  // Initial Boot
  initializeAuthUI();
  applyLanguage("id");
  loadChatProviders();
  loadVoiceProviders();
  loadTryoutStats();
  loadVerbs();
  renderReadingDrill();
  loadLeaderboard();
  restoreTryoutSession();

  // Welcome message from the selected voice tutor
  appendAiBubble({
    english_reply: `Hey there! I'm ${getTutorProfile().name}, your bilingual English & IELTS tutor. Say anything in English or Indonesian—let's practice!`,
    indo_translation: `Halo! Aku ${getTutorProfile().name}, tutor bahasa Inggris & IELTS bilingual kamu. Ketik apa saja dalam bahasa Inggris atau Indonesia—yuk latihan!`,
    grammar_tip_id: "Tips: Klik 'Artikan / Explain in Indo' di setiap balasan untuk melihat terjemahan & penjelasan grammar.",
    current_mood: "chill",
    isWelcome: true
  });
});
