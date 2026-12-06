import vocabulary from "./data/hsk1-vocabulary.json";

const STORAGE_KEY = "little-lantern-player-v1";
const DEFAULTS = { name: "Little learner", color: "#3d7784", country: "", preferredLanguage: "English", bio: "", interests: [], appearance: { characterId: "boy-base", outfitId: "cloud-campus", topId: "none", bottomId: "none", shoesId: "none", hairColor: "midnight", skinTone: "warm", eyeColor: "ocean", accessoryId: "none", backGearId: "none", customTop: null }, savedFits: [], customShirts: [], dailyChest: { streak: 0, lastClaimDate: null }, npcFriends: {}, apartmentDecor: { wallTheme: "cream", owned: ["neon-shanghai", "plush-rug", "lantern-cluster"], placed: ["neon-shanghai", "plush-rug", "lantern-cluster"] }, pet: { activeId: "baby-panda", owned: ["baby-panda"], bondXp: 0, treats: 3 }, bobaRushBest: 0, voiceTotalSpoken: 0, onboardingComplete: false, worldTutorialComplete: false, xp: 0, coins: 0, lessons: 0, studyStreak: 0, currentStudyStreak: 0, bestStudyStreak: 0, lastStudyDate: null, restDayCredits: 1, restDayUsedWeek: null, restDayDate: null, streakRewards: [], achievements: [], wordCollection: [], dailyQuest: { date: null, studiedWords: [], orderComplete: false, claimed: false }, shanghaiQuest: { skybridge: false, npc: false, apartment: false, completed: false }, dailyFortune: null, apartmentLease: null, bobaMasterScore: 0, luckyWheelLastDate: null, npcRewards: {}, weeklyClaimed: null, classroomEnrollment: null, classroomLessonComplete: false, classroomExamHistory: [], examRegistration: null, examHistory: [], examPracticeProgress: {}, examPurchases: [], ownedItems: [], firstSchoolDayStep: 0, firstSchoolDayComplete: false, wordHuntFound: [], timedFoodBest: 0, timedFoodRewardDate: null, timedFoodLastScore: null };
const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const weekKey = value => { const date = new Date(`${value}T12:00:00`); if (Number.isNaN(date.getTime())) return ""; date.setDate(date.getDate() - ((date.getDay() + 6) % 7)); return localDate(date); };
const DAILY_FOOD_WORDS = new Set(["包子", "茶", "鸡蛋", "米饭", "苹果"]);

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  const saved = parsed && typeof parsed === "object" ? parsed : {};
  const appearance = { ...DEFAULTS.appearance, ...(saved.appearance || {}) };
  const lastStudy = saved.lastStudyDate ? new Date(`${saved.lastStudyDate}T12:00:00`) : null;
  const daysSinceStudy = lastStudy ? Math.floor((new Date(`${localDate()}T12:00:00`) - lastStudy) / 86400000) : Infinity;
  const currentStudyStreak = Number.isFinite(saved.currentStudyStreak) ? saved.currentStudyStreak : daysSinceStudy <= 1 && saved.lastStudyDate ? 1 : 0;
  const examHistory = Array.isArray(saved.classroomExamHistory) ? saved.classroomExamHistory : [];
  const legacyStage = examHistory.some(exam => exam.passed) ? 4 : saved.classroomLessonComplete ? 3 : saved.classroomEnrollment ? 2 : 0;
  return { ...DEFAULTS, ...saved, appearance, currentStudyStreak, shanghaiQuest: { ...DEFAULTS.shanghaiQuest, ...(saved.shanghaiQuest || {}) }, dailyChest: { ...DEFAULTS.dailyChest, ...(saved.dailyChest || {}) }, npcFriends: saved.npcFriends && typeof saved.npcFriends === "object" ? saved.npcFriends : {}, apartmentDecor: { ...DEFAULTS.apartmentDecor, ...(saved.apartmentDecor || {}), owned: Array.isArray(saved.apartmentDecor?.owned) ? saved.apartmentDecor.owned : DEFAULTS.apartmentDecor.owned, placed: Array.isArray(saved.apartmentDecor?.placed) ? saved.apartmentDecor.placed : DEFAULTS.apartmentDecor.placed }, pet: { ...DEFAULTS.pet, ...(saved.pet || {}), owned: Array.isArray(saved.pet?.owned) ? saved.pet.owned : DEFAULTS.pet.owned }, bobaRushBest: Number(saved.bobaRushBest) || 0, voiceTotalSpoken: Number(saved.voiceTotalSpoken) || 0, dailyFortune: saved.dailyFortune && typeof saved.dailyFortune === "object" ? saved.dailyFortune : null, apartmentLease: saved.apartmentLease && typeof saved.apartmentLease === "object" ? saved.apartmentLease : null, bobaMasterScore: Number(saved.bobaMasterScore) || 0, luckyWheelLastDate: saved.luckyWheelLastDate || null, examRegistration: saved.examRegistration && typeof saved.examRegistration === "object" ? saved.examRegistration : null, examHistory: Array.isArray(saved.examHistory) ? saved.examHistory.slice(0, 100) : [], examPracticeProgress: saved.examPracticeProgress && typeof saved.examPracticeProgress === "object" ? saved.examPracticeProgress : {}, examPurchases: Array.isArray(saved.examPurchases) ? saved.examPurchases : [], ownedItems: Array.isArray(saved.ownedItems) ? saved.ownedItems : [], savedFits: Array.isArray(saved.savedFits) ? saved.savedFits.slice(0, 12) : [], customShirts: Array.isArray(saved.customShirts) ? saved.customShirts.slice(0, 16) : [], classroomEnrollment: saved.classroomEnrollment && typeof saved.classroomEnrollment === "object" ? saved.classroomEnrollment : null, classroomLessonComplete: Boolean(saved.classroomLessonComplete), classroomExamHistory: examHistory, firstSchoolDayStep: saved.firstSchoolDayComplete ? 5 : Number.isInteger(saved.firstSchoolDayStep) ? Math.max(0, Math.min(5, saved.firstSchoolDayStep)) : legacyStage, firstSchoolDayComplete: Boolean(saved.firstSchoolDayComplete), wordHuntFound: Array.isArray(saved.wordHuntFound) ? saved.wordHuntFound : [], timedFoodBest: Number(saved.timedFoodBest) || 0, interests: Array.isArray(saved.interests) ? saved.interests : [], wordCollection: Array.isArray(saved.wordCollection) ? saved.wordCollection : [], streakRewards: Array.isArray(saved.streakRewards) ? saved.streakRewards : [], dailyQuest: { ...DEFAULTS.dailyQuest, ...(saved.dailyQuest || {}), studiedWords: Array.isArray(saved.dailyQuest?.studiedWords) ? saved.dailyQuest.studiedWords : [] }, npcRewards: saved.npcRewards && typeof saved.npcRewards === "object" ? saved.npcRewards : {} };
  } catch { return { ...DEFAULTS }; }
}

