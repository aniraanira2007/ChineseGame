// ============================================================================
// WORLDMATES PRIVATE MESSAGING (1-on-1 Direct Messages · 私聊消息)
// Supports real-time multiplayer private DMs (via socialRoom Supabase channel)
// AND instant Shanghai Language Partner private chats (works offline & solo!).
// ============================================================================

import { audio } from "./audioEngine.js";
import { getProfile, updateProfile } from "./profile.js";
import { speakMandarin } from "./utils/mandarinVoice.js";

const STORAGE_KEY = "worldmates-dm-history-v1";
const MAX_MSG_LEN = 280;

const PRACTICE_FRIENDS = [
  {
    id: "friend:mei",
    name: "小梅 Mei",
    avatar: "梅",
    color: "#e880a6",
    role: "Shanghai Student · 留学生",
    isPractice: true,
    greeting: {
      text: "你好！欢迎来到上海南京路！我们可以私聊练习中文，你想去哪里玩？",
      pinyin: "Nǐ hǎo! Huānyíng láidào Shànghǎi Nánjīng Lù! Wǒmen kěyǐ sīliáo liànxí Zhōngwén, nǐ xiǎng qù nǎlǐ wán?",
      en: "Hi! Welcome to Shanghai Nanjing Road! We can chat privately to practice Chinese — where do you want to hang out?"
    }
  },
  {
    id: "friend:nova",
    name: "DJ Nova",
    avatar: "🎧",
    color: "#8b5cf6",
    role: "Neon Club DJ · 外滩电音酒吧",
    isPractice: true,
    greeting: {
      text: "嗨！今晚来外滩电音酒吧跳舞吗？你想点哪首歌？",
      pinyin: "Hāi! Jīnwǎn lái Wàitān Diànyīn Jiǔbā tiàowǔ ma? Nǐ xiǎng diǎn nǎ shǒu gē?",
      en: "Hey! Coming to Shanghai Neon Club tonight to dance? Which song do you want me to play?"
    }
  },
  {
    id: "friend:xiaochen",
    name: "小陈 Xiao Chen",
    avatar: "☕",
    color: "#c58940",
    role: "Barista · 上海咖啡馆",
    isPractice: true,
    greeting: {
      text: "你好呀！今天想喝冰拿铁还是热美式？我在咖啡馆等你！",
      pinyin: "Nǐ hǎo ya! Jīntiān xiǎng hē bīng nátiě háishì rè měishì? Wǒ zài kāfēiguǎn děng nǐ!",
      en: "Hello! Want an iced latte or hot Americano today? Waiting for you at Shanghai Coffee!"
    }
  },
  {
    id: "friend:zhang",
    name: "张大叔 Uncle Zhang",
    avatar: "🥟",
    color: "#e11d48",
    role: "Night Market · 城隍庙夜市",
    isPractice: true,
    greeting: {
      text: "小朋友你好！刚出锅的生煎包和小笼包超级香，快来尝尝！",
      pinyin: "Xiǎopéngyǒu nǐ hǎo! Gāng chūguō de shēngjiānbāo hé xiǎolóngbāo chāojí xiāng, kuài lái chángchang!",
      en: "Hey friend! Fresh pan-fried buns and soup dumplings just came off the pan — come taste them!"
    }
  }
];

const QUICK_REPLIES = [
  { zh: "你好！你在哪里？", py: "Nǐ hǎo! Nǐ zài nǎlǐ?", en: "Hi! Where are you?" },
  { zh: "我们去外滩散步吧！", py: "Wǒmen qù Wàitān sànbù ba!", en: "Let's walk on the Bund!" },
  { zh: "一起去酒吧听歌跳舞吗？", py: "Yìqǐ qù jiǔbā tīnggē tiàowǔ ma?", en: "Want to hit the club & dance?" },
  { zh: "一起去喝咖啡吧！", py: "Yìqǐ qù hē kāfēi ba!", en: "Let's grab coffee together!" },
  { zh: "太棒了，谢谢你！", py: "Tài bàng le, xièxie nǐ!", en: "Awesome, thank you!" }
];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function speakChinese(text) {
  speakMandarin(text);
}

