import * as THREE from "three";
import { supabaseClient } from "./supabaseClient.js";
import { getProfile } from "./profile.js";
import { createCharacter, freeOutfits, hairColors, skinTones, eyeColors, wardrobeTops, wardrobeBottoms, wardrobeShoes, wardrobeHeadwear, wardrobeBackGear } from "./utils/characterLoader.js";
import { createFaceCamBubble } from "./faceCamBubble.js";
import { createPortraitNameplate } from "./utils/portraitNameplate.js";
import { showToast } from "./utils/toast.js";
import characterCatalog from "./data/characters.json";

const BLOCK_KEY = "worldmates-chat-blocked-v1";
const MUTE_KEY = "worldmates-chat-muted-v1";
const MAX_MESSAGE_LENGTH = 280;
const allowedCharacterIds = new Set(characterCatalog.freeCharacters.map(character => character.id));
const allowedOutfits = new Set(Object.keys(freeOutfits));
const allowedTops = new Set(wardrobeTops.map(t => t.id));
const allowedBottoms = new Set(wardrobeBottoms.map(b => b.id));
const allowedShoes = new Set(wardrobeShoes.map(s => s.id));
const allowedHeadwear = new Set(wardrobeHeadwear.map(h => h.id));
const allowedBackGear = new Set(wardrobeBackGear.map(b => b.id));
const allowedRooms = new Set(["plaza", "classroom", "teahouse", "library", "home", "food", "dumpling", "cafe", "museum", "studio", "garden", "garden-hall", "culture-house", "gym", "restaurant", "math-house", "coffee-house", "apartment", "milktea", "mall", "tourist-center", "wukang-cafe", "night-market", "nightclub", "study-loft", "future-hub"]);
const voiceEnabledByConfig = import.meta.env.VITE_VOICE_ENABLED !== "false";
const h = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function readSet(key) {
  try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return new Set(Array.isArray(value) ? value.filter(item => typeof item === "string") : []); }
  catch { return new Set(); }
}