let profile = read();
const levelFor = xp => Math.floor(xp / 100) + 1;
const titleFor = level => level >= 5 ? "Lantern guide" : level >= 3 ? "Curious explorer" : "Curious beginner";

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); }
  catch { /* Keep the in-memory profile usable when storage is disabled. */ }
  render();
  window.dispatchEvent(new CustomEvent("lantern:profile", { detail: getProfile() }));
}

function render() {
  const level = levelFor(profile.xp);
  const xpInLevel = (profile.xp || 0) % 100;
  document.querySelectorAll("[data-player-name]").forEach(el => { el.textContent = profile.name; });
  document.querySelectorAll("[data-player-level]").forEach(el => { el.textContent = level; });
  document.querySelectorAll("[data-player-title]").forEach(el => { el.textContent = titleFor(level); });
  document.querySelectorAll("[data-profile-xp]").forEach(el => { el.textContent = profile.xp; });
  document.querySelectorAll("[data-profile-coins]").forEach(el => { el.textContent = profile.coins; });
  document.querySelectorAll("[data-profile-lessons]").forEach(el => { el.textContent = profile.lessons; });
  document.querySelectorAll("[data-xp-progress-fill]").forEach(el => { el.style.width = `${xpInLevel}%`; });
  document.querySelectorAll("[data-xp-progress-label]").forEach(el => { el.textContent = `${xpInLevel}/100`; });
  const trophyGrid = document.querySelector("#profile-trophy-grid");
  if (trophyGrid) {
    const trophies = [
      { icon: "🌱", name: "First Word",      ok: profile.achievements.includes("first-answer") || (profile.wordCollection?.length || 0) > 0 },
      { icon: "🍜", name: "Boba Master",     ok: (profile.bobaRushBest || 0) >= 200 || profile.achievements.includes("boba-master") },
      { icon: "🎤", name: "Voice Speaker",   ok: (profile.voiceTotalSpoken || 0) >= 1 },
      { icon: "🛋️", name: "Loft Designer",   ok: (profile.apartmentDecor?.placed?.length || 0) >= 4 },
      { icon: "🐼", name: "Pet Bestie",      ok: (profile.pet?.bondXp || 0) >= 15 },
      { icon: "🎧", name: "Shanghai DJ",     ok: profile.achievements.includes("shanghai-dj") || (profile.ownedItems || []).some(k => String(k).startsWith("track:")) },
      { icon: "🛍️", name: "Fashionista",     ok: profile.achievements.includes("fashion-buyer") || (profile.ownedItems || []).some(k => !String(k).startsWith("track:")) },
      { icon: "🔥", name: "Study Streak",    ok: (profile.studyStreak || 0) >= 3 || (profile.dailyChest?.streak || 0) >= 2 },
    ];
    trophyGrid.innerHTML = trophies.map(t => `<div class="trophy-badge ${t.ok ? "is-unlocked" : ""}"><span>${t.icon}</span><b>${t.name}</b><small>${t.ok ? "Unlocked ✓" : "Locked"}</small></div>`).join("");
  }
  const streakTier = profile.studyStreak >= 500 ? "diamond" : profile.studyStreak >= 300 ? "ruby" : "gold";
  document.querySelectorAll("[data-study-streak]").forEach(el => {
    el.textContent = profile.studyStreak;
    el.dataset.streakTier = streakTier;
    el.setAttribute("aria-label", `${profile.studyStreak} study day${profile.studyStreak === 1 ? "" : "s"}`);
  });
  document.querySelectorAll("[data-avatar-initial]").forEach(el => { el.textContent = [...profile.name][0] || "小"; el.style.backgroundColor = profile.color; });
  document.querySelectorAll(".top-avatar,.avatar").forEach(el => { el.textContent = [...profile.name][0] || "小"; el.style.backgroundColor = `${profile.color}33`; });
  document.querySelectorAll("[data-avatar-color]").forEach(el => el.classList.toggle("selected", el.dataset.avatarColor === profile.color));
  document.querySelectorAll(".preview-avatar").forEach(el => { el.textContent = [...profile.name][0] || "小"; el.style.backgroundColor = profile.color; });
  const input = document.querySelector("#player-name-input");
  if (input && !input.dataset.edited) input.value = profile.name;
  const badge = document.querySelector("[data-first-achievement]");
  if (badge && profile.achievements.includes("first-answer")) badge.textContent = "You answered your first Chinese school question. Lovely work!";
  document.querySelectorAll("[data-food-cosmetic]").forEach(el => { el.hidden = !profile.achievements.includes("food-street-pin"); });
  const mission = profile.firstSchoolDayComplete ? { progress: "5/5", title: "First School Day complete!", detail: "School Star badge saved · +35 XP · +20 coins", action: "Replay the class", step: "class" } : [
    { progress: "0/5", title: "Walk to Chinese School", detail: "Follow the road and enter through the school door.", action: "Find the school", step: "school" },
    { progress: "1/5", title: "Register for Chinese class", detail: "Teacher Lin will prepare your first lesson.", action: "Open the classroom", step: "class" },
    { progress: "2/5", title: "Study your 8-word list", detail: "Listen to the words, then finish the lesson.", action: "Continue class", step: "class" },
    { progress: "3/5", title: "Pass your class exam", detail: "Get at least 70% to move on to lunch.", action: "Take the exam", step: "class" },
    { progress: "4/5", title: "Order lunch in Chinese", detail: "Visit Shanghai Restaurant and order a meal.", action: "Find the restaurant", step: "restaurant" }
  ][profile.firstSchoolDayStep] || { progress: "0/5", title: "Walk to Chinese School", detail: "Follow the road and enter through the school door.", action: "Find the school", step: "school" };
  document.querySelectorAll("[data-first-day-progress]").forEach(el => { el.textContent = mission.progress; });
  document.querySelectorAll("[data-first-day-title]").forEach(el => { el.textContent = mission.title; });
  document.querySelectorAll("[data-first-day-detail]").forEach(el => { el.textContent = mission.detail; });
  document.querySelectorAll("[data-first-day-reward]").forEach(el => { el.textContent = profile.firstSchoolDayComplete ? "Reward collected · Campus Library open" : "Finish for +35 XP · +20 coins · Campus Library"; });
  document.querySelectorAll("[data-first-day-action]").forEach(el => { el.textContent = mission.action; el.dataset.firstDayAction = mission.step; });
  document.querySelectorAll("[data-first-day-card]").forEach(el => el.classList.toggle("is-complete", profile.firstSchoolDayComplete));
}

