import * as THREE from "three";
import { getProfile, updateProfile } from "../profile.js";
import { showToast } from "../utils/toast.js";
import { openBuyCoinsModal } from "../utils/coinUpsellModal.js";
import { audio } from "../audioEngine.js";

const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const WALL_THEMES = [
  { id: "cream",    name: "Shanghai Cream",  color: "#f4ede3", coins: 0 },
  { id: "sage",     name: "Matcha Loft",     color: "#dce8dd", coins: 15 },
  { id: "sakura",   name: "Sakura Blossom",  color: "#f8e2eb", coins: 20 },
  { id: "midnight", name: "Cyber Penthouse", color: "#222c42", coins: 30 },
];

export const DECOR_ITEMS = [
  { id: "neon-shanghai",   icon: "✨", name: "Neon 上海 Wall Sign",    coins: 0,  desc: "Glowing pink-cyan Shanghai sign on the west wall." },
  { id: "plush-rug",       icon: "🧶", name: "Cream & Gold Plush Rug", coins: 0,  desc: "Cozy centerpiece rug for your penthouse floor." },
  { id: "lantern-cluster", icon: "🏮", name: "Silk Lantern Trio",      coins: 0,  desc: "Warm red lanterns floating above the living area." },
  { id: "floor-lamp",      icon: "💡", name: "Sunset Arc Floor Lamp",  coins: 20, desc: "Golden curved floor lamp with warm ambient glow." },
  { id: "monstera-plants", icon: "🪴", name: "Indoor Plant Trio",      coins: 25, desc: "Lush ceramic potted plants for fresh loft vibes." },
  { id: "panda-beanbag",   icon: "🐼", name: "Giant Panda Beanbag",    coins: 30, desc: "Soft black-and-white panda lounge cushion." },
  { id: "gaming-desk",     icon: "🖥️", name: "Lo-Fi Study Desk",       coins: 35, desc: "Dual-screen desk with RGB glow & cozy study chair." },
  { id: "cat-tree",        icon: "🐾", name: "Cozy Pet Tower",         coins: 35, desc: "Multi-level perch for your 3D pet companion." },
  { id: "record-player",   icon: "🎵", name: "Vinyl Lo-Fi Console",    coins: 40, desc: "Walnut turntable stand with twin studio speakers." },
  { id: "boba-bar",        icon: "🧋", name: "Home Boba Mini-Bar",     coins: 45, desc: "Private bubble tea counter right inside Unit 808!" },
];

function makeNeonSignMesh() {
  const g = new THREE.Group();
  const c = document.createElement("canvas");
  c.width = 512; c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#121728";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.shadowColor = "#ff4d94";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#ff6eb4";
  ctx.font = "900 58px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("上海 · SHANGHAI", 256, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 3.3), new THREE.MeshBasicMaterial({ map: tex }));
  panel.position.set(-8.7, 3.0, 2.2);
  g.add(panel);
  return g;
}