/** Mounts signed-in, real-time plaza chat. Presence is opt-in; it never creates sample players. */
export function mountSocialRoom(root, { scene = null, camera = null, localPlayer = null, getPlayerState = () => null } = {}) {
  if (!root || root.dataset.socialMounted) return () => {};
  root.dataset.socialMounted = "true";
  const status = root.querySelector("[data-social-status]");
  const form = root.querySelector("[data-chat-form]");
  const input = root.querySelector("[data-chat-input]");
  const list = root.querySelector("[data-chat-messages]");
  const players = root.querySelector("[data-social-players]");
  const joinToggle = root.querySelector("[data-social-presence]");
  const voiceToggle = root.querySelector("[data-voice-toggle]");
  const voiceStatus = root.querySelector("[data-voice-status]");
  const worldStatus = document.querySelector("#social-world-status");
  const blocked = readSet(BLOCK_KEY);
  const muted = readSet(MUTE_KEY);
  const messages = [];
  const client = supabaseClient;
  let session = null;
  let channel = null;
  let disposed = false;
  let subscribed = false;
  let authSubscription = null;
  let lastReportAt = 0;
  let lastMessageAt = 0;
  const remotePlayers = new Map();
  let lastMovementAt = 0;
  let isVisible = true;
  const voiceRetryAfter = new Map();
  let localStream = null;
  let voiceEnabled = false;
  let callActive = false;
  let cameraActive = true;
  let micActive = true;
  const voicePeers = new Map();

  const videoDock = document.querySelector("#world-video-dock");
  const videoToggleBtn = document.querySelector("#world-video-call-toggle");
  const videoMiniPill = document.querySelector("#video-dock-minimized-pill");
  const videoCountEl = document.querySelector("#video-call-peer-count");
  const videoMiniCountEl = document.querySelector("#video-mini-count");
  const localVideo = document.querySelector("#video-elem-local");
  const localCamOff = document.querySelector("#video-local-off");
  const remotesGrid = document.querySelector("#video-remotes-grid");
  const toggleCamBtn = document.querySelector("#video-toggle-cam");
  const toggleMicBtn = document.querySelector("#video-toggle-mic");
  const minimizeBtn = document.querySelector("#video-dock-minimize");
  const leaveBtn = document.querySelector("#video-dock-leave");

  // Always-visible 3D HUD Live Mic & Inline Room Chat Bar (v18)
  const hudMicBtn = document.querySelector("#world-mic-toggle");
  const hudChatForm = document.querySelector("#world-inline-chat-form");
  const hudChatInput = document.querySelector("#world-inline-chat-input");
  const hudLiveFeed = document.querySelector("#world-live-feed");
  let micMeterCtx = null;
  let micMeterRaf = 0;

  function syncHudMicUi(isLive, speaking = false) {
    if (!hudMicBtn) return;
    hudMicBtn.classList.toggle("is-live", Boolean(isLive));
    hudMicBtn.classList.toggle("is-speaking", Boolean(isLive && speaking));
    const lbl = hudMicBtn.querySelector(".comms-mic-label");
    if (lbl) lbl.textContent = isLive ? "Live" : "Mic";
    hudMicBtn.title = isLive ? "Microphone is LIVE — Tap or press M to mute" : "Open Microphone to Talk Live with Friends (Key M)";
  }

  function stopMicMeter() {
    if (micMeterRaf) { cancelAnimationFrame(micMeterRaf); micMeterRaf = 0; }
    try { micMeterCtx?.close(); } catch {}
    micMeterCtx = null;
    syncHudMicUi(false, false);
  }

  function startMicMeter(stream) {
    stopMicMeter();
    syncHudMicUi(true, false);
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      micMeterCtx = new AC();
      const src = micMeterCtx.createMediaStreamSource(stream);
      const analyser = micMeterCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!voiceEnabled || !micActive || !micMeterCtx) { syncHudMicUi(Boolean(voiceEnabled && micActive), false); return; }
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        syncHudMicUi(true, avg > 14);
        micMeterRaf = requestAnimationFrame(loop);
      };
      micMeterRaf = requestAnimationFrame(loop);
    } catch {
      syncHudMicUi(true, false);
    }
  }

  function pushLiveFeed(sender, text, kind = "peer") {
    if (!hudLiveFeed || !text) return;
    const row = document.createElement("div");
    row.className = `world-live-msg ${kind === "self" ? "is-self" : kind === "sys" ? "is-sys" : ""}`;
    row.innerHTML = kind === "sys"
      ? h(text)
      : `<b>${h(sender)}:</b><span>${h(text)}</span>`;
    hudLiveFeed.appendChild(row);
    while (hudLiveFeed.children.length > 4) hudLiveFeed.firstElementChild?.remove();
    setTimeout(() => {
      row.style.transition = "opacity 0.4s ease";
      row.style.opacity = "0";
      setTimeout(() => row.remove(), 420);
    }, 18000);
  }

  async function toggleAudioMicHud() {
    if (voiceEnabled && localStream) {
      await stopVoice("Microphone turned off.");
      stopMicMeter();
      showToast("🔇 Microphone muted.", "info", 1800);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast("🎙️ Microphone is not supported in this browser — use the chat box beside it!", "warning", 3000);
      return;
    }
    const lbl = hudMicBtn?.querySelector(".comms-mic-label");
    if (lbl) lbl.textContent = "…";
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      voiceEnabled = true;
      micActive = true;
      cameraActive = false;
      callActive = false;
      startMicMeter(localStream);
      if (joinToggle && !joinToggle.checked && session) {
        joinToggle.checked = true;
        await trackPresence().catch(() => {});
      }
      updateVoicePeers();
      if (session && subscribed) {
        showToast("🎙️ Mic LIVE! Friends nearby can hear you now (press M to mute).", "success", 2800);
        pushLiveFeed("", "🎙️ Your microphone is LIVE for nearby friends.", "sys");
      } else {
        showToast("🎙️ Mic ON! Sign in from your Profile so real friends in Shanghai can hear you live.", "info", 3400);
        pushLiveFeed("", "🎙️ Mic ON (sign in from Profile so friends can hear you live).", "sys");
      }
    } catch (err) {
      syncHudMicUi(false, false);
      showToast("🎙️ Microphone permission denied — allow mic access or type in the chat box beside it!", "warning", 3400);
    }
  }

  function voiceMessage(message) { if (voiceStatus) voiceStatus.textContent = message; }

  function updateVideoCount() {
    const total = 1 + voicePeers.size;
    if (videoCountEl) videoCountEl.textContent = String(total);
    if (videoMiniCountEl) videoMiniCountEl.textContent = String(total);
  }

  let localFaceBubble = null;

  function setNameplateVisible(rootObj, visible) {
    if (!rootObj) return;
    rootObj.children.forEach(child => {
      if (child.userData?.nameplate) child.visible = Boolean(visible);
    });
  }

  function syncLocalFaceBubble() {
    if (!localPlayer || !localVideo) return;
    const hasLiveVideo = Boolean(callActive && cameraActive && localStream?.getVideoTracks()?.some(t => t.enabled && t.readyState === "live"));
    // Hide the static portrait nameplate whenever Face Cam is live so it NEVER overlaps the user's face!
    setNameplateVisible(localPlayer, !hasLiveVideo);
    window.dispatchEvent(new CustomEvent("world:local-facecam", { detail: { active: hasLiveVideo } }));
    if (hasLiveVideo) {
      if (!localFaceBubble) {
        localFaceBubble = createFaceCamBubble({
          videoEl: localVideo,
          isLocal: true,
          label: getProfile().name || "You",
          accentColor: "#facc15",
          baseY: 2.58,
          radius: 0.44,
        });
        localPlayer.add(localFaceBubble.group);
      } else {
        localFaceBubble.setLabel(getProfile().name || "You");
      }
      localFaceBubble.setVisible(true);
    } else if (localFaceBubble) {
      localFaceBubble.setVisible(false);
    }
  }

  function attachRemoteFaceBubble(userId, videoEl, stream) {
    const remote = remotePlayers.get(userId);
    if (!remote || !videoEl || !stream) return;
    const videoTracks = stream.getVideoTracks();
    const hasVideo = videoTracks.length > 0 && videoTracks.some(t => t.readyState === "live" && !t.muted);
    if (remote.faceBubble) {
      remote.faceBubble.dispose();
      remote.faceBubble = null;
    }
    if (videoTracks.length > 0) {
      const bubble = createFaceCamBubble({
        videoEl,
        isLocal: false,
        label: remote.name || "Worldmate",
        accentColor: "#34d399",
        baseY: 2.68,
        radius: 0.42,
      });
      remote.wrapper.add(bubble.group);
      bubble.setVisible(hasVideo);
      setNameplateVisible(remote.wrapper, !hasVideo);
      remote.faceBubble = bubble;
      const track = videoTracks[0];
      track.onmute = () => { bubble.setVisible(false); setNameplateVisible(remote.wrapper, true); };
      track.onunmute = () => { bubble.setVisible(true); setNameplateVisible(remote.wrapper, false); };
      track.onended = () => { bubble.setVisible(false); setNameplateVisible(remote.wrapper, true); };
    }
  }

  function renderRemoteVideo(userId, stream) {
    if (!remotesGrid) return;
    let card = remotesGrid.querySelector(`[data-remote-card="${userId}"]`);
    const remoteName = remotePlayers.get(userId)?.name || "Worldmate";
    if (!card) {
      card = document.createElement("div");
      card.className = "video-stream-card remote-stream";
      card.dataset.remoteCard = userId;
      card.innerHTML = `
        <video autoplay playsinline data-remote-video="${userId}"></video>
        <div class="video-cam-off-placeholder" data-remote-off="${userId}" hidden>
          <span class="video-cam-off-avatar">${h(remoteName[0] || "W")}</span>
          <small>Cam off</small>
        </div>
        <span class="video-stream-tag">${h(remoteName)}</span>
      `;
      remotesGrid.appendChild(card);
    }
    const video = card.querySelector(`[data-remote-video="${userId}"]`);
    if (video) {
      video.srcObject = stream;
      video.muted = muted.has(userId) || blocked.has(userId);
      video.play().catch(() => {});
      attachRemoteFaceBubble(userId, video, stream);
    }
    updateVideoCount();
  }

  function removeRemoteVideo(userId) {
    const card = remotesGrid?.querySelector(`[data-remote-card="${userId}"]`);
    if (card) card.remove();
    const remote = remotePlayers.get(userId);
    if (remote?.faceBubble) {
      remote.faceBubble.dispose();
      remote.faceBubble = null;
    }
    updateVideoCount();
  }

  function sendSignal(targetId, signal) {
    if (!channel || !session) return;
    channel.send({ type: "broadcast", event: "rtc", payload: { from: session.user.id, to: targetId, ...signal } }).catch(() => {});
  }

  function isVoiceNearby(userId) {
    const remote = remotePlayers.get(userId), local = getPlayerState();
    if (!remote || !local || remote.room !== (local.room || "plaza")) return false;
    const dx = local.x - remote.target.x, dy = local.y - remote.target.y, dz = local.z - remote.target.z;
    return dx * dx + dy * dy + dz * dz <= 81;
  }

  function closeVoicePeer(userId) {
    const peer = voicePeers.get(userId);
    if (!peer) return;
    peer.connection.onicecandidate = null;
    peer.connection.ontrack = null;
    peer.connection.close();
    peer.audio?.remove();
    removeRemoteVideo(userId);
    voicePeers.delete(userId);
    updateVideoCount();
  }

  function makeVoicePeer(userId) {
    if (!localStream || !voiceEnabled || blocked.has(userId) || voicePeers.has(userId)) return voicePeers.get(userId);
    const connection = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    const peer = { connection, audio: null, pendingIce: [], offerSent: false };
    voicePeers.set(userId, peer);
    localStream.getTracks().forEach(track => connection.addTrack(track, localStream));
    connection.onicecandidate = event => { if (event.candidate) sendSignal(userId, { kind: "ice", candidate: event.candidate }); };
    connection.ontrack = event => {
      let audio = peer.audio;
      if (!audio) { audio = document.createElement("audio"); audio.autoplay = true; audio.playsInline = true; audio.dataset.voicePeer = userId; root.appendChild(audio); peer.audio = audio; }
      audio.srcObject = event.streams[0];
      audio.muted = muted.has(userId) || blocked.has(userId);
      audio.play().catch(() => voiceMessage("Tap the page once to allow audio playback."));
      renderRemoteVideo(userId, event.streams[0]);
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed") { voiceRetryAfter.set(userId, Date.now() + 5000); closeVoicePeer(userId); }
      else if (connection.connectionState === "closed") closeVoicePeer(userId);
      else if (connection.connectionState === "connected") voiceMessage("Nearby voice is connected. Move away or press Stop to leave.");
    };
    updateVideoCount();
    return peer;
  }

  async function receiveSignal(payload) {
    if (!payload || payload.to !== session?.user?.id || !payload.from || payload.from === session.user.id || blocked.has(payload.from) || !isVoiceNearby(payload.from)) return;
    if (payload.kind === "offer" && (!voiceEnabled || !remotePlayers.has(payload.from))) return;
    const peer = makeVoicePeer(payload.from);
    if (!peer) return;
    const pc = peer.connection;
    try {
      if (payload.kind === "offer" && payload.description) {
        await pc.setRemoteDescription(payload.description);
        for (const candidate of peer.pendingIce.splice(0)) await pc.addIceCandidate(candidate);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        sendSignal(payload.from, { kind: "answer", description: pc.localDescription });
      } else if (payload.kind === "answer" && payload.description && !pc.remoteDescription) {
        await pc.setRemoteDescription(payload.description);
        for (const candidate of peer.pendingIce.splice(0)) await pc.addIceCandidate(candidate);
      } else if (payload.kind === "ice" && payload.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(payload.candidate);
        else peer.pendingIce.push(payload.candidate);
      }
    } catch (error) {
      console.warn("Worldmates voice connection could not negotiate.", error);
      voiceRetryAfter.set(payload.from, Date.now() + 5000);
      closeVoicePeer(payload.from);
    }
  }

  async function stopVoice(message = "Voice is off.") {
    voiceEnabled = false;
    callActive = false;
    for (const userId of [...voicePeers.keys()]) closeVoicePeer(userId);
    voiceRetryAfter.clear();
    localStream?.getTracks().forEach(track => track.stop());
    localStream = null;
    if (localFaceBubble) {
      localFaceBubble.dispose();
      localFaceBubble = null;
    }
    setNameplateVisible(localPlayer, true);
    window.dispatchEvent(new CustomEvent("world:local-facecam", { detail: { active: false } }));
    if (localVideo) localVideo.srcObject = null;
    if (remotesGrid) remotesGrid.innerHTML = "";
    if (videoDock) videoDock.hidden = true;
    if (videoMiniPill) videoMiniPill.hidden = true;
    if (videoToggleBtn) {
      videoToggleBtn.textContent = "📹 Face Cam";
      videoToggleBtn.classList.remove("is-active");
    }
    if (voiceToggle) voiceToggle.textContent = "Start nearby voice";
    stopMicMeter();
    voiceMessage(message);
    updateVideoCount();
  }

  async function startVideoCall() {
    if (!navigator.mediaDevices?.getUserMedia) {
      say("Camera is not supported in this browser.", "error");
      showToast("📹 Camera is not supported in this browser.", "warning", 3000);
      return;
    }
    if (callActive) {
      stopVoice("Face Cam turned off.");
      return;
    }
    if (videoToggleBtn) videoToggleBtn.textContent = "Starting…";
    try {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: { width: { ideal: 360 }, height: { ideal: 360 }, facingMode: "user", frameRate: { max: 24 } }
        });
        cameraActive = localStream.getVideoTracks().length > 0;
        micActive = localStream.getAudioTracks().length > 0;
      } catch {
        try {
          // Fallback: camera-only so users without a mic still get 3D Face Cam above their head!
          localStream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { width: { ideal: 360 }, height: { ideal: 360 }, facingMode: "user", frameRate: { max: 24 } }
          });
          cameraActive = localStream.getVideoTracks().length > 0;
          micActive = false;
        } catch {
          localStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            video: false
          });
          cameraActive = false;
          micActive = true;
        }
      }
      callActive = true;
      voiceEnabled = true;

      if (localVideo) {
        localVideo.srcObject = localStream;
        localVideo.play().catch(() => {});
      }
      if (localCamOff) localCamOff.hidden = cameraActive;
      // Show compact minimized pill when 3D Face Cam bubble is active so the 3D view stays unobstructed!
      if (videoDock) videoDock.hidden = cameraActive;
      if (videoMiniPill) videoMiniPill.hidden = !cameraActive;
      if (videoToggleBtn) {
        videoToggleBtn.textContent = cameraActive ? "📹 Face Cam ON" : "🎙️ Voice ON";
        videoToggleBtn.classList.add("is-active");
      }
      syncLocalFaceBubble();
      if (joinToggle && !joinToggle.checked) {
        joinToggle.checked = true;
        await trackPresence().catch(() => {});
      }
      if (voiceToggle) voiceToggle.textContent = "Stop Face Cam";
      voiceMessage(cameraActive ? "3D Face Cam is live above your head! Nearby players can see you." : "Voice active. Nearby players can hear you.");
      updateVideoCount();
      updateVoicePeers();
    } catch (err) {
      console.warn("Face Cam error:", err);
      const errMsg = "Camera or microphone permission unavailable. Allow camera access in your browser to use Face Cam.";
      say(errMsg, "error");
      showToast(`📹 ${errMsg}`, "warning", 3400);
      if (videoToggleBtn) videoToggleBtn.textContent = "📹 Face Cam";
    }
  }

  function toggleCamera() {
    const videoTracks = localStream?.getVideoTracks() || [];
    if (!videoTracks.length) return;
    cameraActive = !cameraActive;
    videoTracks.forEach(t => { t.enabled = cameraActive; });
    if (localVideo) localVideo.style.opacity = cameraActive ? "1" : "0";
    if (localCamOff) localCamOff.hidden = cameraActive;
    if (toggleCamBtn) {
      toggleCamBtn.classList.toggle("is-muted", !cameraActive);
      toggleCamBtn.querySelector(".video-btn-label").textContent = cameraActive ? "Cam" : "Off";
    }
    if (videoToggleBtn) videoToggleBtn.textContent = cameraActive ? "📹 Face Cam ON" : "📷 Cam Paused";
    syncLocalFaceBubble();
  }

  function toggleMic() {
    const audioTracks = localStream?.getAudioTracks() || [];
    if (!audioTracks.length) return;
    micActive = !micActive;
    audioTracks.forEach(t => { t.enabled = micActive; });
    if (toggleMicBtn) {
      toggleMicBtn.classList.toggle("is-muted", !micActive);
      toggleMicBtn.querySelector(".video-btn-label").textContent = micActive ? "Mic" : "Muted";
    }
  }

  function minimizeVideoDock() {
    if (videoDock) videoDock.hidden = true;
    if (videoMiniPill) videoMiniPill.hidden = false;
  }

  function restoreVideoDock() {
    if (videoDock) videoDock.hidden = false;
    if (videoMiniPill) videoMiniPill.hidden = true;
  }

  async function startVoice() {
    if (callActive) {
      stopVoice();
      return;
    }
    await startVideoCall();
  }

  function updateVoicePeers() {
    if (!voiceEnabled || !localStream || !session) return;
    const local = getPlayerState();
    if (!local) return;
    for (const [userId, remote] of remotePlayers) {
      const dx = local.x - remote.target.x, dy = local.y - remote.target.y, dz = local.z - remote.target.z;
      const nearby = remote.room === (local.room || "plaza") && dx * dx + dy * dy + dz * dz <= 81;
      if (!nearby || blocked.has(userId)) { closeVoicePeer(userId); continue; }
      if (Date.now() < (voiceRetryAfter.get(userId) || 0)) continue;
      if (session.user.id.localeCompare(userId) < 0) {
        const peer = makeVoicePeer(userId);
        if (peer?.offerSent && !peer.connection.remoteDescription && Date.now() - peer.offerAt > 8000) { voiceRetryAfter.set(userId, Date.now() + 5000); closeVoicePeer(userId); continue; }
        if (peer && !peer.offerSent) {
          peer.offerSent = true;
          peer.offerAt = Date.now();
          peer.connection.createOffer().then(offer => peer.connection.setLocalDescription(offer)).then(() => sendSignal(userId, { kind: "offer", description: peer.connection.localDescription })).catch(error => {
            console.warn("Worldmates voice offer failed.", error); voiceRetryAfter.set(userId, Date.now() + 5000); closeVoicePeer(userId);
          });
        }
      }
    }
    for (const userId of [...voicePeers.keys()]) if (!remotePlayers.has(userId)) closeVoicePeer(userId);
  }

  function disposeRemotes() { for (const userId of [...remotePlayers.keys()]) destroyRemote(userId); }

  function say(message, kind = "") {
    if (!status) return;
    status.textContent = message;
    status.dataset.kind = kind;
  }

  function renderWorldStatus() {
    if (!worldStatus) return;
    const shared = Boolean(isVisible && subscribed && joinToggle?.checked);
    worldStatus.lastChild.textContent = shared ? " SHARED WORLD" : " SOLO WORLD";
    worldStatus.setAttribute("aria-label", shared ? "Shared multiplayer world" : "Single-player world");
  }

  function saveSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify([...value])); }
    catch { say("Your browser could not save this privacy choice.", "error"); }
  }

  function renderMessages() {
    if (!list) return;
    if (!messages.length) {
      list.innerHTML = '<p class="social-empty">No messages yet. Say ni hao to the plaza.</p>';
      return;
    }
    list.innerHTML = messages.slice(-40).map(message => {
      const own = message.userId === session?.user?.id;
      const hiddenByChoice = !own && (muted.has(message.userId) || blocked.has(message.userId));
      return `<article class="social-message"><b>${h(message.name)}${own ? " <small>(you)</small>" : ""}</b><time>${h(new Date(message.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</time><p>${hiddenByChoice ? "Message hidden by your mute or block setting." : h(message.text)}</p>${own ? "" : `<div class="social-message-tools"><button type="button" data-player-action="dm" data-player-id="${h(message.userId)}" data-player-name="${h(message.name)}">✉️ Private</button><button type="button" data-player-action="mute" data-player-id="${h(message.userId)}">${muted.has(message.userId) ? "Show chat" : "Mute chat"}</button><button type="button" data-player-action="block" data-player-id="${h(message.userId)}">${blocked.has(message.userId) ? "Unblock" : "Block"}</button><button type="button" data-player-action="report" data-player-id="${h(message.userId)}">Report</button></div>`}</article>`;
    }).join("");
    list.scrollTop = list.scrollHeight;
  }

  function renderPlayers() {
    if (!players || !channel || !session) return;
    const state = channel.presenceState();
    const uniqueRows = new Map();
    Object.values(state).flat().forEach(row => {
      if (row.userId && row.userId !== session.user.id && !blocked.has(row.userId) && !uniqueRows.has(row.userId)) uniqueRows.set(row.userId, row);
    });
    const rows = [...uniqueRows.values()];
    syncRemotePlayers(rows);
    window.dispatchEvent(new CustomEvent("world:online-players", { detail: { players: rows, selfId: session.user.id } }));
    players.innerHTML = rows.length ? rows.map(row => `<div class="social-player"><span class="social-player-dot"></span><b>${h(row.name || "Worldmate")}</b><div><button type="button" data-player-action="dm" data-player-id="${h(row.userId)}" data-player-name="${h(row.name || "Worldmate")}">✉️ DM</button><button type="button" data-player-action="mute" data-player-id="${h(row.userId)}">${muted.has(row.userId) ? "Show chat" : "Mute chat"}</button><button type="button" data-player-action="block" data-player-id="${h(row.userId)}">${blocked.has(row.userId) ? "Unblock" : "Block"}</button><button type="button" data-player-action="report" data-player-id="${h(row.userId)}">Report</button></div></div>`).join("") : '<p class="social-empty">No other signed-in players have chosen to appear here.</p>';
  }

  function safeAppearance(value) {
    const candidate = value && typeof value === "object" ? value : {};
    return {
      characterId: allowedCharacterIds.has(candidate.characterId) ? candidate.characterId : "boy-base",
      outfitId: typeof candidate.outfitId === "string" && allowedOutfits.has(candidate.outfitId) ? candidate.outfitId : "cloud-campus",
      hairColor: typeof candidate.hairColor === "string" && candidate.hairColor in hairColors ? candidate.hairColor : "midnight",
      skinTone: typeof candidate.skinTone === "string" && candidate.skinTone in skinTones ? candidate.skinTone : "warm",
      eyeColor: typeof candidate.eyeColor === "string" && candidate.eyeColor in eyeColors ? candidate.eyeColor : "ocean",
      topId: typeof candidate.topId === "string" && allowedTops.has(candidate.topId) ? candidate.topId : "none",
      bottomId: typeof candidate.bottomId === "string" && allowedBottoms.has(candidate.bottomId) ? candidate.bottomId : "none",
      shoesId: typeof candidate.shoesId === "string" && allowedShoes.has(candidate.shoesId) ? candidate.shoesId : "none",
      accessoryId: typeof candidate.accessoryId === "string" && allowedHeadwear.has(candidate.accessoryId) ? candidate.accessoryId : "none",
      backGearId: typeof candidate.backGearId === "string" && allowedBackGear.has(candidate.backGearId) ? candidate.backGearId : "none",
    };
  }

  function makeNameplate(name, characterId = "boy-base") {
    return createPortraitNameplate({
      name: String(name || "Worldmate").slice(0, 18),
      characterId,
      yOffset: 2.52,
      scale: 0.96,
      isOnline: true,
    });
  }

  function destroyRemote(userId) {
    const remote = remotePlayers.get(userId);
    if (!remote) return;
    if (remote.faceBubble) {
      remote.faceBubble.dispose();
      remote.faceBubble = null;
    }
    if (remote.avatar) {
      const root = remote.avatar.root;
      remote.avatar.dispose();
      root.traverse(item => { (Array.isArray(item.material) ? item.material : item.material ? [item.material] : []).forEach(material => material.dispose()); });
    }
    if (remote.wrapper) {
      scene?.remove(remote.wrapper);
      remote.wrapper.traverse(item => { if (item.userData.nameplate && item.material) { item.material.map?.dispose(); item.material.dispose(); } });
    }
    remotePlayers.delete(userId);
  }

  function syncRemotePlayers(rows) {
    if (!scene || !session) return;
    const activeIds = new Set();
    rows.slice(0, 8).forEach(row => {
      if (!row.userId || row.userId === session.user.id || blocked.has(row.userId)) return;
      activeIds.add(row.userId);
      const appearance = safeAppearance(row.appearance);
      let remote = remotePlayers.get(row.userId);
      if (!remote || remote.characterId !== appearance.characterId) {
        if (remote) destroyRemote(row.userId);
        const wrapper = new THREE.Group();
        const avatar = createCharacter({ characterId: appearance.characterId, appearance, playerIdentity: row.name || "Worldmate" });
        avatar.root.scale.setScalar(0.92 * (avatar.root.userData.renderScale || 1));
        wrapper.add(avatar.root, makeNameplate(row.name, appearance.characterId)); scene.add(wrapper);
        wrapper.traverse(object => { for (let layer = 1; layer <= 28; layer++) object.layers.enable(layer); });
        remote = { wrapper, avatar, faceBubble: null, characterId: appearance.characterId, target: new THREE.Vector3(), yaw: Number(row.yaw) || 0, room: row.room || "plaza", animation: "idle", name: row.name || "Worldmate" };
        remotePlayers.set(row.userId, remote);
        // If their WebRTC video stream already arrived, attach their 3D Face Cam bubble now
        const existingVid = remotesGrid?.querySelector(`[data-remote-video="${row.userId}"]`);
        if (existingVid?.srcObject) attachRemoteFaceBubble(row.userId, existingVid, existingVid.srcObject);
      } else {
        const nextName = String(row.name || "Worldmate").slice(0, 18);
        if (nextName !== remote.name) {
          const oldLabel = remote.wrapper.children.find(item => item.userData.nameplate);
          if (oldLabel) { remote.wrapper.remove(oldLabel); oldLabel.material.map?.dispose(); oldLabel.material.dispose(); }
          remote.wrapper.add(makeNameplate(nextName));
          remote.faceBubble?.setLabel(nextName);
        }
        remote.name = nextName;
        remote.avatar.updateAppearance(appearance);
      }
      const position = row.position || {};
      if ([position.x, position.y, position.z].every(Number.isFinite)) remote.target.set(THREE.MathUtils.clamp(position.x, -70, 70), THREE.MathUtils.clamp(position.y, 0, 6), THREE.MathUtils.clamp(position.z, -70, 70));
      remote.yaw = Number.isFinite(row.yaw) ? row.yaw : remote.yaw;
      remote.room = allowedRooms.has(row.room) ? row.room : "plaza";
      remote.animation = String(row.animation || "idle").toLowerCase();
    });
    for (const id of remotePlayers.keys()) if (!activeIds.has(id)) destroyRemote(id);
  }

  function updateRemotePlayers(delta, time = performance.now()) {
    const local = getPlayerState();
    if (localFaceBubble) {
      localFaceBubble.update(camera, time, { seated: local?.animation === "sit" });
    }
    for (const remote of remotePlayers.values()) {
      const sameRoom = local && remote.room === (local.room || "plaza");
      remote.wrapper.visible = Boolean(isVisible && sameRoom);
      if (!sameRoom) continue;
      remote.wrapper.position.lerp(remote.target, 1 - Math.exp(-12 * Math.min(delta, 0.05)));
      const difference = Math.atan2(Math.sin(remote.yaw - remote.wrapper.rotation.y), Math.cos(remote.yaw - remote.wrapper.rotation.y));
      remote.wrapper.rotation.y += difference * (1 - Math.exp(-12 * Math.min(delta, 0.05)));
      if (remote.avatar.animation !== remote.animation) remote.avatar.setAnimation(remote.animation);
      remote.avatar.update(Math.min(delta, 0.05));
      if (remote.faceBubble) {
        remote.faceBubble.update(camera, time, { seated: remote.animation === "sit" });
      }
    }
    updateVoicePeers();
  }

  async function leaveChannel() {
    subscribed = false;
    await stopVoice("Voice stopped because the plaza connection changed.");
    renderWorldStatus();
    const old = channel;
    channel = null;
    disposeRemotes();
    if (old && client) await client.removeChannel(old);
    if (players) players.innerHTML = '<p class="social-empty">Connect to the plaza to see opted-in players.</p>';
  }

  async function joinChannel(nextSession) {
    if (disposed || !client || !nextSession?.user) {
      session = null;
      messages.length = 0;
      renderMessages();
      await leaveChannel();
      form?.querySelectorAll("input,button").forEach(control => { control.disabled = true; });
      if (joinToggle) joinToggle.disabled = true;
      if (voiceToggle) voiceToggle.disabled = true;
      say(client ? "Sign in from your profile to use plaza chat." : "Chat needs the Supabase connection and SQL setup.", "error");
      return;
    }
    if (session?.user?.id === nextSession.user.id && channel) return;
    await leaveChannel();
    messages.length = 0;
    renderMessages();
    session = nextSession;
    form?.querySelectorAll("input,button").forEach(control => { control.disabled = false; });
    if (joinToggle) joinToggle.disabled = false;
    if (voiceToggle) voiceToggle.disabled = !voiceEnabledByConfig;
    if (voiceToggle) voiceToggle.textContent = voiceEnabledByConfig ? "Start nearby voice" : "Voice not ready";
    if (!voiceEnabledByConfig) voiceMessage("Voice is not enabled yet. The project needs secure voice server setup and testing.");
    say("Connecting to the shared plaza…");
    channel = client.channel("worldmates:plaza", {
      config: { private: true, presence: { key: nextSession.user.id }, broadcast: { self: false } },
    });
    channel
      .on("presence", { event: "sync" }, renderPlayers)
      .on("presence", { event: "join" }, renderPlayers)
      .on("presence", { event: "leave" }, renderPlayers)
      .on("broadcast", { event: "move" }, ({ payload }) => {
        if (!payload || payload.userId === session?.user?.id || blocked.has(payload.userId)) return;
        const remote = remotePlayers.get(payload.userId);
        if (!remote) return;
        const position = payload.position || {};
        if ([position.x, position.y, position.z].every(Number.isFinite)) remote.target.set(THREE.MathUtils.clamp(position.x, -70, 70), THREE.MathUtils.clamp(position.y, 0, 6), THREE.MathUtils.clamp(position.z, -70, 70));
        if (Number.isFinite(payload.yaw)) remote.yaw = payload.yaw;
        if (allowedRooms.has(payload.room)) remote.room = payload.room;
        if (["idle", "walk", "run", "jump", "land", "wave", "sit", "dance", "celebrate"].includes(payload.animation)) remote.animation = payload.animation;
      })
      .on("broadcast", { event: "rtc" }, ({ payload }) => { receiveSignal(payload); })
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        if (!payload || payload.userId === session?.user?.id || typeof payload.text !== "string" || payload.text.length > MAX_MESSAGE_LENGTH) return;
        const senderName = String(payload.name || "Worldmate").slice(0, 18);
        messages.push({ userId: payload.userId, name: senderName, text: payload.text, sentAt: payload.sentAt || new Date().toISOString() });
        renderMessages();
        if (!blocked.has(payload.userId) && !muted.has(payload.userId)) {
          pushLiveFeed(senderName, payload.text, "peer");
        }
      })
      .on("broadcast", { event: "dm" }, ({ payload }) => {
        if (!payload || payload.to !== session?.user?.id || !payload.from || payload.from === session?.user?.id || blocked.has(payload.from)) return;
        if (typeof payload.text !== "string" || payload.text.length > MAX_MESSAGE_LENGTH) return;
        window.dispatchEvent(new CustomEvent("world:dm-receive", {
          detail: {
            from: payload.from,
            fromName: String(payload.fromName || "Worldmate").slice(0, 18),
            text: payload.text,
            sentAt: payload.sentAt || new Date().toISOString()
          }
        }));
      })
      .subscribe(async state => {
        if (disposed || !channel) return;
        if (state === "SUBSCRIBED") {
          subscribed = true;
          say("Connected. Only signed-in players’ messages appear here.", "success");
          if (joinToggle?.checked) await trackPresence();
          renderPlayers();
          renderWorldStatus();
        } else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(state)) {
          subscribed = false;
          say("Could not connect. Check the Supabase realtime SQL and your connection.", "error");
        }
      });
  }

  async function trackPresence() {
    if (!channel || !subscribed || !session) return;
    const profile = getProfile();
    const local = getPlayerState() || { x: 0, y: 0, z: 0, yaw: 0, room: "plaza", animation: "idle" };
    const result = await channel.track({
      userId: session.user.id, name: String(profile.name || "Worldmate").slice(0, 18),
      appearance: safeAppearance(profile.appearance),
      position: { x: local.x, y: local.y, z: local.z }, yaw: local.yaw, room: local.room || "plaza", animation: local.animation || "idle",
      joinedAt: new Date().toISOString(),
    });
    if (result !== "ok") say("Presence could not be shared. Chat may still work.", "error");
    renderWorldStatus();
  }

  function publish(timestamp) {
    if (!isVisible || !joinToggle?.checked || !subscribed || !channel || !session || timestamp - lastMovementAt < 150) return;
    lastMovementAt = timestamp;
    const local = getPlayerState();
    if (!local || ![local.x, local.y, local.z, local.yaw].every(Number.isFinite)) return;
    const result = channel.send({ type: "broadcast", event: "move", payload: {
      userId: session.user.id,
      position: { x: THREE.MathUtils.clamp(local.x, -70, 70), y: THREE.MathUtils.clamp(local.y, 0, 6), z: THREE.MathUtils.clamp(local.z, -70, 70) }, yaw: local.yaw,
      room: allowedRooms.has(local.room) ? local.room : "plaza",
      animation: ["idle", "walk", "run", "jump", "land", "wave", "sit", "dance", "celebrate"].includes(local.animation) ? local.animation : "idle",
    } });
    result.catch(() => say("Movement sync paused. Check the connection.", "error"));
  }

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    const text = input?.value.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text || !channel || !subscribed || !session) return;
    if (Date.now() - lastMessageAt < 900) { say("Please wait a moment before sending another message.", "error"); return; }
    lastMessageAt = Date.now();
    const profile = getProfile();
    const message = { userId: session.user.id, name: String(profile.name || "Worldmate").slice(0, 18), text, sentAt: new Date().toISOString() };
    const result = await channel.send({ type: "broadcast", event: "chat", payload: message });
    if (result !== "ok") { say("Message could not send. Try again when the plaza reconnects.", "error"); return; }
    messages.push(message);
    input.value = "";
    renderMessages();
    say("Message sent.", "success");
  });

  joinToggle?.addEventListener("change", async () => {
    if (joinToggle.checked) await trackPresence();
    else {
      if (channel && subscribed) await channel.untrack();
      if (voiceEnabled) await stopVoice("Voice stopped because you hid your presence.");
    }
    renderWorldStatus();
    say(joinToggle.checked ? "You appear in the opted-in plaza list." : "You are hidden from the player list; chat remains available.", "success");
  });

  voiceToggle?.addEventListener("click", () => {
    if (voiceEnabled) stopVoice();
    else startVoice();
  });

  hudMicBtn?.addEventListener("click", () => {
    hudMicBtn.blur();
    toggleAudioMicHud();
  });

  hudChatForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const text = hudChatInput?.value.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text) { hudChatInput?.blur(); return; }
    hudChatInput.value = "";
    hudChatInput.blur();
    const profile = getProfile();
    const myName = String(profile.name || "You").slice(0, 18);
    // Show instantly in live 3D feed + 3D speech bubble over your avatar!
    pushLiveFeed(myName, text, "self");
    window.dispatchEvent(new CustomEvent("world:player-speech", { detail: { text, name: myName } }));
    if (channel && subscribed && session) {
      const message = { userId: session.user.id, name: myName, text, sentAt: new Date().toISOString() };
      const result = await channel.send({ type: "broadcast", event: "chat", payload: message }).catch(() => "error");
      if (result === "ok") {
        messages.push(message);
        renderMessages();
      }
    } else if (!session) {
      pushLiveFeed("", "Tip: Sign in from Profile so real friends in the room see your chat live!", "sys");
    }
  });

  videoToggleBtn?.addEventListener("click", () => {
    if (callActive) stopVoice("Call ended.");
    else startVideoCall();
  });
  toggleCamBtn?.addEventListener("click", toggleCamera);
  toggleMicBtn?.addEventListener("click", toggleMic);
  minimizeBtn?.addEventListener("click", minimizeVideoDock);
  leaveBtn?.addEventListener("click", () => stopVoice("Call ended."));
  videoMiniPill?.addEventListener("click", restoreVideoDock);

  function onProfileUpdated() { if (joinToggle?.checked) trackPresence().catch(() => say("Your updated avatar could not sync yet.", "error")); }
  window.addEventListener("lantern:profile", onProfileUpdated);

  async function onDmSend(event) {
    const detail = event.detail || {};
    const text = String(detail.text || "").trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!text || !detail.to || !channel || !subscribed || !session) return;
    const profile = getProfile();
    await channel.send({
      type: "broadcast",
      event: "dm",
      payload: {
        from: session.user.id,
        fromName: String(profile.name || "Worldmate").slice(0, 18),
        to: detail.to,
        text,
        sentAt: detail.sentAt || new Date().toISOString()
      }
    }).catch(() => {});
  }
  window.addEventListener("world:dm-send", onDmSend);

  root.addEventListener("click", async event => {
    const button = event.target.closest("[data-player-action]");
    if (!button || !session) return;
    const userId = button.dataset.playerId;
    if (!userId || userId === session.user.id) return;
    const action = button.dataset.playerAction;
    if (action === "dm") {
      window.dispatchEvent(new CustomEvent("world:dm-open", { detail: { userId, name: button.dataset.playerName || "Worldmate" } }));
      return;
    }
    if (action === "mute") {
      muted.has(userId) ? muted.delete(userId) : muted.add(userId);
      const voicePeer = voicePeers.get(userId);
      if (voicePeer?.audio) voicePeer.audio.muted = muted.has(userId);
      saveSet(MUTE_KEY, muted);
      renderMessages(); renderPlayers();
      say(muted.has(userId) ? "That player’s chat is hidden on this device." : "That player’s chat is visible again.", "success");
    } else if (action === "block") {
      blocked.has(userId) ? blocked.delete(userId) : blocked.add(userId);
      saveSet(BLOCK_KEY, blocked);
      if (blocked.has(userId)) destroyRemote(userId);
      if (blocked.has(userId)) closeVoicePeer(userId);
      renderMessages(); renderPlayers();
      say(blocked.has(userId) ? "That player is blocked on this device." : "That player is unblocked.", "success");
    } else if (action === "report") {
      if (Date.now() - lastReportAt < 5000) { say("Please wait a few seconds before sending another report.", "error"); return; }
      lastReportAt = Date.now();
      const { error } = await client.from("player_reports").insert({ reporter_id: session.user.id, reported_user_id: userId, room: "plaza", category: "chat", details: "Reported from the plaza chat controls." });
      if (error) { say("Report could not be saved. Run the Worldmates social SQL and try again.", "error"); return; }
      say("Report saved securely for the project owner to review. Thank you.", "success");
    }
  });

  if (!client) {
    say("Chat needs the Supabase connection and SQL setup.", "error");
    form?.querySelectorAll("input,button").forEach(control => { control.disabled = true; });
    if (joinToggle) joinToggle.disabled = true;
    if (voiceToggle) voiceToggle.disabled = true;
  } else {
    client.auth.getSession().then(({ data, error }) => {
      if (error) { say("Could not check your account. Sign in again from your profile.", "error"); return; }
      joinChannel(data.session);
    }).catch(() => say("Could not connect to accounts. Your local game remains available.", "error"));
    const { data } = client.auth.onAuthStateChange((_event, nextSession) => { queueMicrotask(() => joinChannel(nextSession)); });
    authSubscription = data.subscription;
  }

  return {
    update: (delta, time) => updateRemotePlayers(delta, time),
    publish,
    setVisible(next) {
      isVisible = Boolean(next);
      if (!isVisible) {
        if (channel && subscribed) channel.untrack();
        if (voiceEnabled || callActive) stopVoice("Voice stopped because you left the Social World.");
      }
      else if (isVisible && joinToggle?.checked) trackPresence();
      renderWorldStatus();
    },
    dispose() {
    disposed = true;
    stopVoice("Voice is off.");
    window.removeEventListener("lantern:profile", onProfileUpdated);
    window.removeEventListener("world:dm-send", onDmSend);
    authSubscription?.unsubscribe();
    disposeRemotes();
    leaveChannel();
    },
  };
}