export function getProfile() { return { ...profile, level: levelFor(profile.xp), title: titleFor(levelFor(profile.xp)) }; }

export function rewardStudyAnswer(correct) {
  const today = localDate();
  if (profile.lastStudyDate !== today) {
    let current = Number(profile.currentStudyStreak) || 0;
    if (!profile.lastStudyDate) current = 0;
    else {
      const last = new Date(`${profile.lastStudyDate}T12:00:00`);
      const todayDate = new Date(`${today}T12:00:00`);
      const gap = Math.round((todayDate - last) / 86400000);
      const protectedMiss = gap === 2 && profile.restDayDate === localDate(new Date(last.getTime() + 86400000));
      current = gap === 1 || protectedMiss ? current : 0;
    }
    profile.currentStudyStreak = current + 1;
    profile.bestStudyStreak = Math.max(Number(profile.bestStudyStreak) || 0, profile.currentStudyStreak);
    profile.studyStreak = (Number(profile.studyStreak) || 0) + 1;
    profile.lastStudyDate = today;
    profile.restDayDate = null;
    if (profile.studyStreak % 7 === 0) profile.restDayCredits = Math.min(3, (Number(profile.restDayCredits) || 0) + 1);
  }
  profile.xp += correct ? 10 : 3;
  if (correct) profile.coins += 2;
  profile.lessons += 1;
  if (!profile.achievements.includes("first-answer")) profile.achievements.push("first-answer");
  const rewardMilestones = { 3: [10, 3], 7: [25, 8], 14: [50, 15], 30: [100, 30] };
  const rewardMilestone = rewardMilestones[profile.currentStudyStreak];
  if (rewardMilestone && !profile.streakRewards.includes(profile.currentStudyStreak)) {
    profile.streakRewards.push(profile.currentStudyStreak);
    profile.xp += rewardMilestone[0];
    profile.coins += rewardMilestone[1];
  }
  save();
}