function buildDecorMesh(id) {
  const g = new THREE.Group();
  g.name = `Decor_${id}`;
  const m = (color, roughness = 0.7, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

  if (id === "neon-shanghai") {
    g.add(makeNeonSignMesh());
  } else if (id === "plush-rug") {
    const outer = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 3.6), m("#f6efe2", 0.95));
    outer.position.set(-0.2, 0.025, 1.4);
    const border = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.045, 3.0), m("#d9a959", 0.9));
    border.position.set(-0.2, 0.028, 1.4);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 2.6), m("#fbf7f0", 0.95));
    inner.position.set(-0.2, 0.03, 1.4);
    g.add(outer, border, inner);
  } else if (id === "lantern-cluster") {
    const cordMat = m("#292524");
    const redMat = new THREE.MeshStandardMaterial({ color: "#dc2626", emissive: "#b91c1c", emissiveIntensity: 0.65, roughness: 0.4 });
    const goldMat = m("#facc15", 0.3, 0.7);
    for (const [lx, ly, lz, sc] of [[-1.2, 4.3, 1.2, 0.38], [0.1, 4.0, 1.6, 0.45], [1.3, 4.4, 1.0, 0.34]]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 5.4 - ly, 6), cordMat);
      cord.position.set(lx, ly + (5.4 - ly) / 2, lz);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(sc, 14, 12), redMat);
      orb.scale.set(1, 0.82, 1);
      orb.position.set(lx, ly, lz);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(sc * 0.45, sc * 0.45, 0.08, 10), goldMat);
      cap.position.set(lx, ly + sc * 0.78, lz);
      g.add(cord, orb, cap);
    }
  } else if (id === "floor-lamp") {
    const gold = m("#eab308", 0.25, 0.75);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.08, 14), gold);
    base.position.set(-6.9, 0.04, 4.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.35, 8), gold);
    pole.position.set(-6.9, 1.22, 4.2);
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), new THREE.MeshStandardMaterial({ color: "#fff7ed", emissive: "#fdba74", emissiveIntensity: 0.9 }));
    shade.position.set(-6.5, 2.35, 4.2);
    g.add(base, pole, shade);
  } else if (id === "monstera-plants") {
    const potMat = m("#e7e5e4", 0.6);
    const leafMat = m("#15803d", 0.65);
    for (const [px, pz, s] of [[-7.2, 6.2, 1.0], [7.2, 4.8, 1.15], [7.1, -6.5, 0.9]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * s, 0.24 * s, 0.55 * s, 12), potMat);
      pot.position.set(px, 0.28 * s, pz);
      g.add(pot);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 8, 8), leafMat);
        leaf.scale.set(1.2, 0.25, 0.85);
        leaf.position.set(px + Math.cos(ang) * 0.28 * s, (0.78 + (i % 2) * 0.22) * s, pz + Math.sin(ang) * 0.28 * s);
        leaf.rotation.set(0.3, ang, 0.25);
        g.add(leaf);
      }
    }
  } else if (id === "panda-beanbag") {
    const white = m("#f8fafc", 0.9);
    const black = m("#111827", 0.85);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 12), white);
    body.scale.set(1.15, 0.62, 1.1);
    body.position.set(1.2, 0.42, 4.6);
    g.add(body);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), black);
      ear.position.set(1.2 + side * 0.52, 0.82, 4.95);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), black);
      eye.position.set(1.2 + side * 0.24, 0.68, 4.02);
      g.add(ear, eye);
    }
  } else if (id === "gaming-desk") {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.15), m("#1e293b", 0.4));
    desk.position.set(7.4, 0.82, 0.8);
    desk.rotation.y = Math.PI / 2;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.8, 2.35), m("#0f172a", 0.5));
    legs.position.set(7.45, 0.4, 0.8);
    const rgb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.55), new THREE.MeshBasicMaterial({ color: "#38bdf8" }));
    rgb.position.set(6.85, 0.81, 0.8);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 1.35), new THREE.MeshStandardMaterial({ color: "#0f172a", emissive: "#6366f1", emissiveIntensity: 0.7 }));
    screen.position.set(7.65, 1.32, 0.8);
    const chair = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.55, 12), m("#4f46e5", 0.6));
    chair.position.set(6.2, 0.32, 0.8);
    g.add(desk, legs, rgb, screen, chair);
  } else if (id === "cat-tree") {
    const beige = m("#e7d8c5", 0.9);
    const rope = m("#b4834e", 0.95);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), beige);
    base.position.set(-7.2, 0.06, 1.2);
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 10), rope);
    post1.position.set(-7.35, 0.62, 1.0);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.85), beige);
    mid.position.set(-7.15, 1.18, 1.15);
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 10), rope);
    post2.position.set(-7.05, 1.6, 1.3);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 14), m("#fde68a", 0.9));
    top.position.set(-7.05, 2.02, 1.3);
    g.add(base, post1, mid, post2, top);
  } else if (id === "record-player") {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.88, 0.72), m("#78350f", 0.6));
    cab.position.set(-1.5, 0.44, -7.2);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.55), m("#1e293b", 0.3));
    deck.position.set(-1.5, 0.94, -7.2);
    const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 18), m("#09090b", 0.2, 0.5));
    vinyl.position.set(-1.5, 1.01, -7.2);
    const spkL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.34), m("#292524", 0.5));
    spkL.position.set(-2.15, 1.14, -7.2);
    const spkR = spkL.clone(); spkR.position.x = -0.85;
    g.add(cab, deck, vinyl, spkL, spkR);
  } else if (id === "boba-bar") {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.98, 0.88), m("#fef3c7", 0.5));
    counter.position.set(1.6, 0.49, -6.9);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.08, 0.96), m("#92400e", 0.35));
    top.position.set(1.6, 1.0, -6.9);
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.28, 12), m("#f3d5b5", 0.3));
    cup1.position.set(1.1, 1.18, -6.85);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.28, 12), m("#86efac", 0.3));
    cup2.position.set(1.55, 1.18, -6.85);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 12), m("#cbd5e1", 0.25, 0.7));
    urn.position.set(2.2, 1.3, -6.95);
    g.add(counter, top, cup1, cup2, urn);
  }

  return g;
}

