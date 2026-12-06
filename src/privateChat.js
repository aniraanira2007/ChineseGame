// ============================================================================
// WORLDMATES PRIVATE MESSAGING (1-on-1 Direct Messages — REAL FRIENDS ONLY)
// Zero fake NPCs or bots! Only real signed-in friends & online players appear here.
// ============================================================================

import { audio } from "./audioEngine.js";
import { getProfile } from "./profile.js";
import { supabaseClient } from "./supabaseClient.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { showToast } from "./utils/toast.js";

const STORAGE_KEY = "worldmates-real-dm-v2";
const MAX_MSG_LEN = 280;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

export function mountPrivateChat(worldFrame) {
  if (!worldFrame) return { dispose() {} };

  const toggleBtn = document.querySelector("#world-dm-toggle");
  const badgeEl = document.querySelector("#world-dm-badge");
  const drawer = document.querySelector("#world-dm-drawer");
  if (!drawer) return { dispose() {} };

  let onlinePlayers = []; // [{ userId, name, room }]
  let directoryFriends = []; // real signed-in users from player_profiles
  let selfUserId = null;
  let activeContactId = null;
  let unreadCounts = {};
  let threads = loadThreads();
  let searchQuery = "";

  function loadThreads() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (!parsed || typeof parsed !== "object") return {};
      // Keep only real user threads ("user:...")
      const clean = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (k.startsWith("user:") && Array.isArray(v)) clean[k] = v;
      }
      return clean;
    } catch {
      return {};
    }
  }

  function saveThreads() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(threads)); } catch {}
  }

  async function loadRealFriendsDirectory() {
    if (!supabaseClient) return;
    try {
      const { data: sess } = await supabaseClient.auth.getSession();
      const uid = sess?.session?.user?.id;
      selfUserId = uid || selfUserId;
      if (!uid) {
        directoryFriends = [];
        return;
      }
      const { data } = await supabaseClient
        .from("player_profiles")
        .select("user_id,username,country,preferred_language")
        .neq("user_id", uid)
        .order("updated_at", { ascending: false })
        .limit(40);
      if (Array.isArray(data)) {
        directoryFriends = data.map(row => ({
          userId: row.user_id,
          name: String(row.username || "Worldmate").slice(0, 18),
          meta: [row.country, row.preferred_language].filter(Boolean).join(" · ") || "Worldmates Friend",
        }));
        if (!drawer.hidden) render();
      }
    } catch {
      // Optional when offline
    }
  }

  function getRealContacts() {
    const byId = new Map();
    for (const p of onlinePlayers) {
      if (!p.userId || p.userId === selfUserId) continue;
      const cid = `user:${p.userId}`;
      byId.set(cid, {
        id: cid,
        userId: p.userId,
        name: String(p.name || "Worldmate").slice(0, 18),
        avatar: [...String(p.name || "W")][0]?.toUpperCase() || "W",
        color: "#16a34a",
        role: "Online in Shanghai now",
        isOnline: true,
      });
    }
    for (const f of directoryFriends) {
      if (!f.userId || f.userId === selfUserId) continue;
      const cid = `user:${f.userId}`;
      if (!byId.has(cid)) {
        byId.set(cid, {
          id: cid,
          userId: f.userId,
          name: f.name,
          avatar: [...f.name][0]?.toUpperCase() || "W",
          color: "#4f46e5",
          role: f.meta,
          isOnline: false,
        });
      }
    }
    const list = [...byId.values()];
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return list.filter(c => c.name.toLowerCase().includes(q));
    }
    return list;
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
      loadRealFriendsDirectory();
      if (activeContactId) unreadCounts[activeContactId] = 0;
      updateBadge();
      render();
      drawer.querySelector("[data-dm-input]")?.focus();
    }
  }

  function openChatWith(contactId, customName) {
    if (!contactId || !contactId.startsWith("user:")) return;
    const uid = contactId.slice(5);
    if (!onlinePlayers.some(p => p.userId === uid) && !directoryFriends.some(f => f.userId === uid)) {
      directoryFriends.unshift({ userId: uid, name: customName || "Worldmate", meta: "Worldmates Friend" });
    }
    activeContactId = contactId;
    unreadCounts[activeContactId] = 0;
    updateBadge();
    setOpen(true);
  }

  function appendMessage(contactId, msg, isIncoming = false) {
    if (!threads[contactId]) threads[contactId] = [];
    threads[contactId].push(msg);
    if (threads[contactId].length > 80) threads[contactId] = threads[contactId].slice(-80);
    saveThreads();

    if (isIncoming && (drawer.hidden || activeContactId !== contactId)) {
      unreadCounts[contactId] = (unreadCounts[contactId] || 0) + 1;
      updateBadge();
      audio.playClick();
      showToast(`✉️ Private message from ${msg.fromName}: "${msg.text.slice(0, 48)}"`, "info", 3200);
    }
    if (!drawer.hidden) render();
  }

  function sendMessage(rawText) {
    const text = String(rawText || "").trim().slice(0, MAX_MSG_LEN);
    if (!text || !activeContactId) return;
    const contacts = getRealContacts();
    const contact = contacts.find(c => c.id === activeContactId);
    if (!contact?.userId) return;

    const profile = getProfile();
    const myName = String(profile.name || "Worldmate").slice(0, 18);
    const outgoing = {
      id: `out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: "me",
      fromName: myName,
      text,
      sentAt: new Date().toISOString(),
    };
    appendMessage(contact.id, outgoing, false);
    audio.playClick();

    // Real-time 1-on-1 DM broadcast via Supabase Realtime channel
    window.dispatchEvent(new CustomEvent("world:dm-send", {
      detail: { to: contact.userId, text, sentAt: outgoing.sentAt },
    }));
  }

  function render() {
    const contacts = getRealContacts();
    const active = contacts.find(c => c.id === activeContactId) || contacts[0] || null;
    activeContactId = active ? active.id : null;
    const list = active ? (threads[active.id] || []) : [];
    const onlineCount = onlinePlayers.filter(p => p.userId && p.userId !== selfUserId).length;

    const emptyRealFriendsHtml = `
      <div class="dm-real-empty">
        <span class="dm-real-empty-icon">🔒</span>
        <b>Private Chat — Real Friends Only</b>
        <p>${selfUserId
          ? "No other real friends are online right now. Share your game link so your friends can join Shanghai and text you 1-on-1 privately!"
          : "Sign in to your account to send private 1-on-1 messages to real friends (no bots or NPCs here!)."}</p>
        <div class="dm-real-empty-actions">
          ${!selfUserId ? `<button type="button" class="dm-primary-action" data-dm-open-profile>👤 Sign In / Create Account</button>` : ""}
          <button type="button" class="dm-secondary-action" data-dm-copy-invite>🔗 Copy Invite Link for Friend</button>
        </div>
      </div>`;

    drawer.innerHTML =
      `<div class="dm-header">` +
        `<div class="dm-header-title"><span>✉️</span><div><b>Private Messages · Real Friends</b><small>${onlineCount ? `${onlineCount} real friend${onlineCount === 1 ? "" : "s"} online now` : "1-on-1 private chat with real players"}</small></div></div>` +
        `<button type="button" class="dm-close-btn" data-dm-close aria-label="Close messages">×</button>` +
      `</div>` +
      (contacts.length > 0
        ? `<div class="dm-contacts" role="tablist" aria-label="Real friends">` +
            contacts.map(c => {
              const unread = unreadCounts[c.id] || 0;
              const isSel = active && c.id === active.id;
              return `<button type="button" class="dm-contact-chip ${isSel ? "is-selected" : ""}" data-dm-contact="${escapeHtml(c.id)}">` +
                `<span class="dm-avatar" style="background:${c.color}">${escapeHtml(c.avatar)}${c.isOnline ? '<i class="dm-online-dot"></i>' : ""}</span>` +
                `<span class="dm-contact-name">${escapeHtml(c.name)}</span>` +
                (unread > 0 ? `<b class="dm-unread-pill">${unread}</b>` : "") +
              `</button>`;
            }).join("") +
          `</div>` +
          `<div class="dm-thread-banner">` +
            `<span class="dm-lock-badge">🔒 Private DM</span>` +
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
                  `<div class="dm-meta"><span>${timeStr}</span>${hasZh ? `<button type="button" class="dm-speak-btn" data-dm-speak="${escapeHtml(m.text)}" title="Listen in Chinese">🔊</button>` : ""}</div>` +
                `</div>` +
              `</div>`;
            }).join("") : `<p class="dm-empty">Say hi to ${escapeHtml(active.name)} — only you two can see this private chat!</p>`) +
          `</div>` +
          `<form class="dm-input-form" data-dm-form>` +
            `<input type="text" data-dm-input maxlength="${MAX_MSG_LEN}" placeholder="Message ${escapeHtml(active.name)} privately…" autocomplete="off" />` +
            `<button type="submit">Send</button>` +
          `</form>`
        : emptyRealFriendsHtml);

    const msgBox = drawer.querySelector("[data-dm-messages]");
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
  }

  drawer.addEventListener("click", async event => {
    if (event.target.closest("[data-dm-close]")) { setOpen(false); return; }
    if (event.target.closest("[data-dm-open-profile]")) {
      setOpen(false);
      document.querySelector(".top-avatar")?.click();
      return;
    }
    if (event.target.closest("[data-dm-copy-invite]")) {
      const url = `${location.origin}${import.meta.env.BASE_URL}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast("✓ Game link copied! Send it to your friend to chat live.", "success", 2600);
      } catch {
        showToast(`Share this link with your friend: ${url}`, "info", 3600);
      }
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
    if (speakBtn) { speakMandarin(speakBtn.dataset.dmSpeak); }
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

  function onOnlinePlayers(e) {
    onlinePlayers = Array.isArray(e.detail?.players) ? e.detail.players : [];
    selfUserId = e.detail?.selfId || selfUserId;
    if (!drawer.hidden) render();
  }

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
      sentAt: payload.sentAt || new Date().toISOString(),
    }, true);
  }

  function onDmOpen(e) {
    const { userId, name } = e.detail || {};
    if (!userId) return;
    openChatWith(`user:${userId}`, name);
  }

  window.addEventListener("world:online-players", onOnlinePlayers);
  window.addEventListener("world:dm-receive", onDmReceive);
  window.addEventListener("world:dm-open", onDmOpen);
  supabaseClient?.auth.onAuthStateChange((_ev, sess) => {
    selfUserId = sess?.user?.id || null;
    loadRealFriendsDirectory();
  });
  loadRealFriendsDirectory();
  updateBadge();

  return {
    openChatWith,
    setOpen,
    dispose() {
      toggleBtn?.removeEventListener("click", onToggleClick);
      window.removeEventListener("world:online-players", onOnlinePlayers);
      window.removeEventListener("world:dm-receive", onDmReceive);
      window.removeEventListener("world:dm-open", onDmOpen);
    },
  };
}