export function useRestDay() {
  const today = localDate();
  const currentWeek = weekKey(today);
  if (profile.lastStudyDate === today) return { ok: false, message: "You already studied today; save your rest day for another day." };
  if ((Number(profile.restDayCredits) || 0) < 1) return { ok: false, message: "You are out of rest-day credits. Earn one for every 7 study days." };
  if (profile.restDayUsedWeek === currentWeek) return { ok: false, message: "You have already used this week’s rest day." };
  profile.restDayCredits -= 1;
  profile.restDayUsedWeek = currentWeek;
  profile.restDayDate = today;
  save();
  return { ok: true, message: "Rest day saved. Your current study run is protected for tomorrow." };
}

export function recordDailyFoodWord(hanzi) {
  const today = localDate();
  const quest = profile.dailyQuest?.date === today ? { ...profile.dailyQuest } : { date: today, studiedWords: [], orderComplete: false, claimed: false };
  if (!DAILY_FOOD_WORDS.has(hanzi) || quest.studiedWords.includes(hanzi) || !vocabulary.words.some(word => word.hanzi === hanzi)) return false;
  quest.studiedWords = [...quest.studiedWords, hanzi].slice(0, 5);
  profile.dailyQuest = quest;
  save();
  return true;
}

export function completeDailyFoodOrder() {
  const today = localDate();
  const quest = profile.dailyQuest?.date === today ? { ...profile.dailyQuest } : null;
  if (!quest || quest.studiedWords.length < 5 || quest.orderComplete) return false;
  quest.orderComplete = true;
  quest.claimed = true;
  profile.dailyQuest = quest;
  profile.xp += 45;
  profile.coins += 18;
  if (!profile.achievements.includes("food-street-pin")) profile.achievements.push("food-street-pin");
  if (!profile.achievements.includes("daily-food-quest")) profile.achievements.push("daily-food-quest");
  save();
  return true;
}

