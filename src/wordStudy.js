// ============================================================================
// EASY 1-TAP CHINESE WORD STUDY FLASHCARD & QUICK QUIZ DRAWER (📖 轻松学中文)
// Automatically collects every food, drink, and club word the player orders,
// plus curated Shanghai Café, Street Food, Club, and Everyday packs!
// ============================================================================

import { audio } from "./audioEngine.js";
import { getProfile, updateProfile } from "./profile.js";
import { speakMandarin } from "./utils/mandarinVoice.js";

const ORDERED_KEY = "worldmates-ordered-foods-v1";

const WORD_PACKS = {
  cafe: [
    { hanzi: "咖啡", pinyin: "kā fēi", meaning: "Coffee", emoji: "☕", example: "我要一杯咖啡，谢谢！" },
    { hanzi: "开心果拿铁", pinyin: "kāi xīn guǒ ná tiě", meaning: "Pistachio Latte", emoji: "🥛", example: "我要一杯冰开心果拿铁。" },
    { hanzi: "生椰拿铁", pinyin: "shēng yē ná tiě", meaning: "Coconut Latte", emoji: "🥥", example: "生椰拿铁非常好喝！" },
    { hanzi: "蝴蝶酥", pinyin: "hú dié sū", meaning: "Butterfly Pastry", emoji: "🦋", example: "蝴蝶酥刚刚烤好，真香！" },
    { hanzi: "牛角包", pinyin: "niú jiǎo bāo", meaning: "Butter Croissant", emoji: "🥐", example: "请帮我加热一下牛角包。" },
    { hanzi: "珍珠奶茶", pinyin: "zhēn zhū nǎi chá", meaning: "Bubble Tea / Boba", emoji: "🧋", example: "我要少糖、少冰的珍珠奶茶。" },
  ],
  food: [
    { hanzi: "生煎包", pinyin: "shēng jiān bāo", meaning: "Crispy Pan-Fried Buns", emoji: "🥟", example: "老板，来一份生煎包！" },
    { hanzi: "小笼包", pinyin: "xiǎo lóng bāo", meaning: "Shanghai Soup Dumplings", emoji: "🥡", example: "小笼包里面有热汤，小心烫！" },
    { hanzi: "葱油拌面", pinyin: "cōng yóu bàn miàn", meaning: "Scallion Oil Noodles", emoji: "🍜", example: "葱油拌面太好吃了！" },
    { hanzi: "糖醋小排", pinyin: "táng cù xiǎo pái", meaning: "Sweet & Sour Ribs", emoji: "🍖", example: "上海的糖醋小排很有名。" },
    { hanzi: "冰糖葫芦", pinyin: "bīng táng hú lu", meaning: "Candied Hawthorn", emoji: "🍡", example: "这串冰糖葫芦酸酸甜甜的！" },
    { hanzi: "便宜一点", pinyin: "pián yi yì diǎn", meaning: "A little cheaper", emoji: "🤝", example: "老板，可以便宜一点吗？" },
  ],
  club: [
    { hanzi: "莫吉托", pinyin: "mò jí tuō", meaning: "Mojito Cocktail", emoji: "🍸", example: "酒保，请给我一杯莫吉托！" },
    { hanzi: "上海日落", pinyin: "shàng hǎi rì luò", meaning: "Shanghai Sunset Fizz", emoji: "🍹", example: "这杯上海日落太好喝了！" },
    { hanzi: "干杯", pinyin: "gān bēi", meaning: "Cheers!", emoji: "🥂", example: "干杯！祝你玩得开心！" },
    { hanzi: "跳舞", pinyin: "tiào wǔ", meaning: "To dance", emoji: "💃", example: "我们一起去舞池跳舞吧！" },
    { hanzi: "这首歌", pinyin: "zhè shǒu gē", meaning: "This song", emoji: "🎵", example: "这首歌太好听了！" },
    { hanzi: "精酿啤酒", pinyin: "jīng niàng pí jiǔ", meaning: "Craft Beer", emoji: "🍺", example: "请再来一杯精酿啤酒！" },
  ],
  chat: [
    { hanzi: "你好", pinyin: "nǐ hǎo", meaning: "Hello!", emoji: "👋", example: "你好！很高兴认识你！" },
    { hanzi: "谢谢", pinyin: "xiè xie", meaning: "Thank you", emoji: "🙏", example: "谢谢你，不客气！" },
    { hanzi: "太好吃了", pinyin: "tài hǎo chī le", meaning: "So delicious! (food)", emoji: "😋", example: "这个生煎包太好吃了！" },
    { hanzi: "太好喝了", pinyin: "tài hǎo hē le", meaning: "So delicious! (drink)", emoji: "🥤", example: "这杯咖啡太好喝了！" },
    { hanzi: "多少钱", pinyin: "duō shǎo qián", meaning: "How much is it?", emoji: "💰", example: "请问这个多少钱？" },
    { hanzi: "再见", pinyin: "zài jiàn", meaning: "Goodbye!", emoji: "✨", example: "再见，明天见！" },
  ]
};

