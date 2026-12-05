// ============================================================================
// RELIABLE MANDARIN CHINESE VOICE ENGINE (zh-CN SpeechSynthesis)
// Fixes Chromium cancel()+speak() silent bug, picks best zh voice,
// strips emojis/English noise, and supports Normal & Slow beginner modes.
// ============================================================================

let cachedZhVoice = null;
let speakTimer = null;

function pickBestChineseVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const preferred =
    voices.find(v => /^zh[-_]CN$/i.test(v.lang) && /xiaoxiao|yunxi|ting-?ting|huihui|yaoyao|google|microsoft|natural/i.test(v.name)) ||
    voices.find(v => /^zh[-_]CN$/i.test(v.lang)) ||
    voices.find(v => /^zh/i.test(v.lang));
  if (preferred) cachedZhVoice = preferred;
  return cachedZhVoice;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  pickBestChineseVoice();
  window.speechSynthesis.addEventListener?.("voiceschanged", pickBestChineseVoice);
}

function cleanMandarinText(raw) {
  return String(raw || "")
    // Remove parenthetical English translations like "(Welcome!)"
    .replace(/\([^)]*[A-Za-z][^)]*\)/g, " ")
    // Remove emojis & dingbats
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    // Remove speaker labels like "Leo：" or "DJ Nova："
    .replace(/^[A-Za-z0-9\s\u4e00-\u9fff]{1,18}[：:]/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function speakMandarin(text, { slow = false, rate } = {}) {
  const cleaned = cleanMandarinText(text);
  if (!cleaned) return false;
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    return false;
  }
  try {
    if (speakTimer) {
      window.clearTimeout(speakTimer);
      speakTimer = null;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    // Chromium/Edge bug workaround: wait 35ms after cancel() & call resume() so speech never drops silently!
    speakTimer = window.setTimeout(() => {
      speakTimer = null;
      try {
        synth.resume?.();
        const utter = new SpeechSynthesisUtterance(cleaned);
        const voice = pickBestChineseVoice();
        if (voice) utter.voice = voice;
        utter.lang = voice?.lang || "zh-CN";
        utter.rate = typeof rate === "number" ? rate : (slow ? 0.62 : 0.86);
        utter.pitch = 1.02;
        utter.volume = 1.0;
        synth.speak(utter);
      } catch { /* ignore */ }
    }, 35);
    return true;
  } catch {
    return false;
  }
}