export function addLearnedWord(word) {
  if (!word?.hanzi || profile.wordCollection.some(item => item.hanzi === word.hanzi)) return false;
  const savedWord = { hanzi: word.hanzi, pinyin: word.pinyin || "", meaning: word.meaning || "", learnedAt: localDate() };
  const wordCollection = [...profile.wordCollection, savedWord];
  const currentWeek = weekKey(savedWord.learnedAt);
  const weeklyCount = wordCollection.filter(item => weekKey(item.learnedAt) === currentWeek).length;
  const achievements = [...profile.achievements];
  if (wordCollection.length >= 5 && !achievements.includes("garden-unlocked")) achievements.push("garden-unlocked");
  if (wordCollection.length >= 10 && !achievements.includes("pavilion-unlocked")) achievements.push("pavilion-unlocked");
  const weeklyReward = weeklyCount >= 10 && profile.weeklyClaimed !== currentWeek;
  if (weeklyReward && !achievements.includes("weekly-word-goal")) achievements.push("weekly-word-goal");
  updateProfile({ wordCollection, achievements, weeklyClaimed: weeklyReward ? currentWeek : profile.weeklyClaimed, xp: profile.xp + (weeklyReward ? 30 : 0), coins: profile.coins + (weeklyReward ? 8 : 0) });
  return true;
}

export function rewardWorldVisit(location) {
  const key = `visit:${location}`;
  if (profile.achievements.includes(key)) return false;
  profile.achievements.push(key);
  profile.xp += 5;
  profile.coins += 1;
  save();
  return true;
}

export function rewardShanghaiQuest(step) {
  if (!profile.shanghaiQuest) {
    profile.shanghaiQuest = { skybridge: false, npc: false, apartment: false, completed: false };
  }
  if (profile.shanghaiQuest[step]) return null;

  let xpReward = 15;
  let coinsReward = 0;
  if (step === "apartment") {
    xpReward = 30;
    coinsReward = 20;
  }

  profile.shanghaiQuest[step] = true;
  profile.xp += xpReward;
  profile.coins += coinsReward;

  const allDone = profile.shanghaiQuest.skybridge && profile.shanghaiQuest.npc && profile.shanghaiQuest.apartment;
  let justCompleted = false;
  if (allDone && !profile.shanghaiQuest.completed) {
    profile.shanghaiQuest.completed = true;
    justCompleted = true;
    if (!profile.achievements.includes("shanghai-explorer")) {
      profile.achievements.push("shanghai-explorer");
    }
  }

  save();
  return { step, xpReward, coinsReward, justCompleted, quest: { ...profile.shanghaiQuest } };
}

export function updateProfile(patch) {
  profile = { ...profile, ...patch };
  save();
}

export function advanceFirstSchoolDay(expectedStep) {
  if (profile.firstSchoolDayComplete || profile.firstSchoolDayStep !== expectedStep) return false;
  profile.firstSchoolDayStep = expectedStep + 1;
  save();
  return true;
}

export function completeFirstSchoolDay() {
  if (profile.firstSchoolDayComplete || profile.firstSchoolDayStep !== 4) return false;
  profile.firstSchoolDayComplete = true;
  profile.firstSchoolDayStep = 5;
  profile.xp += 35;
  profile.coins += 20;
  if (!profile.achievements.includes("first-school-day")) profile.achievements.push("first-school-day");
  save();
  return true;
}

