import { getProfile, updateProfile } from "../profile.js";
import { speakMandarin } from "../utils/mandarinVoice.js";
import { showToast } from "../utils/toast.js";
import { audio } from "../audioEngine.js";

const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const VOICE_PHRASES = [
  // Greetings & Daily Introductions
  { id: "v1",  pack: "Greetings · 问候",  zh: "你好，很高兴认识你",     py: "Nǐ hǎo, hěn gāoxìng rènshi nǐ",     en: "Hello, nice to meet you! · Rất vui được gặp bạn!" },
  { id: "v2",  pack: "Greetings · 问候",  zh: "请问你叫什么名字",       py: "Qǐngwèn nǐ jiào shénme míngzi",     en: "May I ask what your name is? · Xin hỏi bạn tên gì?" },
  { id: "v9",  pack: "Greetings · 问候",  zh: "好久不见，最近怎么样",   py: "Hǎojiǔ bùjiàn, zuìjìn zěnmeyàng",   en: "Long time no see, how have you been? · Lâu rồi không gặp!" },
  // Food, Boba & Restaurants
  { id: "v3",  pack: "Food & Boba · 美食", zh: "我要一杯珍珠奶茶",       py: "Wǒ yào yì bēi zhēnzhū nǎichá",      en: "I’d like a cup of bubble tea. · Cho tôi 1 ly trà sữa trân châu." },
  { id: "v4",  pack: "Food & Boba · 美食", zh: "小笼包真好吃",           py: "Xiǎolóngbāo zhēn hǎochī",           en: "Xiao long bao is really delicious! · Tiểu long bao ngon quá!" },
  { id: "v10", pack: "Food & Boba · 美食", zh: "少糖少冰，谢谢",         py: "Shǎo táng shǎo bīng, xièxie",       en: "Less sugar, less ice, thank you. · Ít đường ít đá, cảm ơn." },
  { id: "v11", pack: "Food & Boba · 美食", zh: "买单，请问怎么付款",     py: "Mǎidān, qǐngwèn zěnme fùkuǎn",      en: "Check please — how can I pay? · Tính tiền, thanh toán sao ạ?" },
  // Shopping & Fashion
  { id: "v5",  pack: "Shopping · 购物",   zh: "这件衣服多少钱",         py: "Zhè jiàn yīfu duōshao qián",        en: "How much is this piece of clothing? · Cái áo này bao nhiêu tiền?" },
  { id: "v6",  pack: "Shopping · 购物",   zh: "太贵了可以便宜一点吗",   py: "Tài guì le, kěyǐ piányi yìdiǎn ma", en: "Too expensive — can it be cheaper? · Đắt quá, giảm chút được không?" },
  { id: "v12", pack: "Shopping · 购物",   zh: "我可以试穿这件吗",       py: "Wǒ kěyǐ shìchuān zhè jiàn ma",      en: "Can I try this one on? · Tôi có thể mặc thử cái này không?" },
  // Shanghai & Travel
  { id: "v7",  pack: "Shanghai · 上海",   zh: "外滩的夜景真漂亮",       py: "Wàitān de yèjǐng zhēn piàoliang",   en: "The Bund night view is gorgeous! · Cảnh đêm Bến Thượng Hải đẹp quá!" },
  { id: "v13", pack: "Shanghai · 上海",   zh: "请问地铁站在哪里",       py: "Qǐngwèn dìtiězhàn zài nǎlǐ",        en: "Excuse me, where is the subway station? · Ga tàu điện ở đâu ạ?" },
  { id: "v14", pack: "Shanghai · 上海",   zh: "我要去陆家嘴",           py: "Wǒ yào qù Lùjiāzuǐ",                en: "I want to go to Lujiazui. · Tôi muốn đi Lục Gia Chủy." },
  // Making Friends
  { id: "v8",  pack: "Friends · 交友",    zh: "我们一起去玩吧",         py: "Wǒmen yìqǐ qù wán ba",              en: "Let’s go hang out together! · Mình cùng đi chơi nhé!" },
  { id: "v15", pack: "Friends · 交友",    zh: "可以加你微信吗",         py: "Kěyǐ jiā nǐ Wēixìn ma",             en: "Can I add your WeChat? · Kết bạn WeChat nhé?" },
  { id: "v16", pack: "Friends · 交友",    zh: "你平时喜欢做什么",       py: "Nǐ píngshí xǐhuan zuò shénme",      en: "What do you like doing in your free time? · Bạn thích làm gì lúc rảnh?" },
  // Cafe & Nightlife
  { id: "v17", pack: "Cafe & Bar · 音乐", zh: "这里的音乐真好听",       py: "Zhèlǐ de yīnyuè zhēn hǎotīng",      en: "The music here sounds amazing! · Nhạc ở đây hay quá!" },
  { id: "v18", pack: "Cafe & Bar · 音乐", zh: "干杯，祝你开心",         py: "Gānbēi, zhù nǐ kāixīn",             en: "Cheers, wishing you happiness! · Cạn ly, chúc bạn vui vẻ!" },
  { id: "v19", pack: "Cafe & Bar · 音乐", zh: "我想要一杯冰美式",       py: "Wǒ xiǎng yào yì bēi bīng měishì",   en: "I’d like an iced Americano. · Cho tôi 1 ly Americano đá." },
  // Daily Reactions & Slang
  { id: "v20", pack: "Slang · 口语",      zh: "太棒了，真的吗",         py: "Tài bàng le, zhēn de ma",           en: "Awesome — really?! · Tuyệt quá, thật sao?!" },
  { id: "v21", pack: "Slang · 口语",      zh: "没关系，慢慢来",         py: "Méi guānxi, mànmàn lái",            en: "No worries, take your time! · Không sao đâu, cứ từ từ nhé!" },
  { id: "v22", pack: "Slang · 口语",      zh: "太厉害了，佩服佩服",     py: "Tài lìhai le, pèifú pèifú",         en: "So impressive, huge respect! · Đỉnh quá, quá khâm phục!" },
  // Classroom & Study
  { id: "v23", pack: "Study · 学习",      zh: "这个汉字怎么读",         py: "Zhège hànzì zěnme dú",              en: "How do you pronounce this Chinese character? · Chữ Hán này đọc sao?" },
  { id: "v24", pack: "Study · 学习",      zh: "请再说一遍可以吗",       py: "Qǐng zài shuō yíbiàn kěyǐ ma",      en: "Could you please say that again? · Bạn nói lại lần nữa được không?" },
];