function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

export function recordOrderedFoodWord(item) {
  if (!item?.dish) return;
  try {
    const list = JSON.parse(localStorage.getItem(ORDERED_KEY) || "[]");
    const next = Array.isArray(list) ? list.filter(x => x.hanzi !== item.dish) : [];
    next.unshift({
      hanzi: item.dish,
      pinyin: item.pinyin || "",
      meaning: item.meaning || item.dish,
      emoji: item.emoji || (item.isDrink ? "🥤" : "🍽️"),
      example: item.isDrink ? `我要一杯${item.dish}，太好喝了！` : `我要一份${item.dish}，太好吃了！`,
      isDrink: Boolean(item.isDrink),
      orderedAt: new Date().toISOString()
    });
    localStorage.setItem(ORDERED_KEY, JSON.stringify(next.slice(0, 24)));
  } catch { /* ignore */ }
}

function loadOrderedWords() {
  try {
    const list = JSON.parse(localStorage.getItem(ORDERED_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function mountWordStudy(worldFrame) {
  if (!worldFrame) return { setOpen() {}, dispose() {} };
  const toggleBtn = document.querySelector("#world-study-toggle");
  const drawer = document.querySelector("#world-study-drawer");
  if (!drawer) return { setOpen() {}, dispose() {} };

  let activeCat = "orders";
  let cardIndex = 0;
  let quizMode = false;
  let quizFeedback = "";

  function getWordsForCat(cat) {
    if (cat === "orders") {
      const ordered = loadOrderedWords();
      return ordered.length ? ordered : WORD_PACKS.cafe;
    }
    return WORD_PACKS[cat] || WORD_PACKS.cafe;
  }

  function setOpen(open) {
    drawer.hidden = !open;
    toggleBtn?.classList.toggle("is-active", open);
    if (open) {
      quizFeedback = "";
      render();
    }
  }

  function render() {
    const orderedCount = loadOrderedWords().length;
    const words = getWordsForCat(activeCat);
    const idx = ((cardIndex % words.length) + words.length) % words.length;
    const word = words[idx];
    const allPool = [...loadOrderedWords(), ...WORD_PACKS.cafe, ...WORD_PACKS.food, ...WORD_PACKS.club, ...WORD_PACKS.chat];
    const distractors = [];
    for (const candidate of allPool) {
      if (candidate.hanzi !== word.hanzi && !distractors.some(d => d.hanzi === candidate.hanzi)) {
        distractors.push(candidate);
        if (distractors.length >= 2) break;
      }
    }
    const quizChoices = [word, ...distractors].sort((a, b) => a.hanzi.localeCompare(b.hanzi));

    drawer.innerHTML =
      `<div class="study-drawer-head">` +
        `<div><b>📖 Easy Chinese Words · 轻松学中文</b><small>${orderedCount ? `${orderedCount} ordered food/drink words saved` : "Tap 🔊 to hear, or try a 1-tap quiz!"}</small></div>` +
        `<button type="button" data-study-close aria-label="Close word study">×</button>` +
      `</div>` +
      `<div class="study-cat-tabs">` +
        `<button type="button" data-study-cat="orders" class="${activeCat === "orders" ? "is-active" : ""}">🍽️ My Orders${orderedCount ? ` (${orderedCount})` : ""}</button>` +
        `<button type="button" data-study-cat="cafe" class="${activeCat === "cafe" ? "is-active" : ""}">☕ Café</button>` +
        `<button type="button" data-study-cat="food" class="${activeCat === "food" ? "is-active" : ""}">🥟 Food</button>` +
        `<button type="button" data-study-cat="club" class="${activeCat === "club" ? "is-active" : ""}">🪩 Club</button>` +
        `<button type="button" data-study-cat="chat" class="${activeCat === "chat" ? "is-active" : ""}">💬 Chat</button>` +
      `</div>` +
      `<div class="study-mode-row">` +
        `<button type="button" data-study-mode="card" class="${!quizMode ? "is-active" : ""}">🃏 Flashcard</button>` +
        `<button type="button" data-study-mode="quiz" class="${quizMode ? "is-active" : ""}">🎮 1-Tap Quiz (+8 XP)</button>` +
      `</div>` +
      (!quizMode ? (
        `<div class="study-flashcard">` +
          `<div class="study-card-emoji">${word.emoji || "✨"}</div>` +
          `<div class="study-card-hanzi" lang="zh">${escapeHtml(word.hanzi)}</div>` +
          `<div class="study-card-pinyin">${escapeHtml(word.pinyin || "")}</div>` +
          `<div class="study-card-meaning">${escapeHtml(word.meaning || "")}</div>` +
          `<div class="study-voice-row">` +
            `<button type="button" class="study-voice-btn is-primary" data-study-speak="${escapeHtml(word.hanzi)}">🔊 Listen</button>` +
            `<button type="button" class="study-voice-btn" data-study-slow="${escapeHtml(word.hanzi)}">🐢 Slow</button>` +
          `</div>` +
          (word.example ? (
            `<div class="study-example">` +
              `<small>EXAMPLE · 例句</small>` +
              `<p lang="zh">${escapeHtml(word.example)}</p>` +
              `<button type="button" data-study-speak="${escapeHtml(word.example)}">🔊 Hear Sentence</button>` +
            `</div>`
          ) : "") +
          `<div class="study-nav-row">` +
            `<button type="button" data-study-prev>← Prev</button>` +
            `<span>${idx + 1} / ${words.length}</span>` +
            `<button type="button" data-study-next>Next →</button>` +
          `</div>` +
        `</div>`
      ) : (
        `<div class="study-quiz-box">` +
          `<p class="study-quiz-kicker">LISTEN &amp; MATCH THE CHINESE WORD</p>` +
          `<div class="study-card-hanzi" lang="zh">${escapeHtml(word.hanzi)}</div>` +
          `<div class="study-card-pinyin">${escapeHtml(word.pinyin || "")}</div>` +
          `<button type="button" class="study-voice-btn is-primary" style="margin:6px auto 10px" data-study-speak="${escapeHtml(word.hanzi)}">🔊 Hear Word Again</button>` +
          `<div class="study-quiz-choices">` +
            quizChoices.map(c => `<button type="button" data-study-quiz-ans="${escapeHtml(c.hanzi)}"><span>${c.emoji || "✨"}</span><b>${escapeHtml(c.meaning)}</b></button>`).join("") +
          `</div>` +
          (quizFeedback ? `<p class="study-quiz-feedback">${escapeHtml(quizFeedback)}</p>` : "") +
        `</div>`
      ));
  }

  drawer.addEventListener("click", event => {
    if (event.target.closest("[data-study-close]")) { setOpen(false); return; }
    const catBtn = event.target.closest("[data-study-cat]");
    if (catBtn) {
      activeCat = catBtn.dataset.studyCat;
      cardIndex = 0;
      quizFeedback = "";
      render();
      const first = getWordsForCat(activeCat)[0];
      if (first) speakMandarin(first.hanzi);
      return;
    }
    const modeBtn = event.target.closest("[data-study-mode]");
    if (modeBtn) {
      quizMode = modeBtn.dataset.studyMode === "quiz";
      quizFeedback = "";
      render();
      const cur = getWordsForCat(activeCat)[((cardIndex % getWordsForCat(activeCat).length) + getWordsForCat(activeCat).length) % getWordsForCat(activeCat).length];
      if (cur) speakMandarin(cur.hanzi);
      return;
    }
    const speakBtn = event.target.closest("[data-study-speak]");
    if (speakBtn) { speakMandarin(speakBtn.dataset.studySpeak); return; }
    const slowBtn = event.target.closest("[data-study-slow]");
    if (slowBtn) { speakMandarin(slowBtn.dataset.studySlow, { slow: true }); return; }
    if (event.target.closest("[data-study-prev]")) {
      cardIndex--;
      render();
      const words = getWordsForCat(activeCat);
      const w = words[((cardIndex % words.length) + words.length) % words.length];
      if (w) speakMandarin(w.hanzi);
      return;
    }
    if (event.target.closest("[data-study-next]")) {
      cardIndex++;
      render();
      const words = getWordsForCat(activeCat);
      const w = words[((cardIndex % words.length) + words.length) % words.length];
      if (w) speakMandarin(w.hanzi);
      return;
    }
    const quizAns = event.target.closest("[data-study-quiz-ans]");
    if (quizAns) {
      const words = getWordsForCat(activeCat);
      const target = words[((cardIndex % words.length) + words.length) % words.length];
      if (quizAns.dataset.studyQuizAns === target.hanzi) {
        audio.playCoinSound();
        const fresh = getProfile();
        updateProfile({ xp: (fresh.xp || 0) + 8, coins: (fresh.coins || 0) + 2 });
        quizFeedback = `🎉 Correct! ${target.hanzi} = ${target.meaning} (+8 XP · +2 Coins)`;
        cardIndex++;
        render();
        const next = words[((cardIndex % words.length) + words.length) % words.length];
        if (next) speakMandarin(next.hanzi);
      } else {
        quizFeedback = `Almost! Listen again and tap the meaning of ${target.hanzi} (${target.pinyin}).`;
        speakMandarin(target.hanzi, { slow: true });
        render();
      }
    }
  });

  function onToggleClick() {
    audio.playClick();
    setOpen(Boolean(drawer.hidden));
  }
  toggleBtn?.addEventListener("click", onToggleClick);

  function onOrderSaved(e) {
    if (e.detail?.dish) {
      recordOrderedFoodWord(e.detail);
      if (!drawer.hidden && activeCat === "orders") render();
    }
  }
  window.addEventListener("world:serve-order", onOrderSaved);

  return {
    setOpen,
    dispose() {
      toggleBtn?.removeEventListener("click", onToggleClick);
      window.removeEventListener("world:serve-order", onOrderSaved);
    }
  };
}
