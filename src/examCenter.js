import QRCode from "qrcode";
import { getProfile, updateProfile } from "./profile.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { supabaseClient, paymentsEnabled } from "./supabaseClient.js";
import { showToast } from "./utils/toast.js";
import { EXAM_LEVELS as RAW_LEVELS } from "./data/examLevels.js";
import { STUDY_LESSONS } from "./data/studyLessons.js";
import { EXPANDED_PRACTICE, LEVEL_CAN_DO } from "./data/expandedPractice.js";

const LEVELS = RAW_LEVELS.map(level => ({
  ...level,
  canDo: LEVEL_CAN_DO[level.id] || "",
  practice: EXPANDED_PRACTICE[level.id] || level.practice,
}));

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function verificationUrlFor(serialId) {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#verify=${encodeURIComponent(serialId)}`;
}

function linkedInAddUrl(attempt, levelMeta) {
  const dt = new Date(attempt.completedAt || Date.now());
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `Mandarin Chinese Proficiency — CEFR ${attempt.level} (${levelMeta?.hsk || attempt.hskApprox})`,
    organizationName: "Worldmates Chinese Academy",
    issueYear: String(dt.getFullYear()),
    issueMonth: String(dt.getMonth() + 1),
    certUrl: verificationUrlFor(attempt.id),
    certId: attempt.id,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

// ============================================================================
// WORLDMATES CHINESE CERTIFICATION ACADEMY (A1 → C2)
// • A1, A2, B1: 100% FREE 4-Skill Practice & Real Timed Exam → Purchase Certificate ($4.99)
// • B2, C1, C2: Purchase Required ($9.99 / level or $24.99 All B2–C2 Bundle)
//   for Practice + Real Timed Exam + Official Printable Diploma
// • Real HSK-style rules: 20–30 questions/level, countdown timer, shuffled A–D
//   choices, 2-play Listening limit (no transcript), Hanzi-only B1–C2 Reading,
//   real Hanzi Writing checks, and live zh-CN Speaking evaluation.
// ============================================================================

function countHanzi(text) {
  return (String(text || "").match(/[\u4e00-\u9fff]/g) || []).length;
}

function shuffleChoices(choices, correctIdx) {
  const tagged = choices.map((text, idx) => ({ text, isCorrect: idx === correctIdx }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    choices: tagged.map(t => t.text),
    correctIndex: tagged.findIndex(t => t.isCorrect),
  };
}

function examQuestionTotal(level) {
  const e = level?.exam;
  if (!e) return 0;
  return (e.listen?.length || 0) + (e.read?.length || 0) + (e.write?.length || 0) + (e.speak?.length || 0);
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(s / 60)).padStart(2, "0");
  const r = String(s % 60).padStart(2, "0");
  return `${m}:${r}`;
}

function gradeChineseResponse(responseText, keywords = [], minChars = 4) {
  const text = String(responseText || "").trim();
  const hanziCount = countHanzi(text);
  if (hanziCount === 0) return 0;
  const kwList = Array.isArray(keywords) && keywords.length ? keywords : [];
  const kwRatio = kwList.length
    ? kwList.filter(kw => text.includes(kw)).length / kwList.length
    : 1;
  const lenRatio = Math.min(1, hanziCount / Math.max(2, minChars));
  return Math.round((kwRatio * 0.65 + lenRatio * 0.35) * 100);
}

const SKILL_KEYS = ["listen", "read", "speak", "write"];
const SKILL_META = {
  listen: { icon: "👂", label: "Listening", zh: "听" },
  read:   { icon: "📖", label: "Reading",   zh: "读" },
  speak:  { icon: "🗣️", label: "Speaking",  zh: "说" },
  write:  { icon: "✍️", label: "Writing",   zh: "写" },
};
const SECTION_NAMES = ["Listening", "Reading", "Writing", "Speaking"];
const PASS_TOTAL = 560;
const PASS_SKILL_MIN = 100;
const BUNDLE_KEY = "pro-b2-c2-bundle";

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const today = () => new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const isLocalPreviewHost = () => ["localhost", "127.0.0.1"].includes(window.location.hostname);

function passedAttempt(attempt) {
  if (typeof attempt.passed === "boolean") return attempt.passed;
  return Number(attempt.total) >= PASS_TOTAL && SECTION_NAMES.every(name => Number(attempt.scores?.[name]) >= PASS_SKILL_MIN);
}

function honorsLabelFor(total) {
  const n = Number(total) || 0;
  if (n >= 740) return "WITH HIGH DISTINCTION · 优秀特等";
  if (n >= 660) return "WITH MERIT · 成绩优良";
  return "CERTIFIED PASS · 认证合格";
}

function drawChineseCornerCanvas(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = "#9e7322";
  ctx.lineWidth = 4;
  // Classical Chinese key-scroll / corner filigree
  ctx.beginPath();
  ctx.moveTo(0, 74); ctx.lineTo(0, 0); ctx.lineTo(74, 0);
  ctx.moveTo(14, 58); ctx.lineTo(14, 14); ctx.lineTo(58, 14);
  ctx.moveTo(14, 34); ctx.lineTo(34, 34); ctx.lineTo(34, 14);
  ctx.stroke();
  ctx.fillStyle = "#c59b38";
  ctx.beginPath();
  ctx.arc(24, 24, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

async function downloadCertificatePng(attempt, levelMeta) {
  const W = 2400;
  const H = 1700;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  // 1. Rich Archival Cream Parchment Background
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 120, W * 0.5, H * 0.5, W * 0.72);
  bg.addColorStop(0, "#fffdf6");
  bg.addColorStop(0.7, "#f7efdc");
  bg.addColorStop(1, "#ede0c3");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle diagonal guilloché security weave
  ctx.save();
  ctx.strokeStyle = "rgba(184, 137, 45, 0.065)";
  ctx.lineWidth = 1.5;
  for (let i = -H; i < W + H; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + H, 0); ctx.stroke();
  }
  ctx.restore();

  // Delicate center Chinese watermark ("漢")
  ctx.save();
  ctx.fillStyle = "rgba(165, 124, 42, 0.055)";
  ctx.font = '700 760px "KaiTi", "STKaiti", "Songti SC", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("漢", W / 2, H * 0.52);
  ctx.restore();

  // 2. Multi-Layered Navy + Metallic Gold Diploma Frame
  ctx.strokeStyle = "#1b2840";
  ctx.lineWidth = 16;
  ctx.strokeRect(72, 72, W - 144, H - 144);

  const goldGrad = ctx.createLinearGradient(72, 72, W - 72, H - 72);
  goldGrad.addColorStop(0, "#a67822");
  goldGrad.addColorStop(0.35, "#f0d07a");
  goldGrad.addColorStop(0.55, "#b8892d");
  goldGrad.addColorStop(0.85, "#ebd080");
  goldGrad.addColorStop(1, "#8f6517");
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 6;
  ctx.strokeRect(94, 94, W - 188, H - 188);

  ctx.strokeStyle = "#b8892d";
  ctx.lineWidth = 3;
  ctx.strokeRect(114, 114, W - 228, H - 228);

  // Classical Chinese corner filigree flourishes
  drawChineseCornerCanvas(ctx, 130, 130, 1, 1);
  drawChineseCornerCanvas(ctx, W - 130, 130, -1, 1);
  drawChineseCornerCanvas(ctx, 130, H - 130, 1, -1);
  drawChineseCornerCanvas(ctx, W - 130, H - 130, -1, -1);

  // 3. Official Academy Crest Emblem
  const cx = W / 2;
  ctx.save();
  const crestGrad = ctx.createLinearGradient(cx - 56, 154, cx + 56, 266);
  crestGrad.addColorStop(0, "#1b2840");
  crestGrad.addColorStop(1, "#2f466e");
  ctx.beginPath(); ctx.arc(cx, 212, 56, 0, Math.PI * 2);
  ctx.fillStyle = crestGrad; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#d4af37"; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, 212, 46, 0, Math.PI * 2);
  ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,245,214,0.45)"; ctx.stroke();
  ctx.fillStyle = "#f7df94";
  ctx.font = '700 56px "KaiTi", "Songti SC", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("友", cx, 215);
  ctx.restore();

  // Academy Header
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#1b2840";
  ctx.font = '800 28px "Cinzel", Georgia, serif';
  ctx.fillText("WORLDMATES CHINESE ACADEMY", cx, 314);
  ctx.fillStyle = "#8b1e24";
  ctx.font = '700 28px "Songti SC", "SimSun", Georgia, serif';
  ctx.fillText("世 友 国 际 中 文 学 院", cx, 356);

  // Formal Diploma Title
  ctx.fillStyle = "#172338";
  ctx.font = '800 84px "Cinzel", "Playfair Display", Georgia, serif';
  ctx.fillText("CERTIFICATE OF PROFICIENCY", cx, 464);

  ctx.fillStyle = "#7c5c22";
  ctx.font = '700 32px "Songti SC", "SimSun", Georgia, serif';
  ctx.fillText("国 际 中 文 水 平 认 证 证 书", cx, 514);

  // Gold ornamental rule
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 520, 552); ctx.lineTo(cx - 110, 552); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 110, 552); ctx.lineTo(cx + 520, 552); ctx.stroke();
  ctx.fillStyle = "#b8892d";
  ctx.font = '800 24px Georgia, serif';
  ctx.fillText(`✦  CEFR ${attempt.level}  ✦`, cx, 560);

  // Recipient
  ctx.fillStyle = "#4b5563";
  ctx.font = 'italic 34px "Playfair Display", Georgia, serif';
  ctx.fillText("This is to certify that", cx, 626);

  ctx.fillStyle = "#111827";
  ctx.font = '700 96px "Playfair Display", Georgia, serif';
  ctx.fillText(attempt.candidateName || "Worldmates Scholar", cx, 742);

  // Gold underline under name
  ctx.strokeStyle = "#c99d3b";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(cx - 430, 772); ctx.lineTo(cx + 430, 772); ctx.stroke();

  // Formal citation
  const bandLabel = levelMeta?.hsk || attempt.hskApprox || `CEFR ${attempt.level}`;
  const honors = honorsLabelFor(attempt.total);
  ctx.fillStyle = "#334155";
  ctx.font = '30px "Playfair Display", Georgia, serif';
  ctx.fillText(`has fulfilled all academic requirements and successfully passed the official four-skill`, cx, 836);
  ctx.fillText(`Mandarin Chinese Examination at Level ${attempt.level} (${bandLabel})`, cx, 882);

  // Honors badge
  ctx.fillStyle = "rgba(245, 215, 142, 0.34)";
  ctx.beginPath(); ctx.roundRect(cx - 290, 906, 580, 48, 24); ctx.fill();
  ctx.strokeStyle = "#c59b38"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#7c530c";
  ctx.font = '800 22px "Cinzel", Georgia, serif';
  ctx.fillText(honors, cx, 938);

  // 4. Official Examination Transcript Table (5 columns)
  const tableW = 1620;
  const tableH = 148;
  const tableX = (W - tableW) / 2;
  const tableY = 988;
  ctx.fillStyle = "rgba(255, 253, 248, 0.85)";
  ctx.fillRect(tableX, tableY, tableW, tableH);
  ctx.strokeStyle = "#c5a45c";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(tableX, tableY, tableW, tableH);

  const cols = [
    { label: "LISTENING · 听力", val: `${Number(attempt.scores?.Listening) || 0}`, sub: "/ 200" },
    { label: "READING · 阅读", val: `${Number(attempt.scores?.Reading) || 0}`, sub: "/ 200" },
    { label: "WRITING · 写作", val: `${Number(attempt.scores?.Writing) || 0}`, sub: "/ 200" },
    { label: "SPEAKING · 口语", val: `${Number(attempt.scores?.Speaking) || 0}`, sub: "/ 200" },
    { label: "TOTAL SCORE · 总分", val: `${Number(attempt.total) || 0}`, sub: "/ 800", highlight: true },
  ];
  const colW = tableW / cols.length;
  cols.forEach((col, i) => {
    const x0 = tableX + i * colW;
    if (col.highlight) {
      ctx.fillStyle = "rgba(27, 40, 64, 0.075)";
      ctx.fillRect(x0, tableY, colW, tableH);
    }
    if (i > 0) {
      ctx.strokeStyle = "#dfd0a8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, tableY); ctx.lineTo(x0, tableY + tableH); ctx.stroke();
    }
    const mid = x0 + colW / 2;
    ctx.fillStyle = "#64748b";
    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.fillText(col.label, mid, tableY + 46);
    ctx.fillStyle = "#172338";
    ctx.font = '800 50px "Cinzel", Georgia, serif';
    ctx.fillText(col.val, mid - 26, tableY + 112);
    ctx.fillStyle = "#6b7280";
    ctx.font = '600 24px Georgia, serif';
    ctx.fillText(col.sub, mid + 52, tableY + 110);
  });

  // 5. Authentic Signature Block + Embossed Gold Foil Ribbon Seal + Vermilion Chinese Chop Stamp
  const sigY = 1388;

  // Left Signature (Academic Director calligraphic stroke)
  ctx.save();
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(310, sigY - 36);
  ctx.bezierCurveTo(335, sigY - 96, 365, sigY - 18, 395, sigY - 56);
  ctx.bezierCurveTo(422, sigY - 88, 446, sigY - 22, 490, sigY - 52);
  ctx.bezierCurveTo(532, sigY - 76, 560, sigY - 30, 610, sigY - 46);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#7f6c47"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(250, sigY); ctx.lineTo(680, sigY); ctx.stroke();
  ctx.fillStyle = "#1e293b"; ctx.font = '700 24px "Cinzel", Georgia, serif';
  ctx.fillText("LIN MEIHUA, PH.D.", 465, sigY + 38);
  ctx.fillStyle = "#64748b"; ctx.font = '20px "Segoe UI", sans-serif';
  ctx.fillText("Academic Director · 学术总监", 465, sigY + 70);

  // Center Embossed Gold Foil Sunburst Seal + Crimson Silk Ribbons
  const sealX = cx;
  const sealY = 1340;
  // Crimson ribbon tails behind seal
  ctx.save();
  ctx.fillStyle = "#8b1e24";
  ctx.beginPath();
  ctx.moveTo(sealX - 58, sealY + 42);
  ctx.lineTo(sealX - 96, sealY + 168);
  ctx.lineTo(sealX - 52, sealY + 140);
  ctx.lineTo(sealX - 18, sealY + 174);
  ctx.lineTo(sealX - 4, sealY + 50);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sealX + 58, sealY + 42);
  ctx.lineTo(sealX + 96, sealY + 168);
  ctx.lineTo(sealX + 52, sealY + 140);
  ctx.lineTo(sealX + 18, sealY + 174);
  ctx.lineTo(sealX + 4, sealY + 50);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Serrated sunburst gold foil medallion
  ctx.save();
  ctx.beginPath();
  const teeth = 36;
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? 116 : 103;
    const ang = (i * Math.PI) / teeth;
    const px = sealX + Math.cos(ang) * rad;
    const py = sealY + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const foilGrad = ctx.createRadialGradient(sealX - 30, sealY - 30, 12, sealX, sealY, 118);
  foilGrad.addColorStop(0, "#fff4be");
  foilGrad.addColorStop(0.45, "#e2b547");
  foilGrad.addColorStop(0.85, "#a8741a");
  foilGrad.addColorStop(1, "#7c520d");
  ctx.fillStyle = foilGrad;
  ctx.fill();
  ctx.strokeStyle = "#fff6cf"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sealX, sealY, 88, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#7c520d"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sealX, sealY, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#3f2604";
  ctx.font = '900 46px "Cinzel", Georgia, serif';
  ctx.textBaseline = "middle";
  ctx.fillText(attempt.level, sealX, sealY - 12);
  ctx.font = '800 17px "Segoe UI", sans-serif';
  ctx.fillText("OFFICIAL SEAL", sealX, sealY + 30);
  ctx.restore();

  // Right Signature + Traditional Vermilion Chinese Chop Stamp (世友印)
  ctx.save();
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(1660, sigY - 40);
  ctx.bezierCurveTo(1690, sigY - 82, 1730, sigY - 26, 1765, sigY - 62);
  ctx.bezierCurveTo(1800, sigY - 86, 1835, sigY - 24, 1890, sigY - 50);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#7f6c47"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1600, sigY); ctx.lineTo(1990, sigY); ctx.stroke();
  ctx.fillStyle = "#1e293b"; ctx.font = '700 24px "Cinzel", Georgia, serif';
  ctx.fillText("EXAMINATION BOARD", 1795, sigY + 38);
  ctx.fillStyle = "#64748b"; ctx.font = '20px "Segoe UI", sans-serif';
  ctx.fillText("Certification Committee · 考试委员会", 1795, sigY + 70);

  // Carved Red Vermilion Chop Stamp (世友印鉴)
  ctx.save();
  ctx.translate(2085, sigY - 20);
  ctx.rotate(-0.07);
  ctx.strokeStyle = "#b91c1c";
  ctx.fillStyle = "rgba(185, 28, 28, 0.08)";
  ctx.lineWidth = 6;
  ctx.fillRect(-52, -52, 104, 104);
  ctx.strokeRect(-52, -52, 104, 104);
  ctx.fillStyle = "#b91c1c";
  ctx.font = '900 38px "KaiTi", "STKaiti", "SimSun", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("世", -22, -20);
  ctx.fillText("友", 22, -20);
  ctx.fillText("印", -22, 22);
  ctx.fillText("鉴", 22, 22);
  ctx.restore();

  // 6. Real Scannable QR Code for Employer Verification (bottom-left above archival bar)
  try {
    const qrCanvas = document.createElement("canvas");
    await QRCode.toCanvas(qrCanvas, verificationUrlFor(attempt.id), {
      width: 146,
      margin: 1,
      color: { dark: "#172338", light: "#fffdf6" },
    });
    ctx.fillStyle = "#fffdf6";
    ctx.fillRect(156, 1286, 158, 158);
    ctx.strokeStyle = "#c59b38";
    ctx.lineWidth = 3;
    ctx.strokeRect(156, 1286, 158, 158);
    ctx.drawImage(qrCanvas, 162, 1292, 146, 146);
    ctx.textAlign = "center";
    ctx.fillStyle = "#475569";
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText("SCAN TO VERIFY", 235, 1464);
  } catch {
    // Non-blocking fallback
  }

  // 7. Bottom Archival Verification Bar
  ctx.strokeStyle = "rgba(184, 137, 45, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(160, 1510); ctx.lineTo(W - 160, 1510); ctx.stroke();

  const integrityTag = attempt.integrityVerified !== false ? "PROCTORED: UNINTERRUPTED ✓" : "VERIFIED SCORE";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#475569";
  ctx.font = '700 21px "Segoe UI", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(`DATE OF ISSUE: ${attempt.date}`, 170, 1554);
  ctx.textAlign = "center";
  ctx.fillText(`SERIAL NO: ${attempt.id}  ·  ${integrityTag}`, cx, 1554);
  ctx.textAlign = "right";
  ctx.fillText("WORLDMATES CHINESE ACADEMY", W - 170, 1554);

  const link = document.createElement("a");
  link.download = `Worldmates-Chinese-Certificate-${attempt.level}-${attempt.id}.png`;
  link.href = c.toDataURL("image/png");
  link.click();
}

