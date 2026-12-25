(() => {
  const $ = (id) => document.getElementById(id);

  const state = {
    listening: false,
    recognition: null,
    history: [],
    zoom: 1,
    lastSource: "",
    lastTarget: "",
    translatingId: 0
  };

  // --- Tabs ---
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  // --- Theme Toggle (Default: Light Mode) ---
  $("themeToggleBtn").addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark");
    $("themeToggleBtn").textContent = isDark ? "☀️ Light" : "🌙 Dark";
  });

  // --- Text Zoom ---
  function applyZoom(val) {
    state.zoom = Math.min(1.5, Math.max(0.8, Math.round(val * 10) / 10));
    document.documentElement.style.setProperty("--font-scale", String(state.zoom));
    $("zoomLabel").textContent = Math.round(state.zoom * 100) + "%";
  }
  $("zoomInBtn").addEventListener("click", () => applyZoom(state.zoom + 0.1));
  $("zoomOutBtn").addEventListener("click", () => applyZoom(state.zoom - 0.1));

  // --- Toast ---
  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2000);
  }

  // --- Status ---
  function setStatus(kind, text) {
    const badge = $("statusBadge");
    badge.className = "status " + kind;
    $("statusText").textContent = text;
  }

  // --- Direction Labels ---
  function getDirection() {
    const [src, dst] = $("directionSelect").value.split("-");
    return { src, dst };
  }
  function updateDirectionLabels() {
    const { src } = getDirection();
    const isRoman = $("scriptSelect").value === "roman";
    if (src === "en") {
      $("sourceLabel").textContent = "🔊 Spoken / Input Text (English)";
      $("targetLabel").textContent = isRoman
        ? "Punjabi Translation (WhatsApp Style)"
        : "Punjabi Translation (ਪੰਜਾਬੀ ਅਨੁਵਾਦ)";
    } else {
      $("sourceLabel").textContent = "🔊 Spoken / Input Text (Punjabi)";
      $("targetLabel").textContent = "Live English Translation";
    }
    if (state.listening) {
      stopListening();
      setTimeout(startListening, 200);
    }
  }
  $("directionSelect").addEventListener("change", updateDirectionLabels);
  $("scriptSelect").addEventListener("change", () => {
    updateDirectionLabels();
    if (state.lastSource) handleSentence(state.lastSource, false);
  });

  // --- Translation Engine (Google GTX public endpoint + MyMemory fallback) ---
  async function translateText(text, src, dst) {
    const clean = text.trim();
    if (!clean) return "";

    try {
      const url =
        "https://translate.googleapis.com/translate_a/single?client=gtx" +
        `&sl=${encodeURIComponent(src)}&tl=${encodeURIComponent(dst)}&dt=t&q=${encodeURIComponent(clean)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const joined = (data[0] || []).map((chunk) => chunk[0]).join("");
        if (joined) return joined;
      }
    } catch (_) {
      // fall through to backup provider
    }

    const fallbackUrl =
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}` +
      `&langpair=${encodeURIComponent(src)}|${encodeURIComponent(dst)}`;
    const res2 = await fetch(fallbackUrl);
    if (!res2.ok) throw new Error("Translation failed");
    const data2 = await res2.json();
    return data2?.responseData?.translatedText || "";
  }

  // --- Detect Dispatching Terms inside text ---
  function detectTerms(text) {
    const lower = " " + text.toLowerCase() + " ";
    const found = [];
    for (const item of DISPATCH_TERMS) {
      if (item.match.some((kw) => lower.includes(kw.toLowerCase()))) {
        found.push(item);
      }
    }
    return found.slice(0, 5);
  }

  function renderDetectedTerms(terms) {
    const box = $("detectedTermsBox");
    const list = $("detectedTermsList");
    if (!terms.length) {
      box.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    list.innerHTML = terms
      .map(
        (t) => `
        <div class="term-chip">
          <strong>${escapeHtml(t.term)} (${escapeHtml(t.pron)}):</strong>
          ${escapeHtml(t.short)} — ${escapeHtml(t.detail)}
        </div>`
      )
      .join("");
    box.classList.remove("hidden");
  }

  // Make formal/bookish Google Punjabi sound like everyday spoken Desi Punjabi used in dispatching
  function makeDesiPunjabi(text) {
    const swaps = [
      [/ਨਜ਼ਰਬੰਦੀ/g, "ਡਿਟੈਂਸ਼ਨ (ਵੇਟਿੰਗ ਦੇ ਪੈਸੇ)"],
      [/ਹੈ\? ਕੀ ਤੁਸੀਂ/g, "ਹੈ? ਕੀ ਤੁਸੀਂ"],
      [/ਉਪਲਬਧ/g, "ਖਾਲੀ (Available)"],
      [/ਭੁਗਤਾਨ ਕਰਦੇ ਹੋ/g, "ਪੇਮੈਂਟ ਦਿੰਦੇ ਹੋ"],
      [/ਭੁਗਤਾਨ ਕਰੋ/g, "ਪੇਮੈਂਟ ਕਰ ਦਿਓ"],
      [/ਭੁਗਤਾਨ/g, "ਪੇਮੈਂਟ"],
      [/ਕਿਰਪਾ ਕਰਕੇ/g, "ਪਲੀਜ਼"],
      [/ਪੁਸ਼ਟੀਕਰਨ|ਪੁਸ਼ਟੀ/g, "ਕਨਫ਼ਰਮੇਸ਼ਨ"],
      [/ਰੱਦ ਹੋ ਗਿਆ/g, "ਕੈਂਸਲ ਹੋ ਗਿਆ"],
      [/ਰੱਦ ਕਰੋ/g, "ਕੈਂਸਲ ਕਰੋ"],
      [/ਰੱਦ/g, "ਕੈਂਸਲ"],
      [/ਅਸਵੀਕਾਰ/g, "ਮਨ੍ਹਾ (Reject)"],
      [/ਮੁਹੱਈਆ/g, "ਦੇ"],
      [/ਦਰਾਂ/g, "ਰੇਟ"],
      [/ਤੁਹਾਡਾ ਧੰਨਵਾਦ/g, "ਥੈਂਕ ਯੂ"],
      [/ਧੰਨਵਾਦ/g, "ਥੈਂਕ ਯੂ"],
      [/ਮੈਂ ਸਮਝ ਨਹੀਂ ਸਕਿਆ/g, "ਮੈਨੂੰ ਸਮਝ ਨਹੀਂ ਲੱਗੀ"],
      [/ਦੁਬਾਰਾ ਦੁਹਰਾਓ/g, "ਦੁਬਾਰਾ ਬੋਲ ਦਿਓ"],
      [/ਭਾਰ/g, "ਵੇਟ"],
      [/ਤਾਪਮਾਨ/g, "ਟੈਂਪਰੇਚਰ"],
      [/ਵਸਤੂ/g, "ਮਾਲ (Commodity)"],
      [/ਸੰਪਰਕ ਕਰੋ/g, "ਕਾਲ/ਮੈਸੇਜ ਕਰੋ"],
      [/ਤੁਰੰਤ/g, "ਫ਼ੌਰਨ / ਜਲਦੀ"],
      [/ਅਜੇ ਵੀ/g, "ਹਜੇ ਵੀ"]
    ];
    let out = text;
    for (const [pattern, rep] of swaps) out = out.replace(pattern, rep);
    return out;
  }

  // Convert Gurmukhi Punjabi → Everyday WhatsApp-style Roman Punjabi (English letters)
  function gurmukhiToRoman(text) {
    // Whole-word natural spoken replacements first
    const wordMap = {
      "ਕੀ": "ki", "ਇਹ": "eh", "ਉਹ": "oh", "ਹੈ": "hai", "ਹਨ": "ne", "ਹੋ": "ho", "ਹਾਂ": "haan",
      "ਤੁਸੀਂ": "tusi", "ਤੁਹਾਡਾ": "tuhada", "ਤੁਹਾਡੀ": "tuhadi", "ਤੁਹਾਡੇ": "tuhade", "ਤੁਹਾਨੂੰ": "tuhanu",
      "ਮੈਂ": "main", "ਮੇਰਾ": "mera", "ਮੇਰੀ": "meri", "ਮੇਰੇ": "mere", "ਮੈਨੂੰ": "mainu", "ਅਸੀਂ": "asi",
      "ਸਾਡਾ": "saada", "ਸਾਡੀ": "sadi", "ਸਾਡੇ": "sade",
      "ਦਾ": "da", "ਦੇ": "de", "ਦੀ": "di", "ਦੀਆਂ": "diyan", "ਨੂੰ": "nu", "ਤੋਂ": "ton", "ਵਿੱਚ": "vich", "ਤੇ": "te", "'ਤੇ": "te",
      "ਅਤੇ": "te", "ਜਾਂ": "ya", "ਪਰ": "par", "ਜੇ": "je", "ਤਾਂ": "taan", "ਜੋ": "jo", "ਕਿ": "ke",
      "ਨਹੀਂ": "nahi", "ਨਾ": "na", "ਕੋਈ": "koi", "ਕੁਝ": "kujh", "ਸਭ": "sabh", "ਬਹੁਤ": "bahut", "ਥੋੜ੍ਹਾ": "thoda",
      "ਹਜੇ": "haje", "ਅਜੇ": "haje", "ਵੀ": "vi", "ਬਾਅਦ": "baad", "ਪਹਿਲਾਂ": "pehlan", "ਹੁਣ": "hun", "ਕਦੋਂ": "kadon", "ਕਿੱਥੇ": "kitthe",
      "ਕਿੰਨਾ": "kinna", "ਕਿੰਨੀ": "kinni", "ਕਿੰਨੇ": "kinne", "ਕਿਵੇਂ": "kivein", "ਕਿਉਂ": "kyon",
      "ਦੋ": "do", "ਇੱਕ": "ik", "ਤਿੰਨ": "tinn", "ਚਾਰ": "char", "ਪੰਜ": "panj",
      "ਘੰਟੇ": "ghante", "ਘੰਟਿਆਂ": "ghanteyan", "ਘੰਟਾ": "ghanta", "ਦਿਨ": "din", "ਰਾਤ": "raat", "ਸਮਾਂ": "time",
      "ਖਾਲੀ": "khali", "ਲੋਡ": "load", "ਟਰੱਕ": "truck", "ਡਰਾਈਵਰ": "driver", "ਬ੍ਰੋਕਰ": "broker", "ਰੇਟ": "rate",
      "ਪੈਸੇ": "paise", "ਪੈਸਾ": "paisa", "ਦਿੰਦੇ": "dinde", "ਦਿੰਦਾ": "dinda", "ਦਿੰਦੀ": "dindi", "ਦੇਣਾ": "dena", "ਦਿਓ": "deo",
      "ਲੈ": "le", "ਲੈਂਦੇ": "lende", "ਕਰ": "kar", "ਕਰੋ": "karo", "ਕਰਦੇ": "karde", "ਕਰਦਾ": "karda", "ਕਰਨੀ": "karni",
      "ਭੇਜ": "bhej", "ਭੇਜੋ": "bhejo", "ਮਿਲ": "mil", "ਮਿਲਦਾ": "milda", "ਮਿਲਣਗੇ": "milange",
      "ਪਹੁੰਚ": "pahunch", "ਪਹੁੰਚਣ": "pahunchan", "ਗਿਆ": "gaya", "ਗਈ": "gayi", "ਗਏ": "gaye",
      "ਹੁੰਦਾ": "hunda", "ਹੁੰਦੀ": "hundi", "ਹੁੰਦੇ": "hunde", "ਸਕਦੇ": "sakde", "ਸਕਦਾ": "sakda", "ਚਾਹੀਦਾ": "chahida",
      "ਵਾਧੂ": "extra", "ਵੇਟਿੰਗ": "waiting", "ਡਿਟੈਂਸ਼ਨ": "detention", "ਪੇਮੈਂਟ": "payment", "ਪਲੀਜ਼": "please",
      "ਥੈਂਕ": "thank", "ਯੂ": "you", "ਕਨਫ਼ਰਮੇਸ਼ਨ": "confirmation", "ਕੈਂਸਲ": "cancel", "ਮਾਲ": "maal", "ਵੇਟ": "weight",
      "ਟੈਂਪਰੇਚਰ": "temperature", "ਟੋਨੂ": "TONU", "ਲੇਅਓਵਰ": "layover", "ਲੰਪਰ": "lumper", "ਡਿਲੀਵਰੀ": "delivery", "ਪਿਕਅੱਪ": "pickup",
      "ਕਾਲ": "call", "ਈਮੇਲ": "email", "ਸਾਈਨ": "sign", "ਫੋਟੋ": "photo", "ਫ਼ੋਟੋ": "photo", "ਕਾਗਜ਼": "paper",
      "ਕਿੱਦਾਂ": "kiddan", "ਵਧੀਆ": "vadiya", "ਠੀਕ": "theek", "ਹਾਂਜੀ": "haanji", "ਸਮਝ": "samajh", "ਲੱਗੀ": "laggi",
      "ਆਪਣਾ": "apna", "ਆਪਣੇ": "apne", "ਆਪਣੀ": "apni", "ਨਵਾਂ": "nava", "ਨਵੇਂ": "nave", "ਪੱਕਾ": "pakka", "ਸਹੀ": "sahi", "ਗੱਲ": "gal",
      "ਰਿਹਾ": "reha", "ਰਹੀ": "rahi", "ਰਹੇ": "rahe", "ਜਲਦੀ": "jaldi", "ਹੌਲੀ": "hauli", "ਦੁਬਾਰਾ": "dobara", "ਬੋਲ": "bol", "ਦੱਸ": "dass", "ਦੱਸੋ": "dasso",
      "ਮਾਫ਼": "maaf", "ਕਰਨਾ": "karna", "ਮਾਲਕ": "malik", "ਕੰਪਨੀ": "company", "ਸ਼ਹਿਰ": "shehar", "ਥਾਂ": "thaan", "ਕੰਮ": "kamm", "ਸ਼ੁਰੂ": "shuru",
      "ਹੋਵੇਗਾ": "hovega", "ਹੋਵੇਗੀ": "hovegi", "ਹੋਵੇ": "hove", "ਪਵੇਗਾ": "pavega", "ਪਵੇ": "pave", "ਕਰਾਂਗਾ": "karanga", "ਭੇਜਾਂਗਾ": "bhejanga",
      "ਇੰਤਜ਼ਾਰ": "wait", "ਉਡੀਕ": "wait", "ਬਣ": "ban", "ਗੱਲਬਾਤ": "galbaat", "ਹੋਰ": "hor", "ਬਾਰੇ": "baare", "ਲਈ": "lai", "ਨਾਲ": "naal", "ਬਿਨਾਂ": "bina"
    };

    const cons = {
      "ਕ":"k","ਖ":"kh","ਗ":"g","ਘ":"gh","ਙ":"ng",
      "ਚ":"ch","ਛ":"chh","ਜ":"j","ਝ":"jh","ਞ":"ny",
      "ਟ":"t","ਠ":"th","ਡ":"d","ਢ":"dh","ਣ":"n",
      "ਤ":"t","ਥ":"th","ਦ":"d","ਧ":"dh","ਨ":"n",
      "ਪ":"p","ਫ":"ph","ਬ":"b","ਭ":"bh","ਮ":"m",
      "ਯ":"y","ਰ":"r","ਲ":"l","ਵ":"v","ੜ":"r",
      "ਸ਼":"sh","ਖ਼":"kh","ਗ਼":"gh","ਜ਼":"z","ਫ਼":"f","ਲ਼":"l",
      "ਸ":"s","ਹ":"h"
    };
    const vowels = {
      "ਅ":"a","ਆ":"aa","ਇ":"i","ਈ":"ee","ਉ":"u","ਊ":"oo","ਏ":"e","ਐ":"ai","ਓ":"o","ਔ":"au"
    };
    const matras = {
      "ਾ":"a","ਿ":"i","ੀ":"i","ੁ":"u","ੂ":"oo","ੇ":"e","ੈ":"ai","ੋ":"o","ੌ":"au","ੰ":"n","ਂ":"n","ੱ":"","੍":""
    };

    const hasGurmukhi = (s) => /[\u0A00-\u0A7F]/.test(s);

    function translitWord(w) {
      if (!hasGurmukhi(w)) return w;
      if (wordMap[w]) return wordMap[w];
      let out = "";
      for (let i = 0; i < w.length; i++) {
        const ch = w[i];
        const next = w[i + 1] || "";
        // nukta pair (e.g. ਜ਼, ਫ਼)
        if (next === "਼" && cons[ch + next]) {
          const c = cons[ch + next];
          const n2 = w[i + 2] || "";
          out += c;
          if (!matras.hasOwnProperty(n2) && i + 2 < w.length && hasGurmukhi(n2)) out += "a";
          i++;
          continue;
        }
        if (ch === "਼") continue;
        if (vowels[ch]) {
          out += vowels[ch];
        } else if (cons[ch]) {
          out += cons[ch];
          if (matras.hasOwnProperty(next)) {
            // matra handles vowel
          } else if (next && hasGurmukhi(next) && !vowels[next] && next !== "਼") {
            out += "a";
          }
        } else if (matras.hasOwnProperty(ch)) {
          out += matras[ch];
        } else if (ch === "।") {
          out += ".";
        } else {
          out += ch;
        }
      }
      return out.replace(/aa$/,"a").replace(/nn+/g,"n");
    }

    return text
      .split(/(\s+|[.,?!():;]+)/)
      .map((tok) => translitWord(tok))
      .join("")
      .replace(/\s+\./g, ".")
      .replace(/\s+\?/g, "?")
      .replace(/\s{2,}/g, " ")
      .replace(/(^|[.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase())
      .trim();
  }

  // --- Handle Completed Sentence ---
  async function handleSentence(text, pushToHistory = true) {
    const clean = text.trim();
    if (!clean) return;

    const { src, dst } = getDirection();
    const isRoman = $("scriptSelect").value === "roman";
    state.lastSource = clean;
    const reqId = ++state.translatingId;
    $("translationOutput").textContent = "Translating...";

    // Highlight matching dispatch terms immediately from English source
    const terms = src === "en" ? detectTerms(clean) : [];
    renderDetectedTerms(terms);

    try {
      let translated = await translateText(clean, src, dst);
      if (reqId !== state.translatingId) return;
      if (dst === "pa" && translated) {
        translated = makeDesiPunjabi(translated);
        if (isRoman) {
          translated = gurmukhiToRoman(translated);
        }
      }
      state.lastTarget = translated;
      $("translationOutput").textContent = translated || "No translation returned.";

      if (src !== "en") {
        renderDetectedTerms(detectTerms(translated));
      }

      if (pushToHistory && translated) {
        addHistory(clean, translated);
      }

      if ($("autoSpeakToggle") && $("autoSpeakToggle").checked && translated) {
        speakText(translated, dst === "en" ? "en-US" : "pa-IN");
      }
    } catch (err) {
      if (reqId !== state.translatingId) return;
      $("translationOutput").textContent =
        "Could not reach the translation server. Please check your internet connection.";
      setStatus("error", "Translation Error");
    }
  }

  function addHistory(source, target) {
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    state.history.unshift({ time, source, target });
    if (state.history.length > 40) state.history.pop();
    renderHistory();
  }

  function renderHistory() {
    $("historyCount").textContent = String(state.history.length);
    const list = $("historyList");
    if (!state.history.length) {
      list.innerHTML = `<div class="empty-state">No sentences translated yet.</div>`;
      return;
    }
    list.innerHTML = state.history
      .map(
        (item) => `
        <div class="history-item">
          <div class="time">${escapeHtml(item.time)}</div>
          <div class="src">${escapeHtml(item.source)}</div>
          <div class="dst">${escapeHtml(item.target)}</div>
        </div>`
      )
      .join("");
  }

  // --- Speech Recognition (Web Speech API) ---
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    const warn = $("browserWarn");
    warn.textContent =
      "ਤੁਹਾਡੇ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਲਾਈਵ ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਸਪੀਚ ਰਿਕੋਗਨੀਸ਼ਨ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ Google Chrome ਜਾਂ Microsoft Edge ਵਰਤੋ (ਟਾਈਪ/ਪੇਸਟ ਅਨੁਵਾਦ ਫਿਰ ਵੀ ਚੱਲੇਗਾ)।";
    warn.classList.remove("hidden");
  }

  function startListening() {
    if (!SpeechRec) {
      showToast("ਕਿਰਪਾ ਕਰਕੇ Chrome ਵਰਤੋ");
      return;
    }
    const { src } = getDirection();
    const rec = new SpeechRec();
    rec.lang = src === "en" ? "en-US" : "pa-IN";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => {
      state.listening = true;
      $("startStopBtn").classList.add("recording");
      $("startStopText").textContent = "Stop Listening";
      setStatus("listening", "Listening... (Live)");
    };

    rec.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      $("liveInterim").textContent = interim ? "Hearing: " + interim : "";
      if (finalText.trim()) {
        const prev = $("manualInput").value.trim();
        $("manualInput").value = prev ? prev + "\n" + finalText.trim() : finalText.trim();
        handleSentence(finalText.trim(), true);
      }
    };

    rec.onerror = (e) => {
      if (e.error === "no-speech") return;
      if (e.error === "not-allowed") {
        setStatus("error", "Mic Permission Denied");
        showToast("Please allow Microphone access!");
        stopListening();
        return;
      }
      setStatus("error", "Error: " + e.error);
    };

    rec.onend = () => {
      // Auto-restart while user wants continuous listening
      if (state.listening) {
        try {
          rec.start();
        } catch (_) {}
      }
    };

    state.recognition = rec;
    try {
      rec.start();
    } catch (_) {
      setStatus("error", "ਮਾਈਕ ਸ਼ੁਰੂ ਨਹੀਂ ਹੋਇਆ");
    }
  }

  function stopListening() {
    state.listening = false;
    if (state.recognition) {
      try {
        state.recognition.stop();
      } catch (_) {}
      state.recognition = null;
    }
    $("startStopBtn").classList.remove("recording");
    $("startStopText").textContent = "Start Listening";
    $("liveInterim").textContent = "";
    setStatus("idle", "Ready");
  }

  $("startStopBtn").addEventListener("click", () => {
    if (state.listening) stopListening();
    else startListening();
  });

  $("translateManualBtn").addEventListener("click", () => {
    const val = $("manualInput").value.trim();
    if (!val) return showToast("Please enter a sentence first");
    handleSentence(val, true);
  });

  $("clearBtn").addEventListener("click", () => {
    $("manualInput").value = "";
    $("liveInterim").textContent = "";
    $("translationOutput").textContent = "Cleared. Speak or type a new sentence.";
    renderDetectedTerms([]);
    state.lastSource = "";
    state.lastTarget = "";
  });

  // --- Copy & Speak ---
  async function copyText(txt, label) {
    if (!txt) return showToast("Nothing to copy");
    try {
      await navigator.clipboard.writeText(txt);
      showToast(label + " copied!");
    } catch (_) {
      showToast("Could not copy");
    }
  }
  // --- Smart Natural Voice Selector (Prioritizes Edge Natural / Google Human Voices) ---
  function scoreVoice(v, targetPrefix) {
    const n = v.name.toLowerCase();
    const l = v.lang.toLowerCase();
    let score = 0;
    if (!l.startsWith(targetPrefix)) return -1;
    if (l === "en-us" || l === "pa-in") score += 20;
    if (n.includes("natural")) score += 100;       // Microsoft Edge AI Natural voices (most human!)
    if (n.includes("online")) score += 40;
    if (n.includes("google")) score += 80;         // Chrome Google voices (smooth!)
    if (n.includes("aria") || n.includes("jenny") || n.includes("guy") || n.includes("ava") || n.includes("andrew")) score += 35;
    if (n.includes("neerja") || n.includes("prabhat")) score += 30;
    if (n.includes("desktop")) score -= 25;        // Penalize old robotic Windows David/Zira
    if (n.includes("david") || n.includes("zira")) score -= 15;
    return score;
  }

  function populateVoices() {
    const sel = $("voiceSelect");
    if (!sel || !("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    const englishVoices = voices
      .filter((v) => v.lang.toLowerCase().startsWith("en") || v.lang.toLowerCase().startsWith("pa"))
      .sort((a, b) => {
        const sa = Math.max(scoreVoice(a, "en"), scoreVoice(a, "pa"));
        const sb = Math.max(scoreVoice(b, "en"), scoreVoice(b, "pa"));
        return sb - sa;
      });
    const prev = sel.value;
    sel.innerHTML = `<option value="">Auto Best Voice (Human-like)</option>`;
    for (const v of englishVoices) {
      const opt = document.createElement("option");
      opt.value = v.name;
      const cleanName = v.name
        .replace("Microsoft ", "")
        .replace(" Online (Natural)", " ★ Natural")
        .replace(" Desktop", " (Robotic)");
      opt.textContent = `${cleanName} [${v.lang}]`;
      sel.appendChild(opt);
    }
    if (prev && [...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }

  if ("speechSynthesis" in window) {
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }
  if ($("voiceSelect")) {
    $("voiceSelect").addEventListener("change", () => {
      speakText("Hi, I'm calling about your posted load. Is it still available?", "en-US");
    });
  }

  function pickBestVoice(lang) {
    const voices = window.speechSynthesis.getVoices() || [];
    const chosenName = $("voiceSelect") ? $("voiceSelect").value : "";
    const targetPrefix = lang.toLowerCase().split("-")[0];
    if (chosenName) {
      const chosen = voices.find((v) => v.name === chosenName);
      if (chosen && chosen.lang.toLowerCase().startsWith(targetPrefix)) return chosen;
    }
    const ranked = voices
      .filter((v) => v.lang.toLowerCase().startsWith(targetPrefix))
      .sort((a, b) => scoreVoice(b, targetPrefix) - scoreVoice(a, targetPrefix));
    return ranked[0] || null;
  }

  function speakText(text, lang) {
    if (!text) return;
    if (!("speechSynthesis" in window)) return showToast("Speech not supported");
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const targetPrefix = lang.toLowerCase().split("-")[0];
    const match = pickBestVoice(lang);
    if (match) {
      u.voice = match;
      u.lang = match.lang;
    } else if (targetPrefix === "pa") {
      showToast("No Punjabi voice installed on Windows/Chrome yet — text is shown on screen.");
      return;
    } else {
      u.lang = lang;
    }
    u.rate = 0.96;
    u.pitch = 1.0;
    window.speechSynthesis.speak(u);
  }

  $("copySourceBtn").addEventListener("click", () => copyText($("manualInput").value || state.lastSource, "Text"));
  $("copyTargetBtn").addEventListener("click", () => copyText(state.lastTarget, "Translation"));
  $("speakTargetBtn").addEventListener("click", () => {
    const { dst } = getDirection();
    speakText(state.lastTarget, dst === "en" ? "en-US" : "pa-IN");
  });

  // --- Render Quick Broker Replies ---
  function renderReplies() {
    $("repliesGrid").innerHTML = BROKER_REPLIES.map(
      (r, i) => `
      <div class="reply-card">
        <div class="en-text">${escapeHtml(r.en)}</div>
        <div class="pron-text">🗣️ ${escapeHtml(r.pron)}</div>
        <div class="pa-text">${escapeHtml(r.pa)}</div>
        <div class="card-btns">
          <button class="mini-btn" data-speak="${i}">🔊 Speak</button>
          <button class="mini-btn" data-copy="${i}">📋 Copy</button>
        </div>
      </div>`
    ).join("");

    $("repliesGrid").querySelectorAll("[data-speak]").forEach((btn) => {
      btn.addEventListener("click", () => {
        speakText(BROKER_REPLIES[Number(btn.dataset.speak)].en, "en-US");
      });
    });
    $("repliesGrid").querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyText(BROKER_REPLIES[Number(btn.dataset.copy)].en, "English phrase");
      });
    });
  }

  // --- Render Searchable Detailed Dictionary ---
  function renderDictionary() {
    const q = $("dictSearch").value.trim().toLowerCase();
    const cat = $("dictCategory").value;
    const filtered = DISPATCH_TERMS.filter((t) => {
      const catOk = cat === "all" || t.cat === cat;
      const qOk =
        !q ||
        t.term.toLowerCase().includes(q) ||
        t.pron.toLowerCase().includes(q) ||
        t.short.toLowerCase().includes(q) ||
        t.detail.toLowerCase().includes(q);
      return catOk && qOk;
    });

    $("dictStats").textContent = `Showing ${filtered.length} dispatching terms with detailed Punjabi explanations`;
    $("dictGrid").innerHTML = filtered
      .map(
        (t) => `
        <div class="dict-card">
          <div class="dict-top">
            <div class="dict-term">${escapeHtml(t.term)}</div>
            <span class="cat-badge">${escapeHtml(CAT_LABELS[t.cat] || t.cat)}</span>
          </div>
          <div class="dict-pron">🗣️ ਉਚਾਰਨ: ${escapeHtml(t.pron)}</div>
          <div class="dict-short">${escapeHtml(t.short)}</div>
          <div class="dict-detail">${escapeHtml(t.detail)}</div>
          <div class="dict-example">${escapeHtml(t.example)}</div>
        </div>`
      )
      .join("");
  }

  $("dictSearch").addEventListener("input", renderDictionary);
  $("dictCategory").addEventListener("change", renderDictionary);

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  renderReplies();
  renderDictionary();
})();
