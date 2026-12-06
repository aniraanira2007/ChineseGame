import * as THREE from "three";
import { getProfile, updateProfile } from "../profile.js";
import { speakMandarin } from "../utils/mandarinVoice.js";
import { showToast } from "../utils/toast.js";
import { openBuyCoinsModal } from "../utils/coinUpsellModal.js";
import { audio } from "../audioEngine.js";

const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const PET_CATALOG = [
  { id: "baby-panda", icon: "🐼", name: "Baozi · 包子",   species: "Baby Panda",   coins: 0,  phrase: "小熊猫真可爱！", py: "Xiǎo xióngmāo zhēn kě'ài!", en: "Baby panda is so cute!" },
  { id: "shiba-inu",  icon: "🐕", name: "Mochi · 麻薯",   species: "Shiba Inu",    coins: 40, phrase: "小狗很开心！",   py: "Xiǎogǒu hěn kāixīn!",       en: "The puppy is so happy!" },
  { id: "calico-cat", icon: "🐱", name: "Naiyou · 奶油",  species: "Calico Cat",   coins: 50, phrase: "猫咪喜欢你！",   py: "Māomī xǐhuan nǐ!",          en: "Kitty likes you!" },
  { id: "red-panda",  icon: "🦊", name: "Hongdou · 红豆", species: "Red Panda",    coins: 60, phrase: "小浣熊饿了吗？", py: "Xiǎo huànxióng è le ma?",   en: "Is the red panda hungry?" },
];

// ============================================================================
// 1. RIDEABLE 3D SHANGHAI E-SCOOTER
// ============================================================================
export function createScooterController(player) {
  const scooter = new THREE.Group();
  scooter.name = "ShanghaiEScooter";
  scooter.visible = false;

  const bodyMat = new THREE.MeshStandardMaterial({ color: "#14b8a6", roughness: 0.3, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.6 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.25, metalness: 0.8 });
  const basketMat = new THREE.MeshStandardMaterial({ color: "#d97706", roughness: 0.8 });

  // Deck / footboard
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 1.38), bodyMat);
  deck.position.set(0, 0.24, 0.05);
  scooter.add(deck);

  // Rear mudguard + glowing red tail light
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.34), bodyMat);
  guard.position.set(0, 0.42, -0.56);
  scooter.add(guard);
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.05), new THREE.MeshBasicMaterial({ color: "#ff2a55" }));
  tailLight.position.set(0, 0.48, -0.74);
  scooter.add(tailLight);

  // Front steering column + handlebars
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 10), chromeMat);
  stem.position.set(0, 0.72, 0.56);
  stem.rotation.x = -0.18;
  scooter.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.66, 8), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.16, 0.48);
  scooter.add(bar);

  // Cute front wicker basket + LED headlight
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.26), basketMat);
  basket.position.set(0, 0.94, 0.70);
  scooter.add(basket);
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: "#fef08a" }));
  headlight.position.set(0, 0.80, 0.74);
  scooter.add(headlight);

  // Twin spinning wheels
  const wheelGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.14, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const frontWheel = new THREE.Mesh(wheelGeo, darkMat);
  frontWheel.position.set(0, 0.20, 0.64);
  const rearWheel = new THREE.Mesh(wheelGeo, darkMat);
  rearWheel.position.set(0, 0.20, -0.54);
  scooter.add(frontWheel, rearWheel);

  player.add(scooter);
  let riding = false;

  function setRiding(next, isInsideRoom = false) {
    if (next && isInsideRoom) {
      showToast("🛵 Step outside into Shanghai to ride your E-Scooter!", "info", 2200);
      return false;
    }
    riding = Boolean(next);
    scooter.visible = riding;
    if (riding) {
      audio.playFortuneBell?.();
      showToast("🛵 Ding-ding! Riding Shanghai E-Scooter (1.8x speed · Press R to park)", "success", 2400);
    }
    return riding;
  }

  function update(dt, speedLen, turnInput, isInsideRoom) {
    if (riding && isInsideRoom) {
      riding = false;
      scooter.visible = false;
    }
    if (!riding) return;
    frontWheel.rotation.x += speedLen * dt * 4.5;
    rearWheel.rotation.x += speedLen * dt * 4.5;
    scooter.rotation.z = THREE.MathUtils.lerp(scooter.rotation.z, -turnInput * 0.14, 1 - Math.exp(-10 * dt));
  }

  return {
    toggle: isInsideRoom => setRiding(!riding, isInsideRoom),
    setRiding,
    update,
    get isRiding() { return riding; },
  };
}