export function mountExamCenter(root) {
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = "true";

  let selectedLevelId = "A1";
  let mode = "hub"; // "hub" | "lesson" | "practice" | "exam" | "verify"
  let activeSkill = "listen";
  let lessonTab = "vocab"; // "vocab" | "grammar" | "culture"
  let studiedVocabKeys = new Set();
  let examSection = 0;
  let examAnswers = [[], [], [], []];
  let examSession = null; // { listenItems, readItems, listenPlaysLeft, speakRecords, remainingSec, totalSec, startedAt, tabSwitches, timerId }
  let practiceState = { answers: {}, showPinyin: true, spokenDone: {}, writeInputs: [], traced: false };
  let cloudEntitlements = new Set();
  let checkoutMessage = "";
  let speechRec = null;
  let verifySerialId = "";
  let verifyState = null; // { loading, record, error }

  const COOLDOWN_MS = 24 * 60 * 60 * 1000;

  function retakeCooldownRemainingMs(levelId) {
    if (isLocalPreviewHost()) return 0;
    const attempts = (getProfile().examHistory || []).filter(a => a.level === levelId);
    if (!attempts.length) return 0;
    const latest = attempts[attempts.length - 1];
    if (passedAttempt(latest)) return 0;
    const ts = latest.completedAt ? Date.parse(latest.completedAt) : NaN;
    if (!Number.isFinite(ts)) return 0;
    const rem = COOLDOWN_MS - (Date.now() - ts);
    return rem > 0 ? rem : 0;
  }

  function formatCooldown(ms) {
    const mins = Math.ceil(ms / 60000);
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return hrs > 0 ? `${hrs}h ${m}m` : `${m}m`;
  }

  function stopExamTimer() {
    if (examSession?.timerId) {
      clearInterval(examSession.timerId);
      examSession.timerId = null;
    }
  }

  function startExamSession(level) {
    stopExamTimer();
    const listenItems = shuffleArray(level.exam.listen).map(item => ({
      ...item,
      ...shuffleChoices(item.choices, item.answer),
    }));
    const readItems = shuffleArray(level.exam.read).map(item => ({
      ...item,
      ...shuffleChoices(item.choices, item.answer),
    }));
    const totalSec = (level.durationMinutes || 15) * 60;
    examSession = {
      levelId: level.id,
      listenItems,
      readItems,
      listenPlaysLeft: listenItems.map(() => 2),
      speakRecords: level.exam.speak.map(() => ({ transcript: "", score: null, method: "" })),
      remainingSec: totalSec,
      totalSec,
      startedAt: Date.now(),
      tabSwitches: 0,
      timerId: null,
    };
    examAnswers = [
      new Array(listenItems.length).fill(undefined),
      new Array(readItems.length).fill(undefined),
      new Array(level.exam.write.length).fill(""),
      new Array(level.exam.speak.length).fill(null),
    ];
    examSection = 0;
    mode = "exam";
    examSession.timerId = setInterval(() => {
      if (mode !== "exam" || !examSession) { stopExamTimer(); return; }
      examSession.remainingSec = Math.max(0, examSession.remainingSec - 1);
      const pill = root.querySelector("#exam-timer-pill");
      if (pill) {
        pill.textContent = `⏱ ${formatTimer(examSession.remainingSec)}`;
        pill.classList.toggle("is-warn", examSession.remainingSec <= 180 && examSession.remainingSec > 60);
        pill.classList.toggle("is-urgent", examSession.remainingSec <= 60);
      }
      if (examSession.remainingSec === 0) {
        stopExamTimer();
        showToast("⏱ Time is up! Auto-grading your exam now…", "warning", 3200);
        saveExamResult(currentLevel());
      }
    }, 1000);
  }

  async function syncCloudEntitlements() {
    if (!supabaseClient) return;
    try {
      const { data } = await supabaseClient.auth.getSession();
      const user = data?.session?.user;
      if (!user) return;
      const { data: rows } = await supabaseClient.from("store_entitlements").select("product_key").eq("user_id", user.id).eq("active", true);
      if (Array.isArray(rows)) {
        cloudEntitlements = new Set(rows.map(r => r.product_key));
        render();
      }
    } catch {
      // Cloud entitlements table optional before Stripe setup
    }
  }

  function hasPurchase(productKey) {
    if (cloudEntitlements.has(productKey)) return true;
    if (isLocalPreviewHost()) {
      const local = new Set(getProfile().examPurchases || []);
      return local.has(productKey);
    }
    return false;
  }

  function canAccessPractice(level) {
    if (level.tier === "free-study") return true; // A1, A2, B1 practice & exam are 100% FREE!
    return hasPurchase(level.packProductKey) || hasPurchase(BUNDLE_KEY);
  }

  function canIssueCertificate(level) {
    if (level.tier === "free-study") return hasPurchase(level.certProductKey);
    return hasPurchase(level.packProductKey) || hasPurchase(BUNDLE_KEY);
  }

  function levelPracticeMap(levelId) {
    const all = getProfile().examPracticeProgress || {};
    return { listen: false, read: false, speak: false, write: false, ...(all[levelId] || {}) };
  }

  function practiceDoneCount(levelId) {
    const m = levelPracticeMap(levelId);
    return SKILL_KEYS.filter(k => Boolean(m[k])).length;
  }

  function markLessonComplete(levelId) {
    const profile = getProfile();
    const prev = profile.examPracticeProgress || {};
    const already = Boolean(prev[levelId]?.lessonDone);
    const cur = { ...(prev[levelId] || {}), lessonDone: true };
    updateProfile({
      examPracticeProgress: { ...prev, [levelId]: cur },
      xp: profile.xp + (already ? 0 : 20),
      coins: profile.coins + (already ? 0 : 5),
    });
    showToast(
      already
        ? `✓ ${levelId} Study Lesson reviewed! Ready for Practice.`
        : `✓ ${levelId} Study Lesson complete! (+20 XP · +5 Coins)`,
      "success",
      2800
    );
  }

  function markSkillComplete(levelId, skillKey) {
    const profile = getProfile();
    const prev = profile.examPracticeProgress || {};
    const cur = { ...(prev[levelId] || {}), [skillKey]: true };
    updateProfile({
      examPracticeProgress: { ...prev, [levelId]: cur },
      xp: profile.xp + 15,
      coins: profile.coins + 3,
    });
    showToast(`✓ ${levelId} ${SKILL_META[skillKey]?.label || "Skill"} complete! (+15 XP · +3 Coins)`, "success", 2600);
  }

  function passedLevelsSet() {
    return new Set((getProfile().examHistory || []).filter(passedAttempt).map(a => a.level));
  }

  async function startCheckout(productKey, label, price) {
    checkoutMessage = "";
    if (paymentsEnabled && supabaseClient) {
      try {
        const { data: sess } = await supabaseClient.auth.getSession();
        if (!sess?.session) {
          checkoutMessage = "Sign in through your Player Profile first so your purchase syncs permanently to your account.";
          showToast(`🔒 ${checkoutMessage}`, "warning", 3500);
          render();
          return;
        }
        checkoutMessage = `Opening secure Stripe checkout for ${label} (${price})…`;
        showToast(`💳 ${checkoutMessage}`, "info", 2800);
        render();
        const { data, error } = await supabaseClient.functions.invoke("create-checkout", { body: { product_key: productKey } });
        if (error) throw error;
        if (data?.url && data.url.startsWith("https://checkout.stripe.com/")) {
          window.location.assign(data.url);
          return;
        }
        throw new Error("Stripe checkout URL was not returned.");
      } catch (err) {
        checkoutMessage = `Checkout not live yet: ${err.message || "Configure Stripe create-checkout function."}`;
        showToast(`⚠ ${checkoutMessage}`, "error", 3600);
        render();
        return;
      }
    }
    checkoutMessage = `Ready for Stripe checkout (${label} · ${price}). Enable VITE_PAYMENTS_ENABLED=true & deploy Supabase create-checkout to accept live payments.`;
    showToast(`💳 ${checkoutMessage}`, "info", 3800);
    render();
  }

  function unlockLocalOwnerPreview(productKey, label) {
    if (!isLocalPreviewHost()) return;
    const profile = getProfile();
    const next = [...new Set([...(profile.examPurchases || []), productKey])];
    updateProfile({ examPurchases: next });
    checkoutMessage = `🧪 Owner Preview Unlocked: ${label} (localhost test mode only).`;
    showToast(checkoutMessage, "success", 2800);
    render();
  }

  function currentLevel() {
    return LEVELS.find(l => l.id === selectedLevelId) || LEVELS[0];
  }

  function renderRegistration(profile) {
    root.innerHTML = `
      <header class="exam-heading">
        <p class="exam-kicker">WORLDMATES · CHINESE PRACTICE & CERTIFICATION (A1 → C2)</p>
        <h1 id="exam-title">Study step by step, earn your <em>Certificate.</em></h1>
        <p>Practice <b>Listening, Reading, Speaking &amp; Writing</b> step by step, pass the level exam, and download your official Worldmates Chinese Certificate.</p>
      </header>
      <div class="exam-columns">
        <section class="exam-panel">
          <span class="exam-icon">🎓</span>
          <h2>Register your Candidate Name</h2>
          <form data-exam-register>
            <label>Name on your certificates
              <input name="candidate" value="${esc(profile.name === "Little learner" ? "" : profile.name)}" maxlength="32" minlength="2" required autocomplete="name" placeholder="Your full name or learner name" />
            </label>
            <div class="exam-tier-summary">
              <div><b>🟢 A1 · A2 · B1</b><span>Practice &amp; Exam 100% FREE · Certificate US$4.99</span></div>
              <div><b>👑 B2 · C1 · C2</b><span>Pro Practice + Exam + Certificate US$9.99 / level (or US$24.99 Bundle)</span></div>
            </div>
            <label class="exam-consent">
              <input type="checkbox" name="practiceOnly" required />
              <span>I understand these are Worldmates Chinese Academy certificates and assessments.</span>
            </label>
            <button class="exam-primary" type="submit">Start Learning &amp; Certification →</button>
            <p class="exam-feedback" data-exam-feedback role="status"></p>
          </form>
          <button type="button" class="exam-secondary" style="margin:12px 0 0" data-exam-profile>Open Player Profile</button>
        </section>
        <aside class="exam-panel exam-explainer">
          <h2>How to get your Certificate</h2>
          <ul>
            <li><b>Step 1 · 👂 Listening</b> — Native Mandarin audio with slow replay</li>
            <li><b>Step 2 · 📖 Reading</b> — Real dialogues with 1-tap Pinyin helper</li>
            <li><b>Step 3 · 🗣️ Speaking</b> — Live microphone voice check + native audio</li>
            <li><b>Step 4 · ✍️ Writing</b> — Interactive Hanzi drawing pad &amp; sentence builder</li>
            <li><b>Step 5 · 🎓 Exam</b> — Unlocks automatically once 4 skills are done</li>
            <li><b>Step 6 · 🏆 Certificate</b> — Downloadable PNG / PDF with verified ID</li>
          </ul>
        </aside>
      </div>`;
  }

  function renderHub(profile, registration) {
    const passed = passedLevelsSet();
    const level = currentLevel();
    const unlockedPractice = canAccessPractice(level);
    const unlockedCert = canIssueCertificate(level);
    const pMap = levelPracticeMap(level.id);
    const doneCount = practiceDoneCount(level.id);
    const readyForExam = unlockedPractice && doneCount === 4;
    const levelPassedAttempt = [...(profile.examHistory || [])].reverse().find(a => a.level === level.id && passedAttempt(a));
    const history = [...(profile.examHistory || [])].reverse();

    const levelCards = LEVELS.map(item => {
      const isSelected = item.id === level.id;
      const isPassed = passed.has(item.id);
      const pCount = practiceDoneCount(item.id);
      const isPro = item.tier === "pro";
      const proOwned = canAccessPractice(item);
      return `
        <button type="button" class="cert-level-card ${isSelected ? "is-selected" : ""} ${isPassed ? "is-passed" : ""} ${isPro && !proOwned ? "is-pro-locked" : ""}" data-select-level="${item.id}">
          <div class="cert-level-top">
            <strong>${item.id}</strong>
            <span class="cert-tier-badge ${isPro ? "is-pro" : "is-free"}">${isPro ? (proOwned ? "PRO ✓" : `PRO ${item.packPrice}`) : "FREE STUDY"}</span>
          </div>
          <small>${esc(item.hsk)}</small>
          <div class="cert-level-prog">${isPassed ? "🏆 Passed" : `${pCount}/4 skills`}</div>
        </button>`;
    }).join("");

    const skillCounts = {
      listen: `${level.practice.listen.length} audio drills`,
      read: `${level.practice.read.length} passages`,
      speak: `${level.practice.speak.length} voice checks`,
      write: `${Array.isArray(level.practice.write.tasks) ? level.practice.write.tasks.length : 1} tasks + Hanzi trace`,
    };

    const skillCards = SKILL_KEYS.map((sk, idx) => {
      const m = SKILL_META[sk];
      const done = Boolean(pMap[sk]);
      return `
        <button type="button" class="skill-step-card ${done ? "is-done" : ""}" data-start-practice="${sk}" ${!unlockedPractice ? "disabled" : ""}>
          <span class="skill-step-num">Step ${idx + 1} · ${skillCounts[sk]}</span>
          <span class="skill-step-icon">${m.icon}</span>
          <b>${m.label} · ${m.zh}</b>
          <small>${done ? "✓ Completed" : unlockedPractice ? "Start practice →" : "🔒 Pro required"}</small>
        </button>`;
    }).join("");

    const cooldownMs = retakeCooldownRemainingMs(level.id);

    let actionPanel = "";
    if (!unlockedPractice) {
      actionPanel = `
        <div class="cert-paywall-box">
          <div>
            <span class="cert-tier-badge is-pro">PRO MASTERY · ${level.id} (${level.hsk})</span>
            <h3>Unlock ${level.id} Practice, Exam &amp; Official Certificate</h3>
            <p>Levels <b>B2, C1, and C2</b> include full 4-skill step-by-step practice (Listening, Reading, Speaking, Writing), the proctored CV-grade exam, and your scannable QR-verified certificate.</p>
            <div class="cert-buy-row">
              <button type="button" class="exam-primary" data-buy-key="${level.packProductKey}" data-buy-label="${level.id} Pro Practice & Certificate" data-buy-price="${level.packPrice}">Unlock ${level.id} · ${level.packPrice}</button>
              <button type="button" class="exam-secondary" data-buy-key="${BUNDLE_KEY}" data-buy-label="All B2–C2 Pro Bundle" data-buy-price="$24.99">Unlock ALL B2–C2 Bundle · $24.99 (Save $5)</button>
            </div>
            ${isLocalPreviewHost() ? `<button type="button" class="cert-owner-test" data-owner-unlock="${level.packProductKey}" data-owner-label="${level.id} Pro Pack">🧪 Owner Localhost Preview Unlock (${level.id})</button>` : ""}
          </div>
        </div>`;
    } else if (levelPassedAttempt) {
      actionPanel = `
        <div class="cert-earned-banner">
          <div>
            <b>🎉 You passed the ${level.id} Exam (${levelPassedAttempt.total}/800)!</b>
            <p>${unlockedCert
              ? `Your Official ${level.id} Worldmates Certificate is unlocked with a scannable QR code, public employer verification URL, and 1-click LinkedIn credential link.`
              : `Practice &amp; Exam for ${level.id} are FREE. Purchase your Official Verified ${level.id} Certificate (${level.certPrice}) to unlock the scannable QR diploma (HD PNG + A4 PDF), LinkedIn badge, and live employer verification page.`}</p>
          </div>
          <div class="cert-buy-row">
            ${unlockedCert
              ? `<button type="button" class="exam-primary" data-exam-certificate="${esc(levelPassedAttempt.id)}">🏆 View &amp; Download Certificate</button>`
              : `<button type="button" class="exam-primary" data-buy-key="${level.certProductKey}" data-buy-label="${level.id} Official Certificate" data-buy-price="${level.certPrice}">💳 Purchase ${level.id} Certificate · ${level.certPrice}</button>
                 ${isLocalPreviewHost() ? `<button type="button" class="cert-owner-test" data-owner-unlock="${level.certProductKey}" data-owner-label="${level.id} Certificate">🧪 Owner Localhost Preview Unlock</button>` : ""}`}
            <button type="button" class="exam-secondary" data-start-exam>Retake Exam</button>
          </div>
        </div>`;
    } else {
      const qTotal = examQuestionTotal(level);
      const examDisabled = !readyForExam || cooldownMs > 0;
      actionPanel = `
        <div class="cert-exam-gate ${readyForExam && cooldownMs === 0 ? "is-ready" : ""}">
          <div>
            <b>Step 5 · 🎓 ${level.id} Proctored Timed Exam · ${qTotal} Questions · ${level.durationMinutes} min ${level.tier === "free-study" ? "(FREE)" : "(Included in Pro)"}</b>
            <p>${cooldownMs > 0
              ? `⏳ <b>24-Hour Retake Cooldown:</b> Review the Study Lesson &amp; 4-Skill Practice above before retaking. Next exam attempt unlocks in <b>${formatCooldown(cooldownMs)}</b>.`
              : readyForExam
                ? `All 4 practice skills complete! 🛡️ <b>CV-Grade Proctoring:</b> Randomized question order &amp; A–D choices, copy/paste blocked, tab-switch monitoring (clean session earns a Verified Integrity seal), 2-play Listening audio, ${level.showReadingPinyin ? "Pinyin-assisted Reading" : "Hanzi-only Reading"}, graded Writing &amp; Speaking. Pass with ≥ ${PASS_TOTAL}/800 (≥ 100/skill).`
                : `Finish all 4 step-by-step practice skills above (${doneCount}/4 done) to unlock the real ${qTotal}-question proctored ${level.id} Timed Exam (${level.durationMinutes} min).`}</p>
          </div>
          <button type="button" class="exam-primary" data-start-exam ${examDisabled ? "disabled" : ""}>${cooldownMs > 0 ? `⏳ Retake in ${formatCooldown(cooldownMs)}` : readyForExam ? `Start ${level.id} Proctored Exam (${qTotal} Qs) →` : `Complete Practice (${doneCount}/4)`}</button>
        </div>`;
    }

    root.innerHTML = `
      <header class="exam-heading" style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div>
          <p class="exam-kicker">WORLDMATES · CHINESE CERTIFICATION ACADEMY</p>
          <h1 id="exam-title">Chinese Practice &amp; <em>Certificates</em></h1>
          <p>Candidate: <b>${esc(registration.candidateName)}</b> · ID ${esc(registration.registrationId)} · <b>A1–B1</b> Practice &amp; Exam Free (Cert $4.99) · <b>B2–C2</b> Pro ($9.99)</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="exam-secondary" style="margin:0" data-open-verify-lookup>🔍 Verify Certificate</button>
          ${isLocalPreviewHost() ? `<button type="button" class="cert-owner-test" style="margin:0" data-owner-sample-diploma>🧪 Test Sample Diploma &amp; QR</button>` : ""}
          <button type="button" class="studio-back-game-btn" data-route="world">← Back to Game</button>
        </div>
      </header>

      <div class="cert-level-grid" role="tablist" aria-label="Choose Chinese certification level">${levelCards}</div>

      ${checkoutMessage ? `<p class="cert-checkout-notice" role="status">${esc(checkoutMessage)}</p>` : ""}

      <section class="exam-panel cert-workspace">
        <div class="cert-workspace-head">
          <div>
            <span class="exam-level-pill">${level.id} · ${esc(level.hsk)}</span>
            <h2>${esc(level.title)} — Step-by-Step Study Path</h2>
            <p>Topics: ${level.topics.map(esc).join(" · ")}</p>
            ${level.canDo ? `<p class="cert-cando-chip">💼 <b>CV Competency (CEFR ${level.id}):</b> ${esc(level.canDo)}</p>` : ""}
          </div>
          <div class="cert-progress-pill">${doneCount}/4 Practice Skills</div>
        </div>

        ${(() => {
          const lesson = STUDY_LESSONS[level.id];
          const lessonDone = Boolean(pMap.lessonDone);
          if (!lesson) return "";
          return `
            <div class="study-lesson-banner ${lessonDone ? "is-done" : ""}">
              <div class="study-lesson-banner-copy">
                <span class="study-lesson-kicker">STEP 0 · LEARN FIRST BEFORE TESTING ${lessonDone ? "· ✓ COMPLETED" : ""}</span>
                <b>📚 ${level.id} Interactive Study Lesson (${lesson.vocab.length} Audio Words · ${lesson.grammar.length} Grammar Guides · ${lesson.culture.length} Real China Insights)</b>
                <p>${esc(lesson.subtitle)}</p>
              </div>
              <button type="button" class="exam-primary" data-start-lesson ${!unlockedPractice ? "disabled" : ""}>
                ${!unlockedPractice ? "🔒 Pro Required" : lessonDone ? "📖 Review Study Lesson" : "📚 Start Study Lesson →"}
              </button>
            </div>`;
        })()}

        <div class="skill-step-grid">${skillCards}</div>
        ${actionPanel}
      </section>

      ${history.length ? `
        <section class="exam-history">
          <div class="exam-history-heading"><h2>Saved Exam Results &amp; Certificates</h2><span>${history.length} record${history.length === 1 ? "" : "s"}</span></div>
          ${history.map(attempt => {
            const didPass = passedAttempt(attempt);
            const lvl = LEVELS.find(l => l.id === attempt.level) || LEVELS[0];
            const certUnlocked = canIssueCertificate(lvl);
            return `
              <article class="exam-result-row ${didPass ? "exam-result-passed" : "exam-result-retry"}">
                <div>
                  <b>${esc(attempt.level)} · ${esc(attempt.total)}/800 ${didPass ? "· PASSED ✓" : "· RETAKE"}</b>
                  <small>${esc(attempt.date)} · ${didPass ? (certUnlocked ? "🏆 Official Certificate Ready" : `🔒 Certificate Purchase Required (${lvl.certPrice || lvl.packPrice})`) : "Score 560+ (100+ each skill) to pass"}</small>
                </div>
                <div class="exam-mini-scores">${SECTION_NAMES.map(name => `<span>${name[0]} ${Number(attempt.scores?.[name]) || 0}</span>`).join("")}</div>
                <button type="button" data-exam-certificate="${esc(attempt.id)}">${didPass ? (certUnlocked ? "🏆 Certificate" : `💳 Unlock ${lvl.certPrice || ""}`) : "View Score"}</button>
              </article>`;
          }).join("")}
        </section>` : ""}
    `;
  }

  function renderLesson(level) {
    const lesson = STUDY_LESSONS[level.id];
    if (!lesson) { mode = "hub"; render(); return; }
    const lessonDone = Boolean(levelPracticeMap(level.id).lessonDone);
    const learnedCount = lesson.vocab.filter((_, i) => studiedVocabKeys.has(`${level.id}-${i}`)).length;

    let body = "";
    if (lessonTab === "vocab") {
      body = `
        <div class="practice-helper-bar">
          <span>Tap <b>🔊</b> to hear native Mandarin pronunciation, <b>🐢</b> for slow speed, and mark words as learned as you study!</span>
          <span class="hanzi-counter ${learnedCount === lesson.vocab.length ? "is-ok" : ""}">${learnedCount} / ${lesson.vocab.length} studied</span>
        </div>
        <div class="lesson-vocab-grid">
          ${lesson.vocab.map((w, idx) => {
            const key = `${level.id}-${idx}`;
            const learned = studiedVocabKeys.has(key);
            return `
              <article class="lesson-vocab-card ${learned ? "is-learned" : ""}">
                <div class="lesson-vocab-top">
                  <div>
                    <b class="lesson-vocab-zh" lang="zh">${esc(w.zh)}</b>
                    <span class="lesson-vocab-py">${esc(w.py)}</span>
                  </div>
                  <div class="audio-btn-pair">
                    <button type="button" class="exam-audio-button" data-speak-text="${esc(w.zh)}" data-speak-rate="0.9" title="Listen">🔊</button>
                    <button type="button" class="exam-audio-button is-slow" data-speak-text="${esc(w.zh)}" data-speak-rate="0.65" title="Slow">🐢</button>
                  </div>
                </div>
                <div class="lesson-vocab-en">${esc(w.en)}</div>
                <div class="lesson-vocab-ex">
                  <div class="lesson-vocab-ex-head">
                    <span lang="zh">${esc(w.exZh)}</span>
                    <button type="button" class="lesson-mini-play" data-speak-text="${esc(w.exZh)}" data-speak-rate="0.88" title="Hear sentence">▶</button>
                  </div>
                  <small>${esc(w.exPy)}</small>
                  <em>${esc(w.exEn)}</em>
                </div>
                <button type="button" class="lesson-mark-btn ${learned ? "is-learned" : ""}" data-toggle-vocab="${key}">
                  ${learned ? "✓ Studied" : "Mark as Studied"}
                </button>
              </article>`;
          }).join("")}
        </div>`;
    } else if (lessonTab === "grammar") {
      body = `
        <div class="practice-helper-bar">
          <span>Understand how Chinese sentences work before you start practicing—tap <b>🔊 Hear Example</b> to practice each pattern aloud.</span>
        </div>
        <div class="lesson-grammar-list">
          ${lesson.grammar.map(g => `
            <article class="lesson-grammar-card">
              <h3>${esc(g.title)}</h3>
              <div class="lesson-grammar-formula">${esc(g.formula)}</div>
              <p>${esc(g.explain)}</p>
              <div class="lesson-grammar-example">
                <div>
                  <b lang="zh">${esc(g.exampleZh)}</b>
                  <small>${esc(g.examplePy)} — <em>${esc(g.exampleEn)}</em></small>
                </div>
                <button type="button" class="exam-audio-button" data-speak-text="${esc(g.exampleZh)}" data-speak-rate="0.85">🔊 Hear Example</button>
              </div>
            </article>`).join("")}
        </div>`;
    } else {
      body = `
        <div class="practice-helper-bar">
          <span>Learn how people actually speak, eat, travel, and connect in real China—this context makes Chinese much easier to remember!</span>
        </div>
        <div class="lesson-culture-grid">
          ${lesson.culture.map(c => `
            <article class="lesson-culture-card">
              <span class="lesson-culture-icon" aria-hidden="true">${c.icon}</span>
              <div>
                <h3>${esc(c.title)}</h3>
                <p>${esc(c.body)}</p>
              </div>
            </article>`).join("")}
        </div>`;
    }

    root.innerHTML = `
      <section class="exam-panel exam-run">
        <div class="exam-run-top">
          <span class="exam-level-pill">Step 0 · ${level.id} Study Lesson · ${esc(level.hsk)}</span>
          <button type="button" data-back-hub>← Back to ${level.id} Path</button>
        </div>
        <h2>📚 ${level.id} Learn First — ${esc(level.title)}</h2>
        <p class="lesson-intro-sub">${esc(lesson.subtitle)}</p>

        <div class="lesson-tabs" role="tablist">
          <button type="button" class="lesson-tab ${lessonTab === "vocab" ? "is-active" : ""}" data-lesson-tab="vocab">🈶 Vocabulary (${lesson.vocab.length})</button>
          <button type="button" class="lesson-tab ${lessonTab === "grammar" ? "is-active" : ""}" data-lesson-tab="grammar">📐 Grammar &amp; Tones (${lesson.grammar.length})</button>
          <button type="button" class="lesson-tab ${lessonTab === "culture" ? "is-active" : ""}" data-lesson-tab="culture">🏮 Real China Culture (${lesson.culture.length})</button>
        </div>

        ${body}

        <div class="practice-footer-row lesson-footer-actions">
          ${lessonTab === "vocab" ? `<button type="button" class="exam-secondary" data-lesson-tab="grammar">Next: 📐 Grammar Guide →</button>` : ""}
          ${lessonTab === "grammar" ? `<button type="button" class="exam-secondary" data-lesson-tab="culture">Next: 🏮 Real China Culture →</button>` : ""}
          <button type="button" class="exam-primary" data-complete-lesson>
            ${lessonDone ? "✓ Go to Step 1 · Listening Practice →" : "✓ Complete Study Lesson (+20 XP) & Start Practice →"}
          </button>
        </div>
      </section>`;
  }

  function renderPractice(level) {
    const m = SKILL_META[activeSkill];
    const p = level.practice;
    const isDone = Boolean(levelPracticeMap(level.id)[activeSkill]);
    let body = "";

    if (activeSkill === "listen") {
      body = `
        <div class="practice-helper-bar">
          <span>Listen to native Mandarin audio at normal or slow speed, then pick the right meaning.</span>
          <label class="pinyin-toggle"><input type="checkbox" data-toggle-pinyin ${practiceState.showPinyin ? "checked" : ""} /> Show Pinyin Hint</label>
        </div>
        ${p.listen.map((q, idx) => {
          const picked = practiceState.answers[`listen-${idx}`];
          const isCorrect = picked === q.answer;
          return `
            <article class="exam-question">
              <div class="exam-question-head">
                <b>Listening ${idx + 1}</b>
                <div class="audio-btn-pair">
                  <button type="button" class="exam-audio-button" data-speak-text="${esc(q.zh)}" data-speak-rate="0.92">▶ Play Mandarin</button>
                  <button type="button" class="exam-audio-button is-slow" data-speak-text="${esc(q.zh)}" data-speak-rate="0.68">🐢 Slow</button>
                </div>
              </div>
              ${practiceState.showPinyin ? `<p class="practice-hint">💡 ${esc(q.py)}</p>` : ""}
              <div class="exam-choices is-four">
                ${q.choices.map((ch, ci) => `<button type="button" class="${picked === ci ? (ci === q.answer ? "chosen is-right" : "chosen is-wrong") : ""}" data-practice-choice="listen-${idx}" data-choice-val="${ci}">${esc(ch)}</button>`).join("")}
              </div>
              ${picked !== undefined ? `<p class="practice-explain ${isCorrect ? "is-ok" : "is-bad"}">${isCorrect ? "✓ Correct!" : "✗ Try again!"} <b lang="zh">${esc(q.zh)}</b> — ${esc(q.note)}</p>` : ""}
            </article>`;
        }).join("")}`;
    } else if (activeSkill === "read") {
      body = `
        <div class="practice-helper-bar">
          <span>Read each Chinese sentence. Tap Listen or toggle Pinyin anytime to make studying effortless!</span>
          <label class="pinyin-toggle"><input type="checkbox" data-toggle-pinyin ${practiceState.showPinyin ? "checked" : ""} /> Show Pinyin</label>
        </div>
        ${p.read.map((q, idx) => {
          const picked = practiceState.answers[`read-${idx}`];
          const isCorrect = picked === q.answer;
          return `
            <article class="exam-question">
              <div class="exam-question-head">
                <b lang="zh" class="practice-zh-big">${esc(q.zh)}</b>
                <button type="button" class="exam-audio-button" data-speak-text="${esc(q.zh)}" data-speak-rate="0.88">🔊 Read Aloud</button>
              </div>
              ${practiceState.showPinyin ? `<p class="practice-hint">${esc(q.py)}</p>` : ""}
              <div class="exam-choices is-four">
                ${q.choices.map((ch, ci) => `<button type="button" class="${picked === ci ? (ci === q.answer ? "chosen is-right" : "chosen is-wrong") : ""}" data-practice-choice="read-${idx}" data-choice-val="${ci}">${esc(ch)}</button>`).join("")}
              </div>
              ${picked !== undefined ? `<p class="practice-explain ${isCorrect ? "is-ok" : "is-bad"}">${isCorrect ? "✓ Spot on!" : "✗ Not quite — try another choice."} ${esc(q.note)}</p>` : ""}
            </article>`;
        }).join("")}`;
    } else if (activeSkill === "speak") {
      body = `
        <div class="practice-helper-bar">
          <span>Step 1: Listen to the native pronunciation. Step 2: Tap <b>🎙️ Speak Now</b> (or mark practiced aloud).</span>
        </div>
        ${p.speak.map((s, idx) => {
          const recInfo = practiceState.spokenDone[idx];
          return `
            <article class="exam-question speak-card">
              <div class="exam-question-head">
                <div>
                  <b lang="zh" class="practice-zh-big">${esc(s.zh)}</b>
                  <div class="practice-hint">${esc(s.py)} · <em>${esc(s.en)}</em></div>
                </div>
                <button type="button" class="exam-audio-button" data-speak-text="${esc(s.zh)}" data-speak-rate="0.82">🔊 Hear Native</button>
              </div>
              <div class="speak-actions">
                <button type="button" class="exam-primary" data-mic-speak="${idx}" data-mic-target="${esc(s.zh)}">🎙️ Speak Now (zh-CN)</button>
                <button type="button" class="exam-secondary" data-manual-speak="${idx}">✓ Practiced Aloud</button>
              </div>
              <p class="practice-explain ${recInfo?.ok ? "is-ok" : ""}" data-mic-status="${idx}">${recInfo ? esc(recInfo.msg) : "Ready to practice speaking aloud."}</p>
            </article>`;
        }).join("")}`;
    } else if (activeSkill === "write") {
      const w = p.write;
      const tasks = Array.isArray(w.tasks) ? w.tasks : [{ prompt: w.prompt, tiles: w.tiles, expected: w.expected, keywords: w.keywords }];
      if (!Array.isArray(practiceState.writeInputs)) {
        practiceState.writeInputs = tasks.map(() => "");
      }
      body = `
        <div class="write-practice-split">
          <div class="hanzi-pad-card">
            <div class="hanzi-pad-head">
              <div>
                <b>Part A · Trace the Hanzi</b>
                <small><b lang="zh">${esc(w.traceChar)}</b> (${esc(w.tracePinyin)}) — ${esc(w.traceMeaning)}</small>
              </div>
              <div class="audio-btn-pair">
                <button type="button" class="exam-audio-button" data-speak-text="${esc(w.traceChar)}" data-speak-rate="0.8">🔊</button>
                <button type="button" class="exam-secondary" data-clear-pad>Clear</button>
              </div>
            </div>
            <div class="tianzige-wrap">
              <span class="tianzige-guide" aria-hidden="true">${esc(w.traceChar)}</span>
              <canvas id="hanzi-draw-canvas" width="260" height="260" aria-label="Draw Chinese character ${esc(w.traceChar)}"></canvas>
            </div>
            <small class="pad-tip">${practiceState.traced ? "✓ Great brushstroke practice!" : "Draw over the faint character using mouse or finger."}</small>
          </div>

          <div class="hanzi-build-stack">
            ${tasks.map((task, ti) => {
              const built = practiceState.writeInputs[ti] || "";
              const matchOk = task.keywords.every(kw => built.includes(kw));
              return `
                <div class="hanzi-build-card ${matchOk ? "is-done" : ""}">
                  <b>Part B.${ti + 1} · ${esc(task.prompt)}</b>
                  <small>Tap the Chinese tiles in order (or type Chinese directly):</small>
                  <div class="write-tile-bank">
                    ${task.tiles.map(t => `<button type="button" class="write-tile-btn" data-add-tile="${esc(t)}" data-task-idx="${ti}">${esc(t)}</button>`).join("")}
                    <button type="button" class="write-tile-btn is-clear" data-clear-tiles="${ti}">⌫ Clear</button>
                  </div>
                  <input type="text" class="write-sentence-input" data-practice-write-input="${ti}" value="${esc(built)}" lang="zh" placeholder="Tap tiles above or type Chinese here…" />
                  ${built ? `<p class="practice-explain ${matchOk ? "is-ok" : ""}">${matchOk ? `✓ Perfect! ${esc(task.expected)}` : `Keep building! Target includes: ${task.keywords.join(" · ")}`}</p>` : ""}
                </div>`;
            }).join("")}
          </div>
        </div>`;
    }

    const canFinishSkill = (() => {
      if (activeSkill === "listen") return p.listen.every((q, i) => practiceState.answers[`listen-${i}`] === q.answer);
      if (activeSkill === "read") return p.read.every((q, i) => practiceState.answers[`read-${i}`] === q.answer);
      if (activeSkill === "speak") return p.speak.every((_, i) => practiceState.spokenDone[i]?.ok);
      if (activeSkill === "write") {
        const tasks = Array.isArray(p.write.tasks) ? p.write.tasks : [{ keywords: p.write.keywords }];
        return tasks.every((task, ti) => task.keywords.every(kw => (practiceState.writeInputs?.[ti] || "").includes(kw)));
      }
      return false;
    })();

    const nextSkillIdx = SKILL_KEYS.indexOf(activeSkill) + 1;
    const nextSkill = SKILL_KEYS[nextSkillIdx];

    root.innerHTML = `
      <section class="exam-panel exam-run">
        <div class="exam-run-top">
          <span class="exam-level-pill">${level.id} Practice · ${m.icon} ${m.label} (${m.zh})</span>
          <button type="button" data-back-hub>← Back to ${level.id} Path</button>
        </div>
        <h2>${m.icon} ${level.id} ${m.label} Practice</h2>
        ${body}
        <p class="exam-feedback" data-exam-feedback role="status"></p>
        <div class="practice-footer-row">
          <button type="button" class="exam-primary" data-complete-skill ${canFinishSkill || isDone ? "" : "disabled"}>
            ${canFinishSkill || isDone
              ? (nextSkill ? `✓ Save & Continue to ${SKILL_META[nextSkill].icon} ${SKILL_META[nextSkill].label} →` : `✓ Finish Practice & Unlock ${level.id} Exam!`)
              : "Complete all items above to continue"}
          </button>
        </div>
      </section>`;

    if (activeSkill === "write") wireHanziCanvas();
  }

  function wireHanziCanvas() {
    const canvas = root.querySelector("#hanzi-draw-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#1f2937";
    let drawing = false;
    const pt = e => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    };
    canvas.addEventListener("pointerdown", e => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const p = pt(e);
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      if (!practiceState.traced) {
        practiceState.traced = true;
        const tip = root.querySelector(".pad-tip");
        if (tip) tip.textContent = "✓ Great brushstroke practice!";
      }
    });
    canvas.addEventListener("pointermove", e => {
      if (!drawing) return;
      const p = pt(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    const end = () => { drawing = false; };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }

  function renderExam(level) {
    if (!examSession || examSession.levelId !== level.id) startExamSession(level);
    const letters = ["A", "B", "C", "D"];
    const sectionCounts = [
      examSession.listenItems.length,
      examSession.readItems.length,
      level.exam.write.length,
      level.exam.speak.length,
    ];
    const tabs = SECTION_NAMES.map((name, index) => `<span class="${index === examSection ? "current" : index < examSection ? "done" : ""}">${index < examSection ? "✓ " : ""}${name} (${sectionCounts[index]})</span>`).join("");
    let body = "";

    if (examSection === 0) {
      body = `
        <div class="exam-audio-card">
          <div class="exam-rule-banner">🎧 <b>HSK Listening Rules:</b> Transcripts are hidden during the exam. Each recording may be played up to <b>2 times</b>. Listen carefully and choose A, B, C, or D.</div>
          ${examSession.listenItems.map((item, idx) => {
            const playsLeft = examSession.listenPlaysLeft[idx] ?? 0;
            return `
              <article class="exam-question">
                <div class="exam-question-head">
                  <b>Listening Q${idx + 1} / ${examSession.listenItems.length}</b>
                  <button type="button" class="exam-audio-button ${playsLeft === 0 ? "is-used" : ""}" data-exam-listen-play="${idx}" ${playsLeft === 0 ? "disabled" : ""}>
                    ${playsLeft > 0 ? `🔊 Play Audio (${playsLeft} left)` : "✓ Played (2/2)"}
                  </button>
                </div>
                <p class="exam-q-prompt">${esc(item.q)}</p>
                <div class="exam-choices is-four">
                  ${item.choices.map((choice, ci) => `<button type="button" class="${examAnswers[0][idx] === ci ? "chosen" : ""}" data-exam-answer data-question="${idx}" data-answer="${ci}"><span class="choice-letter">${letters[ci]}</span> ${esc(choice)}</button>`).join("")}
                </div>
              </article>`;
          }).join("")}
        </div>`;
    } else if (examSection === 1) {
      body = `
        <div class="exam-questions">
          <div class="exam-rule-banner">📖 <b>HSK Reading Rules:</b> ${level.showReadingPinyin ? "Pinyin support is provided at HSK 1–2." : "Hanzi-only mode (no Pinyin), matching real HSK 3–6 examination standards."} Choose the single best answer.</div>
          ${examSession.readItems.map((item, idx) => `
            <article class="exam-question">
              <div class="exam-question-head"><b>Reading Q${idx + 1} / ${examSession.readItems.length}</b></div>
              <b lang="zh" class="practice-zh-big">${esc(item.zh)}</b>
              ${level.showReadingPinyin && item.py ? `<div class="practice-hint">${esc(item.py)}</div>` : ""}
              <p class="exam-q-prompt">${esc(item.q)}</p>
              <div class="exam-choices is-four">
                ${item.choices.map((choice, ci) => `<button type="button" class="${examAnswers[1][idx] === ci ? "chosen" : ""}" data-exam-answer data-question="${idx}" data-answer="${ci}"><span class="choice-letter">${letters[ci]}</span> ${esc(choice)}</button>`).join("")}
              </div>
            </article>`).join("")}
        </div>`;
    } else if (examSection === 2) {
      body = `
        <div class="exam-writing">
          <div class="exam-rule-banner">✍️ <b>HSK Writing Rules:</b> Write genuine Chinese characters (汉字). English-only or blank entries receive 0 points. Graded on grammar/vocabulary accuracy and required character count.</div>
          ${level.exam.write.map((item, idx) => {
            const val = examAnswers[2][idx] || "";
            const hc = countHanzi(val);
            return `
              <label class="exam-writing-prompt">
                <div class="exam-question-head">
                  <b>Writing Q${idx + 1} / ${level.exam.write.length}</b>
                  <span class="hanzi-counter ${hc >= item.minChars ? "is-ok" : ""}" data-hanzi-count="${idx}">${hc} / ${item.minChars}+ Hanzi</span>
                </div>
                <span>${esc(item.prompt)}</span>
                <textarea data-writing-answer="${idx}" maxlength="800" rows="3" lang="zh" placeholder="Type your Chinese response here (汉字)…">${esc(val)}</textarea>
                <small>Requirement: ${esc(item.hint)} · Minimum ${item.minChars} Chinese characters.</small>
              </label>`;
          }).join("")}
        </div>`;
    } else {
      body = `
        <div class="exam-speaking">
          <div class="exam-rule-banner">🗣️ <b>HSKK Speaking Rules:</b> Click <b>🎙️ Speak &amp; Auto-Grade (zh-CN)</b> to speak Mandarin into your microphone for automatic pronunciation &amp; keyword grading. If your device has no microphone, speak aloud and type the exact Chinese sentence you spoke below.</div>
          ${level.exam.speak.map((item, idx) => {
            const rec = examSession.speakRecords[idx] || { transcript: "", score: null, method: "" };
            return `
              <article class="exam-speaking-prompt">
                <div class="exam-question-head">
                  <b>Speaking Q${idx + 1} / ${level.exam.speak.length}</b>
                  ${rec.score !== null ? `<span class="hanzi-counter ${rec.score >= 60 ? "is-ok" : ""}">Graded: ${rec.score}%</span>` : `<span class="hanzi-counter">Not graded yet</span>`}
                </div>
                <p>${esc(item.prompt)}</p>
                <div class="speak-actions">
                  <button type="button" class="exam-primary" data-exam-mic="${idx}">🎙️ Speak &amp; Auto-Grade (zh-CN)</button>
                </div>
                <p class="practice-explain ${rec.score >= 60 ? "is-ok" : ""}" data-exam-mic-status="${idx}">
                  ${rec.transcript ? `Heard/Recorded: “${esc(rec.transcript)}” · Score: ${rec.score}%` : "Tap the mic button above and answer clearly in Mandarin."}
                </p>
                <label>No microphone? Speak aloud, then type your exact spoken Chinese answer (汉字):
                  <input type="text" data-speaking-typed="${idx}" value="${esc(rec.method === "typed" ? rec.transcript : "")}" lang="zh" placeholder="Type the Chinese sentence you spoke aloud…" />
                </label>
              </article>`;
          }).join("")}
        </div>`;
    }

    const totalQ = examQuestionTotal(level);
    const timerClass = examSession.remainingSec <= 60 ? "is-urgent" : examSession.remainingSec <= 180 ? "is-warn" : "";

    root.innerHTML = `
      <section class="exam-panel exam-run" id="exam-proctored-surface">
        <div class="exam-run-top">
          <span class="exam-level-pill">${esc(level.id)} Official Exam · ${esc(level.hsk)} · ${totalQ} Questions</span>
          <div class="exam-run-controls">
            <span class="exam-integrity-pill ${(examSession.tabSwitches || 0) === 0 ? "is-clean" : "is-flagged"}" id="exam-integrity-pill">${(examSession.tabSwitches || 0) === 0 ? "🛡️ Integrity: Clean" : `⚠ Tab leaves: ${examSession.tabSwitches}/3`}</span>
            <span class="exam-timer-pill ${timerClass}" id="exam-timer-pill" role="timer">⏱ ${formatTimer(examSession.remainingSec)}</span>
            <button type="button" data-exam-cancel>← Exit Exam</button>
          </div>
        </div>
        <h2>Section ${examSection + 1}/4 · ${esc(SECTION_NAMES[examSection])}</h2>
        <div class="exam-progress" aria-label="Exam section progress">${tabs}</div>
        ${body}
        <p class="exam-feedback" data-exam-feedback role="status"></p>
        <button type="button" class="exam-primary" data-exam-next>${examSection === 3 ? "Submit Official Exam & Grade Score →" : `Save ${SECTION_NAMES[examSection]} & Next Section →`}</button>
      </section>`;
  }

  function saveExamResult(level) {
    stopExamTimer();
    const s = examSession;
    const listenItems = s?.listenItems || [];
    const readItems = s?.readItems || [];
    const listenRight = listenItems.filter((item, i) => examAnswers[0][i] === item.correctIndex).length;
    const readRight = readItems.filter((item, i) => examAnswers[1][i] === item.correctIndex).length;
    const listening = Math.round((listenRight / Math.max(1, listenItems.length)) * 200);
    const reading = Math.round((readRight / Math.max(1, readItems.length)) * 200);

    const writeScores = level.exam.write.map((item, i) => gradeChineseResponse(examAnswers[2][i], item.keywords, item.minChars));
    const writing = Math.round((writeScores.reduce((a, b) => a + b, 0) / Math.max(1, writeScores.length)) * 2);

    const speakScores = level.exam.speak.map((item, i) => {
      const rec = s?.speakRecords?.[i];
      if (rec && rec.score !== null) return rec.score;
      return gradeChineseResponse(rec?.transcript || "", item.keywords, 4);
    });
    const speaking = Math.round((speakScores.reduce((a, b) => a + b, 0) / Math.max(1, speakScores.length)) * 2);

    const scores = { Listening: listening, Reading: reading, Writing: writing, Speaking: speaking };
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    const passed = total >= PASS_TOTAL && Object.values(scores).every(sc => sc >= PASS_SKILL_MIN);
    const profile = getProfile();
    const durationSec = s?.startedAt ? Math.max(10, Math.round((Date.now() - s.startedAt) / 1000)) : (level.durationMinutes || 15) * 60;
    const tabSwitches = Number(s?.tabSwitches) || 0;
    const integrityVerified = tabSwitches === 0;
    const attempt = {
      id: `WM-ZH-${level.id}-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      candidateName: profile.examRegistration?.candidateName || profile.name,
      level: level.id,
      hskApprox: level.hsk,
      questionCount: examQuestionTotal(level),
      durationSec,
      tabSwitches,
      integrityVerified,
      scores,
      total,
      passed,
      date: today(),
      completedAt: new Date().toISOString(),
    };
    updateProfile({
      examHistory: [...(profile.examHistory || []), attempt].slice(-100),
      xp: profile.xp + (passed ? 80 : 25),
      coins: profile.coins + (passed ? 20 : 5),
    });
    if (passed && canIssueCertificate(level)) recordCertificateToSupabase(attempt);
    examSession = null;
    mode = "hub";
    render();
    showToast(passed ? `🎉 Passed ${level.id} Exam (${total}/800)!` : `${level.id} Exam graded: ${total}/800 — keep practicing!`, passed ? "success" : "info", 3200);
    showCertificateModal(attempt.id);
  }

  async function recordCertificateToSupabase(attempt) {
    if (!supabaseClient) return;
    try {
      const { data } = await supabaseClient.auth.getSession();
      const user = data?.session?.user;
      if (!user) return;
      await supabaseClient.from("chinese_certificates").upsert({
        serial_id: attempt.id,
        user_id: user.id,
        candidate_name: String(attempt.candidateName || "Worldmates Scholar").slice(0, 40),
        level: attempt.level,
        hsk_band: attempt.hskApprox || "",
        total_score: Number(attempt.total) || 0,
        listening_score: Number(attempt.scores?.Listening) || 0,
        reading_score: Number(attempt.scores?.Reading) || 0,
        writing_score: Number(attempt.scores?.Writing) || 0,
        speaking_score: Number(attempt.scores?.Speaking) || 0,
        integrity_verified: attempt.integrityVerified !== false,
        duration_seconds: Number(attempt.durationSec) || null,
        issued_at: attempt.completedAt || new Date().toISOString(),
      }, { onConflict: "serial_id" });
    } catch {
      // Gracefully falls back to player_saves jsonb if chinese_certificates SQL hasn't been run yet
    }
  }

  function showCertificateModal(id) {
    const attempt = (getProfile().examHistory || []).find(item => item.id === id);
    if (!attempt) return;
    const passed = passedAttempt(attempt);
    const levelMeta = LEVELS.find(l => l.id === attempt.level) || LEVELS[0];
    const unlocked = canIssueCertificate(levelMeta);

    const existing = root.querySelector(".exam-certificate-backdrop");
    if (existing) existing.remove();

    const isIssuedCert = passed && unlocked;
    const cornerSvg = `<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 42V2h40M10 34V10h24M10 22h12V10"/><circle cx="16" cy="16" r="2.2" fill="currentColor"/></svg>`;
    const goldSealSvg = `
      <svg class="diploma-gold-seal" viewBox="0 0 110 120" aria-hidden="true">
        <defs>
          <radialGradient id="wmGoldFoil" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#fff4be"/>
            <stop offset="45%" stop-color="#e3b648"/>
            <stop offset="85%" stop-color="#a8741a"/>
            <stop offset="100%" stop-color="#7c520d"/>
          </radialGradient>
        </defs>
        <path d="M36 74 L24 116 L40 105 L52 118 L56 78 Z" fill="#8b1e24"/>
        <path d="M74 74 L86 116 L70 105 L58 118 L54 78 Z" fill="#8b1e24"/>
        <circle cx="55" cy="48" r="42" fill="url(#wmGoldFoil)" stroke="#7c520d" stroke-width="1.5" stroke-dasharray="4 2"/>
        <circle cx="55" cy="48" r="35" fill="none" stroke="#fff7d4" stroke-width="1.8"/>
        <circle cx="55" cy="48" r="30" fill="none" stroke="#7c520d" stroke-width="1"/>
        <text x="55" y="47" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="21" fill="#3f2604">${esc(attempt.level)}</text>
        <text x="55" y="62" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="800" font-size="7.5" letter-spacing="0.8" fill="#4f3206">OFFICIAL SEAL</text>
      </svg>`;

    if (isIssuedCert) {
      const honors = honorsLabelFor(attempt.total);
      const localKey = levelMeta.certProductKey || levelMeta.packProductKey;
      const canRelock = isLocalPreviewHost() && (getProfile().examPurchases || []).includes(localKey);
      const verifyUrl = verificationUrlFor(attempt.id);
      const liUrl = linkedInAddUrl(attempt, levelMeta);
      const integrityLabel = attempt.integrityVerified !== false ? "PROCTORED ✓" : "RECORDED";
      root.insertAdjacentHTML("beforeend", `
        <div class="exam-certificate-backdrop" role="presentation">
          <div class="exam-certificate-shell">
            <article class="diploma-paper" role="dialog" aria-modal="true" aria-labelledby="exam-certificate-title">
              <div class="diploma-watermark" aria-hidden="true">漢</div>
              <div class="diploma-outer-frame">
                <div class="diploma-inner-frame">
                  <span class="diploma-corner tl" aria-hidden="true">${cornerSvg}</span>
                  <span class="diploma-corner tr" aria-hidden="true">${cornerSvg}</span>
                  <span class="diploma-corner bl" aria-hidden="true">${cornerSvg}</span>
                  <span class="diploma-corner br" aria-hidden="true">${cornerSvg}</span>

                  <header class="diploma-top-crest">
                    <span class="diploma-crest-emblem" aria-hidden="true">友</span>
                    <span class="diploma-org-en">Worldmates Chinese Academy</span>
                    <span class="diploma-org-zh">世友国际中文学院</span>
                  </header>

                  <div class="diploma-title-block">
                    <h2 class="diploma-title-main" id="exam-certificate-title">CERTIFICATE OF PROFICIENCY</h2>
                    <p class="diploma-title-sub">国际中文水平认证证书</p>
                    <div class="diploma-divider"><span>✦ CEFR ${esc(attempt.level)} ✦</span></div>
                  </div>

                  <div>
                    <p class="diploma-lead">This is to certify that</p>
                    <div class="diploma-recipient">${esc(attempt.candidateName)}</div>
                    <p class="diploma-citation">
                      has completed all academic requirements and passed the proctored four-skill Mandarin Chinese Examination at
                      <b>Level ${esc(attempt.level)} (${esc(levelMeta.hsk)})</b>.
                      <span class="diploma-honors-pill">${esc(honors)}</span>
                    </p>
                    ${levelMeta.canDo ? `<p class="diploma-cando-line">${esc(levelMeta.canDo)}</p>` : ""}
                  </div>

                  <div class="diploma-transcript">
                    <div class="diploma-score-cell"><span class="diploma-score-label">Listening · 听力</span><span class="diploma-score-val">${esc(attempt.scores?.Listening ?? 0)}<small>/200</small></span></div>
                    <div class="diploma-score-cell"><span class="diploma-score-label">Reading · 阅读</span><span class="diploma-score-val">${esc(attempt.scores?.Reading ?? 0)}<small>/200</small></span></div>
                    <div class="diploma-score-cell"><span class="diploma-score-label">Writing · 写作</span><span class="diploma-score-val">${esc(attempt.scores?.Writing ?? 0)}<small>/200</small></span></div>
                    <div class="diploma-score-cell"><span class="diploma-score-label">Speaking · 口语</span><span class="diploma-score-val">${esc(attempt.scores?.Speaking ?? 0)}<small>/200</small></span></div>
                    <div class="diploma-score-cell"><span class="diploma-score-label">Total · 总分</span><span class="diploma-score-val">${esc(attempt.total)}<small>/800</small></span></div>
                  </div>

                  <div>
                    <div class="diploma-footer">
                      <div class="diploma-left-wrap">
                        <div class="diploma-qr-box" title="Scan to verify credential online">
                          <img id="diploma-qr-img" alt="QR Code to verify ${esc(attempt.id)}" width="64" height="64" />
                          <span>SCAN TO VERIFY</span>
                        </div>
                        <div class="diploma-sig-col">
                          <svg class="diploma-sig-svg" viewBox="0 0 180 44" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"><path d="M16 32 C28 6, 40 36, 54 18 C66 4, 78 34, 96 20 C114 8, 130 28, 162 20"/></svg>
                          <div class="diploma-sig-line">LIN MEIHUA, PH.D.</div>
                          <span class="diploma-sig-role">Academic Director · 学术总监</span>
                        </div>
                      </div>
                      <div class="diploma-seal-center">${goldSealSvg}</div>
                      <div class="diploma-right-wrap">
                        <div class="diploma-sig-col">
                          <svg class="diploma-sig-svg" viewBox="0 0 180 44" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"><path d="M22 28 C38 10, 56 34, 74 16 C92 4, 114 34, 148 20"/></svg>
                          <div class="diploma-sig-line">EXAMINATION BOARD</div>
                          <span class="diploma-sig-role">Certification Committee · 考试委员会</span>
                        </div>
                        <div class="diploma-chop-stamp" aria-label="Official Red Seal Stamp"><span>世</span><span>友</span><span>印</span><span>鉴</span></div>
                      </div>
                    </div>
                    <div class="diploma-meta-strip">
                      <span>DATE OF ISSUE: <b>${esc(attempt.date)}</b></span>
                      <span>OFFICIAL SERIAL NO: <b>${esc(attempt.id)}</b></span>
                      <span>INTEGRITY: <b>${integrityLabel}</b></span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
            <div class="diploma-modal-bar">
              <button type="button" class="exam-primary" data-download-cert-png="${esc(attempt.id)}">⬇ Download HD PNG</button>
              <button type="button" class="diploma-print-btn" data-exam-print>🖨 Save A4 PDF</button>
              <a class="diploma-linkedin-btn" href="${esc(liUrl)}" target="_blank" rel="noopener noreferrer">in Add to LinkedIn</a>
              <button type="button" data-copy-verify="${esc(attempt.id)}">🔗 Copy Verify Link</button>
              <button type="button" data-open-verify="${esc(attempt.id)}">🔍 Verify Page</button>
              ${canRelock ? `<button type="button" class="cert-owner-test" style="margin:0" data-modal-owner-relock="${esc(localKey)}" data-modal-attempt-id="${esc(attempt.id)}">🔒 Re-lock</button>` : ""}
              <button type="button" data-certificate-close>✕ Close</button>
            </div>
          </div>
        </div>`);

      // Populate real scannable QR code on the HTML diploma
      const qrImg = root.querySelector("#diploma-qr-img");
      if (qrImg) {
        QRCode.toDataURL(verifyUrl, {
          width: 140,
          margin: 1,
          color: { dark: "#172338", light: "#fffdf6" },
        }).then(dataUrl => {
          qrImg.src = dataUrl;
        }).catch(() => {});
      }
    } else {
      const payGateHtml = passed && !unlocked ? `
        <div class="cert-modal-paygate">
          <b>🔒 Official ${esc(attempt.level)} Certificate Locked</b>
          <p>You passed the free ${esc(attempt.level)} exam! Your official printable diploma (gold foil seal, red Chinese chop stamp, verified Serial ID, 2400×1700 HD PNG &amp; A4 PDF) is issued after purchase (${levelMeta.certPrice}).</p>
          <div class="cert-buy-row" style="justify-content:center">
            <button type="button" class="exam-primary" data-modal-buy-key="${levelMeta.certProductKey}" data-modal-buy-label="${attempt.level} Official Certificate" data-modal-buy-price="${levelMeta.certPrice}">💳 Purchase Official Certificate · ${levelMeta.certPrice}</button>
            ${isLocalPreviewHost() ? `<button type="button" class="cert-owner-test" data-modal-owner-unlock="${levelMeta.certProductKey}" data-modal-attempt-id="${esc(attempt.id)}">🧪 Owner Localhost Unlock</button>` : ""}
          </div>
        </div>` : "";

      root.insertAdjacentHTML("beforeend", `
        <div class="exam-certificate-backdrop" role="presentation">
          <article class="exam-certificate is-retry" role="dialog" aria-modal="true" aria-labelledby="exam-certificate-title">
            <button class="exam-certificate-close" type="button" aria-label="Close score report">×</button>
            <p class="exam-kicker">WORLDMATES CHINESE ACADEMY · ${passed ? "EXAM SCORE REPORT (UNPAID)" : "EXAM SCORE REPORT"}</p>
            <h2 id="exam-certificate-title">${passed ? `${esc(attempt.level)} Exam Passed!` : `${esc(attempt.level)} Result Saved`}</h2>
            <p>${passed
              ? `Great job, ${esc(attempt.candidateName)}! You passed the ${esc(attempt.level)} exam. Purchase below to issue your official printable diploma.`
              : `Score at least ${PASS_TOTAL}/800 overall (and ${PASS_SKILL_MIN}+ per skill) to pass. Practice any skill and retake anytime!`}</p>
            <div class="exam-certificate-name">${esc(attempt.candidateName)}</div>
            <div class="exam-certificate-level">${esc(attempt.level)} (${esc(levelMeta.hsk)}) · ${esc(attempt.total)} / 800 points</div>
            <div class="exam-certificate-scores">${Object.entries(attempt.scores).map(([name, score]) => `<span><b>${esc(score)}</b>${esc(name)} / 200</span>`).join("")}</div>
            ${payGateHtml}
            <small>${esc(attempt.date)} · Official Serial issued after purchase</small>
            <div class="exam-certificate-actions">
              <button type="button" data-certificate-close>Close</button>
            </div>
          </article>
        </div>`);
    }

    const backdrop = root.querySelector(".exam-certificate-backdrop:last-child");
    const close = () => backdrop?.remove();
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop || e.target.closest(".exam-certificate-close,[data-certificate-close]")) { close(); return; }
      if (e.target.closest("[data-exam-print]")) { window.print(); return; }
      const dl = e.target.closest("[data-download-cert-png]");
      if (dl) {
        downloadCertificatePng(attempt, levelMeta).then(() => {
          showToast("🏆 Official Certificate HD PNG (with QR) downloaded!", "success", 2800);
        });
        return;
      }
      const copyVerify = e.target.closest("[data-copy-verify]");
      if (copyVerify) {
        const url = verificationUrlFor(copyVerify.dataset.copyVerify);
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(url).then(() => {
            showToast("🔗 Public verification link copied! Paste it on your CV or LinkedIn.", "success", 3200);
          }).catch(() => {
            showToast(`🔗 Verify URL: ${url}`, "info", 4200);
          });
        } else {
          showToast(`🔗 Verify URL: ${url}`, "info", 4200);
        }
        return;
      }
      const openVerify = e.target.closest("[data-open-verify]");
      if (openVerify) {
        const serial = openVerify.dataset.openVerify;
        close();
        history.replaceState(null, "", `#verify=${encodeURIComponent(serial)}`);
        loadVerification(serial);
        return;
      }
      const buy = e.target.closest("[data-modal-buy-key]");
      if (buy) {
        close();
        startCheckout(buy.dataset.modalBuyKey, buy.dataset.modalBuyLabel, buy.dataset.modalBuyPrice);
        return;
      }
      const ownerUnlock = e.target.closest("[data-modal-owner-unlock]");
      if (ownerUnlock) {
        unlockLocalOwnerPreview(ownerUnlock.dataset.modalOwnerUnlock, `${attempt.level} Certificate`);
        recordCertificateToSupabase(attempt);
        close();
        showCertificateModal(attempt.id);
        return;
      }
      const ownerRelock = e.target.closest("[data-modal-owner-relock]");
      if (ownerRelock && isLocalPreviewHost()) {
        const key = ownerRelock.dataset.modalOwnerRelock;
        const p = getProfile();
        updateProfile({ examPurchases: (p.examPurchases || []).filter(k => k !== key) });
        showToast("🔒 Re-locked certificate for unpaid player testing.", "info", 2400);
        close();
        render();
        showCertificateModal(attempt.id);
      }
    });
  }

  async function loadVerification(serialId) {
    const cleanId = String(serialId || "").trim().toUpperCase();
    stopExamTimer();
    speechRec?.abort?.();
    mode = "verify";
    verifySerialId = cleanId;
    if (!cleanId) {
      verifyState = { loading: false, record: null, searched: false };
      render();
      return;
    }
    verifyState = { loading: true, record: null, searched: true };
    render();

    let found = null;
    let registryUnavailable = false;
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from("chinese_certificates")
          .select("serial_id, candidate_name, level, hsk_band, total_score, listening_score, reading_score, writing_score, speaking_score, integrity_verified, duration_seconds, issued_at")
          .eq("serial_id", cleanId)
          .maybeSingle();
        if (error) {
          if (error.code === "PGRST205" || String(error.message || "").includes("schema cache") || error.status === 404) {
            registryUnavailable = true;
          }
        } else if (data?.serial_id) {
          found = {
            id: data.serial_id,
            candidateName: data.candidate_name,
            level: data.level,
            hskApprox: data.hsk_band,
            total: Number(data.total_score) || 0,
            scores: {
              Listening: Number(data.listening_score) || 0,
              Reading: Number(data.reading_score) || 0,
              Writing: Number(data.writing_score) || 0,
              Speaking: Number(data.speaking_score) || 0,
            },
            integrityVerified: data.integrity_verified !== false,
            durationSec: Number(data.duration_seconds) || null,
            date: data.issued_at ? new Date(data.issued_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : today(),
            completedAt: data.issued_at || "",
            registrySource: "Worldmates Cloud Credential Registry (Verified Live)",
          };
        }
      } catch {
        registryUnavailable = true;
      }
    }

    if (!found) {
      const localAttempt = (getProfile().examHistory || []).find(a => String(a.id || "").toUpperCase() === cleanId && passedAttempt(a));
      if (localAttempt) {
        const lvl = LEVELS.find(l => l.id === localAttempt.level) || LEVELS[0];
        if (canIssueCertificate(lvl)) {
          found = {
            ...localAttempt,
            registrySource: isLocalPreviewHost()
              ? "Worldmates Credential Registry (Local Preview Mode)"
              : "Worldmates Candidate Record (Sign in to sync publicly)",
          };
        }
      }
    }

    verifyState = { loading: false, record: found, searched: true, registryUnavailable };
    render();
  }

  function renderVerify() {
    const st = verifyState || { loading: false, record: null, searched: false };
    const rec = st.record;
    const lvl = rec ? (LEVELS.find(l => l.id === rec.level) || LEVELS[0]) : null;
    const durationMin = rec?.durationSec ? `${Math.max(1, Math.round(rec.durationSec / 60))} min` : null;

    let cardHtml = "";
    if (st.loading) {
      cardHtml = `
        <div class="verify-state-box">
          <div class="verify-spinner" aria-hidden="true"></div>
          <h2>Verifying Credential <code>${esc(verifySerialId)}</code>…</h2>
          <p>Checking the Worldmates Chinese Academy public registry.</p>
        </div>`;
    } else if (rec && lvl) {
      const honors = honorsLabelFor(rec.total);
      const liUrl = linkedInAddUrl(rec, lvl);
      const integrityClean = rec.integrityVerified !== false;
      cardHtml = `
        <article class="verify-page-card is-verified">
          <header class="verify-card-banner">
            <span class="verify-shield" aria-hidden="true">✓</span>
            <div>
              <span class="verify-kicker">OFFICIAL CREDENTIAL VERIFICATION · WORLDMATES CHINESE ACADEMY</span>
              <h1>Verified Mandarin Proficiency Certificate</h1>
            </div>
            <span class="verify-status-pill is-valid">✓ ACTIVE &amp; VERIFIED</span>
          </header>

          <div class="verify-card-body">
            <div class="verify-hero-row">
              <div>
                <small class="verify-label">CANDIDATE NAME</small>
                <div class="verify-candidate">${esc(rec.candidateName)}</div>
              </div>
              <div>
                <small class="verify-label">PROFICIENCY LEVEL</small>
                <div class="verify-level-val">CEFR ${esc(rec.level)} · ${esc(lvl.hsk)}</div>
                <span class="diploma-honors-pill" style="margin:4px 0 0">${esc(honors)}</span>
              </div>
              <div>
                <small class="verify-label">SERIAL NUMBER</small>
                <div class="verify-serial-code">${esc(rec.id)}</div>
                <small class="verify-date-sub">Issued ${esc(rec.date)}</small>
              </div>
            </div>

            <div class="verify-cando-box">
              <b>💼 Verified CEFR ${esc(rec.level)} Workplace &amp; Practical Competency</b>
              <p>${esc(lvl.canDo || lvl.title)}</p>
            </div>

            <div class="verify-scores-block">
              <div class="verify-scores-head">
                <b>4-Skill Proctored Assessment Transcript</b>
                <span class="verify-total-badge">${esc(rec.total)} / 800</span>
              </div>
              <div class="verify-bars-grid">
                ${SECTION_NAMES.map(name => {
                  const val = Number(rec.scores?.[name]) || 0;
                  const pct = Math.min(100, Math.round((val / 200) * 100));
                  return `
                    <div class="verify-skill-row">
                      <div class="verify-skill-meta"><span>${esc(name)}</span><b>${val} / 200</b></div>
                      <div class="verify-bar-track"><div class="verify-bar-fill" style="width:${pct}%"></div></div>
                    </div>`;
                }).join("")}
              </div>
            </div>

            <div class="verify-integrity-grid">
              <div class="verify-meta-chip ${integrityClean ? "is-clean" : "is-warn"}">
                <b>${integrityClean ? "🛡️ Proctored Integrity: Uninterrupted ✓" : "⚠ Proctoring Note: Tab leaves detected"}</b>
                <small>${integrityClean ? "Completed in a single focused session with copy/paste locked and randomized items." : "Exam passed with monitored tab-switch activity logged."}</small>
              </div>
              <div class="verify-meta-chip">
                <b>🏛️ Registry Verification</b>
                <small>${esc(rec.registrySource || "Worldmates Credential Registry")}${durationMin ? ` · Completed in ${durationMin}` : ""}</small>
              </div>
            </div>

            <p class="verify-disclaimer">
              <b>Credential Scope:</b> This credential certifies four-skill Mandarin proficiency assessed by Worldmates Chinese Academy under CEFR / HSK-aligned standards (Listening, Reading, Writing, Speaking). It is an independent private certification and is not an official Chinese government Hanban / CTI HSK diploma.
            </p>

            <div class="verify-actions-row">
              <button type="button" class="exam-primary" data-verify-copy="${esc(rec.id)}">🔗 Copy Employer Verify Link</button>
              <a class="diploma-linkedin-btn" href="${esc(liUrl)}" target="_blank" rel="noopener noreferrer">in Add to LinkedIn</a>
              <button type="button" class="exam-secondary" data-verify-back-hub>← Back to Certification Academy</button>
            </div>
          </div>
        </article>`;
    } else {
      cardHtml = `
        <article class="verify-page-card ${st.searched ? "is-not-found" : ""}">
          <header class="verify-card-banner is-lookup">
            <span class="verify-shield" aria-hidden="true">${st.searched ? "✕" : "🔍"}</span>
            <div>
              <span class="verify-kicker">PUBLIC EMPLOYER REGISTRY · WORLDMATES CHINESE ACADEMY</span>
              <h1>${st.searched ? (st.registryUnavailable ? "Cloud Registry Setup Pending" : "Credential Serial Not Found") : "Verify a Mandarin Certificate"}</h1>
            </div>
          </header>
          <div class="verify-card-body">
            ${st.searched
              ? (st.registryUnavailable
                ? `<p class="verify-notfound-msg">The live cloud certificate registry is still being initialized on this deployment (<code>public.chinese_certificates</code> table pending setup). Once the site owner runs <code>worldmates-launch-upgrade.sql</code> in Supabase, any issued Serial ID like <b>${esc(verifySerialId)}</b> will verify live here.</p>`
                : `<p class="verify-notfound-msg">No active issued certificate matched Serial ID <b>${esc(verifySerialId)}</b>. Double-check the code on the candidate's PDF/PNG diploma (example format: <code>WM-ZH-A1-XXXXX</code>).</p>`)
              : `<p class="verify-notfound-msg">Employers and recruiters can enter any Worldmates Chinese Academy Serial ID below to verify a candidate's CEFR / HSK-aligned Mandarin scores and proctoring integrity.</p>`}
            <form class="verify-lookup-form" data-verify-lookup-form>
              <input type="text" name="serial" value="${esc(verifySerialId)}" placeholder="Enter Serial ID (e.g. WM-ZH-A1-XXXXX)" required maxlength="40" />
              <button type="submit" class="exam-primary">Verify Credential →</button>
            </form>
            <div class="verify-actions-row">
              <button type="button" class="exam-secondary" data-verify-back-hub>← Back to Certification Academy</button>
            </div>
          </div>
        </article>`;
    }

    root.innerHTML = `<section class="verify-page-shell">${cardHtml}</section>`;
  }

  function runMicRecognition(targetZh, onResult) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onResult(false, "Microphone speech recognition isn't supported in this browser — tap “✓ Practiced Aloud” after speaking!");
      return;
    }
    try {
      speechRec?.abort?.();
      speechRec = new SR();
      speechRec.lang = "zh-CN";
      speechRec.interimResults = false;
      speechRec.maxAlternatives = 3;
      onResult(false, "🎙️ Listening… speak Chinese clearly now!");
      speechRec.onresult = ev => {
        const heard = ev.results?.[0]?.[0]?.transcript || "";
        const cleanTarget = targetZh.replace(/[^\u4e00-\u9fff]/g, "");
        const cleanHeard = heard.replace(/[^\u4e00-\u9fff]/g, "");
        let hits = 0;
        for (const ch of cleanTarget) if (cleanHeard.includes(ch)) hits++;
        const ratio = cleanTarget.length ? hits / cleanTarget.length : 1;
        if (ratio >= 0.45 || cleanHeard.length >= 2) {
          onResult(true, `✓ Heard: “${heard}” — Great pronunciation!`);
        } else {
          onResult(false, `Heard “${heard || "..."}” — try again closer to the mic, or tap ✓ Practiced Aloud.`);
        }
      };
      speechRec.onerror = () => {
        onResult(false, "Mic permission unavailable — tap “✓ Practiced Aloud” after speaking aloud!");
      };
      speechRec.start();
    } catch {
      onResult(false, "Mic busy — tap “✓ Practiced Aloud” after speaking aloud!");
    }
  }

  function showFeedback(msg) {
    const el = root.querySelector("[data-exam-feedback]");
    if (el) el.textContent = msg;
    if (msg) showToast(msg, "warning", 2800);
  }

  function render() {
    if (mode === "verify") {
      renderVerify();
      return;
    }
    const profile = getProfile();
    const registration = profile.examRegistration || null;
    if (!registration) {
      renderRegistration(profile);
      return;
    }
    const level = currentLevel();
    if (mode === "lesson") renderLesson(level);
    else if (mode === "practice") renderPractice(level);
    else if (mode === "exam") renderExam(level);
    else renderHub(profile, registration);
  }

  // Anti-cheat proctoring guards during active graded exams
  ["copy", "cut", "paste", "contextmenu"].forEach(evtName => {
    root.addEventListener(evtName, event => {
      if (mode !== "exam") return;
      event.preventDefault();
      showToast("🛡️ Copy/paste and right-click are locked during proctored exams.", "warning", 2400);
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (mode !== "exam" || !examSession || !document.hidden) return;
    examSession.tabSwitches = (examSession.tabSwitches || 0) + 1;
    const pill = root.querySelector("#exam-integrity-pill");
    if (pill) {
      pill.textContent = `⚠ Tab leaves: ${examSession.tabSwitches}/3`;
      pill.classList.remove("is-clean");
      pill.classList.add("is-flagged");
    }
    if (examSession.tabSwitches >= 3) {
      showToast("🛡️ 3 tab switches detected — auto-submitting proctored exam.", "error", 4000);
      saveExamResult(currentLevel());
    } else {
      showToast(`⚠ Integrity warning (${examSession.tabSwitches}/3): Leaving the exam tab flags your certificate. 3 leaves auto-submits.`, "warning", 3800);
    }
  });

  // Unified Delegated Event Listeners (zero leaked listeners, every button wired!)
  root.addEventListener("submit", event => {
    const verifyForm = event.target.closest("[data-verify-lookup-form]");
    if (verifyForm) {
      event.preventDefault();
      const serial = String(verifyForm.elements.serial?.value || "").trim().toUpperCase();
      if (!serial) return;
      history.replaceState(null, "", `#verify=${encodeURIComponent(serial)}`);
      loadVerification(serial);
      return;
    }
    const form = event.target.closest("[data-exam-register]");
    if (!form) return;
    event.preventDefault();
    const candidateName = String(form.elements.candidate.value || "").trim().slice(0, 32);
    if (candidateName.length < 2) {
      showFeedback("Enter a name with at least 2 characters.");
      return;
    }
    updateProfile({
      name: candidateName.slice(0, 18),
      examRegistration: {
        candidateName,
        level: "A1",
        registeredAt: new Date().toISOString(),
        registrationId: `WM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      },
    });
    showToast(`✓ Registered ${candidateName}! Start Step 0 (Study Lesson) or Step 1 (Listening) below.`, "success", 3000);
    render();
  });

  root.addEventListener("input", event => {
    const writeField = event.target.closest("[data-practice-write-input]");
    if (writeField) {
      const ti = Number(writeField.dataset.practiceWriteInput) || 0;
      const level = currentLevel();
      const tasks = Array.isArray(level.practice.write.tasks)
        ? level.practice.write.tasks
        : [{ keywords: level.practice.write.keywords, expected: level.practice.write.expected }];
      if (!Array.isArray(practiceState.writeInputs)) {
        practiceState.writeInputs = tasks.map(() => "");
      }
      practiceState.writeInputs[ti] = writeField.value;
      const card = writeField.closest(".hanzi-build-card");
      const task = tasks[ti];
      const matchOk = task ? task.keywords.every(kw => writeField.value.includes(kw)) : false;
      if (card) card.classList.toggle("is-done", matchOk);
      const allOk = tasks.every((t, idx) => t.keywords.every(kw => (practiceState.writeInputs[idx] || "").includes(kw)));
      const completeBtn = root.querySelector("[data-complete-skill]");
      if (completeBtn) {
        completeBtn.disabled = !allOk && !Boolean(levelPracticeMap(level.id).write);
        if (allOk) completeBtn.textContent = `✓ Finish Practice & Unlock ${level.id} Exam!`;
      }
      return;
    }
    const examWrite = event.target.closest("[data-writing-answer]");
    if (examWrite) {
      const idx = Number(examWrite.dataset.writingAnswer);
      examAnswers[2][idx] = examWrite.value;
      const level = currentLevel();
      const minC = level.exam.write[idx]?.minChars || 4;
      const hc = countHanzi(examWrite.value);
      const badge = root.querySelector(`[data-hanzi-count="${idx}"]`);
      if (badge) {
        badge.textContent = `${hc} / ${minC}+ Hanzi`;
        badge.classList.toggle("is-ok", hc >= minC);
      }
      return;
    }
    const speakTyped = event.target.closest("[data-speaking-typed]");
    if (speakTyped && examSession) {
      const idx = Number(speakTyped.dataset.speakingTyped);
      const val = speakTyped.value.trim();
      const item = currentLevel().exam.speak[idx];
      const score = val ? gradeChineseResponse(val, item?.keywords || [], 4) : null;
      examSession.speakRecords[idx] = { transcript: val, score, method: "typed" };
      const st = root.querySelector(`[data-exam-mic-status="${idx}"]`);
      if (st) {
        st.textContent = val ? `Recorded Chinese answer · Score: ${score}%` : "Tap the mic button above or type the Chinese sentence you spoke.";
        st.classList.toggle("is-ok", Number(score) >= 60);
      }
    }
  });

  root.addEventListener("change", event => {
    const pyToggle = event.target.closest("[data-toggle-pinyin]");
    if (pyToggle) {
      practiceState.showPinyin = pyToggle.checked;
      render();
      return;
    }
    const speakSelect = event.target.closest("[data-speaking-self]");
    if (speakSelect) {
      examAnswers[3][Number(speakSelect.dataset.speakingSelf)] = speakSelect.value === "" ? undefined : Number(speakSelect.value);
    }
  });

  root.addEventListener("click", event => {
    // Public Employer Verification lookup & controls
    if (event.target.closest("[data-open-verify-lookup]")) {
      history.replaceState(null, "", "#verify=");
      const crumb = document.querySelector("#crumb-current");
      if (crumb) crumb.textContent = "VERIFY";
      loadVerification("");
      return;
    }
    if (event.target.closest("[data-verify-back-hub]")) {
      mode = "hub";
      history.replaceState(null, "", "#exam");
      const crumb = document.querySelector("#crumb-current");
      if (crumb) crumb.textContent = "EXAM";
      render();
      return;
    }
    const vCopy = event.target.closest("[data-verify-copy]");
    if (vCopy) {
      const url = verificationUrlFor(vCopy.dataset.verifyCopy);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showToast("🔗 Employer verification link copied!", "success", 3000);
        }).catch(() => showToast(`🔗 Verify URL: ${url}`, "info", 4200));
      } else {
        showToast(`🔗 Verify URL: ${url}`, "info", 4200);
      }
      return;
    }

    // Open Player Profile button (fixed!)
    if (event.target.closest("[data-exam-profile]")) {
      const profileBtn = document.querySelector("[data-profile-open]");
      if (profileBtn) profileBtn.click();
      return;
    }

    // Native Mandarin Audio playback (reliable speakMandarin!)
    const speakBtn = event.target.closest("[data-speak-text]");
    if (speakBtn) {
      speakMandarin(speakBtn.dataset.speakText, Number(speakBtn.dataset.speakRate) || 0.9);
      return;
    }

    // Level selector
    const lvlBtn = event.target.closest("[data-select-level]");
    if (lvlBtn) {
      selectedLevelId = lvlBtn.dataset.selectLevel;
      checkoutMessage = "";
      mode = "hub";
      render();
      return;
    }

    // Purchase / Checkout buttons
    const buyBtn = event.target.closest("[data-buy-key]");
    if (buyBtn) {
      startCheckout(buyBtn.dataset.buyKey, buyBtn.dataset.buyLabel, buyBtn.dataset.buyPrice);
      return;
    }
    const ownerBtn = event.target.closest("[data-owner-unlock]");
    if (ownerBtn) {
      unlockLocalOwnerPreview(ownerBtn.dataset.ownerUnlock, ownerBtn.dataset.ownerLabel);
      return;
    }
    if (event.target.closest("[data-owner-sample-diploma]") && isLocalPreviewHost()) {
      const level = currentLevel();
      const profile = getProfile();
      const key = level.certProductKey || level.packProductKey;
      const sampleId = `WM-ZH-${level.id}-DEMO1`;
      const existing = (profile.examHistory || []).find(a => a.id === sampleId);
      const sampleAttempt = existing || {
        id: sampleId,
        candidateName: profile.examRegistration?.candidateName || profile.name || "Worldmates Scholar",
        level: level.id,
        hskApprox: level.hsk,
        questionCount: examQuestionTotal(level),
        durationSec: 480,
        tabSwitches: 0,
        integrityVerified: true,
        scores: { Listening: 190, Reading: 185, Writing: 178, Speaking: 182 },
        total: 735,
        passed: true,
        date: today(),
        completedAt: new Date().toISOString(),
      };
      const prevProg = profile.examPracticeProgress || {};
      updateProfile({
        examPurchases: [...new Set([...(profile.examPurchases || []), key])],
        examPracticeProgress: { ...prevProg, [level.id]: { lessonDone: true, listen: true, read: true, speak: true, write: true } },
        examHistory: existing ? profile.examHistory : [...(profile.examHistory || []), sampleAttempt].slice(-100),
      });
      render();
      showToast(`🧪 Localhost sample ${level.id} Diploma ready (${sampleId})!`, "success", 2800);
      showCertificateModal(sampleId);
      return;
    }

    // Step 0 Study Lesson interactions
    const startLessonBtn = event.target.closest("[data-start-lesson]");
    if (startLessonBtn && !startLessonBtn.disabled) {
      lessonTab = "vocab";
      mode = "lesson";
      render();
      root.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const lessonTabBtn = event.target.closest("[data-lesson-tab]");
    if (lessonTabBtn) {
      lessonTab = lessonTabBtn.dataset.lessonTab;
      render();
      return;
    }
    const toggleVocabBtn = event.target.closest("[data-toggle-vocab]");
    if (toggleVocabBtn) {
      const k = toggleVocabBtn.dataset.toggleVocab;
      if (studiedVocabKeys.has(k)) studiedVocabKeys.delete(k);
      else studiedVocabKeys.add(k);
      render();
      return;
    }
    if (event.target.closest("[data-complete-lesson]")) {
      const level = currentLevel();
      markLessonComplete(level.id);
      activeSkill = "listen";
      practiceState = { answers: {}, showPinyin: true, spokenDone: {}, writeInputs: [], traced: false };
      mode = "practice";
      render();
      root.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    // Start Practice skill
    const practiceBtn = event.target.closest("[data-start-practice]");
    if (practiceBtn && !practiceBtn.disabled) {
      activeSkill = practiceBtn.dataset.startPractice;
      practiceState = { answers: {}, showPinyin: true, spokenDone: {}, writeInputs: [], traced: false };
      mode = "practice";
      render();
      return;
    }

    // Practice interactions
    const pChoice = event.target.closest("[data-practice-choice]");
    if (pChoice) {
      practiceState.answers[pChoice.dataset.practiceChoice] = Number(pChoice.dataset.choiceVal);
      render();
      return;
    }
    const micBtn = event.target.closest("[data-mic-speak]");
    if (micBtn) {
      const idx = Number(micBtn.dataset.micSpeak);
      runMicRecognition(micBtn.dataset.micTarget, (ok, msg) => {
        practiceState.spokenDone[idx] = { ok: ok || Boolean(practiceState.spokenDone[idx]?.ok), msg };
        const st = root.querySelector(`[data-mic-status="${idx}"]`);
        if (st) { st.textContent = msg; st.classList.toggle("is-ok", ok); }
        if (ok) render();
      });
      return;
    }
    const manualSpeak = event.target.closest("[data-manual-speak]");
    if (manualSpeak) {
      const idx = Number(manualSpeak.dataset.manualSpeak);
      practiceState.spokenDone[idx] = { ok: true, msg: "✓ Marked as practiced aloud!" };
      render();
      return;
    }
    const addTile = event.target.closest("[data-add-tile]");
    if (addTile) {
      const ti = Number(addTile.dataset.taskIdx) || 0;
      const level = currentLevel();
      const tasks = Array.isArray(level.practice.write.tasks) ? level.practice.write.tasks : [level.practice.write];
      if (!Array.isArray(practiceState.writeInputs)) practiceState.writeInputs = tasks.map(() => "");
      practiceState.writeInputs[ti] = (practiceState.writeInputs[ti] || "") + addTile.dataset.addTile;
      render();
      return;
    }
    const clearTilesBtn = event.target.closest("[data-clear-tiles]");
    if (clearTilesBtn) {
      const ti = Number(clearTilesBtn.dataset.clearTiles) || 0;
      if (Array.isArray(practiceState.writeInputs)) practiceState.writeInputs[ti] = "";
      render();
      return;
    }
    if (event.target.closest("[data-clear-pad]")) {
      const canvas = root.querySelector("#hanzi-draw-canvas");
      if (canvas) canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const completeSkill = event.target.closest("[data-complete-skill]");
    if (completeSkill && !completeSkill.disabled) {
      const level = currentLevel();
      markSkillComplete(level.id, activeSkill);
      const nextIdx = SKILL_KEYS.indexOf(activeSkill) + 1;
      if (nextIdx < SKILL_KEYS.length) {
        activeSkill = SKILL_KEYS[nextIdx];
        practiceState = { answers: {}, showPinyin: true, spokenDone: {}, writeInputs: [], traced: false };
      } else {
        mode = "hub";
      }
      render();
      return;
    }
    if (event.target.closest("[data-back-hub]")) {
      speechRec?.abort?.();
      mode = "hub";
      render();
      return;
    }

    // Start / Exit Exam (real timed proctored HSK session!)
    const startExamBtn = event.target.closest("[data-start-exam]");
    if (startExamBtn && !startExamBtn.disabled) {
      const level = currentLevel();
      const remCooldown = retakeCooldownRemainingMs(level.id);
      if (remCooldown > 0) {
        showToast(`⏳ Retake unlocks in ${formatCooldown(remCooldown)} (24h cool-down).`, "warning", 3200);
        return;
      }
      startExamSession(level);
      render();
      showToast(`🛡️ ${level.id} Proctored Exam started (${examQuestionTotal(level)} Qs · ${level.durationMinutes} min). Stay on this tab for a Verified Integrity seal!`, "info", 3400);
      return;
    }
    if (event.target.closest("[data-exam-cancel]")) {
      speechRec?.abort?.();
      stopExamTimer();
      examSession = null;
      mode = "hub";
      render();
      showToast("Exited exam without saving.", "info", 2000);
      return;
    }

    // Listening exam 2-play HSK audio button
    const listenPlayBtn = event.target.closest("[data-exam-listen-play]");
    if (listenPlayBtn && examSession) {
      const idx = Number(listenPlayBtn.dataset.examListenPlay);
      const left = examSession.listenPlaysLeft[idx] ?? 0;
      if (left <= 0) return;
      examSession.listenPlaysLeft[idx] = left - 1;
      const item = examSession.listenItems[idx];
      if (item?.zh) speakMandarin(item.zh, 0.92);
      const nextLeft = examSession.listenPlaysLeft[idx];
      listenPlayBtn.textContent = nextLeft > 0 ? `🔊 Play Audio (${nextLeft} left)` : "✓ Played (2/2)";
      if (nextLeft <= 0) {
        listenPlayBtn.disabled = true;
        listenPlayBtn.classList.add("is-used");
      }
      return;
    }

    // Exam answers & real zh-CN Mic Speaking check
    const examAns = event.target.closest("[data-exam-answer]");
    if (examAns) {
      const qIdx = Number(examAns.dataset.question);
      examAnswers[examSection][qIdx] = Number(examAns.dataset.answer);
      examAns.closest(".exam-question").querySelectorAll("[data-exam-answer]").forEach(btn => btn.classList.toggle("chosen", btn === examAns));
      return;
    }
    const examMic = event.target.closest("[data-exam-mic]");
    if (examMic && examSession) {
      const idx = Number(examMic.dataset.examMic);
      const item = currentLevel().exam.speak[idx];
      const st = root.querySelector(`[data-exam-mic-status="${idx}"]`);
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        const msg = "Browser speech recognition unavailable here — speak aloud and type your Mandarin answer in the box below.";
        if (st) st.textContent = msg;
        showToast(msg, "info", 3200);
        return;
      }
      try {
        speechRec?.abort?.();
        speechRec = new SR();
        speechRec.lang = "zh-CN";
        speechRec.interimResults = false;
        speechRec.maxAlternatives = 1;
        if (st) st.textContent = "🎙️ Listening in Mandarin (zh-CN)… speak clearly now!";
        speechRec.onresult = ev => {
          const heard = ev.results?.[0]?.[0]?.transcript || "";
          const score = gradeChineseResponse(heard, item?.keywords || [], 4);
          examSession.speakRecords[idx] = { transcript: heard, score, method: "mic" };
          render();
          showToast(`🎙️ Heard “${heard}” · Graded ${score}%`, score >= 60 ? "success" : "warning", 3000);
        };
        speechRec.onerror = () => {
          const msg = "Mic permission unavailable — speak aloud and type your Chinese answer in the box below.";
          if (st) st.textContent = msg;
          showToast(msg, "warning", 3000);
        };
        speechRec.start();
      } catch {
        const msg = "Mic busy — speak aloud and type your Chinese answer below.";
        if (st) st.textContent = msg;
      }
      return;
    }

    // Exam next section / submit
    if (event.target.closest("[data-exam-next]")) {
      const level = currentLevel();
      if (examSection === 0 && examAnswers[0].filter(v => v !== undefined).length < examSession.listenItems.length) {
        const rem = examSession.listenItems.length - examAnswers[0].filter(v => v !== undefined).length;
        return showFeedback(`Answer all listening questions before continuing (${rem} remaining).`);
      }
      if (examSection === 1 && examAnswers[1].filter(v => v !== undefined).length < examSession.readItems.length) {
        const rem = examSession.readItems.length - examAnswers[1].filter(v => v !== undefined).length;
        return showFeedback(`Answer all reading questions before continuing (${rem} remaining).`);
      }
      if (examSection === 2) {
        examAnswers[2] = [...root.querySelectorAll("[data-writing-answer]")].map(f => f.value.trim());
        const missing = examAnswers[2].findIndex(v => countHanzi(v) === 0);
        if (missing !== -1) return showFeedback(`Writing Q${missing + 1} needs a Chinese (汉字) response before continuing.`);
      }
      if (examSection < 3) {
        examSection++;
        render();
        root.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      // Validate every speaking prompt has either mic transcript or typed spoken Chinese
      const missingSpeak = examSession.speakRecords.findIndex(r => !r?.transcript || countHanzi(r.transcript) === 0);
      if (missingSpeak !== -1) {
        return showFeedback(`Complete Speaking Q${missingSpeak + 1} using the mic (or type your spoken Chinese answer) before submitting.`);
      }
      saveExamResult(level);
      return;
    }

    // View certificate modal
    const certBtn = event.target.closest("[data-exam-certificate]");
    if (certBtn) {
      showCertificateModal(certBtn.dataset.examCertificate);
    }
  });

  window.addEventListener("worldmates:open-verify", e => {
    loadVerification(e.detail?.serialId ?? "");
  });
  window.addEventListener("worldmates:open-exam-hub", () => {
    if (mode === "verify") {
      mode = "hub";
      render();
    }
  });

  render();
  syncCloudEntitlements();
  window.addEventListener("worldmates:entitlements-refresh", () => syncCloudEntitlements());
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#exam" && mode === "exam") {
      stopExamTimer();
      speechRec?.abort?.();
      examSession = null;
      mode = "hub";
    }
  });
  supabaseClient?.auth.onAuthStateChange(() => { cloudEntitlements = new Set(); syncCloudEntitlements(); });
}

export function mountVerifyCertificate(root, serialId) {
  if (!root) return;
  mountExamCenter(root);
  window.dispatchEvent(new CustomEvent("worldmates:open-verify", { detail: { serialId } }));
}
