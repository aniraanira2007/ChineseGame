import { addLearnedWord, getProfile, recordDailyFoodWord, rewardStudyAnswer, updateProfile } from "./profile.js";
import { questions } from "./questions.js";
import vocabulary from "./data/hsk1-vocabulary.json";
import characterData from "./data/characters.json";
import { mountAccount } from "./account.js";
import { mountPlayerStats } from "./analytics/playerStats.js";
import { showToast, flashButton } from "./utils/toast.js";
import { mountFloatingRewards } from "./world/visualJuice.js";
import "./analytics/playerStats.css";
import "./socialRoom.css";
import "./hsk.css";

(() => {
  "use strict";

  const views = { home: document.querySelector("#home-view"), study: document.querySelector("#study-view"), world: document.querySelector("#world-view"), character: document.querySelector("#character-view"), club: document.querySelector("#club-view"), exam: document.querySelector("#exam-view") };
  const crumb = document.querySelector("#crumb-current");
  const lesson = document.querySelector("#lesson-container");
  const sidebarEl = document.querySelector(".sidebar");
  const sidebarBackdrop = document.querySelector("#sidebar-backdrop");
  const mobileMenuBtn = document.querySelector("#mobile-menu-btn");

  function setMobileMenuOpen(open) {
    if (!sidebarEl) return;
    sidebarEl.classList.toggle("is-open", open);
    if (sidebarBackdrop) sidebarBackdrop.hidden = !open;
    mobileMenuBtn?.setAttribute("aria-expanded", String(open));
  }
  mobileMenuBtn?.addEventListener("click", () => {
    setMobileMenuOpen(!sidebarEl?.classList.contains("is-open"));
  });
  sidebarBackdrop?.addEventListener("click", () => setMobileMenuOpen(false));
  let questionIndex = 0;
  let answered = false;
  let world = null;
  let worldPending = false;
  let hskCoursePending = false;
  let hskCourseReady = false;
  let studioPreview = null;
  let studioRefresh = null;
  let profilePreview = null;
  let homeHeroPreview = null;
  let homeHeroPending = false;
  let studioPromise = null;
  mountFloatingRewards();

  function ensureHomeHeroPreview() {
    const heroCanvas = document.querySelector("#home-hero-canvas");
    if (!heroCanvas || homeHeroPreview || homeHeroPending) return;
    homeHeroPending = true;
    import("./components/Character/characterPreview.js").then(({ createCharacterPreview }) => {
      homeHeroPending = false;
      if (homeHeroPreview) return;
      const saved = getProfile().appearance || {};
      homeHeroPreview = createCharacterPreview(heroCanvas, {
        characterId: saved.characterId || "boy-base",
        appearance: saved,
        onStatus: () => {},
      });
      homeHeroPreview.setVisible(views.home?.classList.contains("active"));
    }).catch(() => { homeHeroPending = false; });
  }
  let draftAppearance = null;
  let pendingSchoolTab = null;
  let clubPending = false;
  let clubReady = false;
  let examReady = false;
  let examPending = false;
  let welcomeFlowRoot = null;
  let welcomeFlowStep = "setup";
  let welcomeFlowReplay = false;
  let welcomeAvatarId = "boy-base";
  let welcomeDraftName = "";
  let welcomePreview = null;

  function mountHskCourse() {
    if (!hskCourseReady && !hskCoursePending) {
      hskCoursePending = true;
      import("./hsk1.js").then(({ mountHsk1Course }) => {
        hskCoursePending = false; hskCourseReady = true;
        mountHsk1Course(document.querySelector("#hsk-course"));
      }).catch(error => {
        hskCoursePending = false;
        const course = document.querySelector("#hsk-course");
        if (course) course.innerHTML = `<div class="error-state"><p>We couldn’t load the HSK 1 course.</p><p>${escapeHtml(error.message)}</p><button class="retry-btn" type="button" onclick="location.reload()">Try again</button></div>`;
      });
    }
  }

  function navigate(route) {
    setMobileMenuOpen(false);
    const rawRoute = String(route || "");
    const isVerifyRoute = rawRoute.startsWith("verify=") || rawRoute === "verify";
    const verifySerial = isVerifyRoute && rawRoute.startsWith("verify=") ? decodeURIComponent(rawRoute.slice(7)) : "";
    const legacyStudy = rawRoute === "study";
    const next = isVerifyRoute ? "exam" : legacyStudy ? "world" : (views[rawRoute] ? rawRoute : "home");
    Object.entries(views).forEach(([name, element]) => {
      element.classList.toggle("active", name === next);
      element.setAttribute("aria-hidden", name !== next ? "true" : "false");
    });
    document.querySelectorAll(".nav-link[data-route]").forEach(link => link.classList.toggle("active", link.dataset.route === next && !link.dataset.openSchool));
    document.body.classList.toggle("mobile-world-mode", next === "world");
    const crumbLabels = { home: "HOME", world: "SOCIAL WORLD", character: "MY WARDROBE", club: "FASHION SHOP", exam: "EXAM CENTER" };
    crumb.textContent = isVerifyRoute ? "VERIFY" : (crumbLabels[next] || next.toUpperCase());
    if (next !== "world") {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.();
      document.querySelector(".world-frame")?.classList.remove("is-fullscreen");
      document.body.classList.remove("game-fullscreen");
    }
    if (world) world.setVisible(next === "world");
    window.dispatchEvent(new CustomEvent("worldmates:route-change", { detail: { route: next } }));
    if (legacyStudy) pendingSchoolTab = "hsk";
    if (next === "home") ensureHomeHeroPreview();
    if (homeHeroPreview) homeHeroPreview.setVisible(next === "home");
    if (studioPreview) studioPreview.setVisible(next === "character");
    if (next === "character") {
      initializeCharacterStudio();
      studioRefresh?.();
    }
    if (next === "exam") {
      if (!examReady && !examPending) {
        examPending = true;
        import("./examCenter.js").then(({ mountExamCenter, mountVerifyCertificate }) => {
          examPending = false;
          examReady = true;
          const root = document.querySelector("#exam-center-root");
          if (isVerifyRoute) mountVerifyCertificate(root, verifySerial);
          else mountExamCenter(root);
        }).catch(error => {
          examPending = false;
          const root = document.querySelector("#exam-center-root");
          if (root) root.innerHTML = `<div class="error-state"><p>Exam Center couldn’t load.</p><p>${escapeHtml(error.message)}</p><button class="retry-btn" type="button" onclick="location.reload()">Try again</button></div>`;
        });
      } else if (examReady) {
        if (isVerifyRoute) window.dispatchEvent(new CustomEvent("worldmates:open-verify", { detail: { serialId: verifySerial } }));
        else window.dispatchEvent(new CustomEvent("worldmates:open-exam-hub"));
      }
    }
    if (next === "club" && !clubReady && !clubPending) {
      clubPending = true;
      import("./store.js").then(({ mountClubStore }) => {
        clubPending = false;
        clubReady = true;
        mountClubStore(document.querySelector("#club-store-root"));
      }).catch(error => {
        clubPending = false;
        const root = document.querySelector("#club-store-root");
        if (root) root.innerHTML = `<div class="store-message is-error" role="alert">The Club page couldn’t load. ${escapeHtml(error.message)}</div>`;
      });
    }
    if (next === "world" && !world && !worldPending) {
      worldPending = true;
      import("./world.js").then(({ createWorld }) => {
        worldPending = false;
        if (views.world.classList.contains("active") && !world) {
          world = createWorld(document.querySelector("#world-canvas"));
          world.setVisible(true);
          import("./school.js").then(({ mountSchool }) => {
            mountSchool(document.querySelector("#school-overlay"));
            if (pendingSchoolTab) { const tab = pendingSchoolTab; pendingSchoolTab = null; window.dispatchEvent(new CustomEvent("lantern:open-school", { detail: { tab } })); }
          }).catch(error => console.error("Campus activities could not start", error));
        }
      }).catch(error => {
        worldPending = false;
        const interaction = document.querySelector("#world-interaction");
        interaction.hidden = false;
        interaction.innerHTML = `<button class="interaction-close" aria-label="Close">×</button><h2>World could not start</h2><p>${escapeHtml(error.message)}</p><p>Try a browser with WebGL enabled.</p>`;
        interaction.querySelector(".interaction-close").addEventListener("click", () => { interaction.hidden = true; });
      });
    } else if (next === "world" && legacyStudy) {
      if (document.querySelector("#school-overlay")?.dataset.mounted) window.dispatchEvent(new CustomEvent("lantern:open-school", { detail: { tab: "hsk" } }));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function safeQuestions() {
    if (!Array.isArray(questions)) throw new Error("Lesson data could not be loaded.");
    return questions;
  }

  function loadQuestion() {
    lesson.dataset.ready = "true";
    lesson.innerHTML = '<div class="loading-state"><span class="loader"></span><span>Getting your next picture ready…</span></div>';
    window.setTimeout(() => {
      try {
        const questions = safeQuestions();
        if (!questions.length) {
          lesson.innerHTML = '<div class="empty-state"><span class="empty-icon">✧</span><p>There are no pictures in this lesson just yet.</p></div>';
          return;
        }
        renderQuestion(questions[questionIndex % questions.length], questionIndex + 1, questions.length);
      } catch (error) {
        lesson.innerHTML = `<div class="error-state"><p>We couldn’t load this lesson.</p><p>${escapeHtml(error.message)}</p><button class="retry-btn" type="button" data-action="retry">Try again</button></div>`;
      }
    }, 180);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function renderQuestion(question, number, total) {
    if (!question || !Array.isArray(question.choices) || !question.choices.length) throw new Error("This picture is missing its answer choices.");
    answered = false;
    lesson.innerHTML = `
      <article class="question-card">
        <div class="question-meta"><span class="question-category">${escapeHtml(question.category || "A LITTLE PRACTICE")}</span><span class="question-number">Picture ${number} <span>·</span> ${total}</span></div>
        <div class="question-art" style="background:${escapeHtml(question.backdrop || "#f5f1e7")}"><div class="art-backdrop"></div><span class="art-decoration">${escapeHtml(question.decoration || "✦")}</span><span class="art-emoji" role="img" aria-label="${escapeHtml(question.hint || "A picture clue")}">${escapeHtml(question.emoji || "✦")}</span></div>
        <p class="question-hint">${escapeHtml(question.hint || "What do you see?")}</p>
      </article>
      <section class="answers-card" aria-label="Answer choices">
        <h2 class="answers-title">Which word matches?</h2>
        <div class="answers-list">${question.choices.map((choice, i) => `<button class="answer-option" type="button" data-choice="${escapeHtml(choice)}"><span class="answer-letter">${String.fromCharCode(65 + i)}</span><span class="answer-word" lang="zh">${escapeHtml(choice)}</span><span class="answer-meaning"></span></button>`).join("")}</div>
        <div class="feedback-box" role="status"><span class="feedback-icon">✧</span><span>Choose the word you think matches the picture.</span></div>
        <button class="next-btn" type="button" data-action="next" disabled>Next picture <span>→</span></button>
      </section>`;
    lesson.dataset.answer = question.answer;
  }

  lesson.addEventListener("click", event => {
    const retry = event.target.closest('[data-action="retry"]');
    if (retry) { loadQuestion(); return; }
    const next = event.target.closest('[data-action="next"]');
    if (next) { questionIndex += 1; loadQuestion(); return; }
    const choice = event.target.closest("[data-choice]");
    if (!choice || answered) return;
    answered = true;
    const correct = choice.dataset.choice === lesson.dataset.answer;
    lesson.querySelectorAll("[data-choice]").forEach(button => {
      button.disabled = true;
      if (button.dataset.choice === lesson.dataset.answer) button.classList.add("correct");
    });
    if (!correct) choice.classList.add("incorrect");
    const feedback = lesson.querySelector(".feedback-box");
    feedback.classList.add(correct ? "success" : "error");
    feedback.innerHTML = correct
      ? `<span class="feedback-icon">✓</span><span>That’s right! <b lang="zh">${escapeHtml(lesson.dataset.answer)}</b> means ${escapeHtml(safeQuestions()[questionIndex % safeQuestions().length].meaning || "a new word")}. One lovely new word learned.</span>`
      : `<span class="feedback-icon">↗</span><span>Almost! <b lang="zh">${escapeHtml(lesson.dataset.answer)}</b> means ${escapeHtml(safeQuestions()[questionIndex % safeQuestions().length].meaning || "the right answer")}. Keep going—you’re learning.</span>`;
    rewardStudyAnswer(correct);
    if (correct) {
      const answer = safeQuestions()[questionIndex % safeQuestions().length].answer;
      const entry = vocabulary.words.find(word => word.hanzi === answer);
      if (entry) addLearnedWord(entry);
      recordDailyFoodWord(answer);
    }
    lesson.querySelector('[data-action="next"]').disabled = false;
  });

  window.addEventListener("lantern:picture-practice", () => {
    document.querySelector("#hsk-course").hidden = true;
    document.querySelector("#picture-practice").hidden = false;
    loadQuestion();
  });
  document.querySelector("#back-to-hsk").addEventListener("click", () => {
    document.querySelector("#picture-practice").hidden = true;
    document.querySelector("#hsk-course").hidden = false;
  });

  document.addEventListener("click", event => {
    const schoolLink = event.target.closest("[data-open-school]");
    if (schoolLink) {
      event.preventDefault();
      const tab = schoolLink.dataset.openSchool || "hub";
      history.replaceState(null, "", "#world");
      if (views.world.classList.contains("active") && document.querySelector("#school-overlay")?.dataset.mounted) window.dispatchEvent(new CustomEvent("lantern:open-school", { detail: { tab } }));
      else pendingSchoolTab = tab;
      navigate("world");
      return;
    }
    const link = event.target.closest("[data-route]");
    if (!link || link.getAttribute("aria-disabled") === "true") return;
    event.preventDefault();
    const route = link.dataset.route;
    if (!views[route] && route !== "study") return;
    if (link.dataset.shopCategory) {
      window.__worldmatesShopCategory = link.dataset.shopCategory;
      window.dispatchEvent(new CustomEvent("worldmates:shop-category", { detail: { category: link.dataset.shopCategory } }));
    }
    history.replaceState(null, "", `#${route}`);
    navigate(route);
  });

  window.addEventListener("lantern:school-course", () => {
    const host = document.querySelector("#school-course-host");
    if (!host) return;
    const course = document.querySelector("#hsk-course");
    const practice = document.querySelector("#picture-practice");
    if (course) host.append(course);
    if (practice) host.append(practice);
    mountHskCourse();
    window.dispatchEvent(new CustomEvent("lantern:school-course-ready"));
  });
  document.querySelector("#back-to-hsk").addEventListener("click", () => window.dispatchEvent(new CustomEvent("lantern:school-course")));

  window.addEventListener("hashchange", () => navigate(location.hash.slice(1)));

  const customize = document.querySelector("#customize-modal");
  const profileModal = document.querySelector("#profile-modal");
  const shareButton = document.querySelector("#share-worldmates");
  const shareStatus = document.querySelector("#share-status");
  const shareFallback = document.querySelector("#share-fallback");
  const shareUrlInput = document.querySelector("#share-url");
  shareButton?.addEventListener("click", async () => {
    const inviteUrl = `${location.origin}${import.meta.env.BASE_URL}`;
    shareStatus.textContent = "";
    shareFallback.hidden = true;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Worldmates", text: "Learn Chinese, explore the plaza, and share cultures in Worldmates.", url: inviteUrl });
        shareStatus.textContent = "Choose a friend in your share sheet to send the game.";
        return;
      }
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(inviteUrl);
      shareStatus.textContent = "Game link copied. Send it to a friend!";
      showToast("✓ Game link copied! Send it to a friend.", "success");
    } catch (error) {
      if (error?.name === "AbortError") return;
      shareUrlInput.value = inviteUrl;
      shareFallback.hidden = false;
      shareStatus.textContent = "Sharing isn’t available here. Copy the game link below.";
      showToast("Copy the game link shown below to invite a friend!", "info");
    }
  });
  shareUrlInput?.addEventListener("focus", event => event.currentTarget.select());
  mountPlayerStats({
    totalElement: document.querySelector("#total-visitor-count"),
    onlineElement: document.querySelector("#online-player-count"),
    statusElement: document.querySelector("#player-count-status"),
  });
  mountAccount();
  document.querySelectorAll("[data-customize-open]").forEach(button => button.addEventListener("click", () => { history.replaceState(null, "", "#character"); navigate("character"); }));
  document.querySelector("#studio-back-to-game")?.addEventListener("click", () => {
    if (!studioPreview) { history.replaceState(null, "", "#world"); navigate("world"); }
  });
  document.querySelectorAll("[data-customize-close]").forEach(button => button.addEventListener("click", () => { customize.hidden = true; }));
  document.querySelectorAll("[data-profile-open]").forEach(button => {
    button.addEventListener("click", () => { profileModal.hidden = false; openProfilePreview(); });
    button.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); profileModal.hidden = false; openProfilePreview(); } });
  });
  document.querySelectorAll("[data-profile-close]").forEach(button => button.addEventListener("click", () => { profileModal.hidden = true; profilePreview?.setVisible(false); }));
  document.querySelectorAll("[data-avatar-color]").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll("[data-avatar-color]").forEach(swatch => swatch.classList.toggle("selected", swatch === button));
  }));
  document.querySelector("#player-name-input").addEventListener("input", event => { event.target.dataset.edited = "true"; });
  document.querySelector("[data-customize-save]").addEventListener("click", () => {
    const name = document.querySelector("#player-name-input").value.trim().slice(0, 18) || "Little learner";
    const color = document.querySelector("[data-avatar-color].selected").dataset.avatarColor;
    updateProfile({ name, color });
    customize.hidden = true;
    document.querySelector("#player-name-input").dataset.edited = "";
    showToast("✓ Explorer look saved!", "success");
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") { customize.hidden = true; profileModal.hidden = true; profilePreview?.setVisible(false); }
  });

  function openProfilePreview() {
    let canvas = document.querySelector("#profile-avatar-canvas");
    if (!canvas) {
      const card = profileModal.querySelector(".profile-modal");
      const wrap = document.createElement("div"); wrap.className = "profile-3d-preview";
      canvas = document.createElement("canvas"); canvas.id = "profile-avatar-canvas"; canvas.setAttribute("aria-label", "Your current 3D avatar"); wrap.appendChild(canvas);
      card.querySelector("[data-player-name]").before(wrap);
    }
    if (!profilePreview) import("./components/Character/characterPreview.js").then(({ createCharacterPreview }) => {
      if (!profilePreview) profilePreview = createCharacterPreview(canvas, { onStatus: () => {} });
      profilePreview.setVisible(true);
    }); else profilePreview.setVisible(true);
  }

  function initializeCharacterStudio() {
    if (studioPromise) return studioPromise;
    studioPromise = Promise.all([
      import("./components/Character/characterPreview.js"),
      import("./utils/characterLoader.js"),
      import("./utils/customVrmStore.js"),
      import("./supabaseClient.js"),
    ]).then(async ([previewModule, loaderModule, vrmStore, sbModule]) => {
      const { createCharacterPreview } = previewModule;
      const { characterCatalog, hairColors, skinTones, eyeColors, wardrobeTops, wardrobeBottoms, wardrobeShoes, wardrobeHeadwear, wardrobeBackGear, getWardrobeItem, renderWardrobeThumbSvg } = loaderModule;
      const { supabaseClient, paymentsEnabled } = sbModule;
      const builtInCharacters = characterCatalog.freeCharacters;
      let customVrms = await vrmStore.listCustomVrms();
      let cloudOwnedKeys = new Set();
      const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);

      async function syncCloudOwned() {
        if (!supabaseClient) return;
        try {
          const { data } = await supabaseClient.auth.getSession();
          const uid = data?.session?.user?.id;
          if (!uid) return;
          const { data: rows } = await supabaseClient.from("store_entitlements").select("product_key").eq("user_id", uid).eq("active", true);
          if (Array.isArray(rows)) {
            cloudOwnedKeys = new Set(rows.map(r => r.product_key));
            renderOutfits();
            renderBuyBar();
          }
        } catch {
          // Optional before store SQL setup
        }
      }

      function itemKey(slot, item) {
        return item.productKey || `${slot}:${item.id}`;
      }

      function isItemOwned(slot, item) {
        if (!item || item.priceType === "free") return true;
        if (slot === "topId" && String(item.id || "").startsWith("custom:")) return true;
        const key = itemKey(slot, item);
        const slotKey = `${slot}:${item.id}`;
        if (cloudOwnedKeys.has(key)) return true;
        const p = getProfile();
        const localOwned = new Set(p.ownedItems || []);
        return localOwned.has(key) || localOwned.has(slotKey);
      }

      function getLockedEquippedItems() {
        const slots = ["topId", "bottomId", "shoesId", "accessoryId", "backGearId"];
        const locked = [];
        for (const slot of slots) {
          const id = draftAppearance[slot] || "none";
          if (slot === "topId" && String(id).startsWith("custom:")) continue;
          const item = getWardrobeItem(slot, id);
          if (item && !isItemOwned(slot, item)) locked.push({ slot, item });
        }
        return locked;
      }
      const allCharacters = () => [
        ...customVrms.map(v => ({
          id: v.id,
          name: v.name,
          presentation: "Custom · VRM",
          hairStyle: "Custom VRM · Blinking & Hair Physics",
          outfitId: "skyline-bomber",
          outfitOptions: [{ id: "skyline-bomber", name: "Original VRM Outfit", premium: false }],
          palette: { hair: "#8b5cf6", top: "#ec4899", bottom: "#1e293b" },
          isCustomVrm: true,
        })),
        ...builtInCharacters
      ];
      const status = document.querySelector("#character-preview-loading");
      const cards = document.querySelector("#character-card-grid");
      const vrmFileInput = document.querySelector("#vrm-file-input");
      const vrmUploadStatus = document.querySelector("#vrm-upload-status");
      const hairStyles = document.querySelector("#hair-swatches");
      const skinStyles = document.querySelector("#skin-swatches");
      const eyeStyles = document.querySelector("#eye-swatches");
      const topGrid = document.querySelector("#fit-top-grid");
      const presetRow = document.querySelector("#fit-preset-row");
      const bottomGrid = document.querySelector("#fit-bottom-grid");
      const shoesGrid = document.querySelector("#fit-shoes-grid");
      const headwearGrid = document.querySelector("#fit-headwear-grid");
      const backGearGrid = document.querySelector("#fit-backgear-grid");
      const savedFitsGrid = document.querySelector("#saved-fits-grid");
      const savedFitNameInput = document.querySelector("#saved-fit-name");
      const saveFitSlotBtn = document.querySelector("#save-fit-slot-btn");
      const studioTabs = document.querySelector("#studio-tabs");
      const studioPanes = document.querySelectorAll("[data-studio-pane]");
      const buyBar = document.querySelector("#studio-buy-bar");
      const saveStatusEl = document.querySelector("#studio-save-status");
      const nameMap = { rose: "Rose", midnight: "Midnight", violet: "Violet", espresso: "Espresso", silver: "Silver", mint: "Mint", warm: "Warm", peach: "Peach", bronze: "Bronze", deep: "Deep", porcelain: "Porcelain", ocean: "Ocean", amber: "Amber", green: "Green" };

      // Custom Shirt Designer DOM & state
      const designNameInput = document.querySelector("#design-shirt-name");
      const designBaseSwatches = document.querySelector("#design-base-swatches");
      const designAccentSwatches = document.querySelector("#design-accent-swatches");
      const designBasePicker = document.querySelector("#design-base-picker");
      const designAccentPicker = document.querySelector("#design-accent-picker");
      const designPatternRow = document.querySelector("#design-pattern-row");
      const designEmblemRow = document.querySelector("#design-emblem-row");
      const designEmblemInput = document.querySelector("#design-emblem-input");
      const designSaveBtn = document.querySelector("#design-save-shirt-btn");
      const designResetBtn = document.querySelector("#design-reset-btn");
      const designStatusMsg = document.querySelector("#design-status-msg");

      const DESIGN_BASE_COLORS = ["#111827", "#f8fafc", "#2563eb", "#dc2626", "#059669", "#7c3aed", "#f472b6", "#ea580c", "#1e2a4a", "#fde68a"];
      const DESIGN_ACCENT_COLORS = ["#ffffff", "#111827", "#fbbf24", "#00f0ff", "#f43f5e", "#a7f3d0", "#c4b5fd", "#fef3c7"];
      const DESIGN_PATTERNS = [
        { id: "hoodie",   label: "Hoodie" },
        { id: "varsity",  label: "Varsity" },
        { id: "jacket",   label: "Jacket" },
        { id: "stripe",   label: "Street Tee" },
        { id: "cardigan", label: "Cardigan" },
        { id: "hanfu",    label: "Hanfu" },
        { id: "suit",     label: "CEO Suit" },
        { id: "panda",    label: "Panda" },
        { id: "boba",     label: "Boba" },
      ];
      const DESIGN_EMBLEMS = [
        { val: "",     label: "None" },
        { val: "你好", label: "你好" },
        { val: "上海", label: "上海" },
        { val: "友",   label: "友" },
        { val: "🐼",   label: "🐼" },
        { val: "🐉",   label: "🐉" },
        { val: "🧋",   label: "🧋" },
        { val: "⭐",   label: "⭐" },
        { val: "❤️",   label: "❤️" },
      ];
      let shirtDraft = {
        name: "My Custom Tee",
        color: "#2563eb",
        accent: "#ffffff",
        pattern: "hoodie",
        emblem: "你好",
      };

      const FREE_STARTER_PRESETS = [
        { id: "clean-base",     label: "Clean Base",     fit: { topId: "none",         bottomId: "none",           shoesId: "none",           accessoryId: "none",       backGearId: "none" } },
        { id: "bund-street",    label: "Bund Street",    fit: { topId: "sky-varsity",  bottomId: "dark-denim",     shoesId: "white-kicks",    accessoryId: "cap",        backGearId: "backpack" } },
        { id: "chengdu-panda",  label: "Chengdu Panda",  fit: { topId: "panda-hoodie", bottomId: "charcoal-cargo", shoesId: "obsidian-kicks", accessoryId: "panda-ears", backGearId: "panda-pack" } },
        { id: "boba-casual",    label: "Boba Casual",    fit: { topId: "boba-tee",     bottomId: "sky-denim",      shoesId: "retro-skate",    accessoryId: "glasses",    backGearId: "none" } },
        { id: "matcha-study",   label: "Matcha Study",   fit: { topId: "matcha-lofi",  bottomId: "dark-denim",     shoesId: "white-kicks",    accessoryId: "none",       backGearId: "backpack" } },
      ];

      const profile = window.LANTERN_PROFILE || null;
      draftAppearance = { characterId: "boy-base", outfitId: "cloud-campus", topId: "none", bottomId: "none", shoesId: "none", hairColor: "midnight", skinTone: "warm", eyeColor: "ocean", accessoryId: "none", backGearId: "none", customTop: null, ...(profile?.appearance || {}) };
      const playerProfile = () => {
        try { return JSON.parse(localStorage.getItem("little-lantern-player-v1") || "{}"); } catch { return {}; }
      };
      draftAppearance = { ...draftAppearance, ...(playerProfile().appearance || {}) };
      if (!allCharacters().some(c => c.id === draftAppearance.characterId)) {
        draftAppearance.characterId = draftAppearance.characterId?.includes("sakura") || draftAppearance.characterId?.includes("violet") || draftAppearance.characterId?.includes("mei") || draftAppearance.characterId?.includes("yuki") ? "girl-base" : "boy-base";
      }
      if (draftAppearance.topId === "default") draftAppearance.topId = "none";
      if (draftAppearance.bottomId === "default") draftAppearance.bottomId = "none";
      if (draftAppearance.shoesId === "default") draftAppearance.shoesId = "none";
      if (draftAppearance.accessoryId === "signature") draftAppearance.accessoryId = "none";

      function switchStudioTab(nextTab) {
        studioTabs?.querySelectorAll("[data-studio-tab]").forEach(btn => {
          const active = btn.dataset.studioTab === nextTab;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });
        studioPanes.forEach(pane => {
          const active = pane.dataset.studioPane === nextTab;
          pane.hidden = !active;
          pane.classList.toggle("is-active", active);
        });
      }

      function currentCharacter() { const list = allCharacters(); return list.find(item => item.id === draftAppearance.characterId) || list[0]; }
      function isCharacterOwned(character) {
        if (!character || character.isCustomVrm || !character.priceType || character.priceType === "free") return true;
        const key = `characterId:${character.id}`;
        if (cloudOwnedKeys.has(key)) return true;
        const localOwned = new Set(getProfile().ownedItems || []);
        return localOwned.has(key);
      }
      function renderCards() {
        const list = allCharacters();
        const ownedChars = list.filter(isCharacterOwned);
        const lockedCount = list.length - ownedChars.length;
        const ownedHtml = ownedChars.map(character => {
          const avatarArt = character.thumb
            ? `<img class="character-card-thumb" src="${import.meta.env.BASE_URL}${character.thumb}" alt="${escapeHtml(character.name)}" />`
            : `<span class="character-card-swatch" style="--card-hair:${character.palette.hair};--card-cloth:${character.palette.top}"><i></i></span>`;
          const metaTag = character.isCustomVrm ? "" : character.priceType === "coins" ? " · OWNED ✓" : " · FREE";
          return `<button class="character-card ${character.id === draftAppearance.characterId ? "selected" : ""} ${character.isCustomVrm ? "is-custom-vrm" : ""}" type="button" data-character-id="${escapeHtml(character.id)}">${character.isCustomVrm ? `<span class="vrm-delete-chip" data-delete-vrm="${escapeHtml(character.id)}" title="Remove custom VRM">×</span>` : ""}${avatarArt}<span class="character-card-name">${escapeHtml(character.name)}</span><span class="character-card-meta">${escapeHtml(character.presentation)}${metaTag}</span></button>`;
        }).join("");
        const shopCardHtml = lockedCount > 0
          ? `<button class="character-card is-shop-avatar-cta" type="button" data-route="club" data-shop-category="characterId"><span class="character-shop-icon">🛍️</span><span class="character-card-name">Shop 3D Avatars</span><span class="character-card-meta">${lockedCount} more in Fashion Shop →</span></button>`
          : "";
        cards.innerHTML = ownedHtml + shopCardHtml;
      }
      function renderItemCard(slot, item, selectedId) {
        const isCustom = slot === "topId" && String(item.id || "").startsWith("custom:");
        const owned = isCustom || isItemOwned(slot, item);
        const isSelected = item.id === selectedId;
        const pillClass = isCustom ? "is-custom" : item.priceType === "free" ? "is-free" : owned ? "is-owned" : item.priceType === "coins" ? "is-coins" : "is-paid";
        const pillText = isCustom ? "CUSTOM" : item.priceType === "free" ? "FREE" : owned ? "OWNED ✓" : item.priceType === "coins" ? item.priceLabel : `🔒 ${item.priceLabel}`;
        const removeTag = isCustom
          ? `<span class="fit-delete-custom" data-delete-custom-shirt="${escapeHtml(item.id)}" title="Delete custom shirt">×</span>`
          : (isSelected && item.id !== "none" ? `<span class="fit-remove-x" title="Tap again to take off">×</span>` : "");
        return `<button type="button" class="fit-tile is-roblox-card ${isSelected ? "is-selected" : ""} ${isCustom ? "is-custom-card" : ""}" data-fit-slot="${slot}" data-fit-value="${escapeHtml(item.id)}" title="${isSelected && item.id !== "none" ? "Tap again to take off" : escapeHtml(item.name)}">${removeTag}<span class="fit-card-art">${renderWardrobeThumbSvg(slot, item)}</span><span class="fit-tile-name">${escapeHtml(item.name)}</span><span class="fit-price-pill ${pillClass}">${escapeHtml(pillText)}</span></button>`;
      }
      function renderShopMoreCard(slot, label, lockedCount) {
        if (lockedCount <= 0) return "";
        return `<button type="button" class="fit-tile is-roblox-card is-shop-cta" data-route="club" data-shop-category="${slot}" title="Browse more styles in Fashion Shop"><span class="fit-card-art is-shop-art">🛍️</span><span class="fit-tile-name">${escapeHtml(label)}</span><span class="fit-price-pill is-shop-more">${lockedCount} more →</span></button>`;
      }
      function renderBuyBar() {
        if (!buyBar) return;
        const locked = getLockedEquippedItems();
        if (!locked.length) {
          buyBar.hidden = true;
          buyBar.innerHTML = "";
          return;
        }
        const first = locked[0];
        const { slot, item } = first;
        const coins = getProfile().coins || 0;
        const extraCount = locked.length > 1 ? ` (${locked.length} locked items on)` : "";
        buyBar.hidden = false;
        const removeBtnHtml = locked.length > 1
          ? `<button type="button" class="studio-buy-btn is-cancel" data-remove-all-locked>✕ Remove All (${locked.length})</button>`
          : `<button type="button" class="studio-buy-btn is-cancel" data-remove-tryon-slot="${slot}">✕ Cancel / Take Off</button>`;
        if (item.priceType === "coins") {
          buyBar.innerHTML = `
            <div><b>🔒 Trying on: ${escapeHtml(item.name)} (${item.priceLabel})${extraCount}</b><small>You have ◉ ${coins} study coins. Unlock permanently to wear in Social World!</small></div>
            <div class="studio-buy-actions">
              <button type="button" class="studio-buy-btn is-coins" data-unlock-coin-slot="${slot}" data-unlock-coin-id="${escapeHtml(item.id)}">◉ Unlock (${item.coins} Coins)</button>
              ${removeBtnHtml}
            </div>`;
        } else {
          buyBar.innerHTML = `
            <div><b>🔒 Premium Item: ${escapeHtml(item.name)} (${item.usd})${extraCount}</b><small>Try-on preview active! Purchase once to unlock permanently on your account.</small></div>
            <div class="studio-buy-actions">
              <button type="button" class="studio-buy-btn" data-buy-item-key="${escapeHtml(item.productKey)}" data-buy-item-name="${escapeHtml(item.name)}" data-buy-item-price="${escapeHtml(item.usd)}">💳 Buy ${escapeHtml(item.usd)}</button>
              ${isLocalHost ? `<button type="button" class="studio-buy-btn is-test" data-test-unlock-key="${escapeHtml(item.productKey)}" data-test-unlock-name="${escapeHtml(item.name)}">🧪 Localhost Unlock</button>` : ""}
              ${removeBtnHtml}
            </div>`;
        }
      }
      function renderSavedFits() {
        if (!savedFitsGrid) return;
        const fits = getProfile().savedFits || [];
        if (!fits.length) {
          savedFitsGrid.innerHTML = `<div class="saved-fits-empty"><span>✨</span><div><b>No saved fits yet</b><small>Put together an outfit you love, type a name above, and click <b>+ Save Current Fit</b> to store up to 12 one-tap looks!</small></div></div>`;
          return;
        }
        savedFitsGrid.innerHTML = fits.map(fit => {
          const app = fit.appearance || {};
          const topItem = app.topId?.startsWith("custom:") && app.customTop
            ? { ...app.customTop, style: "custom" }
            : getWardrobeItem("topId", app.topId || "none");
          const headItem = getWardrobeItem("accessoryId", app.accessoryId || "none");
          const summaryParts = [
            app.characterId === "girl-base" ? "Girl" : "Boy",
            topItem?.id !== "none" ? topItem.name : "Base Tee",
            headItem?.id !== "none" ? headItem.name : null,
          ].filter(Boolean);
          return `
            <article class="saved-fit-card">
              <div class="saved-fit-art">${renderWardrobeThumbSvg("topId", topItem)}</div>
              <div class="saved-fit-copy">
                <b>${escapeHtml(fit.name || "Saved Fit")}</b>
                <small>${escapeHtml(summaryParts.join(" · "))}</small>
              </div>
              <div class="saved-fit-actions">
                <button type="button" class="saved-fit-wear-btn" data-wear-saved-fit="${escapeHtml(fit.id)}">Wear</button>
                <button type="button" class="saved-fit-del-btn" data-delete-saved-fit="${escapeHtml(fit.id)}" title="Delete saved fit">×</button>
              </div>
            </article>`;
        }).join("");
      }
      function renderShirtDesigner() {
        if (!designBaseSwatches) return;
        designBaseSwatches.innerHTML = DESIGN_BASE_COLORS.map(c =>
          `<button type="button" class="designer-swatch ${shirtDraft.color.toLowerCase() === c.toLowerCase() ? "is-selected" : ""}" style="--dswatch:${c}" data-design-base="${c}" title="${c}"></button>`
        ).join("");
        designAccentSwatches.innerHTML = DESIGN_ACCENT_COLORS.map(c =>
          `<button type="button" class="designer-swatch ${shirtDraft.accent.toLowerCase() === c.toLowerCase() ? "is-selected" : ""}" style="--dswatch:${c}" data-design-accent="${c}" title="${c}"></button>`
        ).join("");
        if (designBasePicker && designBasePicker.value.toLowerCase() !== shirtDraft.color.toLowerCase()) designBasePicker.value = shirtDraft.color;
        if (designAccentPicker && designAccentPicker.value.toLowerCase() !== shirtDraft.accent.toLowerCase()) designAccentPicker.value = shirtDraft.accent;
        if (designPatternRow) {
          designPatternRow.innerHTML = DESIGN_PATTERNS.map(p =>
            `<button type="button" class="fit-chip ${shirtDraft.pattern === p.id ? "is-selected" : ""}" data-design-pattern="${p.id}">${escapeHtml(p.label)}</button>`
          ).join("");
        }
        if (designEmblemRow) {
          designEmblemRow.innerHTML = DESIGN_EMBLEMS.map(e =>
            `<button type="button" class="fit-chip ${shirtDraft.emblem === e.val ? "is-selected" : ""}" data-design-emblem="${escapeHtml(e.val)}">${escapeHtml(e.label)}</button>`
          ).join("");
        }
      }
      function applyShirtDesignLive() {
        draftAppearance.topId = "custom:draft";
        draftAppearance.customTop = {
          id: "custom:draft",
          name: (shirtDraft.name || "My Custom Tee").trim(),
          style: "custom",
          pattern: shirtDraft.pattern,
          color: shirtDraft.color,
          accent: shirtDraft.accent,
          emblem: shirtDraft.emblem,
        };
        studioPreview?.setAppearance(draftAppearance);
        if (designStatusMsg) designStatusMsg.textContent = `Live preview on avatar: "${draftAppearance.customTop.name}" (${shirtDraft.pattern}). Tap ✨ Save Shirt to keep!`;
      }
      function renderOutfits() {
        const character = currentCharacter();
        const customShirts = getProfile().customShirts || [];

        const ownedTops = wardrobeTops.filter(item => isItemOwned("topId", item));
        const lockedTops = wardrobeTops.length - ownedTops.length;
        if (topGrid) {
          const customCards = customShirts.map(cs => renderItemCard("topId", { ...cs, style: "custom" }, draftAppearance.topId || "none")).join("");
          topGrid.innerHTML = ownedTops.map(item => renderItemCard("topId", item, draftAppearance.topId || "none")).join("")
            + customCards
            + renderShopMoreCard("topId", "Shop Shirts", lockedTops);
        }
        if (presetRow) {
          presetRow.innerHTML = FREE_STARTER_PRESETS.map(p => `<button type="button" class="fit-chip" data-fit-preset="${escapeHtml(p.id)}">${escapeHtml(p.label)}</button>`).join("");
        }

        const ownedBottoms = wardrobeBottoms.filter(item => isItemOwned("bottomId", item));
        const lockedBottoms = wardrobeBottoms.length - ownedBottoms.length;
        if (bottomGrid) {
          bottomGrid.innerHTML = ownedBottoms.map(item => renderItemCard("bottomId", item, draftAppearance.bottomId || "none")).join("")
            + renderShopMoreCard("bottomId", "Shop Pants", lockedBottoms);
        }

        const ownedShoes = wardrobeShoes.filter(item => isItemOwned("shoesId", item));
        const lockedShoes = wardrobeShoes.length - ownedShoes.length;
        if (shoesGrid) {
          shoesGrid.innerHTML = ownedShoes.map(item => renderItemCard("shoesId", item, draftAppearance.shoesId || "none")).join("")
            + renderShopMoreCard("shoesId", "Shop Shoes", lockedShoes);
        }

        const ownedHead = wardrobeHeadwear.filter(item => isItemOwned("accessoryId", item));
        const lockedHead = wardrobeHeadwear.length - ownedHead.length;
        if (headwearGrid) {
          headwearGrid.innerHTML = ownedHead.map(item => renderItemCard("accessoryId", item, draftAppearance.accessoryId || "none")).join("")
            + renderShopMoreCard("accessoryId", "Shop Headwear", lockedHead);
        }

        const ownedBack = wardrobeBackGear.filter(item => isItemOwned("backGearId", item));
        const lockedBack = wardrobeBackGear.length - ownedBack.length;
        if (backGearGrid) {
          backGearGrid.innerHTML = ownedBack.map(item => renderItemCard("backGearId", item, draftAppearance.backGearId || "none")).join("")
            + renderShopMoreCard("backGearId", "Shop Back Gear", lockedBack);
        }

        const caption = document.querySelector("#hair-style-caption");
        if (caption) caption.textContent = character.hairStyle;
        renderSavedFits();
        renderShirtDesigner();
        renderBuyBar();
      }
      function renderSwatches(container, kind, values, selected) {
        container.innerHTML = Object.entries(values).map(([key, color]) => `<button type="button" class="studio-swatch ${key === selected ? "selected" : ""}" style="--swatch:${color}" data-appearance-kind="${kind}" data-appearance-value="${key}" aria-label="${nameMap[key]}" title="${nameMap[key]}"></button>`).join("");
      }
      function renderOptions() {
        renderOutfits(); renderCards();
        renderSwatches(hairStyles, "hairColor", hairColors, draftAppearance.hairColor);
        renderSwatches(skinStyles, "skinTone", skinTones, draftAppearance.skinTone);
        renderSwatches(eyeStyles, "eyeColor", eyeColors, draftAppearance.eyeColor);
      }
      studioTabs?.addEventListener("click", event => {
        const tabBtn = event.target.closest("[data-studio-tab]");
        if (!tabBtn) return;
        const nextTab = tabBtn.dataset.studioTab;
        switchStudioTab(nextTab);
        if (nextTab === "design") {
          renderShirtDesigner();
          applyShirtDesignLive();
        }
      });
      function showStatus(message, error = false) { status.hidden = false; status.innerHTML = error ? `<span>⚠ ${escapeHtml(message)}</span><button type="button" id="retry-character-load">Retry</button>` : `<span class="loader"></span><span>${escapeHtml(message)}</span>`; }
      studioPreview = createCharacterPreview(document.querySelector("#character-preview-canvas"), {
        characterId: draftAppearance.characterId,
        appearance: draftAppearance,
        onStatus: result => {
          if (result.state === "loading") showStatus(`Loading ${result.character}…`);
          else if (result.state === "ready") status.hidden = true;
            else if (result.state === "error") showStatus(`${result.character} model failed to load. Check the connection and try reloading.`, true);
        },
      });
      renderOptions();
      cards.addEventListener("click", async event => {
        const delBtn = event.target.closest("[data-delete-vrm]");
        if (delBtn) {
          event.stopPropagation();
          const delId = delBtn.dataset.deleteVrm;
          await vrmStore.deleteCustomVrm(delId).catch(() => {});
          customVrms = await vrmStore.listCustomVrms();
          if (draftAppearance.characterId === delId) {
            const fallback = builtInCharacters[0];
            draftAppearance = { ...draftAppearance, characterId: fallback.id, outfitId: fallback.outfitId, customVrmName: undefined };
            studioPreview.setCharacter(fallback.id, draftAppearance);
          }
          renderOptions();
          if (vrmUploadStatus) vrmUploadStatus.textContent = "Custom .VRM avatar removed.";
          showToast("Custom .VRM avatar removed.", "info");
          return;
        }
        const button = event.target.closest("[data-character-id]"); if (!button) return;
        const character = allCharacters().find(item => item.id === button.dataset.characterId); if (!character) return;
        draftAppearance = { ...draftAppearance, characterId: character.id, outfitId: character.outfitId, hairColor: character.defaultHair || "midnight", eyeColor: character.defaultEye || "ocean", customVrmName: character.isCustomVrm ? character.name : undefined };
        renderOptions(); studioPreview.setCharacter(character.id, draftAppearance);
        showToast(`Switched base avatar to ${character.name}. Tap Save Fit to keep!`, "info", 2000);
      });
      vrmFileInput?.addEventListener("change", async () => {
        const file = vrmFileInput.files?.[0];
        vrmFileInput.value = "";
        if (!file) return;
        if (vrmUploadStatus) vrmUploadStatus.textContent = `Importing ${file.name}…`;
        try {
          const saved = await vrmStore.saveCustomVrm(file);
          customVrms = await vrmStore.listCustomVrms();
          draftAppearance = { ...draftAppearance, characterId: saved.id, outfitId: "skyline-bomber", customVrmName: saved.name };
          renderOptions();
          studioPreview.setCharacter(saved.id, draftAppearance);
          if (vrmUploadStatus) vrmUploadStatus.textContent = `✨ Imported "${saved.name}"! Click Save Fit to explore Shanghai with this VRM!`;
          showToast(`✨ Imported "${saved.name}"! Click Save Fit to wear it.`, "success");
        } catch (err) {
          if (vrmUploadStatus) vrmUploadStatus.textContent = `⚠ ${err.message || "Could not import .VRM file."}`;
          showToast(`⚠ ${err.message || "Could not import .VRM file."}`, "error");
        }
      });

      // Custom Shirt Designer live inputs
      designNameInput?.addEventListener("input", () => {
        shirtDraft.name = designNameInput.value.slice(0, 22);
        applyShirtDesignLive();
      });
      designBasePicker?.addEventListener("input", () => {
        shirtDraft.color = designBasePicker.value;
        renderShirtDesigner();
        applyShirtDesignLive();
      });
      designAccentPicker?.addEventListener("input", () => {
        shirtDraft.accent = designAccentPicker.value;
        renderShirtDesigner();
        applyShirtDesignLive();
      });
      designEmblemInput?.addEventListener("input", () => {
        shirtDraft.emblem = designEmblemInput.value.slice(0, 4);
        renderShirtDesigner();
        applyShirtDesignLive();
      });
      designSaveBtn?.addEventListener("click", () => {
        const name = (designNameInput?.value || shirtDraft.name || "").trim().slice(0, 22) || "My Custom Tee";
        const newShirt = {
          id: `custom:${Date.now()}`,
          name,
          style: "custom",
          pattern: shirtDraft.pattern,
          color: shirtDraft.color,
          accent: shirtDraft.accent,
          emblem: shirtDraft.emblem,
          priceType: "free",
          priceLabel: "CUSTOM",
        };
        const p = getProfile();
        const nextCustomShirts = [newShirt, ...(p.customShirts || [])].slice(0, 16);
        draftAppearance.topId = newShirt.id;
        draftAppearance.customTop = newShirt;
        updateProfile({ customShirts: nextCustomShirts, appearance: { ...draftAppearance } });
        renderOutfits();
        studioPreview?.setAppearance(draftAppearance);
        switchStudioTab("top");
        if (saveStatusEl) saveStatusEl.textContent = `✨ Created "${name}" and added to My Wardrobe!`;
        showToast(`✨ Saved "${name}" to your Shirts closet!`, "success", 2800);
      });
      designResetBtn?.addEventListener("click", () => {
        shirtDraft = { name: "My Custom Tee", color: "#2563eb", accent: "#ffffff", pattern: "hoodie", emblem: "你好" };
        if (designNameInput) designNameInput.value = shirtDraft.name;
        if (designEmblemInput) designEmblemInput.value = shirtDraft.emblem;
        renderShirtDesigner();
        applyShirtDesignLive();
      });

      // Save Current Fit slot
      saveFitSlotBtn?.addEventListener("click", () => {
        const p = getProfile();
        const existing = p.savedFits || [];
        const rawName = (savedFitNameInput?.value || "").trim().slice(0, 24);
        const name = rawName || `My Fit #${existing.length + 1}`;
        const snapshot = { ...draftAppearance };
        const newFit = { id: `fit_${Date.now()}`, name, appearance: snapshot };
        const nextFits = [newFit, ...existing].slice(0, 12);
        updateProfile({ savedFits: nextFits });
        if (savedFitNameInput) savedFitNameInput.value = "";
        renderSavedFits();
        if (saveStatusEl) saveStatusEl.textContent = `✨ Saved "${name}" to My Fits!`;
        showToast(`✨ Saved "${name}" to My Fits!`, "success", 2400);
      });

      document.querySelector("#character-view").addEventListener("click", event => {
        // Jump between studio tabs (e.g. "🎨 Design Shirt" button inside Shirts tab)
        const jumpTab = event.target.closest("[data-jump-studio-tab]");
        if (jumpTab) {
          const target = jumpTab.dataset.jumpStudioTab;
          switchStudioTab(target);
          if (target === "design") { renderShirtDesigner(); applyShirtDesignLive(); }
          return;
        }
        // Delete custom designed shirt
        const delCustomBtn = event.target.closest("[data-delete-custom-shirt]");
        if (delCustomBtn) {
          event.stopPropagation();
          const delId = delCustomBtn.dataset.deleteCustomShirt;
          const p = getProfile();
          const nextCustom = (p.customShirts || []).filter(s => s.id !== delId);
          if (draftAppearance.topId === delId) {
            draftAppearance.topId = "none";
            draftAppearance.customTop = null;
            studioPreview?.setAppearance(draftAppearance);
          }
          updateProfile({ customShirts: nextCustom });
          renderOutfits();
          showToast("Deleted custom shirt from your wardrobe.", "info", 2000);
          return;
        }
        // Wear or delete Saved Fit
        const wearFitBtn = event.target.closest("[data-wear-saved-fit]");
        if (wearFitBtn) {
          const fit = (getProfile().savedFits || []).find(f => f.id === wearFitBtn.dataset.wearSavedFit);
          if (fit?.appearance) {
            const prevChar = draftAppearance.characterId;
            draftAppearance = { ...draftAppearance, ...fit.appearance };
            renderOptions();
            if (prevChar !== draftAppearance.characterId) studioPreview?.setCharacter(draftAppearance.characterId, draftAppearance);
            else studioPreview?.setAppearance(draftAppearance);
            if (saveStatusEl) saveStatusEl.textContent = `✨ Wearing "${fit.name}"! Tap Save Fit or Play →`;
            showToast(`✨ Wearing "${fit.name}"!`, "success", 2200);
          }
          return;
        }
        const delFitBtn = event.target.closest("[data-delete-saved-fit]");
        if (delFitBtn) {
          const delId = delFitBtn.dataset.deleteSavedFit;
          const p = getProfile();
          updateProfile({ savedFits: (p.savedFits || []).filter(f => f.id !== delId) });
          renderSavedFits();
          showToast("Removed saved fit.", "info", 1800);
          return;
        }
        // Custom Shirt Designer swatches & chips
        const dBase = event.target.closest("[data-design-base]");
        if (dBase) { shirtDraft.color = dBase.dataset.designBase; renderShirtDesigner(); applyShirtDesignLive(); return; }
        const dAccent = event.target.closest("[data-design-accent]");
        if (dAccent) { shirtDraft.accent = dAccent.dataset.designAccent; renderShirtDesigner(); applyShirtDesignLive(); return; }
        const dPat = event.target.closest("[data-design-pattern]");
        if (dPat) { shirtDraft.pattern = dPat.dataset.designPattern; renderShirtDesigner(); applyShirtDesignLive(); return; }
        const dEmb = event.target.closest("[data-design-emblem]");
        if (dEmb) {
          shirtDraft.emblem = dEmb.dataset.designEmblem;
          if (designEmblemInput) designEmblemInput.value = shirtDraft.emblem;
          renderShirtDesigner();
          applyShirtDesignLive();
          return;
        }

        const fitTile = event.target.closest("[data-fit-slot]");
        if (fitTile) {
          const slot = fitTile.dataset.fitSlot;
          const val = fitTile.dataset.fitValue;
          // Toggle: tapping an already-equipped item removes it ("none")
          if ((draftAppearance[slot] || "none") === val && val !== "none") {
            draftAppearance[slot] = "none";
            if (slot === "topId") draftAppearance.customTop = null;
            if (saveStatusEl) saveStatusEl.textContent = "Removed item. Tap Save Fit or Play → when ready.";
          } else {
            draftAppearance[slot] = val;
            if (slot === "topId") {
              if (val.startsWith("custom:")) {
                const found = (getProfile().customShirts || []).find(s => s.id === val);
                draftAppearance.customTop = found || null;
              } else {
                draftAppearance.customTop = null;
              }
            }
          }
          renderOutfits();
          studioPreview.setAppearance(draftAppearance);
          return;
        }
        const presetChip = event.target.closest("[data-fit-preset]");
        if (presetChip) {
          const preset = FREE_STARTER_PRESETS.find(p => p.id === presetChip.dataset.fitPreset);
          if (preset) {
            Object.assign(draftAppearance, preset.fit, { customTop: null });
            renderOutfits();
            studioPreview.setAppearance(draftAppearance);
            if (saveStatusEl) saveStatusEl.textContent = `Applied "${preset.label}" starter look! Tap Save Fit to keep.`;
          }
          return;
        }
        const swatch = event.target.closest("[data-appearance-kind]");
        if (swatch) { draftAppearance[swatch.dataset.appearanceKind] = swatch.dataset.appearanceValue; renderOptions(); studioPreview.setAppearance(draftAppearance); }
        const emote = event.target.closest("[data-preview-animation]");
        if (emote) {
          document.querySelectorAll("[data-preview-animation]").forEach(b => b.classList.toggle("is-active", b === emote));
          studioPreview.setAnimation(emote.dataset.previewAnimation);
        }
        if (event.target.closest("#retry-character-load")) studioPreview.setCharacter(draftAppearance.characterId, draftAppearance);
      });
      buyBar?.addEventListener("click", async event => {
        if (event.target.closest("[data-remove-all-locked]")) {
          draftAppearance = sanitizeAppearanceForPlay(draftAppearance);
          renderOutfits();
          studioPreview.setAppearance(draftAppearance);
          if (saveStatusEl) saveStatusEl.textContent = "Removed all locked try-on items.";
          showToast("✕ Removed all locked try-on items.", "info", 2000);
          return;
        }
        const cancelTryOnBtn = event.target.closest("[data-remove-tryon-slot]");
        if (cancelTryOnBtn) {
          const slot = cancelTryOnBtn.dataset.removeTryonSlot;
          const savedApp = getProfile().appearance || {};
          const prevId = savedApp[slot] || "none";
          const prevItem = getWardrobeItem(slot, prevId);
          draftAppearance[slot] = prevItem && isItemOwned(slot, prevItem) ? prevId : "none";
          renderOutfits();
          studioPreview.setAppearance(draftAppearance);
          if (saveStatusEl) saveStatusEl.textContent = "Removed try-on item.";
          showToast("✕ Removed try-on item.", "info", 2000);
          return;
        }
        const coinBtn = event.target.closest("[data-unlock-coin-id]");
        if (coinBtn) {
          const slot = coinBtn.dataset.unlockCoinSlot;
          const item = getWardrobeItem(slot, coinBtn.dataset.unlockCoinId);
          const p = getProfile();
          if ((p.coins || 0) < (item.coins || 0)) {
            const msg = `Need ◉ ${item.coins} coins (you have ◉ ${p.coins || 0}). Study Chinese or collect plaza stars!`;
            if (saveStatusEl) saveStatusEl.textContent = msg;
            showToast(`🔒 ${msg}`, "warning", 3200);
            return;
          }
          const nextOwned = [...new Set([...(p.ownedItems || []), itemKey(slot, item)])];
          updateProfile({ coins: (p.coins || 0) - item.coins, ownedItems: nextOwned });
          renderOutfits();
          const okMsg = `✓ Unlocked ${item.name} with ◉ ${item.coins} Coins! Tap Save Fit to wear it.`;
          if (saveStatusEl) saveStatusEl.textContent = okMsg;
          showToast(okMsg, "success", 3200);
          return;
        }
        const testBtn = event.target.closest("[data-test-unlock-key]");
        if (testBtn && isLocalHost) {
          const p = getProfile();
          const nextOwned = [...new Set([...(p.ownedItems || []), testBtn.dataset.testUnlockKey])];
          updateProfile({ ownedItems: nextOwned });
          renderOutfits();
          const msg = `🧪 Localhost Preview Unlocked: ${testBtn.dataset.testUnlockName}!`;
          if (saveStatusEl) saveStatusEl.textContent = msg;
          showToast(msg, "success", 2800);
          return;
        }
        const paidBtn = event.target.closest("[data-buy-item-key]");
        if (paidBtn) {
          const key = paidBtn.dataset.buyItemKey;
          const name = paidBtn.dataset.buyItemName;
          const price = paidBtn.dataset.buyItemPrice;
          if (!paymentsEnabled || !supabaseClient) {
            const msg = `Stripe checkout ready for ${name} (${price}). Enable VITE_PAYMENTS_ENABLED=true & Stripe keys for live cards.`;
            if (saveStatusEl) saveStatusEl.textContent = msg;
            showToast(`💳 ${msg}`, "info", 3800);
            return;
          }
          const { data: sess } = await supabaseClient.auth.getSession();
          if (!sess?.session) {
            const msg = "Sign in through your Player Profile first so your purchase saves to your account.";
            if (saveStatusEl) saveStatusEl.textContent = msg;
            showToast(`🔒 ${msg}`, "warning", 3600);
            return;
          }
          paidBtn.disabled = true;
          paidBtn.textContent = "Opening Stripe…";
          try {
            const { data, error } = await supabaseClient.functions.invoke("create-checkout", { body: { product_key: key } });
            if (error) throw error;
            if (data?.url?.startsWith("https://checkout.stripe.com/")) { window.location.assign(data.url); return; }
            throw new Error("Stripe checkout URL missing.");
          } catch (err) {
            const msg = `Checkout error: ${err.message || "Stripe not deployed yet."}`;
            if (saveStatusEl) saveStatusEl.textContent = msg;
            showToast(`⚠ ${msg}`, "error", 3600);
            renderBuyBar();
          }
        }
      });
      document.querySelector("#randomize-appearance")?.addEventListener("click", () => {
        const pick = arr => arr[Math.floor(Math.random() * arr.length)];
        const ownedOrFree = (slot, list) => {
          const avail = list.filter(i => isItemOwned(slot, i));
          return avail.length ? avail : list.slice(0, 1);
        };
        const ownedTopList = [...ownedOrFree("topId", wardrobeTops), ...(getProfile().customShirts || [])];
        const chosenTop = pick(ownedTopList);
        draftAppearance = {
          ...draftAppearance,
          topId: chosenTop.id,
          customTop: String(chosenTop.id).startsWith("custom:") ? chosenTop : null,
          bottomId: pick(ownedOrFree("bottomId", wardrobeBottoms)).id,
          shoesId: pick(ownedOrFree("shoesId", wardrobeShoes)).id,
          hairColor: pick(Object.keys(hairColors)),
          eyeColor: pick(Object.keys(eyeColors)),
          accessoryId: pick(ownedOrFree("accessoryId", wardrobeHeadwear)).id,
          backGearId: pick(ownedOrFree("backGearId", wardrobeBackGear)).id,
        };
        renderOptions();
        studioPreview.setAppearance(draftAppearance);
        if (saveStatusEl) saveStatusEl.textContent = "🎲 Random owned fit generated! Tap Save Fit or Play →";
        showToast("🎲 Random owned fit generated! Tap Save Fit to keep it.", "info", 2200);
      });
      function sanitizeAppearanceForPlay(appearance) {
        const savedApp = getProfile().appearance || {};
        const clean = { ...appearance };
        for (const slot of ["topId", "bottomId", "shoesId", "accessoryId", "backGearId"]) {
          const curId = clean[slot] || "none";
          if (slot === "topId" && String(curId).startsWith("custom:")) continue;
          const curItem = getWardrobeItem(slot, curId);
          if (curItem && !isItemOwned(slot, curItem)) {
            const prevId = savedApp[slot] || "none";
            const prevItem = getWardrobeItem(slot, prevId);
            clean[slot] = prevItem && isItemOwned(slot, prevItem) ? prevId : "none";
          }
        }
        return clean;
      }
      const saveBtnEl = document.querySelector("#save-appearance");
      function commitSaveFit(goWorld = false) {
        // Auto-persist an unsaved custom shirt draft when saving fit
        if (draftAppearance.topId === "custom:draft" && draftAppearance.customTop) {
          const p = getProfile();
          const persisted = { ...draftAppearance.customTop, id: `custom:${Date.now()}`, priceType: "free", priceLabel: "CUSTOM" };
          updateProfile({ customShirts: [persisted, ...(p.customShirts || [])].slice(0, 16) });
          draftAppearance.topId = persisted.id;
          draftAppearance.customTop = persisted;
        }
        const locked = getLockedEquippedItems();
        if (locked.length) {
          if (goWorld) {
            const cleanFit = sanitizeAppearanceForPlay(draftAppearance);
            draftAppearance = { ...cleanFit };
            updateProfile({ appearance: cleanFit, color: currentCharacter().palette.top });
            renderOptions();
            studioPreview?.setAppearance(draftAppearance);
            if (saveStatusEl) saveStatusEl.textContent = "Entered Social World with your owned/free items (unowned try-on items were skipped).";
            showToast("Entering Social World with your owned outfit (locked try-on items skipped).", "info", 2800);
            history.replaceState(null, "", "#world");
            navigate("world");
            return true;
          }
          const names = locked.map(x => `${x.item.name} (${x.item.priceLabel})`).join(", ");
          const msg = `🔒 Purchase or unlock first before saving: ${names}`;
          if (saveStatusEl) saveStatusEl.textContent = msg;
          showToast(msg, "warning", 3600);
          renderBuyBar();
          buyBar?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          return false;
        }
        updateProfile({ appearance: { ...draftAppearance }, color: currentCharacter().palette.top });
        if (saveStatusEl) saveStatusEl.textContent = "✓ Saved successfully! Your fit is live in Social World.";
        flashButton(saveBtnEl, "✓ Saved!");
        if (goWorld) {
          showToast("✓ Fit saved! Entering Social World…", "success", 2200);
          history.replaceState(null, "", "#world");
          navigate("world");
        } else {
          showToast("✓ Fit saved successfully! Ready to wear in Social World.", "success", 2800);
        }
        return true;
      }
      saveBtnEl.addEventListener("click", () => commitSaveFit(false));
      document.querySelector("#save-and-play")?.addEventListener("click", () => commitSaveFit(true));
      document.querySelector("#studio-back-to-game")?.addEventListener("click", () => commitSaveFit(true));
      studioRefresh = () => { renderOutfits(); syncCloudOwned(); };
      window.addEventListener("worldmates:wardrobe-updated", () => {
        const saved = getProfile().appearance || {};
        const prevChar = draftAppearance.characterId;
        draftAppearance = { ...draftAppearance, ...saved };
        renderOptions();
        if (saved.characterId && saved.characterId !== prevChar) studioPreview?.setCharacter(draftAppearance.characterId, draftAppearance);
        else studioPreview?.setAppearance(draftAppearance);
      });
      window.addEventListener("lantern:profile", () => renderOutfits());
      window.addEventListener("worldmates:entitlements-refresh", () => syncCloudOwned());
      supabaseClient?.auth.onAuthStateChange(() => { cloudOwnedKeys = new Set(); syncCloudOwned(); });
      syncCloudOwned();
      document.querySelector("#cancel-appearance")?.addEventListener("click", () => {
        const saved = getProfile().appearance || {};
        draftAppearance = sanitizeAppearanceForPlay({
          characterId: "boy-base", outfitId: "cloud-campus", topId: "none", bottomId: "none", shoesId: "none",
          hairColor: "midnight", skinTone: "warm", eyeColor: "ocean", accessoryId: "none", backGearId: "none", customTop: null,
          ...saved
        });
        renderOptions();
        studioPreview.setCharacter(draftAppearance.characterId, draftAppearance);
        if (saveStatusEl) saveStatusEl.textContent = "✕ Cancelled — reverted to your last saved fit.";
        showToast("✕ Cancelled — restored your last saved fit.", "info", 2200);
      });
      document.querySelector("#reset-appearance").addEventListener("click", () => {
        const character = currentCharacter();
        draftAppearance = { characterId: character.id, outfitId: character.outfitId, topId: "none", bottomId: "none", shoesId: "none", hairColor: character.defaultHair || "midnight", skinTone: "warm", eyeColor: character.defaultEye || "ocean", accessoryId: "none", backGearId: "none", customTop: null };
        renderOptions(); studioPreview.setCharacter(character.id, draftAppearance);
        document.querySelector("#studio-save-status").textContent = "All clothes taken off — back to clean base avatar.";
        showToast("↺ Took off all clothes — tap Save Fit to keep.", "info", 2400);
      });
      document.querySelector("#studio-save-status").textContent = "Your personal closet shows only items you own. Visit Fashion Shop to buy new clothes!";
    }).catch(error => {
      const status = document.querySelector("#character-preview-loading");
      status.hidden = false; status.textContent = `Character studio could not start: ${error.message}`;
    });
    return studioPromise;
  }

  function welcomeAppearance(characterId) {
    const defaults = {
      "boy-base": { outfitId: "cloud-campus", hairColor: "midnight", eyeColor: "ocean" },
      "girl-base": { outfitId: "cloud-campus", hairColor: "espresso", eyeColor: "ocean" },
    };
    return { characterId, ...(defaults[characterId] || defaults["boy-base"]), topId: "none", bottomId: "none", shoesId: "none", skinTone: "warm", accessoryId: "none", backGearId: "none" };
  }

  function ensureWelcomeFlow() {
    if (welcomeFlowRoot) return welcomeFlowRoot;
    welcomeFlowRoot = document.createElement("div");
    welcomeFlowRoot.id = "welcome-flow";
    welcomeFlowRoot.className = "welcome-flow-backdrop";
    welcomeFlowRoot.hidden = true;
    document.body.append(welcomeFlowRoot);
    welcomeFlowRoot.addEventListener("click", event => {
      const choice = event.target.closest("[data-welcome-avatar]");
      if (choice) { welcomeDraftName = welcomeFlowRoot.querySelector("#welcome-player-name")?.value || welcomeDraftName; welcomeAvatarId = choice.dataset.welcomeAvatar; renderWelcomeFlow(); return; }
      if (event.target.closest("[data-welcome-skip]")) {
        if (!welcomeFlowReplay) updateProfile({ onboardingComplete: true, worldTutorialComplete: true });
        welcomeFlowRoot.hidden = true;
        welcomePreview?.setVisible(false);
        return;
      }
      if (event.target.closest("[data-welcome-back]")) { welcomeFlowStep = welcomeFlowStep === "explore" ? "controls" : "setup"; renderWelcomeFlow(); return; }
      if (event.target.closest("[data-welcome-next]")) {
        if (welcomeFlowStep === "setup") {
          const nameInput = welcomeFlowRoot.querySelector("#welcome-player-name");
          const name = String(welcomeDraftName || nameInput?.value || "").trim().slice(0, 18);
          const status = welcomeFlowRoot.querySelector("[data-welcome-status]");
          if (name.length < 2) { if (status) status.textContent = "Enter a name with at least 2 letters, or choose Skip for now."; nameInput?.focus(); return; }
          const character = characterData.freeCharacters.find(item => item.id === welcomeAvatarId) || characterData.freeCharacters[0];
          updateProfile({ name, color: character.palette.top, appearance: welcomeAppearance(character.id) });
          welcomeFlowStep = "controls";
        } else if (welcomeFlowStep === "controls") welcomeFlowStep = "explore";
        else {
          updateProfile({ onboardingComplete: true, worldTutorialComplete: true });
          welcomeFlowRoot.hidden = true;
          welcomePreview?.setVisible(false);
          if (!welcomeFlowReplay) { history.replaceState(null, "", "#world"); navigate("world"); }
          welcomeFlowReplay = false;
          return;
        }
        renderWelcomeFlow();
      }
    });
    welcomeFlowRoot.addEventListener("input", event => {
      if (event.target.id === "welcome-player-name") welcomeDraftName = event.target.value;
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !welcomeFlowRoot.hidden) {
        if (!welcomeFlowReplay) updateProfile({ onboardingComplete: true, worldTutorialComplete: true });
        welcomeFlowRoot.hidden = true;
        welcomePreview?.setVisible(false);
      }
    });
    return welcomeFlowRoot;
  }

  function renderWelcomeFlow() {
    const root = ensureWelcomeFlow(), profile = getProfile();
    welcomePreview?.dispose(); welcomePreview = null;
    const steps = { setup: 1, controls: 2, explore: 3 };
    const step = steps[welcomeFlowStep] || 1;
    const names = { "boy-base": "Boy", "girl-base": "Girl" };
    const content = welcomeFlowStep === "setup" ? `<p class="welcome-flow-kicker">YOUR WORLDMATES JOURNEY</p><h2>First, create your explorer</h2><p class="welcome-flow-copy">Pick a name and a starter avatar. You can change your look later in Character Studio.</p><label class="welcome-name-label" for="welcome-player-name">Player name</label><input id="welcome-player-name" maxlength="18" minlength="2" autocomplete="nickname" placeholder="At least 2 letters" value="${escapeHtml(welcomeDraftName)}" /><div class="welcome-avatar-layout"><div><p class="welcome-avatar-label">Choose your avatar</p><div class="welcome-avatar-grid">${characterData.freeCharacters.map(character => `<button type="button" class="welcome-avatar-choice ${character.id === welcomeAvatarId ? "selected" : ""}" data-welcome-avatar="${escapeHtml(character.id)}" style="--avatar-hair:${escapeHtml(character.palette.hair)};--avatar-clothes:${escapeHtml(character.palette.top)}"><span class="welcome-avatar-art" aria-hidden="true"><i></i></span><b>${names[character.id] || escapeHtml(character.name)}</b><small>${escapeHtml(character.presentation)} · free</small></button>`).join("")}</div></div><div class="welcome-avatar-preview"><canvas id="welcome-avatar-canvas" aria-label="Selected 3D avatar preview"></canvas><span id="welcome-avatar-loading" role="status">Loading your 3D avatar…</span></div></div><p class="welcome-flow-status" data-welcome-status role="status"></p><button class="welcome-flow-primary" data-welcome-next>Save and learn how to play <span>→</span></button>` : welcomeFlowStep === "controls" ? `<p class="welcome-flow-kicker">QUICK GUIDE · ${step}/3</p><h2>Move around the world</h2><p class="welcome-flow-copy">On a computer, use <b>W A S D</b> to walk, <b>Shift</b> to run, and <b>Space</b> to jump. On a phone, drag the left joystick; drag the world to look around.</p><div class="welcome-tip-card"><span>🎮</span><b>Easy to take over</b><small>Use the map or school quest button to get a walking route. Touch the joystick any time to stop auto-walking.</small></div><button class="welcome-flow-back" data-welcome-back>← Back to avatar</button><button class="welcome-flow-primary" data-welcome-next>Next: explore and interact <span>→</span></button>` : `<p class="welcome-flow-kicker">QUICK GUIDE · ${step}/3</p><h2>Explore, learn, and earn</h2><p class="welcome-flow-copy">Walk near a glowing place and tap <b>Explore</b> (or press <b>E</b>). At a house, choose <b>Open door &amp; enter</b>.</p><div class="welcome-tip-card"><span>🎒</span><b>Your first school day</b><small>Follow the mission card: register for class, study 8 words, pass the exam, then order lunch in Chinese. Earn XP, coins, a badge, and the Campus Library.</small></div><button class="welcome-flow-back" data-welcome-back>← Back to controls</button><button class="welcome-flow-primary" data-welcome-next>${welcomeFlowReplay ? "Done" : "Enter Worldmates"} <span>→</span></button>`;
    root.innerHTML = `<section class="welcome-flow-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-flow-title"><button class="welcome-flow-skip" type="button" data-welcome-skip>${welcomeFlowReplay ? "Close" : "Skip"}</button><div class="welcome-flow-progress" aria-label="Step ${step} of 3">${[1, 2, 3].map(value => `<i class="${value <= step ? "active" : ""}"></i>`).join("")}</div><span class="welcome-flow-mark">友</span><h1 class="welcome-flow-title" id="welcome-flow-title">Welcome to Worldmates</h1>${content}</section>`;
    root.hidden = false;
    if (welcomeFlowStep === "setup") {
      const canvas = root.querySelector("#welcome-avatar-canvas"), loading = root.querySelector("#welcome-avatar-loading"), characterId = welcomeAvatarId;
      import("./components/Character/characterPreview.js").then(({ createCharacterPreview }) => {
        if (!canvas.isConnected || welcomeAvatarId !== characterId || welcomeFlowStep !== "setup") return;
        welcomePreview = createCharacterPreview(canvas, { characterId, appearance: welcomeAppearance(characterId), cameraDistance: 4.3, onStatus: result => {
          if (!loading?.isConnected) return;
          loading.textContent = result.state === "ready" ? `${names[characterId] || "Avatar"} is ready` : result.state === "error" ? "Preview unavailable; your avatar will still load in the world." : `Loading ${names[characterId] || "avatar"}…`;
          loading.classList.toggle("is-ready", result.state === "ready");
        } });
      }).catch(() => { if (loading?.isConnected) loading.textContent = "Preview unavailable; your avatar will still load in the world."; });
    }
  }

  function startWelcomeFlow(step = "setup", replay = false) {
    welcomeFlowStep = step; welcomeFlowReplay = replay;
    const profile = getProfile();
    welcomeAvatarId = profile.appearance?.characterId || "boy-base";
    welcomeDraftName = profile.name === "Little learner" ? "" : profile.name;
    renderWelcomeFlow();
  }

  function maybeStartWelcomeFlow() {
    if (location.hash.startsWith("#verify")) return;
    const profile = getProfile();
    const freshPlayer = profile.name === "Little learner" && profile.xp === 0 && profile.lessons === 0 && !profile.classroomEnrollment;
    if (!profile.onboardingComplete && freshPlayer) startWelcomeFlow("setup", false);
  }

  document.addEventListener("click", event => {
    if (event.target.closest("[data-tutorial-replay]")) startWelcomeFlow("controls", true);
  });

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(error => console.warn("Little Lantern offline support could not start.", error));
  }

  // 1-Tap PWA Install App button + iOS/Android visual guide modal
  let deferredInstallPrompt = null;
  const installBtn = document.querySelector("#install-worldmates-btn");
  const isStandaloneApp = () =>
    window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true
    || Boolean(window.Capacitor?.isNativePlatform?.());

  if (installBtn && isStandaloneApp()) installBtn.hidden = true;

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if (installBtn && !isStandaloneApp()) {
      installBtn.hidden = false;
      installBtn.textContent = "📲 Install App (1-Tap)";
    }
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (installBtn) installBtn.hidden = true;
    showToast("🎉 Worldmates installed on your Home Screen!", "success", 3400);
  });

  function openInstallGuideModal() {
    document.querySelector(".install-guide-backdrop")?.remove();
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const wrap = document.createElement("div");
    wrap.className = "install-guide-backdrop";
    wrap.innerHTML = `
      <section class="install-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="install-guide-title">
        <button type="button" class="install-guide-close" aria-label="Close">×</button>
        <div class="install-guide-head">
          <span class="brand-mark">友</span>
          <div>
            <p class="eyebrow">PLAY FULL-SCREEN LIKE A NATIVE APP</p>
            <h2 id="install-guide-title">Install Worldmates on Your Phone</h2>
          </div>
        </div>
        <p class="install-guide-intro">Installing adds the <b>Worldmates</b> icon to your Home Screen and removes browser bars so the 3D world and floating joystick feel like a real app!</p>
        <div class="install-guide-steps">
          <div class="install-step-card ${isIOS ? "is-highlighted" : ""}">
            <b>🍎 On iPhone / iPad (Safari)</b>
            <ol>
              <li>Tap the <b>Share</b> icon (<code>↑</code>) at the bottom of Safari.</li>
              <li>Scroll down and tap <b>“Add to Home Screen”</b>.</li>
              <li>Tap <b>Add</b>, then open <b>Worldmates</b> from your Home Screen!</li>
            </ol>
          </div>
          <div class="install-step-card ${!isIOS ? "is-highlighted" : ""}">
            <b>🤖 On Android (Chrome)</b>
            <ol>
              <li>Tap the <b><code>⋮</code></b> menu button in the top-right corner of Chrome.</li>
              <li>Tap <b>“Install app”</b> (or <b>“Add to Home screen”</b>).</li>
              <li>Tap <b>Install</b> to launch full-screen anytime!</li>
            </ol>
          </div>
        </div>
        <button type="button" class="primary-btn install-guide-done">Got it!</button>
      </section>`;
    document.body.appendChild(wrap);
    wrap.addEventListener("click", e => {
      if (e.target === wrap || e.target.closest(".install-guide-close,.install-guide-done")) wrap.remove();
    });
  }

  installBtn?.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice.catch(() => null);
      deferredInstallPrompt = null;
      if (choice?.outcome === "accepted") {
        showToast("📲 Installing Worldmates to your Home Screen…", "success", 3200);
        return;
      }
    }
    openInstallGuideModal();
  });

  // Handle Stripe Checkout return query params (?checkout=success or ?checkout=cancelled)
  const searchParams = new URLSearchParams(window.location.search);
  const checkoutState = searchParams.get("checkout");
  if (checkoutState === "success") {
    showToast("✓ Payment successful! Syncing your Coins & unlocks…", "success", 4200);
    window.dispatchEvent(new CustomEvent("worldmates:entitlements-refresh"));
    setTimeout(() => window.dispatchEvent(new CustomEvent("worldmates:entitlements-refresh")), 1500);
    setTimeout(() => window.dispatchEvent(new CustomEvent("worldmates:entitlements-refresh")), 4500);
    history.replaceState(null, "", `${window.location.pathname}${window.location.hash || "#home"}`);
  } else if (checkoutState === "cancelled") {
    showToast("Checkout was cancelled. No payment was taken.", "info", 3200);
    history.replaceState(null, "", `${window.location.pathname}${window.location.hash || "#home"}`);
  }

  navigate(location.hash.slice(1) || "home");
  maybeStartWelcomeFlow();
})();