// ============================================================================
// 2. 3D FOLLOW PET COMPANION
// ============================================================================
function buildPetMesh(petId) {
  const g = new THREE.Group();
  const m = (color, roughness = 0.65) => new THREE.MeshStandardMaterial({ color, roughness });

  let bodyColor = "#f8fafc", accentColor = "#111827", earStyle = "round", tailLong = false;
  if (petId === "shiba-inu")  { bodyColor = "#e5a04d"; accentColor = "#fef3c7"; earStyle = "pointy"; tailLong = true; }
  if (petId === "calico-cat") { bodyColor = "#fff7ed"; accentColor = "#ea580c"; earStyle = "pointy"; tailLong = true; }
  if (petId === "red-panda")  { bodyColor = "#c2410c"; accentColor = "#451a03"; earStyle = "pointy"; tailLong = true; }

  const bodyMat = m(bodyColor);
  const accMat = m(accentColor);
  const eyeMat = new THREE.MeshBasicMaterial({ color: "#0f172a" });
  const cheekMat = new THREE.MeshBasicMaterial({ color: "#fda4af" });

  // Torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), bodyMat);
  torso.scale.set(0.95, 0.88, 1.25);
  torso.position.set(0, 0.30, 0);
  g.add(torso);

  // Cute round head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), bodyMat);
  head.position.set(0, 0.56, 0.22);
  g.add(head);

  // Muzzle & nose
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), m("#fffbeb"));
  muzzle.scale.set(1.15, 0.85, 0.85);
  muzzle.position.set(0, 0.51, 0.42);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
  nose.position.set(0, 0.54, 0.49);
  g.add(muzzle, nose);

  // Eyes + rosy cheeks (+ panda eye patches)
  for (const s of [-1, 1]) {
    if (petId === "baby-panda") {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), accMat);
      patch.scale.set(1, 0.85, 0.45);
      patch.position.set(s * 0.095, 0.59, 0.41);
      g.add(patch);
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(s * 0.095, 0.59, 0.44);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), cheekMat);
    cheek.position.set(s * 0.14, 0.52, 0.39);
    g.add(eye, cheek);

    // Ears
    const ear = earStyle === "round"
      ? new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), accMat)
      : new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 6), accMat);
    ear.position.set(s * 0.16, 0.78, 0.20);
    if (earStyle === "pointy") ear.rotation.z = -s * 0.25;
    g.add(ear);
  }

  // 4 little paws
  const paws = [];
  for (const [px, pz] of [[-0.13, 0.16], [0.13, 0.16], [-0.13, -0.16], [0.13, -0.16]]) {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.10, 4, 8), petId === "baby-panda" ? accMat : bodyMat);
    paw.position.set(px, 0.11, pz);
    g.add(paw);
    paws.push(paw);
  }

  // Wagging tail
  const tail = tailLong
    ? new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 4, 8), accMat)
    : new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), accMat);
  tail.position.set(0, 0.36, -0.34);
  if (tailLong) tail.rotation.x = -0.8;
  g.add(tail);

  g.userData.paws = paws;
  g.userData.tail = tail;
  return g;
}

