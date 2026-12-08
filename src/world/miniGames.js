import { getProfile, updateProfile } from "../profile.js";
import { speakMandarin } from "../utils/mandarinVoice.js";
import { showToast } from "../utils/toast.js";
import { audio } from "../audioEngine.js";

const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const INGREDIENTS = [
  { id: "tea",      icon: "🧋", zh: "红茶", py: "hóngchá",   en: "Tea" },
  { id: "boba",     icon: "⚫", zh: "珍珠", py: "zhēnzhū",   en: "Boba" },
  { id: "milk",     icon: "🥛", zh: "牛奶", py: "niúnǎi",    en: "Milk" },
  { id: "matcha",   icon: "🍵", zh: "抹茶", py: "mǒchá",     en: "Matcha" },
  { id: "ice",      icon: "🧊", zh: "冰块", py: "bīngkuài",  en: "Ice" },
  { id: "mango",    icon: "🥭", zh: "芒果", py: "mángguǒ",   en: "Mango" },
  { id: "dumpling", icon: "🥟", zh: "包子", py: "bāozi",     en: "Dumpling" },
  { id: "steam",    icon: "♨️", zh: "蒸笼", py: "zhēnglóng", en: "Steam" },
  { id: "noodles",  icon: "🍜", zh: "面条", py: "miàntiáo",  en: "Noodles" },
  { id: "beef",     icon: "🥩", zh: "牛肉", py: "niúròu",    en: "Beef" },
  { id: "greens",   icon: "🥬", zh: "青菜", py: "qīngcài",   en: "Greens" },
  { id: "chili",    icon: "🌶️", zh: "辣椒", py: "làjiāo",    en: "Chili" },
];

const RECIPES = [
  { id: "boba-tea",     icon: "🧋", zh: "珍珠奶茶", py: "Zhēnzhū nǎichá",  en: "Pearl Milk Tea",      need: ["tea", "boba", "milk"] },
  { id: "matcha-latte", icon: "🍵", zh: "冰抹茶拿铁", py: "Bīng mǒchá nátiě", en: "Iced Matcha Latte",   need: ["matcha", "milk", "ice"] },
  { id: "mango-tea",    icon: "🥭", zh: "芒果冰茶", py: "Mángguǒ bīngchá", en: "Iced Mango Tea",      need: ["tea", "mango", "ice"] },
  { id: "xiaolongbao",  icon: "🥟", zh: "鲜肉小笼包", py: "Xiānròu xiǎolóngbāo", en: "Steamed Dumplings", need: ["dumpling", "steam", "greens"] },
  { id: "beef-noodle",  icon: "🍜", zh: "红烧牛肉面", py: "Hóngshāo niúròumiàn", en: "Beef Noodle Soup",  need: ["noodles", "beef", "greens"] },
  { id: "spicy-noodle", icon: "🌶️", zh: "麻辣牛肉面", py: "Málà niúròumiàn",  en: "Spicy Beef Noodles",  need: ["noodles", "beef", "chili"] },
  { id: "spicy-dump",   icon: "🔥", zh: "辣味蒸饺",   py: "Làwèi zhēngjiǎo",      en: "Spicy Steamed Jiaozi", need: ["dumpling", "steam", "chili"] },
  { id: "mango-milk",   icon: "🥤", zh: "杨枝甘露",   py: "Yángzhī gānlù",        en: "Mango Boba Milk",      need: ["mango", "milk", "boba"] },
  { id: "iced-tea",     icon: "🧊", zh: "冰红茶",     py: "Bīng hóngchá",         en: "Iced Black Tea",       need: ["tea", "ice"] },
  { id: "matcha-boba",  icon: "🧋", zh: "抹茶珍珠",   py: "Mǒchá zhēnzhū",        en: "Matcha Boba",          need: ["matcha", "boba", "milk"] },
  { id: "beef-bao",     icon: "🥟", zh: "牛肉包子",   py: "Niúròu bāozi",         en: "Beef Steamed Bun",     need: ["dumpling", "beef", "steam"] },
  { id: "veggie-nood",  icon: "🥬", zh: "青菜面条",   py: "Qīngcài miàntiáo",     en: "Veggie Noodles",       need: ["noodles", "greens"] },
  { id: "spicy-xlb",    icon: "🌶️", zh: "麻辣小笼包", py: "Málà xiǎolóngbāo",     en: "Spicy Xiaolongbao",    need: ["dumpling", "chili", "greens"] },
  { id: "mango-milk2",  icon: "🥭", zh: "冰芒果牛奶", py: "Bīng mángguǒ niúnǎi",  en: "Iced Mango Milk",      need: ["mango", "milk", "ice"] },
];