export function createApartmentDecorController(apartmentRoom, container) {
  const decorRoot = new THREE.Group();
  decorRoot.name = "ApartmentCustomDecor";
  const builtMeshes = new Map();
  let modal = null;

  if (apartmentRoom?.group) {
    apartmentRoom.group.add(decorRoot);
  }

  function applyLayer(obj, layer) {
    obj.traverse(n => n.layers.set(layer));
  }

  function sync3D() {
    if (!apartmentRoom?.group) return;
    const p = getProfile();
    const decor = p.apartmentDecor || { wallTheme: "cream", owned: [], placed: [] };
    const placedSet = new Set(decor.placed || []);

    // Update wall theme tint on apartment wall meshes
    const theme = WALL_THEMES.find(t => t.id === decor.wallTheme) || WALL_THEMES[0];
    apartmentRoom.group.children.forEach(child => {
      if (child.isMesh && child.geometry?.type === "BoxGeometry" && child.material?.color) {
        const params = child.geometry.parameters;
        if (params && (params.height >= 4.5) && (params.width <= 0.6 || params.depth <= 0.6)) {
          child.material.color.set(theme.color);
        }
      }
    });

    for (const item of DECOR_ITEMS) {
      const shouldShow = placedSet.has(item.id);
      let mesh = builtMeshes.get(item.id);
      if (shouldShow && !mesh) {
        mesh = buildDecorMesh(item.id);
        applyLayer(mesh, apartmentRoom.layer);
        decorRoot.add(mesh);
        builtMeshes.set(item.id, mesh);
      }
      if (mesh) mesh.visible = shouldShow;
    }
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "wm-arcade-backdrop";
    modal.id = "wm-decor-modal";
    modal.hidden = true;
    modal.addEventListener("click", event => {
      if (event.target === modal || event.target.closest("[data-decor-close]")) { close(); return; }

      const themeBtn = event.target.closest("[data-decor-theme]");
      if (themeBtn) {
        const tid = themeBtn.dataset.decorTheme;
        const theme = WALL_THEMES.find(t => t.id === tid);
        if (!theme) return;
        const p = getProfile();
        const decor = { ...p.apartmentDecor, owned: [...(p.apartmentDecor?.owned || [])], placed: [...(p.apartmentDecor?.placed || [])] };
        const themeKey = `theme:${tid}`;
        if (theme.coins > 0 && !decor.owned.includes(themeKey)) {
          if ((p.coins || 0) < theme.coins) {
            openBuyCoinsModal({ itemName: theme.name, neededCoins: theme.coins, currentCoins: p.coins || 0 });
            return;
          }
          decor.owned.push(themeKey);
          decor.wallTheme = tid;
          updateProfile({ coins: (p.coins || 0) - theme.coins, apartmentDecor: decor });
          audio.playCoinSound?.();
          showToast(`🎨 Unlocked & painted "${theme.name}"!`, "success", 2400);
        } else {
          decor.wallTheme = tid;
          updateProfile({ apartmentDecor: decor });
          showToast(`🎨 Room walls changed to ${theme.name}!`, "success", 1800);
        }
        sync3D();
        render();
        return;
      }

      const itemBtn = event.target.closest("[data-decor-item]");
      if (itemBtn) {
        const id = itemBtn.dataset.decorItem;
        const item = DECOR_ITEMS.find(i => i.id === id);
        if (!item) return;
        const p = getProfile();
        const decor = { ...p.apartmentDecor, owned: [...(p.apartmentDecor?.owned || [])], placed: [...(p.apartmentDecor?.placed || [])] };
        const isOwned = item.coins === 0 || decor.owned.includes(id);
        if (!isOwned) {
          if ((p.coins || 0) < item.coins) {
            openBuyCoinsModal({ itemName: item.name, neededCoins: item.coins, currentCoins: p.coins || 0 });
            return;
          }
          decor.owned.push(id);
          if (!decor.placed.includes(id)) decor.placed.push(id);
          updateProfile({ coins: (p.coins || 0) - item.coins, apartmentDecor: decor });
          audio.playCoinSound?.();
          showToast(`🛋️ Bought & placed ${item.name} in Unit 808!`, "success", 2600);
        } else {
          if (decor.placed.includes(id)) {
            decor.placed = decor.placed.filter(x => x !== id);
            showToast(`Stored ${item.name} away.`, "info", 1600);
          } else {
            decor.placed.push(id);
            showToast(`✨ Placed ${item.name} in your apartment!`, "success", 1800);
          }
          updateProfile({ apartmentDecor: decor });
        }
        sync3D();
        render();
      }
    });
    (container || document.body).append(modal);
    return modal;
  }

  function render() {
    if (!modal) return;
    const p = getProfile();
    const decor = p.apartmentDecor || { wallTheme: "cream", owned: [], placed: [] };
    const ownedSet = new Set(decor.owned || []);
    const placedSet = new Set(decor.placed || []);

    modal.innerHTML = `
      <section class="wm-arcade-card wm-decor-card" role="dialog" aria-modal="true" aria-label="Decorate Unit 808">
        <header class="wm-arcade-head">
          <div>
            <span class="wm-arcade-kicker">UNIT 808 PENTHOUSE · YOUR COINS: ◉ ${p.coins || 0}</span>
            <h2>🛋️ Decorate My Apartment</h2>
          </div>
          <button type="button" class="wm-arcade-close" data-decor-close aria-label="Close">×</button>
        </header>

        <p class="wm-decor-label">Wall Paint Theme</p>
        <div class="wm-theme-row">
          ${WALL_THEMES.map(t => {
            const unlocked = t.coins === 0 || ownedSet.has(`theme:${t.id}`);
            const active = decor.wallTheme === t.id;
            return `<button type="button" class="wm-theme-chip ${active ? "is-active" : ""}" data-decor-theme="${t.id}">
              <span class="wm-theme-dot" style="background:${t.color}"></span>
              <b>${h(t.name)}</b>
              <small>${active ? "Active" : unlocked ? "Owned" : `◉ ${t.coins}`}</small>
            </button>`;
          }).join("")}
        </div>

        <p class="wm-decor-label">3D Room Furniture (${placedSet.size}/${DECOR_ITEMS.length} Placed)</p>
        <div class="wm-decor-grid">
          ${DECOR_ITEMS.map(item => {
            const owned = item.coins === 0 || ownedSet.has(item.id);
            const placed = placedSet.has(item.id);
            return `
              <article class="wm-decor-tile ${placed ? "is-placed" : ""}">
                <div class="wm-decor-icon">${item.icon}</div>
                <div class="wm-decor-copy">
                  <b>${h(item.name)}</b>
                  <small>${h(item.desc)}</small>
                </div>
                <button type="button" class="wm-decor-btn ${placed ? "is-placed" : owned ? "is-owned" : "is-buy"}" data-decor-item="${item.id}">
                  ${placed ? "✓ Placed" : owned ? "+ Place" : `◉ ${item.coins}`}
                </button>
              </article>`;
          }).join("")}
        </div>
      </section>`;
  }

  function open() {
    ensureModal();
    sync3D();
    modal.hidden = false;
    render();
  }

  function close() {
    if (modal) modal.hidden = true;
  }

  sync3D();
  return { open, close, sync3D, get isOpen() { return Boolean(modal && !modal.hidden); } };
}