export function createPetCompanion(scene, container) {
  const root = new THREE.Group();
  root.name = "PlayerPetCompanion";
  scene.add(root);

  let currentPetId = null;
  let petMesh = null;
  let currentLayer = 0;
  let hopPhase = 0;
  let happyJump = 0;
  let modal = null;
  const hearts = [];
  const heartGeo = new THREE.SphereGeometry(0.07, 8, 8);
  const heartMat = new THREE.MeshBasicMaterial({ color: "#fb7185" });

  function syncPetModel() {
    const p = getProfile();
    const nextId = p.pet?.activeId || "baby-panda";
    if (nextId === "none") {
      root.visible = false;
      currentPetId = "none";
      return;
    }
    root.visible = true;
    if (nextId === currentPetId && petMesh) return;
    if (petMesh) root.remove(petMesh);
    petMesh = buildPetMesh(nextId);
    petMesh.traverse(n => n.layers.set(currentLayer));
    root.add(petMesh);
    currentPetId = nextId;
  }

  function setLayer(layer) {
    if (layer === currentLayer) return;
    currentLayer = layer;
    root.traverse(n => n.layers.set(layer));
  }

  function spawnHearts() {
    happyJump = 0.65;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(heartGeo, heartMat);
      m.layers.set(currentLayer);
      m.position.set((Math.random() - 0.5) * 0.45, 0.85, (Math.random() - 0.5) * 0.45);
      root.add(m);
      hearts.push({ mesh: m, vy: 1.1 + Math.random() * 0.7, age: 0 });
    }
  }

  function teleportNear(playerPos) {
    root.position.set(playerPos.x + 1.15, playerPos.y, playerPos.z + 0.9);
  }

  function update(dt, time, playerPos, playerY, insideRoom) {
    syncPetModel();
    if (!root.visible || !petMesh) return;
    const targetLayer = insideRoom ? insideRoom.layer : 0;
    if (targetLayer !== currentLayer) {
      setLayer(targetLayer);
      teleportNear(playerPos);
    }

    const dx = playerPos.x - root.position.x;
    const dz = playerPos.z - root.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 14) {
      teleportNear(playerPos);
    } else if (dist > 1.35) {
      const followSpeed = Math.min(11, Math.max(3.2, (dist - 1.0) * 3.8));
      root.position.x += (dx / dist) * followSpeed * dt;
      root.position.z += (dz / dist) * followSpeed * dt;
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      root.rotation.y += diff * Math.min(1, dt * 10);
      hopPhase += dt * 12;
      petMesh.position.y = Math.abs(Math.sin(hopPhase)) * 0.14;
      const paws = petMesh.userData.paws || [];
      paws.forEach((paw, i) => { paw.rotation.x = Math.sin(hopPhase + (i % 2 ? Math.PI : 0)) * 0.55; });
    } else {
      petMesh.position.y = THREE.MathUtils.lerp(petMesh.position.y, 0, Math.min(1, dt * 10));
      (petMesh.userData.paws || []).forEach(paw => { paw.rotation.x *= 0.85; });
    }

    if (happyJump > 0) {
      happyJump = Math.max(0, happyJump - dt * 1.4);
      petMesh.position.y += Math.sin(happyJump * Math.PI * 3) * 0.25;
    }

    root.position.y = THREE.MathUtils.lerp(root.position.y, playerY, Math.min(1, dt * 10));
    if (petMesh.userData.tail) {
      petMesh.userData.tail.rotation.z = Math.sin(time * 0.01) * 0.35;
    }

    // Animate heart particles
    for (let i = hearts.length - 1; i >= 0; i--) {
      const ht = hearts[i];
      ht.age += dt;
      ht.mesh.position.y += ht.vy * dt;
      ht.mesh.scale.setScalar(Math.max(0.01, 1 - ht.age));
      if (ht.age >= 1) {
        root.remove(ht.mesh);
        hearts.splice(i, 1);
      }
    }
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "wm-arcade-backdrop";
    modal.id = "wm-pet-modal";
    modal.hidden = true;
    modal.addEventListener("click", event => {
      if (event.target === modal || event.target.closest("[data-pet-close]")) { close(); return; }

      if (event.target.closest("[data-pet-cuddle]")) {
        const p = getProfile();
        const petState = { ...(p.pet || {}) };
        const info = PET_CATALOG.find(x => x.id === (petState.activeId || "baby-panda")) || PET_CATALOG[0];
        petState.bondXp = (petState.bondXp || 0) + 5;
        updateProfile({ pet: petState, xp: (p.xp || 0) + 3 });
        spawnHearts();
        speakMandarin(info.phrase, 0.92);
        showToast(`❤️ Petted ${info.name}! "${info.phrase}" (+5 Bond · +3 XP)`, "success", 2600);
        render();
        return;
      }

      if (event.target.closest("[data-pet-feed]")) {
        const p = getProfile();
        const petState = { ...(p.pet || {}) };
        const info = PET_CATALOG.find(x => x.id === (petState.activeId || "baby-panda")) || PET_CATALOG[0];
        if ((petState.treats || 0) <= 0) {
          if ((p.coins || 0) < 15) {
            openBuyCoinsModal({ itemName: "3 Baozi Pet Treats", neededCoins: 15, currentCoins: p.coins || 0 });
            return;
          }
          petState.treats = 3;
          updateProfile({ coins: (p.coins || 0) - 15, pet: petState });
          audio.playCoinSound?.();
          showToast("🥟 Bought 3 Baozi Pet Treats for ◉ 15 Coins!", "success", 2200);
          render();
          return;
        }
        petState.treats -= 1;
        petState.bondXp = (petState.bondXp || 0) + 20;
        updateProfile({ pet: petState, xp: (p.xp || 0) + 10 });
        spawnHearts();
        audio.playCoinSound?.();
        speakMandarin("真好吃！谢谢你！", 0.95);
        showToast(`🥟 Fed ${info.name}! "真好吃!" (+20 Bond · +10 XP)`, "success", 2600);
        render();
        return;
      }

      const petBtn = event.target.closest("[data-pet-select]");
      if (petBtn) {
        const id = petBtn.dataset.petSelect;
        const info = PET_CATALOG.find(x => x.id === id);
        if (!info) return;
        const p = getProfile();
        const petState = { ...(p.pet || {}), owned: [...(p.pet?.owned || ["baby-panda"])] };
        const owned = info.coins === 0 || petState.owned.includes(id);
        if (!owned) {
          if ((p.coins || 0) < info.coins) {
            openBuyCoinsModal({ itemName: `${info.name} (${info.species})`, neededCoins: info.coins, currentCoins: p.coins || 0 });
            return;
          }
          petState.owned.push(id);
          petState.activeId = id;
          updateProfile({ coins: (p.coins || 0) - info.coins, pet: petState });
          audio.playCoinSound?.();
          spawnHearts();
          showToast(`🐾 Adopted ${info.name}! Your new buddy is following you now!`, "success", 2800);
        } else {
          petState.activeId = id;
          updateProfile({ pet: petState });
          spawnHearts();
          showToast(`🐾 ${info.name} is now walking beside you!`, "success", 2000);
        }
        syncPetModel();
        render();
      }
    });
    (container || document.body).append(modal);
    return modal;
  }

  function render() {
    if (!modal) return;
    const p = getProfile();
    const petState = p.pet || { activeId: "baby-panda", owned: ["baby-panda"], bondXp: 0, treats: 3 };
    const ownedSet = new Set(petState.owned || ["baby-panda"]);
    const activeInfo = PET_CATALOG.find(x => x.id === petState.activeId) || PET_CATALOG[0];
    const petLv = Math.floor((petState.bondXp || 0) / 30) + 1;

    modal.innerHTML = `
      <section class="wm-arcade-card wm-pet-card" role="dialog" aria-modal="true" aria-label="3D Pet Companion">
        <header class="wm-arcade-head">
          <div>
            <span class="wm-arcade-kicker">3D COMPANION · BOND LV.${petLv} · ◉ ${p.coins || 0} COINS</span>
            <h2>🐾 My Shanghai Pet</h2>
          </div>
          <button type="button" class="wm-arcade-close" data-pet-close aria-label="Close">×</button>
        </header>

        <div class="wm-pet-active-box">
          <span class="wm-pet-big-icon">${activeInfo.icon}</span>
          <div class="wm-pet-active-copy">
            <b>${h(activeInfo.name)} <span class="wm-heart-pill">❤️ Lv.${petLv}</span></b>
            <small>${h(activeInfo.species)} · Follows you everywhere in Shanghai &amp; inside Unit 808!</small>
            <div class="wm-pet-phrase"><b lang="zh">${h(activeInfo.phrase)}</b> <span>${h(activeInfo.en)}</span></div>
          </div>
          <div class="wm-pet-care-btns">
            <button type="button" class="wm-arcade-primary" data-pet-cuddle>❤️ Pet (+5 Bond)</button>
            <button type="button" class="wm-arcade-secondary" data-pet-feed>${(petState.treats || 0) > 0 ? `🥟 Feed (${petState.treats} left)` : "🥟 Buy 3 Treats (◉ 15)"}</button>
          </div>
        </div>

        <p class="wm-decor-label">Choose or Adopt a 3D Companion</p>
        <div class="wm-pet-grid">
          ${PET_CATALOG.map(pet => {
            const owned = pet.coins === 0 || ownedSet.has(pet.id);
            const active = petState.activeId === pet.id;
            return `
              <button type="button" class="wm-pet-tile ${active ? "is-active" : ""}" data-pet-select="${pet.id}">
                <span>${pet.icon}</span>
                <b>${h(pet.name)}</b>
                <small>${h(pet.species)}</small>
                <em>${active ? "✓ Walking With You" : owned ? "Select" : `Adopt · ◉ ${pet.coins}`}</em>
              </button>`;
          }).join("")}
        </div>
      </section>`;
  }

  function open() {
    ensureModal();
    modal.hidden = false;
    render();
  }

  function close() {
    if (modal) modal.hidden = true;
  }

  syncPetModel();
  return { open, close, update, teleportNear, spawnHearts, get isOpen() { return Boolean(modal && !modal.hidden); } };
}