const cleanZh = str => String(str || "").replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, "").toLowerCase();

function scoreUtterance(spoken, targetZh, targetPy) {
  const s = cleanZh(spoken);
  const t = cleanZh(targetZh);
  if (!s || !t) return 0;
  if (s === t || s.includes(t)) return 100;
  // Character overlap (works great for Chinese speech recognition!)
  let matched = 0;
  const targetChars = [...t];
  const pool = [...s];
  for (const ch of targetChars) {
    const idx = pool.indexOf(ch);
    if (idx !== -1) {
      matched += 1;
      pool.splice(idx, 1);
    }
  }
  let pct = Math.round((matched / targetChars.length) * 100);
  // Also allow pinyin typing fallback match
  const pClean = cleanZh(targetPy.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  if (pct < 60 && pClean && s.length >= 3) {
    const words = targetPy.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z]+/).filter(Boolean);
    const hit = words.filter(w => s.includes(w)).length;
    if (words.length) pct = Math.max(pct, Math.round((hit / words.length) * 100));
  }
  return Math.min(100, pct);
}

export function createVoiceSpeakingStudio(container, { onNpcSuccess } = {}) {
  let modal = null;
  let recognition = null;
  let listening = false;
  let activeNpc = null;
  let phraseIndex = 0;
  let lastHeard = "";
  let lastScore = null;
  let micError = "";
  let passedThisPhrase = false;

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function currentTarget() {
    if (activeNpc) {
      return {
        id: activeNpc.id,
        pack: activeNpc.name,
        zh: activeNpc.zh,
        py: activeNpc.py,
        en: activeNpc.en,
      };
    }
    return VOICE_PHRASES[phraseIndex % VOICE_PHRASES.length];
  }

  function stopListening() {
    listening = false;
    try { recognition?.stop(); } catch {}
    recognition = null;
  }

  function handleEvaluation(spokenText) {
    const target = currentTarget();
    lastHeard = spokenText;
    lastScore = scoreUtterance(spokenText, target.zh, target.py);
    if (lastScore >= 55) {
      audio.playCoinSound?.();
      if (!passedThisPhrase) {
        passedThisPhrase = true;
        const p = getProfile();
        const coinsGain = activeNpc ? 8 : 5;
        const xpGain = activeNpc ? 15 : 10;
        updateProfile({
          coins: (p.coins || 0) + coinsGain,
          xp: (p.xp || 0) + xpGain,
          voiceTotalSpoken: (p.voiceTotalSpoken || 0) + 1,
        });
        if (activeNpc && typeof onNpcSuccess === "function") {
          onNpcSuccess(activeNpc);
        } else {
          showToast(`🎤 Great Mandarin (${lastScore}%)! +◉ ${coinsGain} Coins · +${xpGain} XP`, "success", 2800);
        }
      }
    }
    render();
  }

  function startListening() {
    micError = "";
    if (!SpeechRec) {
      micError = "Live microphone speech recognition is best in Chrome / Edge / Safari. You can still type Pinyin/Hanzi or use Listen & Repeat below!";
      render();
      return;
    }
    stopListening();
    try {
      recognition = new SpeechRec();
      recognition.lang = "zh-CN";
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      listening = true;
      lastHeard = "";
      lastScore = null;
      render();

      recognition.onresult = event => {
        const res = event.results[event.results.length - 1];
        const transcript = res[0]?.transcript || "";
        lastHeard = transcript;
        if (res.isFinal) {
          let bestText = transcript;
          let bestPct = -1;
          const t = currentTarget();
          for (let i = 0; i < res.length; i++) {
            const cand = res[i]?.transcript || "";
            const sc = scoreUtterance(cand, t.zh, t.py);
            if (sc > bestPct) { bestPct = sc; bestText = cand; }
          }
          listening = false;
          handleEvaluation(bestText);
        } else {
          const liveEl = modal?.querySelector("[data-voice-live]");
          if (liveEl) liveEl.textContent = `Listening: "${transcript}"…`;
        }
      };
      recognition.onerror = err => {
        listening = false;
        micError = err.error === "not-allowed"
          ? "Microphone permission was blocked. Allow mic access or use Type / Self-Check below!"
          : `Mic stopped (${err.error || "try again"}). Speak clearly in Mandarin or use Type below.`;
        render();
      };
      recognition.onend = () => {
        if (listening) { listening = false; render(); }
      };
      recognition.start();
    } catch (err) {
      listening = false;
      micError = err.message || "Could not start microphone.";
      render();
    }
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "wm-arcade-backdrop";
    modal.id = "wm-voice-studio-modal";
    modal.hidden = true;
    modal.addEventListener("click", event => {
      if (event.target === modal || event.target.closest("[data-voice-close]")) { close(); return; }
      if (event.target.closest("[data-voice-hear]")) {
        speakMandarin(currentTarget().zh, 0.86);
        return;
      }
      if (event.target.closest("[data-voice-mic]")) {
        if (listening) { stopListening(); render(); }
        else startListening();
        return;
      }
      if (event.target.closest("[data-voice-next]")) {
        stopListening();
        activeNpc = null;
        phraseIndex = (phraseIndex + 1) % VOICE_PHRASES.length;
        lastHeard = ""; lastScore = null; micError = ""; passedThisPhrase = false;
        render();
        return;
      }
      if (event.target.closest("[data-voice-selfcheck]")) {
        stopListening();
        handleEvaluation(currentTarget().zh);
        return;
      }
      const packBtn = event.target.closest("[data-voice-idx]");
      if (packBtn) {
        stopListening();
        activeNpc = null;
        phraseIndex = Number(packBtn.dataset.voiceIdx) || 0;
        lastHeard = ""; lastScore = null; micError = ""; passedThisPhrase = false;
        render();
      }
    });
    modal.addEventListener("submit", event => {
      const form = event.target.closest("[data-voice-type-form]");
      if (!form) return;
      event.preventDefault();
      const input = form.querySelector("input");
      if (input?.value.trim()) {
        handleEvaluation(input.value.trim());
        input.value = "";
      }
    });
    (container || document.body).append(modal);
    return modal;
  }

  function render() {
    if (!modal) return;
    const t = currentTarget();
    const p = getProfile();
    const scoreClass = lastScore === null ? "" : lastScore >= 80 ? "is-great" : lastScore >= 55 ? "is-pass" : "is-retry";

    modal.innerHTML = `
      <section class="wm-arcade-card wm-voice-card" role="dialog" aria-modal="true" aria-label="Mandarin Voice Speaking Practice">
        <header class="wm-arcade-head">
          <div>
            <span class="wm-arcade-kicker">${activeNpc ? `SPEAKING TO ${h(activeNpc.name.toUpperCase())} · ❤️ +25 FRIENDSHIP` : `MANDARIN SPEAKING STUDIO · ${p.voiceTotalSpoken || 0} SPOKEN`}</span>
            <h2>🎤 Speak Chinese Live</h2>
          </div>
          <button type="button" class="wm-arcade-close" data-voice-close aria-label="Close">×</button>
        </header>

        <div class="wm-voice-prompt">
          <span class="wm-voice-pack-pill">${h(t.pack)}</span>
          <strong lang="zh">${h(t.zh)}</strong>
          <span class="wm-voice-py">${h(t.py)}</span>
          <small>${h(t.en)}</small>
          <button type="button" class="wm-chip-btn is-on" data-voice-hear>🔊 Hear Native Pronunciation</button>
        </div>

        <div class="wm-voice-mic-area">
          <button type="button" class="wm-mic-big-btn ${listening ? "is-listening" : ""}" data-voice-mic>
            <span>${listening ? "🎙️" : "🎤"}</span>
            <b>${listening ? "Listening… Tap to Stop" : "Tap & Say It in Chinese"}</b>
          </button>
          <p class="wm-voice-live" data-voice-live>${listening ? "Speak Mandarin clearly into your mic…" : micError ? h(micError) : "Match 55%+ to earn ◉ Coins, XP & NPC Hearts!"}</p>
        </div>

        ${lastScore !== null ? `
          <div class="wm-voice-result ${scoreClass}">
            <div class="wm-voice-score-ring">${lastScore}%</div>
            <div>
              <b>${lastScore >= 80 ? "🌟 Awesome Pronunciation! 太棒了!" : lastScore >= 55 ? "✓ Nice! Understood in Shanghai!" : "Almost! Listen once and try again"}</b>
              <small>Heard: “${h(lastHeard)}”</small>
            </div>
          </div>` : ""}

        <form class="wm-voice-fallback" data-voice-type-form>
          <input type="text" placeholder="No mic? Type Hanzi or Pinyin (e.g. ni hao)…" autocomplete="off" />
          <button type="submit">Check</button>
          <button type="button" class="wm-chip-btn" data-voice-selfcheck title="Practice aloud & mark completed">✓ I Said It Aloud</button>
        </form>

        <div class="wm-voice-phrase-strip">
          ${VOICE_PHRASES.map((vp, idx) => `<button type="button" class="wm-chip-btn ${!activeNpc && idx === phraseIndex ? "is-on" : ""}" data-voice-idx="${idx}">${h(vp.zh.slice(0, 5))}</button>`).join("")}
        </div>

        <div class="wm-arcade-footer-btns">
          <button type="button" class="wm-arcade-primary" data-voice-next>Next Phrase →</button>
          <button type="button" class="wm-arcade-secondary" data-voice-close>Done</button>
        </div>
      </section>`;
  }

  function open({ npc = null } = {}) {
    ensureModal();
    stopListening();
    activeNpc = npc;
    lastHeard = "";
    lastScore = null;
    micError = "";
    passedThisPhrase = false;
    modal.hidden = false;
    render();
    speakMandarin(currentTarget().zh, 0.88);
  }

  function close() {
    stopListening();
    if (modal) modal.hidden = true;
  }

  return { open, close, get isOpen() { return Boolean(modal && !modal.hidden); } };
}