function generatePracticeReply(contactId, rawText) {
  const lower = rawText.toLowerCase();
  if (/你好|hi|hello|hey|ni hao|nihao/.test(lower)) {
    return {
      text: "你好呀！很高兴认识你！你今天在南京路玩得开心吗？",
      pinyin: "Nǐ hǎo ya! Hěn gāoxìng rènshi nǐ! Nǐ jīntiān zài Nánjīng Lù wán de kāixīn ma?",
      en: "Hi there! So nice to meet you! Are you having fun on Nanjing Road today?"
    };
  }
  if (/哪里|where|在哪|meet|见面/.test(lower)) {
    const loc = contactId === "friend:nova"
      ? { text: "我在西南京路的外滩电音酒吧！快进来一起听歌！", pinyin: "Wǒ zài Xī Nánjīng Lù de Wàitān Diànyīn Jiǔbā! Kuài jìnlái yìqǐ tīnggē!", en: "I'm at Shanghai Neon Club on West Nanjing Road! Come inside for music!" }
      : contactId === "friend:xiaochen"
        ? { text: "我在上海精品咖啡馆的吧台后面等你哦！", pinyin: "Wǒ zài Shànghǎi Jīngpǐn Kāfēiguǎn de bātái hòumiàn děng nǐ o!", en: "I'm waiting for you behind the espresso bar at Shanghai Coffee!" }
        : { text: "我现在就在南京路步行街的钟楼旁边，过来找我吧！", pinyin: "Wǒ xiànzài jiù zài Nánjīng Lù bùxíngjiē de zhōnglóu pángbiān, guòlái zhǎo wǒ ba!", en: "I'm right by the Clock Tower on Nanjing Road Pedestrian Street — come find me!" };
    return loc;
  }
  if (/酒吧|club|bar|music|song|歌|舞|dance|party/.test(lower)) {
    return {
      text: "太嗨了！我刚切了一首上海电音，快到舞池里一起跳吧！干杯！🥂",
      pinyin: "Tài hāi le! Wǒ gāng qiē le yì shǒu Shànghǎi diànyīn, kuài dào wǔchí lǐ yìqǐ tiào ba! Gānbēi!",
      en: "So hype! I just dropped a Shanghai EDM track — jump onto the dancefloor! Cheers!"
    };
  }
  if (/咖啡|coffee|latte|tea|茶|喝|drink|boba|奶茶/.test(lower)) {
    return {
      text: "好主意！我最喜欢开心果拿铁和生椰拿铁，少糖少冰超好喝！☕",
      pinyin: "Hǎo zhǔyi! Wǒ zuì xǐhuan kāixīnguǒ nátiě hé shēngyē nátiě, shǎo táng shǎo bīng chāo hǎohē!",
      en: "Great idea! I love Pistachio Latte and Coconut Latte — less sugar & less ice is super tasty!"
    };
  }
  if (/吃|food|eat|饿|hungry|包|面|dumpling|market|夜市/.test(lower)) {
    return {
      text: "走！我们去城隍庙夜市吃生煎包和小笼包，还可以和老板砍价呢！🥟",
      pinyin: "Zǒu! Wǒmen qù Chénghuángmiào yèshì chī shēngjiānbāo hé xiǎolóngbāo, hái kěyǐ hé lǎobǎn kǎnjià ne!",
      en: "Let's go! Let's eat pan-fried buns & soup dumplings at the Night Market — we can even bargain with the vendor!"
    };
  }
  if (/谢谢|thank|thanks|xie/.test(lower)) {
    return {
      text: "不客气！我们是好朋友，随时给我发私信哦！✨",
      pinyin: "Bú kèqi! Wǒmen shì hǎo péngyou, suíshí gěi wǒ fā sīxìn o!",
      en: "You're welcome! We're good friends — message me privately anytime!"
    };
  }
  if (/再见|bye|goodbye|晚安|sleep/.test(lower)) {
    return {
      text: "再见！明天继续在上海一起逛街学中文！👋",
      pinyin: "Zàijiàn! Míngtiān jìxù zài Shànghǎi yìqǐ guàngjiē xué Zhōngwén!",
      en: "Goodbye! Let's keep exploring Shanghai and practicing Mandarin tomorrow!"
    };
  }
  const defaults = [
    {
      text: "哈哈说得真好！今晚上海的霓虹灯特别漂亮，要不要去外滩拍张照？📸",
      pinyin: "Hāhā shuō de zhēn hǎo! Jīnwǎn Shànghǎi de níhóngdēng tèbié piàoliang, yàobuyào qù Wàitān pāi zhāng zhào?",
      en: "Haha nicely said! Shanghai's neon lights look amazing tonight — want to take a photo at the Bund?"
    },
    {
      text: "收到你的私信啦！你的中文越来越棒了，继续加油！🌟",
      pinyin: "Shōudào nǐ de sīxìn la! Nǐ de Zhōngwén yuèláiyuè bàng le, jìxù jiāyóu!",
      en: "Got your private message! Your Chinese is getting better and better — keep it up!"
    },
    {
      text: "好呀！待会儿我们在武康路烘焙馆或者电音酒吧碰面吧！✨",
      pinyin: "Hǎo ya! Dāihuìr wǒmen zài Wǔkāng Lù hōngbèiguǎn huòzhě diànyīn jiǔbā pèngmiàn ba!",
      en: "Sounds great! Let's meet up at Wukang Bakery or the Neon Club in a bit!"
    }
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

export function mountPrivateChat(worldFrame) {
  if (!worldFrame) return { dispose() {} };

  const toggleBtn = document.querySelector("#world-dm-toggle");
  const badgeEl = document.querySelector("#world-dm-badge");
  const drawer = document.querySelector("#world-dm-drawer");
  if (!drawer) return { dispose() {} };

  let onlinePlayers = []; // [{ userId, name, room }]
  let selfUserId = null;
  let activeContactId = PRACTICE_FRIENDS[0].id;
  let unreadCounts = {};
  let threads = loadThreads();

  // Seed initial greetings for practice friends if empty
  PRACTICE_FRIENDS.forEach(friend => {
    if (!threads[friend.id] || !threads[friend.id].length) {
      threads[friend.id] = [{
        id: `seed-${friend.id}`,
        from: friend.id,
        fromName: friend.name,
        text: friend.greeting.text,
        pinyin: friend.greeting.pinyin,
        en: friend.greeting.en,
        sentAt: new Date().toISOString()
      }];
    }
  });
  saveThreads();

  function loadThreads() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveThreads() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
    } catch { /* ignore quota */ }
  }

  function getAllContacts() {
    const onlineContacts = onlinePlayers
      .filter(p => p.userId && p.userId !== selfUserId)
      .map(p => ({
        id: `user:${p.userId}`,
        userId: p.userId,
        name: String(p.name || "Worldmate").slice(0, 18),
        avatar: String(p.name || "W").slice(0, 1).toUpperCase(),
        color: "#22c55e",
        role: "Online Player · 在线玩家",
        isOnline: true,
        isPractice: false
      }));
    return [...onlineContacts, ...PRACTICE_FRIENDS];
  }

  function getContact(id) {
    return getAllContacts().find(c => c.id === id) || PRACTICE_FRIENDS[0];
  }

  function updateBadge() {
    const total = Object.values(unreadCounts).reduce((sum, n) => sum + (n || 0), 0);
    if (badgeEl) {
      badgeEl.hidden = total <= 0;
      badgeEl.textContent = total > 9 ? "9+" : String(total);
    }
  }

  function setOpen(open) {
    drawer.hidden = !open;
    toggleBtn?.classList.toggle("is-active", open);
    if (open) {
      unreadCounts[activeContactId] = 0;
      updateBadge();
      render();
      drawer.querySelector("[data-dm-input]")?.focus();
    }
  }

  function openChatWith(contactId, customName) {
    if (contactId.startsWith("user:") && !onlinePlayers.some(p => `user:${p.userId}` === contactId)) {
      const uid = contactId.slice(5);
      onlinePlayers.push({ userId: uid, name: customName || "Worldmate" });
    }
    activeContactId = contactId;
    unreadCounts[activeContactId] = 0;
    updateBadge();
    setOpen(true);
  }

  function appendMessage(contactId, msg, isIncoming = false) {
    if (!threads[contactId]) threads[contactId] = [];
    threads[contactId].push(msg);
    if (threads[contactId].length > 60) threads[contactId] = threads[contactId].slice(-60);
    saveThreads();

    if (isIncoming && (drawer.hidden || activeContactId !== contactId)) {
      unreadCounts[contactId] = (unreadCounts[contactId] || 0) + 1;
      updateBadge();
      audio.playClick();
    }
    if (!drawer.hidden) render();
  }

  function sendMessage(rawText) {
    const text = String(rawText || "").trim().slice(0, MAX_MSG_LEN);
    if (!text) return;
    const contact = getContact(activeContactId);
    const profile = getProfile();
    const myName = String(profile.name || "Little learner").slice(0, 18);

    const outgoing = {
      id: `out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: "me",
      fromName: myName,
      text,
      sentAt: new Date().toISOString()
    };
    appendMessage(contact.id, outgoing, false);
    audio.playClick();

    if (contact.isPractice) {
      // Award small XP for practicing private Mandarin chat
      updateProfile({ xp: (profile.xp || 0) + 2 });
      const replyData = generatePracticeReply(contact.id, text);
      window.setTimeout(() => {
        appendMessage(contact.id, {
          id: `in-${Date.now()}`,
          from: contact.id,
          fromName: contact.name,
          text: replyData.text,
          pinyin: replyData.pinyin,
          en: replyData.en,
          sentAt: new Date().toISOString()
        }, true);
      }, 650);
    } else if (contact.userId) {
      // Real-time private DM via socialRoom Supabase channel!
      window.dispatchEvent(new CustomEvent("world:dm-send", {
        detail: {
          to: contact.userId,
          text,
          sentAt: outgoing.sentAt
        }
      }));
    }
  }

  function render() {
    const contacts = getAllContacts();
    const active = getContact(activeContactId);
    activeContactId = active.id;
    const list = threads[active.id] || [];

    drawer.innerHTML =
      `<div class="dm-header">` +
        `<div class="dm-header-title"><span>✉️</span><div><b>Private Messages · 私聊</b><small>${onlinePlayers.length ? `${onlinePlayers.length} player${onlinePlayers.length === 1 ? "" : "s"} online` : "Online DMs + Shanghai Friends"}</small></div></div>` +
        `<button type="button" class="dm-close-btn" data-dm-close aria-label="Close messages">×</button>` +
      `</div>` +
      `<div class="dm-contacts" role="tablist" aria-label="Private chat contacts">` +
        contacts.map(c => {
          const unread = unreadCounts[c.id] || 0;
          const isSel = c.id === active.id;
          return `<button type="button" class="dm-contact-chip ${isSel ? "is-selected" : ""}" data-dm-contact="${escapeHtml(c.id)}">` +
            `<span class="dm-avatar" style="background:${c.color}">${escapeHtml(c.avatar)}${c.isOnline ? '<i class="dm-online-dot"></i>' : ""}</span>` +
            `<span class="dm-contact-name">${escapeHtml(c.name)}</span>` +
            (unread > 0 ? `<b class="dm-unread-pill">${unread}</b>` : "") +
          `</button>`;
        }).join("") +
      `</div>` +
      `<div class="dm-thread-banner">` +
        `<span class="dm-lock-badge">${active.isPractice ? "🌏 Practice DM" : "🔒 Private DM"}</span>` +
        `<b>${escapeHtml(active.name)}</b>` +
        `<small>${escapeHtml(active.role)}</small>` +
      `</div>` +
      `<div class="dm-messages" data-dm-messages>` +
        (list.length ? list.map(m => {
          const isMe = m.from === "me";
          const timeStr = new Date(m.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          const hasZh = /[\u4e00-\u9fff]/.test(m.text);
          return `<div class="dm-bubble-row ${isMe ? "is-me" : "is-them"}">` +
            `<div class="dm-bubble">` +
              `<p>${escapeHtml(m.text)}</p>` +
              (m.pinyin ? `<small class="dm-py">${escapeHtml(m.pinyin)}</small>` : "") +
              (m.en ? `<small class="dm-en">${escapeHtml(m.en)}</small>` : "") +
              `<div class="dm-meta"><span>${timeStr}</span>${hasZh ? `<button type="button" class="dm-speak-btn" data-dm-speak="${escapeHtml(m.text)}" title="Listen in Chinese">🔊</button>` : ""}</div>` +
            `</div>` +
          `</div>`;
        }).join("") : `<p class="dm-empty">Say hi to ${escapeHtml(active.name)} — only you two can see this private chat!</p>`) +
      `</div>` +
      `<div class="dm-quick-chips">` +
        QUICK_REPLIES.map((q, idx) => `<button type="button" data-dm-quick="${idx}" title="${escapeHtml(q.py)} · ${escapeHtml(q.en)}">${escapeHtml(q.zh)}</button>`).join("") +
      `</div>` +
      `<form class="dm-input-form" data-dm-form>` +
        `<input type="text" data-dm-input maxlength="${MAX_MSG_LEN}" placeholder="Message ${escapeHtml(active.name)} privately…" autocomplete="off" />` +
        `<button type="submit">Send</button>` +
      `</form>`;

    const msgBox = drawer.querySelector("[data-dm-messages]");
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
  }

  // Event delegation inside DM drawer
  drawer.addEventListener("click", event => {
    if (event.target.closest("[data-dm-close]")) {
      setOpen(false);
      return;
    }
    const contactBtn = event.target.closest("[data-dm-contact]");
    if (contactBtn) {
      activeContactId = contactBtn.dataset.dmContact;
      unreadCounts[activeContactId] = 0;
      updateBadge();
      render();
      drawer.querySelector("[data-dm-input]")?.focus();
      return;
    }
    const speakBtn = event.target.closest("[data-dm-speak]");
    if (speakBtn) {
      speakChinese(speakBtn.dataset.dmSpeak);
      return;
    }
    const quickBtn = event.target.closest("[data-dm-quick]");
    if (quickBtn) {
      const q = QUICK_REPLIES[Number(quickBtn.dataset.dmQuick)];
      if (q) sendMessage(q.zh);
    }
  });

  drawer.addEventListener("submit", event => {
    const form = event.target.closest("[data-dm-form]");
    if (!form) return;
    event.preventDefault();
    const input = form.querySelector("[data-dm-input]");
    if (!input) return;
    const val = input.value;
    input.value = "";
    sendMessage(val);
    drawer.querySelector("[data-dm-input]")?.focus();
  });

  function onToggleClick() {
    audio.playClick();
    setOpen(Boolean(drawer.hidden));
  }
  toggleBtn?.addEventListener("click", onToggleClick);

  // Sync live online players from socialRoom
  function onOnlinePlayers(e) {
    onlinePlayers = Array.isArray(e.detail?.players) ? e.detail.players : [];
    selfUserId = e.detail?.selfId || null;
    if (!drawer.hidden) render();
  }

  // Receive private DM from another real player
  function onDmReceive(e) {
    const payload = e.detail;
    if (!payload || !payload.from || typeof payload.text !== "string") return;
    const contactId = `user:${payload.from}`;
    const fromName = String(payload.fromName || "Worldmate").slice(0, 18);
    if (!onlinePlayers.some(p => p.userId === payload.from)) {
      onlinePlayers.push({ userId: payload.from, name: fromName });
    }
    appendMessage(contactId, {
      id: `dm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: contactId,
      fromName,
      text: payload.text.slice(0, MAX_MSG_LEN),
      sentAt: payload.sentAt || new Date().toISOString()
    }, true);
  }

  // Open private chat directly from player list / clicking a player
  function onDmOpen(e) {
    const { userId, name } = e.detail || {};
    if (!userId) return;
    openChatWith(`user:${userId}`, name);
  }

  window.addEventListener("world:online-players", onOnlinePlayers);
  window.addEventListener("world:dm-receive", onDmReceive);
  window.addEventListener("world:dm-open", onDmOpen);

  updateBadge();

  return {
    openChatWith,
    setOpen,
    dispose() {
      toggleBtn?.removeEventListener("click", onToggleClick);
      window.removeEventListener("world:online-players", onOnlinePlayers);
      window.removeEventListener("world:dm-receive", onDmReceive);
      window.removeEventListener("world:dm-open", onDmOpen);
    }
  };
}