export function replaceProfile(nextProfile = {}) {
  profile = { ...DEFAULTS, ...nextProfile, appearance: { ...DEFAULTS.appearance, ...(nextProfile.appearance || {}) }, dailyFortune: nextProfile.dailyFortune && typeof nextProfile.dailyFortune === "object" ? nextProfile.dailyFortune : null, examRegistration: nextProfile.examRegistration && typeof nextProfile.examRegistration === "object" ? nextProfile.examRegistration : null, examHistory: Array.isArray(nextProfile.examHistory) ? nextProfile.examHistory.slice(0, 100) : [], classroomEnrollment: nextProfile.classroomEnrollment && typeof nextProfile.classroomEnrollment === "object" ? nextProfile.classroomEnrollment : null, classroomLessonComplete: Boolean(nextProfile.classroomLessonComplete), classroomExamHistory: Array.isArray(nextProfile.classroomExamHistory) ? nextProfile.classroomExamHistory : [], wordHuntFound: Array.isArray(nextProfile.wordHuntFound) ? nextProfile.wordHuntFound : [], timedFoodBest: Number(nextProfile.timedFoodBest) || 0, interests: Array.isArray(nextProfile.interests) ? nextProfile.interests : [], wordCollection: Array.isArray(nextProfile.wordCollection) ? nextProfile.wordCollection : [], streakRewards: Array.isArray(nextProfile.streakRewards) ? nextProfile.streakRewards : [], dailyQuest: { ...DEFAULTS.dailyQuest, ...(nextProfile.dailyQuest || {}), studiedWords: Array.isArray(nextProfile.dailyQuest?.studiedWords) ? nextProfile.dailyQuest.studiedWords : [] }, npcRewards: nextProfile.npcRewards && typeof nextProfile.npcRewards === "object" ? nextProfile.npcRewards : {} };
  save();
}

export function resetProfile() { replaceProfile(DEFAULTS); }

export const FORTUNES = [
  { idiom: "一帆风顺", pinyin: "yī fān fēng shùn", meaning: "Smooth sailing in all endeavors", wisdom: "Like a ship catching favorable winds, your day ahead will move smoothly forward.", luckyColor: "Golden Yellow", luckyNumber: 8, advice: "Trust your preparation and move forward with calm confidence." },
  { idiom: "脚踏实地", pinyin: "jiǎo tà shí dì", meaning: "Down to earth; step by step", wisdom: "Great mastery of language and life comes from patient daily practice with grounded feet.", luckyColor: "Jade Green", luckyNumber: 6, advice: "Focus on today's single lesson; consistency builds mountains." },
  { idiom: "熟能生巧", pinyin: "shú néng shēng qiǎo", meaning: "Practice makes perfect", wisdom: "What feels difficult today becomes effortless second nature through cheerful repetition.", luckyColor: "Sky Blue", luckyNumber: 9, advice: "Repeat a new Chinese phrase 3 times aloud today." },
  { idiom: "迎难而上", pinyin: "yíng nán ér shàng", meaning: "Rise to meet challenges with courage", wisdom: "The brightest lanterns shine brightest against dark skies. Face obstacles with a smile.", luckyColor: "Crimson Red", luckyNumber: 7, advice: "Try one practice challenge outside your comfort zone." },
  { idiom: "温故知新", pinyin: "wēn gù zhī xīn", meaning: "Review the past to discover the new", wisdom: "When you revisit words you learned yesterday, unexpected new insights blossom.", luckyColor: "Lotus Pink", luckyNumber: 3, advice: "Review 5 words from your word collection today." },
  { idiom: "海纳百川", pinyin: "hǎi nà bǎi chuān", meaning: "The sea welcomes all rivers; open-mindedness", wisdom: "When you welcome friends from different cultures, your own world grows infinitely vast.", luckyColor: "Deep Ocean", luckyNumber: 2, advice: "Say hello to an international friend or classmate today." },
  { idiom: "饮水思源", pinyin: "yǐn shuǐ sī yuán", meaning: "When drinking water, remember the spring", wisdom: "Gratitude keeps our roots strong and joyful. Appreciate today's quiet blessings.", luckyColor: "Amber Honey", luckyNumber: 5, advice: "Share a sincere “谢谢” (thank you) with someone today." },
  { idiom: "千里之行", pinyin: "qiān lǐ zhī xíng", meaning: "A journey of a thousand miles begins with a single step", wisdom: "Every great traveler begins with one footstep. Enjoy every moment of today's path.", luckyColor: "Sunrise Coral", luckyNumber: 1, advice: "Celebrate the small progress you made today." }
];