const CUSTOMERS = [
  { name: "小梅 Mei", icon: "👩‍🎓" },
  { name: "阿凯 Kai", icon: "🧑‍💻" },
  { name: "由纪 Yuki", icon: "👧" },
  { name: "王大爷 Wang", icon: "👴" },
  { name: "苏菲 Sophie", icon: "💃" },
  { name: "杰克 Jack", icon: "🎧" },
];

export function createBobaRushMiniGame(container) {
  let modal = null;
  let timerId = null;
  let playing = false;
  let timeLeft = 60;
  let score = 0;
  let served = 0;
  let combo = 0;
  let bestCombo = 0;
  let autoSpeak = true;
  let showHint = true;
  let currentOrder = null;
  let currentCustomer = CUSTOMERS[0];
  let tray = [];
  let flashState = ""; // "good" | "bad" | ""
  let lastReward = null;

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "wm-arcade-backdrop";
    modal.id = "wm-boba-rush-modal";
    modal.hidden = true;
    modal.addEventListener("click", event => {
      if (event.target === modal) close();
      if (event.target.closest("[data-boba-close]")) close();
      if (event.target.closest("[data-boba-start]")) startRound();
      if (event.target.closest("[data-boba-speak]") && currentOrder) {
        speakMandarin(`我要一份${currentOrder.zh}`, 0.92);
      }
      if (event.target.closest("[data-boba-hint-toggle]")) {
        showHint = !showHint;
        render();
      }
      if (event.target.closest("[data-boba-voice-toggle]")) {
        autoSpeak = !autoSpeak;
        render();
      }
      if (event.target.closest("[data-boba-clear]")) {
        tray = [];
        render();
      }
      const ingBtn = event.target.closest("[data-boba-ing]");
      if (ingBtn && playing) {
        pickIngredient(ingBtn.dataset.bobaIng);
      }
    });
    (container || document.body).append(modal);
    return modal;
  }

  function nextOrder() {
    const prevId = currentOrder?.id;
    const pool = RECIPES.filter(r => r.id !== prevId);
    currentOrder = pool[Math.floor(Math.random() * pool.length)];
    currentCustomer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    tray = [];
    if (autoSpeak) speakMandarin(currentOrder.zh, 0.95);
  }

  function pickIngredient(ingId) {
    if (!currentOrder || tray.includes(ingId) || tray.length >= 3) return;
    tray.push(ingId);
    audio.playClick?.();

    if (tray.length === 3) {
      const ok = currentOrder.need.every(id => tray.includes(id));
      if (ok) {
        combo += 1;
        bestCombo = Math.max(bestCombo, combo);
        served += 1;
        const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
        const pts = 100 * mult;
        score += pts;
        if (combo > 0 && combo % 5 === 0) {
          timeLeft = Math.min(75, timeLeft + 5);
          showToast(`🔥 ${combo}x Streak! +5s Bonus Time!`, "success", 1800);
        }
        audio.playCoinSound?.();
        flashState = "good";
        render();
        setTimeout(() => {
          flashState = "";
          if (playing) { nextOrder(); render(); }
        }, 280);
      } else {
        combo = 0;
        flashState = "bad";
        render();
        setTimeout(() => {
          flashState = "";
          tray = [];
          if (playing) render();
        }, 320);
      }
      return;
    }
    render();
  }

  function startRound() {
    clearInterval(timerId);
    playing = true;
    timeLeft = 60;
    score = 0;
    served = 0;
    combo = 0;
    bestCombo = 0;
    lastReward = null;
    nextOrder();
    render();
    timerId = setInterval(() => {
      timeLeft -= 1;
      if (timeLeft <= 0) {
        finishRound();
      } else {
        const tEl = modal?.querySelector("[data-boba-timer]");
        if (tEl) tEl.textContent = `${timeLeft}s`;
        const barEl = modal?.querySelector("[data-boba-timer-bar]");
        if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, (timeLeft / 60) * 100))}%`;
      }
    }, 1000);
  }

  function finishRound() {
    clearInterval(timerId);
    timerId = null;
    playing = false;
    const p = getProfile();
    const earnedCoins = Math.min(80, Math.max(5, Math.floor(score / 65)));
    const earnedXp = Math.min(90, Math.max(10, served * 6));
    const isNewBest = score > (p.bobaRushBest || 0);
    updateProfile({
      coins: (p.coins || 0) + earnedCoins,
      xp: (p.xp || 0) + earnedXp,
      bobaRushBest: Math.max(p.bobaRushBest || 0, score),
    });
    lastReward = { score, served, bestCombo, earnedCoins, earnedXp, isNewBest };
    audio.playCoinSound?.();
    showToast(`🍜 Boba Rush Complete! +◉ ${earnedCoins} Coins · +${earnedXp} XP`, "success", 3200);
    render();
  }

  function render() {
    if (!modal) return;
    const p = getProfile();
    const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 2 ? 2 : 1;

    if (!playing && !lastReward) {
      modal.innerHTML = `
        <section class="wm-arcade-card" role="dialog" aria-modal="true" aria-label="Boba & Dumpling Rush">
          <header class="wm-arcade-head">
            <div>
              <span class="wm-arcade-kicker">SHANGHAI FOOD STREET ARCADE</span>
              <h2>🍜 Boba &amp; Dumpling Rush</h2>
            </div>
            <button type="button" class="wm-arcade-close" data-boba-close aria-label="Close">×</button>
          </header>
          <div class="wm-boba-intro">
            <div class="wm-boba-hero-icons">🧋 🥟 🍜 🥭</div>
            <p>Read or listen to customers’ <b>real Chinese food orders</b> and tap the <b>3 matching ingredients</b> as fast as you can in 60 seconds!</p>
            <div class="wm-boba-stats-row">
              <div><b>🏆 ${p.bobaRushBest || 0}</b><span>Best Score</span></div>
              <div><b>◉ Up to 80</b><span>Coins / Round</span></div>
              <div><b>🔥 ×4 Combo</b><span>5-Streak = +5s</span></div>
            </div>
            <div class="wm-boba-toggles">
              <button type="button" class="wm-chip-btn ${autoSpeak ? "is-on" : ""}" data-boba-voice-toggle>${autoSpeak ? "🔊 Auto-Speak Chinese: ON" : "🔇 Auto-Speak: OFF"}</button>
              <button type="button" class="wm-chip-btn ${showHint ? "is-on" : ""}" data-boba-hint-toggle>${showHint ? "💡 Show Recipe Hint: ON" : "🔥 Hard Mode (No Hint)"}</button>
            </div>
            <button type="button" class="wm-arcade-primary" data-boba-start>▶ Start 60s Shift · 开始营业!</button>
          </div>
        </section>`;
      return;
    }

    if (!playing && lastReward) {
      modal.innerHTML = `
        <section class="wm-arcade-card" role="dialog" aria-modal="true" aria-label="Boba Rush Results">
          <header class="wm-arcade-head">
            <div>
              <span class="wm-arcade-kicker">SHIFT COMPLETE · 营业结束</span>
              <h2>${lastReward.isNewBest ? "🏆 New High Score!" : "🎉 Great Shift, Chef!"}</h2>
            </div>
            <button type="button" class="wm-arcade-close" data-boba-close aria-label="Close">×</button>
          </header>
          <div class="wm-boba-results">
            <div class="wm-boba-final-score">${lastReward.score} <span>PTS</span></div>
            <div class="wm-boba-stats-row">
              <div><b>${lastReward.served}</b><span>Orders Served</span></div>
              <div><b>🔥 ${lastReward.bestCombo}x</b><span>Best Streak</span></div>
              <div><b>+◉ ${lastReward.earnedCoins}</b><span>Coins Earned</span></div>
              <div><b>+✦ ${lastReward.earnedXp}</b><span>XP Earned</span></div>
            </div>
            <div class="wm-arcade-footer-btns">
              <button type="button" class="wm-arcade-primary" data-boba-start>🔄 Play Again</button>
              <button type="button" class="wm-arcade-secondary" data-boba-close>Back to Shanghai</button>
            </div>
          </div>
        </section>`;
      return;
    }

    const recipeHint = currentOrder.need.map(id => {
      const ing = INGREDIENTS.find(x => x.id === id);
      return ing ? `${ing.icon} ${ing.zh}` : id;
    }).join(" + ");

    const traySlots = [0, 1, 2].map(idx => {
      const id = tray[idx];
      const ing = INGREDIENTS.find(x => x.id === id);
      return `<div class="wm-tray-slot ${ing ? "is-filled" : ""}">${ing ? `<span>${ing.icon}</span><small>${h(ing.zh)}</small>` : `<small>Slot ${idx + 1}</small>`}</div>`;
    }).join("");

    modal.innerHTML = `
      <section class="wm-arcade-card ${flashState === "good" ? "is-flash-good" : flashState === "bad" ? "is-flash-bad" : ""}" role="dialog" aria-modal="true" aria-label="Boba & Dumpling Rush">
        <header class="wm-arcade-head">
          <div class="wm-boba-hud-pills">
            <span class="wm-pill is-score">⭐ ${score}</span>
            <span class="wm-pill is-combo">🔥 ${combo}x ${mult > 1 ? `(×${mult})` : ""}</span>
            <span class="wm-pill is-timer">⏱ <b data-boba-timer>${timeLeft}s</b></span>
          </div>
          <button type="button" class="wm-arcade-close" data-boba-close aria-label="Close">×</button>
        </header>
        <div class="wm-timer-track"><div class="wm-timer-fill" data-boba-timer-bar style="width:${Math.min(100, (timeLeft / 60) * 100)}%"></div></div>

        <div class="wm-order-ticket">
          <div class="wm-customer-badge"><span>${currentCustomer.icon}</span><b>${h(currentCustomer.name)}</b></div>
          <div class="wm-order-main">
            <span class="wm-order-emoji">${currentOrder.icon}</span>
            <div>
              <strong lang="zh">${h(currentOrder.zh)}</strong>
              <span class="wm-order-py">${h(currentOrder.py)} · ${h(currentOrder.en)}</span>
              ${showHint ? `<small class="wm-order-hint">Needs: ${h(recipeHint)}</small>` : `<small class="wm-order-hint">🔥 Hard Mode — pick the 3 ingredients!</small>`}
            </div>
            <button type="button" class="wm-speak-btn" data-boba-speak title="Hear Chinese Order">🔊</button>
          </div>
        </div>

        <div class="wm-tray-row">
          ${traySlots}
          <button type="button" class="wm-tray-clear" data-boba-clear title="Clear tray">↺ Clear</button>
        </div>

        <div class="wm-ing-grid">
          ${INGREDIENTS.map(ing => {
            const picked = tray.includes(ing.id);
            return `<button type="button" class="wm-ing-btn ${picked ? "is-picked" : ""}" data-boba-ing="${ing.id}" ${picked ? "disabled" : ""}>
              <span class="wm-ing-icon">${ing.icon}</span>
              <b lang="zh">${h(ing.zh)}</b>
              <small>${h(ing.en)}</small>
            </button>`;
          }).join("")}
        </div>
      </section>`;
  }

  function open() {
    ensureModal();
    playing = false;
    lastReward = null;
    modal.hidden = false;
    render();
  }

  function close() {
    clearInterval(timerId);
    timerId = null;
    playing = false;
    if (modal) modal.hidden = true;
  }

  return { open, close, get isOpen() { return Boolean(modal && !modal.hidden); } };
}