export function drawDailyFortune() {
  const today = localDate();
  if (profile.dailyFortune && profile.dailyFortune.date === today) {
    return { alreadyDrawn: true, fortune: profile.dailyFortune };
  }
  const picked = { ...FORTUNES[Math.floor(Math.random() * FORTUNES.length)], date: today };
  profile.dailyFortune = picked;
  profile.xp += 15;
  profile.coins += 5;
  if (!profile.achievements.includes("daily-fortune")) {
    profile.achievements.push("daily-fortune");
  }
  save();
  return { alreadyDrawn: false, fortune: picked };
}

export function applyForApartment(residentName, style = "Lujiazui Skyline Penthouse") {
  const lease = {
    residentName: residentName || profile.name || "Shanghai Resident",
    style,
    unit: "808",
    building: "Shanghai Sky Apartment · 天际江景公寓",
    moveInDate: localDate(),
  };
  const isFirstTime = !profile.apartmentLease;
  profile.apartmentLease = lease;
  if (isFirstTime) {
    profile.xp += 50;
    profile.coins += 20;
    if (!profile.achievements.includes("shanghai-resident")) {
      profile.achievements.push("shanghai-resident");
    }
  }
  save();
  return { success: true, lease, isFirstTime };
}

export function submitBobaDrink(isMatch, drinkName = "波霸奶茶") {
  const xpAwarded = isMatch ? 20 : 8;
  const coinsAwarded = isMatch ? 8 : 2;
  profile.xp += xpAwarded;
  profile.coins += coinsAwarded;
  if (isMatch) {
    profile.bobaMasterScore = (profile.bobaMasterScore || 0) + 1;
    if (profile.bobaMasterScore >= 3 && !profile.achievements.includes("boba-master")) {
      profile.achievements.push("boba-master");
    }
  }
  save();
  return { isMatch, xpAwarded, coinsAwarded, totalScore: profile.bobaMasterScore || 0 };
}

export const LUCKY_WHEEL_PRIZES = [
  { name: "+25 XP 奖学金", type: "xp", value: 25, icon: "✨" },
  { name: "+10 金币", type: "coins", value: 10, icon: "🪙" },
  { name: "大熊猫玩偶 Panda Plush", type: "item", value: "Panda Plush", icon: "🐼" },
  { name: "+50 XP 锦鲤大奖!", type: "xp", value: 50, icon: "🎉" },
  { name: "老北京冰糖葫芦 Tanghulu", type: "food", value: "Tanghulu", icon: "🍡" },
  { name: "喜茶免单券 Boba Voucher", type: "item", value: "Boba Voucher", icon: "🧋" },
  { name: "南翔生煎包 Pan-Fried Bun", type: "food", value: "Shengjianbao", icon: "🥟" },
  { name: "+15 金币", type: "coins", value: 15, icon: "💰" },
];

export function spinLuckyWheel() {
  const today = localDate();
  const isFree = profile.luckyWheelLastDate !== today;
  if (!isFree && profile.coins < 2) {
    return { success: false, reason: "Need 2 coins to spin again today." };
  }
  if (!isFree) {
    profile.coins -= 2;
  }
  profile.luckyWheelLastDate = today;
  const prizeIndex = Math.floor(Math.random() * LUCKY_WHEEL_PRIZES.length);
  const prize = LUCKY_WHEEL_PRIZES[prizeIndex];
  if (prize.type === "xp") profile.xp += prize.value;
  if (prize.type === "coins") profile.coins += prize.value;
  if (!profile.achievements.includes("lucky-spinner")) {
    profile.achievements.push("lucky-spinner");
  }
  save();
  return { success: true, prize, prizeIndex, isFree };
}

render();
