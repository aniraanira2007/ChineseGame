import * as THREE from "three";
import { drawDailyFortune, getProfile, rewardWorldVisit, rewardShanghaiQuest, updateProfile } from "./profile.js";
import { createCharacter } from "./utils/characterLoader.js";
import { mountSocialRoom } from "./socialRoom.js";
import { audio } from "./audioEngine.js";
import { createAmbientNpcs } from "./ambientNpc.js";
import { createPostcardGenerator } from "./postcardGenerator.js";
import { mountPrivateChat } from "./privateChat.js";
import { mountWordStudy } from "./wordStudy.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { createPortraitNameplate } from "./utils/portraitNameplate.js";
import { mountStudyLoftHud } from "./studyLoftHud.js";
import { buildStudyLoftInterior, buildFutureHubPlaza, buildShibuyaNeonCrossing } from "./scenes/socialScenes.js";
import { showToast } from "./utils/toast.js";
import { createBobaRushMiniGame } from "./world/miniGames.js";
import { createVoiceSpeakingStudio } from "./world/voiceSpeaking.js";
import { createDailyAndFriendsHub, createBundFireworks, isDailyChestReady, addNpcFriendship, getNpcLevelInfo } from "./world/dailyAndEvents.js";
import { createApartmentDecorController } from "./world/apartmentDecor.js";
import { createScooterController, createPetCompanion } from "./world/petAndScooter.js";
import { createClubJukebox } from "./world/clubJukebox.js";
import { createShanghaiAtmosphere } from "./world/visualJuice.js";

export function createWorld(canvas) {
  const scene = new THREE.Scene();
  const shanghaiSkyCanvas = document.createElement("canvas");
  shanghaiSkyCanvas.width = 512; shanghaiSkyCanvas.height = 512;
  const skyCtx = shanghaiSkyCanvas.getContext("2d");
  const shanghaiSkyTex = new THREE.CanvasTexture(shanghaiSkyCanvas);
  shanghaiSkyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = shanghaiSkyTex;
  scene.fog = new THREE.Fog("#26324a", 85, 440);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 480);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const hemiLight = new THREE.HemisphereLight("#a6c7e6", "#503f38", 2.2);
  scene.add(hemiLight);
  const sun = new THREE.DirectionalLight("#ffe2b0", 2.9);
  sun.position.set(-20, 28, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  sun.shadow.camera.left = -35; sun.shadow.camera.right = 35; sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
  scene.add(sun);

  let currentSkyMode = "sunset";
  const SKY_MODES = ["sunset", "night", "day"];
  const SKY_LABELS = { sunset: "🌇 Sunset", night: "🌃 Neon Night", day: "☀️ Sunny Day" };
  function paintShanghaiSky(mode = "sunset") {
    currentSkyMode = mode;
    const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 512);
    if (mode === "night") {
      skyGrad.addColorStop(0.0, "#050914");
      skyGrad.addColorStop(0.45, "#0b1630");
      skyGrad.addColorStop(0.78, "#16264a");
      skyGrad.addColorStop(1.0, "#24345c");
      scene.fog.color.set("#0e1a33");
      hemiLight.color.set("#6b8ec9"); hemiLight.groundColor.set("#1c1c2e"); hemiLight.intensity = 1.45;
      sun.color.set("#9ec5ff"); sun.intensity = 1.55; sun.position.set(16, 32, -24);
      renderer.toneMappingExposure = 1.22;
    } else if (mode === "day") {
      skyGrad.addColorStop(0.0, "#3b82c4");
      skyGrad.addColorStop(0.42, "#74b9e7");
      skyGrad.addColorStop(0.78, "#bde3f7");
      skyGrad.addColorStop(1.0, "#eef7fc");
      scene.fog.color.set("#b9dcf0");
      hemiLight.color.set("#e6f4ff"); hemiLight.groundColor.set("#7a6b58"); hemiLight.intensity = 2.65;
      sun.color.set("#fff6df"); sun.intensity = 3.35; sun.position.set(-18, 38, 20);
      renderer.toneMappingExposure = 1.08;
    } else {
      skyGrad.addColorStop(0.0, "#101826");
      skyGrad.addColorStop(0.35, "#1f2f4a");
      skyGrad.addColorStop(0.66, "#52415d");
      skyGrad.addColorStop(0.84, "#9d544f");
      skyGrad.addColorStop(0.95, "#d7845a");
      skyGrad.addColorStop(1.0, "#f3ad75");
      scene.fog.color.set("#26324a");
      hemiLight.color.set("#a6c7e6"); hemiLight.groundColor.set("#503f38"); hemiLight.intensity = 2.2;
      sun.color.set("#ffe2b0"); sun.intensity = 2.9; sun.position.set(-20, 28, 18);
      renderer.toneMappingExposure = 1.15;
    }
    skyCtx.fillStyle = skyGrad;
    skyCtx.fillRect(0, 0, 512, 512);
    if (mode === "day") {
      // Soft sunlit clouds for Shanghai Morning
      skyCtx.fillStyle = "rgba(255,255,255,0.48)";
      for (const [cx, cy, rx, ry] of [[110, 150, 62, 18], [260, 120, 82, 22], [410, 175, 68, 17], [190, 220, 54, 15]]) {
        skyCtx.beginPath(); skyCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); skyCtx.fill();
      }
    } else {
      // Stars (extra dense & bright at Neon Night + glowing moon!)
      skyCtx.fillStyle = "#ffffff";
      let starSeed = mode === "night" ? 911 : 137;
      const randStar = () => { starSeed = (starSeed * 16807) % 2147483647; return (starSeed - 1) / 2147483646; };
      const starTotal = mode === "night" ? 185 : 70;
      for (let s = 0; s < starTotal; s++) {
        const sx = randStar() * 512, sy = randStar() * (mode === "night" ? 270 : 190);
        const r = randStar() * (mode === "night" ? 1.45 : 1.1) + 0.35;
        skyCtx.globalAlpha = (mode === "night" ? 0.5 : 0.35) + randStar() * 0.5;
        skyCtx.beginPath(); skyCtx.arc(sx, sy, r, 0, Math.PI * 2); skyCtx.fill();
      }
      if (mode === "night") {
        skyCtx.globalAlpha = 0.22;
        skyCtx.fillStyle = "#fef3c7";
        skyCtx.beginPath(); skyCtx.arc(390, 115, 34, 0, Math.PI * 2); skyCtx.fill();
        skyCtx.globalAlpha = 0.96;
        skyCtx.beginPath(); skyCtx.arc(390, 115, 18, 0, Math.PI * 2); skyCtx.fill();
      }
      skyCtx.globalAlpha = 1;
    }
    shanghaiSkyTex.needsUpdate = true;
  }
  paintShanghaiSky("sunset");

  const mat = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  function makePatternTexture(paint, repeatX, repeatY, size = 256) {
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = textureCanvas.height = size;
    const context = textureCanvas.getContext("2d");
    paint(context, size);
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    return texture;
  }
  const grassMap = makePatternTexture((context, size) => {
    context.fillStyle = "#89b77c"; context.fillRect(0, 0, size, size);
    let seed = 173;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 1700; i++) {
      const x = random() * size, y = random() * size;
      context.fillStyle = ["#709e68", "#a1c68a", "#b6ce91", "#6d9a67"][Math.floor(random() * 4)];
      context.globalAlpha = 0.2 + random() * 0.25;
      context.beginPath(); context.ellipse(x, y, 0.7 + random() * 2, 0.6 + random() * 1.6, random(), 0, Math.PI * 2); context.fill();
    }
    context.globalAlpha = 1;
  }, 42, 42);
  const paverMap = makePatternTexture((context, size) => {
    context.fillStyle = "#c6b89e"; context.fillRect(0, 0, size, size);
    const tile = size / 8;
    for (let row = 0; row < 8; row++) for (let column = 0; column < 8; column++) {
      const offset = row % 2 ? tile / 2 : 0;
      context.fillStyle = ["#d3c6ae", "#c9bba2", "#d8cbb3", "#c1b49d"][(row * 3 + column) % 4];
      context.fillRect(column * tile + offset + 2, row * tile + 2, tile - 4, tile - 4);
    }
  }, 9, 9);
  const woodGrainMap = makePatternTexture((context, size) => {
    context.fillStyle = "#936b4d"; context.fillRect(0, 0, size, size);
    for (let line = 0; line < 30; line++) {
      context.strokeStyle = line % 3 ? "#76553e" : "#b4865c"; context.globalAlpha = 0.22;
      context.lineWidth = 1 + line % 2; context.beginPath(); context.moveTo(0, line * size / 30);
      context.bezierCurveTo(size * 0.3, line * size / 30 - 5, size * 0.6, line * size / 30 + 4, size, line * size / 30); context.stroke();
    }
    context.globalAlpha = 1;
  }, 2, 1);
  const materials = {
    grass: mat("#ffffff"), grassLight: mat("#9abb83"), road: mat("#ffffff"), pavers: mat("#ffffff"), roadLine: mat("#f5d786"),
    wallCream: mat("#f1dfbd"), wallPink: mat("#e9b7a0"), wallMint: mat("#c5ddc4"), wallBlue: mat("#bfd5e5"),
    roofRed: mat("#bd634d"), roofDark: mat("#526f70"), roofOrange: mat("#d88d54"), wood: mat("#8b6246"),
    door: mat("#b77b4f"), doorPanel: mat("#d39a63"),
    leaf: mat("#5d9668"), leafLight: mat("#81b87a"), trunk: mat("#826047"), stone: mat("#d8d0bd"),
    water: mat("#68b8c7", 0.26), white: mat("#fff6e6"), gold: mat("#e6ad52"),
    // Modern Shanghai Metropolis Architecture & City Center Materials
    glassCurtain: new THREE.MeshStandardMaterial({ color: "#163852", metalness: 0.88, roughness: 0.12, emissive: "#0a1e2c", emissiveIntensity: 0.25 }),
    glassCurtainEmerald: new THREE.MeshStandardMaterial({ color: "#113835", metalness: 0.88, roughness: 0.14, emissive: "#092420", emissiveIntensity: 0.25 }),
    glassStorefront: new THREE.MeshStandardMaterial({ color: "#edf6fc", transparent: true, opacity: 0.65, roughness: 0.08, metalness: 0.9 }),
    polishedGranite: new THREE.MeshStandardMaterial({ color: "#252a30", roughness: 0.35, metalness: 0.25 }),
    shanghaiLimestone: new THREE.MeshStandardMaterial({ color: "#dfd5c4", roughness: 0.72, metalness: 0.1 }),
    citySteel: new THREE.MeshStandardMaterial({ color: "#b8c4ce", metalness: 0.88, roughness: 0.22 }),
    asphaltDark: new THREE.MeshStandardMaterial({ color: "#1a1d22", roughness: 0.92 }),
    asphaltMarking: new THREE.MeshBasicMaterial({ color: "#f5f6f8" }),
    asphaltYellow: new THREE.MeshBasicMaterial({ color: "#ffc107" }),
    citySidewalk: new THREE.MeshStandardMaterial({ color: "#b4bec7", roughness: 0.68 }),
    winYellow: new THREE.MeshBasicMaterial({ color: "#ffe082" }),
    winCyan: new THREE.MeshBasicMaterial({ color: "#80deea" }),
    neonCyan: new THREE.MeshBasicMaterial({ color: "#00f0ff" }),
    neonPink: new THREE.MeshBasicMaterial({ color: "#ff2a6d" }),
    neonGold: new THREE.MeshBasicMaterial({ color: "#ffb703" }),
    skybridgeDeck: new THREE.MeshStandardMaterial({ color: "#e4eaef", roughness: 0.42, metalness: 0.08, side: THREE.DoubleSide }),
    skybridgeAluminum: new THREE.MeshStandardMaterial({ color: "#e4e9ee", roughness: 0.28, metalness: 0.72, side: THREE.DoubleSide }),
    skybridgeGlass: new THREE.MeshStandardMaterial({ color: "#c6eaf5", transparent: true, opacity: 0.45, roughness: 0.06, metalness: 0.45 }),
    skybridgeNosing: new THREE.MeshStandardMaterial({ color: "#e6ad28", roughness: 0.4, metalness: 0.3 }),
    metroRed: new THREE.MeshStandardMaterial({ color: "#d91424", roughness: 0.3, metalness: 0.2 }),
    tramCrimson: new THREE.MeshStandardMaterial({ color: "#851422", roughness: 0.28, metalness: 0.45 }),
    tramGold: new THREE.MeshStandardMaterial({ color: "#e0a838", metalness: 0.8, roughness: 0.25 }),
  };
  materials.grass.map = grassMap;
  materials.road.map = paverMap;
  materials.pavers.map = paverMap;
  materials.wood.map = woodGrainMap;
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const sphereGeo = new THREE.SphereGeometry(1, 12, 10);
  const coneGeo = new THREE.ConeGeometry(1, 1, 6);
  const cylinderGeo = new THREE.CylinderGeometry(0.78, 0.9, 1, 8);

  function block(x, y, z, sx, sy, sz, material, cast = true) {
    const mesh = new THREE.Mesh(boxGeo, material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = cast; mesh.receiveShadow = true;
    scene.add(mesh); return mesh;
  }
  function sphere(x, y, z, scale, material) {
    const mesh = new THREE.Mesh(sphereGeo, material);
    mesh.position.set(x, y, z); mesh.scale.setScalar(scale); mesh.castShadow = true; scene.add(mesh); return mesh;
  }
  function tree(x, z, size = 1) {
    const trunk = new THREE.Mesh(cylinderGeo, materials.trunk);
    trunk.position.set(x, 0.85 * size, z); trunk.scale.set(0.36 * size, 1.7 * size, 0.36 * size); trunk.castShadow = true; scene.add(trunk);
    sphere(x, 2.15 * size, z, 1.2 * size, (Math.abs(x + z) % 2 > 1) ? materials.leafLight : materials.leaf);
    sphere(x - 0.6 * size, 1.95 * size, z + 0.15 * size, 0.73 * size, materials.leaf);
    sphere(x + 0.55 * size, 1.85 * size, z - 0.1 * size, 0.75 * size, materials.leafLight);
    outdoorColliders.push({ type: "circle", x, z, radius: 1.15 * size });
  }
  const outdoorColliders = [];
  const outdoorSitSpots = [];
  let onSkybridgeLevel = false;

  function isOnSkybridgeRamp() {
    return false;
  }

  function getOutdoorGroundHeight(x, z) {
    // 1. Elevated Skybridge Circular Ring Deck (accessed via smooth Glass Observation Elevator):
    const dist = Math.hypot(x, z);
    if (dist >= 8.80 && dist <= 12.20) {
      if (onSkybridgeLevel || (player && player.position.y > 1.8)) return 3.60;
    }
    // 2. Bund Skyline Riverside Café Elevated Teakwood Deck (x: 16..36, z: -47.2..-39.8, top at y = 0.20)
    if (x >= 15.8 && x <= 36.2 && z >= -47.4 && z <= -39.6) return 0.205;
    // 3. Bund Center Viewing Deck (circular stone platform centered at (0, -47.4), radius 4.6, top at y = 0.24)
    if (Math.hypot(x, z + 47.4) <= 4.65) return 0.245;
    // 4. Yu Garden Lotus Pavilion Raised Stone Platform (centered at (-19.2, 28.5), 4.4 x 4.4, top at y = 0.34)
    if (Math.abs(x + 19.2) <= 2.3 && Math.abs(z - 28.5) <= 2.3) return 0.345;
    // 5. Nanjing Road Granite Pedestrian Boulevard (top at y = 0.06)
    if (Math.abs(x) <= 59 && Math.abs(z) <= 7.2) return 0.062;
    return 0;
  }

  function isBlockedOutdoor(x, z) {
    // Elevated deck constraint ONLY applies when player is actually high up on the bridge ring deck
    const isElevatedRing = onSkybridgeLevel && (player ? player.position.y > 2.0 : false) && Math.hypot(x, z) < 13.5;

    if (isElevatedRing) {
      // Circular ring deck walking corridor (inner glass 8.95m, outer glass 12.05m)
      const dist = Math.hypot(x, z);
      if (dist >= 9.15 && dist <= 11.85) return false;
      return true; // Blocked by glass safety balustrade
    }

    const wallBlocked = outdoorColliders.some(collider => collider.type === "box"
      ? Math.abs(x - collider.x) < collider.halfX && Math.abs(z - collider.z) < collider.halfZ
      : (x - collider.x) ** 2 + (z - collider.z) ** 2 < collider.radius ** 2);
    if (wallBlocked) return true;
    return animatedDoorways.some(doorway => !doorway.openRequested
      && Math.abs(x - doorway.x) < doorway.doorWidth / 2 + 0.42
      && Math.abs(z - doorway.facadeZ) < 0.42);
  }
  // --- REAL SHANGHAI: THE BUND (外滩) & LUJIAZUI SKYLINE (陆家嘴) ---
  function createShanghaiBillboardTexture(text, subtext, color = "#ff3366", bg = "#0a131e") {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = color; ctx.lineWidth = 12; ctx.strokeRect(8, 8, 496, 240);
    // Neon glow effect
    ctx.shadowColor = color; ctx.shadowBlur = 18;
    ctx.fillStyle = color; ctx.font = '900 60px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 95);
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#ffffff"; ctx.font = '800 32px "Nunito", sans-serif';
    ctx.fillText(subtext, 256, 172);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }

  // 1. The Huangpu River (黄浦江)
  const riverWaterMat = new THREE.MeshStandardMaterial({
    color: "#132c37",
    roughness: 0.16,
    metalness: 0.72,
  });
  const riverWaterMesh = block(0, -0.06, -82, 340, 0.28, 66, riverWaterMat, false);

  // 2. The Bund Riverfront Promenade (外滩滨江步道 & 汉白玉栏杆)
  block(0, 0.08, -46, 130, 0.14, 6.2, materials.pavers, false);
  block(0, 0.22, -48.8, 130, 0.22, 0.38, materials.stone, false);
  block(0, 0.78, -48.8, 130, 0.14, 0.28, materials.stone, false);
  outdoorColliders.push({ type: "box", x: 0, z: -48.8, halfX: 65, halfZ: 0.5 });
  for (let bx = -60; bx <= 60; bx += 3.8) {
    block(bx, 0.5, -48.8, 0.32, 0.75, 0.36, materials.stone, false);
  }

  // Bund Ornate Victorian Twin Street Lamps (外滩铸铁复古双头街灯)
  for (let lx = -52; lx <= 52; lx += 13) {
    const lampPost = new THREE.Mesh(cylinderGeo, materials.roofDark);
    lampPost.position.set(lx, 1.8, -48.4); lampPost.scale.set(0.12, 3.6, 0.12); scene.add(lampPost);
    const arm = new THREE.Mesh(boxGeo, materials.roofDark);
    arm.position.set(lx, 3.45, -48.4); arm.scale.set(1.4, 0.09, 0.09); scene.add(arm);
    for (const side of [-0.65, 0.65]) {
      const globe = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffe082" }));
      globe.position.set(lx + side, 3.25, -48.4); globe.scale.setScalar(0.24); scene.add(globe);
    }
  }

  // Bund Center Viewing Deck (外滩观景台 & 观景双筒望远镜)
  const viewDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.24, 28), materials.pavers);
  viewDeck.position.set(0, 0.12, -47.4); viewDeck.receiveShadow = true; scene.add(viewDeck);
  for (const tx of [-1.8, 1.8]) {
    const scopeBase = new THREE.Mesh(cylinderGeo, materials.gold);
    scopeBase.position.set(tx, 0.62, -48.8); scopeBase.scale.set(0.14, 1.1, 0.14); scene.add(scopeBase);
    const scopeTube = new THREE.Mesh(cylinderGeo, materials.gold);
    scopeTube.position.set(tx, 1.22, -49.0); scopeTube.rotation.x = Math.PI / 2.3; scopeTube.scale.set(0.18, 0.55, 0.18); scene.add(scopeTube);
  }

  // ==========================================================================
  // OUTDOOR BUND SKYLINE RIVERSIDE CAFÉ (外滩露天江景咖啡馆 · BUND SKYLINE CAFE)
  // Location: x: 16 to 36, z: -39.8 to -47.2 overlooking the Huangpu River
  // ==========================================================================
  const bundCafeGroup = new THREE.Group();
  scene.add(bundCafeGroup);

  // 1. Polished Teakwood Elevated Deck (20m x 7.4m)
  block(26, 0.11, -43.5, 20.0, 0.18, 7.4, materials.wood, false);
  // Rich mahogany border trim
  block(26, 0.20, -39.8, 20.2, 0.05, 0.16, materials.roofDark, false);
  block(16.0, 0.20, -43.5, 0.16, 0.05, 7.4, materials.roofDark, false);
  block(36.0, 0.20, -43.5, 0.16, 0.05, 7.4, materials.roofDark, false);

  // Brass embedded entrance step lights
  for (const sx of [18, 22, 26, 30, 34]) {
    const stepLight = new THREE.Mesh(cylinderGeo, materials.gold);
    stepLight.position.set(sx, 0.21, -39.8); stepLight.scale.set(0.12, 0.03, 0.12); bundCafeGroup.add(stepLight);
    const stepGlow = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffe2a1" }));
    stepGlow.position.set(sx, 0.23, -39.8); stepGlow.scale.setScalar(0.06); bundCafeGroup.add(stepGlow);
  }

  // 2. Modern Glass Riverside Balustrade on River Edge (z = -47.2)
  block(26, 0.72, -47.2, 20.0, 0.88, 0.08, materials.skybridgeGlass, false);
  block(26, 1.18, -47.2, 20.0, 0.06, 0.12, materials.citySteel, false);
  for (let px = 16; px <= 36; px += 2.5) {
    const post = new THREE.Mesh(cylinderGeo, materials.citySteel);
    post.position.set(px, 0.65, -47.2); post.scale.set(0.045, 1.1, 0.045); bundCafeGroup.add(post);
  }

  // 3. Three Designer Outdoor Bistro Dining Sets (Tables, Striped Parasols, Chairs & Food)
  const cafeTables = [
    { x: 19.5, z: -44.5, stripeColor: materials.roofRed, label: "Table 1" },
    { x: 24.5, z: -44.5, stripeColor: materials.wallBlue, label: "Table 2" },
    { x: 29.5, z: -44.5, stripeColor: materials.wallMint, label: "Table 3" }
  ];

  cafeTables.forEach(({ x, z, stripeColor }) => {
    // Marble Pedestal Table
    const tBase = new THREE.Mesh(cylinderGeo, materials.citySteel);
    tBase.position.set(x, 0.23, z); tBase.scale.set(0.38, 0.05, 0.38); bundCafeGroup.add(tBase);
    const tCol = new THREE.Mesh(cylinderGeo, materials.citySteel);
    tCol.position.set(x, 0.58, z); tCol.scale.set(0.05, 0.72, 0.05); bundCafeGroup.add(tCol);
    const tTop = new THREE.Mesh(cylinderGeo, materials.white);
    tTop.position.set(x, 0.94, z); tTop.scale.set(0.65, 0.05, 0.65); bundCafeGroup.add(tTop);

    // Large Striped Terrace Parasol
    const pPole = new THREE.Mesh(cylinderGeo, materials.citySteel);
    pPole.position.set(x, 1.65, z); pPole.scale.set(0.035, 2.5, 0.035); bundCafeGroup.add(pPole);
    const pTop = new THREE.Mesh(coneGeo, stripeColor);
    pTop.position.set(x, 2.85, z); pTop.scale.set(1.65, 0.55, 1.65); bundCafeGroup.add(pTop);
    const pWhiteStripe = new THREE.Mesh(coneGeo, materials.white);
    pWhiteStripe.position.set(x, 2.82, z); pWhiteStripe.scale.set(1.58, 0.52, 1.58); bundCafeGroup.add(pWhiteStripe);

    // Tabletop porcelain coffee mugs and croissants/boba
    for (const [cdx, cdz] of [[-0.24, 0.1], [0.24, -0.1]]) {
      const mug = new THREE.Mesh(cylinderGeo, materials.white);
      mug.position.set(x + cdx, 1.02, z + cdz); mug.scale.set(0.07, 0.1, 0.07); bundCafeGroup.add(mug);
      const coffeeSurface = new THREE.Mesh(cylinderGeo, materials.roofOrange);
      coffeeSurface.position.set(x + cdx, 1.075, z + cdz); coffeeSurface.scale.set(0.065, 0.01, 0.065); bundCafeGroup.add(coffeeSurface);
    }
    const pastryPlate = new THREE.Mesh(cylinderGeo, materials.white);
    pastryPlate.position.set(x, 0.97, z); pastryPlate.scale.set(0.18, 0.02, 0.18); bundCafeGroup.add(pastryPlate);
    const pastry = new THREE.Mesh(sphereGeo, materials.neonGold);
    pastry.position.set(x, 1.01, z); pastry.scale.set(0.12, 0.05, 0.08); bundCafeGroup.add(pastry);

    // Two Woven Bistro Chairs (Facing each other across table, legs flush under seat)
    for (const [cx, cdir, cYaw] of [[x - 0.75, -1, Math.PI / 2], [x + 0.75, 1, -Math.PI / 2]]) {
      block(cx, 0.56, z, 0.46, 0.05, 0.46, materials.wood, false);
      block(cx + cdir * 0.20, 0.88, z, 0.05, 0.62, 0.46, materials.wood, false);
      for (const legX of [-0.18, 0.18]) for (const legZ of [-0.18, 0.18]) {
        const cLeg = new THREE.Mesh(cylinderGeo, materials.citySteel);
        cLeg.position.set(cx + legX, 0.37, z + legZ); cLeg.scale.set(0.025, 0.34, 0.025); bundCafeGroup.add(cLeg);
      }
      outdoorSitSpots.push({ x: cx, y: 0.22, z, yaw: cYaw, label: "Bund Café Seat" });
    }
    outdoorColliders.push({ type: "circle", x, z, radius: 0.75 });
  });

  // 4. Barista Bar Counter & Espresso Station (x = 34.0, z = -43.0)
  const barX = 33.8, barZ = -43.0;
  block(barX, 0.65, barZ, 3.8, 1.1, 1.2, materials.polishedGranite, false);
  block(barX, 1.22, barZ, 4.0, 0.08, 1.35, materials.white, false);
  outdoorColliders.push({ type: "box", x: barX, z: barZ, halfX: 2.1, halfZ: 0.85 });

  // Chrome Italian Espresso Machine
  block(barX - 0.75, 1.52, barZ, 0.95, 0.52, 0.65, materials.citySteel, false);
  for (const pfX of [-0.22, 0.22]) {
    const portafilter = new THREE.Mesh(cylinderGeo, materials.roofDark);
    portafilter.position.set(barX - 0.75 + pfX, 1.42, barZ + 0.38); portafilter.rotation.x = Math.PI / 2;
    portafilter.scale.set(0.04, 0.22, 0.04); bundCafeGroup.add(portafilter);
  }
  const chimney = new THREE.Mesh(cylinderGeo, materials.citySteel);
  chimney.position.set(barX - 0.75, 1.84, barZ); chimney.scale.set(0.05, 0.25, 0.05); bundCafeGroup.add(chimney);

  // Pastry Display Showcase
  block(barX + 0.85, 1.45, barZ, 1.1, 0.42, 0.6, materials.skybridgeGlass, false);
  for (let d = -0.3; d <= 0.3; d += 0.3) {
    const pastryItem = new THREE.Mesh(sphereGeo, materials.neonGold);
    pastryItem.position.set(barX + 0.85 + d, 1.32, barZ); pastryItem.scale.set(0.08, 0.04, 0.06); bundCafeGroup.add(pastryItem);
  }

  // Overhead Glowing Neon Café Marquee Sign
  for (const sx of [-1.6, 1.6]) {
    const signPost = new THREE.Mesh(cylinderGeo, materials.citySteel);
    signPost.position.set(barX + sx, 2.45, barZ); signPost.scale.set(0.04, 2.5, 0.04); bundCafeGroup.add(signPost);
  }
  block(barX, 3.65, barZ, 3.6, 0.65, 0.16, materials.roofDark, false);
  const cafeSignCanvas = document.createElement("canvas"); cafeSignCanvas.width = 512; cafeSignCanvas.height = 128;
  const cafeCtx = cafeSignCanvas.getContext("2d");
  cafeCtx.fillStyle = "#120e0a"; cafeCtx.fillRect(0, 0, 512, 128);
  cafeCtx.strokeStyle = "#ff9a3c"; cafeCtx.lineWidth = 6; cafeCtx.strokeRect(4, 4, 504, 120);
  cafeCtx.fillStyle = "#ffe2a1"; cafeCtx.font = "bold 32px sans-serif"; cafeCtx.textAlign = "center"; cafeCtx.textBaseline = "middle";
  cafeCtx.fillText("☕ 外滩天际线咖啡", 256, 44);
  cafeCtx.fillStyle = "#00f0ff"; cafeCtx.font = "18px sans-serif";
  cafeCtx.fillText("BUND SKYLINE RIVERSIDE CAFE", 256, 86);
  const cafeSignTex = new THREE.CanvasTexture(cafeSignCanvas); cafeSignTex.colorSpace = THREE.SRGBColorSpace;
  const cafeSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.58), new THREE.MeshBasicMaterial({ map: cafeSignTex, side: THREE.DoubleSide }));
  cafeSignMesh.position.set(barX, 3.65, barZ + 0.09); bundCafeGroup.add(cafeSignMesh);

  // 3D Barista Lin (林咖啡师) standing behind counter
  const barista = new THREE.Group();
  barista.position.set(barX, 0.20, barZ - 0.65);
  // Body (Dark barista apron)
  const bBody = new THREE.Mesh(cylinderGeo, materials.roofDark);
  bBody.position.set(0, 0.95, 0); bBody.scale.set(0.24, 0.85, 0.2); barista.add(bBody);
  // Head
  const bHead = new THREE.Mesh(sphereGeo, materials.white);
  bHead.position.set(0, 1.55, 0); bHead.scale.setScalar(0.18); barista.add(bHead);
  // Barista Cap
  const bCap = new THREE.Mesh(cylinderGeo, materials.roofDark);
  bCap.position.set(0, 1.72, 0); bCap.scale.set(0.19, 0.08, 0.19); barista.add(bCap);
  // Milk Pitcher in hand
  const bPitcher = new THREE.Mesh(cylinderGeo, materials.citySteel);
  bPitcher.position.set(0.25, 1.15, 0.22); bPitcher.scale.set(0.06, 0.14, 0.06); barista.add(bPitcher);
  bundCafeGroup.add(barista);

  // 5. High-Powered Bund Scenic Telescope at Café Edge (x = 22.0, z = -47.0)
  const cafeScopeBase = new THREE.Mesh(cylinderGeo, materials.gold);
  cafeScopeBase.position.set(22.0, 0.68, -47.1); cafeScopeBase.scale.set(0.12, 1.15, 0.12); bundCafeGroup.add(cafeScopeBase);
  const cafeScopeTube = new THREE.Mesh(cylinderGeo, materials.gold);
  cafeScopeTube.position.set(22.0, 1.30, -47.25); cafeScopeTube.rotation.x = Math.PI / 2.3; cafeScopeTube.scale.set(0.16, 0.55, 0.16); bundCafeGroup.add(cafeScopeTube);

  // 3. Animated Huangpu River Sightseeing Cruise Ship (黄浦江游船 · SHANGHAI CRUISE)
  const cruiseShip = new THREE.Group();
  let cruiseShipX = -12;
  let cruiseShipDir = 1;
  cruiseShip.position.set(cruiseShipX, 0.2, -68);
  scene.add(cruiseShip);

  const shipHull = new THREE.Mesh(boxGeo, mat("#f0f3eb", 0.35));
  shipHull.position.set(0, 0.5, 0); shipHull.scale.set(14, 1.25, 3.6); cruiseShip.add(shipHull);
  const shipKeel = new THREE.Mesh(boxGeo, mat("#9c2727", 0.45));
  shipKeel.position.set(0, -0.05, 0); shipKeel.scale.set(14.2, 0.35, 3.4); cruiseShip.add(shipKeel);
  const shipBow = new THREE.Mesh(coneGeo, mat("#f0f3eb", 0.35));
  shipBow.position.set(7.5, 0.5, 0); shipBow.rotation.z = -Math.PI / 2; shipBow.scale.set(1.7, 1.9, 3.5); cruiseShip.add(shipBow);

  const shipSalon = new THREE.Mesh(boxGeo, mat("#e7ece2"));
  shipSalon.position.set(-0.5, 1.45, 0); shipSalon.scale.set(11, 0.95, 2.9); cruiseShip.add(shipSalon);
  const cruiseWinMat = new THREE.MeshBasicMaterial({ color: "#ffe082" });
  for (let w = -4.5; w <= 4.5; w += 1.3) {
    const win = new THREE.Mesh(boxGeo, cruiseWinMat);
    win.position.set(w, 1.5, 1.48); win.scale.set(0.8, 0.45, 0.08); cruiseShip.add(win);
    const winBack = win.clone(); winBack.position.z = -1.48; cruiseShip.add(winBack);
  }

  const shipUpperDeck = new THREE.Mesh(boxGeo, mat("#203448"));
  shipUpperDeck.position.set(-0.8, 2.2, 0); shipUpperDeck.scale.set(7.8, 0.42, 2.6); cruiseShip.add(shipUpperDeck);
  const shipWheelhouse = new THREE.Mesh(boxGeo, mat("#f0f3eb"));
  shipWheelhouse.position.set(2.5, 2.4, 0); shipWheelhouse.scale.set(2.1, 0.85, 2.1); cruiseShip.add(shipWheelhouse);
  const cruiseMast = new THREE.Mesh(cylinderGeo, materials.gold);
  cruiseMast.position.set(0.2, 3.3, 0); cruiseMast.scale.set(0.06, 2.2, 0.06); cruiseShip.add(cruiseMast);

  const navPort = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ff2222" }));
  navPort.position.set(2.6, 2.8, 1.15); navPort.scale.setScalar(0.13); cruiseShip.add(navPort);
  const navStbd = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#22ff44" }));
  navStbd.position.set(2.6, 2.8, -1.15); navStbd.scale.setScalar(0.13); cruiseShip.add(navStbd);

  const fairyColors = ["#ff4081", "#ffd740", "#00e5ff", "#e040fb", "#69f0ae"];
  for (let i = 0; i < 9; i++) {
    const bulb = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: fairyColors[i % fairyColors.length] }));
    bulb.position.set(-4.2 + i * 1.0, 2.5, 1.34); bulb.scale.setScalar(0.09); cruiseShip.add(bulb);
    const bulbB = bulb.clone(); bulbB.position.z = -1.34; cruiseShip.add(bulbB);
  }

  // 4. Floating Lotus Water Lanterns (水上莲花灯)
  const floatingWaterLanterns = [];
  for (let i = 0; i < 14; i++) {
    const lx = -46 + i * 7.2 + (i % 3) * 1.5;
    const lz = -51 - (i % 4) * 2.5;
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(lx, 0.12, lz); scene.add(lanternGroup);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.05, 8), mat("#366847")); lanternGroup.add(pad);
    const petalColor = i % 2 === 0 ? "#ff8da1" : "#ffaec0";
    const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.32, 6), new THREE.MeshBasicMaterial({ color: petalColor }));
    lotus.rotation.x = Math.PI; lotus.position.y = 0.16; lanternGroup.add(lotus);
    const flame = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffe082" }));
    flame.position.y = 0.22; flame.scale.setScalar(0.12); lanternGroup.add(flame);
    floatingWaterLanterns.push({ group: lanternGroup, originY: 0.12, phase: i * 0.85 });
  }

  // 5. THE ICONIC LUJIAZUI SUPER-SKYSCRAPERS (陆家嘴标志性四大天王与超级天际线)

  // (A) ORIENTAL PEARL TOWER (东方明珠广播电视塔 · 468m)
  const pearlX = 22, pearlZ = -120;
  const pearlRubyMat = new THREE.MeshStandardMaterial({ color: "#e43b68", metalness: 0.85, roughness: 0.18, emissive: "#6e152f", emissiveIntensity: 0.35 });
  const pearlGoldMat = new THREE.MeshStandardMaterial({ color: "#ffd54f", metalness: 0.9, roughness: 0.15 });

  // 3 Tripod legs
  for (let a = 0; a < 3; a++) {
    const angle = (a / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(cylinderGeo, materials.roofDark);
    leg.position.set(pearlX + Math.cos(angle) * 3.2, 5.5, pearlZ + Math.sin(angle) * 3.2);
    leg.rotation.z = Math.sin(angle) * 0.16; leg.rotation.x = -Math.cos(angle) * 0.16;
    leg.scale.set(0.42, 11, 0.42); scene.add(leg);
  }
  // Central column shafts
  for (let c = 0; c < 3; c++) {
    const cAngle = (c / 3) * Math.PI * 2 + 0.5;
    const column = new THREE.Mesh(cylinderGeo, mat("#a0b2be", 0.3));
    column.position.set(pearlX + Math.cos(cAngle) * 1.1, 22, pearlZ + Math.sin(cAngle) * 1.1);
    column.scale.set(0.32, 44, 0.32); scene.add(column);
  }
  // Lower Sphere (下球体)
  const lowerPearl = new THREE.Mesh(sphereGeo, pearlRubyMat);
  lowerPearl.position.set(pearlX, 12.5, pearlZ); lowerPearl.scale.setScalar(4.6); scene.add(lowerPearl);
  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.18, 8, 36), pearlGoldMat);
  lowerRing.position.set(pearlX, 12.5, pearlZ); lowerRing.rotation.x = Math.PI / 2; scene.add(lowerRing);

  // 5 Small Intermediate Capsules ("Space City")
  for (let s = 0; s < 5; s++) {
    const sAngle = (s / 5) * Math.PI * 2;
    const smallPearl = new THREE.Mesh(sphereGeo, pearlRubyMat);
    smallPearl.position.set(pearlX + Math.cos(sAngle) * 1.9, 19.5, pearlZ + Math.sin(sAngle) * 1.9);
    smallPearl.scale.setScalar(0.95); scene.add(smallPearl);
  }
  // Upper Sphere (上球体 - Revolving Sightseeing Restaurant)
  const upperPearl = new THREE.Mesh(sphereGeo, pearlRubyMat);
  upperPearl.position.set(pearlX, 27.5, pearlZ); upperPearl.scale.setScalar(3.5); scene.add(upperPearl);
  const upperRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.15, 8, 32), pearlGoldMat);
  upperRing.position.set(pearlX, 27.5, pearlZ); upperRing.rotation.x = Math.PI / 2; scene.add(upperRing);

  // Top Space Capsule (太空舱)
  const spaceCapsule = new THREE.Mesh(sphereGeo, pearlRubyMat);
  spaceCapsule.position.set(pearlX, 39, pearlZ); spaceCapsule.scale.setScalar(1.5); scene.add(spaceCapsule);

  // Antenna Spire & Flashing Aviation Beacon
  const pearlMast1 = new THREE.Mesh(cylinderGeo, materials.roofDark);
  pearlMast1.position.set(pearlX, 45, pearlZ); pearlMast1.scale.set(0.25, 11, 0.25); scene.add(pearlMast1);
  const pearlMast2 = new THREE.Mesh(cylinderGeo, materials.gold);
  pearlMast2.position.set(pearlX, 52, pearlZ); pearlMast2.scale.set(0.12, 6, 0.12); scene.add(pearlMast2);
  const pearlBeaconLight = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ff1133", transparent: true, opacity: 1 }));
  pearlBeaconLight.position.set(pearlX, 55.4, pearlZ); pearlBeaconLight.scale.setScalar(0.45); scene.add(pearlBeaconLight);

  // (B) SHANGHAI TOWER (上海中心大厦 · 632m - Twisting Spiraling Super-Tall)
  const stX = -18, stZ = -136;
  const stGlassMat = new THREE.MeshStandardMaterial({ color: "#25536e", metalness: 0.88, roughness: 0.12, emissive: "#0f2838", emissiveIntensity: 0.2 });
  const stTiers = 10;
  for (let t = 0; t < stTiers; t++) {
    const tierHeight = 6.8;
    const tierY = 3.4 + t * tierHeight;
    const tierScale = 5.6 - t * 0.28;
    const tierMesh = new THREE.Mesh(new THREE.CylinderGeometry(tierScale * 0.92, tierScale, tierHeight, 16), stGlassMat);
    tierMesh.position.set(stX, tierY, stZ);
    tierMesh.rotation.y = t * 0.24; // Signature spiral twist
    scene.add(tierMesh);
    // Glowing floor separator ring
    const tierRing = new THREE.Mesh(new THREE.TorusGeometry(tierScale * 0.96, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: "#4de2ff" }));
    tierRing.position.set(stX, tierY + tierHeight / 2, stZ); tierRing.rotation.x = Math.PI / 2; scene.add(tierRing);
  }
  // Shanghai Tower Crown Spire
  const stSpire = new THREE.Mesh(cylinderGeo, materials.white);
  stSpire.position.set(stX, 73, stZ); stSpire.scale.set(0.2, 5.5, 0.2); scene.add(stSpire);
  const stBeacon = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#4de2ff" }));
  stBeacon.position.set(stX, 75.8, stZ); stBeacon.scale.setScalar(0.35); scene.add(stBeacon);

  // (C) SHANGHAI WORLD FINANCIAL CENTER (SWFC "The Bottle Opener" · 环球金融中心 · 492m)
  const swfcX = 46, swfcZ = -142;
  const swfcMat = new THREE.MeshStandardMaterial({ color: "#1c3c54", metalness: 0.82, roughness: 0.18 });
  const swfcBody = new THREE.Mesh(boxGeo, swfcMat);
  swfcBody.position.set(swfcX, 24, swfcZ); swfcBody.scale.set(6.2, 48, 5.0); scene.add(swfcBody);
  // Iconic Trapezoidal Cutout ("Bottle Opener" Aperture)
  const swfcLeft = new THREE.Mesh(boxGeo, swfcMat);
  swfcLeft.position.set(swfcX - 2.2, 52, swfcZ); swfcLeft.scale.set(1.5, 9, 4.6); scene.add(swfcLeft);
  const swfcRight = new THREE.Mesh(boxGeo, swfcMat);
  swfcRight.position.set(swfcX + 2.2, 52, swfcZ); swfcRight.scale.set(1.5, 9, 4.6); scene.add(swfcRight);
  const swfcTop = new THREE.Mesh(boxGeo, swfcMat);
  swfcTop.position.set(swfcX, 56.8, swfcZ); swfcTop.scale.set(5.9, 1.4, 4.6); scene.add(swfcTop);
  // Glowing aperture rim
  const swfcRim = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: "#e0f7fa" }));
  swfcRim.position.set(swfcX, 51.5, swfcZ); swfcRim.scale.set(2.8, 0.18, 4.7); scene.add(swfcRim);

  // (D) JIN MAO TOWER (金茂大厦 · 420m - Pagoda Rhythmic Stepped Architecture)
  const jmX = 2, jmZ = -134;
  const jmGoldMat = new THREE.MeshStandardMaterial({ color: "#cda052", metalness: 0.75, roughness: 0.28, emissive: "#4a3210", emissiveIntensity: 0.25 });
  const jmTiers = 12;
  for (let j = 0; j < jmTiers; j++) {
    const jH = 3.6;
    const jY = 1.8 + j * jH;
    const jS = 5.8 - j * 0.35;
    const jMesh = new THREE.Mesh(boxGeo, jmGoldMat);
    jMesh.position.set(jmX, jY, jmZ); jMesh.scale.set(jS, jH, jS); scene.add(jMesh);
    // Pagoda setback eaves
    const jEave = new THREE.Mesh(boxGeo, materials.gold);
    jEave.position.set(jmX, jY + jH / 2, jmZ); jEave.scale.set(jS + 0.3, 0.22, jS + 0.3); scene.add(jEave);
  }
  const jmSpire = new THREE.Mesh(cylinderGeo, materials.gold);
  jmSpire.position.set(jmX, 47, jmZ); jmSpire.scale.set(0.18, 7.5, 0.18); scene.add(jmSpire);

  // (E) ANIMATED CYBERPUNK / SHANGHAI LED MEDIA FACADES
  const ledTex1 = createShanghaiBillboardTexture("我❤️上海", "I ❤️ SHANGHAI", "#ff2a6d", "#091018");
  const ledMesh1 = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshBasicMaterial({ map: ledTex1, side: THREE.DoubleSide }));
  ledMesh1.position.set(-36, 26, -114.5); scene.add(ledMesh1);

  const ledTex2 = createShanghaiBillboardTexture("陆家嘴", "LUJIAZUI · FINANCIAL HUB", "#00f0ff", "#061320");
  const ledMesh2 = new THREE.Mesh(new THREE.PlaneGeometry(15, 7.5), new THREE.MeshBasicMaterial({ map: ledTex2, side: THREE.DoubleSide }));
  ledMesh2.position.set(6, 23, -112.5); scene.add(ledMesh2);

  const ledTex3 = createShanghaiBillboardTexture("魔都 · 上海", "WORLDMATES CAMPUS", "#ffd700", "#140c06");
  const ledMesh3 = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: ledTex3, side: THREE.DoubleSide }));
  ledMesh3.position.set(-4, 21, -116.5); scene.add(ledMesh3);

  // (F) SUPPORTING SKYSCRAPER CLUSTER WITH ILLUMINATED OFFICE WINDOWS
  const cityMats = [mat("#21384c"), mat("#1e2f3d"), mat("#2d485a"), mat("#192938")];
  const winYellow = new THREE.MeshBasicMaterial({ color: "#ffe082" });
  const winCyan = new THREE.MeshBasicMaterial({ color: "#80deea" });

  const extraTowers = [
    { x: -54, z: -128, w: 7.5, d: 7.5, h: 36, matIdx: 0 },
    { x: -44, z: -138, w: 8.0, d: 7.0, h: 42, matIdx: 1 },
    { x: -36, z: -122, w: 8.5, d: 7.5, h: 34, matIdx: 2 },
    { x: -26, z: -144, w: 7.0, d: 7.0, h: 46, matIdx: 3 },
    { x: -8, z: -148, w: 8.0, d: 7.5, h: 50, matIdx: 0 },
    { x: 12, z: -136, w: 7.5, d: 6.5, h: 38, matIdx: 1 },
    { x: 32, z: -132, w: 8.2, d: 7.2, h: 44, matIdx: 2 },
    { x: 58, z: -135, w: 7.8, d: 7.0, h: 37, matIdx: 3 },
    { x: 68, z: -145, w: 8.5, d: 8.0, h: 45, matIdx: 0 },
    { x: -66, z: -140, w: 9.0, d: 8.5, h: 40, matIdx: 1 },
    { x: 80, z: -150, w: 9.5, d: 8.5, h: 48, matIdx: 2 },
  ];
  extraTowers.forEach(t => {
    block(t.x, t.h / 2, t.z, t.w, t.h, t.d, cityMats[t.matIdx], false);
    // Crown edge
    block(t.x, t.h + 0.3, t.z, t.w * 0.8, 0.6, t.d * 0.8, materials.roofDark, false);
    // Window grid
    const floors = Math.floor(t.h / 3.2);
    for (let f = 1; f < floors; f++) {
      for (let col = -1; col <= 1; col++) {
        const win = new THREE.Mesh(boxGeo, (f + col) % 3 === 0 ? winCyan : winYellow);
        win.position.set(t.x + col * (t.w * 0.3), f * 3.2, t.z + t.d / 2 + 0.05);
        win.scale.set(t.w * 0.22, 1.2, 0.08); scene.add(win);
      }
    }
  });
  function createNeonBladeSign(x, y, z, text, subtext, color = "#ff2a6d", facingZ = 1) {
    const c = document.createElement("canvas"); c.width = 128; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0c131a"; ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 120, 504);
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.fillStyle = color; ctx.font = "bold 38px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text[i], 64, 52 + i * 46);
    }
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 18px sans-serif";
    ctx.fillText(subtext, 64, 465);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 3.2), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    signMesh.position.set(x, y, z);
    signMesh.rotation.y = Math.PI / 2;
    scene.add(signMesh);
    const bracket = new THREE.Mesh(boxGeo, materials.citySteel);
    bracket.position.set(x, y + 1.2, z - facingZ * 0.45);
    bracket.scale.set(0.08, 0.08, 0.9); scene.add(bracket);
  }

  const exteriorEntrances = [];
  const animatedDoorways = [];
  const roomIdByBuilding = { "Lantern Chinese School": "classroom", "Tea House": "teahouse", Bookshop: "library", "Garden Hall": "garden-hall", "Student House": "home", "Shanghai Noodle House": "food", "Dumpling & Tea": "dumpling", "Shanghai Coffee": "cafe", "World Culture Museum": "museum", "Art & Music Studio": "studio", "Riverside Garden": "garden", "Culture Memory House": "culture-house", "Worldmates Gym": "gym", "Shanghai Family Restaurant": "restaurant", "Chinese Math House": "math-house", "Shanghai Coffee Lab": "coffee-house", "Shanghai Sky Apartment": "apartment", "HeyTea Boba Shop": "milktea", "Shanghai Times Mall": "mall", "Shanghai Tourist Center": "tourist-center", "Wukang Bakery & Cafe": "wukang-cafe", "Shanghai Night Market": "night-market", "Shanghai Neon Club": "nightclub" };
  const buildingFootprints = [];
  function getCameraObstacleDistance(ox, oz, dx, dz, maxDist) {
    let closestDist = maxDist;
    const padding = 0.22;
    for (let i = 0; i < buildingFootprints.length; i++) {
      const b = buildingFootprints[i];
      const minX = b.x - b.halfX - padding;
      const maxX = b.x + b.halfX + padding;
      const minZ = b.z - b.halfZ - padding;
      const maxZ = b.z + b.halfZ + padding;

      if (ox >= minX && ox <= maxX && oz >= minZ && oz <= maxZ) continue;

      let tmin = 0;
      let tmax = closestDist;

      if (Math.abs(dx) > 1e-5) {
        const invD = 1.0 / dx;
        let t1 = (minX - ox) * invD;
        let t2 = (maxX - ox) * invD;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      } else {
        if (ox < minX || ox > maxX) continue;
      }

      if (Math.abs(dz) > 1e-5) {
        const invD = 1.0 / dz;
        let t1 = (minZ - oz) * invD;
        let t2 = (maxZ - oz) * invD;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) continue;
      } else {
        if (oz < minZ || oz > maxZ) continue;
      }

      if (tmin > 0 && tmin < closestDist) {
        closestDist = tmin;
      }
    }

    // Check outdoor street lamps, columns, trees, and kiosks so camera never gets blocked by vertical poles
    for (let i = 0; i < outdoorColliders.length; i++) {
      const c = outdoorColliders[i];
      if (c.type === "box") {
        const pad = 0.25;
        const minX = c.x - c.halfX - pad, maxX = c.x + c.halfX + pad;
        const minZ = c.z - c.halfZ - pad, maxZ = c.z + c.halfZ + pad;
        if (ox >= minX && ox <= maxX && oz >= minZ && oz <= maxZ) continue;
        let tmin = 0, tmax = closestDist;
        if (Math.abs(dx) > 1e-5) {
          const invD = 1.0 / dx;
          let t1 = (minX - ox) * invD, t2 = (maxX - ox) * invD;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        } else if (ox < minX || ox > maxX) continue;
        if (Math.abs(dz) > 1e-5) {
          const invD = 1.0 / dz;
          let t1 = (minZ - oz) * invD, t2 = (maxZ - oz) * invD;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        } else if (oz < minZ || oz > maxZ) continue;
        if (tmin > 0.4 && tmin < closestDist) closestDist = tmin;
      } else if (c.type === "circle") {
        const rEff = c.radius + 0.35;
        const dirLen = Math.hypot(dx, dz);
        if (dirLen > 1e-5) {
          const ux = dx / dirLen, uz = dz / dirLen;
          const fx = c.x - ox, fz = c.z - oz;
          const proj = fx * ux + fz * uz;
          if (proj > 0.4 && proj - rEff < closestDist) {
            const dPerpSq = (fx * fx + fz * fz) - proj * proj;
            if (dPerpSq < rEff * rEff) {
              const t = proj - Math.sqrt(Math.max(0, rEff * rEff - dPerpSq));
              if (t > 0.4 && t < closestDist) closestDist = t;
            }
          }
        }
      }
    }

    return closestDist;
  }
  function building(x, z, width, depth, height, wall, roof, label, sign = "学") {
    buildingFootprints.push({ x, z, halfX: width / 2 + 0.15, halfZ: depth / 2 + 0.15, roomId: roomIdByBuilding[label] || null });
    const frontSign = z <= 0 ? 1 : -1;
    const facadeZ = z + frontSign * depth / 2;
    const doorWidth = Math.min(3.6, width * 0.32);
    const wallThickness = 0.42;
    const sideSegment = Math.max(0.15, (width - doorWidth) / 2);

    outdoorColliders.push(
      { type: "box", x, z: z - frontSign * depth / 2, halfX: width / 2, halfZ: wallThickness },
      { type: "box", x: x - width / 2, z, halfX: wallThickness, halfZ: depth / 2 },
      { type: "box", x: x + width / 2, z, halfX: wallThickness, halfZ: depth / 2 },
      { type: "box", x: x - (doorWidth + sideSegment) / 2, z: facadeZ, halfX: sideSegment / 2, halfZ: wallThickness },
      { type: "box", x: x + (doorWidth + sideSegment) / 2, z: facadeZ, halfX: sideSegment / 2, halfZ: wallThickness },
    );
    const doorway = { roomId: roomIdByBuilding[label] || null, x, z, frontSign, facadeZ, doorWidth, doors: [], openRequested: false };
    animatedDoorways.push(doorway);
    if (doorway.roomId) exteriorEntrances.push(doorway);
    const doorwayTop = 2.44;

    // --- ARCHITECTURAL BRANCH: 1. LANTERN CHINESE SCHOOL (NEOCLASSICAL BUND ACADEMIC PALACE) ---
    if (label === "Lantern Chinese School") {
      const schHeight = 13.5;
      block(x, schHeight / 2, z - frontSign * depth / 2, width, schHeight, 0.4, materials.shanghaiLimestone);
      block(x - width / 2, schHeight / 2, z, 0.4, schHeight, depth, materials.shanghaiLimestone);
      block(x + width / 2, schHeight / 2, z, 0.4, schHeight, depth, materials.shanghaiLimestone);
      const sideWidth = (width - doorWidth) / 2;
      block(x - (doorWidth + sideWidth) / 2, schHeight / 2, facadeZ, sideWidth, schHeight, 0.4, materials.shanghaiLimestone);
      block(x + (doorWidth + sideWidth) / 2, schHeight / 2, facadeZ, sideWidth, schHeight, 0.4, materials.shanghaiLimestone);
      block(x, (schHeight + doorwayTop) / 2, facadeZ, doorWidth, schHeight - doorwayTop, 0.4, materials.shanghaiLimestone);

      // Grand Entrance Staircase & Stone Plinth
      block(x, 0.22, facadeZ + frontSign * 1.6, doorWidth + 4.2, 0.44, 2.8, materials.stone, false);
      block(x, 0.44, facadeZ + frontSign * 1.1, doorWidth + 2.8, 0.44, 1.8, materials.stone, false);

      // Stately Double-Height Colonnade (6 Corinthian Columns)
      for (let i = -2; i <= 3; i++) {
        const colX = x + (i - 0.5) * (width * 0.16);
        const col = new THREE.Mesh(cylinderGeo, materials.shanghaiLimestone);
        col.position.set(colX, 5.8, facadeZ + frontSign * 0.95);
        col.scale.set(0.38, 11.2, 0.38); col.castShadow = true; scene.add(col);
        block(colX, 11.5, facadeZ + frontSign * 0.95, 1.0, 0.45, 1.0, materials.gold, false);
      }

      // Grand Entablature & Pediment (Bund Neoclassical Roof Front)
      block(x, 12.0, facadeZ + frontSign * 0.95, width * 0.92, 0.7, 1.2, materials.shanghaiLimestone, false);
      const pediment = new THREE.Mesh(coneGeo, materials.shanghaiLimestone);
      pediment.position.set(x, 13.8, facadeZ + frontSign * 0.95);
      pediment.scale.set(width * 0.46, 2.8, 1.1); pediment.rotation.y = Math.PI / 4; scene.add(pediment);

      // High Arched Classical Windows
      for (let wIdx = -2; wIdx <= 2; wIdx++) {
        if (wIdx === 0) continue;
        const winX = x + wIdx * (width * 0.2);
        block(winX, 8.2, facadeZ + frontSign * 0.25, 1.4, 3.2, 0.2, materials.winYellow, false);
        block(winX, 8.2, facadeZ + frontSign * 0.28, 1.5, 3.3, 0.08, materials.polishedGranite, false);
      }

      // Towering Central Clock Tower (Customs House style) rising to 26m
      const towerY = schHeight + 5.5;
      block(x, towerY, z, 6.2, 11.0, 6.2, materials.shanghaiLimestone, false);
      block(x, towerY + 5.8, z, 6.6, 0.8, 6.6, materials.polishedGranite, false);
      // 4-Sided Illuminated Clock Dials
      for (const [rotY, cdx, cdz] of [[0, 0, 3.15], [Math.PI, 0, -3.15], [Math.PI/2, 3.15, 0], [-Math.PI/2, -3.15, 0]]) {
        const dial = new THREE.Mesh(cylinderGeo, materials.winYellow);
        dial.position.set(x + cdx, towerY + 2.4, z + cdz); dial.scale.set(1.4, 0.15, 1.4);
        dial.rotation.x = Math.PI / 2; dial.rotation.z = rotY; scene.add(dial);
      }
      const dome = new THREE.Mesh(sphereGeo, materials.roofDark);
      dome.position.set(x, towerY + 7.8, z); dome.scale.set(2.8, 2.5, 2.8); scene.add(dome);
      const spire = new THREE.Mesh(cylinderGeo, materials.gold);
      spire.position.set(x, towerY + 11.2, z); spire.scale.set(0.18, 4.8, 0.18); scene.add(spire);
      const beacon = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ff4444" }));
      beacon.position.set(x, towerY + 13.8, z); beacon.scale.setScalar(0.28); scene.add(beacon);

      // Flagpoles in front of School
      for (const flagX of [x - 5.5, x + 5.5]) {
        const pole = new THREE.Mesh(cylinderGeo, materials.citySteel);
        pole.position.set(flagX, 4.5, facadeZ + frontSign * 2.8);
        pole.scale.set(0.06, 9.0, 0.06); scene.add(pole);
        const flag = new THREE.Mesh(boxGeo, materials.metroRed);
        flag.position.set(flagX + 0.65, 8.2, facadeZ + frontSign * 2.8);
        flag.scale.set(1.2, 0.75, 0.04); scene.add(flag);
      }

      // Bronze Marquee Sign
      const schSignCanvas = document.createElement("canvas"); schSignCanvas.width = 1024; schSignCanvas.height = 192;
      const sctx = schSignCanvas.getContext("2d"); sctx.fillStyle = "#16281e"; sctx.fillRect(0, 0, 1024, 192);
      sctx.strokeStyle = "#e6ad52"; sctx.lineWidth = 10; sctx.strokeRect(6, 6, 1012, 180);
      sctx.fillStyle = "#ffd572"; sctx.font = "bold 60px serif"; sctx.textAlign = "center"; sctx.textBaseline = "middle";
      sctx.fillText("上海世友学院 · WORLDMATES SCHOOL", 512, 96);
      const schSignTex = new THREE.CanvasTexture(schSignCanvas); schSignTex.colorSpace = THREE.SRGBColorSpace;
      const schSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.4), new THREE.MeshBasicMaterial({ map: schSignTex, side: THREE.DoubleSide }));
      schSignMesh.position.set(x, 4.4, facadeZ + frontSign * 1.6); schSignMesh.rotation.y = frontSign < 0 ? Math.PI : 0; scene.add(schSignMesh);

    // --- ARCHITECTURAL BRANCH: 2. MODERN MULTI-STORY SHANGHAI COMMERCIAL TOWERS ---
    } else {
      const towerHeight = Math.max(height * 2.8, 16.5);
      const isEmerald = (Math.abs(Math.floor(x * 7 + z * 3)) % 2 === 0);
      const facadeGlass = isEmerald ? materials.glassCurtainEmerald : materials.glassCurtain;

      // Solid ground-floor commercial plinth (0 - 4.5m)
      block(x, 2.25, z - frontSign * depth / 2, width, 4.5, 0.4, materials.polishedGranite, false);
      block(x - width / 2, 2.25, z, 0.4, 4.5, depth, materials.polishedGranite, false);
      block(x + width / 2, 2.25, z, 0.4, 4.5, depth, materials.polishedGranite, false);
      const sideWidth = (width - doorWidth) / 2;
      block(x - (doorWidth + sideWidth) / 2, 2.25, facadeZ, sideWidth, 4.5, 0.4, materials.polishedGranite, false);
      block(x + (doorWidth + sideWidth) / 2, 2.25, facadeZ, sideWidth, 4.5, 0.4, materials.polishedGranite, false);
      block(x, (4.5 + doorwayTop) / 2, facadeZ, doorWidth, 4.5 - doorwayTop, 0.4, materials.polishedGranite, false);

      // Floor-to-ceiling glass display windows on ground floor
      for (const side of [-1, 1]) {
        const winCenterX = x + side * (doorWidth / 2 + sideWidth / 2);
        const winWidth = sideWidth * 0.78;
        block(winCenterX, 1.8, facadeZ + frontSign * 0.24, winWidth, 2.6, 0.08, materials.glassStorefront, false);
        block(winCenterX, 1.8, facadeZ + frontSign * 0.12, winWidth * 0.9, 2.4, 0.05, materials.winYellow, false);
      }

      // Upper floors: Modern Glass Curtain Wall (4.5m to towerHeight)
      const upperHeight = towerHeight - 4.5;
      const upperCenterY = 4.5 + upperHeight / 2;
      block(x, upperCenterY, z - frontSign * depth / 2, width * 0.98, upperHeight, 0.35, facadeGlass, false);
      block(x - width / 2, upperCenterY, z, 0.35, upperHeight, depth * 0.98, facadeGlass, false);
      block(x + width / 2, upperCenterY, z, 0.35, upperHeight, depth * 0.98, facadeGlass, false);
      block(x, upperCenterY, facadeZ, width * 0.98, upperHeight, 0.35, facadeGlass, false);

      // Aluminum Floor Spandrels & Horizontal Louvers
      const numFloors = Math.floor(towerHeight / 3.4);
      for (let f = 1; f < numFloors; f++) {
        const fy = 4.5 + (f - 1) * 3.4;
        block(x, fy, facadeZ + frontSign * 0.22, width * 1.01, 0.35, 0.48, materials.citySteel, false);
        for (let col = -2; col <= 2; col++) {
          const colX = x + col * (width * 0.18);
          const winLight = ((f + col + Math.floor(x)) % 3 === 0) ? materials.winCyan : (((f + col) % 2 === 0) ? materials.winYellow : facadeGlass);
          block(colX, fy + 1.6, facadeZ + frontSign * 0.22, width * 0.12, 1.9, 0.08, winLight, false);
        }
      }

      // Vertical Architectural LED Corner Accent Lighting Strips (Iconic Shanghai Night Facade)
      const cornerColor = (label.includes("HeyTea") || label.includes("Mall")) ? materials.neonCyan : materials.neonGold;
      for (const cx of [-width / 2 - 0.05, width / 2 + 0.05]) {
        for (const cz of [-depth / 2 - 0.05, depth / 2 + 0.05]) {
          const ledStrip = new THREE.Mesh(boxGeo, cornerColor);
          ledStrip.position.set(x + cx, towerHeight / 2, z + cz);
          ledStrip.scale.set(0.14, towerHeight, 0.14); scene.add(ledStrip);
        }
      }

      // Rooftop Penthouse & Crown Architecture
      block(x, towerHeight + 1.2, z, width * 0.72, 2.4, depth * 0.72, materials.polishedGranite, false);
      block(x, towerHeight + 2.45, z, width * 0.75, 0.18, depth * 0.75, cornerColor, false);
      const ant = new THREE.Mesh(cylinderGeo, materials.citySteel);
      ant.position.set(x, towerHeight + 4.2, z); ant.scale.set(0.12, 4.2, 0.12); scene.add(ant);
      const bcn = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ff2222" }));
      bcn.position.set(x, towerHeight + 6.4, z); bcn.scale.setScalar(0.25); scene.add(bcn);

      // Modern Entrance Canopy
      block(x, 3.2, facadeZ + frontSign * 1.15, doorWidth + 1.8, 0.22, 2.1, materials.polishedGranite, false);
      block(x, 3.32, facadeZ + frontSign * 1.15, doorWidth + 1.84, 0.06, 2.14, materials.gold, false);
      for (const lx of [-doorWidth * 0.35, doorWidth * 0.35]) {
        for (const lz of [0.55, 1.65]) {
          const dl = new THREE.Mesh(sphereGeo, materials.winYellow);
          dl.position.set(x + lx, 3.08, facadeZ + frontSign * lz);
          dl.scale.setScalar(0.12); scene.add(dl);
        }
      }

      // Dining & Street Commercial Touches: Awnings & Neon Blade Signs
      const isFood = (label.includes("Noodle") || label.includes("Dumpling") || label.includes("Coffee") || label.includes("Tea") || label.includes("Restaurant") || label.includes("Boba"));
      if (isFood) {
        const awningZ = facadeZ + frontSign * 1.15;
        const colors = [materials.roofRed, materials.white, materials.roofOrange, materials.white];
        for (let p = 0; p < 8; p++) {
          const pw = width / 8;
          block(x - width / 2 + pw * (p + 0.5), 3.45, awningZ, pw + 0.02, 0.18, 1.5, colors[p % colors.length], false);
        }
        const bladeText = label.includes("Noodle") ? "老上海面馆" : (label.includes("Dumpling") ? "南翔小笼包" : (label.includes("HeyTea") ? "喜茶灵感" : (label.includes("Coffee") ? "精品咖啡" : "上海茶馆")));
        const bladeSub = label.includes("Noodle") ? "NOODLES" : (label.includes("Dumpling") ? "DIM SUM" : (label.includes("HeyTea") ? "HEYTEA" : "CAFE"));
        createNeonBladeSign(x + (width / 2 + 0.3), 6.5, facadeZ, bladeText, bladeSub, isEmerald ? "#00f0ff" : "#ff2a6d", frontSign);

        // Outdoor Sidewalk Café Deck with Chic Parasol & Table
        const deckX = x - width * 0.32, deckZ = facadeZ + frontSign * 2.4;
        block(deckX, 0.08, deckZ, 2.8, 0.14, 2.6, materials.wood, false);
        block(deckX, 0.72, deckZ, 0.9, 0.06, 0.9, materials.white, false);
        const tPole = new THREE.Mesh(cylinderGeo, materials.citySteel);
        tPole.position.set(deckX, 0.36, deckZ); tPole.scale.set(0.06, 0.72, 0.06); scene.add(tPole);
        const parasolPole = new THREE.Mesh(cylinderGeo, materials.citySteel);
        parasolPole.position.set(deckX, 1.45, deckZ); parasolPole.scale.set(0.04, 2.2, 0.04); scene.add(parasolPole);
        const parasolTop = new THREE.Mesh(coneGeo, materials.roofRed);
        parasolTop.position.set(deckX, 2.45, deckZ); parasolTop.scale.set(1.5, 0.55, 1.5); scene.add(parasolTop);
      }

      // Modern Storefront Marquee Sign Above Canopy
      const signCanvas = document.createElement("canvas"); signCanvas.width = 512; signCanvas.height = 128;
      const ctx = signCanvas.getContext("2d");
      ctx.fillStyle = "#0a131e"; ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = "#e6ad52"; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 504, 120);
      ctx.fillStyle = "#ffde59"; ctx.font = "bold 44px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`${sign} ${label}`, 256, 52);
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 20px sans-serif";
      ctx.fillText("SHANGHAI METROPOLIS FLAGSHIP", 256, 96);
      const signTexture = new THREE.CanvasTexture(signCanvas); signTexture.colorSpace = THREE.SRGBColorSpace;
      const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(3.6, width * 0.75), 0.9), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true }));
      signBoard.position.set(x, 4.05, facadeZ + frontSign * 0.28); signBoard.rotation.y = frontSign < 0 ? Math.PI : 0; scene.add(signBoard);
    }

    // Modern glass entrance doors with polished metal jambs
    block(x - doorWidth / 2 - 0.11, 1.15, facadeZ + frontSign * 0.08, 0.22, 2.3, 0.24, materials.polishedGranite);
    block(x + doorWidth / 2 + 0.11, 1.15, facadeZ + frontSign * 0.08, 0.22, 2.3, 0.24, materials.polishedGranite);
    block(x, 2.32, facadeZ + frontSign * 0.08, doorWidth + 0.44, 0.24, 0.24, materials.gold);

    for (const side of [-1, 1]) {
      const hinge = new THREE.Group();
      hinge.position.set(x + side * doorWidth / 2, 1.08, facadeZ + frontSign * 0.24);
      const leaf = new THREE.Mesh(boxGeo, materials.door);
      leaf.scale.set(doorWidth / 2, 2.08, 0.14);
      leaf.position.x = -side * doorWidth / 4;
      leaf.castShadow = true; leaf.receiveShadow = true;
      hinge.add(leaf); scene.add(hinge);
      const insetPanel = new THREE.Mesh(boxGeo, materials.glassStorefront);
      insetPanel.scale.set(doorWidth * 0.34, 1.34, 0.055);
      insetPanel.position.set(leaf.position.x, -0.08, frontSign * 0.1);
      hinge.add(insetPanel);
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), materials.gold);
      handle.position.set(-side * (doorWidth / 4 - 0.16), -0.05, frontSign * 0.1);
      hinge.add(handle);
      doorway.doors.push({ hinge, side, openAngle: -side * frontSign * 1.05 });
    }
    block(x, 0.15, facadeZ + frontSign * 0.9, doorWidth + 1.4, 0.3, 1.5, materials.stone, false);
  }

  // A low-poly hipped roof with a real ridgeline reads as a Chinese roof from
  // the player camera, while staying cheap to render on phones.
  function addChineseRoof(x, y, z, width, depth, rise, material) {
    const w = width / 2, d = depth / 2, r = rise;
    const vertices = [
      -w,0,-d,  w,0,-d,  w,0,d,  -w,0,d,
      0,r,-d * 0.45, 0,r,d * 0.45,
    ];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex([0,3,5, 0,5,4, 1,2,5, 1,5,4, 0,1,4, 3,2,5]);
    geometry.computeVertexNormals();
    const roofMaterial = material.clone(); roofMaterial.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geometry, roofMaterial);
    mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    // Warm ridge cap and lifted corners give the roof a distinctive silhouette.
    block(x, y + r + 0.08, z, 0.32, 0.16, depth * 0.55, materials.gold, false);
    for (const [dx,dz] of [[-w,-d],[w,-d],[-w,d],[w,d]]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), materials.gold);
      finial.position.set(x+dx,y+0.08,z+dz); finial.scale.set(1,0.7,1); scene.add(finial);
    }
    return mesh;
  }

  // ==========================================================================
  // SHANGHAI METROPOLIS CITY CENTER: URBAN GROUND, SKYBRIDGE & LANDMARKS
  // ==========================================================================

  // 1. Grand City District Ground & Multi-Lane Asphalt Avenues
  block(0, -0.06, 0, 142, 0.2, 122, materials.citySidewalk, false);
  // Surrounding peripheral landscape
  block(0, -0.22, 0, 360, 0.35, 360, materials.grass, false);

  // North-South 4-Lane City Avenue (14m wide)
  block(0, 0.015, 0, 14.0, 0.06, 114, materials.asphaltDark, false);
  // Double Yellow Center Divider Lines (Only on active vehicular traffic avenues outside pedestrian skybridge plaza)
  // North section heading toward Bund (z: -25.5 to -56.5)
  block(-0.12, 0.05, -41.0, 0.12, 0.02, 31, materials.asphaltYellow, false);
  block(0.12, 0.05, -41.0, 0.12, 0.02, 31, materials.asphaltYellow, false);
  // South section (z: 25.5 to 56.5)
  block(-0.12, 0.05, 41.0, 0.12, 0.02, 31, materials.asphaltYellow, false);
  block(0.12, 0.05, 41.0, 0.12, 0.02, 31, materials.asphaltYellow, false);
  // White Dashed Lane Dividers (Only on active driving lanes)
  for (let zLane = -50; zLane <= 50; zLane += 6) {
    if (Math.abs(zLane) < 26) continue; // Keep central pedestrian overpass and plaza clear
    block(-3.5, 0.05, zLane, 0.12, 0.02, 3.2, materials.asphaltMarking, false);
    block(3.5, 0.05, zLane, 0.12, 0.02, 3.2, materials.asphaltMarking, false);
  }

  // East-West REAL NANJING ROAD PEDESTRIAN BOULEVARD (南京路步行街 · Gleaming Polished Granite Promenade!)
  const nanjingGraniteMat = new THREE.MeshStandardMaterial({ color: "#d6c3ba", emissive: "#33221f", emissiveIntensity: 0.45, roughness: 0.24, metalness: 0.24 });
  const nanjingCenterStripMat = new THREE.MeshStandardMaterial({ color: "#ecdac8", emissive: "#452f24", emissiveIntensity: 0.52, roughness: 0.2, metalness: 0.2 });
  const nanjingInlayMat = new THREE.MeshStandardMaterial({ color: "#9c786a", emissive: "#241612", emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.22 });
  block(0, 0.02, 0, 118, 0.06, 14.4, nanjingGraniteMat, false);
  // Warm champagne central pedestrian promenade strip & inlaid stone bands
  block(0, 0.052, 0, 116, 0.014, 5.2, nanjingCenterStripMat, false);
  block(0, 0.054, -2.75, 116, 0.015, 0.26, nanjingInlayMat, false);
  block(0, 0.054, 2.75, 116, 0.015, 0.26, nanjingInlayMat, false);
  // Subtle recessed golden LED promenade trim lines along both pedestrian curbs
  block(0, 0.056, -6.85, 116, 0.016, 0.12, materials.neonGold, false);
  block(0, 0.056, 6.85, 116, 0.016, 0.12, materials.neonGold, false);
  // Decorative granite tile bands across the boulevard (like real Nanjing Road paving!)
  for (let bx = -54; bx <= 54; bx += 6) {
    if (Math.abs(bx) < 12) continue;
    block(bx, 0.055, 0, 0.28, 0.014, 13.4, nanjingInlayMat, false);
  }

  // --- REAL NANJING ROAD: TOWERING VERTICAL ILLUMINATED CHINESE NEON BLADE SIGNS ---
  function addVerticalNeonBlade({ x, y = 7.6, z, w = 1.65, h = 7.8, bg = "#1532c8", border = "#7dd3fc", textColor = "#ffffff", chars = "南京路步行街", sub = "SHANGHAI", rotY = 0 }) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 1024;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, bg); grad.addColorStop(1, "#0b1024");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 1024);
    ctx.strokeStyle = border; ctx.lineWidth = 14; ctx.strokeRect(10, 10, 236, 1004);
    ctx.shadowColor = border; ctx.shadowBlur = 22;
    ctx.fillStyle = textColor;
    ctx.font = '900 92px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const list = [...chars];
    const spacing = Math.min(132, 820 / Math.max(1, list.length));
    const startY = 120;
    list.forEach((ch, idx) => ctx.fillText(ch, 128, startY + idx * spacing));
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffde59";
    ctx.font = '800 30px "Nunito", sans-serif';
    ctx.fillText(sub, 128, 965, 220);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.24),
      [
        new THREE.MeshBasicMaterial({ color: border }),
        new THREE.MeshBasicMaterial({ color: border }),
        new THREE.MeshBasicMaterial({ color: border }),
        new THREE.MeshBasicMaterial({ color: border }),
        new THREE.MeshBasicMaterial({ map: tex }),
        new THREE.MeshBasicMaterial({ map: tex }),
      ]
    );
    blade.position.set(x, y, z);
    blade.rotation.y = rotY;
    scene.add(blade);
    // Steel support brackets back to building facade
    const bracket = new THREE.Mesh(boxGeo, materials.citySteel);
    bracket.position.set(x, y - h * 0.25, z + (z < 0 ? -0.9 : 0.9));
    bracket.scale.set(0.14, 0.14, 1.8);
    scene.add(bracket);
  }

  // Iconic Nanjing Road Vertical Neon Signs lining BOTH sides of the pedestrian boulevard!
  const nanjingBlades = [
    { x: -12, y: 8.6, z: -8.6, w: 1.75, h: 8.8, bg: "#1737d6", border: "#60a5fa", textColor: "#ffffff", chars: "上海阳光百货", sub: "SUNSHINE", rotY: Math.PI / 2 },
    { x: -24, y: 8.2, z: -8.6, w: 1.65, h: 8.2, bg: "#12131c", border: "#ff4757", textColor: "#ffd166", chars: "陶瓷珍珠城", sub: "PEARL CITY", rotY: Math.PI / 2 },
    { x: -38, y: 8.8, z: -8.6, w: 1.8, h: 9.0, bg: "#9e1424", border: "#ffde59", textColor: "#fff8dc", chars: "老凤祥银楼", sub: "LAO FENG XIANG", rotY: Math.PI / 2 },
    { x: -14, y: 7.8, z: 8.6, w: 1.7, h: 7.8, bg: "#7c1d9e", border: "#f472b6", textColor: "#ffffff", chars: "新世界时尚", sub: "2~3F PLAZA", rotY: Math.PI / 2 },
    { x: -30, y: 8.0, z: 8.6, w: 1.65, h: 8.0, bg: "#1532c8", border: "#38bdf8", textColor: "#ffffff", chars: "第一食品店", sub: "NO.1 FOOD", rotY: Math.PI / 2 },
    { x: -44, y: 8.5, z: 8.6, w: 1.85, h: 8.8, bg: "#1b0b2e", border: "#ff2a6d", textColor: "#00f0ff", chars: "外滩电音酒吧", sub: "NEON CLUB", rotY: Math.PI / 2 },
    { x: 14, y: 8.0, z: -8.6, w: 1.7, h: 8.0, bg: "#b91c1c", border: "#facc15", textColor: "#fffbeb", chars: "南京路步行街", sub: "NANJING RD", rotY: Math.PI / 2 },
    { x: 26, y: 8.4, z: -8.6, w: 1.7, h: 8.4, bg: "#1737d6", border: "#93c5fd", textColor: "#ffffff", chars: "上海老字号", sub: "HERITAGE", rotY: Math.PI / 2 },
    { x: 15, y: 7.8, z: 8.6, w: 1.65, h: 7.8, bg: "#134e4a", border: "#34d399", textColor: "#fef08a", chars: "海派精品咖啡", sub: "SHANGHAI CAFE", rotY: Math.PI / 2 },
    { x: 28, y: 8.2, z: 8.6, w: 1.7, h: 8.2, bg: "#6d28d9", border: "#e879f9", textColor: "#ffffff", chars: "和平时尚商厦", sub: "PEACE MALL", rotY: Math.PI / 2 },
  ];
  nanjingBlades.forEach(addVerticalNeonBlade);

  // Glowing Horizontal Commercial Floor Marquees ("2~3F", "PEARL CITY", "SHANGHAI FASHION")
  const marqueeSpecs = [
    { x: -24, y: 5.5, z: -9.8, w: 6.4, h: 1.6, title: "2~3F · PEARL CITY 珍珠城", sub: "SHANGHAI DESIGN & GALLERY", bg: "#2b1047", accent: "#e879f9" },
    { x: -18, y: 5.6, z: 10.8, w: 6.2, h: 1.6, title: "南京东路 · NEW WORLD 新世界", sub: "BOOKS · CAFÉS · CULTURE", bg: "#142657", accent: "#38bdf8" },
    { x: 25, y: 5.6, z: -9.8, w: 6.4, h: 1.6, title: "中华第一商业街 · NANJING RD", sub: "NOODLES · DIM SUM · TEA", bg: "#4a1118", accent: "#facc15" },
  ];
  marqueeSpecs.forEach(m => {
    const tex = createShanghaiBillboardTexture(m.title, m.sub, m.accent, m.bg);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    mesh.position.set(m.x, m.y, m.z);
    scene.add(mesh);
  });

  // Sleek Modern Nanjing Road V-Arm Boulevard Street Lamps (matching real Nanjing Road!)
  for (const lx of [-48, -36, -24, -14, 14, 24, 36, 48]) {
    for (const lz of [-6.4, 6.4]) {
      const pole = new THREE.Mesh(cylinderGeo, materials.citySteel);
      pole.position.set(lx, 3.1, lz); pole.scale.set(0.08, 6.2, 0.08); scene.add(pole);
      // V-shaped illuminated double-arm crown
      for (const armSign of [-1, 1]) {
        const arm = new THREE.Mesh(boxGeo, materials.citySteel);
        arm.position.set(lx + armSign * 0.48, 6.1, lz);
        arm.rotation.z = -armSign * 0.42;
        arm.scale.set(0.95, 0.07, 0.08); scene.add(arm);
        const bulb = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#fff3c4" }));
        bulb.position.set(lx + armSign * 0.88, 6.28, lz); bulb.scale.setScalar(0.18); scene.add(bulb);
      }
      // Streetlamps already use glowing emissive bulbs — no extra per-lamp PointLights so GPU stays at 60 FPS!
    }
  }

  // --- REAL SHANGHAI LANDMARK: FLOODLIT HISTORIC WING ON / SINCERE CLOCK TOWER (永安百货黄金钟楼) ---
  // Anchors the West horizon of Nanjing Road Pedestrian Street, glowing in warm golden architectural floodlight!
  const clockTowerGroup = new THREE.Group();
  clockTowerGroup.position.set(-64, 0, 0);
  scene.add(clockTowerGroup);
  const goldenStone = new THREE.MeshStandardMaterial({ color: "#f3c778", roughness: 0.48, metalness: 0.16, emissive: "#5e3508", emissiveIntensity: 0.45 });
  const warmWin = new THREE.MeshBasicMaterial({ color: "#fff1b8" });
  // Grand curved/stepped Neoclassical base building
  const ctBase = new THREE.Mesh(boxGeo, goldenStone); ctBase.position.set(0, 7.5, 0); ctBase.scale.set(12, 15, 22); clockTowerGroup.add(ctBase);
  // Glowing golden arched windows across facade facing East (+X down Nanjing Road!)
  for (let row = 0; row < 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const wMesh = new THREE.Mesh(boxGeo, warmWin);
      wMesh.position.set(6.08, 3.2 + row * 3.8, col * 2.7);
      wMesh.scale.set(0.12, 2.2, 1.35); clockTowerGroup.add(wMesh);
    }
  }
  // Stepped Art Deco Clock Tower Tier 1 & Tier 2
  const ctTier1 = new THREE.Mesh(boxGeo, goldenStone); ctTier1.position.set(0.5, 19.0, 0); ctTier1.scale.set(7.4, 8.2, 7.4); clockTowerGroup.add(ctTier1);
  const ctTier2 = new THREE.Mesh(boxGeo, goldenStone); ctTier2.position.set(0.5, 25.8, 0); ctTier2.scale.set(4.8, 5.6, 4.8); clockTowerGroup.add(ctTier2);
  const ctRoof = new THREE.Mesh(coneGeo, materials.gold); ctRoof.position.set(0.5, 31.8, 0); ctRoof.scale.set(2.8, 6.8, 2.8); clockTowerGroup.add(ctRoof);
  const ctSpire = new THREE.Mesh(cylinderGeo, materials.gold); ctSpire.position.set(0.5, 37.5, 0); ctSpire.scale.set(0.14, 6.0, 0.14); clockTowerGroup.add(ctSpire);
  // Iconic Glowing White Circular Clock Face looking straight down Nanjing Road (+X)!
  const clockDial = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.25, 28), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  clockDial.position.set(4.25, 19.4, 0); clockDial.rotation.z = Math.PI / 2; clockTowerGroup.add(clockDial);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.14, 8, 28), materials.gold);
  clockRim.position.set(4.36, 19.4, 0); clockRim.rotation.y = Math.PI / 2; clockTowerGroup.add(clockRim);
  const handH = new THREE.Mesh(boxGeo, mat("#111")); handH.position.set(4.42, 19.8, 0); handH.scale.set(0.08, 1.0, 0.14); clockTowerGroup.add(handH);
  const handM = new THREE.Mesh(boxGeo, mat("#111")); handM.position.set(4.42, 19.4, 0.55); handM.scale.set(0.08, 0.12, 1.35); clockTowerGroup.add(handM);
  // Warm Golden Architectural Floodlight bathing the West end of Nanjing Road
  const towerLight = new THREE.PointLight("#ffbe5c", 65, 42, 1.5);
  towerLight.position.set(9.5, 16, 0); clockTowerGroup.add(towerLight);
  outdoorColliders.push({ type: "box", x: -64, z: 0, halfX: 6.5, halfZ: 11.5 });

  // 4 Bold Zebra Pedestrian Crosswalks (4m wide, bold white stripes across all 4 legs)
  for (let i = -5; i <= 4; i++) {
    const cx = i * 1.35;
    block(cx, 0.055, -8.6, 0.72, 0.02, 3.6, materials.asphaltMarking, false); // North crosswalk
    block(cx, 0.055, 8.6, 0.72, 0.02, 3.6, materials.asphaltMarking, false);  // South crosswalk
  }
  for (let i = -5; i <= 4; i++) {
    const cz = i * 1.35;
    block(-8.6, 0.055, cz, 3.6, 0.02, 0.72, materials.asphaltMarking, false); // West crosswalk
    block(8.6, 0.055, cz, 3.6, 0.02, 0.72, materials.asphaltMarking, false);  // East crosswalk
  }

  // Raised Polished Granite Curbs bordering the streets
  block(-7.25, 0.08, 0, 0.38, 0.16, 114, materials.polishedGranite, false);
  block(7.25, 0.08, 0, 0.38, 0.16, 114, materials.polishedGranite, false);
  block(0, 0.08, -7.25, 114, 0.16, 0.38, materials.polishedGranite, false);
  block(0, 0.08, 7.25, 114, 0.16, 0.38, materials.polishedGranite, false);

  // Modern Stainless Steel Corner Safety Bollards
  for (const [bx, bz] of [[-7.6, -7.6], [7.6, -7.6], [-7.6, 7.6], [7.6, 7.6], [-7.6, -11.0], [7.6, -11.0], [-7.6, 11.0], [7.6, 11.0]]) {
    const bollard = new THREE.Mesh(cylinderGeo, materials.citySteel);
    bollard.position.set(bx, 0.45, bz); bollard.scale.set(0.12, 0.9, 0.12); scene.add(bollard);
    const bCap = new THREE.Mesh(sphereGeo, materials.gold);
    bCap.position.set(bx, 0.92, bz); bCap.scale.setScalar(0.13); scene.add(bCap);
    outdoorColliders.push({ type: "circle", x: bx, z: bz, radius: 0.35 });
  }

  // ==========================================================================
  // 2. LUJIAZUI CIRCULAR PEDESTRIAN SKYBRIDGE (世纪环形天桥 · ARCHITECTURAL OVERPASS)
  // Continuous smooth 64-segment circular ring geometry (Zero jagged teeth!)
  // Inner Radius: 8.95m, Outer Radius: 12.05m, Deck Top: y = 3.60m
  // ==========================================================================
  const skybridgeGroup = new THREE.Group();
  scene.add(skybridgeGroup);

  const innerR = 8.95, outerR = 12.05;
  const bridgeDeckY = 3.60;
  const bridgeThickness = 0.38;

  // (A) Top Walking Surface: Smooth Circular Ring in Light-Grey Shanghai Granite Pavers
  const topRingGeo = new THREE.RingGeometry(innerR, outerR, 64);
  const topRingMesh = new THREE.Mesh(topRingGeo, materials.skybridgeDeck);
  topRingMesh.position.set(0, bridgeDeckY, 0);
  topRingMesh.rotation.x = -Math.PI / 2;
  topRingMesh.receiveShadow = true;
  skybridgeGroup.add(topRingMesh);

  // Glowing Architectural LED Edge Strips (Iconic Lujiazui Horizon Lighting)
  const innerGlow = new THREE.Mesh(new THREE.TorusGeometry(innerR + 0.12, 0.035, 8, 64), materials.neonCyan);
  innerGlow.position.set(0, bridgeDeckY + 0.015, 0); innerGlow.rotation.x = Math.PI / 2;
  skybridgeGroup.add(innerGlow);
  const outerGlow = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.12, 0.035, 8, 64), materials.neonCyan);
  outerGlow.position.set(0, bridgeDeckY + 0.015, 0); outerGlow.rotation.x = Math.PI / 2;
  skybridgeGroup.add(outerGlow);

  // (B) Bottom Cladding: Aerodynamic Brushed Aluminum Composite Fascia
  const botRingGeo = new THREE.RingGeometry(innerR, outerR, 64);
  const botRingMesh = new THREE.Mesh(botRingGeo, materials.skybridgeAluminum);
  botRingMesh.position.set(0, bridgeDeckY - bridgeThickness, 0);
  botRingMesh.rotation.x = Math.PI / 2;
  skybridgeGroup.add(botRingMesh);

  // (C) Outer & Inner Curved Vertical Edge Fascias (Smooth Cylinders)
  const outerRimGeo = new THREE.CylinderGeometry(outerR, outerR, bridgeThickness, 64, 1, true);
  const outerRim = new THREE.Mesh(outerRimGeo, materials.skybridgeAluminum);
  outerRim.position.set(0, bridgeDeckY - bridgeThickness / 2, 0);
  skybridgeGroup.add(outerRim);

  const innerRimGeo = new THREE.CylinderGeometry(innerR, innerR, bridgeThickness, 64, 1, true);
  const innerRim = new THREE.Mesh(innerRimGeo, materials.skybridgeAluminum);
  innerRim.position.set(0, bridgeDeckY - bridgeThickness / 2, 0);
  skybridgeGroup.add(innerRim);

  // (D) Smooth Curved Laminated Safety Glass Balustrades with Open Entrance Portals
  const glassHeight = 1.15;
  // Inner continuous 64-segment cylinder overlooking the central plaza:
  const innerGlassGeo = new THREE.CylinderGeometry(innerR, innerR, glassHeight, 64, 1, true);
  const innerGlass = new THREE.Mesh(innerGlassGeo, materials.skybridgeGlass);
  innerGlass.position.set(0, bridgeDeckY + glassHeight / 2, 0);
  skybridgeGroup.add(innerGlass);

  const innerRailGeo = new THREE.TorusGeometry(innerR, 0.045, 8, 64);
  const innerRail = new THREE.Mesh(innerRailGeo, materials.citySteel);
  innerRail.position.set(0, bridgeDeckY + glassHeight, 0);
  innerRail.rotation.x = Math.PI / 2;
  skybridgeGroup.add(innerRail);

  // Outer safety glass balustrades & stainless steel handrails in 4 quadrant arcs
  // Leaving 3.8m wide entrance portals for all 4 stairways so player walks freely onto the deck!
  const quadrantArcLen = (Math.PI / 2) - 0.32;
  const quadrantStarts = [
    0.16,                   // Quadrant 1 (between South and East)
    Math.PI / 2 + 0.16,     // Quadrant 2 (between East and North)
    Math.PI + 0.16,         // Quadrant 3 (between North and West)
    3 * Math.PI / 2 + 0.16  // Quadrant 4 (between West and South)
  ];

  quadrantStarts.forEach(qStart => {
    // 1. Curved laminated glass panel
    const qGlassGeo = new THREE.CylinderGeometry(outerR, outerR, glassHeight, 16, 1, true, qStart, quadrantArcLen);
    const qGlassMesh = new THREE.Mesh(qGlassGeo, materials.skybridgeGlass);
    qGlassMesh.position.set(0, bridgeDeckY + glassHeight / 2, 0);
    skybridgeGroup.add(qGlassMesh);

    // 2. Continuous smooth tubular handrail along the top of the glass
    const railSegs = 16;
    for (let s = 0; s < railSegs; s++) {
      const a1 = qStart + (quadrantArcLen * s) / railSegs;
      const a2 = qStart + (quadrantArcLen * (s + 1)) / railSegs;
      const x1 = Math.sin(a1) * outerR, z1 = Math.cos(a1) * outerR;
      const x2 = Math.sin(a2) * outerR, z2 = Math.cos(a2) * outerR;
      const segLen = Math.hypot(x2 - x1, z2 - z1);
      const segAngle = Math.atan2(x2 - x1, z2 - z1);
      const railSeg = new THREE.Mesh(cylinderGeo, materials.citySteel);
      railSeg.position.set((x1 + x2) / 2, bridgeDeckY + glassHeight, (z1 + z2) / 2);
      railSeg.scale.set(0.045, segLen, 0.045);
      railSeg.rotation.x = Math.PI / 2;
      railSeg.rotation.z = -segAngle;
      skybridgeGroup.add(railSeg);
    }

    // 3. Stanchions at portal boundaries
    for (const endA of [qStart, qStart + quadrantArcLen]) {
      const px = Math.sin(endA) * outerR, pz = Math.cos(endA) * outerR;
      const post = new THREE.Mesh(cylinderGeo, materials.citySteel);
      post.position.set(px, bridgeDeckY + glassHeight / 2, pz);
      post.scale.set(0.06, glassHeight, 0.06);
      skybridgeGroup.add(post);
    }
  });

  // Stanchions along inner rim every 22.5° (16 posts)
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const px = Math.cos(angle) * innerR, pz = Math.sin(angle) * innerR;
    const post = new THREE.Mesh(cylinderGeo, materials.citySteel);
    post.position.set(px, bridgeDeckY + glassHeight / 2, pz);
    post.scale.set(0.045, glassHeight, 0.045);
    skybridgeGroup.add(post);
  }

  // (G) 8 Sleek Concrete / Steel Cylindrical Support Piers with Granite Plinths
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(angle) * 10.5, cz = Math.sin(angle) * 10.5;
    const col = new THREE.Mesh(cylinderGeo, materials.skybridgeAluminum);
    col.position.set(cx, (bridgeDeckY - bridgeThickness) / 2, cz);
    col.scale.set(0.42, bridgeDeckY - bridgeThickness, 0.42);
    col.castShadow = true;
    skybridgeGroup.add(col);

    // Granite foundation collar at street ground
    const baseCollar = new THREE.Mesh(cylinderGeo, materials.polishedGranite);
    baseCollar.position.set(cx, 0.25, cz);
    baseCollar.scale.set(0.65, 0.5, 0.65);
    skybridgeGroup.add(baseCollar);
    outdoorColliders.push({ type: "circle", x: cx, z: cz, radius: 0.65 });
  }

  // (H) 16 Embedded Warm LED Downlights on the Underside Illuminating the Intersection Below
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const lx = Math.cos(angle) * 10.5, lz = Math.sin(angle) * 10.5;
    const downLight = new THREE.Mesh(cylinderGeo, materials.winYellow);
    downLight.position.set(lx, bridgeDeckY - bridgeThickness - 0.02, lz);
    downLight.scale.set(0.18, 0.04, 0.18);
    skybridgeGroup.add(downLight);
  }

  // (I) Lujiazui Skybridge Circular Observation Lounge (4 Curved Viewing Benches & Telescopes)
  const skybridgeAngles = [
    { rad: Math.PI / 4, yaw: Math.PI * 1.25, label: "Northeast Skyline Overlook" },
    { rad: 3 * Math.PI / 4, yaw: Math.PI * 1.75, label: "Northwest Bund Overlook" },
    { rad: 5 * Math.PI / 4, yaw: Math.PI * 0.25, label: "Southwest Campus Overlook" },
    { rad: 7 * Math.PI / 4, yaw: Math.PI * 0.75, label: "Southeast Jin Mao Overlook" },
  ];
  skybridgeAngles.forEach(({ rad, yaw }) => {
    const bx = Math.sin(rad) * 9.55;
    const bz = Math.cos(rad) * 9.55;
    const benchGroup = new THREE.Group();
    benchGroup.position.set(bx, bridgeDeckY, bz);
    benchGroup.rotation.y = rad;
    skybridgeGroup.add(benchGroup);

    // Teakwood curved bench surface
    const bSeat = new THREE.Mesh(boxGeo, materials.wood);
    bSeat.position.set(0, 0.42, 0); bSeat.scale.set(1.9, 0.08, 0.52);
    benchGroup.add(bSeat);
    // Aluminum support pedestals
    for (const lx of [-0.82, 0.82]) {
      const bLeg = new THREE.Mesh(boxGeo, materials.skybridgeAluminum);
      bLeg.position.set(lx, 0.21, 0); bLeg.scale.set(0.08, 0.42, 0.46);
      benchGroup.add(bLeg);
    }
    // High-power observation telescope looking toward Pudong skyline
    const bScope = new THREE.Mesh(cylinderGeo, materials.gold);
    bScope.position.set(0.68, 0.95, -0.42); bScope.scale.set(0.06, 0.85, 0.06);
    benchGroup.add(bScope);
    const bScopeTube = new THREE.Mesh(cylinderGeo, materials.gold);
    bScopeTube.position.set(0.68, 1.38, -0.48); bScopeTube.rotation.x = Math.PI / 2.3; bScopeTube.scale.set(0.12, 0.38, 0.12);
    benchGroup.add(bScopeTube);

    // Add clickable sit spot for players and friends!
    outdoorSitSpots.push({ x: bx, y: bridgeDeckY + 0.05, z: bz, yaw, label: "Skybridge Skyline Bench" });
  });

  // Helper: Build Real Covered Pedestrian Stairways & Glass Escalators for All 4 Approaches
  function buildSkybridgeStairway({ startX, startZ, endX, endZ, isNorthSouth }) {
    const stairGroup = new THREE.Group();
    scene.add(stairGroup);

    const dx = endX - startX, dz = endZ - startZ;
    const len = Math.hypot(dx, dz);
    const rise = 3.52;
    const diagLen = Math.hypot(len, rise);
    const slope = Math.atan2(rise, len);
    const midX = (startX + endX) / 2, midZ = (startZ + endZ) / 2;

    // 1. Structural Steel & Aluminum Stringer Box Underneath
    const stringer = new THREE.Mesh(boxGeo, materials.skybridgeAluminum);
    stringer.position.set(midX, (0.08 + 3.60) / 2 - 0.22, midZ);
    stringer.scale.set(isNorthSouth ? 3.2 : diagLen, 0.44, isNorthSouth ? diagLen : 3.2);
    if (isNorthSouth) stringer.rotation.x = (dz < 0 ? 1 : -1) * slope;
    else stringer.rotation.z = (dx < 0 ? -1 : 1) * slope;
    stringer.castShadow = true;
    stairGroup.add(stringer);

    // 2. Modern Pedestrian Walkway Ramp (Width 3.0m, exact flush top surface matching getOutdoorGroundHeight)
    const rampThick = 0.28;
    const rampY = (0.08 + 3.60) / 2 - (rampThick / 2) * Math.cos(slope);
    const rampMesh = new THREE.Mesh(boxGeo, materials.skybridgeDeck);
    rampMesh.position.set(midX, rampY, midZ);
    rampMesh.scale.set(isNorthSouth ? 3.0 : diagLen, rampThick, isNorthSouth ? diagLen : 3.0);
    if (isNorthSouth) rampMesh.rotation.x = (dz < 0 ? 1 : -1) * slope;
    else rampMesh.rotation.z = (dx < 0 ? -1 : 1) * slope;
    rampMesh.receiveShadow = true;
    stairGroup.add(rampMesh);

    // Decorative golden-aluminum grooved step nosings on every step
    const numSteps = 22;
    for (let s = 1; s <= numSteps; s++) {
      const t = s / numSteps;
      const ex = startX + dx * t, ez = startZ + dz * t;
      const ey = 0.08 + 3.52 * t;
      const eStep = new THREE.Mesh(boxGeo, materials.skybridgeNosing);
      if (isNorthSouth) {
        eStep.position.set(ex, ey + 0.005, ez);
        eStep.scale.set(2.86, 0.025, 0.08);
      } else {
        eStep.position.set(ex, ey + 0.005, ez);
        eStep.scale.set(0.08, 0.025, 2.86);
      }
      stairGroup.add(eStep);
    }

    // 3. Laminated Safety Glass Side Balustrades & Stainless Steel Handrails
    for (const sideSign of [-1.55, 1.55]) {
      const gPane = new THREE.Mesh(boxGeo, materials.skybridgeGlass);
      const gHandrail = new THREE.Mesh(boxGeo, materials.citySteel);
      const gY = (0.08 + 3.60) / 2 + 0.62;
      if (isNorthSouth) {
        gPane.position.set(midX + sideSign, gY, midZ);
        gPane.scale.set(0.06, 1.1, diagLen);
        gPane.rotation.x = (dz < 0 ? 1 : -1) * slope;
        gHandrail.position.set(midX + sideSign, gY + 0.58, midZ);
        gHandrail.scale.set(0.10, 0.08, diagLen);
        gHandrail.rotation.x = (dz < 0 ? 1 : -1) * slope;
      } else {
        gPane.position.set(midX, gY, midZ + sideSign);
        gPane.scale.set(diagLen, 1.1, 0.06);
        gPane.rotation.z = (dx < 0 ? -1 : 1) * slope;
        gHandrail.position.set(midX, gY + 0.58, midZ + sideSign);
        gHandrail.scale.set(diagLen, 0.08, 0.10);
        gHandrail.rotation.z = (dx < 0 ? -1 : 1) * slope;
      }
      stairGroup.add(gPane);
      stairGroup.add(gHandrail);

      // Stainless steel grounding terminal posts at the bottom of the handrail
      const postX = isNorthSouth ? startX + sideSign : startX;
      const postZ = isNorthSouth ? startZ : startZ + sideSign;
      const endPost = new THREE.Mesh(cylinderGeo, materials.citySteel);
      endPost.position.set(postX, 0.65, postZ);
      endPost.scale.set(0.08, 1.25, 0.08);
      stairGroup.add(endPost);
      const postCap = new THREE.Mesh(sphereGeo, materials.gold);
      postCap.position.set(postX, 1.28, postZ);
      postCap.scale.setScalar(0.09);
      stairGroup.add(postCap);
    }

    // 4. Overhead Curved Glass Weather Canopy (Iconic Lujiazui Design)
    const canopyRibs = 7;
    for (let r = 0; r <= canopyRibs; r++) {
      const t = r / canopyRibs;
      const rx = startX + dx * t, rz = startZ + dz * t;
      const ry = 0.08 + 3.52 * t + 2.75;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.045, 8, 16, Math.PI), materials.citySteel);
      arch.position.set(rx, ry, rz);
      if (isNorthSouth) arch.rotation.y = 0;
      else arch.rotation.y = Math.PI / 2;
      stairGroup.add(arch);
    }
    const canopyGlass = new THREE.Mesh(boxGeo, materials.skybridgeGlass);
    canopyGlass.position.set(midX, (0.08 + 3.60) / 2 + 2.75, midZ);
    canopyGlass.scale.set(isNorthSouth ? 3.7 : diagLen, 0.06, isNorthSouth ? diagLen : 3.7);
    if (isNorthSouth) canopyGlass.rotation.x = (dz < 0 ? 1 : -1) * slope;
    else canopyGlass.rotation.z = (dx < 0 ? -1 : 1) * slope;
    stairGroup.add(canopyGlass);

    // 5. Architectural Street Entrance Portal Arch & Raised Pedestrian Landing Plaza
    const portalY = 1.45;
    if (isNorthSouth) {
      block(startX - 1.85, portalY, startZ, 0.22, 2.7, 0.22, materials.citySteel, false);
      block(startX + 1.85, portalY, startZ, 0.22, 2.7, 0.22, materials.citySteel, false);
      block(startX, 2.82, startZ, 3.9, 0.24, 0.38, materials.polishedGranite, false);
      const pLight = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffe082" }));
      pLight.position.set(startX, 2.68, startZ); pLight.scale.setScalar(0.12); scene.add(pLight);

      // Raised Pedestrian Safety Plaza Landing Island (4.8m wide x 3.6m deep extending outwards onto street)
      const landDir = isNorthSouth ? (startZ < 0 ? -1 : 1) : (startX < 0 ? -1 : 1);
      const landZ = startZ + landDir * 1.8;
      block(startX, 0.065, landZ, 4.8, 0.12, 3.6, materials.citySidewalk, false);
      block(startX, 0.075, startZ + landDir * 3.6, 5.0, 0.14, 0.28, materials.polishedGranite, false);
      block(startX - 2.45, 0.075, landZ, 0.28, 0.14, 3.6, materials.polishedGranite, false);
      block(startX + 2.45, 0.075, landZ, 0.28, 0.14, 3.6, materials.polishedGranite, false);
      // Safety bollards flanking the street curb corners, leaving the central 4.2m crosswalk wide open
      for (const bx of [-2.15, 2.15]) {
        const bollard = new THREE.Mesh(cylinderGeo, materials.citySteel);
        bollard.position.set(startX + bx, 0.45, startZ + landDir * 3.6);
        bollard.scale.set(0.10, 0.88, 0.10); stairGroup.add(bollard);
        const bCap = new THREE.Mesh(sphereGeo, materials.gold);
        bCap.position.set(startX + bx, 0.92, startZ + landDir * 3.6);
        bCap.scale.setScalar(0.12); stairGroup.add(bCap);
      }
      // Golden threshold plate flush with stair base
      block(startX, 0.082, startZ, 3.1, 0.015, 0.24, materials.skybridgeNosing, false);
    } else {
      block(startX, portalY, startZ - 1.85, 0.22, 2.7, 0.22, materials.citySteel, false);
      block(startX, portalY, startZ + 1.85, 0.22, 2.7, 0.22, materials.citySteel, false);
      block(startX, 2.82, startZ, 0.38, 0.24, 3.9, materials.polishedGranite, false);
      const pLight = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffe082" }));
      pLight.position.set(startX, 2.68, startZ); pLight.scale.setScalar(0.12); scene.add(pLight);

      // Raised Pedestrian Safety Plaza Landing Island for East/West approaches
      const landDir = isNorthSouth ? (startZ < 0 ? -1 : 1) : (startX < 0 ? -1 : 1);
      const landX = startX + landDir * 1.8;
      block(landX, 0.065, startZ, 3.6, 0.12, 4.8, materials.citySidewalk, false);
      block(startX + landDir * 3.6, 0.075, startZ, 0.28, 0.14, 5.0, materials.polishedGranite, false);
      block(landX, 0.075, startZ - 2.45, 3.6, 0.14, 0.28, materials.polishedGranite, false);
      block(landX, 0.075, startZ + 2.45, 3.6, 0.14, 0.28, materials.polishedGranite, false);
      for (const bz of [-2.15, 2.15]) {
        const bollard = new THREE.Mesh(cylinderGeo, materials.citySteel);
        bollard.position.set(startX + landDir * 3.6, 0.45, startZ + bz);
        bollard.scale.set(0.10, 0.88, 0.10); stairGroup.add(bollard);
        const bCap = new THREE.Mesh(sphereGeo, materials.gold);
        bCap.position.set(startX + landDir * 3.6, 0.92, startZ + bz);
        bCap.scale.setScalar(0.12); stairGroup.add(bCap);
      }
      block(startX, 0.082, startZ, 0.24, 0.015, 3.1, materials.skybridgeNosing, false);
    }
  }

  // Street stairs removed so Nanjing Road Pedestrian Boulevard stays 100% wide-open & smooth!
  // Center Ground Plaza Medallion inside the Skybridge ring
  const plazaMedallion = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.13, 32), mat("#c9b58c"));
  plazaMedallion.position.set(0, 0.13, 0); plazaMedallion.receiveShadow = true; scene.add(plazaMedallion);
  const plazaRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.08, 8, 40), materials.gold);
  plazaRing.position.set(0, 0.22, 0); plazaRing.rotation.x = -Math.PI / 2; scene.add(plazaRing);
  const plazaEmblemCanvas = document.createElement("canvas"); plazaEmblemCanvas.width = 256; plazaEmblemCanvas.height = 256;
  const emblemContext = plazaEmblemCanvas.getContext("2d"); emblemContext.fillStyle = "#45644d"; emblemContext.font = "bold 148px serif"; emblemContext.textAlign = "center"; emblemContext.textBaseline = "middle"; emblemContext.fillText("友", 128, 132);
  const emblemTexture = new THREE.CanvasTexture(plazaEmblemCanvas); emblemTexture.colorSpace = THREE.SRGBColorSpace;
  const plazaEmblem = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: emblemTexture, transparent: true, side: THREE.DoubleSide }));
  plazaEmblem.position.set(0, 0.215, 0); plazaEmblem.rotation.x = -Math.PI / 2; scene.add(plazaEmblem);

  // Sleek Cylindrical Glass Observation Elevator Pillar (clean access to Skybridge with zero street stairs!)
  const liftCol = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 5.8, 24, 1, true), materials.skybridgeGlass);
  liftCol.position.set(-2.4, 2.9, -5.9); scene.add(liftCol);
  block(-2.4, 0.2, -5.9, 2.1, 0.4, 2.1, materials.polishedGranite, false);
  block(-2.4, 5.8, -5.9, 2.1, 0.3, 2.1, materials.gold, false);

  // 3. NANJING ROAD RETRO SIGHTSEEING TRAM (南京路观光铛铛车 · 1930 Heritage Electric Tram)
  // Continuous 154m Scenic Loop between Skybridge, Bund Riverside, and Cultural District
  const TRAM_STRAIGHT_LEN = 66.0; // from z = 24.0 to z = -42.0
  const TRAM_CURVE_RADIUS = 3.5;  // lane radius
  const TRAM_CURVE_LEN = Math.PI * TRAM_CURVE_RADIUS; // ~11.0m
  const TRAM_TOTAL_LEN = 2 * TRAM_STRAIGHT_LEN + 2 * TRAM_CURVE_LEN; // ~154m

  function getTramPose(dist) {
    let s = ((dist % TRAM_TOTAL_LEN) + TRAM_TOTAL_LEN) % TRAM_TOTAL_LEN;

    // 1. Northbound straight along West lane (x = -3.5, z: 24.0 down to -42.0)
    if (s < TRAM_STRAIGHT_LEN) {
      const t = s / TRAM_STRAIGHT_LEN;
      return { x: -TRAM_CURVE_RADIUS, z: 24.0 - t * TRAM_STRAIGHT_LEN, yaw: Math.PI };
    }
    s -= TRAM_STRAIGHT_LEN;

    // 2. North Bund turn (semi-circle around (0, -42.0))
    if (s < TRAM_CURVE_LEN) {
      const angle = Math.PI - (s / TRAM_CURVE_LEN) * Math.PI;
      const x = -TRAM_CURVE_RADIUS * Math.cos(angle);
      const z = -42.0 - TRAM_CURVE_RADIUS * Math.sin(angle);
      const yaw = Math.atan2(Math.sin(angle), -Math.cos(angle));
      return { x, z, yaw };
    }
    s -= TRAM_CURVE_LEN;

    // 3. Southbound straight along East lane (x = 3.5, z: -42.0 up to 24.0)
    if (s < TRAM_STRAIGHT_LEN) {
      const t = s / TRAM_STRAIGHT_LEN;
      return { x: TRAM_CURVE_RADIUS, z: -42.0 + t * TRAM_STRAIGHT_LEN, yaw: 0 };
    }
    s -= TRAM_STRAIGHT_LEN;

    // 4. South Plaza turn (semi-circle around (0, 24.0))
    const angle = (s / TRAM_CURVE_LEN) * Math.PI;
    const x = TRAM_CURVE_RADIUS * Math.cos(angle);
    const z = 24.0 + TRAM_CURVE_RADIUS * Math.sin(angle);
    const yaw = Math.atan2(-Math.sin(angle), Math.cos(angle));
    return { x, z, yaw };
  }

  // A. Embedded Steel Rails along the entire loop track
  const trackGroup = new THREE.Group();
  scene.add(trackGroup);
  // Straight rails along West lane (x = -3.5)
  block(-3.5 - 0.75, 0.04, -9.0, 0.07, 0.025, 68.0, materials.citySteel, false);
  block(-3.5 + 0.75, 0.04, -9.0, 0.07, 0.025, 68.0, materials.citySteel, false);
  // Straight rails along East lane (x = +3.5)
  block(3.5 - 0.75, 0.04, -9.0, 0.07, 0.025, 68.0, materials.citySteel, false);
  block(3.5 + 0.75, 0.04, -9.0, 0.07, 0.025, 68.0, materials.citySteel, false);
  // Embedded wooden ties along straightaways
  for (let rz = -42.0; rz <= 24.0; rz += 2.2) {
    block(-3.5, 0.032, rz, 1.85, 0.015, 0.22, materials.wood, false);
    block(3.5, 0.032, rz, 1.85, 0.015, 0.22, materials.wood, false);
  }

  // B. Three Shanghai Heritage Tram Passenger Stations
  const tramStations = [
    { id: "skybridge-station", name: "世纪天桥站 · Skybridge Station", dist: 14.0, x: -5.6, z: 10.0, label: "Lujiazui Skybridge" },
    { id: "bund-station", name: "外滩江滨站 · The Bund Riverside", dist: 62.0, x: -5.6, z: -38.0, label: "The Bund Promenade" },
    { id: "culture-station", name: "东区文化站 · East Culture District", dist: 114.0, x: 5.6, z: -6.0, label: "Culture District" }
  ];

  function buildTramStation(st) {
    const sGroup = new THREE.Group();
    sGroup.position.set(st.x, 0, st.z);
    scene.add(sGroup);

    // Granite platform
    const plat = new THREE.Mesh(boxGeo, materials.polishedGranite);
    plat.position.set(0, 0.12, 0); plat.scale.set(1.8, 0.24, 7.2); plat.receiveShadow = true;
    sGroup.add(plat);
    // Golden safety edge line
    const edge = new THREE.Mesh(boxGeo, materials.asphaltYellow);
    edge.position.set(st.x < 0 ? 0.85 : -0.85, 0.245, 0); edge.scale.set(0.10, 0.015, 7.2);
    sGroup.add(edge);

    // Vintage cast-iron station pillar with clock and signboard
    const pillar = new THREE.Mesh(cylinderGeo, materials.citySteel);
    pillar.position.set(st.x < 0 ? -0.65 : 0.65, 1.8, -2.4); pillar.scale.set(0.09, 3.6, 0.09);
    sGroup.add(pillar);
    // Station Clock
    const clock = new THREE.Mesh(cylinderGeo, materials.white);
    clock.position.set(st.x < 0 ? -0.65 : 0.65, 3.4, -2.4); clock.scale.set(0.38, 0.14, 0.38);
    clock.rotation.x = Math.PI / 2; sGroup.add(clock);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 24), materials.gold);
    clockRim.position.set(st.x < 0 ? -0.65 : 0.65, 3.4, -2.4); sGroup.add(clockRim);

    // Bilingual Station Signboard
    const sc = document.createElement("canvas"); sc.width = 512; sc.height = 128;
    const sctx = sc.getContext("2d");
    sctx.fillStyle = "#63101b"; sctx.fillRect(0, 0, 512, 128);
    sctx.strokeStyle = "#ffde59"; sctx.lineWidth = 6; sctx.strokeRect(6, 6, 500, 116);
    sctx.fillStyle = "#ffde59"; sctx.font = "bold 38px 'Noto Sans SC', sans-serif";
    sctx.textAlign = "center"; sctx.textBaseline = "middle";
    sctx.fillText(st.name.split(" · ")[0], 256, 46);
    sctx.fillStyle = "#ffffff"; sctx.font = "bold 22px 'Nunito', sans-serif";
    sctx.fillText(st.name.split(" · ")[1] || "Heritage Tram", 256, 88);
    const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), new THREE.MeshBasicMaterial({ map: stex, side: THREE.DoubleSide }));
    signMesh.position.set(st.x < 0 ? -0.65 : 0.65, 2.7, -2.4);
    signMesh.rotation.y = st.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    sGroup.add(signMesh);

    // Warm station lantern
    const lamp = new THREE.Mesh(sphereGeo, materials.winYellow);
    lamp.position.set(st.x < 0 ? -0.65 : 0.65, 2.1, -2.4); lamp.scale.setScalar(0.18);
    sGroup.add(lamp);

    // Platform waiting bench with click-to-sit
    const bench = new THREE.Mesh(boxGeo, materials.wood);
    bench.position.set(st.x < 0 ? -0.55 : 0.55, 0.44, 1.2); bench.scale.set(0.65, 0.44, 2.2);
    sGroup.add(bench);
    outdoorSitSpots.push({ x: st.x + (st.x < 0 ? -0.55 : 0.55), y: 0.24, z: st.z + 1.2, yaw: st.x < 0 ? Math.PI / 2 : -Math.PI / 2, label: `${st.name} Bench` });
  }

  tramStations.forEach(buildTramStation);

  // C. The Moving 1930s Shanghai Heritage Tram Carriage
  const heritageTram = new THREE.Group();
  scene.add(heritageTram);

  // Underframe & chassis
  const chassis = new THREE.Mesh(boxGeo, materials.polishedGranite);
  chassis.position.set(0, 0.42, 0); chassis.scale.set(2.4, 0.32, 9.6); chassis.castShadow = true;
  heritageTram.add(chassis);
  // Steel bogie wheels with brass rims
  for (const wx of [-1.08, 1.08]) {
    for (const wz of [-3.2, -1.6, 1.6, 3.2]) {
      const wheel = new THREE.Mesh(cylinderGeo, materials.tramGold);
      wheel.position.set(wx, 0.32, wz); wheel.scale.set(0.32, 0.08, 0.32);
      wheel.rotation.z = Math.PI / 2; heritageTram.add(wheel);
    }
  }

  // Lacquered crimson lower body
  const bodyMesh = new THREE.Mesh(boxGeo, materials.tramCrimson);
  bodyMesh.position.set(0, 1.35, 0); bodyMesh.scale.set(2.46, 1.55, 9.4); bodyMesh.castShadow = true;
  heritageTram.add(bodyMesh);

  // Cream upper window band
  const creamBand = new THREE.Mesh(boxGeo, materials.white);
  creamBand.position.set(0, 2.38, 0); creamBand.scale.set(2.44, 0.62, 9.3);
  heritageTram.add(creamBand);

  // Arched panoramic glowing windows along both sides
  for (let wz = -3.4; wz <= 3.4; wz += 1.42) {
    for (const sideSign of [-1.24, 1.24]) {
      const win = new THREE.Mesh(boxGeo, materials.winYellow);
      win.position.set(sideSign, 2.05, wz); win.scale.set(0.04, 0.88, 0.94);
      heritageTram.add(win);
    }
  }

  // Open passenger boarding doorway on the right curb side (at x = 1.24, z = 0)
  const doorVoid = new THREE.Mesh(boxGeo, materials.wood);
  doorVoid.position.set(1.23, 1.45, 0); doorVoid.scale.set(0.08, 1.72, 1.65);
  heritageTram.add(doorVoid);
  // Golden boarding threshold step
  const doorStep = new THREE.Mesh(boxGeo, materials.tramGold);
  doorStep.position.set(1.25, 0.38, 0); doorStep.scale.set(0.24, 0.08, 1.65);
  heritageTram.add(doorStep);

  // Interior passenger cabin: 2 rich dark wood benches facing each other
  const benchL = new THREE.Mesh(boxGeo, materials.wood);
  benchL.position.set(-0.72, 0.68, 0); benchL.scale.set(0.55, 0.28, 6.8); benchL.castShadow = true;
  heritageTram.add(benchL);
  const benchLCushion = new THREE.Mesh(boxGeo, materials.tramCrimson);
  benchLCushion.position.set(-0.72, 0.84, 0); benchLCushion.scale.set(0.52, 0.06, 6.7);
  heritageTram.add(benchLCushion);

  const benchR = new THREE.Mesh(boxGeo, materials.wood);
  benchR.position.set(0.72, 0.68, 0); benchR.scale.set(0.55, 0.28, 6.8); benchR.castShadow = true;
  heritageTram.add(benchR);
  const benchRCushion = new THREE.Mesh(boxGeo, materials.tramCrimson);
  benchRCushion.position.set(0.72, 0.84, 0); benchRCushion.scale.set(0.52, 0.06, 6.7);
  heritageTram.add(benchRCushion);

  // Dedicated passenger seating node where avatar sits
  const passengerSeatNode = new THREE.Object3D();
  passengerSeatNode.position.set(0.68, 0.86, 0.2);
  heritageTram.add(passengerSeatNode);

  // Interior vertical brass grab poles
  for (const pz of [-2.2, 0, 2.2]) {
    const pole = new THREE.Mesh(cylinderGeo, materials.tramGold);
    pole.position.set(0, 1.62, pz); pole.scale.set(0.035, 2.1, 0.035);
    heritageTram.add(pole);
  }

  // Rounded cream roof with golden perimeter trim
  const roof = new THREE.Mesh(boxGeo, materials.white);
  roof.position.set(0, 2.82, 0); roof.scale.set(2.52, 0.28, 9.5);
  heritageTram.add(roof);
  const roofTrim = new THREE.Mesh(boxGeo, materials.tramGold);
  roofTrim.position.set(0, 2.70, 0); roofTrim.scale.set(2.56, 0.06, 9.54);
  heritageTram.add(roofTrim);

  // Dual golden cowcatchers and glowing headlights at both ends
  for (const endSign of [-1, 1]) {
    const endZ = endSign * 4.8;
    const cow = new THREE.Mesh(boxGeo, materials.tramGold);
    cow.position.set(0, 0.32, endZ); cow.scale.set(2.2, 0.22, 0.4);
    heritageTram.add(cow);
    const hl = new THREE.Mesh(sphereGeo, materials.winYellow);
    hl.position.set(0, 1.35, endZ + endSign * 0.12); hl.scale.set(0.26, 0.26, 0.14);
    heritageTram.add(hl);
  }

  // Roof Trolley Pole (Rising with brass contact wheel)
  const trolleyPole = new THREE.Mesh(cylinderGeo, materials.citySteel);
  trolleyPole.position.set(0, 3.9, -1.2); trolleyPole.scale.set(0.035, 2.2, 0.035);
  trolleyPole.rotation.x = 0.42; heritageTram.add(trolleyPole);
  const trolleyWheel = new THREE.Mesh(cylinderGeo, materials.tramGold);
  trolleyWheel.position.set(0, 4.85, 0.1); trolleyWheel.scale.set(0.16, 0.07, 0.16);
  trolleyWheel.rotation.z = Math.PI / 2; heritageTram.add(trolleyWheel);

  // Vintage Brass Tram Nameplates on both sides
  const tramCanvas = document.createElement("canvas"); tramCanvas.width = 512; tramCanvas.height = 96;
  const trCtx = tramCanvas.getContext("2d"); trCtx.fillStyle = "#63101b"; trCtx.fillRect(0, 0, 512, 96);
  trCtx.strokeStyle = "#e0a838"; trCtx.lineWidth = 6; trCtx.strokeRect(4, 4, 504, 88);
  trCtx.fillStyle = "#ffde59"; trCtx.font = "bold 34px 'Noto Sans SC', serif"; trCtx.textAlign = "center"; trCtx.textBaseline = "middle";
  trCtx.fillText("南京东路 ⇄ 外滩 · 1930 HERITAGE TRAM", 256, 48);
  const tramTex = new THREE.CanvasTexture(tramCanvas); tramTex.colorSpace = THREE.SRGBColorSpace;
  for (const sSign of [-1.26, 1.26]) {
    const tramSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.8), new THREE.MeshBasicMaterial({ map: tramTex, side: THREE.DoubleSide }));
    tramSign.position.set(sSign, 1.48, 0); tramSign.rotation.y = sSign < 0 ? -Math.PI / 2 : Math.PI / 2;
    heritageTram.add(tramSign);
  }

  // Tram state variables
  let isRidingTram = false;
  let tramDistance = 14.0; // Start at Skybridge Station
  let tramSpeed = 4.8;
  let tramDwellTimer = 0;
  let tramLastStationId = null;
  const initialPose = getTramPose(tramDistance);
  heritageTram.position.set(initialPose.x, 0, initialPose.z);
  heritageTram.rotation.y = initialPose.yaw;

  // 4. SHANGHAI METRO STATION ENTRANCE (上海地铁 2号线/14号线 陆家嘴站 · SHANGHAI METRO)
  const metroX = 11.5, metroZ = -6.5;
  // Modern Curved Glass Canopy over Subway Staircase
  block(metroX, 0.45, metroZ, 3.8, 0.9, 5.2, materials.polishedGranite, false);
  block(metroX, 0.1, metroZ, 2.6, 0.3, 4.0, materials.stone, false); // Stairwell void
  // Glass Canopy Arches
  for (let gz = metroZ - 2.2; gz <= metroZ + 2.2; gz += 1.1) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.06, 8, 24, Math.PI), materials.citySteel);
    arch.position.set(metroX, 0.9, gz); arch.rotation.y = Math.PI / 2; scene.add(arch);
  }
  const canopyGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 4.6, 24, 1, true, 0, Math.PI), materials.skybridgeGlass);
  canopyGlass.position.set(metroX, 0.9, metroZ); canopyGlass.rotation.x = Math.PI / 2; canopyGlass.rotation.z = Math.PI / 2; scene.add(canopyGlass);

  // Shanghai Metro Illuminated Totem Pylon with Red "M" Logo
  const pylonX = metroX - 2.4, pylonZ = metroZ + 2.8;
  block(pylonX, 2.3, pylonZ, 0.55, 4.6, 0.55, materials.citySteel, false);
  const metroLogoMesh = new THREE.Mesh(cylinderGeo, materials.metroRed);
  metroLogoMesh.position.set(pylonX, 4.3, pylonZ); metroLogoMesh.scale.set(0.48, 0.18, 0.48);
  metroLogoMesh.rotation.x = Math.PI / 2; scene.add(metroLogoMesh);
  // Bilingual Station Signboard
  const metroCanvas = document.createElement("canvas"); metroCanvas.width = 256; metroCanvas.height = 384;
  const mCtx = metroCanvas.getContext("2d"); mCtx.fillStyle = "#111822"; mCtx.fillRect(0, 0, 256, 384);
  mCtx.fillStyle = "#d91424"; mCtx.fillRect(12, 12, 232, 70);
  mCtx.fillStyle = "#ffffff"; mCtx.font = "bold 44px sans-serif"; mCtx.textAlign = "center"; mCtx.fillText("M", 128, 64);
  mCtx.font = "bold 26px sans-serif"; mCtx.fillText("上海地铁", 128, 130);
  mCtx.font = "16px sans-serif"; mCtx.fillText("SHANGHAI METRO", 128, 160);
  mCtx.fillStyle = "#8ed69c"; mCtx.fillText("● 2号线  ● 14号线", 128, 210);
  mCtx.fillStyle = "#ffffff"; mCtx.font = "bold 22px sans-serif"; mCtx.fillText("陆家嘴站", 128, 260);
  mCtx.font = "15px sans-serif"; mCtx.fillText("Lujiazui Stn · 出入口1", 128, 290);
  const metroTex = new THREE.CanvasTexture(metroCanvas); metroTex.colorSpace = THREE.SRGBColorSpace;
  const metroSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.95), new THREE.MeshBasicMaterial({ map: metroTex, side: THREE.DoubleSide }));
  metroSignMesh.position.set(pylonX, 2.8, pylonZ + 0.29); scene.add(metroSignMesh);
  outdoorColliders.push({ type: "box", x: metroX, z: metroZ, halfX: 2.1, halfZ: 2.8 });

  // 5. MODERN SHANGHAI DUAL-ARM STREET LAMPS (Curbside Alignment along Roadway Edge)
  const lampPositions = [
    [-5.85, -22], [5.85, -22], [-5.85, 22], [5.85, 22],
    [-22, -5.85], [-22, 5.85], [22, -5.85], [22, 5.85],
    [-5.85, -39], [5.85, -39], [-5.85, 36], [5.85, 36]
  ];
  lampPositions.forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(cylinderGeo, materials.citySteel);
    pole.position.set(lx, 2.7, lz); pole.scale.set(0.11, 5.4, 0.11); scene.add(pole);
    // Road-oriented cantilever arms
    const isNS = Math.abs(lx) < Math.abs(lz);
    for (const armDir of [-1, 1]) {
      const arm = new THREE.Mesh(boxGeo, materials.citySteel);
      const armX = isNS ? lx + armDir * 0.55 : lx;
      const armZ = isNS ? lz : lz + armDir * 0.55;
      arm.position.set(armX, 5.25, armZ);
      arm.scale.set(isNS ? 0.95 : 0.11, 0.08, isNS ? 0.11 : 0.95);
      scene.add(arm);
      const luminaire = new THREE.Mesh(boxGeo, materials.winYellow);
      luminaire.position.set(isNS ? lx + armDir * 0.95 : lx, 5.15, isNS ? lz : lz + armDir * 0.95);
      luminaire.scale.set(isNS ? 0.45 : 0.24, 0.07, isNS ? 0.24 : 0.45);
      scene.add(luminaire);
    }
    outdoorColliders.push({ type: "circle", x: lx, z: lz, radius: 0.22 });
  });

  // 6. STREET TREES WRAPPED IN WARM SPARKLING FAIRY LIGHTS
  const cityTreeSpots = [
    [-18, -18, 1.2], [18, -18, 1.2], [-18, 18, 1.1], [18, 18, 1.2],
    [-28, -8, 1.0], [28, -8, 1.0], [-28, 8, 1.1], [28, 8, 1.0],
    [-38, -28, 1.2], [38, -28, 1.1], [-38, 28, 1.2], [38, 28, 1.1]
  ];
  cityTreeSpots.forEach(([tx, tz, ts]) => {
    // Cast-iron square tree grate in sidewalk
    block(tx, 0.04, tz, 2.2, 0.03, 2.2, materials.polishedGranite, false);
    tree(tx, tz, ts);
    // Fairy light rings wrapped around trunk
    for (let fl = 0.5; fl <= 2.2 * ts; fl += 0.45) {
      const fairyRing = new THREE.Mesh(new THREE.TorusGeometry(0.38 * ts, 0.03, 6, 16), materials.winYellow);
      fairyRing.position.set(tx, fl, tz); fairyRing.rotation.x = Math.PI / 2; scene.add(fairyRing);
    }
  });

  // 7. SHARED BICYCLE DOCKS (Meituan Yellow & Hello Cyan Bicycles - Moved to Wall Alcove)
  const bikeDockX = -13.5, bikeDockZ = 6.2;
  block(bikeDockX, 0.03, bikeDockZ, 5.5, 0.04, 1.4, materials.polishedGranite, false);
  for (let bIdx = 0; bIdx < 6; bIdx++) {
    const bx = bikeDockX - 2.2 + bIdx * 0.88;
    const isMeituan = bIdx % 2 === 0;
    const bikeMat = isMeituan ? materials.neonGold : materials.neonCyan;
    // Bike frame
    const bFrame = new THREE.Mesh(boxGeo, bikeMat);
    bFrame.position.set(bx, 0.5, bikeDockZ); bFrame.scale.set(0.08, 0.55, 1.1); scene.add(bFrame);
    // Wheels
    for (const wz of [-0.48, 0.48]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 16), materials.citySteel);
      wheel.position.set(bx, 0.28, bikeDockZ + wz); wheel.rotation.y = Math.PI / 2; scene.add(wheel);
    }
  }

  // 8. TRAFFIC LIGHT SIGNALS (Hung neatly underneath the skybridge superstructure for street traffic)
  for (const [tx, tz, rotY] of [[-7.4, -7.4, 0], [7.4, 7.4, Math.PI]]) {
    // Mount bracket beneath bridge soffit (deck is at 3.6m, bottom cladding at 3.0m)
    const hanger = new THREE.Mesh(cylinderGeo, materials.citySteel);
    hanger.position.set(tx, 2.75, tz); hanger.scale.set(0.08, 0.5, 0.08); scene.add(hanger);
    // Signal Head (Red, Yellow, Green) hanging safely below bridge
    const sigBox = new THREE.Mesh(boxGeo, materials.polishedGranite);
    sigBox.position.set(tx, 2.35, tz); sigBox.scale.set(0.35, 0.95, 0.28); scene.add(sigBox);
    const redLight = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ff2222" }));
    redLight.position.set(tx, 2.60, tz + (rotY === 0 ? 0.15 : -0.15)); redLight.scale.setScalar(0.09); scene.add(redLight);
    const yelLight = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffbb00" }));
    yelLight.position.set(tx, 2.35, tz + (rotY === 0 ? 0.15 : -0.15)); yelLight.scale.setScalar(0.09); scene.add(yelLight);
    const grnLight = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#00e676" }));
    grnLight.position.set(tx, 2.10, tz + (rotY === 0 ? 0.15 : -0.15)); grnLight.scale.setScalar(0.09); scene.add(grnLight);
  }

  // 9. MODERN URBAN STREET BENCHES (Placed along planter alcoves to keep walkways open)
  for (const [bx, bz, byaw] of [[-15.5, -14.5, 0], [15.5, -14.5, 0], [-15.5, 14.5, Math.PI], [15.5, 14.5, Math.PI]]) {
    const benchSeat = block(bx, 0.45, bz, 2.2, 0.08, 0.65, materials.wood, false); benchSeat.rotation.y = byaw;
    const benchBack = block(bx, 0.85, bz - 0.28, 2.2, 0.55, 0.08, materials.wood, false); benchBack.rotation.y = byaw;
    for (const legX of [-0.95, 0.95]) {
      const leg = block(bx + legX, 0.25, bz, 0.08, 0.5, 0.55, materials.citySteel, false); leg.rotation.y = byaw;
    }
    outdoorColliders.push({ type: "box", x: bx, z: bz, halfX: 1.2, halfZ: 0.5 });
  }

  // Reflecting Pond & Stone Accents
  block(18, 0.11, 0, 9, 0.15, 6, materials.water, false);
  for (let i = -2; i <= 2; i++) {
    const pebble = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 8), materials.white);
    pebble.position.set(18 + i * 1.15, 0.23, 3.45); scene.add(pebble);
  }

  // Build the Shanghai Academic Grand Hall for Lantern Chinese School
  building(-19, -15, 16, 13, 8.2, materials.shanghaiLimestone, materials.roofDark, "Lantern Chinese School", "学");
  block(-19, 0.05, -4.6, 5.2, 0.08, 8.1, materials.stone, false);
  for (const x of [-34, -18, 17]) block(x, 0.045, 6.2, 3.4, 0.07, 12.4, materials.stone, false);

  building(17, -15, 10, 9, 5.0, materials.wallPink, materials.roofOrange, "Tea House", "茶");
  building(-18, 16, 10, 9, 5.2, materials.wallMint, materials.roofDark, "Bookshop", "书");
  building(17, 16, 11, 9, 5.8, materials.wallBlue, materials.roofRed, "Garden Hall", "园");
  building(-34, 16, 10, 9, 5.3, materials.wallPink, materials.roofOrange, "Student House", "家");
  building(32, -15, 13, 10, 5.8, materials.wallCream, materials.roofRed, "Shanghai Noodle House", "面");
  building(32, 3, 12, 10, 5.4, materials.wallPink, materials.roofDark, "Dumpling & Tea", "饺");
  building(32, 24, 13, 10, 5.5, materials.wallMint, materials.roofOrange, "Shanghai Coffee", "咖");
  // Add a compact cultural district beyond the existing campus and food lane.
  building(-34, -15, 12, 10, 5.6, materials.wallBlue, materials.roofDark, "World Culture Museum", "文");
  building(17, 33, 12, 10, 5.6, materials.wallPink, materials.roofRed, "Art & Music Studio", "艺");
  building(-34, 33, 12, 10, 5.4, materials.wallMint, materials.roofOrange, "Riverside Garden", "园");
  // A new activity lane sits beyond the south gardens. Its five separate
  // road-facing doors lead to the culture, gym, restaurant, math, and café rooms.
  const activityLane = [
    { x: 48, z: -36, label: "Culture Memory House", sign: "果", wall: materials.wallBlue, roof: materials.roofDark },
    { x: 48, z: -18, label: "Worldmates Gym", sign: "动", wall: materials.wallMint, roof: materials.roofOrange },
    { x: 48, z: 0, label: "Shanghai Family Restaurant", sign: "饭", wall: materials.wallPink, roof: materials.roofRed },
    { x: 48, z: 18, label: "Chinese Math House", sign: "数", wall: materials.wallCream, roof: materials.roofDark },
    { x: 48, z: 36, label: "Shanghai Coffee Lab", sign: "咖", wall: materials.wallBlue, roof: materials.roofOrange },
  ];
  activityLane.forEach(item => building(item.x, item.z, 11, 10, 5.7, item.wall, item.roof, item.label, item.sign));
  // Activity commercial towers are built with modern high-rise architecture above
  block(37, 0.045, 0, 3.2, 0.07, 72, materials.stone, false);
  for (const z of [-36, -18, 0, 18, 36]) block(43, 0.05, z + (z < 0 ? 2.8 : -2.8), 12, 0.08, 2.2, materials.stone, false);
  block(32, 0.045, 9.6, 3.4, 0.07, 19.2, materials.stone, false);
  block(-34, 0.045, -7.5, 3.2, 0.07, 13.8, materials.stone, false);
  block(17, 0.045, 22.2, 3.2, 0.07, 21.4, materials.stone, false);
  block(-34, 0.045, 22.2, 3.2, 0.07, 21.4, materials.stone, false);

  // Modern Shanghai Sky Apartment Tower (Unit 808 · 江景天际公寓)
  building(-12, -38, 14, 11, 10.5, materials.glassCurtain, materials.roofDark, "Shanghai Sky Apartment", "寓");
  // Cantilevered glass balconies on upper residential floors
  for (let by = 8.5; by <= 26.5; by += 4.5) {
    block(-12, by, -38, 15.2, 0.28, 12.2, materials.polishedGranite, false);
    block(-12, by + 0.55, -31.9, 15.2, 0.85, 0.1, materials.skybridgeGlass, false);
    block(-12, by + 0.98, -31.9, 15.2, 0.06, 0.12, materials.citySteel, false);
  }
  block(-12, 29.5, -38, 11, 5.5, 9, materials.glassCurtain, false);
  block(-12, 33.0, -38, 11.4, 0.35, 9.4, materials.neonGold, false);
  const aptSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 8.5, 8), materials.gold);
  aptSpire.position.set(-12, 37.5, -38); scene.add(aptSpire);
  const aptBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: "#ff3333" }));
  aptBeacon.position.set(-12, 42.0, -38); scene.add(aptBeacon);
  // Grand Luxury Entrance Promenade & VIP Red Carpet connecting avenue directly into Sky Apartment
  block(-12, 0.05, -28.5, 5.4, 0.06, 9.0, materials.citySidewalk, false);
  block(-12, 0.065, -28.5, 2.2, 0.02, 8.8, materials.roofRed, false); // VIP Red Carpet
  // Golden Brass Stanchions along carpet
  for (let cz = -32.0; cz <= -26.0; cz += 2.0) {
    for (const cSign of [-1, 1]) {
      const pole = new THREE.Mesh(cylinderGeo, materials.gold);
      pole.position.set(-12 + cSign * 1.3, 0.45, cz); pole.scale.set(0.045, 0.9, 0.045); scene.add(pole);
      const sphereTop = new THREE.Mesh(sphereGeo, materials.gold);
      sphereTop.position.set(-12 + cSign * 1.3, 0.92, cz); sphereTop.scale.setScalar(0.08); scene.add(sphereTop);
    }
  }
  // Illuminated Grand Entrance Canopy & Sign (compact elegant canopy leaving wide open sidewalk)
  block(-12, 3.4, -32.5, 6.2, 0.24, 2.8, materials.gold, false);
  block(-12, 3.65, -32.5, 6.4, 0.12, 3.0, materials.neonGold, false);
  const aptSignCanvas = document.createElement("canvas"); aptSignCanvas.width = 512; aptSignCanvas.height = 128;
  const aptCtx = aptSignCanvas.getContext("2d"); aptCtx.fillStyle = "#0c1524"; aptCtx.fillRect(0, 0, 512, 128);
  aptCtx.strokeStyle = "#ffde59"; aptCtx.lineWidth = 6; aptCtx.strokeRect(4, 4, 504, 120);
  aptCtx.fillStyle = "#ffde59"; aptCtx.font = "bold 34px sans-serif"; aptCtx.textAlign = "center"; aptCtx.textBaseline = "middle";
  aptCtx.fillText("🏢 江景天际公寓 · UNIT 808", 256, 46);
  aptCtx.fillStyle = "#00f0ff"; aptCtx.font = "20px sans-serif";
  aptCtx.fillText("SHANGHAI SKY APARTMENT & RESIDENCY", 256, 88);
  const aptSignTex = new THREE.CanvasTexture(aptSignCanvas); aptSignTex.colorSpace = THREE.SRGBColorSpace;
  const aptSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.4), new THREE.MeshBasicMaterial({ map: aptSignTex, side: THREE.DoubleSide }));
  aptSignMesh.position.set(-12, 4.4, -30.8); scene.add(aptSignMesh);

  // HeyTea Boba Shop (喜茶 · 珍珠奶茶店)
  building(32, 38, 12, 10, 5.8, materials.wallMint, materials.roofOrange, "HeyTea Boba Shop", "茶");
  block(32, 0.05, 31, 3.4, 0.07, 8, materials.stone, false);
  // Giant 3D Boba Cup Prop on HeyTea Roof (Iconic Rooftop Installation)
  const bobaCupGroup = new THREE.Group();
  bobaCupGroup.position.set(32, 18.2, 38);
  bobaCupGroup.scale.setScalar(1.35);
  const cupGeo = new THREE.CylinderGeometry(1.2, 0.9, 2.4, 24);
  const cupMat = new THREE.MeshStandardMaterial({ color: "#ffe7d4", transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.1 });
  const cupMesh = new THREE.Mesh(cupGeo, cupMat);
  bobaCupGroup.add(cupMesh);
  const teaGeo = new THREE.CylinderGeometry(1.15, 0.86, 2.1, 24);
  const teaMat = new THREE.MeshStandardMaterial({ color: "#c58752", roughness: 0.3 });
  const teaMesh = new THREE.Mesh(teaGeo, teaMat);
  teaMesh.position.y = -0.1;
  bobaCupGroup.add(teaMesh);
  const foamGeo = new THREE.CylinderGeometry(1.18, 1.15, 0.45, 24);
  const foamMat = new THREE.MeshStandardMaterial({ color: "#fffbf2", roughness: 0.7 });
  const foamMesh = new THREE.Mesh(foamGeo, foamMat);
  foamMesh.position.y = 1.0;
  bobaCupGroup.add(foamMesh);
  for (let i = 0; i < 18; i++) {
    const pearlAngle = i * 0.75, pearlRadius = 0.25 + (i % 3) * 0.25;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mat("#231a18", 0.3));
    pearl.position.set(Math.cos(pearlAngle) * pearlRadius, -0.9 + (i % 2) * 0.2, Math.sin(pearlAngle) * pearlRadius);
    bobaCupGroup.add(pearl);
  }
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 12), mat("#7d5ba6"));
  straw.position.set(0.2, 1.4, 0.1);
  straw.rotation.z = -0.32;
  straw.rotation.x = 0.15;
  bobaCupGroup.add(straw);
  scene.add(bobaCupGroup);

  // Shanghai Times Mall (时代商厦 · Luxury Shopping Mall & 24h Store)
  building(-48, -20, 16, 12, 8.8, materials.glassCurtainEmerald, materials.roofDark, "Shanghai Times Mall", "商");
  block(-48, 12.8, -20, 15, 4.2, 11, materials.polishedGranite, false);
  block(-48, 15.6, -20, 13, 1.8, 9, materials.glassCurtain, false);
  block(-48, 16.7, -20, 13.5, 0.2, 9.5, materials.neonCyan, false);
  block(-41, 0.05, -20, 8, 0.07, 4.2, materials.citySidewalk, false);
  const mallAdCanvas = document.createElement("canvas");
  mallAdCanvas.width = 1024; mallAdCanvas.height = 512;
  const mctx = mallAdCanvas.getContext("2d");
  const mgrad = mctx.createLinearGradient(0, 0, 1024, 512);
  mgrad.addColorStop(0, "#080c16"); mgrad.addColorStop(0.5, "#2b0938"); mgrad.addColorStop(1, "#04192b");
  mctx.fillStyle = mgrad; mctx.fillRect(0, 0, 1024, 512);
  mctx.strokeStyle = "#00f0ff"; mctx.lineWidth = 14; mctx.strokeRect(8, 8, 1008, 496);
  mctx.fillStyle = "#ff2a6d"; mctx.font = "bold 68px sans-serif"; mctx.textAlign = "center"; mctx.textBaseline = "middle";
  mctx.fillText("我 ❤️ 上海 · SHANGHAI METROPOLIS", 512, 100);
  mctx.fillStyle = "#ffde59"; mctx.font = "bold 56px sans-serif";
  mctx.fillText("时代广场 · TIMES MALL", 512, 210);
  mctx.fillStyle = "#ffffff"; mctx.font = "bold 38px sans-serif";
  mctx.fillText("🎰 幸运大转盘  •  🏪 24H便利店  •  🛍️ 奢品旗舰", 512, 320);
  mctx.fillStyle = "#00f0ff"; mctx.font = "bold 28px sans-serif";
  mctx.fillText("LUJIAZUI FASHION, FOOD & ENTERTAINMENT", 512, 420);
  const mallAdTexture = new THREE.CanvasTexture(mallAdCanvas);
  mallAdTexture.colorSpace = THREE.SRGBColorSpace;
  const mallAdMesh = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 5.2), new THREE.MeshBasicMaterial({ map: mallAdTexture, side: THREE.DoubleSide }));
  mallAdMesh.position.set(-48, 8.8, -13.7);
  scene.add(mallAdMesh);
  // Glowing Neon Cyan Frame around Giant 3D Screen
  const screenBorder = new THREE.Mesh(boxGeo, materials.neonCyan);
  screenBorder.position.set(-48, 8.8, -13.75); screenBorder.scale.set(10.8, 5.5, 0.15); scene.add(screenBorder);
  // Shanghai City Plaza Tourist & Culture Center (Enterable Modern Glass Pavilion in West Plaza)
  building(-30, -24, 10, 9, 5.2, materials.glassCurtain, materials.roofDark, "Shanghai Tourist Center", "游");
  block(-30, 0.05, -18.5, 3.6, 0.07, 4.2, materials.citySidewalk, false);

  // Traditional Bamboo Fortune Shrine (抽签 - Chōu Qiān) in the West Garden Courtyard
  const shrineX = -27.5, shrineZ = -7.2;
  block(shrineX, 0.04, shrineZ, 3.4, 0.08, 2.8, materials.stone, false);
  block(shrineX, 0.45, shrineZ, 2.2, 0.9, 1.4, materials.roofRed);
  block(shrineX, 0.92, shrineZ, 2.4, 0.1, 1.6, materials.gold);
  const fortuneCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.75, 16), materials.gold);
  fortuneCylinder.position.set(shrineX, 1.35, shrineZ);
  fortuneCylinder.castShadow = true;
  scene.add(fortuneCylinder);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 6), materials.wood);
    stick.position.set(shrineX + Math.cos(angle) * 0.11, 1.6, shrineZ + Math.sin(angle) * 0.11);
    stick.rotation.z = Math.sin(angle) * 0.18;
    stick.rotation.x = Math.cos(angle) * 0.18;
    stick.castShadow = true;
    scene.add(stick);
  }
  for (const sx of [-0.9, 0.9]) {
    const shrinePost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.6, 8), materials.roofRed);
    shrinePost.position.set(shrineX + sx, 1.3, shrineZ);
    shrinePost.castShadow = true;
    scene.add(shrinePost);
  }
  addChineseRoof(shrineX, 2.7, shrineZ, 2.6, 2.0, 0.75, materials.roofRed);
  const shrineLantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: "#ffcf5c" }));
  shrineLantern.position.set(shrineX, 2.1, shrineZ);
  scene.add(shrineLantern);
  outdoorColliders.push({ type: "box", x: shrineX, z: shrineZ, halfX: 1.5, halfZ: 1.2 });

  // --- REAL SHANGHAI: WUKANG ROAD FRENCH CONCESSION CORNER BAKERY & CAFÉ (武康路法式烘焙咖啡馆 · ENTERABLE!) ---
  const wukangGroup = new THREE.Group(); scene.add(wukangGroup);
  building(-25.5, 12.6, 8.4, 7.6, 5.4, materials.roofRed, materials.roofDark, "Wukang Bakery & Cafe", "焙");
  // Forest-green awning & warm calligraphic signboard facing Nanjing Road
  const wkAwning = new THREE.Mesh(boxGeo, mat("#2e5339")); wkAwning.position.set(-25.5, 3.25, 8.4); wkAwning.scale.set(5.4, 0.14, 1.4); wukangGroup.add(wkAwning);
  const wkCanvas = document.createElement("canvas"); wkCanvas.width = 512; wkCanvas.height = 128;
  const wkCtx = wkCanvas.getContext("2d");
  wkCtx.fillStyle = "#1e2e22"; wkCtx.fillRect(0, 0, 512, 128);
  wkCtx.strokeStyle = "#e8c37d"; wkCtx.lineWidth = 6; wkCtx.strokeRect(4, 4, 504, 120);
  wkCtx.fillStyle = "#fff1cf"; wkCtx.font = "bold 34px serif"; wkCtx.textAlign = "center"; wkCtx.textBaseline = "middle";
  wkCtx.fillText("🥐 武康街角烘焙 · WUKANG BAKERY", 256, 46);
  wkCtx.fillStyle = "#a8d5ba"; wkCtx.font = "18px sans-serif";
  wkCtx.fillText("COCONUT LATTE · BUTTERFLY PASTRY · EGG TARTS", 256, 88);
  const wkTex = new THREE.CanvasTexture(wkCanvas); wkTex.colorSpace = THREE.SRGBColorSpace;
  const wkSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.78), new THREE.MeshBasicMaterial({ map: wkTex, side: THREE.DoubleSide }));
  wkSign.position.set(-25.5, 3.72, 8.32); wkSign.rotation.y = Math.PI; wukangGroup.add(wkSign);

  // --- SHANGHAI NEON CLUB & COCKTAIL BAR (外滩电音酒吧 · ENTERABLE LIVE DJ & DANCEFLOOR!) ---
  building(-48, 16, 14, 10, 8.2, materials.polishedGranite, materials.roofDark, "Shanghai Neon Club", "夜");
  block(-48, 0.05, 9.2, 5.2, 0.07, 4.2, materials.polishedGranite, false);
  // Glowing neon club marquee & purple/cyan VIP entrance stripes
  block(-48, 8.35, 10.9, 14.2, 0.18, 0.22, materials.neonPink, false);
  block(-48, 4.2, 10.9, 14.2, 0.14, 0.22, materials.neonCyan, false);
  const clubMarqueeTex = createShanghaiBillboardTexture("🪩 外滩电音酒吧 · NEON CLUB", "LIVE DJ · 5 TRACKS · VIP BAR & DANCEFLOOR", "#ff2a6d", "#0e081f");
  const clubMarquee = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.4), new THREE.MeshBasicMaterial({ map: clubMarqueeTex, side: THREE.DoubleSide }));
  clubMarquee.position.set(-48, 6.25, 10.72); clubMarquee.rotation.y = Math.PI; scene.add(clubMarquee);
  // VIP red velvet entrance stanchions
  for (const vx of [-50.4, -45.6]) {
    const post = new THREE.Mesh(cylinderGeo, materials.gold); post.position.set(vx, 0.5, 9.5); post.scale.set(0.06, 1.0, 0.06); scene.add(post);
  }

  // --- REAL SHANGHAI: CHENGHUANGMIAO NIGHT MARKET & DIM SUM PAVILION (城隍庙夜市小吃铺 · ENTERABLE!) ---
  building(17, -34, 11, 9, 5.6, materials.wallCream, materials.roofRed, "Shanghai Night Market", "味");
  block(17, 0.05, -28.0, 4.2, 0.07, 4.5, materials.stone, false);
  for (const lx of [13.5, 17.0, 20.5]) {
    const nmLantern = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ff4d3b" }));
    nmLantern.position.set(lx, 3.9, -29.1); nmLantern.scale.set(0.28, 0.34, 0.28); scene.add(nmLantern);
  }

  // --- PRETTY SCENIC WALK: CHERRY BLOSSOM & LANTERN BUND RIVERWALK (樱花外滩观景步道) ---
  const sakuraMat1 = mat("#ffb7c5");
  const sakuraMat2 = mat("#ffd1dc");
  for (const sx of [-38, -26, -14, 10]) {
    const sTrunk = new THREE.Mesh(cylinderGeo, materials.trunk);
    sTrunk.position.set(sx, 1.35, -47.4); sTrunk.scale.set(0.22, 2.7, 0.22); scene.add(sTrunk);
    sphere(sx, 3.15, -47.4, 1.35, sakuraMat1);
    sphere(sx - 0.7, 2.85, -47.2, 0.9, sakuraMat2);
    sphere(sx + 0.7, 2.95, -47.6, 0.95, sakuraMat1);
    outdoorColliders.push({ type: "circle", x: sx, z: -47.4, radius: 0.65 });
  }
  // Romantic 2-seater Bund Riverfront Benches facing the Oriental Pearl & Huangpu River!
  for (const bx of [-20, -8, 4]) {
    block(bx, 0.45, -47.2, 2.4, 0.1, 0.68, materials.wood, false);
    block(bx, 0.84, -46.88, 2.4, 0.56, 0.1, materials.wood, false);
    for (const dx of [-1.0, 1.0]) block(bx + dx, 0.24, -47.2, 0.1, 0.48, 0.6, materials.citySteel, false);
    outdoorSitSpots.push({ x: bx - 0.5, y: 0.06, z: -47.2, yaw: Math.PI, label: "Bund Sakura River Bench" });
    outdoorSitSpots.push({ x: bx + 0.5, y: 0.06, z: -47.2, yaw: Math.PI, label: "Bund Sakura River Bench" });
    outdoorColliders.push({ type: "box", x: bx, z: -47.2, halfX: 1.25, halfZ: 0.45 });
  }

  // Outdoor Wicker Bistro Tables, Parasols & Clickable Chairs for chatting with friends!
  const wukangTables = [
    { x: -22.2, z: 7.4, stripe: materials.wallMint },
    { x: -28.8, z: 7.4, stripe: materials.roofOrange },
  ];
  wukangTables.forEach(({ x, z, stripe }) => {
    // Bistro marble table
    const tabBase = new THREE.Mesh(cylinderGeo, materials.citySteel); tabBase.position.set(x, 0.22, z); tabBase.scale.set(0.36, 0.05, 0.36); wukangGroup.add(tabBase);
    const tabCol = new THREE.Mesh(cylinderGeo, materials.citySteel); tabCol.position.set(x, 0.55, z); tabCol.scale.set(0.045, 0.7, 0.045); wukangGroup.add(tabCol);
    const tabTop = new THREE.Mesh(cylinderGeo, materials.white); tabTop.position.set(x, 0.92, z); tabTop.scale.set(0.62, 0.04, 0.62); wukangGroup.add(tabTop);
    // Striped Terrace Parasol
    const pPole = new THREE.Mesh(cylinderGeo, materials.citySteel); pPole.position.set(x, 1.65, z); pPole.scale.set(0.035, 2.5, 0.035); wukangGroup.add(pPole);
    const pTop = new THREE.Mesh(coneGeo, stripe); pTop.position.set(x, 2.82, z); pTop.scale.set(1.5, 0.5, 1.5); wukangGroup.add(pTop);
    // Porcelain coffee cup & butterfly pastry on table
    const cup = new THREE.Mesh(cylinderGeo, materials.white); cup.position.set(x - 0.16, 0.98, z); cup.scale.set(0.065, 0.09, 0.065); wukangGroup.add(cup);
    const tart = new THREE.Mesh(cylinderGeo, materials.gold); tart.position.set(x + 0.16, 0.96, z); tart.scale.set(0.09, 0.03, 0.09); wukangGroup.add(tart);
    // Two Woven Parisian/Shanghai Bistro Chairs
    for (const [cx, cYaw] of [[x - 0.72, Math.PI / 2], [x + 0.72, -Math.PI / 2]]) {
      block(cx, 0.52, z, 0.44, 0.05, 0.44, materials.wood, false);
      block(cx - (cx < x ? -0.18 : 0.18), 0.84, z, 0.05, 0.58, 0.44, materials.wood, false);
      for (const lx of [-0.16, 0.16]) for (const lz of [-0.16, 0.16]) {
        const cLeg = new THREE.Mesh(cylinderGeo, materials.citySteel); cLeg.position.set(cx + lx, 0.32, z + lz); cLeg.scale.set(0.022, 0.42, 0.022); wukangGroup.add(cLeg);
      }
      outdoorSitSpots.push({ x: cx, y: 0.10, z, yaw: cYaw, label: "Wukang Bistro Chair" });
    }
    outdoorColliders.push({ type: "circle", x, z, radius: 0.72 });
  });

  // --- REAL SHANGHAI: CLASSICAL YU GARDEN LOTUS POND & PAVILION (豫园古典池庭 · 荷风亭) ---
  const yugardenGroup = new THREE.Group(); scene.add(yugardenGroup);
  const ygX = -26.0, ygZ = 28.5;
  // Lotus Koi Pond (Water Basin with Stone Coping)
  block(ygX, 0.08, ygZ, 8.5, 0.14, 7.5, materials.water, false);
  block(ygX, 0.16, ygZ - 3.85, 8.8, 0.22, 0.35, materials.stone, false);
  block(ygX, 0.16, ygZ + 3.85, 8.8, 0.22, 0.35, materials.stone, false);
  block(ygX - 4.35, 0.16, ygZ, 0.35, 0.22, 7.8, materials.stone, false);
  block(ygX + 4.35, 0.16, ygZ, 0.35, 0.22, 7.8, materials.stone, false);
  outdoorColliders.push({ type: "box", x: ygX, z: ygZ, halfX: 4.5, halfZ: 4.0 });

  // Floating Water Lilies & Pink Lotus Blossoms
  for (let lp = 0; lp < 8; lp++) {
    const lpx = ygX - 2.8 + (lp % 4) * 1.8 + (lp % 2) * 0.4;
    const lpz = ygZ - 2.2 + Math.floor(lp / 4) * 3.4 + (lp % 3) * 0.3;
    const lPad = new THREE.Mesh(cylinderGeo, mat("#3b6e4c"));
    lPad.position.set(lpx, 0.11, lpz); lPad.scale.set(0.38, 0.02, 0.38); yugardenGroup.add(lPad);
    const lBloom = new THREE.Mesh(coneGeo, mat(lp % 2 ? "#ff80ab" : "#f8bbd0"));
    lBloom.position.set(lpx, 0.18, lpz); lBloom.rotation.x = Math.PI; lBloom.scale.set(0.24, 0.22, 0.24); yugardenGroup.add(lBloom);
  }

  // Classical Chinese Hexagonal Lotus Pavilion ("荷风亭") beside the pond (x: -19.2, z: 28.5)
  const pavX = -19.2, pavZ = 28.5;
  // Raised stone platform with steps
  block(pavX, 0.18, pavZ, 4.4, 0.32, 4.4, materials.stone, false);
  // Vermilion red lacquer columns
  for (let a = 0; a < 6; a++) {
    const angle = (a / 6) * Math.PI * 2;
    const px = pavX + Math.cos(angle) * 1.65, pz = pavZ + Math.sin(angle) * 1.65;
    const col = new THREE.Mesh(cylinderGeo, materials.roofRed);
    col.position.set(px, 1.65, pz); col.scale.set(0.08, 2.8, 0.08); yugardenGroup.add(col);
  }
  // Upturned flying eaves pavilion roof
  addChineseRoof(pavX, 3.4, pavZ, 4.8, 4.8, 1.25, mat("#2e5339"));
  const pavFinial = new THREE.Mesh(coneGeo, materials.gold);
  pavFinial.position.set(pavX, 4.45, pavZ); pavFinial.scale.set(0.22, 0.65, 0.22); yugardenGroup.add(pavFinial);
  // Hanging Chinese Palace Lantern in Pavilion Center
  const pLantern = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: "#ffc107" }));
  pLantern.position.set(pavX, 2.75, pavZ); pLantern.scale.set(0.25, 0.35, 0.25); yugardenGroup.add(pLantern);

  // Stone Tea Table with Ceramic Teapot & Clickable Stone Garden Stools!
  const sTable = new THREE.Mesh(cylinderGeo, materials.stone);
  sTable.position.set(pavX, 0.62, pavZ); sTable.scale.set(0.55, 0.55, 0.55); yugardenGroup.add(sTable);
  const sPot = new THREE.Mesh(cylinderGeo, mat("#4db6ac"));
  sPot.position.set(pavX, 0.94, pavZ); sPot.scale.set(0.12, 0.15, 0.12); yugardenGroup.add(sPot);

  // 4 Stone Garden Stools inside Pavilion
  for (let s = 0; s < 4; s++) {
    const sAngle = (s / 4) * Math.PI * 2;
    const sx = pavX + Math.cos(sAngle) * 0.95, sz = pavZ + Math.sin(sAngle) * 0.95;
    const stool = new THREE.Mesh(cylinderGeo, materials.stone);
    stool.position.set(sx, 0.44, sz); stool.scale.set(0.22, 0.24, 0.22); yugardenGroup.add(stool);
    outdoorSitSpots.push({ x: sx, y: 0.18, z: sz, yaw: sAngle + Math.PI, label: "Lotus Pavilion Stone Stool" });
  }
  outdoorColliders.push({ type: "circle", x: pavX, z: pavZ, radius: 0.9 });

  // Floating Cherry Blossom Petals Particle System (Atmospheric campus breeze)
  const petalCount = 70;
  const petalGeo = new THREE.BufferGeometry();
  const petalPositions = new Float32Array(petalCount * 3);
  const petalVelocities = [];
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (Math.random() - 0.5) * 80;
    petalPositions[i * 3 + 1] = Math.random() * 14 + 0.8;
    petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    petalVelocities.push({
      vx: (Math.random() - 0.4) * 0.85,
      vy: -(Math.random() * 0.42 + 0.28),
      vz: (Math.random() - 0.4) * 0.85,
      sway: Math.random() * Math.PI * 2,
    });
  }
  petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPositions, 3));
  const petalCanvas = document.createElement("canvas");
  petalCanvas.width = 32; petalCanvas.height = 32;
  const petalCtx = petalCanvas.getContext("2d");
  petalCtx.fillStyle = "#ffb7c5";
  petalCtx.beginPath();
  petalCtx.ellipse(16, 16, 12, 6, Math.PI / 4, 0, Math.PI * 2);
  petalCtx.fill();
  const petalTex = new THREE.CanvasTexture(petalCanvas);
  const petalMat = new THREE.PointsMaterial({
    size: 0.42,
    map: petalTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  const petalParticles = new THREE.Points(petalGeo, petalMat);
  scene.add(petalParticles);

  // Bright balloon bouquets add a friendly festival feel at the plaza edges.
  const plazaBalloons = [];
  function addBalloonBouquet(x, z, phase = 0) {
    const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
    const colors = ["#ff8794", "#70c9dc", "#ffd064", "#a995e9"];
    colors.forEach((color, index) => {
      const offset = (index - 1.5) * 0.34;
      const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.04 }));
      balloon.position.set(offset, 2.14 + (index % 2) * 0.18, Math.abs(index - 1.5) * 0.08); balloon.scale.set(0.84, 1.12, 0.84); balloon.castShadow = true; group.add(balloon);
      const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(offset, 1.8 + (index % 2) * 0.18, 0), new THREE.Vector3(0, 0.74, 0)]), new THREE.LineBasicMaterial({ color: "#fff4e0" }));
      group.add(string);
    });
    const tie = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: "#f3d9b1", roughness: 0.8 })); tie.position.y = 0.72; group.add(tie);
    plazaBalloons.push({ group, phase });
  }
  addBalloonBouquet(-13, 1.5, 0.4); addBalloonBouquet(13, 1.5, 2.1); addBalloonBouquet(0, 26, 3.4);

  // A small international food lane grows from the plaza instead of appearing
  // as a separate menu. Three distinct stalls sit beside the same paved walk.
  const animatedLanterns = [];
  function addBench(x, z, rotation = 0) {
    const group = new THREE.Group(); group.position.set(x, 0, z); group.rotation.y = rotation; scene.add(group);
    const seat = new THREE.Mesh(boxGeo, materials.wood); seat.position.set(0, 0.72, 0); seat.scale.set(2.1, 0.16, 0.62); seat.castShadow = true; group.add(seat);
    const back = new THREE.Mesh(boxGeo, materials.wood); back.position.set(0, 1.18, -0.25); back.scale.set(2.1, 0.72, 0.13); back.castShadow = true; group.add(back);
    for (const dx of [-0.72, 0.72]) { const leg = new THREE.Mesh(boxGeo, materials.roofDark); leg.position.set(dx, 0.34, 0); leg.scale.set(0.13, 0.68, 0.14); group.add(leg); }
    outdoorColliders.push({ type: "box", x, z, halfX: 0.75, halfZ: 0.75 });
    outdoorSitSpots.push({ x, y: 0.05, z, yaw: rotation, label: "Plaza Bench" });
  }
  function addPlanter(x, z, flowerColor = "#e98787") {
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.5, 12), mat("#bd8c68")); tub.position.set(x, 0.28, z); tub.castShadow = true; scene.add(tub);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.68, 0.08, 12), mat("#624e3e")); soil.position.set(x, 0.56, z); scene.add(soil);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4, fx = x + Math.cos(angle) * 0.35, fz = z + Math.sin(angle) * 0.35;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.56, 5), mat("#608c60")); stem.position.set(fx, 0.84, fz); stem.rotation.z = Math.sin(angle) * 0.18; scene.add(stem);
      const bloom = new THREE.Mesh(sphereGeo, mat(i % 2 ? flowerColor : "#f5ca78", 0.62)); bloom.position.set(fx, 1.17, fz); bloom.scale.set(0.15, 0.12, 0.15); scene.add(bloom);
    }
    outdoorColliders.push({ type: "circle", x, z, radius: 0.82 });
  }
  // Placed in wall alcoves & plaza edges so the central 4.5m sidewalk corridor is completely clear
  addBench(-16.8, 5.5, Math.PI / 2); addBench(16.8, 5.5, -Math.PI / 2); addBench(-4, 14.5); addBench(5, -14.5, Math.PI);
  addPlanter(-16.8, -4.5); addPlanter(16.8, -4.5, "#df8cad"); addPlanter(-16.8, 8.5, "#eab16b"); addPlanter(16.8, 8.5);

  function addStreetStall({ x, label, subtitle, color, trim, kind }) {
    const centerZ = -29.2, frontZ = centerZ + 1.55;
    const postMaterial = mat(trim), canopyMaterial = mat(color, 0.82), lightMaterial = new THREE.MeshStandardMaterial({ color: "#ffd879", emissive: "#ffb535", emissiveIntensity: 1.1, roughness: 0.32 });
    // Carved-looking timber counter, open customer side, and a fabric roof.
    block(x, 0.85, frontZ, 5.8, 1.0, 0.92, materials.wood);
    block(x, 1.39, frontZ, 6.0, 0.12, 1.06, materials.gold, false);
    for (const dx of [-2.72, 2.72]) for (const dz of [-1.42, 1.42]) {
      const post = new THREE.Mesh(boxGeo, postMaterial); post.position.set(x + dx, 1.78, centerZ + dz); post.scale.set(0.18, 3.25, 0.18); post.castShadow = true; scene.add(post);
    }
    for (let panel = 0; panel < 8; panel++) {
      const panelWidth = 6.45 / 8, stripeMaterial = panel % 2 ? mat("#fff0d8", 0.85) : canopyMaterial;
      const canopy = new THREE.Mesh(boxGeo, stripeMaterial); canopy.position.set(x - 3.225 + panelWidth * (panel + 0.5), 3.48, centerZ); canopy.scale.set(panelWidth + 0.025, 0.16, 4.05); canopy.castShadow = true; scene.add(canopy);
    }
    const valance = new THREE.Mesh(boxGeo, canopyMaterial); valance.position.set(x, 3.2, frontZ + 0.56); valance.scale.set(6.45, 0.42, 0.16); scene.add(valance);
    const signCanvas = document.createElement("canvas"); signCanvas.width = 768; signCanvas.height = 180;
    const signContext = signCanvas.getContext("2d"); signContext.fillStyle = "#fff8e9"; signContext.fillRect(0, 0, 768, 180);
    signContext.strokeStyle = trim; signContext.lineWidth = 10; signContext.strokeRect(9, 9, 750, 162);
    signContext.textAlign = "center"; signContext.textBaseline = "middle"; signContext.fillStyle = trim; signContext.font = "bold 58px sans-serif"; signContext.fillText(label, 384, 69);
    signContext.fillStyle = "#655949"; signContext.font = "bold 28px sans-serif"; signContext.fillText(subtitle, 384, 128);
    const signTexture = new THREE.CanvasTexture(signCanvas); signTexture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.12), new THREE.MeshBasicMaterial({ map: signTexture, side: THREE.DoubleSide })); sign.position.set(x, 2.55, frontZ + 0.48); scene.add(sign);
    // Small dish silhouettes make each counter legible at a glance.
    for (let dish = 0; dish < 3; dish++) {
      const dishX = x - 1.8 + dish * 1.8;
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 12), mat("#f1e2ca")); saucer.position.set(dishX, 1.5, frontZ); scene.add(saucer);
      const food = new THREE.Mesh(sphereGeo, mat(kind === "pho" ? ["#d6a668", "#82a978", "#c67a5e"][dish] : kind === "festival" ? ["#d79755", "#f3d38d", "#799966"][dish] : ["#ead6bb", "#e8d3ad", "#d5bc91"][dish]));
      food.position.set(dishX, 1.66, frontZ); food.scale.set(0.27, 0.12, 0.27); scene.add(food);
    }
    for (const dx of [-2.72, 2.72]) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), lightMaterial); lantern.position.set(x + dx * 0.78, 2.55, frontZ + 0.92); lantern.scale.set(0.72, 1.2, 0.72); scene.add(lantern);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 8), materials.gold); cap.position.set(lantern.position.x, 2.88, lantern.position.z); scene.add(cap);
      animatedLanterns.push({ mesh: lantern, origin: lantern.position.y, phase: x * 0.07 + dx });
    }
    outdoorColliders.push({ type: "box", x, z: centerZ, halfX: 3.15, halfZ: 1.75 });
  }
  addStreetStall({ x: 18, label: "PHỞ · HANOI", subtitle: "RICE NOODLES · VIET NAM", color: "#b64d43", trim: "#78483b", kind: "pho" });
  addStreetStall({ x: 26, label: "MATSURI YATAI", subtitle: "FESTIVAL FOOD · JAPAN", color: "#314a68", trim: "#28394a", kind: "festival" });
  addStreetStall({ x: 34, label: "小笼包 · SHANGHAI", subtitle: "SOUP DUMPLINGS · CHINA", color: "#a94c3d", trim: "#704337", kind: "xiaolongbao" });
  // Paper lanterns above the lane add a little motion without costly effects.
  const laneCord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 23, 5), mat("#4c5147")); laneCord.position.set(26, 4.38, -29.2); laneCord.rotation.z = Math.PI / 2; scene.add(laneCord);
  for (const x of [20, 24, 28, 32]) {
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshStandardMaterial({ color: x % 2 ? "#cf6049" : "#e6a34f", emissive: "#a84a32", emissiveIntensity: 0.2, roughness: 0.45 }));
    lantern.position.set(x, 4.02, -29.2); lantern.scale.set(0.78, 1.18, 0.78); scene.add(lantern);
    animatedLanterns.push({ mesh: lantern, origin: lantern.position.y, phase: x * 0.12 });
  }

  // Traditional Chinese Night Market Alley (West Promenade z: -26.0)
  // 1. Old Beijing Tanghulu Cart (老北京冰糖葫芦车) at (-8.5, -26.0)
  const tanghuluGroup = new THREE.Group(); tanghuluGroup.position.set(-8.5, 0, -26.0); scene.add(tanghuluGroup);
  // Lacquered crimson cart base with brass fittings
  const cartBody = new THREE.Mesh(boxGeo, mat("#8b1e1e")); cartBody.position.set(0, 0.65, 0); cartBody.scale.set(2.4, 0.72, 1.4); cartBody.castShadow = true; tanghuluGroup.add(cartBody);
  const cartTrim = new THREE.Mesh(boxGeo, materials.gold); cartTrim.position.set(0, 1.02, 0); cartTrim.scale.set(2.44, 0.05, 1.44); tanghuluGroup.add(cartTrim);
  // Curved Chinese pavilion tiled roof
  const cartRoof = new THREE.Mesh(boxGeo, mat("#b22222")); cartRoof.position.set(0, 2.32, 0); cartRoof.scale.set(2.8, 0.12, 1.8); tanghuluGroup.add(cartRoof);
  const cartRidge = new THREE.Mesh(boxGeo, materials.gold); cartRidge.position.set(0, 2.44, 0); cartRidge.scale.set(2.86, 0.14, 0.35); tanghuluGroup.add(cartRidge);
  // Carved wooden corner posts
  for (const dx of [-1.15, 1.15]) for (const dz of [-0.65, 0.65]) {
    const post = new THREE.Mesh(cylinderGeo, materials.gold); post.position.set(dx, 1.62, dz); post.scale.set(0.045, 1.45, 0.045); tanghuluGroup.add(post);
  }
  // Large traditional wooden cart spoke wheels
  for (const dx of [-0.95, 0.95]) for (const wz of [-0.75, 0.75]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 20), mat("#3e2723"));
    wheel.position.set(dx, 0.38, wz); wheel.rotation.y = Math.PI / 2; tanghuluGroup.add(wheel);
    const axle = new THREE.Mesh(cylinderGeo, materials.citySteel);
    axle.position.set(dx, 0.38, wz); axle.rotation.x = Math.PI / 2; axle.scale.set(0.05, 0.18, 0.05); tanghuluGroup.add(axle);
  }
  // Hanging warm lantern underneath roof
  const thLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffc107" }));
  thLantern.position.set(0, 2.12, 0); tanghuluGroup.add(thLantern);
  // Straw pillar with skewers of glistening red candied hawthorn berries
  const strawCone = new THREE.Mesh(cylinderGeo, mat("#eedc82")); strawCone.position.set(0, 1.55, 0); strawCone.scale.set(0.24, 0.95, 0.24); tanghuluGroup.add(strawCone);
  for (let k = 0; k < 12; k++) {
    const angle = (k / 12) * Math.PI * 2;
    const stick = new THREE.Mesh(cylinderGeo, materials.wood);
    stick.position.set(Math.cos(angle) * 0.24, 1.8 + (k % 4) * 0.11, Math.sin(angle) * 0.24);
    stick.rotation.z = Math.cos(angle) * 0.32; stick.rotation.x = Math.sin(angle) * 0.32;
    stick.scale.set(0.015, 0.65, 0.015); tanghuluGroup.add(stick);
    for (let b = 0; b < 3; b++) {
      const berry = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: "#c0392b", roughness: 0.1, metalness: 0.2 }));
      berry.position.set(stick.position.x + Math.sin(stick.rotation.z) * (b * 0.12), stick.position.y + b * 0.11, stick.position.z + Math.sin(stick.rotation.x) * (b * 0.12));
      berry.scale.setScalar(0.055); tanghuluGroup.add(berry);
    }
  }
  outdoorColliders.push({ type: "box", x: -8.5, z: -26.0, halfX: 1.4, halfZ: 1.0 });

  // 2. Authentic Jianbing Guozi Cart (正宗煎饼果子摊) at (-16.5, -26.0)
  const jianbingGroup = new THREE.Group(); jianbingGroup.position.set(-16.5, 0, -26.0); scene.add(jianbingGroup);
  const jbCart = new THREE.Mesh(boxGeo, mat("#2c3e50")); jbCart.position.set(0, 0.65, 0); jbCart.scale.set(2.4, 0.72, 1.4); jbCart.castShadow = true; jianbingGroup.add(jbCart);
  const jbCanopy = new THREE.Mesh(boxGeo, mat("#d35400")); jbCanopy.position.set(0, 2.32, 0); jbCanopy.scale.set(2.7, 0.12, 1.7); jianbingGroup.add(jbCanopy);
  const jbValance = new THREE.Mesh(boxGeo, mat("#f39c12")); jbValance.position.set(0, 2.18, 0.86); jbValance.scale.set(2.68, 0.22, 0.04); jianbingGroup.add(jbValance);
  for (const dx of [-1.15, 1.15]) for (const dz of [-0.65, 0.65]) {
    const post = new THREE.Mesh(cylinderGeo, materials.wood); post.position.set(dx, 1.62, dz); post.scale.set(0.045, 1.45, 0.045); jianbingGroup.add(post);
  }
  for (const dx of [-0.95, 0.95]) for (const wz of [-0.75, 0.75]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 20), mat("#3e2723"));
    wheel.position.set(dx, 0.38, wz); wheel.rotation.y = Math.PI / 2; jianbingGroup.add(wheel);
  }
  const jbLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffe082" }));
  jbLantern.position.set(0, 2.12, 0); jianbingGroup.add(jbLantern);
  // Round rotating crepe griddle
  const griddle = new THREE.Mesh(cylinderGeo, mat("#1c1c1c")); griddle.position.set(-0.45, 1.12, 0.1); griddle.scale.set(0.48, 0.12, 0.48); jianbingGroup.add(griddle);
  const crepe = new THREE.Mesh(cylinderGeo, mat("#f5cba7")); crepe.position.set(-0.45, 1.19, 0.1); crepe.scale.set(0.44, 0.02, 0.44); jianbingGroup.add(crepe);
  const trayBox = new THREE.Mesh(boxGeo, mat("#cfd8dc")); trayBox.position.set(0.65, 1.12, 0.1); trayBox.scale.set(0.7, 0.14, 0.9); jianbingGroup.add(trayBox);
  outdoorColliders.push({ type: "box", x: -16.5, z: -26.0, halfX: 1.4, halfZ: 1.0 });

  // 3. Street Food Promenade Wooden Seating Benches with Clickable Sit Spots!
  for (const [sbX, sbZ, sbYaw] of [[-12.5, -28.0, 0], [-4.5, -26.0, -Math.PI / 2]]) {
    const fBenchSeat = block(sbX, 0.45, sbZ, 1.9, 0.08, 0.55, materials.wood, false); fBenchSeat.rotation.y = sbYaw;
    const fBenchBack = block(sbX, 0.85, sbZ - 0.24, 1.9, 0.52, 0.08, materials.wood, false); fBenchBack.rotation.y = sbYaw;
    outdoorSitSpots.push({ x: sbX, y: 0.05, z: sbZ, yaw: sbYaw, label: "Food Street Bench" });
    outdoorColliders.push({ type: "box", x: sbX, z: sbZ, halfX: 1.0, halfZ: 0.45 });
  }

  function updateAvatarStatus({ state, error }) {
    let status = document.querySelector("#world-avatar-loading");
    if (!status) { status = document.createElement("div"); status.id = "world-avatar-loading"; status.className = "world-avatar-loading"; status.setAttribute("role", "status"); canvas.parentElement.appendChild(status); }
    if (state === "loading") { status.hidden = false; status.textContent = "Loading your avatar…"; }
    else if (state === "ready") { status.hidden = true; }
    else { status.hidden = false; status.textContent = "Your avatar model could not load. Please reload and try again."; status.title = error?.message || ""; }
  }
  const initialProfile = getProfile();
  let avatar = createCharacter({ characterId: initialProfile.appearance.characterId, outfitId: initialProfile.appearance.outfitId, appearance: initialProfile.appearance, playerIdentity: initialProfile.name, onStatus: updateAvatarStatus });
  let player = avatar.root;
  let localFocusStatus = "";
  let localNameplate = createPortraitNameplate({
    name: initialProfile.name || "Little learner",
    characterId: initialProfile.appearance.characterId,
    status: localFocusStatus,
    yOffset: 2.38,
    scale: 0.88,
    isOnline: true,
  });
  player.add(localNameplate);
  function setAvatarRoomLayers(root) { root.traverse(object => { for (let layer = 1; layer <= 28; layer++) object.layers.enable(layer); }); }
  setAvatarRoomLayers(player);
  player.scale.setScalar(0.92 * player.userData.renderScale);
  scene.add(player);
  // Spawn right on gleaming Nanjing Road Pedestrian Boulevard facing the neon signs & Wing On Clock Tower!
  player.position.set(-16, 0, 0);

  // Shibuya×Shanghai Illuminated Media Billboards, Hologram Portal Gate & Rising Digital Crossing Particles!
  const shibuyaCrossing = buildShibuyaNeonCrossing(scene);

  const landmarks = [
    { id: "study-loft", name: "Cozy Study Loft · 沉浸式自习室", x: -10.5, z: -6.8, icon: "🎧", detail: "Step inside our warm sunlit gogh-style multiplayer study room! Pick a PC desk chair, play spinning vinyl Lo-Fi beats, start a Pomodoro timer, and study Chinese together.", action: "Enter Cozy Study Loft · 进入自习室", route: "room", roomId: "study-loft", instantEnter: true, color: "#f97316" },
    { id: "future-hub", name: "Future Social Hub · 未来圆形广场", x: 0, z: -16.5, icon: "💠", detail: "Teleport into the bright futuristic circular amphitheater social plaza! Gather on the glowing cyan neon stage beneath the giant hologram portal with friends.", action: "Enter Future Social Hub · 进入未来广场", route: "room", roomId: "future-hub", instantEnter: true, color: "#00e5ff" },
    { id: "the-bund", name: "The Bund Riverwalk · 外滩", x: 0, z: -46.5, icon: "🏙️", detail: "Stand along the historic Bund riverwalk and gaze across the Huangpu River at the illuminated Oriental Pearl Tower, Shanghai Tower, and Lujiazui skyline.", action: "Enjoy River View · 欣赏外滩", route: "scenic", color: "#36b2d8" },
    { id: "bund-cafe", name: "Bund Skyline Riverside Café · 外滩露天江景咖啡馆", x: 26, z: -43.5, icon: "☕", detail: "Relax on the open-air wooden terrace overlooking the Huangpu River and Oriental Pearl Tower. Order drinks with Barista Lin in Chinese and practice friendly café chats.", action: "Visit Riverside Café · 品味江景咖啡", route: "school", schoolTab: "bundcafe", color: "#c2884a" },
    { id: "bund-telescope", name: "Bund Skyline Telescope · 东方明珠观景镜", x: 22.0, z: -47.0, icon: "🔭", detail: "High-powered observation binoculars looking across the Huangpu River. Enjoy an unobstructed panoramic vista of the Oriental Pearl Tower and Pudong skyscrapers.", action: "Gaze Across River · 眺望陆家嘴", route: "scenic", color: "#00e5ff" },
    { id: "apartment", name: "Shanghai Sky Apartment · 江景公寓", x: -12, z: -32.0, icon: "🏢", detail: "Apply to move into luxury Unit 808 overlooking the Bund. Get your resident keycard, relax on the velvet sofa, and enjoy the riverview balcony.", action: "Enter Sky Apartment · 入住公寓", route: "room", roomId: "apartment", color: "#3ba8b7" },
    { id: "milktea", name: "HeyTea Boba Shop · 喜茶", x: 32, z: 32.8, icon: "🧋", detail: "Modern Chinese bubble tea shop. Customize tea bases, sugar, ice, and boba toppings. Play the Boba Barista challenge!", action: "Enter HeyTea Shop · 喝喜茶", route: "room", roomId: "milktea", color: "#e880a6" },
    { id: "mall", name: "Shanghai Times Mall · 时代商厦", x: -48, z: -13.8, icon: "🏬", detail: "3-story modern shopping mall. Spin the Lucky Shanghai Wheel for daily prizes, and grab authentic hot snacks at the 24h convenience store.", action: "Enter Times Mall · 逛商厦", route: "room", roomId: "mall", color: "#4f7ec7" },
    { id: "skybridge", name: "Lujiazui Circular Skybridge · 陆家嘴天桥", x: 0, z: -4.5, icon: "🌉", detail: "Iconic elevated circular footbridge over the central metropolis crossroads. Take the express escalator or walk up any of the 4 ramps for a stunning 360° panoramic view of soaring skyscrapers.", action: "Ascend to Skybridge · 登上世纪天桥 ⬆", route: "skybridge", color: "#00e5ff" },
    { id: "skybridge-lounge", name: "Skybridge Skyline Lookout · 天桥观景坐席", x: 6.68, z: -6.68, icon: "🏙️", detail: "Panoramic elevated viewing lounge on the Lujiazui circular skybridge. Sit high above the crossroads, enjoy the breeze, and gaze at the Oriental Pearl and Shanghai Tower with friends.", action: "Sit & Enjoy View · 俯瞰陆家嘴全景", route: "skybridge", color: "#00e5ff" },
    { id: "wukang-bakery", name: "Wukang Bakery & Café · 武康路烘焙咖啡馆", x: -25.5, z: 8.0, icon: "🥐", detail: "Step inside Shanghai's famous French Concession bakery & café! Order Coconut Latte, Butterfly Pastry, and Egg Tarts in Mandarin with Baker Amy.", action: "Enter Wukang Bakery", route: "room", roomId: "wukang-cafe", color: "#e67e22" },
    { id: "night-market", name: "Shanghai Night Market · 城隍庙小吃铺", x: 17, z: -27.5, icon: "🏮", detail: "Talk to Chef Uncle Zhang in Mandarin, bargain for a friendly discount, and taste Pan-Fried Buns, Xiaolongbao, and Scallion Noodles!", action: "Enter Night Market", route: "room", roomId: "night-market", color: "#e11d48" },
    { id: "nightclub", name: "Shanghai Neon Club & Bar · 外滩电音酒吧", x: -48, z: 10.1, icon: "🎧", detail: "Step inside Shanghai's hottest neon club & cocktail bar! Choose live DJ songs, groove on the glowing LED dancefloor, and order drinks in Mandarin with Bartender Leo!", action: "Enter Neon Club & Bar", route: "room", roomId: "nightclub", color: "#ec4899" },
    { id: "yugarden-pavilion", name: "Yu Garden Lotus Pavilion · 豫园荷风亭", x: -19.2, z: 28.5, icon: "🪷", detail: "Traditional Chinese garden pavilion overlooking the lotus koi pond and weeping willows. Take a seat at the carved stone tea table and enjoy a peaceful chat with classmates.", action: "Rest at Lotus Pavilion · 漫步荷风亭", route: "school", schoolTab: "circle", color: "#68b88b" },
    { id: "heritage-tram", name: "Nanjing Road Heritage Tram · 观光铛铛车", x: -3.5, z: 12.0, icon: "🚋", detail: "Vintage 1930s Shanghai electric streetcar circling the scenic metropolis loop. Step aboard, take a wooden window seat, and enjoy the sights.", action: "Board Heritage Tram · 登上铛铛车", route: "tram", color: "#851422" },
    { id: "metro-station", name: "Shanghai Metro Lujiazui Stn · 地铁站", x: 11.5, z: -6.5, icon: "🚇", detail: "Modern curved glass subway entrance for Shanghai Metro Line 2 and Line 14 with illuminated red M pylon and train departure timetable.", action: "View Metro Station · 乘上海地铁", route: "school", schoolTab: "circle", color: "#d91424" },
    { id: "fortune-shrine", name: "Daily Fortune Shrine · 抽签", x: -27.5, z: -7.2, icon: "🎋", detail: "Draw your daily Chinese wisdom idiom (成语), lucky color, and lucky number. Earn +15 XP and +5 daily coins.", action: "Draw Fortune · 抽签", route: "fortune", color: "#d9534f" },
    { id: "culture-house", name: "Culture Memory House", x: 48, z: -28.2, icon: "果", detail: "Guess fruits and everyday objects from picture clues. Hear each Chinese word, then see its pinyin and meaning.", action: "Enter Culture Memory House", route: "room", roomId: "culture-house", color: "#739ac2" },
    { id: "gym", name: "Worldmates Gym", x: 48, z: -10.2, icon: "🏋️", detail: "Try eight beginner-friendly machines. Read a form tip, then watch your avatar demonstrate the movement.", action: "Enter the gym", route: "room", roomId: "gym", color: "#67a887" },
    { id: "restaurant", name: "Shanghai Family Restaurant", x: 48, z: 7.8, icon: "饭", detail: "Sit at a table, browse breakfast, lunch, or dinner, learn the pronunciation, and place an order with the waitress.", action: "Enter the restaurant", route: "room", roomId: "restaurant", color: "#d27e73" },
    { id: "math-house", name: "Chinese Math House", x: 48, z: 10.2, icon: "数", detail: "Meet Teacher Wang and solve friendly beginner number and addition questions in Chinese.", action: "Enter Math House", route: "room", roomId: "math-house", color: "#d1a34f" },
    { id: "coffee-house", name: "Shanghai Coffee Lab", x: 48, z: 28.2, icon: "咖", detail: "Take a café seat, explore Chinese coffee and tea orders, and practise pinyin with the barista.", action: "Enter Coffee Lab", route: "room", roomId: "coffee-house", color: "#8a9b72" },
    { id: "classroom", name: "Lantern Chinese School", x: -19, z: -5.2, icon: "学", detail: "The large red-roof school is straight ahead on the left. Enter through the wide front doors to study at the desks.", action: "Enter the school", route: "room", roomId: "classroom", color: "#e3ad63" },
    { id: "teahouse", name: "School Tea House", x: 17, z: -8.3, icon: "茶", detail: "A small tea room on the right side of the north road. Practise a Chinese conversation with Mei.", action: "Enter the tea house", route: "room", roomId: "teahouse", color: "#79a987" },
    { id: "bookshop", name: "Campus Library", x: -18, z: 10.4, icon: "书", detail: "The green-roof library faces the south edge of the main road. Browse your collected words and study HSK inside.", action: "Enter the library", route: "room", roomId: "library", color: "#7a9abe" },
    { id: "garden", name: "Garden Hall · 雅园学堂", x: 17, z: 10.4, icon: "园", detail: "A serene classical Chinese hall for study circles, idioms, and NPC conversations.", action: "Enter Garden Hall", route: "room", roomId: "garden-hall", color: "#81a96e" },
    { id: "tourist-center", name: "Shanghai Tourist Center · 游客中心", x: -30, z: -17.3, icon: "🧭", detail: "Explore Shanghai landmarks, stamp your Discovery Passport, and learn local culture stories inside.", action: "Enter Tourist Center", route: "room", roomId: "tourist-center", color: "#3b82f6" },
    { id: "student-house", name: "Student House", x: -34, z: 10.4, icon: "家", detail: "The pink student home faces the south side of the road. Sit at your study desk and review words.", action: "Enter the student house", route: "room", roomId: "home", color: "#d88d76" },
    { id: "noodle-house", name: "Shanghai Noodle House", x: 32, z: -8.2, icon: "面", detail: "Order a bowl of Shanghai-style noodles, learn the food words, and sit at the shared table.", action: "Enter the noodle house", route: "room", roomId: "food", color: "#d68c55" },
    { id: "dumpling-tea", name: "Dumpling & Tea", x: 32, z: -4.2, icon: "饺", detail: "Explore a little local food shop with dumplings, tea, and a Chinese menu.", action: "Enter the food shop", route: "room", roomId: "dumpling", color: "#b97b91" },
    { id: "coffee", name: "Shanghai Coffee House", x: 32, z: 16.7, icon: "咖", detail: "Step inside our French Concession boutique café! Sit at a velvet table, order Dirty Coffee or Pistachio Latte in Chinese, and chat with Barista Xiao Chen.", action: "Enter the coffee shop", route: "room", roomId: "cafe", color: "#81a987" },
    { id: "museum", name: "World Culture Museum", x: -34, z: -8.3, icon: "文", detail: "Explore a small gallery of culture cards and practise describing places, food, and daily life.", action: "Enter the museum", route: "room", roomId: "museum", color: "#7a9abe" },
    { id: "art-studio", name: "Art & Music Studio", x: 17, z: 24.7, icon: "艺", detail: "Take a creative break, learn art and music words, and join a quiet study circle.", action: "Enter the art studio", route: "room", roomId: "studio", color: "#cf83a3" },
    { id: "riverside-garden", name: "Riverside Garden", x: -34, z: 24.7, icon: "园", detail: "Relax among the flowers, review your word collection, or sit by the garden table.", action: "Enter the garden pavilion", route: "room", roomId: "garden", color: "#7cab79" },
    { id: "pavilion", name: "Friendship Pavilion · 友谊中庭", x: 0, z: 2.4, icon: "友", detail: "Central Friendship Plaza Medallion beneath the Lujiazui Skybridge. Study circle classmates meet here.", action: "Open study circle · 开启学习圈", route: "school", schoolTab: "circle", color: "#bd86a4" },
    { id: "street-pho", name: "Hanoi Phở Stall", x: 18, z: -24.2, icon: "越", detail: "Meet the Hanoi breakfast cook, learn what goes into phở, and add a Vietnam culture card to your journal.", action: "Discover Vietnamese food", route: "school", schoolTab: "culture", cultureSpot: "pho", color: "#d96b56" },
    { id: "street-yatai", name: "Japanese Festival Yatai", x: 26, z: -24.2, icon: "祭", detail: "Explore a matsuri food stall, learn what yatai means, and save a Japan culture card.", action: "Explore festival food", route: "school", schoolTab: "culture", cultureSpot: "yatai", color: "#6d91b4" },
    { id: "street-xiaolongbao", name: "Shanghai Soup Dumplings", x: 34, z: -24.2, icon: "沪", detail: "Discover Shanghai xiaolongbao, try a food-safety question, and save a city culture card.", action: "Discover Shanghai food", route: "school", schoolTab: "culture", cultureSpot: "xiaolongbao", color: "#ce9561" },
    { id: "street-tanghulu", name: "Old Beijing Tanghulu Cart · 冰糖葫芦", x: -8.5, z: -24.4, icon: "🍡", detail: "Crispy sugar-glazed hawthorn berries on a bamboo skewer. Traditional sweet Chinese street snack.", action: "Taste Tanghulu · 尝糖葫芦", route: "school", schoolTab: "mall", color: "#df493b" },
    { id: "street-jianbing", name: "Authentic Jianbing Cart · 煎饼果子", x: -16.5, z: -24.4, icon: "🥞", detail: "Freshly made Tianjin/Shanghai street crepe with egg, scallions, sweet bean sauce, and crispy wonton cracker.", action: "Order Jianbing · 买煎饼", route: "school", schoolTab: "mall", color: "#e29c3d" },
    { id: "hunt-lantern", name: "Word Hunt · Lantern", x: 8, z: -17, icon: "灯", detail: "A Word Hunt object. Open the Chinese clue, listen, then check whether this is the object you need.", action: "Check this object", route: "school", schoolTab: "hunt", huntId: "lantern", color: "#de7750" },
    { id: "hunt-book", name: "Word Hunt · Book", x: -10, z: 18, icon: "书", detail: "A Word Hunt object. Open the Chinese clue, listen, then check whether this is the object you need.", action: "Check this object", route: "school", schoolTab: "hunt", huntId: "book", color: "#658ab5" },
    { id: "hunt-tea", name: "Word Hunt · Tea Cup", x: 10, z: 18, icon: "茶", detail: "A Word Hunt object. Open the Chinese clue, listen, then check whether this is the object you need.", action: "Check this object", route: "school", schoolTab: "hunt", huntId: "tea", color: "#78a677" },
    { id: "hunt-bun", name: "Word Hunt · Steamed Bun", x: -26.0, z: 9.5, icon: "包", detail: "A Word Hunt object. Open the Chinese clue, listen, then check whether this is the object you need.", action: "Check this object", route: "school", schoolTab: "hunt", huntId: "bun", color: "#c99b68" },
    { id: "hunt-apple", name: "Word Hunt · Apple", x: 24.0, z: 9.5, icon: "果", detail: "A Word Hunt object. Open the Chinese clue, listen, then check whether this is the object you need.", action: "Check this object", route: "school", schoolTab: "hunt", huntId: "apple", color: "#bc645a" },
  ];
  // A light daily plaza activity makes the world feel like a playful place to
  // explore. Progress is stored with the same player profile as XP and coins.
  const plazaToday = new Date();
  const plazaHuntDate = `${plazaToday.getFullYear()}-${String(plazaToday.getMonth() + 1).padStart(2, "0")}-${String(plazaToday.getDate()).padStart(2, "0")}`;
  const savedPlazaHunt = getProfile().plazaStarHunt;
  const plazaHuntFound = new Set(savedPlazaHunt?.date === plazaHuntDate && Array.isArray(savedPlazaHunt.found) ? savedPlazaHunt.found : []);
  const plazaStarHUD = document.querySelector("[data-plaza-star-hunt]");
  const plazaStarCount = plazaStarHUD?.querySelector("[data-plaza-star-count]");
  const plazaStarMessage = plazaStarHUD?.querySelector("[data-plaza-star-message]");
  const plazaStarToast = document.querySelector("[data-plaza-star-toast]");
  const plazaStars = [];
  const starColors = ["#ffcf5c", "#ff8da1", "#70d8cf", "#a990ff", "#ffad60"];
  const starSpots = [
    { id: "west-garden", x: -6.5, z: 4.5 }, { id: "east-garden", x: 6.5, z: 4.5 },
    { id: "west-path", x: -5.5, z: -5.0 }, { id: "east-path", x: 5.5, z: -5.0 },
    { id: "lantern-lane", x: 26, z: -25.5 },
  ];
  starSpots.forEach((spot, index) => {
    if (plazaHuntFound.has(spot.id)) return;
    const group = new THREE.Group(); group.position.set(spot.x, 1.15, spot.z); scene.add(group);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 1), new THREE.MeshStandardMaterial({ color: starColors[index], emissive: starColors[index], emissiveIntensity: 0.72, metalness: 0.12, roughness: 0.28 }));
    crystal.castShadow = true; group.add(crystal);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.045, 8, 28), new THREE.MeshBasicMaterial({ color: "#fff1bd", transparent: true, opacity: 0.88 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = -0.34; group.add(halo);
    plazaStars.push({ ...spot, group, crystal, halo, phase: index * 1.7 });
  });
  function updatePlazaHuntHUD(message) {
    if (!plazaStarHUD) return;
    const count = plazaHuntFound.size;
    if (plazaStarCount) plazaStarCount.textContent = `${count}/5`;
    if (plazaStarMessage) plazaStarMessage.textContent = message || (count >= 5 ? "All found! Come back tomorrow for a new hunt." : "Walk close to a glowing star to collect it.");
    plazaStarHUD.classList.toggle("is-complete", count >= 5);
  }
  updatePlazaHuntHUD();
  let plazaStarToastTimer = 0;
  function collectPlazaStar(star) {
    if (plazaHuntFound.has(star.id)) return;
    plazaHuntFound.add(star.id);
    star.group.visible = false;
    audio.playCoinSound();
    const complete = plazaHuntFound.size === starSpots.length;
    if (complete) audio.playLevelUpSound();
    const profile = getProfile();
    updateProfile({
      xp: profile.xp + (complete ? 12 : 3),
      coins: profile.coins + (complete ? 6 : 1),
      plazaStarHunt: { date: plazaHuntDate, found: [...plazaHuntFound] },
    });
    updatePlazaHuntHUD(complete ? "Plaza hunt complete! +12 XP · +6 coins 🎉" : `Friendship star found! +3 XP · +1 coin · ${plazaHuntFound.size}/5`);
    if (plazaStarToast) {
      plazaStarToast.textContent = complete ? "🌟 Plaza hunt complete! +12 XP · +6 coins" : "✨ Friendship star! +3 XP · +1 coin";
      plazaStarToast.hidden = false;
      clearTimeout(plazaStarToastTimer);
      plazaStarToastTimer = window.setTimeout(() => { plazaStarToast.hidden = true; }, 2300);
    }
  }
  const worldMapButton = document.querySelector("[data-world-map-toggle]");
  const worldMapPanel = document.querySelector("#world-map-panel");
  const worldMapList = document.querySelector("[data-world-map-list]");
  const worldMapStatus = document.querySelector("[data-world-map-status]");
  const mapPlaceOrder = ["study-loft", "future-hub", "the-bund", "nightclub", "bund-cafe", "bund-telescope", "skybridge", "skybridge-lounge", "heritage-tram", "metro-station", "apartment", "wukang-bakery", "night-market", "yugarden-pavilion", "milktea", "mall", "tourist-center", "fortune-shrine", "classroom", "bookshop", "teahouse", "pavilion", "noodle-house", "dumpling-tea", "coffee", "street-tanghulu", "street-jianbing", "street-pho", "street-yatai", "street-xiaolongbao", "museum", "art-studio", "riverside-garden", "garden", "student-house", "culture-house", "gym", "restaurant", "math-house", "coffee-house"];
  const mapPlaces = landmarks.filter(place => !place.huntId).sort((a, b) => mapPlaceOrder.indexOf(a.id) - mapPlaceOrder.indexOf(b.id));
  if (worldMapList) worldMapList.innerHTML = mapPlaces.map(place => `<button class="world-map-place" type="button" data-map-place="${escapeHtml(place.id)}"><span>${escapeHtml(place.icon)}</span><b>${escapeHtml(place.name)}</b><small>${place.instantEnter ? "Enter now →" : "Walk there →"}</small></button>`).join("");

  // Living City Ambient Walking NPCs in Shanghai
  const ambientNpcSystem = createAmbientNpcs(scene);
  const postcardGen = createPostcardGenerator();

  // Five low-poly props make the Word Hunt targets visible in the playable plaza.
  function huntProp(x, z, kind) {
    const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
    const part = (geometry, material, px, py, pz, sx = 1, sy = 1, sz = 1) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(px, py, pz); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); return mesh; };
    if (kind === "lantern") {
      part(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 8), materials.gold, 0, 2.05, 0);
      const body = part(new THREE.SphereGeometry(0.64, 12, 10), mat("#cf5545"), 0, 1.43, 0, 0.68, 0.9, 0.68);
      body.material.emissive = new THREE.Color("#802b20"); body.material.emissiveIntensity = 0.18;
      part(new THREE.CylinderGeometry(0.37, 0.37, 0.09, 10), materials.gold, 0, 1.91, 0);
    } else if (kind === "book") {
      part(boxGeo, mat("#3f7287"), 0, 0.44, 0, 0.9, 0.16, 0.72);
      part(boxGeo, mat("#fff3d8"), 0, 0.72, 0, 0.84, 0.42, 0.68);
      part(boxGeo, mat("#be654f"), -0.36, 0.72, 0, 0.1, 0.44, 0.72);
      part(boxGeo, materials.gold, 0, 0.94, 0, 0.12, 0.1, 0.08);
    } else if (kind === "tea") {
      part(new THREE.CylinderGeometry(0.34, 0.27, 0.42, 12), mat("#f3ead5"), 0, 0.43, 0);
      part(new THREE.CylinderGeometry(0.27, 0.27, 0.13, 12), mat("#9f694a"), 0, 0.61, 0);
      part(new THREE.TorusGeometry(0.22, 0.055, 6, 12), mat("#f3ead5"), 0.33, 0.49, 0).rotation.y = Math.PI / 2;
      part(new THREE.CylinderGeometry(0.5, 0.54, 0.12, 12), materials.wood, 0, 0.08, 0);
    } else if (kind === "bun") {
      part(new THREE.CylinderGeometry(0.55, 0.58, 0.24, 12), materials.wood, 0, 0.16, 0);
      const bun = part(new THREE.SphereGeometry(0.47, 12, 10), mat("#fff4df"), 0, 0.57, 0, 1, 0.8, 1);
      bun.rotation.y = 0.3;
      part(new THREE.ConeGeometry(0.12, 0.24, 7), mat("#fff4df"), 0, 0.94, 0);
    } else {
      const apple = part(new THREE.SphereGeometry(0.48, 12, 10), mat("#d9473f"), 0, 0.58, 0, 1, 0.88, 1);
      apple.material.roughness = 0.42;
      part(new THREE.CylinderGeometry(0.045, 0.06, 0.25, 6), mat("#76573c"), 0, 1.02, 0);
      part(new THREE.SphereGeometry(0.15, 8, 6), materials.leafLight, 0.15, 1.08, 0, 1.3, 0.45, 0.7);
    }
  }
  huntProp(8, -17, "lantern"); huntProp(-10, 18, "book"); huntProp(10, 18, "tea"); huntProp(-26.0, 9.5, "bun"); huntProp(24.0, 9.5, "apple");
  const markers = [];
  for (const place of landmarks) {
    const markerMat = new THREE.MeshStandardMaterial({ color: place.color, emissive: place.color, emissiveIntensity: 0.22, transparent: true, opacity: 0.9 });
    const groundY = (place.route === "skybridge" || place.id === "skybridge") ? 3.60 : 0;
    const originY = groundY + (place.huntId ? 2.65 : 2.2);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(place.huntId ? 0.28 : 0.45, 0), markerMat);
    orb.position.set(place.x, originY, place.z);
    orb.userData.place = place;
    scene.add(orb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 6, 18), new THREE.MeshBasicMaterial({ color: place.color }));
    ring.position.set(place.x, groundY + 0.13, place.z);
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    markers.push({ orb, ring, place, originY });
  }

  const roomConfigs = [
    { id: "culture-house", name: "Culture Memory House", x: 255, z: 65, layer: 11, wall: "#e1eaf1", trim: "#557d9f", floor: "#c6b89f", width: 18, depth: 18, height: 5.4, outside: [48, -28.2], doorWidth: 3.2, stations: [{ id: "culture-picture-game", label: "Fruit & Home Picture Game", x: 0, z: -1, icon: "🍎", tab: "culturegame" }] },
    { id: "gym", name: "Worldmates Gym", x: 274, z: 65, layer: 12, wall: "#dfebe2", trim: "#51866e", floor: "#c5b497", width: 18, depth: 18, height: 5.4, outside: [48, -10.2], doorWidth: 3.2, stations: [
      { id: "gym-treadmill", label: "Treadmill · walk", x: -5.6, z: 3.8, icon: "🏃", tab: "gym", machineId: "treadmill" }, { id: "gym-bike", label: "Exercise bike", x: -1.8, z: 3.8, icon: "🚲", tab: "gym", machineId: "bike" }, { id: "gym-elliptical", label: "Elliptical", x: 1.8, z: 3.8, icon: "🚶", tab: "gym", machineId: "elliptical" }, { id: "gym-rower", label: "Rowing machine", x: 5.6, z: 3.8, icon: "🚣", tab: "gym", machineId: "rower" },
      { id: "gym-chest", label: "Chest press", x: -5.6, z: -1.2, icon: "💪", tab: "gym", machineId: "chest-press" }, { id: "gym-leg", label: "Leg press", x: -1.8, z: -1.2, icon: "🦵", tab: "gym", machineId: "leg-press" }, { id: "gym-cable", label: "Cable station", x: 1.8, z: -1.2, icon: "🏋️", tab: "gym", machineId: "cable" }, { id: "gym-stretch", label: "Stretch mat", x: 5.6, z: -1.2, icon: "🧘", tab: "gym", machineId: "stretch" }
    ] },
    { id: "restaurant", name: "Shanghai Family Restaurant", x: 293, z: 65, layer: 13, wall: "#f1dfcf", trim: "#a94f38", floor: "#c99b68", width: 18, depth: 18, height: 5.4, outside: [48, 7.8], doorWidth: 3.2, stations: [{ id: "restaurant-menu", label: "Sit & Order · Breakfast Lunch Dinner", x: 0, z: -1.4, icon: "🍜", tab: "restaurant" }] },
    { id: "math-house", name: "Chinese Math House", x: 312, z: 65, layer: 14, wall: "#f0e8cf", trim: "#967444", floor: "#c8b28d", width: 18, depth: 18, height: 5.4, outside: [48, 10.2], doorWidth: 3.2, stations: [{ id: "math-lesson", label: "Teacher Wang · Chinese Math", x: 0, z: -2.5, icon: "数", tab: "math" }] },
    { id: "coffee-house", name: "Shanghai Coffee Lab", x: 331, z: 65, layer: 15, wall: "#e5eadb", trim: "#75805d", floor: "#c9b493", width: 18, depth: 18, height: 5.4, outside: [48, 28.2], doorWidth: 3.2, stations: [{ id: "coffee-house-menu", label: "Sit & Order · Coffee and Tea", x: 0, z: -1.4, icon: "☕", tab: "coffeehouse" }] },
    { id: "classroom", name: "Worldmates School", x: 65, z: 65, layer: 1, wall: "#ead8b7", trim: "#a95f4d", floor: "#cba77a", width: 22, depth: 22, height: 6.5, outside: [-19, -5.2], doorWidth: 3.6, stations: [{ id: "class-desk", label: "Chinese Classroom · Teacher Lin", x: 0, z: 0, icon: "学", tab: "classroom" }, { id: "class-food-quest", label: "Daily food quest board", x: -3.2, z: 4, icon: "🥟", tab: "foodquest" }, { id: "class-board", label: "HSK 1 board", x: 3.2, z: 4, icon: "书", tab: "hsk" }] },
    { id: "library", name: "Campus Library", x: 84, z: 65, layer: 2, wall: "#dae7df", trim: "#527b68", floor: "#c9b493", outside: [-18, 10.4], doorWidth: 3.2, stations: [{ id: "library-table", label: "Reading table", x: 0, z: 0, icon: "书", tab: "words" }, { id: "library-shelf", label: "HSK study shelf", x: -3.8, z: 3.2, icon: "学", tab: "hsk" }] },
    { id: "home", name: "Student House", x: 103, z: 65, layer: 3, wall: "#f0dfd3", trim: "#b96f62", floor: "#bd966c", outside: [-34, 10.4], doorWidth: 3.2, stations: [{ id: "homework-desk", label: "Homework desk", x: 0, z: 0, icon: "文", tab: "lesson" }, { id: "home-books", label: "Family bookcase", x: 3.5, z: 3.4, icon: "书", tab: "words" }] },
    { id: "teahouse", name: "School Tea House", x: 122, z: 65, layer: 4, wall: "#f4ede2", trim: "#406354", floor: "#b58d63", width: 14, depth: 16, height: 5, outside: [17, -8.3], doorWidth: 3.2, stations: [{ id: "mei-corner", label: "NPC Conversation Quests", x: 0, z: 1.5, icon: "梅", tab: "npcquests" }, { id: "mei-chat", label: "Mei’s tea table", x: 3.4, z: 2.2, icon: "茶", tab: "talk" }, { id: "tea-reading", label: "Tea & reading", x: -3.5, z: 2.2, icon: "书", tab: "words" }] },
    { id: "food", name: "Shanghai Food Street", x: 141, z: 65, layer: 5, wall: "#f2dfc4", trim: "#a94f38", floor: "#c99b68", width: 14, depth: 16, height: 5, outside: [32, -8.2], doorWidth: 3.2, stations: [{ id: "food-order", label: "Order with Lin", x: 0, z: 0, icon: "面", tab: "order" }, { id: "food-timer", label: "Timed Food Street Challenge", x: -3.3, z: 3.6, icon: "计", tab: "timedfood" }, { id: "food-table", label: "Weekly word book", x: 3.2, z: 3.6, icon: "饺", tab: "words" }] },
    { id: "dumpling", name: "Dumpling & Tea", x: 160, z: 65, layer: 6, wall: "#f1d7d7", trim: "#a94f38", floor: "#c99b68", width: 14, depth: 16, height: 5, outside: [32, -4.2], doorWidth: 3.2, stations: [{ id: "dumpling-menu", label: "Dumpling menu", x: 0, z: 0, icon: "饺", tab: "lesson" }, { id: "dumpling-table", label: "Tea table", x: 3.2, z: 3.6, icon: "茶", tab: "talk" }] },
    { id: "cafe", name: "Shanghai Coffee House", x: 179, z: 65, layer: 7, wall: "#f8f5ee", trim: "#1e3b2e", floor: "#4f3422", width: 16, depth: 16, height: 5.2, outside: [32, 16.7], doorWidth: 3.4, stations: [{ id: "coffee-menu", label: "Order Coffee & Learn Chinese · Barista Xiao Chen", x: 1.2, z: 1.8, icon: "☕", tab: "shanghaicafe" }, { id: "coffee-reading", label: "Bistro Café Menu & Chinese Phrases", x: -4.2, z: -1.4, icon: "🥐", tab: "shanghaicafe" }] },
    { id: "museum", name: "World Culture Museum", x: 198, z: 65, layer: 8, wall: "#e2e5ef", trim: "#647b9a", floor: "#c6b89f", width: 16, depth: 18, height: 5.4, outside: [-34, -8.3], doorWidth: 3.2, stations: [{ id: "museum-cards", label: "Culture gallery", x: -3.5, z: 1.5, icon: "文", tab: "culture" }, { id: "museum-words", label: "Travel word archive", x: 3.5, z: 1.5, icon: "书", tab: "words" }] },
    { id: "studio", name: "Art & Music Studio", x: 217, z: 65, layer: 9, wall: "#f0dfe6", trim: "#a65d7b", floor: "#c9ad91", width: 16, depth: 18, height: 5.4, outside: [17, 24.7], doorWidth: 3.2, stations: [{ id: "studio-circle", label: "Creative study circle", x: -3.5, z: 1.5, icon: "艺", tab: "circle" }, { id: "studio-lesson", label: "Art & music words", x: 3.5, z: 1.5, icon: "音", tab: "lesson" }] },
    { id: "garden", name: "Riverside Garden Pavilion", x: 236, z: 65, layer: 10, wall: "#dcebdc", trim: "#5c8763", floor: "#c2a984", width: 16, depth: 18, height: 5.4, outside: [-34, 24.7], doorWidth: 3.2, stations: [{ id: "garden-words", label: "Garden word book", x: -3.5, z: 1.5, icon: "书", tab: "words" }, { id: "garden-circle", label: "Quiet practice circle", x: 3.5, z: 1.5, icon: "园", tab: "circle" }] },
    { id: "apartment", name: "Shanghai Sky Apartment · Unit 808", x: 350, z: 65, layer: 16, wall: "#f4ede2", trim: "#4a6b82", floor: "#cbb493", width: 20, depth: 20, height: 6.0, outside: [-12, -32.0], doorWidth: 3.4, stations: [
      { id: "apt-lease", label: "Apartment Residency & Keycard", x: 0, z: -2.5, icon: "🏢", tab: "apartment" },
      { id: "apt-sofa", label: "Riverview Velvet Sofa", x: -4.5, z: 2.0, icon: "🛋️", tab: "apartment" },
      { id: "apt-balcony", label: "Skyline River Balcony", x: 4.5, z: 2.0, icon: "🌇", tab: "apartment" }
    ] },
    { id: "milktea", name: "HeyTea Boba Shop · 喜茶", x: 369, z: 65, layer: 17, wall: "#f6ede8", trim: "#c96f8a", floor: "#d1bba4", width: 18, depth: 18, height: 5.4, outside: [32, 32.8], doorWidth: 3.2, stations: [
      { id: "boba-bar", label: "HeyTea Boba Barista Workbench", x: 0, z: -1.6, icon: "🧋", tab: "boba" },
      { id: "boba-seats", label: "Boba Lounge Seating", x: 3.8, z: 2.2, icon: "🍵", tab: "boba" }
    ] },
    { id: "mall", name: "Shanghai Times Mall · 时代商厦", x: 388, z: 65, layer: 18, wall: "#e6eef5", trim: "#3c648d", floor: "#c2cfd9", width: 22, depth: 22, height: 6.2, outside: [-48, -13.8], doorWidth: 3.6, stations: [
      { id: "mall-wheel", label: "Lucky Shanghai Wheel", x: -4.2, z: 0, icon: "🎰", tab: "mall" },
      { id: "mall-store", label: "24h Convenience Store & Snacks", x: 4.2, z: 0, icon: "🏪", tab: "mall" }
    ] },
    { id: "garden-hall", name: "Garden Hall · 雅园学堂", x: 407, z: 65, layer: 19, wall: "#f2ece1", trim: "#3c6b53", floor: "#b99c74", width: 16, depth: 16, height: 5.4, outside: [17, 10.4], doorWidth: 3.2, stations: [
      { id: "garden-hall-circle", label: "Study Circle & Chinese Conversation", x: 0, z: -1.2, icon: "🌿", tab: "circle" },
      { id: "garden-hall-quests", label: "Classmate Dialogue Quests", x: 3.8, z: 2.2, icon: "💬", tab: "npcquests" }
    ] },
    { id: "tourist-center", name: "Shanghai Tourist Center · 游客中心", x: 426, z: 65, layer: 20, wall: "#edf3f8", trim: "#2563eb", floor: "#cfd8e3", width: 16, depth: 16, height: 5.4, outside: [-30, -17.3], doorWidth: 3.4, stations: [
      { id: "tourist-passport", label: "Shanghai Discovery Passport & Stamps", x: 0, z: 1.6, icon: "🧭", tab: "passport" },
      { id: "tourist-culture", label: "Culture Street Stories & Quiz", x: -4.2, z: 1.6, icon: "🌏", tab: "culture" }
    ] },
    { id: "wukang-cafe", name: "Wukang Bakery & Café · 武康路烘焙咖啡馆", x: 445, z: 65, layer: 21, wall: "#fdf6ec", trim: "#8c3b2b", floor: "#754c32", width: 16, depth: 16, height: 5.2, outside: [-25.5, 7.6], doorWidth: 3.2, stations: [
      { id: "wukang-counter", label: "Order Pastries & Coffee with Baker Amy · 点单学中文", x: 0.5, z: 1.8, icon: "🥐", tab: "wukangbakery" },
      { id: "wukang-bistro", label: "Practice Shanghai Café Mandarin", x: -4.0, z: -1.4, icon: "☕", tab: "wukangbakery" }
    ] },
    { id: "night-market", name: "Shanghai Night Market · 城隍庙夜市小吃", x: 464, z: 65, layer: 22, wall: "#f5e6d8", trim: "#b91c1c", floor: "#59483b", width: 16, depth: 16, height: 5.4, outside: [17, -27.5], doorWidth: 3.4, stations: [
      { id: "nm-vendor", label: "Bargain & Order Street Food with Uncle Zhang · 砍价点菜", x: 0, z: 1.8, icon: "🏮", tab: "market" },
      { id: "nm-table", label: "Shanghai Night Food Mandarin Chat", x: -3.6, z: -1.6, icon: "🥟", tab: "market" }
    ] },
    { id: "nightclub", name: "Shanghai Neon Club & Bar · 外滩电音酒吧", x: 486, z: 65, layer: 23, wall: "#110d1e", trim: "#ff2a6d", floor: "#151224", width: 22, depth: 22, height: 6.2, outside: [-48, 9.6], doorWidth: 3.6, stations: [
      { id: "club-dj-deck", label: "DJ Music Console & Song Picker · 点歌台", x: 0, z: 4.2, icon: "🎧", tab: "clubbar" },
      { id: "club-cocktail-bar", label: "Neon Cocktail Bar · Order Drinks in Mandarin", x: 4.5, z: 0.5, icon: "🍸", tab: "clubbar" }
    ] },
    { id: "study-loft", name: "Cozy Study Loft · 沉浸式自习室", x: 516, z: 65, layer: 24, wall: "#9b9585", trim: "#5a4636", floor: "#8a6038", width: 18, depth: 16, height: 5.4, outside: [-10.5, -6.8], doorWidth: 3.4, customShell: true, stations: [
      { id: "loft-hsk-desk", label: "HSK 1 Study & Flashcards · 自习桌", x: -4.2, z: -1.6, icon: "📖", tab: "hsk" },
      { id: "loft-word-book", label: "Mandarin Word Book · 单词本", x: 4.8, z: 4.2, icon: "✍️", tab: "words" }
    ] },
    { id: "future-hub", name: "Future Social Hub · 未来圆形广场", x: 568, z: 65, layer: 25, wall: "#e2e8f0", trim: "#00e5ff", floor: "#e2e8f0", width: 40, depth: 40, height: 18, outside: [0, -14.2], doorWidth: 4.0, openAir: true, circularRadius: 11.9, stations: [
      { id: "hub-circle", label: "Global Study Circle · 国际交流圈", x: 6.8, z: 7.2, icon: "🌐", tab: "circle" }
    ] },
  ];
  const roomMarkers = [];
  const serviceAgents = [];
  const clubAnimState = { danceTiles: [], eqBars: [], discoBall: null, djNpc: null, dancers: [], spotLights: [] };
  let studyLoftAnim = null;
  let futureHubAnim = null;
  const rooms = new Map();
  function roomBox(group, x, y, z, sx, sy, sz, material) {
    const mesh = new THREE.Mesh(boxGeo, material); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    const bottom = y - sy / 2, top = y + sy / 2;
    if (bottom < 1.85 && top > 0.2 && sx > 0.18 && sz > 0.18) {
      (group.userData.walkBlockers ||= []).push({ x, z, halfX: sx / 2 + 0.28, halfZ: sz / 2 + 0.28 });
    }
    return mesh;
  }
  function addRoomLabel(group, text, x, y, z, color = "#395045", width = 3.5, height = 0.88) {
    const labelCanvas = document.createElement("canvas"); labelCanvas.width = 1024; labelCanvas.height = 192;
    const context = labelCanvas.getContext("2d"); context.fillStyle = "#fffaf0"; context.beginPath(); context.roundRect(10, 12, 1004, 168, 24); context.fill(); context.strokeStyle = "#c6a96d"; context.lineWidth = 8; context.stroke();
    context.fillStyle = color; context.font = 'bold 74px "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif'; context.textAlign = "center"; context.textBaseline = "middle";
    while (context.measureText(text).width > 940 && parseInt(context.font, 10) > 30) context.font = `bold ${parseInt(context.font, 10) - 4}px "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif`;
    context.fillText(text, 512, 98);
    const texture = new THREE.CanvasTexture(labelCanvas); texture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })); sign.position.set(x, y, z); if (z > 3) sign.rotation.y = Math.PI; group.add(sign);
  }
  function buildRoom(config) {
    const group = new THREE.Group(); group.position.set(config.x, 0, config.z); group.userData.walkBlockers = []; scene.add(group);
    const wall = mat(config.wall), trim = mat(config.trim), floor = mat(config.floor), ceiling = mat("#f6f0e5"), board = mat("#38564c");
    const wood = materials.wood, gold = materials.gold;
    const roomWidth = config.width || 12, roomDepth = config.depth || 14, roomHeight = config.height || 4.5;
    if (!config.customShell && !config.openAir) {
      roomBox(group, 0, -0.12, 0, roomWidth, 0.24, roomDepth, floor);
      // Solid interior exit door sealing the doorway so players never see empty galaxy void outside
      const doorWidth = 3.4, frontWallSpan = roomWidth / 2 - doorWidth / 2, frontWallX = doorWidth / 2 + frontWallSpan / 2;
      const doorH = Math.max(2.6, roomHeight - 1.5);
      roomBox(group, -frontWallX, roomHeight / 2, -roomDepth / 2, frontWallSpan, roomHeight, 0.25, wall);
      roomBox(group, frontWallX, roomHeight / 2, -roomDepth / 2, frontWallSpan, roomHeight, 0.25, wall);
      roomBox(group, 0, roomHeight - (roomHeight - doorH) / 2, -roomDepth / 2, doorWidth, roomHeight - doorH, 0.25, wall);
      // Closed double-leaf interior door panel + frame + handles (walk up to exit cleanly!)
      roomBox(group, -doorWidth * 0.25, doorH / 2, -roomDepth / 2 - 0.04, doorWidth * 0.49, doorH, 0.14, wood);
      roomBox(group, doorWidth * 0.25, doorH / 2, -roomDepth / 2 - 0.04, doorWidth * 0.49, doorH, 0.14, wood);
      roomBox(group, 0, doorH / 2, -roomDepth / 2 + 0.05, 0.08, doorH, 0.08, trim);
      roomBox(group, -0.22, 1.15, -roomDepth / 2 + 0.07, 0.08, 0.28, 0.08, gold);
      roomBox(group, 0.22, 1.15, -roomDepth / 2 + 0.07, 0.08, 0.28, 0.08, gold);
      roomBox(group, -doorWidth / 2, doorH / 2, -roomDepth / 2 + 0.06, 0.16, doorH + 0.12, 0.18, trim);
      roomBox(group, doorWidth / 2, doorH / 2, -roomDepth / 2 + 0.06, 0.16, doorH + 0.12, 0.18, trim);
      roomBox(group, 0, doorH + 0.06, -roomDepth / 2 + 0.06, doorWidth + 0.32, 0.16, 0.18, trim);
      addRoomLabel(group, "出口 · EXIT", 0, doorH + 0.48, -roomDepth / 2 + 0.18, "#166534", 2.2, 0.42);
      roomBox(group, 0, roomHeight / 2, roomDepth / 2, roomWidth, roomHeight, 0.25, wall); roomBox(group, -roomWidth / 2, roomHeight / 2, 0, 0.25, roomHeight, roomDepth, wall); roomBox(group, roomWidth / 2, roomHeight / 2, 0, 0.25, roomHeight, roomDepth, wall);
      roomBox(group, 0, roomHeight + 0.05, 0, roomWidth, 0.2, roomDepth, ceiling);
      roomBox(group, 0, 0.08, -roomDepth / 2 + 0.2, 3.8, 0.12, 0.7, trim);
      addRoomLabel(group, config.name, 0, 3.75, 6.72, config.trim);
      // Decorative window panels, wood trim and a warm ceiling lantern.
      for (const x of [-roomWidth * 0.35, roomWidth * 0.35]) { roomBox(group, x, 2.65, roomDepth / 2 - 0.2, 1.7, 1.4, 0.06, mat("#a9d2d4")); roomBox(group, x, 2.65, roomDepth / 2 - 0.28, 1.9, 0.09, 0.12, trim); }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffe2a1" })); lamp.position.set(0, 4.25, 0); group.add(lamp);
      const light = new THREE.PointLight("#fff0ca", config.id === "classroom" ? 35 : 18, config.id === "classroom" ? 30 : 18, 2); light.position.set(0, Math.min(roomHeight - 0.4, 4.8), 0); group.add(light);
    }

    const sitSpots = [];
    if (config.id === "classroom") {
      const boardZ = roomDepth / 2 - 2.0;
      // Give the lesson area a large, framed board that reads clearly from
      // across the room instead of blending into the back wall.
      roomBox(group, 0, 2.55, boardZ, 10.2, 2.05, 0.2, wood);
      roomBox(group, 0, 2.55, boardZ - 0.13, 9.75, 1.68, 0.16, board);
      roomBox(group, 0, 1.68, boardZ - 0.14, 9.55, 0.08, 0.12, gold);
      addRoomLabel(group, "CHINESE CLASS  •  HSK 1  •  你好!", 0, 3.02, boardZ - 0.23, "#fff5d8", 8.7, 0.78);
      // Chalk marks and the teacher's ledge make the board look like a place
      // to learn instead of a blank green panel.
      roomBox(group, -3.0, 2.25, boardZ - 0.24, 1.25, 0.04, 0.025, mat("#f5edcf"), false);
      roomBox(group, -1.0, 2.25, boardZ - 0.24, 0.75, 0.04, 0.025, mat("#f5edcf"), false);
      roomBox(group, 1.3, 2.25, boardZ - 0.24, 1.4, 0.04, 0.025, mat("#f5edcf"), false);
      for (const z of [-3.5, 0.5, 4.5]) for (const x of [-4.0, 0, 4.0]) {
        // Keep the center entrance aisle completely clear so the avatar enters cleanly
        if (z === -3.5 && x === 0) continue;
        roomBox(group, x, 0.92, z, 1.8, 0.18, 1.0, wood);
        for (const dx of [-0.72, 0.72]) for (const dz of [-0.36, 0.36]) roomBox(group, x + dx, 0.47, z + dz, 0.12, 0.85, 0.12, trim);
        // Center the chair behind its own desk; the seat faces the blackboard.
        const chairX = x;
        roomBox(group, chairX, 0.48, z - 1.42, 0.78, 0.14, 0.72, trim); roomBox(group, chairX, 0.88, z - 1.78, 0.78, 0.8, 0.12, wood);
        for (const dx of [-0.28, 0.28]) for (const dz of [-0.25, 0.25]) roomBox(group, chairX + dx, 0.23, z - 1.42 + dz, 0.09, 0.44, 0.09, trim);
        roomBox(group, x - 0.48, 1.08, z - 0.03, 0.3, 0.06, 0.48, gold);
        sitSpots.push({ x: chairX, z: z - 1.42, yaw: 0 });
      }
    } else if (config.id === "library") {
      for (const x of [-4.5, 4.5]) {
        roomBox(group, x, 1.7, 2.6, 1.5, 3.2, 0.7, wood);
        for (let shelf = 0; shelf < 4; shelf++) {
          roomBox(group, x, 0.5 + shelf * 0.8, 2.2, 1.5, 0.11, 0.9, trim);
          for (let book = 0; book < 5; book++) roomBox(group, x - 0.52 + book * 0.25, 0.82 + shelf * 0.8, 2.36, 0.17, 0.48 + (book % 2) * 0.12, 0.36, mat(["#bd705b", "#648b71", "#dcbb73", "#6987a2", "#a27e9e"][book]));
        }
      }
      roomBox(group, 0, 0.9, 0, 3.6, 0.18, 1.5, wood);
      for (const x of [-1.5, 1.5]) { roomBox(group, x, 0.45, 0, 0.14, 0.85, 0.14, trim); roomBox(group, x, 0.45, -1.1, 0.14, 0.85, 0.14, trim); }
      for (const [cx, cz, cyaw] of [[-1.1, -1.5, 0], [1.1, -1.5, 0], [-1.1, 1.5, Math.PI], [1.1, 1.5, Math.PI]]) {
        roomBox(group, cx, 0.48, cz, 0.72, 0.12, 0.68, trim);
        roomBox(group, cx, 0.86, cz + (cz < 0 ? -0.32 : 0.32), 0.72, 0.72, 0.1, wood);
        sitSpots.push({ x: cx, z: cz, y: 0.08, yaw: cyaw, label: "Library Reading Chair" });
      }
      roomBox(group, 0, 1.03, 5.95, 4.2, 1.0, 0.14, board); addRoomLabel(group, "Reading Room · 静静看书", 0, 1.1, 5.84, "#fff5d8");
    } else if (config.id === "home") {
      roomBox(group, -3.2, 0.75, 2.6, 3.5, 0.24, 1.4, trim); roomBox(group, -3.2, 1.3, 3.1, 3.5, 0.95, 0.45, wall);
      sitSpots.push({ x: -3.2, z: 2.35, y: 0.14, yaw: Math.PI, label: "Student Sofa" });
      roomBox(group, 3.0, 0.65, 3.2, 2.0, 0.28, 3.2, mat("#e8d5c1"));
      roomBox(group, 3.0, 1.0, 4.2, 2.0, 0.55, 0.3, mat("#faf2e3")); roomBox(group, 3.0, 0.48, 3.2, 0.12, 0.85, 0.12, wood);
      roomBox(group, 0, 0.92, -1.7, 2.2, 0.18, 1.1, wood); roomBox(group, 0, 0.46, -1.7, 0.12, 0.82, 0.12, trim);
      roomBox(group, 0, 0.48, -2.85, 0.74, 0.12, 0.72, trim); roomBox(group, 0, 0.88, -3.18, 0.74, 0.74, 0.1, wood);
      sitSpots.push({ x: 0, z: -2.85, y: 0.08, yaw: 0, label: "Study Desk Chair" });
      roomBox(group, 0.82, 1.15, -1.65, 0.32, 0.22, 0.32, gold); roomBox(group, -0.65, 1.11, -1.7, 0.42, 0.16, 0.34, mat("#b5d6c0"));
      roomBox(group, -4.5, 1.55, -3.8, 1.3, 2.8, 0.6, wood);
      for (let i = 0; i < 4; i++) roomBox(group, -4.5 + (i - 1.5) * 0.22, 0.75 + (i % 2) * 0.72, -3.43, 0.16, 0.58, 0.25, mat(["#bd705b", "#648b71", "#dcbb73", "#6987a2"][i]));
      addRoomLabel(group, "My Study Corner · 我的书桌", 0, 1.55, -2.55, "#fff5d8");
    } else if (config.id === "teahouse") {
      // Traditional Shanghai Concession Tea House (老上海清心茶室)
      const rosewood = mat("#3d2218");
      const celadon = mat("#8fae9b");
      const silkMat = mat("#d45d4e");

      // Back Wall Calligraphy Scroll & Lantern
      roomBox(group, 0, 2.65, 5.85, 4.2, 2.2, 0.08, mat("#e8dbc5"));
      roomBox(group, 0, 3.78, 5.8, 4.4, 0.12, 0.12, rosewood);
      roomBox(group, 0, 1.52, 5.8, 4.4, 0.12, 0.12, rosewood);
      addRoomLabel(group, "茶道 · 宁静致远 · CHINESE TEA CEREMONY", 0, 2.65, 5.75, "#30241b", 4.0, 0.6);

      // Center Rosewood Gongfu Tea Table (x = 0, z = 0.5)
      roomBox(group, 0, 0.88, 0.5, 3.8, 0.16, 1.8, rosewood);
      for (const dx of [-1.6, 1.6]) for (const dz of [-0.65, 0.65]) {
        roomBox(group, dx, 0.44, 0.5 + dz, 0.14, 0.78, 0.14, rosewood);
      }
      // Bamboo Tea Tray (茶盘)
      roomBox(group, 0, 0.99, 0.5, 2.0, 0.05, 1.1, mat("#bfa16f"));
      // Yixing Zisha Teapot (紫砂壶)
      const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat("#633423"));
      teapot.position.set(-0.25, 1.14, 0.5); teapot.scale.set(1.1, 0.85, 1.1); group.add(teapot);
      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), mat("#633423"));
      spout.position.set(-0.45, 1.18, 0.5); spout.rotation.z = Math.PI / 3; group.add(spout);
      // 4 Celadon Tea Cups (青瓷茶盏)
      for (let c = 0; c < 4; c++) {
        const cupMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.08, 10), celadon);
        cupMesh.position.set(0.15 + (c % 2) * 0.25, 1.05, 0.38 + Math.floor(c / 2) * 0.25); group.add(cupMesh);
      }

      // 4 Round Porcelain Tea Stools with Silk Cushions
      const stoolCoords = [[-2.4, 0.5, Math.PI / 2], [2.4, 0.5, -Math.PI / 2], [0, -0.9, 0], [0, 1.9, Math.PI]];
      for (const [sx, sz, syaw] of stoolCoords) {
        const sBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.46, 12), materials.white);
        sBody.position.set(sx, 0.23, sz); group.add(sBody);
        const sCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), silkMat);
        sCushion.position.set(sx, 0.5, sz); group.add(sCushion);
        sitSpots.push({ x: sx, z: sz, yaw: syaw });
      }

      // Side Tea Cabinet & Pu-erh Tea Cakes (x = -4.5, z = 3.5)
      roomBox(group, -4.5, 1.5, 3.5, 1.4, 3.0, 2.2, rosewood);
      for (let shelf = 0; shelf < 3; shelf++) {
        const teaCake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14), mat("#2e1c12"));
        teaCake.position.set(-4.5, 0.85 + shelf * 0.9, 3.5); teaCake.rotation.x = 0.3; group.add(teaCake);
      }
      addRoomLabel(group, "名茶陈列 · FINE TEAS", -4.5, 3.15, 2.3, "#fff5d8", 2.2, 0.5);

      // Potted Miniature Bonsai at right (x = 4.5, z = 3.5)
      roomBox(group, 4.5, 0.55, 3.5, 1.2, 1.1, 1.2, rosewood);
      const bPot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.5), celadon);
      bPot.position.set(4.5, 1.2, 3.5); group.add(bPot);
      const bTree = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 7), mat("#2a5235"));
      bTree.position.set(4.5, 1.55, 3.5); bTree.scale.set(1.4, 0.7, 1.1); group.add(bTree);
    } else if (config.id === "cafe") {
      // Authentic Shanghai Boutique Café (上海精品特调咖啡馆)
      const emerald = mat("#1b382b");
      const marble = mat("#faf7f2");
      const chrome = materials.citySteel;
      const leather = mat("#8d4d29");
      const velvet = mat("#194030");
      const pastry = mat("#e5a550");
      const darkBean = mat("#261710");

      // Warm ambient café glow
      const cafeGlow = new THREE.PointLight("#ffe8bd", 28, 18, 1.8);
      cafeGlow.position.set(0, 3.8, 2.5);
      cafeGlow.layers.set(config.layer);
      group.add(cafeGlow);

      // Back Accent Wall: French Concession dark emerald wainscoting & gold picture rail
      roomBox(group, 0, 1.8, 7.82, 15.6, 3.6, 0.12, emerald);
      roomBox(group, 0, 3.64, 7.76, 15.6, 0.08, 0.08, gold);

      // Backlit Artisan Coffee Chalkboard Menu
      roomBox(group, 0, 3.25, 7.7, 8.6, 1.85, 0.1, wood);
      roomBox(group, 0, 3.25, 7.62, 8.3, 1.6, 0.06, mat("#141a18"));
      addRoomLabel(group, "SHANGHAI SPECIALTY COFFEE · 上海精品特调咖啡", 0, 3.65, 7.55, "#f3dfba", 7.8, 0.65);
      addRoomLabel(group, "☕ 脏咖啡 Dirty · 开心果拿铁 Pistachio · 桂花冷萃 Osmanthus · 蝴蝶酥", 0, 2.85, 7.55, "#ffffff", 7.8, 0.48);

      // L-Shaped Artisan Espresso Bar & Pastry Counter
      roomBox(group, 1.6, 0.52, 4.4, 7.2, 1.04, 1.4, wood);
      roomBox(group, 1.6, 1.06, 4.4, 7.5, 0.1, 1.55, marble);
      roomBox(group, 1.6, 1.05, 3.6, 7.52, 0.05, 0.06, gold);

      // Side return counter for pour-over pickup (x = 5.2, z = 2.6)
      roomBox(group, 5.2, 0.52, 2.6, 1.4, 1.04, 2.4, wood);
      roomBox(group, 5.2, 1.06, 2.6, 1.55, 0.1, 2.5, marble);

      // Commercial Dual-Group Chrome Espresso Machine (x = 2.0, z = 4.4)
      roomBox(group, 2.0, 1.38, 4.4, 1.8, 0.55, 0.9, chrome);
      roomBox(group, 1.6, 1.2, 3.92, 0.2, 0.14, 0.32, gold);
      roomBox(group, 2.4, 1.2, 3.92, 0.2, 0.14, 0.32, gold);
      const wandL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.35, 8), chrome);
      wandL.position.set(1.05, 1.22, 3.98); wandL.rotation.z = -0.3; group.add(wandL);
      const wandR = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.35, 8), chrome);
      wandR.position.set(2.95, 1.22, 3.98); wandR.rotation.z = 0.3; group.add(wandR);
      for (const cx of [1.35, 1.75, 2.25, 2.65]) {
        const miniCup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 10), materials.white);
        miniCup.position.set(cx, 1.7, 4.4); group.add(miniCup);
      }

      // 2 Commercial Coffee Grinders (x = 3.6 and x = 4.3, z = 4.4)
      for (const gx of [3.6, 4.3]) {
        const grinderBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 12), chrome);
        grinderBase.position.set(gx, 1.38, 4.4); group.add(grinderBase);
        const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.35, 12), mat("#dbe6eb", 0.45));
        hopper.position.set(gx, 1.82, 4.4); group.add(hopper);
        const beans = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.28, 10), darkBean);
        beans.position.set(gx, 1.78, 4.4); group.add(beans);
      }

      // Pour-over station at side counter (x = 5.2, z = 2.4)
      const pourStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), gold);
      pourStand.position.set(5.2, 1.3, 2.4); group.add(pourStand);
      const v60 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 10), materials.white);
      v60.position.set(5.2, 1.45, 2.4); v60.rotation.x = Math.PI; group.add(v60);
      const decanter = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.22, 10), mat("#dbe6eb", 0.35));
      decanter.position.set(5.2, 1.22, 2.4); group.add(decanter);

      // Illuminated Glass Pastry Showcase (x = -0.7, z = 4.4)
      roomBox(group, -0.7, 1.38, 4.4, 2.3, 0.54, 0.9, mat("#c8e3e6", 0.3));
      roomBox(group, -0.7, 1.15, 4.4, 2.1, 0.04, 0.8, gold);
      for (let i = 0; i < 3; i++) {
        const tart = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.07, 10), pastry);
        tart.position.set(-1.4 + i * 0.32, 1.22, 4.25); group.add(tart);
        const croissant = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.045, 8, 12, Math.PI), pastry);
        croissant.position.set(-0.3 + i * 0.32, 1.22, 4.25); croissant.rotation.x = -Math.PI / 2; group.add(croissant);
      }
      const butterFly = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.16), pastry);
      butterFly.position.set(0.2, 1.22, 4.5); group.add(butterFly);

      // Takeaway Coffee Cups Stack (x = 0.8, z = 4.4)
      for (let s = 0; s < 2; s++) {
        const cupStack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.42, 12), materials.white);
        cupStack.position.set(0.7 + s * 0.24, 1.32, 4.4); group.add(cupStack);
        const cupSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.092, 0.16, 12), emerald);
        cupSleeve.position.set(0.7 + s * 0.24, 1.3, 4.4); group.add(cupSleeve);
      }

      // Barista NPC ("Xiao Chen · 咖啡师小陈") behind counter
      const baristaGroup = new THREE.Group();
      baristaGroup.position.set(2.2, 0, 5.6);
      group.add(baristaGroup);
      const baristaBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.76, 4, 8), mat("#2c3e50"));
      baristaBody.position.y = 1.25; baristaGroup.add(baristaBody);
      const baristaApron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.14), emerald);
      baristaApron.position.set(0, 1.15, -0.22); baristaGroup.add(baristaApron);
      const baristaHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat("#f0c9a7"));
      baristaHead.position.y = 2.02; baristaGroup.add(baristaHead);
      const baristaCap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), emerald);
      baristaCap.position.set(0, 2.24, -0.05); baristaGroup.add(baristaCap);
      const baristaTray = new THREE.Group();
      baristaTray.position.set(-0.45, 1.45, -0.35);
      baristaGroup.add(baristaTray);
      const latteCup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.16, 12), materials.white);
      baristaTray.add(latteCup);
      const latteFoam = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 12), mat("#f7edd6"));
      latteFoam.position.y = 0.08; baristaTray.add(latteFoam);
      serviceAgents.push({ roomId: config.id, name: "Barista Xiao Chen · 小陈", group: baristaGroup, tray: baristaTray, home: new THREE.Vector3(2.2, 0, 5.6), from: new THREE.Vector3(2.2, 0, 5.6), to: new THREE.Vector3(-2.6, 0, 1.6), state: "idle", progress: 0, wait: 0 });

      // Hanging Brass Dome Pendant Lamps above bar and seating
      for (const [lx, lz] of [[2.0, 4.4], [-0.7, 4.4], [-4.2, 0.5]]) {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6), materials.roofDark);
        cord.position.set(lx, 4.4, lz); group.add(cord);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold);
        dome.position.set(lx, 3.7, lz); dome.rotation.x = Math.PI; group.add(dome);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: "#ffe6a8" }));
        bulb.position.set(lx, 3.62, lz); group.add(bulb);
        const spot = new THREE.PointLight("#ffdf9e", 8, 7, 2);
        spot.position.set(lx, 3.5, lz); spot.layers.set(config.layer); group.add(spot);
      }

      // Seating Zone A: Window Bistro Corner (Left side: x = -4.2, z = 0.5)
      const bistroTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.08, 18), marble);
      bistroTableTop.position.set(-4.2, 0.92, 0.5); group.add(bistroTableTop);
      const bistroStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.82, 10), gold);
      bistroStem.position.set(-4.2, 0.48, 0.5); group.add(bistroStem);
      const bistroBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 12), gold);
      bistroBase.position.set(-4.2, 0.06, 0.5); group.add(bistroBase);
      const bCup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.12, 10), materials.white);
      bCup1.position.set(-4.4, 1.02, 0.35); group.add(bCup1);
      const bCup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.12, 10), materials.white);
      bCup2.position.set(-4.0, 1.02, 0.65); group.add(bCup2);
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 8), mat("#88bb99", 0.4));
      vase.position.set(-4.2, 1.07, 0.5); group.add(vase);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), materials.white);
      flower.position.set(-4.2, 1.22, 0.5); group.add(flower);

      // Velvet armchairs at bistro table
      roomBox(group, -5.7, 0.48, 0.5, 0.88, 0.18, 0.84, velvet);
      roomBox(group, -6.1, 0.92, 0.5, 0.22, 0.88, 0.84, velvet);
      roomBox(group, -5.7, 0.72, 0.9, 0.82, 0.42, 0.16, velvet);
      roomBox(group, -5.7, 0.72, 0.1, 0.82, 0.42, 0.16, velvet);
      sitSpots.push({ x: -5.6, z: 0.5, y: 0.08, yaw: Math.PI / 2, label: "Emerald Velvet Armchair" });

      roomBox(group, -2.7, 0.48, 0.5, 0.88, 0.18, 0.84, velvet);
      roomBox(group, -2.3, 0.92, 0.5, 0.22, 0.88, 0.84, velvet);
      roomBox(group, -2.7, 0.72, 0.9, 0.82, 0.42, 0.16, velvet);
      roomBox(group, -2.7, 0.72, 0.1, 0.82, 0.42, 0.16, velvet);
      sitSpots.push({ x: -2.8, z: 0.5, y: 0.08, yaw: -Math.PI / 2, label: "Emerald Velvet Armchair" });

      // Seating Zone B: Cognac Leather Reading Nook (Back-Left: x = -5.0, z = 5.2)
      roomBox(group, -5.0, 0.46, 5.2, 1.0, 0.2, 0.92, leather);
      roomBox(group, -5.0, 0.92, 5.65, 1.0, 0.82, 0.22, leather);
      roomBox(group, -5.5, 0.7, 5.2, 0.2, 0.42, 0.9, leather);
      roomBox(group, -4.5, 0.7, 5.2, 0.2, 0.42, 0.9, leather);
      sitSpots.push({ x: -5.0, z: 5.1, y: 0.08, yaw: Math.PI, label: "Cognac Reading Armchair" });
      const nTable = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.08, 14), wood);
      nTable.position.set(-3.7, 0.55, 5.2); group.add(nTable);
      const nLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.48, 8), gold);
      nLeg.position.set(-3.7, 0.26, 5.2); group.add(nLeg);
      const artBook = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), mat("#bd6b4a"));
      artBook.position.set(-3.7, 0.61, 5.2); group.add(artBook);

      // Barstools at counter (spaced cleanly in front of marble counter at z = 2.95)
      for (const bx of [0.2, 1.6, 3.0]) {
        const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), leather);
        stoolSeat.position.set(bx, 0.72, 2.95); group.add(stoolSeat);
        const stoolPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.68, 8), gold);
        stoolPillar.position.set(bx, 0.34, 2.95); group.add(stoolPillar);
        const stoolRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 14), gold);
        stoolRing.rotation.x = Math.PI / 2; stoolRing.position.set(bx, 0.28, 2.95); group.add(stoolRing);
        sitSpots.push({ x: bx, z: 2.95, y: 0.22, yaw: 0, label: "Espresso Barstool" });
      }

      // Vintage Shanghai Jazz Record Corner (x = -5.8, z = -2.2)
      roomBox(group, -5.8, 0.72, -2.2, 1.2, 0.65, 1.8, wood);
      const turntableBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.45), mat("#30241b"));
      turntableBase.position.set(-5.8, 1.08, -2.2); group.add(turntableBase);
      const vinyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 16), mat("#111111"));
      vinyl.position.set(-5.8, 1.13, -2.2); group.add(vinyl);
      const toneArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), gold);
      toneArm.position.set(-5.62, 1.15, -2.12); toneArm.rotation.z = 0.4; group.add(toneArm);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.38), mat("#c97a55"));
      sleeve.position.set(-5.8, 1.24, -1.5); sleeve.rotation.y = 0.15; group.add(sleeve);

      // Lush Indoor Greenery
      const planter1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.7, 12), marble);
      planter1.position.set(-6.0, 0.35, -4.5); group.add(planter1);
      for (let m = 0; m < 5; m++) {
        const leafAngle = (m / 5) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), mat(m % 2 ? "#1e5235" : "#2d6a45"));
        leaf.position.set(-6.0 + Math.cos(leafAngle) * 0.32, 0.85 + (m % 2) * 0.2, -4.5 + Math.sin(leafAngle) * 0.32);
        leaf.scale.set(1.2, 0.3, 0.8); leaf.rotation.y = leafAngle; group.add(leaf);
      }
      const planter2 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.65, 12), mat("#b37446"));
      planter2.position.set(6.2, 0.32, -1.5); group.add(planter2);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 8), wood);
      trunk.position.set(6.2, 1.1, -1.5); group.add(trunk);
      for (let f = 0; f < 4; f++) {
        const fLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), mat("#265c3b"));
        fLeaf.position.set(6.2 + (f % 2 ? 0.2 : -0.2), 1.6 + f * 0.3, -1.5 + (f > 1 ? 0.2 : -0.2));
        fLeaf.scale.set(0.9, 0.4, 0.9); group.add(fLeaf);
      }
    } else if (config.id === "museum") {
      // Three framed gallery panels and low display stands make this room
      // read as a museum rather than another copy of the tea room.
      const frame = mat("#765d48");
      const panelColors = ["#c96f58", "#6385a3", "#77a17c"];
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 4.4;
        roomBox(group, x, 2.45, 7.45, 3.25, 2.15, 0.18, frame);
        roomBox(group, x, 2.45, 7.3, 2.9, 1.8, 0.08, mat(panelColors[i]));
        roomBox(group, x, 0.82, 4.1, 2.2, 0.18, 1.2, wood);
        addRoomLabel(group, ["食物 · FOOD", "城市 · CITIES", "节日 · FESTIVALS"][i], x, 2.48, 7.22, "#fff5d8", 2.6, 0.6);
      }
      roomBox(group, 0, 0.82, -2.8, 3.6, 0.18, 1.3, wood);
      sitSpots.push({ x: 0, z: -2.8, yaw: Math.PI });
    } else if (config.id === "studio") {
      // Bright creative room: easels, colored canvases and a small keyboard.
      for (let i = 0; i < 3; i++) {
        const x = -4.8 + i * 4.8;
        const canvas = mat(["#e78d94", "#e5bd67", "#75a7ba"][i]);
        roomBox(group, x, 1.95, 5.1, 1.65, 1.9, 0.16, wood);
        roomBox(group, x, 2.02, 4.98, 1.3, 1.5, 0.08, canvas);
        roomBox(group, x - 0.65, 0.9, 5.25, 0.12, 1.7, 0.12, trim);
        roomBox(group, x + 0.65, 0.9, 5.25, 0.12, 1.7, 0.12, trim);
      }
      roomBox(group, 0, 0.95, -3.1, 4.2, 0.3, 1.4, wood);
      for (let i = 0; i < 8; i++) roomBox(group, -1.65 + i * 0.47, 1.15, -3.1, 0.32, 0.08, 0.9, i % 2 ? materials.white : materials.roofDark);
      for (const x of [-2.8, 2.8]) { roomBox(group, x, 0.52, -1.2, 0.8, 0.14, 0.8, trim); sitSpots.push({ x, z: -1.2, yaw: Math.PI }); }
    } else if (config.id === "culture-house") {
      const frame = mat("#715c45"), pictureColors = ["#e88070", "#f0bc61", "#79aa7a", "#7aa5c4", "#bd8bb4", "#df9b60"];
      for (let i = 0; i < 6; i++) {
        const x = (i % 3 - 1) * 4.7, z = i < 3 ? 5.2 : 1.7;
        roomBox(group, x, 2.45, z, 3.25, 2.45, 0.18, frame);
        roomBox(group, x, 2.45, z - 0.14, 2.95, 2.15, 0.08, mat(pictureColors[i]));
        addRoomLabel(group, ["苹果 APPLE", "香蕉 BANANA", "橙子 ORANGE", "桌子 TABLE", "椅子 CHAIR", "房子 HOUSE"][i], x, 2.48, z - 0.22, "#fff7e8", 2.8, 0.55);
      }
      roomBox(group, 0, 0.83, -3.1, 5.1, 0.18, 1.5, wood);
      for (const x of [-1.8, 0, 1.8]) { const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), mat(["#d94d43", "#edc44c", "#e88845"][Math.abs(Math.round(x / 1.8))])); fruit.position.set(x, 1.32, -3.1); group.add(fruit); }
      for (const bx of [-3.2, 3.2]) {
        roomBox(group, bx, 0.46, -1.2, 1.8, 0.14, 0.72, trim);
        sitSpots.push({ x: bx, z: -1.2, y: 0.08, yaw: 0, label: "Gallery Bench" });
      }
    } else if (config.id === "gym") {
      const steel = mat("#687d82", 0.42), pad = mat("#4f8176"), machineNames = ["Treadmill", "Exercise bike", "Elliptical", "Rowing machine", "Chest press", "Leg press", "Cable machine", "Stretch mat"];
      for (let i = 0; i < machineNames.length; i++) {
        const x = i % 4 < 2 ? -5.6 + (i % 2) * 3.8 : 1.8 + (i % 2) * 3.8, z = i < 4 ? 3.8 : -1.2;
        roomBox(group, x, 0.18, z, 1.6, 0.22, 1.3, pad);
        if (i === 0 || i === 2) { roomBox(group, x, 1.0, z, 1.2, 0.12, 2.6, steel); roomBox(group, x - 0.52, 1.25, z, 0.1, 1.5, 0.12, steel); roomBox(group, x + 0.52, 1.25, z, 0.1, 1.5, 0.12, steel); }
        else if (i === 7) roomBox(group, x, 0.16, z, 1.8, 0.12, 2.2, mat("#7a9bd0"));
        else { roomBox(group, x - 0.58, 1.2, z, 0.12, 2.1, 0.12, steel); roomBox(group, x + 0.58, 1.2, z, 0.12, 2.1, 0.12, steel); roomBox(group, x, 1.15, z, 1.1, 0.3, 0.7, pad); roomBox(group, x, 2.15, z, 1.5, 0.12, 0.12, steel); }
        addRoomLabel(group, machineNames[i], x, 2.6, z - 0.65, "#41564c", 2.6, 0.5);
      }
      roomBox(group, -5.6, 0.46, -5.0, 2.2, 0.16, 0.72, pad);
      sitSpots.push({ x: -5.6, z: -5.0, y: 0.08, yaw: 0, label: "Gym Rest Bench" });
      sitSpots.push({ x: 5.6, z: -1.2, y: 0.02, yaw: Math.PI, label: "Stretch Mat" });
    } else if (config.id === "restaurant") {
      roomBox(group, 0, 2.55, 7.45, 7.2, 1.65, 0.2, board);
      addRoomLabel(group, "上海家常菜 · BREAKFAST LUNCH DINNER", 0, 3.02, 7.32, "#fff5d8", 7.2, 0.7);
      const tables = [[-4.5, 1.2], [0, 1.2], [4.5, 1.2], [-2.2, -2.6], [2.2, -2.6]];
      for (const [x, z] of tables) {
        roomBox(group, x, 0.92, z, 2.5, 0.18, 1.7, wood);
        for (const dx of [-0.88, 0.88]) for (const dz of [-0.48, 0.48]) roomBox(group, x + dx, 0.47, z + dz, 0.12, 0.85, 0.12, trim);
        const seatX = x, seatZ = z - 1.55;
        roomBox(group, seatX, 0.48, seatZ, 0.82, 0.14, 0.78, trim); roomBox(group, seatX, 0.9, seatZ - 0.34, 0.82, 0.82, 0.13, wood);
        sitSpots.push({ x: seatX, z: seatZ, yaw: 0 });
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.07, 14), mat("#fff7e9")); plate.position.set(x, 1.06, z); plate.layers.set(config.layer); group.add(plate);
      }
      const staff = new THREE.Group(); staff.position.set(6.1, 0, 3.8); group.add(staff);
      const staffBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.72, 4, 8), mat("#bd6655")); staffBody.position.y = 1.25; staff.add(staffBody);
      const staffHead = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), mat("#f0c9a7")); staffHead.position.y = 2.04; staff.add(staffHead);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.1), mat("#fff1d8")); apron.position.set(0, 1.22, 0.3); staff.add(apron);
      const tray = new THREE.Group(); tray.position.set(0.55, 1.82, 0.15); tray.visible = false; staff.add(tray);
      const trayPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 12), mat("#fff5de")); tray.add(trayPlate);
      const servedDish = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat("#e9b678")); servedDish.position.y = 0.21; tray.add(servedDish);
      serviceAgents.push({ roomId: config.id, name: "Waitress · 服务员", group: staff, tray, home: new THREE.Vector3(6.1, 0, 3.8), from: new THREE.Vector3(6.1, 0, 3.8), to: new THREE.Vector3(2.4, 0, -0.6), state: "idle", progress: 0, wait: 0 });
    } else if (config.id === "coffee-house") {
      // Modern Shanghai Specialty Coffee Lab (上海精品咖啡实验室)
      const labSteel = mat("#50626b", 0.3);
      const labWhite = mat("#f0f4f8");
      const amberGlass = mat("#d99b45", 0.4);

      // Back Menu Board
      roomBox(group, 0, 2.65, 7.7, 8.5, 1.8, 0.12, mat("#202830"));
      addRoomLabel(group, "SHANGHAI COFFEE LAB · 特调咖啡实验室", 0, 3.1, 7.58, "#64d8cb", 8.0, 0.65);
      addRoomLabel(group, "Cold Drip 冰滴 · Geisha 瑰夏手冲 · Yirgacheffe 耶加雪菲 · Nitrogen 氮气冷萃", 0, 2.35, 7.58, "#ffffff", 8.0, 0.45);

      // Minimalist Lab Bar (x = 0, z = 3.8)
      roomBox(group, 0, 0.52, 3.8, 8.4, 1.04, 1.6, labWhite);
      roomBox(group, 0, 1.06, 3.8, 8.6, 0.1, 1.75, labSteel);

      // Cold Drip Coffee Glass Towers
      for (const cx of [-2.4, 2.4]) {
        const towerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), labSteel);
        towerFrame.position.set(cx, 1.75, 3.8); group.add(towerFrame);
        const globeTop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat("#cbe6eb", 0.4));
        globeTop.position.set(cx, 2.2, 3.8); group.add(globeTop);
        const flaskBottom = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 10), amberGlass);
        flaskBottom.position.set(cx, 1.35, 3.8); group.add(flaskBottom);
      }

      // Single-Origin Coffee Bean Test Tube Racks
      for (let t = 0; t < 5; t++) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), mat("#dbe8ed", 0.35));
        tube.position.set(-0.8 + t * 0.4, 1.25, 3.8); group.add(tube);
        const tubeBeans = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6), mat("#362215"));
        tubeBeans.position.set(-0.8 + t * 0.4, 1.2, 3.8); group.add(tubeBeans);
      }

      // Minimalist Industrial Stools in front of the bar
      for (let s = 0; s < 4; s++) {
        const sx = -3.0 + s * 2.0;
        const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), labSteel);
        stoolSeat.position.set(sx, 0.68, 2.2); group.add(stoolSeat);
        const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8), mat("#222222"));
        stoolLeg.position.set(sx, 0.33, 2.2); group.add(stoolLeg);
        sitSpots.push({ x: sx, z: 2.2, yaw: Math.PI });
      }

      // Staff Lab Barista
      const staff = new THREE.Group(); staff.position.set(0, 0, 5.2); group.add(staff);
      const staffBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.72, 4, 8), mat("#34495e")); staffBody.position.y = 1.25; staff.add(staffBody);
      const staffApron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.65, 0.12), mat("#2c3e50")); staffApron.position.set(0, 1.15, -0.2); staff.add(staffApron);
      const staffHead = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), mat("#f0c9a7")); staffHead.position.y = 2.04; staff.add(staffHead);
      const tray = new THREE.Group(); tray.position.set(0.55, 1.82, 0.15); tray.visible = false; staff.add(tray);
      const trayPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 12), mat("#fff5de")); tray.add(trayPlate);
      const servedDish = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat("#9b6847")); servedDish.position.y = 0.21; tray.add(servedDish);
      serviceAgents.push({ roomId: config.id, name: "Lab Barista · 咖啡师", group: staff, tray, home: new THREE.Vector3(0, 0, 5.2), from: new THREE.Vector3(0, 0, 5.2), to: new THREE.Vector3(0, 0, 1.2), state: "idle", progress: 0, wait: 0 });
    } else if (config.id === "math-house") {
      roomBox(group, 0, 2.55, 7.4, 9.5, 1.95, 0.2, wood);
      roomBox(group, 0, 2.55, 7.22, 9.0, 1.55, 0.08, board);
      addRoomLabel(group, "中文数学 · 1 + 1 = ?", 0, 2.7, 7.1, "#fff4dd", 8.3, 0.76);
      for (const x of [-4.4, 0, 4.4]) {
        roomBox(group, x, 0.9, 0.5, 2.0, 0.18, 1.3, wood);
        roomBox(group, x, 0.48, -0.85, 0.78, 0.14, 0.72, trim); roomBox(group, x, 0.82, -1.2, 0.78, 0.75, 0.13, wood);
        sitSpots.push({ x, z: -0.85, y: 0.08, yaw: 0, label: "Math Class Desk" });
      }
      const teacher = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.8, 4, 8), mat("#577b69")); teacher.position.set(0, 1.12, 5.55); group.add(teacher);
      const teacherHead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), mat("#e9c5a5")); teacherHead.position.set(0, 2.0, 5.55); group.add(teacherHead);
      addRoomLabel(group, "TEACHER WANG · 王老师", 0, 2.9, 5.7, "#fff4dd", 3.7, 0.5);
    } else if (config.id === "garden") {
      // A calm conservatory with planters and a central shared reading table.
      for (const x of [-5.5, 5.5]) {
        roomBox(group, x, 0.42, 3.0, 1.3, 0.72, 1.3, trim);
        for (let i = 0; i < 3; i++) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 7), mat(i % 2 ? "#6f9e70" : "#89b77a"));
          leaf.position.set(x + (i - 1) * 0.28, 1.1 + (i % 2) * 0.14, 3.0); leaf.scale.set(0.75, 1.4, 0.75); group.add(leaf);
        }
      }
      roomBox(group, 0, 0.92, -1.5, 3.8, 0.18, 1.6, wood);
      for (const x of [-1.45, 1.45]) for (const z of [-2.0, -1.0]) roomBox(group, x, 0.48, z, 0.12, 0.82, 0.12, trim);
      for (const x of [-2.7, 2.7]) { roomBox(group, x, 0.5, -1.5, 0.8, 0.14, 0.8, trim); sitSpots.push({ x, z: -1.5, yaw: Math.PI }); }
    } else if (config.id === "food" || config.id === "dumpling") {
      const isDumpling = config.id === "dumpling";
      // A traditional Shanghai street-food eatery with counter, steamer baskets, and dining tables
      roomBox(group, 0, 2.55, 5.8, 6.8, 1.8, 0.2, board);
      addRoomLabel(group, isDumpling ? "南翔小笼 · 饺子点心 · DIM SUM" : "老上海面馆 · NOODLE HOUSE", 0, 3.1, 5.66, "#fff5d8");
      // Food preparation service counter at back
      roomBox(group, 0, 0.88, 3.8, 7.2, 1.0, 1.4, wood);
      roomBox(group, 0, 1.42, 3.8, 7.4, 0.1, 1.55, mat("#e8c99b"));
      // Steamer baskets with steaming dumplings / noodles
      for (let i = 0; i < 4; i++) {
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.28, 10), mat(i % 2 ? "#d8b778" : "#f1e2c4"));
        basket.position.set(-2.4 + i * 1.6, 1.62, 3.8); group.add(basket);
      }
      addRoomLabel(group, isDumpling ? "热腾腾小笼包 • 鲜肉水饺 • 龙井茶" : "招牌葱油拌面 • 鲜肉小馄饨 • 牛肉拉面", 0, 2.35, 3.0, "#7c4637", 6.8, 0.5);

      // Two spacious shared dining tables (leaving wide central corridor open!)
      for (const tx of [-3.2, 3.2]) {
        roomBox(group, tx, 0.88, 0.2, 2.2, 0.16, 2.4, wood);
        for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) {
          roomBox(group, tx + dx, 0.44, 0.2 + dz, 0.12, 0.78, 0.12, trim);
        }
        // Bowls and chopsticks on table
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.16, 12), materials.white);
        bowl.position.set(tx, 1.04, 0.2); group.add(bowl);
        // Stools for each table
        for (const sz of [-1.3, 1.7]) {
          const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.46, 10), wood);
          stool.position.set(tx, 0.23, sz); group.add(stool);
          sitSpots.push({ x: tx, z: sz, yaw: sz < 0 ? 0 : Math.PI });
        }
      }
    } else if (config.id === "apartment") {
      // Lujiazui Skyline Penthouse · Unit 808
      roomBox(group, 0, 2.85, 9.8, 18.0, 5.2, 0.1, mat("#6aaec4", 0.1));
      const viewCanvas = document.createElement("canvas"); viewCanvas.width = 1024; viewCanvas.height = 512;
      const vctx = viewCanvas.getContext("2d");
      const vgrad = vctx.createLinearGradient(0, 0, 0, 512);
      vgrad.addColorStop(0, "#080c1a"); vgrad.addColorStop(0.5, "#141d3b"); vgrad.addColorStop(1, "#361a38");
      vctx.fillStyle = vgrad; vctx.fillRect(0, 0, 1024, 512);
      vctx.fillStyle = "#ff5588"; vctx.beginPath(); vctx.arc(320, 220, 36, 0, Math.PI * 2); vctx.fill();
      vctx.fillStyle = "#00f0ff"; vctx.fillRect(580, 80, 48, 380);
      vctx.fillStyle = "#ffb700"; vctx.fillRect(480, 140, 55, 320);
      vctx.fillStyle = "#00d4ff"; vctx.fillRect(0, 440, 1024, 72);
      const viewTex = new THREE.CanvasTexture(viewCanvas); viewTex.colorSpace = THREE.SRGBColorSpace;
      const viewMesh = new THREE.Mesh(new THREE.PlaneGeometry(17.8, 5.0), new THREE.MeshBasicMaterial({ map: viewTex }));
      viewMesh.position.set(0, 2.85, 9.7); group.add(viewMesh);

      const sofaMat = mat("#2d485e"), cushionMat = mat("#e8c582");
      roomBox(group, -4.5, 0.6, 2.0, 4.2, 0.45, 2.2, sofaMat);
      roomBox(group, -4.5, 1.1, 2.9, 4.2, 0.75, 0.45, sofaMat);
      roomBox(group, -6.2, 0.9, 2.0, 0.45, 0.55, 2.2, sofaMat);
      roomBox(group, -3.8, 0.95, 2.7, 0.8, 0.4, 0.25, cushionMat);
      roomBox(group, -5.2, 0.95, 2.7, 0.8, 0.4, 0.25, cushionMat);
      sitSpots.push({ x: -4.5, z: 2.0, yaw: 0 });

      roomBox(group, -4.5, 0.48, -0.2, 2.8, 0.12, 1.4, mat("#f2ece4"));
      roomBox(group, -4.5, 0.24, -0.2, 2.4, 0.36, 1.0, gold);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.16, 10), mat("#fff7e9"));
      cup.position.set(-4.0, 0.62, -0.2); group.add(cup);

      roomBox(group, 4.5, 0.55, -2.5, 4.2, 0.45, 4.8, mat("#403332"));
      roomBox(group, 4.5, 0.82, -2.5, 3.8, 0.35, 4.4, mat("#f7f3ee"));
      roomBox(group, 4.5, 0.95, -1.2, 3.9, 0.25, 2.8, mat("#7a9bb0"));
      roomBox(group, 3.4, 1.1, -4.2, 1.4, 0.22, 0.8, mat("#fff8ee"));
      roomBox(group, 5.6, 1.1, -4.2, 1.4, 0.22, 0.8, mat("#fff8ee"));
      roomBox(group, 4.5, 1.5, -4.8, 4.4, 1.4, 0.25, wood);

      roomBox(group, -7.5, 1.45, -4.0, 1.8, 2.9, 1.6, mat("#4d5863"));
      roomBox(group, -7.5, 1.45, -3.15, 0.12, 0.8, 0.12, mat("#cfd8dc"));
      roomBox(group, -7.5, 3.1, -4.0, 2.0, 0.08, 0.6, wood);

      roomBox(group, 4.5, 0.65, 7.5, 5.5, 1.1, 0.15, mat("#c2d5e0", 0.5));
      roomBox(group, 4.5, 1.25, 7.5, 5.7, 0.1, 0.25, gold);
      roomBox(group, 3.2, 0.48, 6.2, 1.1, 0.16, 1.2, wood);
      roomBox(group, 3.2, 0.88, 6.7, 1.1, 0.72, 0.15, mat("#577b8f"));
      sitSpots.push({ x: 3.2, z: 6.2, yaw: Math.PI });

      addRoomLabel(group, "江景天际公寓 · UNIT 808 · LUXURY PENTHOUSE", 0, 3.8, 9.6, "#f5edcf", 9.2, 0.75);
    } else if (config.id === "milktea") {
      // HeyTea Modern Boutique Tea Bar
      roomBox(group, 0, 0.95, -1.6, 10.5, 0.22, 1.8, mat("#f5eedf"));
      roomBox(group, 0, 0.48, -1.6, 10.2, 0.88, 1.6, mat("#2e3d3b"));
      roomBox(group, 0, 1.08, -1.6, 10.6, 0.06, 1.85, mat("#95a5a6", 0.2));

      for (let i = 0; i < 4; i++) {
        const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 14), mat("#b0bec5", 0.2));
        urn.position.set(-3.5 + i * 2.3, 1.65, -1.8); group.add(urn);
        const urnTap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), gold);
        urnTap.position.set(-3.5 + i * 2.3, 1.35, -1.45); urnTap.rotation.x = Math.PI / 2; group.add(urnTap);
      }
      const bobaBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.32, 16), mat("#ffffff", 0.6));
      bobaBowl.position.set(4.0, 1.25, -1.5); group.add(bobaBowl);
      const pearls = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.25, 16), mat("#211917"));
      pearls.position.set(4.0, 1.22, -1.5); group.add(pearls);

      for (let i = 0; i < 4; i++) {
        const x = -3.2 + i * 2.1, z = -0.3;
        const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.09, 14), mat("#d97762"));
        stoolTop.position.set(x, 0.68, z); group.add(stoolTop);
        const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.65, 8), mat("#2b2b2b"));
        stoolLeg.position.set(x, 0.33, z); group.add(stoolLeg);
        sitSpots.push({ x, z, yaw: Math.PI });
      }

      roomBox(group, 4.5, 0.52, 3.8, 3.6, 0.16, 2.0, mat("#d68093"));
      roomBox(group, 4.5, 0.95, 4.7, 3.6, 0.75, 0.22, mat("#c2687c"));
      roomBox(group, 4.5, 0.72, 2.2, 2.4, 0.12, 1.2, wood);
      sitSpots.push({ x: 4.5, z: 3.8, yaw: 0 });

      roomBox(group, 0, 2.8, 7.8, 9.8, 1.8, 0.15, mat("#1c2826"));
      addRoomLabel(group, "喜茶 HEYTEA · 灵感之茶 · INSPIRATION OF TEA", 0, 3.15, 7.68, "#ffdfba", 8.8, 0.7);
      addRoomLabel(group, "多肉葡萄 • 芝芝莓莓 • 波霸奶茶 • 四季春乌龙", 0, 2.35, 7.68, "#ffffff", 8.5, 0.5);
    } else if (config.id === "mall") {
      // Times Mall Central Atrium
      const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 0.6, 16), mat("#2c3e50"));
      wheelBase.position.set(-4.5, 0.3, 0); group.add(wheelBase);
      const wheelPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.2, 12), gold);
      wheelPillar.position.set(-4.5, 1.6, 0); group.add(wheelPillar);
      const wheelDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.18, 32), mat("#e74c3c"));
      wheelDisc.position.set(-4.5, 2.85, 0); wheelDisc.rotation.x = Math.PI / 2; group.add(wheelDisc);
      const sliceColors = ["#f1c40f", "#e67e22", "#e74c3c", "#9b59b6", "#3498db", "#1abc9c", "#2ecc71", "#f39c12"];
      for (let s = 0; s < 8; s++) {
        const slicePeg = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), mat(sliceColors[s]));
        const angle = (s / 8) * Math.PI * 2;
        slicePeg.position.set(-4.5 + Math.cos(angle) * 1.7, 2.85 + Math.sin(angle) * 1.7, 0.12);
        group.add(slicePeg);
      }
      const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 6), gold);
      pointer.position.set(-4.5, 4.8, 0.14); pointer.rotation.z = Math.PI; group.add(pointer);
      addRoomLabel(group, "🎰 幸运大转盘 · LUCKY WHEEL", -4.5, 5.2, 0.1, "#f39c12", 4.2, 0.6);

      roomBox(group, 4.5, 0.95, 0, 7.2, 0.22, 1.8, mat("#ffffff"));
      roomBox(group, 4.5, 0.48, 0, 7.0, 0.88, 1.6, mat("#009944"));
      roomBox(group, 2.5, 1.25, 0, 1.6, 0.35, 1.2, mat("#95a5a6", 0.2));
      roomBox(group, 4.5, 1.25, 0, 1.6, 0.28, 1.1, mat("#34495e"));
      for (let r = 0; r < 4; r++) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), mat("#c0392b"));
        roller.position.set(4.5, 1.42, -0.4 + r * 0.25); roller.rotation.z = Math.PI / 2; group.add(roller);
      }
      roomBox(group, 4.5, 1.6, 4.8, 5.8, 3.0, 0.8, mat("#2c3e50"));
      for (let sh = 0; sh < 3; sh++) {
        roomBox(group, 4.5, 0.6 + sh * 0.9, 4.4, 5.6, 0.08, 0.85, mat("#ecf0f1"));
      }
      roomBox(group, 8.2, 1.8, 0, 1.4, 3.4, 3.8, mat("#2980b9"));
      roomBox(group, 7.5, 1.8, 0, 0.1, 3.1, 3.4, mat("#aed6f1", 0.4));

      addRoomLabel(group, "🏪 24H全家便利店 · HOT SNACKS & DRINKS", 4.5, 3.8, 4.6, "#009944", 6.8, 0.65);
      addRoomLabel(group, "SHANGHAI TIMES MALL · 时代商厦", 0, 4.8, 9.5, "#2c3e50", 9.0, 0.8);
      // Atrium lounge benches with sit spots
      for (const bz of [-4.5, 4.5]) {
        roomBox(group, 0, 0.46, bz, 3.0, 0.16, 0.86, mat("#3c648d"));
        roomBox(group, 0, 0.24, bz, 2.6, 0.34, 0.6, gold);
        sitSpots.push({ x: -0.7, z: bz, y: 0.08, yaw: bz < 0 ? 0 : Math.PI, label: "Mall Atrium Bench" });
        sitSpots.push({ x: 0.7, z: bz, y: 0.08, yaw: bz < 0 ? 0 : Math.PI, label: "Mall Atrium Bench" });
      }
    } else if (config.id === "garden-hall") {
      // Classical Chinese Garden Study Hall (雅园学堂 · Study Circle & Bamboo Pavilion)
      const rosewood = mat("#422518");
      const jade = mat("#3b6e52");
      const silk = mat("#c95a49");
      // Back decorative moon-gate wall
      roomBox(group, 0, 2.6, 7.65, 11.2, 4.8, 0.14, mat("#e8dec9"));
      const moonRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.16, 10, 32), rosewood);
      moonRing.position.set(0, 2.45, 7.52); group.add(moonRing);
      const moonBackdrop = new THREE.Mesh(new THREE.CircleGeometry(1.98, 28), mat("#cbe0d4"));
      moonBackdrop.position.set(0, 2.45, 7.55); moonBackdrop.rotation.y = Math.PI; group.add(moonBackdrop);
      addRoomLabel(group, "雅园学堂 · GARDEN STUDY HALL · 学习圈", 0, 4.4, 7.45, "#2c4a38", 7.8, 0.65);
      // Round study-circle wooden table in center
      const circleTableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.7, 0.12, 24), rosewood);
      circleTableTop.position.set(0, 0.86, 0.8); group.add(circleTableTop);
      const circleLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.8, 12), rosewood);
      circleLeg.position.set(0, 0.42, 0.8); group.add(circleLeg);
      (group.userData.walkBlockers ||= []).push({ x: 0, z: 0.8, halfX: 1.5, halfZ: 1.5 });
      // Tea pot & calligraphy scroll on table
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), jade);
      pot.position.set(0, 1.04, 0.8); group.add(pot);
      for (const [sx, sz, syaw] of [[-2.4, 0.8, Math.PI / 2], [2.4, 0.8, -Math.PI / 2], [0, -1.6, 0], [0, 3.2, Math.PI]]) {
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.46, 14), rosewood);
        stool.position.set(sx, 0.23, sz); group.add(stool);
        const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 14), silk);
        cushion.position.set(sx, 0.5, sz); group.add(cushion);
        sitSpots.push({ x: sx, z: sz, y: 0.08, yaw: syaw, label: "Study Circle Seat" });
      }
      // Corner bamboo planters & hanging red silk lanterns
      for (const lx of [-5.2, 5.2]) {
        roomBox(group, lx, 0.45, 5.2, 1.4, 0.9, 1.4, rosewood);
        for (let b = 0; b < 4; b++) {
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 8), jade);
          stalk.position.set(lx + (b - 1.5) * 0.22, 1.9, 5.2 + (b % 2) * 0.2); group.add(stalk);
        }
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshBasicMaterial({ color: "#e85442" }));
        lantern.position.set(lx * 0.65, 3.85, 1.2); group.add(lantern);
      }
    } else if (config.id === "tourist-center") {
      // Modern Shanghai Tourist & Culture Center (上海城市游客中心)
      const navy = mat("#16324f");
      const cyan = mat("#00c4d6");
      const marble = mat("#f6f8fa");
      // Giant backlit Shanghai Skyline & Map Wall
      roomBox(group, 0, 2.85, 7.68, 11.4, 3.2, 0.14, navy);
      addRoomLabel(group, "🧭 SHANGHAI TOURIST CENTER · 上海城市游客中心", 0, 3.65, 7.52, "#ffdfba", 9.6, 0.72);
      addRoomLabel(group, "外滩 THE BUND • 陆家嘴 LUJIAZUI • 豫园 YU GARDEN • 武康路 WUKANG RD", 0, 2.65, 7.52, "#7dd3fc", 9.6, 0.52);
      // Curved modern information desk
      roomBox(group, 0, 0.54, 4.4, 6.4, 1.08, 1.35, navy);
      roomBox(group, 0, 1.1, 4.4, 6.6, 0.08, 1.48, marble);
      roomBox(group, 0, 0.54, 3.68, 6.4, 0.08, 0.08, cyan);
      // Friendly Guide NPC behind info desk
      const guide = new THREE.Group(); guide.position.set(0, 0, 5.6); group.add(guide);
      const gBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.72, 4, 8), mat("#2563eb")); gBody.position.y = 1.25; guide.add(gBody);
      const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat("#f0c9a7")); gHead.position.y = 2.02; guide.add(gHead);
      // Postcard & Passport Display Stands
      for (const sx of [-5.2, 5.2]) {
        roomBox(group, sx, 1.4, 3.6, 1.4, 2.6, 0.65, navy);
        for (let r = 0; r < 3; r++) roomBox(group, sx, 0.8 + r * 0.65, 3.22, 1.1, 0.42, 0.08, mat(["#fbbf24", "#38bdf8", "#f472b6"][r]));
      }
      // Visitor Lounge Sofas & Coffee Table with Sit Spots
      roomBox(group, -4.4, 0.52, -1.2, 3.0, 0.3, 1.25, mat("#2b547e"));
      roomBox(group, -4.4, 0.96, -1.72, 3.0, 0.74, 0.24, mat("#2b547e"));
      sitSpots.push({ x: -4.4, z: -1.1, y: 0.1, yaw: 0, label: "Tourist Center Sofa" });
      roomBox(group, 4.4, 0.52, -1.2, 3.0, 0.3, 1.25, mat("#2b547e"));
      roomBox(group, 4.4, 0.96, -1.72, 3.0, 0.74, 0.24, mat("#2b547e"));
      sitSpots.push({ x: 4.4, z: -1.1, y: 0.1, yaw: 0, label: "Tourist Center Sofa" });
    } else if (config.id === "wukang-cafe") {
      // Wukang Road French Concession Artisan Bakery & Café (武康路法式烘焙咖啡馆)
      const brick = mat("#9c4736"), cream = mat("#fdf6ec"), marble = mat("#faf7f2"), sage = mat("#355e47"), pastryGold = mat("#e3a349");
      const warmLight = new THREE.PointLight("#ffe4b5", 26, 18, 1.8);
      warmLight.position.set(0, 3.9, 2.0); warmLight.layers.set(config.layer); group.add(warmLight);
      // Warm French-Shanghai brick accent wall & menu board
      roomBox(group, 0, 2.4, 7.72, 15.2, 4.6, 0.12, brick);
      roomBox(group, 0, 3.3, 7.56, 8.8, 1.8, 0.1, sage);
      addRoomLabel(group, "🥐 武康路烘焙咖啡馆 · WUKANG ARTISAN BAKERY & CAFÉ", 0, 3.68, 7.46, "#fff5d8", 8.2, 0.62);
      addRoomLabel(group, "生椰拿铁 Coconut Latte · 蝴蝶酥 Butterfly Pastry · 鲜肉月饼 · 葡式蛋挞", 0, 2.9, 7.46, "#ffffff", 8.2, 0.45);
      // Curved bakery display counter & copper espresso machine
      roomBox(group, 0.4, 0.52, 4.2, 8.2, 1.04, 1.45, cream);
      roomBox(group, 0.4, 1.06, 4.2, 8.4, 0.1, 1.58, marble);
      roomBox(group, -1.6, 1.4, 4.2, 3.2, 0.58, 0.92, mat("#d3eaed", 0.3));
      for (let p = 0; p < 5; p++) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), pastryGold);
        bun.position.set(-2.8 + p * 0.6, 1.24, 4.15); bun.scale.set(1.2, 0.55, 0.9); group.add(bun);
      }
      // Copper espresso machine on right side of counter
      roomBox(group, 2.6, 1.42, 4.2, 1.7, 0.62, 0.88, mat("#b87333", 0.28));
      // Baker Amy NPC behind counter
      const amy = new THREE.Group(); amy.position.set(0.5, 0, 5.5); group.add(amy);
      const aBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.74, 4, 8), sage); aBody.position.y = 1.25; amy.add(aBody);
      const aHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat("#f2cbb0")); aHead.position.y = 2.02; amy.add(aHead);
      const aHat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.28, 12), materials.white); aHat.position.y = 2.34; amy.add(aHat);
      const aTray = new THREE.Group(); aTray.position.set(-0.42, 1.42, -0.35); aTray.visible = false; amy.add(aTray);
      const aPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 12), materials.white); aTray.add(aPlate);
      const aCroissant = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), pastryGold); aCroissant.position.y = 0.1; aTray.add(aCroissant);
      serviceAgents.push({ roomId: config.id, name: "Baker Amy · 面包师小艾", group: amy, tray: aTray, home: new THREE.Vector3(0.5, 0, 5.5), from: new THREE.Vector3(0.5, 0, 5.5), to: new THREE.Vector3(-2.6, 0, 0.6), state: "idle", progress: 0, wait: 0 });
      // Two cozy Parisian bistro dining sets with sit spots
      for (const [tx, tz] of [[-4.0, 0.5], [4.2, 0.5]]) {
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.92, 0.08, 18), marble); top.position.set(tx, 0.9, tz); group.add(top);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.85, 10), gold); leg.position.set(tx, 0.45, tz); group.add(leg);
        for (const [cx, cyaw] of [[tx - 1.35, Math.PI / 2], [tx + 1.35, -Math.PI / 2]]) {
          roomBox(group, cx, 0.48, tz, 0.78, 0.16, 0.76, sage);
          roomBox(group, cx + (cx < tx ? -0.36 : 0.36), 0.9, tz, 0.14, 0.76, 0.76, sage);
          sitSpots.push({ x: cx, z: tz, y: 0.08, yaw: cyaw, label: "Wukang Bistro Chair" });
        }
      }
    } else if (config.id === "night-market") {
      // Shanghai Chenghuangmiao Night Market & Dim Sum Shop (城隍庙夜市小吃铺)
      const lacquer = mat("#9e1c1c"), darkWood = mat("#3b2316"), bamboo = mat("#d6b272");
      const lanternGlow = new THREE.PointLight("#ffad66", 30, 18, 1.8);
      lanternGlow.position.set(0, 3.8, 1.5); lanternGlow.layers.set(config.layer); group.add(lanternGlow);
      // Overhead string of glowing red Chinese lanterns
      for (const [lx, lz] of [[-4.5, 1.5], [-1.5, 2.2], [1.5, 2.2], [4.5, 1.5]]) {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ color: "#ff4136" }));
        lan.position.set(lx, 4.15, lz); lan.scale.set(1, 1.2, 1); group.add(lan);
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.35, 6), gold);
        tassel.position.set(lx, 3.62, lz); group.add(tassel);
      }
      // Vibrant red & gold street-market signboard
      roomBox(group, 0, 3.25, 7.62, 9.4, 1.85, 0.14, lacquer);
      addRoomLabel(group, "🏮 城隍庙老上海夜市 · SHANGHAI NIGHT MARKET", 0, 3.65, 7.48, "#ffeb99", 8.6, 0.65);
      addRoomLabel(group, "生煎包 Pan-Fried Buns · 小笼包 Soup Dumplings · 葱油拌面 · 糖醋小排", 0, 2.85, 7.48, "#ffffff", 8.6, 0.45);
      // Sizzling wok & bamboo steamer vendor stall counter
      roomBox(group, 0, 0.54, 4.2, 8.6, 1.08, 1.5, darkWood);
      roomBox(group, 0, 1.1, 4.2, 8.8, 0.1, 1.65, mat("#d4c3a3"));
      for (let b = 0; b < 5; b++) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.45, 12), bamboo);
        stack.position.set(-3.0 + b * 1.1, 1.38, 4.2); group.add(stack);
      }
      // Sizzling black iron wok pan for Shengjianbao
      const wok = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.48, 0.2, 16), mat("#1e242b"));
      wok.position.set(2.8, 1.24, 4.2); group.add(wok);
      // Chef Uncle Zhang NPC behind the stall
      const zhang = new THREE.Group(); zhang.position.set(0.4, 0, 5.5); group.add(zhang);
      const zBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.76, 4, 8), materials.white); zBody.position.y = 1.25; zhang.add(zBody);
      const zApron = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.14), lacquer); zApron.position.set(0, 1.12, -0.24); zhang.add(zApron);
      const zHead = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), mat("#ebc29e")); zHead.position.y = 2.02; zhang.add(zHead);
      const zHat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.32, 12), materials.white); zHat.position.y = 2.38; zhang.add(zHat);
      const zTray = new THREE.Group(); zTray.position.set(-0.46, 1.42, -0.35); zTray.visible = false; zhang.add(zTray);
      const zSteamer = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 12), bamboo); zTray.add(zSteamer);
      serviceAgents.push({ roomId: config.id, name: "Chef Uncle Zhang · 张大叔", group: zhang, tray: zTray, home: new THREE.Vector3(0.4, 0, 5.5), from: new THREE.Vector3(0.4, 0, 5.5), to: new THREE.Vector3(-2.4, 0, 0.4), state: "idle", progress: 0, wait: 0 });
      // Spacious night-market wooden dining tables with red street stools
      for (const tx of [-3.6, 3.6]) {
        roomBox(group, tx, 0.86, 0.2, 2.4, 0.16, 2.2, darkWood);
        for (const [sx, sz, syaw] of [[tx, -1.3, 0], [tx, 1.7, Math.PI]]) {
          const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.46, 12), lacquer);
          stool.position.set(sx, 0.23, sz); group.add(stool);
          sitSpots.push({ x: sx, z: sz, y: 0.08, yaw: syaw, label: "Night Market Stool" });
        }
      }
    } else if (config.id === "nightclub") {
      // SHANGHAI NEON CLUB & COCKTAIL BAR (外滩电音酒吧 · LIVE DJ, LED DANCEFLOOR & VIP BAR!)
      const clubObsidian = mat("#161224", 0.35), neonMag = new THREE.MeshBasicMaterial({ color: "#ff2a6d" }), neonCyn = new THREE.MeshBasicMaterial({ color: "#00f0ff" }), neonPurp = new THREE.MeshBasicMaterial({ color: "#a855f7" }), velvetVip = mat("#5b1846");
      // Atmospheric neon club lighting
      const pLight1 = new THREE.PointLight("#ff2a6d", 36, 22, 1.6); pLight1.position.set(-5, 4.8, 2); pLight1.layers.set(config.layer); group.add(pLight1);
      const pLight2 = new THREE.PointLight("#00f0ff", 36, 22, 1.6); pLight2.position.set(5, 4.8, 2); pLight2.layers.set(config.layer); group.add(pLight2);
      const pLight3 = new THREE.PointLight("#a855f7", 28, 20, 1.6); pLight3.position.set(0, 5.2, -3); pLight3.layers.set(config.layer); group.add(pLight3);
      clubAnimState.spotLights.push(pLight1, pLight2, pLight3);

      // 1. Animated 4x4 Glowing LED Dancefloor Grid in center (x: -3.2..3.2, z: -2.6..3.2)
      const tilePalette = ["#ff2a6d", "#00f0ff", "#a855f7", "#facc15", "#22d3ee", "#ec4899"];
      for (let gx = 0; gx < 4; gx++) {
        for (let gz = 0; gz < 4; gz++) {
          const tMat = new THREE.MeshBasicMaterial({ color: tilePalette[(gx + gz) % tilePalette.length], transparent: true, opacity: 0.78 });
          const tile = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 1.32), tMat);
          tile.position.set(-2.25 + gx * 1.5, 0.03, -2.0 + gz * 1.4);
          group.add(tile);
          clubAnimState.danceTiles.push({ mesh: tile, mat: tMat, phase: gx * 0.7 + gz * 1.1 });
        }
      }

      // 2. Rotating Mirror Disco Ball hanging over the LED dancefloor
      const discoGroup = new THREE.Group(); discoGroup.position.set(0, 4.85, 0.2); group.add(discoGroup);
      const discoCord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), materials.citySteel); discoCord.position.y = 0.7; discoGroup.add(discoCord);
      const discoSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), new THREE.MeshStandardMaterial({ color: "#e2e8f0", metalness: 0.95, roughness: 0.08, emissive: "#4f46e5", emissiveIntensity: 0.35 }));
      discoGroup.add(discoSphere);
      clubAnimState.discoBall = discoGroup;

      // 3. Elevated DJ Stage, Dual Turntables, 10 Bouncing Neon Equalizer Bars & DJ Nova (z = 7.4)
      roomBox(group, 0, 0.42, 7.6, 8.6, 0.84, 3.2, clubObsidian);
      roomBox(group, 0, 0.88, 6.02, 8.6, 0.08, 0.08, neonCyn);
      roomBox(group, 0, 1.38, 6.6, 4.4, 1.05, 1.05, mat("#1e1b33"));
      roomBox(group, 0, 1.94, 6.08, 4.5, 0.08, 0.08, neonMag);
      // Dual glowing turntables on DJ console
      for (const dx of [-1.1, 1.1]) {
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16), mat("#0f172a")); deck.position.set(dx, 1.96, 6.6); group.add(deck);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 20), dx < 0 ? neonCyn : neonMag); rim.rotation.x = Math.PI / 2; rim.position.set(dx, 2.0, 6.6); group.add(rim);
      }
      // 10 Animated Neon Equalizer Bars behind DJ Nova
      for (let e = 0; e < 10; e++) {
        const eqMat = new THREE.MeshBasicMaterial({ color: tilePalette[e % tilePalette.length] });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.8, 0.14), eqMat);
        bar.position.set(-3.15 + e * 0.7, 2.8, 9.6);
        group.add(bar);
        clubAnimState.eqBars.push({ mesh: bar, phase: e * 0.65 });
      }
      addRoomLabel(group, "🪩 SHANGHAI NEON CLUB · 外滩电音酒吧 · LIVE DJ", 0, 4.85, 9.45, "#00f0ff", 9.6, 0.72);
      // DJ Nova NPC behind turntables
      const djNpc = new THREE.Group(); djNpc.position.set(0, 0.84, 7.55); group.add(djNpc);
      const djBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.74, 4, 8), mat("#1e293b")); djBody.position.y = 1.25; djNpc.add(djBody);
      const djHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat("#f0c9a7")); djHead.position.y = 2.02; djNpc.add(djHead);
      const djPhones = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.06, 8, 16, Math.PI), neonCyn); djPhones.position.y = 2.1; djNpc.add(djPhones);
      clubAnimState.djNpc = djNpc;

      // 4. Glowing Neon Cocktail & Mocktail Bar Counter on Right Side (x = 7.6) + Bartender Leo
      roomBox(group, 7.6, 0.56, 0.5, 1.7, 1.12, 9.2, clubObsidian);
      roomBox(group, 7.6, 1.15, 0.5, 1.9, 0.1, 9.4, mat("#272343"));
      roomBox(group, 6.66, 1.12, 0.5, 0.08, 0.08, 9.4, neonCyn);
      // Backlit neon bottle shelves against right wall
      roomBox(group, 10.2, 2.3, 0.5, 0.6, 3.6, 8.2, clubObsidian);
      for (let s = 0; s < 3; s++) {
        roomBox(group, 9.9, 1.2 + s * 0.9, 0.5, 0.45, 0.06, 7.8, s % 2 ? neonMag : neonCyn);
        for (let b = 0; b < 7; b++) {
          const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.42, 8), mat(tilePalette[(b + s) % tilePalette.length], 0.2));
          bottle.position.set(9.85, 1.44 + s * 0.9, -2.8 + b * 0.92); group.add(bottle);
        }
      }
      // 4 Neon Barstools facing the Cocktail Bar
      for (let bs = 0; bs < 4; bs++) {
        const bz = -2.8 + bs * 2.1;
        const stTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), velvetVip); stTop.position.set(5.9, 0.72, bz); group.add(stTop);
        const stLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.68, 8), materials.citySteel); stLeg.position.set(5.9, 0.34, bz); group.add(stLeg);
        sitSpots.push({ x: 5.9, z: bz, y: 0.22, yaw: Math.PI / 2, label: "Neon Barstool" });
      }
      // Bartender Leo NPC behind bar
      const leo = new THREE.Group(); leo.position.set(8.9, 0, 0.5); group.add(leo);
      const lBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.74, 4, 8), mat("#0f172a")); lBody.position.y = 1.25; leo.add(lBody);
      const lVest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.14), mat("#be123c")); lVest.position.set(-0.18, 1.2, 0); leo.add(lVest);
      const lHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat("#f0c9a7")); lHead.position.y = 2.02; leo.add(lHead);
      const lTray = new THREE.Group(); lTray.position.set(-0.46, 1.42, 0); lTray.visible = false; leo.add(lTray);
      const lGlass = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), neonCyn); lGlass.rotation.x = Math.PI; lGlass.position.y = 0.12; lTray.add(lGlass);
      serviceAgents.push({ roomId: config.id, name: "Bartender Leo · 调酒师阿亮", group: leo, tray: lTray, home: new THREE.Vector3(8.9, 0, 0.5), from: new THREE.Vector3(8.9, 0, 0.5), to: new THREE.Vector3(4.8, 0, 0.5), state: "idle", progress: 0, wait: 0 });

      // 5. VIP Velvet Lounge Booths on Left Side (x = -7.6) with Neon Tables & Sit Spots
      for (const vz of [-2.4, 2.8]) {
        roomBox(group, -8.2, 0.48, vz, 2.2, 0.36, 3.6, velvetVip);
        roomBox(group, -9.15, 0.98, vz, 0.35, 0.92, 3.6, velvetVip);
        roomBox(group, -6.2, 0.64, vz, 1.1, 0.12, 2.2, clubObsidian);
        roomBox(group, -6.2, 0.72, vz, 1.14, 0.04, 2.24, neonPurp);
        sitSpots.push({ x: -8.0, z: vz - 0.8, y: 0.1, yaw: Math.PI / 2, label: "VIP Velvet Booth" });
        sitSpots.push({ x: -8.0, z: vz + 0.8, y: 0.1, yaw: Math.PI / 2, label: "VIP Velvet Booth" });
      }
      // Open LED dancefloor reserved exclusively for real players!
    } else if (config.id === "study-loft") {
      studyLoftAnim = buildStudyLoftInterior(group, config, { roomBox, mat, materials, sitSpots });
    } else if (config.id === "future-hub") {
      futureHubAnim = buildFutureHubPlaza(group, config, { mat, sitSpots });
    } else {
      roomBox(group, 0, 0.18, 0.2, 2.4, 0.24, 2.1, wood);
      for (const x of [-0.9, 0.9]) roomBox(group, x, 0.09, 0.2, 0.1, 0.18, 0.1, trim);
      for (const [x, z] of [[-4.1, 2.3], [4.1, 2.3]]) {
        roomBox(group, x, 1.45, z, 1.5, 2.7, 0.7, wood);
        for (let i = 0; i < 3; i++) roomBox(group, x + (i - 1) * 0.34, 1.5, z - 0.36, 0.22, 0.9, 0.28, mat(["#c06f62", "#739577", "#d8b567"][i]));
      }
      addRoomLabel(group, "慢慢喝茶 · Tea & Talk", 0, 3.2, 5.8, "#fff5d8");
    }
    group.traverse(object => { object.layers.set(config.layer); });
    const roomLight = group.children.find(object => object.isLight); if (roomLight) roomLight.layers.set(config.layer);
    // The room camera switches render layers, so it also needs its own fill lighting.
    // CRITICAL FPS OPTIMIZATION: Keep all inactive indoor rooms AND their PointLights/AmbientLights
    // hidden (visible = false) so Three.js doesn't evaluate 60+ inactive lights on every outdoor pixel!
    const roomAmbient = new THREE.AmbientLight("#fff1d8", 2.2); roomAmbient.layers.set(config.layer); roomAmbient.visible = false; scene.add(roomAmbient);
    const roomFill = new THREE.PointLight("#fff6e9", config.id === "classroom" ? 90 : 55, config.id === "classroom" ? 40 : 30, 1.5); roomFill.position.set(config.x, 5, config.z - 4); roomFill.layers.set(config.layer); roomFill.visible = false; scene.add(roomFill);
    group.visible = false;
    const room = { ...config, width: roomWidth, depth: roomDepth, doorWidth: config.doorWidth || 3.2, group, roomAmbient, roomFill, markers: [], sitSpots, returnPosition: new THREE.Vector3(config.outside[0], 0, config.outside[1]) };
    for (const station of config.stations) {
      const x = config.x + station.x, z = config.z + station.z;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: "#f0c86d", emissive: "#d6a54d", emissiveIntensity: 0.5 })); orb.position.set(x, 1.65, z); orb.layers.set(config.layer); orb.visible = false; scene.add(orb);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 18), new THREE.MeshBasicMaterial({ color: "#e0b35c" })); ring.position.set(x, 0.12, z); ring.rotation.x = -Math.PI / 2; ring.layers.set(config.layer); ring.visible = false; scene.add(ring);
      addRoomLabel(group, `${station.icon} ${station.label}`, station.x, 2.5, station.z - 0.3, "#455c49");
      const place = { id: station.id, name: station.label, x, z, icon: station.icon, machineId: station.machineId, detail: `Use the ${station.label.toLowerCase()} to continue learning inside the ${config.name.toLowerCase()}.`, action: "Start activity", route: "school", schoolTab: station.tab };
      const marker = { orb, ring, place, room };
      room.markers.push(marker); roomMarkers.push(marker);
    }
    rooms.set(config.id, room);
  }
  function setRoomVisibility(room, isVisible) {
    if (!room) return;
    room.group.visible = isVisible;
    if (room.roomAmbient) room.roomAmbient.visible = isVisible;
    if (room.roomFill) room.roomFill.visible = isVisible;
    room.markers.forEach(m => {
      if (m.orb) m.orb.visible = isVisible;
      if (m.ring) m.ring.visible = isVisible;
    });
  }
  roomConfigs.forEach(buildRoom);

  const keys = new Set();
  const heldTouch = new Set();
  const joystickVector = new THREE.Vector2();
  const joystick = document.querySelector("[data-touch-joystick]");
  const joystickKnob = document.querySelector("[data-joystick-knob]");
  let joystickPointerId = null;
  let yaw = Math.PI / 2, pitch = 0.05, dragging = false, previousX = 0, previousY = 0, velocityY = 0, grounded = true, landingTime = 0;
  let activePlace = null, activeEmote = null, activeEmoteTime = 0, autoWalkTarget = null, mapRouteActive = false;
  let autoWalkWaypoints = [];
  let insideRoom = null;
  const socialRoom = mountSocialRoom(document.querySelector("#social-room"), {
    scene,
    camera,
    localPlayer: player,
    getPlayerState: () => ({
      x: player.position.x, y: player.position.y, z: player.position.z, yaw: player.rotation.y,
      animation: avatar.animation || "idle", room: insideRoom?.id || "plaza",
    }),
  });
  let pendingRoomEntry = null;
  let dismissedDoorRoomId = null;
  let sitCameraYaw = 0;
  let running = true;
  const dialog = document.querySelector("#world-interaction");
  const roomStatus = document.querySelector(".room-status");
  const roomExit = document.querySelector("[data-room-exit]");
  const worldExit = document.querySelector(".world-exit");
  const studyPortal = document.querySelector(".world-study-portal");
  let wideRoomCamera = false;
  const studyLoftHud = mountStudyLoftHud(canvas.parentElement, {
    onStatusChange: statusText => {
      localFocusStatus = statusText || "";
      localNameplate?.userData?.updateNameplate?.({ status: insideRoom?.id === "study-loft" ? localFocusStatus : "" });
    },
    onToggleRoomView: active => {
      wideRoomCamera = Boolean(active);
      showQuestToast(wideRoomCamera ? "🎥 Wide Room View ON — just like gogh!" : "🎥 Follow Camera restored");
    },
  });
  const hubViewBtn = document.createElement("button");
  hubViewBtn.type = "button";
  hubViewBtn.className = "hub-wide-view-btn";
  hubViewBtn.hidden = true;
  hubViewBtn.textContent = "🎥 Plaza View";
  canvas.parentElement.appendChild(hubViewBtn);
  hubViewBtn.addEventListener("click", () => {
    hubViewBtn.blur();
    wideRoomCamera = !wideRoomCamera;
    hubViewBtn.classList.toggle("is-active", wideRoomCamera);
    hubViewBtn.textContent = wideRoomCamera ? "🎥 Follow View" : "🎥 Plaza View";
  });
  roomExit?.addEventListener("click", () => leaveRoom());

  function enterRoom(id) {
    const room = rooms.get(id); if (!room) return;
    if (insideRoom && insideRoom !== room) setRoomVisibility(insideRoom, false);
    setRoomVisibility(room, true);
    sun.visible = false;
    towerLight.visible = false;
    renderer.shadowMap.autoUpdate = false;
    onSkybridgeLevel = false;
    insideRoom = room;
    if (id === "apartment") {
      checkTriggerShanghaiQuest("apartment");
      apartmentDecor?.sync3D();
    }
    const decorToggleBtn = document.querySelector("#world-decor-toggle");
    if (decorToggleBtn) decorToggleBtn.hidden = id !== "apartment";
    const jukeboxToggleBtn = document.querySelector("#world-jukebox-toggle");
    if (jukeboxToggleBtn) jukeboxToggleBtn.hidden = id !== "nightclub";
    scooter?.setRiding(false, true);
    if (id === "nightclub") {
      const track = audio.playClubTrack();
      showQuestToast(`🪩 Welcome to Shanghai Neon Club! Now playing: ${track?.emoji || "🎧"} ${track?.title || "Midnight House"} (${track?.bpm || 124} BPM)`);
    }
    if (id === "study-loft") {
      wideRoomCamera = true;
      studyLoftHud.show(true);
      studyLoftHud.setRoomViewActive(true);
      hubViewBtn.hidden = true;
      canvas.parentElement.classList.add("in-study-loft");
      localNameplate?.userData?.updateNameplate?.({ status: studyLoftHud.getStatus() });
      showQuestToast("🎧 Cozy Study Loft — 5 friends studying! Press F to sit at any desk or toggle Room View.");
    } else {
      studyLoftHud.hide(false);
      canvas.parentElement.classList.remove("in-study-loft");
    }
    if (id === "future-hub") {
      wideRoomCamera = true;
      hubViewBtn.hidden = false;
      hubViewBtn.classList.add("is-active");
      hubViewBtn.textContent = "🎥 Follow View";
      showQuestToast("💠 Future Social Hub — 7 friends on stage! Toggle Plaza View or dance together.");
    } else {
      hubViewBtn.hidden = true;
      if (id !== "study-loft") wideRoomCamera = false;
    }
    if (plazaStarHUD) plazaStarHUD.hidden = true;
    canvas.parentElement.classList.add("in-room");
    if (studyPortal) { studyPortal.hidden = true; studyPortal.style.display = "none"; }
    if (worldExit) worldExit.style.display = "none";
    if (roomExit) {
      roomExit.hidden = false;
      roomExit.style.setProperty("display", "inline-flex", "important");
      roomExit.style.setProperty("position", "absolute", "important");
      roomExit.style.setProperty("top", "calc(max(10px, env(safe-area-inset-top)) + 44px)", "important");
      roomExit.style.setProperty("left", "max(12px, env(safe-area-inset-left))", "important");
      roomExit.style.setProperty("transform", "none", "important");
      roomExit.style.setProperty("z-index", "85", "important");
    }
    // Spawn in the teaching aisle so the nearest desk never hides the avatar
    // in the third-person classroom camera.
    player.position.set(room.x, 0, room.z - (id === "future-hub" ? 6.2 : id === "study-loft" ? 2.6 : Math.min(5.5, room.depth / 2 - 1.7)));
    player.userData.horizontalVelocity?.set(0, 0, 0);
    player.traverse(object => object.layers.enable(room.layer));
    camera.layers.set(room.layer); camera.far = id === "future-hub" ? 220 : 90; camera.updateProjectionMatrix();
    yaw = 0; pitch = id === "future-hub" ? 0.08 : 0.12; player.rotation.y = 0; velocityY = 0; grounded = true; activeEmote = null;
    roomStatus.innerHTML = `<i></i> INSIDE ${escapeHtml(room.name.toUpperCase())}`;
    if (findSchool) findSchool.hidden = true;
    window.dispatchEvent(new CustomEvent("world:room-entered", { detail: { roomId: id } }));
    const sitButton = emoteBar.querySelector('[data-world-emote="Sit"]');
    if (sitButton) { sitButton.textContent = "🪑"; sitButton.disabled = room.sitSpots.length === 0; sitButton.title = room.sitSpots.length ? "Sit / Stand (F)" : "No seat in this room"; }
    hidePlace();
  }
  function findSafeOutdoorPos(x, z) {
    if (!isBlockedOutdoor(x, z)) return { x, z };
    for (const r of [0.6, 1.2, 1.8, 2.5, 3.3, 4.2, 5.2]) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const tx = THREE.MathUtils.clamp(x + Math.cos(a) * r, -54, 54);
        const tz = THREE.MathUtils.clamp(z + Math.sin(a) * r, -54, 54);
        if (!isBlockedOutdoor(tx, tz)) return { x: tx, z: tz };
      }
    }
    return { x: 0, z: 5.6 };
  }

  function leaveRoom() {
    if (!insideRoom) return;
    const room = insideRoom;
    setRoomVisibility(room, false);
    sun.visible = true;
    towerLight.visible = true;
    renderer.shadowMap.autoUpdate = true;
    renderer.shadowMap.needsUpdate = true;
    clearServedFood();
    if (room.id === "nightclub") audio.stopClubMusic(true);
    if (room.id === "study-loft") {
      studyLoftHud.hide(true);
      canvas.parentElement.classList.remove("in-study-loft");
      localNameplate?.userData?.updateNameplate?.({ status: "" });
    }
    wideRoomCamera = false;
    hubViewBtn.hidden = true;
    const safeOut = findSafeOutdoorPos(room.returnPosition.x, room.returnPosition.z);
    player.position.set(safeOut.x, 0, safeOut.z);
    player.userData.horizontalVelocity?.set(0, 0, 0);
    dismissedDoorRoomId = room.id;
    releaseJoystick();
    cameraTouchId = null;
    dragging = false;
    onSkybridgeLevel = false;
    insideRoom = null; camera.layers.set(0); camera.far = 280; camera.updateProjectionMatrix();
    canvas.parentElement.classList.remove("in-room");
    if (plazaStarHUD) plazaStarHUD.hidden = false;
    if (studyPortal) { studyPortal.hidden = false; studyPortal.style.removeProperty("display"); }
    if (worldExit) worldExit.style.removeProperty("display");
    const decorToggleBtn = document.querySelector("#world-decor-toggle");
    if (decorToggleBtn) decorToggleBtn.hidden = true;
    const jukeboxToggleBtn = document.querySelector("#world-jukebox-toggle");
    if (jukeboxToggleBtn) jukeboxToggleBtn.hidden = true;
    if (roomExit) { roomExit.hidden = true; roomExit.style.removeProperty("display"); roomExit.style.removeProperty("position"); roomExit.style.removeProperty("top"); roomExit.style.removeProperty("left"); roomExit.style.removeProperty("transform"); roomExit.style.removeProperty("z-index"); }
    const activeEmoteBar = canvas.parentElement.querySelector(".world-emotes");
    if (activeEmoteBar) { activeEmoteBar.style.removeProperty("top"); activeEmoteBar.style.removeProperty("bottom"); }
    const exitDoor = exteriorEntrances.find(e => e.roomId === room.id);
    yaw = exitDoor?.frontSign > 0 ? Math.PI : 0;
    player.rotation.y = exitDoor?.frontSign > 0 ? 0 : Math.PI;
    pitch = 0.05; velocityY = 0; grounded = true; activeEmote = null; avatar.setAnimation("Idle");
    roomStatus.innerHTML = "<i></i> PRIVATE SOLO ROOM";
    if (findSchool) findSchool.hidden = false;
    const sitButton = emoteBar.querySelector('[data-world-emote="Sit"]');
    if (sitButton) { sitButton.textContent = "🪑"; sitButton.disabled = true; sitButton.title = "Sit (near a bench or inside a room)"; }
  }

  function playChime(kind = "fortune") {
    if (kind === "fortune") audio.playFortuneBell();
    else if (kind === "scenic") audio.playLevelUpSound();
    else audio.playCoinSound();
  }

  function showFortuneDialog(place) {
    activePlace = place;
    dialog.hidden = false;
    const result = drawDailyFortune();
    const f = result.fortune;
    audio.playFortuneBell();
    const rewardHtml = result.alreadyDrawn
      ? '<div class="fortune-reward-tag already">🎋 Drawn Today · Daily Fortune Active</div>'
      : '<div class="fortune-reward-tag new">✨ New Daily Fortune Drawn! +15 XP · +5 Coins awarded</div>';

    dialog.innerHTML = `<button class="interaction-close" aria-label="Close">×</button><div class="fortune-card"><span class="interaction-icon">🎋</span><p class="eyebrow">DAILY CHINESE FORTUNE · 抽签 (CHŌU QIĀN)</p><div class="fortune-idiom-box"><h2 class="fortune-idiom">${escapeHtml(f.idiom)}</h2><div class="fortune-pinyin">${escapeHtml(f.pinyin)}</div><div class="fortune-meaning">“${escapeHtml(f.meaning)}”</div></div><div class="fortune-wisdom-box"><p class="fortune-wisdom">📖 <b>Cultural Wisdom:</b> ${escapeHtml(f.wisdom)}</p></div><div class="fortune-attributes"><span class="fortune-badge lucky-color">🎨 Lucky Color: <b>${escapeHtml(f.luckyColor)}</b></span><span class="fortune-badge lucky-number">🔢 Lucky Number: <b>${escapeHtml(f.luckyNumber)}</b></span></div>${rewardHtml}<button class="primary-btn interaction-action fortune-btn-ok">Keep Fortune in Mind · 好运连连 <span>🎋</span></button><button type="button" class="fortune-btn-share" id="fortune-share-card-btn">📸 分享每日好运签卡 · Share Story Card</button></div>`;
    dialog.querySelector(".interaction-close").addEventListener("click", () => {
      hidePlace();
    });
    dialog.querySelector(".fortune-btn-ok").addEventListener("click", () => {
      hidePlace();
    });
    dialog.querySelector("#fortune-share-card-btn")?.addEventListener("click", () => {
      audio.playClick();
      const cardUrl = postcardGen.generateFortuneStoryCard(f, getProfile());
      postcardGen.openShareModal(
        cardUrl,
        `今日好运签 · ${f.idiom}`,
        `fortune-${f.idiom}-${Date.now()}.png`
      );
    });
  }

  function showPlace(place) {
    if (place.route === "scenic") {
      hidePlace();
      enterScenicMode();
      return;
    }
    if (place.route === "fortune") {
      showFortuneDialog(place);
      return;
    }
    if (place.route === "skybridge") {
      hidePlace();
      onSkybridgeLevel = true;
      player.position.set(0, 3.6, -10.5);
      player.userData.horizontalVelocity?.set(0, 0, 0);
      yaw = Math.PI;
      return;
    }
    if (place.id === "heritage-tram") {
      hidePlace();
      boardTram();
      return;
    }
    activePlace = place;
    const isLocked = false;
    dialog.hidden = false;
    const detail = place.route === "room" ? `You’re at the entrance to ${place.name}. Open the door to go inside.` : place.detail;
    const action = place.route === "room" ? "Open door & enter" : place.action;
    dialog.innerHTML = `<button class="interaction-close" aria-label="Close">×</button><span class="interaction-icon">${place.icon}</span><p class="eyebrow">YOU FOUND A PLACE</p><h2>${escapeHtml(place.name)}</h2><p>${escapeHtml(detail)}</p><button class="primary-btn interaction-action">${escapeHtml(action)} <span>→</span></button>`;
    dialog.querySelector(".interaction-close").addEventListener("click", () => {
      dismissDoorPrompt(place);
      hidePlace();
    });
    dialog.querySelector(".interaction-action").addEventListener("click", () => {
      if (isLocked) return;
      const firstVisit = rewardWorldVisit(place.id);
      if (place.route === "room") {
        const doorway = animatedDoorways.find(item => item.roomId === place.roomId);
        if (doorway) { dismissedDoorRoomId = place.roomId; doorway.openRequested = true; pendingRoomEntry = place.roomId; }
        else enterRoom(place.roomId);
        return;
      }
      if (place.route === "school") { hidePlace(); window.dispatchEvent(new CustomEvent("lantern:open-school", { detail: { tab: place.schoolTab, cultureSpot: place.cultureSpot, huntSpot: place.huntId, machineId: place.machineId } })); return; }
      dialog.querySelector(".interaction-action").textContent = firstVisit ? "Discovery saved · +5 XP · +1 coin ✧" : "You’ve explored this spot ✧";
      dialog.querySelector(".interaction-action").disabled = true;
    });
  }
  function dismissDoorPrompt(place) {
    if (place?.route !== "room") return;
    dismissedDoorRoomId = place.roomId;
    if (pendingRoomEntry === place.roomId) pendingRoomEntry = null;
    const doorway = animatedDoorways.find(item => item.roomId === place.roomId);
    if (doorway && !insideRoom) doorway.openRequested = false;
  }
  function hidePlace() { dialog.hidden = true; activePlace = null; }
  function escapeHtml(str) { return String(str).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
  function openNearest() {
    if (activePlace) {
      dismissDoorPrompt(activePlace);
      hidePlace(); return;
    }
    if (triggerNearbyInteraction()) return;
    let closest = null, best = 100;
    for (const { place } of (insideRoom ? insideRoom.markers : markers)) {
      const d = (player.position.x - place.x) ** 2 + (player.position.z - place.z) ** 2;
      if (d < best) { closest = place; best = d; }
    }
    if (closest && best < (insideRoom ? 45 : 18)) showPlace(closest);
  }

  // A guided walking route helps new players find the school on a small phone screen.
  const findSchool = document.querySelector("[data-find-school]");
  const findCulture = document.querySelector("[data-find-culture]");
  document.querySelector("[data-first-day-card]")?.addEventListener("click", event => {
    const action = event.target.closest("[data-first-day-action]")?.dataset.firstDayAction;
    if (action === "school") { findSchool?.click(); return; }
    if (action === "class") { window.dispatchEvent(new CustomEvent("lantern:open-school", { detail: { tab: "classroom" } })); return; }
    if (action === "restaurant") window.dispatchEvent(new CustomEvent("world:map-place", { detail: { id: "restaurant" } }));
  });
  findSchool?.addEventListener("click", () => {
    mapRouteActive = false;
    if (insideRoom) leaveRoom();
    hidePlace();
    autoWalkTarget = landmarks.find(place => place.id === "classroom");
    // Follow the main road first, then approach the school's front door from outside.
    // A direct diagonal would cut through the solid school building.
    // Stay on the plaza road, then stop outside the school’s visible south entrance.
    // The noodle-house return point sits beside a tree at (29, -8). Starting
    // the guided walk with a diagonal toward the plaza runs into that trunk.
    // First leave the storefront straight onto the road, then follow the road.
    const clearFoodStreetDoor = player.position.x > 20 && player.position.z < -4
      ? [new THREE.Vector3(player.position.x, 0, -3.5)]
      : [];
    autoWalkWaypoints = [...clearFoodStreetDoor, new THREE.Vector3(0, 0, -3.5), new THREE.Vector3(-19, 0, -3.5), new THREE.Vector3(autoWalkTarget.x, 0, autoWalkTarget.z)];
    const dx = autoWalkWaypoints[0].x - player.position.x, dz = autoWalkWaypoints[0].z - player.position.z;
    yaw = Math.atan2(-dx, -dz);
    findSchool.innerHTML = "🏫 Walking to the school gate…";
    if (findCulture) findCulture.innerHTML = "🌏 Explore Culture Street <span>three stalls · three stories</span>";
  });
  findCulture?.addEventListener("click", onFindCultureStreet);
  function onFindFood() {
    mapRouteActive = false;
    if (insideRoom) leaveRoom();
    hidePlace();
    autoWalkTarget = landmarks.find(place => place.id === "noodle-house");
    autoWalkWaypoints = [new THREE.Vector3(0, 0, -3.5), new THREE.Vector3(32, 0, -3.5), new THREE.Vector3(autoWalkTarget.x, 0, autoWalkTarget.z)];
    const dx = autoWalkWaypoints[0].x - player.position.x, dz = autoWalkWaypoints[0].z - player.position.z;
    yaw = Math.atan2(-dx, -dz);
    if (findSchool) findSchool.innerHTML = "🥟 Walking to Shanghai Food Street…";
  }
  window.addEventListener("world:find-food", onFindFood);
  function onFindCultureStreet() {
    mapRouteActive = false;
    if (insideRoom) leaveRoom();
    hidePlace();
    autoWalkTarget = landmarks.find(place => place.id === "street-pho");
    // Go around the noodle house, then follow the marked promenade into the
    // three-stall market instead of steering through solid building geometry.
    autoWalkWaypoints = [new THREE.Vector3(0, 0, -3.5), new THREE.Vector3(40.6, 0, -3.5), new THREE.Vector3(40.6, 0, -24.2), new THREE.Vector3(18, 0, -24.2)];
    const dx = autoWalkWaypoints[0].x - player.position.x, dz = autoWalkWaypoints[0].z - player.position.z;
    yaw = Math.atan2(-dx, -dz);
    const findCulture = document.querySelector("[data-find-culture]");
    if (findCulture) findCulture.textContent = "Walking to the Cultural Street…";
  }
  window.addEventListener("world:find-culture", onFindCultureStreet);

  function findMapPath(place) {
  const min = -56, step = 1.4, side = 81, total = side * side;
    const coordinate = index => min + index * step;
    const point = index => ({ x: coordinate(index % side), z: coordinate(Math.floor(index / side)) });
    const toIndex = (x, z) => THREE.MathUtils.clamp(Math.round((z - min) / step), 0, side - 1) * side + THREE.MathUtils.clamp(Math.round((x - min) / step), 0, side - 1);
    const blocked = index => {
      const p = point(index);
      if (isBlockedOutdoor(p.x, p.z, 0.55)) return true;
      return buildingFootprints.some(building => {
        if (Math.abs(p.x - building.x) >= building.halfX || Math.abs(p.z - building.z) >= building.halfZ) return false;
        return !(place.roomId && place.roomId === building.roomId && Math.hypot(p.x - place.x, p.z - place.z) <= 2.2);
      });
    };
    let start = toIndex(player.position.x, player.position.z);
    if (blocked(start)) {
      let closest = null;
      for (let radius = 1; radius <= 5 && closest === null; radius++) {
        for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
          if (Math.abs(dx) !== radius && Math.abs(dz) !== radius) continue;
          const candidate = toIndex(player.position.x + dx * step, player.position.z + dz * step);
          if (!blocked(candidate)) { closest = candidate; break; }
        }
      }
      if (closest === null) return null;
      start = closest;
    }
    const targetBlocked = isBlockedOutdoor(place.x, place.z, 0.55);
    const goalRadius = targetBlocked ? 7.1 : 1.7;
    const parents = new Int32Array(total); parents.fill(-2);
    const queue = new Int32Array(total); let read = 0, write = 0;
    queue[write++] = start; parents[start] = -1;
    let goal = null, best = start, bestDistance = Infinity;
    while (read < write) {
      const current = queue[read++], p = point(current);
      const distance = Math.hypot(place.x - p.x, place.z - p.z);
      if (distance < bestDistance) { best = current; bestDistance = distance; }
      if (distance <= goalRadius) { goal = current; break; }
      const xIndex = current % side, zIndex = Math.floor(current / side);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = xIndex + dx, nz = zIndex + dz;
        if (nx < 0 || nx >= side || nz < 0 || nz >= side) continue;
        const next = nz * side + nx;
        if (parents[next] !== -2 || blocked(next)) continue;
        parents[next] = current; queue[write++] = next;
      }
    }
    if (goal === null) { if (bestDistance > 9.5) return null; goal = best; }
    const nodes = [];
    for (let current = goal; current !== -1; current = parents[current]) nodes.push(point(current));
    nodes.reverse();
    const waypoints = [];
    for (let i = 1; i < nodes.length; i++) {
      const previous = nodes[i - 1], current = nodes[i], next = nodes[i + 1];
      if (next && Math.sign(current.x - previous.x) === Math.sign(next.x - current.x) && Math.sign(current.z - previous.z) === Math.sign(next.z - current.z)) continue;
      waypoints.push(new THREE.Vector3(current.x, 0, current.z));
    }
    return { end: nodes[nodes.length - 1], waypoints };
  }

  function startMapWalk(place) {
    if (insideRoom) leaveRoom();
    hidePlace();
    if (place.instantEnter && place.roomId) {
      if (worldMapPanel) worldMapPanel.hidden = true;
      worldMapButton?.setAttribute("aria-expanded", "false");
      enterRoom(place.roomId);
      return;
    }
    if (place.id === "skybridge") {
      onSkybridgeLevel = true;
      player.position.set(0, 3.6, -10.5);
      player.userData.horizontalVelocity?.set(0, 0, 0);
      yaw = Math.PI;
      worldMapStatus.textContent = "Arrived at Lujiazui Circular Skybridge. Enjoy the skyline view!";
      return;
    }
    if (onSkybridgeLevel) {
      onSkybridgeLevel = false;
      player.position.y = 0;
    }
    const path = findMapPath(place);
    if (!path) {
      mapRouteActive = false;
      worldMapStatus.textContent = "Couldn’t find a clear route. Walk into the plaza and try again.";
      return;
    }
    mapRouteActive = true;
    autoWalkTarget = { ...place, x: path.end.x, z: path.end.z };
    autoWalkWaypoints = path.waypoints;
    worldMapStatus.textContent = `Walking to ${place.name}. Use your joystick or WASD to stop and take over.`;
    const first = autoWalkWaypoints[0] || autoWalkTarget;
    yaw = Math.atan2(-(first.x - player.position.x), -(first.z - player.position.z));
  }

  worldMapButton?.addEventListener("click", () => {
    const opening = worldMapPanel.hidden;
    worldMapPanel.hidden = !opening;
    worldMapButton.setAttribute("aria-expanded", String(opening));
  });
  worldMapPanel?.querySelector("[data-world-map-close]")?.addEventListener("click", () => {
    worldMapPanel.hidden = true;
    worldMapButton?.setAttribute("aria-expanded", "false");
  });
  worldMapList?.addEventListener("click", event => {
    const button = event.target.closest("[data-map-place]");
    if (!button) return;
    const place = mapPlaces.find(item => item.id === button.dataset.mapPlace);
    if (place) startMapWalk(place);
  });
  function onWorldMapPlaceRequest(event) {
    const place = mapPlaces.find(item => item.id === event.detail?.id);
    if (place) startMapWalk(place);
  }
  window.addEventListener("world:map-place", onWorldMapPlaceRequest);

  let scenicMode = false;
  const scenicToggleBtn = document.querySelector("#world-scenic-toggle");
  const scenicBanner = document.querySelector("#world-scenic-banner");
  const scenicExitBtn = document.querySelector("#world-scenic-exit");

  // Audio BGM & SFX controller
  const audioToggleBtn = document.querySelector("#world-audio-toggle");
  function updateAudioButton() {
    if (!audioToggleBtn) return;
    if (audio.isMuted) {
      audioToggleBtn.innerHTML = "🔇 Sound: OFF";
      audioToggleBtn.classList.remove("is-active");
      audioToggleBtn.title = "Unmute Music & Sound (开启背景音乐)";
    } else {
      audioToggleBtn.innerHTML = "🎵 Sound: ON";
      audioToggleBtn.classList.add("is-active");
      audioToggleBtn.title = "Mute Music & Sound (静音背景音乐)";
    }
  }
  updateAudioButton();
  audioToggleBtn?.addEventListener("click", () => {
    audio.toggleMute();
    updateAudioButton();
    showToast(audio.isMuted() ? "🔇 Sound muted" : "🎵 Sound ON", "info", 1800);
  });

  // Clean "More" Popover Menu Toggle (keeps Social World top HUD clean and readable!)
  const moreToggleBtn = document.querySelector("#world-more-toggle");
  const moreMenuEl = document.querySelector("#world-more-menu");
  function setMoreMenuOpen(open) {
    if (!moreMenuEl) return;
    moreMenuEl.hidden = !open;
    moreToggleBtn?.classList.toggle("is-active", open);
    moreToggleBtn?.setAttribute("aria-expanded", String(open));
  }
  moreToggleBtn?.addEventListener("click", event => {
    event.stopPropagation();
    moreToggleBtn.blur();
    setMoreMenuOpen(moreMenuEl?.hidden !== false);
  });
  moreMenuEl?.addEventListener("click", event => {
    const item = event.target.closest(".world-more-item");
    if (!item) return;
    item.blur();
    // Keep menu open only when toggling Sound/Camera/Sky so players can tap through quickly
    if (!["world-audio-toggle", "world-camera-mode-toggle", "world-sky-toggle"].includes(item.id)) {
      setMoreMenuOpen(false);
    }
  });
  document.addEventListener("click", event => {
    if (moreMenuEl && !moreMenuEl.hidden && !event.target.closest(".world-more-wrap")) setMoreMenuOpen(false);
  });

  // Shanghai Heritage Postcard Photo Mode controller
  const photoToggleBtn = document.querySelector("#world-photo-toggle");
  photoToggleBtn?.addEventListener("click", () => {
    audio.playClick();
    // Render current frame cleanly before taking snapshot
    renderer.render(scene, camera);
    const postcardUrl = postcardGen.captureShanghaiPostcard(renderer.domElement, getProfile());
    postcardGen.openShareModal(
      postcardUrl,
      "上海纪念明信片 · Shanghai Heritage Postcard",
      `worldmates-shanghai-${Date.now()}.png`
    );
  });

  // Start BGM on first user interaction (browser autoplay policy requirement)
  function startAudioOnFirstGesture() {
    audio.startBgm();
    window.removeEventListener("pointerdown", startAudioOnFirstGesture);
    window.removeEventListener("keydown", startAudioOnFirstGesture);
  }
  window.addEventListener("pointerdown", startAudioOnFirstGesture, { once: true });
  window.addEventListener("keydown", startAudioOnFirstGesture, { once: true });

  // Fullscreen controller: click-to-fullscreen & HUD toggle with smooth viewport scaling
  const worldFrame = canvas.parentElement;
  const fullscreenToggleBtn = document.querySelector("#world-fullscreen-toggle");
  const fullscreenPrompt = document.querySelector("#world-fullscreen-prompt");
  const fullscreenPromptClose = document.querySelector("#world-fullscreen-prompt-close");

  let isFullscreen = false;
  let userManuallyExitedFs = false;

  function isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement ||
      worldFrame?.classList.contains("is-fullscreen") ||
      document.body.classList.contains("game-fullscreen")
    );
  }

  function updateFullscreenUI(active) {
    isFullscreen = active;
    if (active) {
      worldFrame?.classList.add("is-fullscreen");
      document.body.classList.add("game-fullscreen");
      if (fullscreenToggleBtn) {
        fullscreenToggleBtn.innerHTML = "🗗 Exit Fullscreen";
        fullscreenToggleBtn.classList.add("is-active");
        fullscreenToggleBtn.title = "Exit Fullscreen (Esc)";
      }
      if (fullscreenPrompt) {
        fullscreenPrompt.hidden = true;
      }
    } else {
      worldFrame?.classList.remove("is-fullscreen");
      document.body.classList.remove("game-fullscreen");
      if (fullscreenToggleBtn) {
        fullscreenToggleBtn.innerHTML = "⛶ Fullscreen";
        fullscreenToggleBtn.classList.remove("is-active");
        fullscreenToggleBtn.title = "Fullscreen";
      }
    }
    resize();
    setTimeout(resize, 60);
    setTimeout(resize, 200);
  }

  async function enterFullscreen() {
    userManuallyExitedFs = false;
    updateFullscreenUI(true);
    try {
      if (worldFrame?.requestFullscreen) {
        await worldFrame.requestFullscreen();
      } else if (worldFrame?.webkitRequestFullscreen) {
        await worldFrame.webkitRequestFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // If native fullscreen is restricted in iframe/browser policy, CSS fullscreen class is already active
    }
  }

  async function exitFullscreen() {
    userManuallyExitedFs = true;
    updateFullscreenUI(false);
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      }
    } catch {
      // Class fallback handled
    }
  }

  function toggleFullscreen() {
    if (isFullscreenActive()) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }

  function handleFullscreenChange() {
    const nativeActive = Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    if (!nativeActive && isFullscreenActive() && !userManuallyExitedFs) {
      userManuallyExitedFs = true;
      updateFullscreenUI(false);
    } else if (nativeActive) {
      updateFullscreenUI(true);
    }
  }

  document.addEventListener("fullscreenchange", handleFullscreenChange);
  document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

  fullscreenToggleBtn?.addEventListener("click", () => {
    toggleFullscreen();
  });

  fullscreenPrompt?.addEventListener("click", (e) => {
    if (e.target?.closest?.("#world-fullscreen-prompt-close")) {
      e.stopPropagation();
      userManuallyExitedFs = true;
      fullscreenPrompt.hidden = true;
      return;
    }
    enterFullscreen();
  });

  fullscreenPromptClose?.addEventListener("click", (e) => {
    e.stopPropagation();
    userManuallyExitedFs = true;
    if (fullscreenPrompt) fullscreenPrompt.hidden = true;
  });

  // Floating Interactive Skybridge Escalator & Lift HUD button
  const skybridgeLiftBtn = document.createElement("button");
  skybridgeLiftBtn.id = "world-skybridge-lift-btn";
  skybridgeLiftBtn.className = "skybridge-lift-hud";
  skybridgeLiftBtn.type = "button";
  skybridgeLiftBtn.hidden = true;
  canvas.parentElement.appendChild(skybridgeLiftBtn);

  function useSkybridgeElevator() {
    if (onSkybridgeLevel) {
      onSkybridgeLevel = false;
      player.position.set(0, 0, -2.4);
      player.userData.horizontalVelocity?.set(0, 0, 0);
      yaw = 0;
      playChime("fortune");
    } else {
      onSkybridgeLevel = true;
      checkTriggerShanghaiQuest("skybridge");
      player.position.set(0, 3.6, -10.5);
      player.userData.horizontalVelocity?.set(0, 0, 0);
      yaw = Math.PI;
      playChime("fortune");
    }
  }

  skybridgeLiftBtn.addEventListener("click", useSkybridgeElevator);

  // Floating Interactive NPC Chat Prompt HUD Button
  const npcPromptBtn = document.createElement("button");
  npcPromptBtn.id = "world-npc-prompt-btn";
  npcPromptBtn.className = "npc-interact-hud";
  npcPromptBtn.type = "button";
  npcPromptBtn.hidden = true;
  canvas.parentElement.appendChild(npcPromptBtn);

  let nearbyNpc = null;
  function speakWithNearbyNpc() {
    if (!nearbyNpc) return;
    ambientNpcSystem.speakNpc(nearbyNpc);
    checkTriggerShanghaiQuest("npc");
    addNpcFriendship(nearbyNpc.data.id, 10, nearbyNpc.data.name);
    voiceStudio?.open({ npc: nearbyNpc.data });
  }

  npcPromptBtn.addEventListener("click", speakWithNearbyNpc);

  // Floating Interactive Heritage Tram Boarding / Disembark HUD Button
  const tramHudBtn = document.createElement("button");
  tramHudBtn.id = "world-tram-hud-btn";
  tramHudBtn.className = "tram-hud-pill";
  tramHudBtn.type = "button";
  tramHudBtn.hidden = true;
  canvas.parentElement.appendChild(tramHudBtn);

  function toggleTramRide() {
    if (isRidingTram) {
      disembarkTram();
    } else {
      boardTram();
    }
  }

  function boardTram() {
    isRidingTram = true;
    onSkybridgeLevel = false;
    skybridgeLiftBtn.hidden = true;
    activeEmote = "Sit";
    avatar.setAnimation("Sit");
    audio.playTramChime();
    showQuestToast("🚋 已登上南京路观光铛铛车！沿途尽情欣赏上海江景街色。按 [E] 或 [Space] 下车。");
    tramHudBtn.innerHTML = "<span>⬇</span> 离开铛铛车 · Disembark Tram <small style='opacity:0.8;font-size:11px;margin-left:4px;'>[E / Space]</small>";
  }

  function disembarkTram() {
    isRidingTram = false;
    activeEmote = null;
    avatar.setAnimation("Idle");
    audio.playClick();
    // Safely exit to sidewalk next to the tram
    const exitOffset = new THREE.Vector3(2.6, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), heritageTram.rotation.y);
    player.position.set(heritageTram.position.x + exitOffset.x, 0, heritageTram.position.z + exitOffset.z);
    player.userData.horizontalVelocity?.set(0, 0, 0);
    showQuestToast("🚋 已到达街道地面！随时可在各站点再次登车。");
    tramHudBtn.hidden = true;
  }

  tramHudBtn.addEventListener("click", toggleTramRide);

  // Floating Contextual Action & Sit HUD Bar (Works inside EVERY house AND outdoors!)
  const worldActionDock = document.createElement("div");
  worldActionDock.className = "world-action-dock";
  const interactPromptBtn = document.createElement("button");
  interactPromptBtn.id = "world-interact-prompt-btn";
  interactPromptBtn.className = "world-action-pill is-primary";
  interactPromptBtn.type = "button";
  interactPromptBtn.hidden = true;
  const sitPromptBtn = document.createElement("button");
  sitPromptBtn.id = "world-sit-prompt-btn";
  sitPromptBtn.className = "world-action-pill is-sit";
  sitPromptBtn.type = "button";
  sitPromptBtn.hidden = true;
  const eatPromptBtn = document.createElement("button");
  eatPromptBtn.id = "world-eat-btn";
  eatPromptBtn.className = "world-action-pill is-eat";
  eatPromptBtn.type = "button";
  eatPromptBtn.hidden = true;
  worldActionDock.append(interactPromptBtn, sitPromptBtn, eatPromptBtn);
  canvas.parentElement.appendChild(worldActionDock);

  // ==========================================================================
  // REAL 3D SERVED FOOD & DRINK PROPS + FLOATING CHINESE NAME + EAT/DRINK LOOP
  // ==========================================================================
  let activeServedFood = null; // { group, meshGroup, dish, pinyin, meaning, emoji, isDrink, bitesLeft, roomId }

  function createFoodLabelSprite(emoji, dish, pinyin, meaning) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 148;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(15, 23, 30, 0.90)";
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(8, 8, 496, 132, 24);
    else ctx.rect(8, 8, 496, 132);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 44px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${emoji || "🍽️"} ${dish}`, 256, 52, 470);
    ctx.fillStyle = "#fde68a";
    ctx.font = '700 24px "DM Sans", sans-serif';
    ctx.fillText([pinyin, meaning].filter(Boolean).join(" · "), 256, 106, 470);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(1.85, 0.54, 1);
    sp.position.y = 0.68;
    return sp;
  }

  function build3DFoodMesh(dish, isDrink) {
    const g = new THREE.Group();
    const text = String(dish || "");
    const plateMat = new THREE.MeshStandardMaterial({ color: "#fffdf8", roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: "#e0f7fa", transparent: true, opacity: 0.72, roughness: 0.1 });
    if (/莫吉托|日落|气泡|特调|啤酒|威士忌/.test(text)) {
      // Glowing Neon Shanghai Cocktail Glass with lime & straw!
      const col = /日落/.test(text) ? "#ff6b35" : /青提|莫吉托/.test(text) ? "#34d399" : /啤酒/.test(text) ? "#f59e0b" : /威士忌/.test(text) ? "#d97706" : "#ec4899";
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.09, 0.14, 12), glassMat);
      stem.position.y = 0.07; g.add(stem);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.28, 16), glassMat);
      cup.position.y = 0.26; g.add(cup);
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.08, 0.21, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.15 }));
      liq.position.y = 0.24; g.add(liq);
      const lime = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 12), new THREE.MeshStandardMaterial({ color: "#4ade80" }));
      lime.position.set(0.11, 0.39, 0); lime.rotation.z = 0.6; g.add(lime);
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8), new THREE.MeshBasicMaterial({ color: "#00f0ff" }));
      straw.position.set(-0.04, 0.34, 0); straw.rotation.z = -0.22; g.add(straw);
    } else if (isDrink || /咖啡|拿铁|冷萃|茶|奶|豆浆|水/.test(text)) {
      // Specialty Shanghai Café Cup / Boba with saucer, foam & straw!
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.03, 18), plateMat);
      saucer.position.y = 0.015; g.add(saucer);
      const isBoba = /奶茶|葡萄|芋圆/.test(text);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, isBoba ? 0.30 : 0.22, 16), isBoba ? glassMat : plateMat);
      cup.position.y = isBoba ? 0.17 : 0.13; g.add(cup);
      const liquidCol = /抹茶|开心果/.test(text) ? "#84cc16" : /葡萄/.test(text) ? "#a855f7" : /茶/.test(text) ? "#65a30d" : "#6f4e37";
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, isBoba ? 0.24 : 0.17, 14), new THREE.MeshStandardMaterial({ color: liquidCol, roughness: 0.3 }));
      liq.position.y = isBoba ? 0.16 : 0.14; g.add(liq);
      const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.03, 14), new THREE.MeshStandardMaterial({ color: "#fff5e4", roughness: 0.5 }));
      foam.position.y = isBoba ? 0.29 : 0.23; g.add(foam);
      const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), new THREE.MeshStandardMaterial({ color: "#e878a1" }));
      straw.position.set(0.03, 0.27, 0); straw.rotation.z = 0.18; g.add(straw);
    } else if (/包|饺/.test(text)) {
      // Steaming Bamboo Basket with Plump Shanghai Xiaolongbao / Shengjianbao!
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.12, 18), new THREE.MeshStandardMaterial({ color: "#d4a359", roughness: 0.7 }));
      basket.position.y = 0.06; g.add(basket);
      const bunMat = new THREE.MeshStandardMaterial({ color: /生煎/.test(text) ? "#f5d79b" : "#fff9ed", roughness: 0.65 });
      for (const [bx, bz] of [[0, 0], [0.11, 0.06], [-0.11, 0.06], [0, -0.11]]) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), bunMat);
        bun.scale.set(1, 0.78, 1);
        bun.position.set(bx, 0.15, bz);
        g.add(bun);
      }
    } else if (/酥|牛角|蛋挞|月饼|蛋糕|面包/.test(text)) {
      // Porcelain Plate with Golden Shanghai Bakery Pastry!
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.03, 20), plateMat);
      plate.position.y = 0.015; g.add(plate);
      const pastry = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.055, 10, 18), new THREE.MeshStandardMaterial({ color: "#d98c36", roughness: 0.55 }));
      pastry.rotation.x = Math.PI / 2; pastry.position.y = 0.08; g.add(pastry);
      const glaze = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshStandardMaterial({ color: "#f6c96e", roughness: 0.35 }));
      glaze.position.y = 0.10; g.add(glaze);
    } else {
      // Steaming Ceramic Bowl of Shanghai Noodles / Rice / Street Food + Chopsticks!
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.13, 0.16, 18), new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.35 }));
      bowl.position.y = 0.08; g.add(bowl);
      const contents = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 16), new THREE.MeshStandardMaterial({ color: "#f7dfb4", roughness: 0.6 }));
      contents.position.y = 0.14; g.add(contents);
      const topping = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: "#22c55e" }));
      topping.scale.set(1.6, 0.45, 1.6); topping.position.y = 0.175; g.add(topping);
      for (const cz of [-0.03, 0.03]) {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.42, 6), new THREE.MeshStandardMaterial({ color: "#78350f" }));
        stick.rotation.z = Math.PI / 2 - 0.12;
        stick.position.set(0.08, 0.20, cz);
        g.add(stick);
      }
    }
    return g;
  }

  function clearServedFood() {
    if (!activeServedFood) return;
    scene.remove(activeServedFood.group);
    activeServedFood = null;
    eatPromptBtn.hidden = true;
  }

  function updateEatButton() {
    if (!activeServedFood) {
      eatPromptBtn.hidden = true;
      return;
    }
    const { emoji, dish, pinyin, isDrink, bitesLeft } = activeServedFood;
    const verb = isDrink ? "Drink · 喝" : "Eat · 吃";
    eatPromptBtn.hidden = false;
    eatPromptBtn.innerHTML = `<span>${emoji || (isDrink ? "🥤" : "🍽️")}</span> ${verb} <b lang="zh">${escapeHtml(dish)}</b>${pinyin ? ` (${escapeHtml(pinyin)})` : ""} · ${bitesLeft} left <small>G / Click</small>`;
  }

  function spawnServedFoodItem({ dish, pinyin = "", meaning = "", emoji = "🍽️", isDrink = false }) {
    clearServedFood();
    const group = new THREE.Group();
    const meshGroup = build3DFoodMesh(dish, isDrink);
    const labelSprite = createFoodLabelSprite(emoji, dish, pinyin, meaning);
    group.add(meshGroup, labelSprite);

    const activeLayer = insideRoom ? insideRoom.layer : 0;
    group.traverse(obj => obj.layers.set(activeLayer));

    // Place cleanly right in front of the player at table / comfortable dining height
    const fwdX = Math.sin(player.rotation.y);
    const fwdZ = Math.cos(player.rotation.y);
    const baseY = insideRoom ? 0.88 : getOutdoorGroundHeight(player.position.x, player.position.z) + 0.86;
    group.position.set(player.position.x + fwdX * 0.82, baseY, player.position.z + fwdZ * 0.82);
    scene.add(group);

    activeServedFood = {
      group,
      meshGroup,
      dish,
      pinyin,
      meaning,
      emoji,
      isDrink: Boolean(isDrink),
      bitesLeft: 3,
      roomId: insideRoom?.id || null
    };
    updateEatButton();
    speakMandarin(dish);
  }

  function takeBiteOrSip() {
    if (!activeServedFood) return;
    const item = activeServedFood;
    if (item.isDrink) audio.playSip();
    else audio.playCrunch();

    item.bitesLeft--;
    const phrases = item.isDrink
      ? [
          { zh: `这杯${item.dish}真香！`, py: `Zhè bēi ${item.pinyin || item.dish} zhēn xiāng!`, en: `This ${item.meaning || item.dish} smells amazing!` },
          { zh: `太好喝了！干杯！`, py: `Tài hǎohē le! Gānbēi!`, en: `So delicious! Cheers!` },
          { zh: `喝完了，谢谢！`, py: `Hē wán le, xièxie!`, en: `Finished drinking, thank you!` }
        ]
      : [
          { zh: `这个${item.dish}真香！`, py: `Zhège ${item.pinyin || item.dish} zhēn xiāng!`, en: `This ${item.meaning || item.dish} smells delicious!` },
          { zh: `太好吃了！`, py: `Tài hǎochī le!`, en: `So tasty!` },
          { zh: `吃饱了，谢谢！`, py: `Chībǎo le, xièxie!`, en: `I'm full, thank you!` }
        ];
    const p = phrases[Math.min(2, 2 - item.bitesLeft)];
    showPlayerSpeechBubble(p.zh, p.py);
    speakMandarin(p.zh);
    if (activeEmote !== "Sit") playEmote("Wave");

    if (item.bitesLeft > 0) {
      // Visually shrink the 3D food/drink with each bite/sip!
      const s = 0.52 + (item.bitesLeft / 3) * 0.48;
      item.meshGroup.scale.setScalar(s);
      const fresh = getProfile();
      updateProfile({ xp: (fresh.xp || 0) + 4 });
      showQuestToast(`${item.emoji} ${p.zh} (${p.en}) · +4 XP`);
      updateEatButton();
    } else {
      audio.playCoinSound();
      const fresh = getProfile();
      updateProfile({ xp: (fresh.xp || 0) + 10, coins: (fresh.coins || 0) + 3 });
      showQuestToast(`🎉 Finished ${item.emoji} ${item.dish} (${item.meaning || ""})! ${p.zh} · +10 XP · +3 Coins!`);
      clearServedFood();
    }
  }

  eatPromptBtn.addEventListener("click", () => {
    takeBiteOrSip();
  });

  let nearbyStation = null;
  let nearbyOutdoorPlace = null;
  let nearbySeatLabel = null;
  let nearIndoorExit = false;
  let activeSeatY = 0;

  function triggerNearbyInteraction() {
    if (insideRoom && nearIndoorExit) {
      audio.playClick();
      leaveRoom();
      return true;
    }
    const target = insideRoom ? nearbyStation : nearbyOutdoorPlace;
    if (!target) return false;
    audio.playClick();
    if (target.route === "school") {
      hidePlace();
      rewardWorldVisit(target.id);
      window.dispatchEvent(new CustomEvent("lantern:open-school", {
        detail: { tab: target.schoolTab, cultureSpot: target.cultureSpot, huntSpot: target.huntId, machineId: target.machineId }
      }));
      return true;
    }
    showPlace(target);
    return true;
  }

  interactPromptBtn.addEventListener("click", triggerNearbyInteraction);
  sitPromptBtn.addEventListener("click", () => {
    audio.playClick();
    playEmote("Sit");
  });

  window.addEventListener("keydown", event => {
    if (event.target?.closest?.("button, a, input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
    if (!tramHudBtn.hidden && (event.code === "KeyE" || event.key === "e" || event.key === "E")) {
      toggleTramRide();
      return;
    }
    if (isRidingTram && (event.code === "Space" || event.key === " ")) {
      disembarkTram();
      return;
    }
    if (!skybridgeLiftBtn.hidden && (event.code === "KeyE" || event.key === "e" || event.key === "E")) {
      useSkybridgeElevator();
      return;
    }
    if (!npcPromptBtn.hidden && nearbyNpc && (event.code === "KeyE" || event.key === "e" || event.key === "E")) {
      speakWithNearbyNpc();
      return;
    }
    if (!sitPromptBtn.hidden && !event.repeat && (event.code === "KeyF" || event.key === "f" || event.key === "F")) {
      playEmote("Sit");
      return;
    }
    if (!interactPromptBtn.hidden && !event.repeat && (event.code === "KeyE" || event.key === "e" || event.key === "E")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      triggerNearbyInteraction();
      return;
    }
  });

  // Shanghai Metropolis Explorer Quest System
  const questHud = document.querySelector("#shanghai-quest-hud");
  const questProgress = document.querySelector("#shanghai-quest-progress");
  const stepSkybridgeEl = document.querySelector("#quest-step-skybridge");
  const stepNpcEl = document.querySelector("#quest-step-npc");
  const stepAptEl = document.querySelector("#quest-step-apartment");
  const questRewardEl = document.querySelector("#shanghai-quest-reward");

  function updateShanghaiQuestHUD() {
    if (!questHud) return;
    const profile = getProfile();
    const q = profile.shanghaiQuest || { skybridge: false, npc: false, apartment: false, completed: false };
    let count = 0;
    if (q.skybridge) {
      count++;
      stepSkybridgeEl?.classList.add("is-done");
      if (stepSkybridgeEl) stepSkybridgeEl.querySelector(".step-check").textContent = "✓";
    }
    if (q.npc) {
      count++;
      stepNpcEl?.classList.add("is-done");
      if (stepNpcEl) stepNpcEl.querySelector(".step-check").textContent = "✓";
    }
    if (q.apartment) {
      count++;
      stepAptEl?.classList.add("is-done");
      if (stepAptEl) stepAptEl.querySelector(".step-check").textContent = "✓";
    }

    if (questProgress) questProgress.textContent = `${count}/3`;
    if (q.completed) {
      questHud.classList.add("is-completed");
      if (questRewardEl) questRewardEl.textContent = "🏆 Quest Complete! Shanghai Urban Explorer";
    }
  }

  function showQuestToast(msg, isBig = false) {
    const host = canvas.parentElement || document.body;
    const existing = host.querySelector(".shanghai-quest-toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className = "shanghai-quest-toast";
    toast.innerHTML = msg;
    if (isBig) toast.style.borderColor = "#4ade80";
    host.appendChild(toast);
    setTimeout(() => toast.remove(), 3400);
  }

  function checkTriggerShanghaiQuest(step) {
    const res = rewardShanghaiQuest(step);
    if (!res) return;
    updateShanghaiQuestHUD();
    if (res.justCompleted) {
      audio.playLevelUpSound();
      showQuestToast("🎉 全部完成！荣获【城市探索家】称号！+60 XP · +20 Coins", true);
    } else {
      audio.playCoinSound();
      const stepNames = {
        skybridge: "登上世纪天桥",
        npc: "与上海市民对话",
        apartment: "入住江景天际公寓"
      };
      showQuestToast(`✨ 达成目标：${stepNames[step]}！+${res.xpReward} XP`);
    }
  }

  updateShanghaiQuestHUD();

  const cameraModeBtn = document.querySelector("#world-camera-mode-toggle");
  const skyToggleBtn = document.querySelector("#world-sky-toggle");
  const quickChatBtn = document.querySelector("#world-quick-chat-toggle");
  const scenicSpotTitle = document.querySelector("#scenic-spot-title");
  const scenicSpotDesc = document.querySelector("#scenic-spot-desc");
  const scenicSpotTabs = document.querySelector("#scenic-spot-tabs");

  const CAMERA_MODES = ["third", "first", "selfie", "drone"];
  const CAMERA_MODE_LABELS = { third: "📷 3rd View", first: "👁️ 1st View", selfie: "🤳 Selfie View", drone: "🚁 Drone View" };
  const SKY_ICONS = { sunset: "🌇", night: "🌃", day: "☀️" };
  const CAMERA_MODE_TOASTS = {
    third: "📷 3rd-Person Follow View (Normal)",
    first: "👁️ 1st-Person Immersion — See Shanghai through your own eyes!",
    selfie: "🤳 Selfie View — Great for outfits, emotes & live Face Cam!",
    drone: "🚁 Aerial Drone View — Bird's-eye overview of Shanghai!"
  };
  let cameraMode = "third";

  function setCameraMode(nextMode) {
    cameraMode = CAMERA_MODES.includes(nextMode) ? nextMode : "third";
    if (cameraModeBtn) {
      cameraModeBtn.textContent = CAMERA_MODE_LABELS[cameraMode];
      cameraModeBtn.classList.toggle("is-active", cameraMode !== "third");
    }
    // Hide own avatar mesh in 1st-person so head/hair never blocks the eyes
    if (avatar?.root) avatar.root.visible = cameraMode !== "first";
    audio.playClick();
    showQuestToast(CAMERA_MODE_TOASTS[cameraMode]);
  }
  function cycleCameraMode() {
    if (scenicMode) exitScenicMode();
    const idx = CAMERA_MODES.indexOf(cameraMode);
    setCameraMode(CAMERA_MODES[(idx + 1) % CAMERA_MODES.length]);
  }
  cameraModeBtn?.addEventListener("click", cycleCameraMode);

  function cycleSkyMode() {
    const idx = SKY_MODES.indexOf(currentSkyMode);
    const next = SKY_MODES[(idx + 1) % SKY_MODES.length];
    paintShanghaiSky(next);
    if (skyToggleBtn) {
      skyToggleBtn.textContent = `Sky: ${SKY_LABELS[next]}`;
      skyToggleBtn.title = `Sky: ${SKY_LABELS[next]} (Key T)`;
    }
    if (bundFireworks) {
      const autoFw = next === "night";
      bundFireworks.setActive(autoFw);
      document.querySelector("#world-fireworks-toggle")?.classList.toggle("is-active", autoFw);
    }
    audio.playClick();
    showQuestToast(next === "night" ? `Sky: ${SKY_LABELS[next]} · 🎆 Bund Fireworks ON!` : `Sky: ${SKY_LABELS[next]}`);
  }
  skyToggleBtn?.addEventListener("click", cycleSkyMode);

  // Collapsible Quests Drawer & Clean Screen HUD Toggle (Key H)
  const questsToggleBtn = document.querySelector("#world-quests-toggle");
  const questsDrawer = document.querySelector("#world-quests-drawer");
  const questsCloseBtn = document.querySelector("#world-quests-close");
  const cleanHudBtn = document.querySelector("#world-clean-hud-toggle");
  const cleanHudRestoreBtn = document.querySelector("#world-clean-hud-restore");
  const privateChat = mountPrivateChat(worldFrame);
  const wordStudy = mountWordStudy(worldFrame);

  // Worldmates v16 Life & Play Systems: Mini-Game, Voice Speaking, Daily Chest & Fireworks, Unit 808 Decor, 3D Pet & E-Scooter
  const bobaRush = createBobaRushMiniGame(worldFrame);
  const bundFireworks = createBundFireworks(scene);
  const apartmentDecor = createApartmentDecorController(rooms.get("apartment"), worldFrame);
  const scooter = createScooterController(player);
  const petCompanion = createPetCompanion(scene, worldFrame);
  petCompanion.teleportNear(player.position);

  const voiceStudio = createVoiceSpeakingStudio(worldFrame, {
    onNpcSuccess: npc => {
      const lvInfo = addNpcFriendship(npc.id, 25, npc.name);
      showToast(`🎤 Spoken to ${npc.name}! +◉ 8 Coins · +15 XP · ❤️ +25 Friendship (Lv.${lvInfo.lv})`, "success", 3200);
    },
  });
  const dailyHub = createDailyAndFriendsHub(worldFrame, {
    onSpeakWithNpc: npc => voiceStudio.open({ npc }),
    onLaunchFireworks: () => {
      if (insideRoom) leaveRoom();
      if (currentSkyMode === "day") paintShanghaiSky("night");
      bundFireworks.triggerShow(5);
      document.querySelector("#world-fireworks-toggle")?.classList.add("is-active");
      showToast("🎆 Bund Night Fireworks launched over the Huangpu River!", "success", 2800);
    },
  });

  const dailyBadgeEl = document.querySelector("#world-daily-badge");
  function syncDailyBadge() {
    if (dailyBadgeEl) dailyBadgeEl.hidden = !isDailyChestReady();
  }
  syncDailyBadge();
  window.addEventListener("worldmates:daily-claimed", syncDailyBadge);
  window.addEventListener("lantern:profile", syncDailyBadge);

  document.querySelector("#world-minigame-toggle")?.addEventListener("click", () => {
    audio.playClick();
    bobaRush.open();
  });
  document.querySelector("#world-daily-toggle")?.addEventListener("click", () => {
    audio.playClick();
    dailyHub.open("daily");
  });
  const scooterToggleBtn = document.querySelector("#world-scooter-toggle");
  function toggleScooterRide() {
    audio.playClick();
    const nowRiding = scooter.toggle(Boolean(insideRoom));
    scooterToggleBtn?.classList.toggle("is-active", nowRiding);
  }
  scooterToggleBtn?.addEventListener("click", toggleScooterRide);
  document.querySelector("#world-voice-toggle")?.addEventListener("click", () => {
    audio.playClick();
    voiceStudio.open();
  });
  document.querySelector("#world-pet-toggle")?.addEventListener("click", () => {
    audio.playClick();
    petCompanion.open();
  });
  const fireworksToggleBtn = document.querySelector("#world-fireworks-toggle");
  function toggleBundFireworks() {
    audio.playClick();
    if (bundFireworks.active) {
      bundFireworks.setActive(false);
      fireworksToggleBtn?.classList.remove("is-active");
      showToast("🎆 Bund Fireworks paused.", "info", 1800);
    } else {
      bundFireworks.triggerShow(4);
      fireworksToggleBtn?.classList.add("is-active");
      showToast("🎆 Bund Fireworks Show ON! Look toward the Oriental Pearl skyline!", "success", 2800);
    }
  }
  fireworksToggleBtn?.addEventListener("click", toggleBundFireworks);
  document.querySelector("#world-decor-toggle")?.addEventListener("click", () => {
    audio.playClick();
    apartmentDecor.open();
  });

  // Worldmates v17: Neon Bar DJ Jukebox + Cozy 3D Blossom/Ember Atmosphere + Confetti Bursts
  const shanghaiAtmosphere = createShanghaiAtmosphere(scene);
  const clubJukebox = createClubJukebox(worldFrame, {
    onCelebrate: () => shanghaiAtmosphere.triggerConfetti(player.position, insideRoom ? insideRoom.layer : 0),
  });
  document.querySelector("#world-jukebox-toggle")?.addEventListener("click", () => {
    audio.playClick();
    clubJukebox.open();
  });
  window.addEventListener("worldmates:celebrate-burst", () => {
    shanghaiAtmosphere.triggerConfetti(player.position, insideRoom ? insideRoom.layer : 0);
  });
  let cleanHudMode = false;

  function setQuestsOpen(open) {
    if (!questsDrawer) return;
    questsDrawer.hidden = !open;
    questsToggleBtn?.classList.toggle("is-active", open);
  }
  questsToggleBtn?.addEventListener("click", () => {
    audio.playClick();
    setQuestsOpen(Boolean(questsDrawer?.hidden));
  });
  questsCloseBtn?.addEventListener("click", () => setQuestsOpen(false));

  function setCleanHud(active) {
    cleanHudMode = Boolean(active);
    worldFrame?.classList.toggle("clean-hud", cleanHudMode);
    if (cleanHudRestoreBtn) cleanHudRestoreBtn.hidden = !cleanHudMode;
    cleanHudBtn?.classList.toggle("is-active", cleanHudMode);
    if (cleanHudMode) {
      setQuestsOpen(false);
      privateChat.setOpen(false);
      wordStudy.setOpen(false);
      quickChatDrawer.hidden = true;
    }
  }
  cleanHudBtn?.addEventListener("click", () => {
    audio.playClick();
    setCleanHud(!cleanHudMode);
    if (cleanHudMode) showToast("👁️ UI hidden — tap 👁️ UI or press H to show again.", "info", 2400);
  });
  cleanHudRestoreBtn?.addEventListener("click", () => { audio.playClick(); setCleanHud(false); });

  // 5 Iconic Shanghai Scenic Viewpoints
  const SCENIC_SPOTS = {
    bund: {
      title: "🌸 THE BUND & ORIENTAL PEARL · 外滩江景",
      desc: "Gaze across the Huangpu River at the glowing Oriental Pearl Tower, Shanghai Tower & cruise boats.",
      getPose: t => ({ pos: [10 * Math.sin(t * 0.00018), 10.5 + Math.sin(t * 0.00025) * 0.5, -35 + Math.cos(t * 0.00018) * 2], look: [4 * Math.sin(t * 0.0001), 18, -125] })
    },
    skybridge: {
      title: "🌉 LUJIAZUI CIRCULAR SKYBRIDGE · 陆家嘴世纪天桥",
      desc: "Sweeping panoramic orbit high above the circular glass overpass and Nanjing Road Heritage Tram.",
      getPose: t => ({ pos: [20 * Math.cos(t * 0.00022), 14.5 + Math.sin(t * 0.0003) * 0.6, 20 * Math.sin(t * 0.00022)], look: [0, 3.6, 0] })
    },
    yugarden: {
      title: "🪷 YU GARDEN LOTUS PAVILION · 豫园荷风亭",
      desc: "Peaceful classical Chinese garden pavilion surrounded by blooming pink lotus flowers and lantern water.",
      getPose: t => ({ pos: [-22 + Math.sin(t * 0.00025) * 4.5, 6.2, 37 + Math.cos(t * 0.00025) * 2.5], look: [-22, 1.8, 28.5] })
    },
    wukang: {
      title: "🥐 WUKANG ROAD CAFÉ STREET · 武康路法式街角",
      desc: "Romantic French Concession red-brick bakery, striped bistro parasols, and leafy Shanghai avenues.",
      getPose: t => ({ pos: [-17 + Math.sin(t * 0.00022) * 3.5, 5.8, 16 + Math.cos(t * 0.00022) * 2.2], look: [-25.5, 2.2, 6.5] })
    },
    foodlane: {
      title: "🏮 SHANGHAI NIGHT MARKET & FOOD LANE · 城隍庙美食街",
      desc: "Glowing red lanterns, steaming soup dumplings, scallion noodles, and lively street food vendors.",
      getPose: t => ({ pos: [22 + Math.sin(t * 0.00025) * 4.0, 6.8, -18 + Math.cos(t * 0.00025) * 3.0], look: [24, 2.0, -30] })
    },
    nanjing: {
      title: "✨ NANJING ROAD PEDESTRIAN STREET · 南京路步行街",
      desc: "Towering vertical illuminated neon Chinese signboards, gleaming granite promenade, strolling crowds & the golden Wing On Clock Tower!",
      getPose: t => ({ pos: [-6 + Math.sin(t * 0.00018) * 3.0, 5.2 + Math.sin(t * 0.00025) * 0.3, 0.8 + 1.2 * Math.cos(t * 0.0002)], look: [-58, 7.2, 0] })
    }
  };
  let activeScenicSpot = "bund";

  function selectScenicSpot(spotId) {
    if (!SCENIC_SPOTS[spotId]) return;
    activeScenicSpot = spotId;
    if (scenicSpotTitle) scenicSpotTitle.textContent = SCENIC_SPOTS[spotId].title;
    if (scenicSpotDesc) scenicSpotDesc.textContent = SCENIC_SPOTS[spotId].desc;
    scenicSpotTabs?.querySelectorAll("[data-scenic-spot]").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.scenicSpot === spotId);
    });
    audio.playClick();
  }
  scenicSpotTabs?.addEventListener("click", event => {
    const btn = event.target.closest("[data-scenic-spot]");
    if (btn) selectScenicSpot(btn.dataset.scenicSpot);
  });

  // Walk & Talk with Friends: Quick Mandarin Speech Bubble Bar + 3D Floating Speech Sprite
  const QUICK_CHINESE_PHRASES = [
    { hanzi: "你好！很高兴认识你！", pinyin: "Nǐ hǎo! Hěn gāoxìng rènshi nǐ!", en: "Hi! Nice to meet you!" },
    { hanzi: "我们去喝咖啡吧！", pinyin: "Wǒmen qù hē kāfēi ba!", en: "Let's go get coffee!" },
    { hanzi: "这里的风景太美了！", pinyin: "Zhèlǐ de fēngjǐng tài měi le!", en: "The view here is so pretty!" },
    { hanzi: "一起去吃小笼包吧！", pinyin: "Yìqǐ qù chī xiǎolóngbāo ba!", en: "Let's eat soup dumplings!" },
    { hanzi: "请问这个多少钱？", pinyin: "Qǐngwèn zhège duōshǎo qián?", en: "How much is this?" },
    { hanzi: "这杯咖啡真好喝！", pinyin: "Zhè bēi kāfēi zhēn hǎohē!", en: "This coffee is delicious!" },
    { hanzi: "我们一起拍张照吧！", pinyin: "Wǒmen yìqǐ pāi zhāng zhào ba!", en: "Let's take a photo together!" },
    { hanzi: "谢谢你！再见！", pinyin: "Xièxie nǐ! Zàijiàn!", en: "Thank you! Goodbye!" },
  ];
  const quickChatDrawer = document.createElement("aside");
  quickChatDrawer.className = "quick-chinese-drawer";
  quickChatDrawer.hidden = true;
  quickChatDrawer.innerHTML = `<div class="quick-chat-head"><b>💬 Walk &amp; Talk in Mandarin · 边走边聊</b><button type="button" data-quick-chat-close aria-label="Close">×</button></div><div class="quick-chat-list">${QUICK_CHINESE_PHRASES.map((p, i) => `<button type="button" data-quick-phrase="${i}"><b lang="zh">${escapeHtml(p.hanzi)}</b><small>${escapeHtml(p.pinyin)} · ${escapeHtml(p.en)}</small></button>`).join("")}</div>`;
  canvas.parentElement.appendChild(quickChatDrawer);

  // 3D Floating Speech Bubble attached above the player's head
  const speechCanvas = document.createElement("canvas");
  speechCanvas.width = 512; speechCanvas.height = 144;
  const speechTexture = new THREE.CanvasTexture(speechCanvas);
  speechTexture.colorSpace = THREE.SRGBColorSpace;
  const speechSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: speechTexture, transparent: true, depthWrite: false, toneMapped: false }));
  speechSprite.scale.set(3.2, 0.9, 1);
  speechSprite.position.set(0, 3.05, 0);
  speechSprite.visible = false;
  for (let l = 0; l <= 24; l++) speechSprite.layers.enable(l);
  player.add(speechSprite);
  let speechBubbleTimer = 0;

  function showPlayerSpeechBubble(hanzi, pinyin) {
    const ctx = speechCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 144);
    ctx.fillStyle = "rgba(255, 252, 244, 0.96)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(14, 10, 484, 108, 28);
    else ctx.rect(14, 10, 484, 108);
    ctx.fill();
    ctx.strokeStyle = "#1e4332";
    ctx.lineWidth = 6;
    ctx.stroke();
    // Little pointer triangle
    ctx.fillStyle = "rgba(255, 252, 244, 0.96)";
    ctx.beginPath(); ctx.moveTo(238, 118); ctx.lineTo(274, 118); ctx.lineTo(256, 138); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#142b1e";
    ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(hanzi, 256, 48, 456);
    ctx.fillStyle = "#527360";
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(pinyin, 256, 90, 456);
    speechTexture.needsUpdate = true;
    speechSprite.visible = true;
    speechBubbleTimer = 5.0;
  }

  window.addEventListener("world:player-speech", event => {
    const txt = String(event.detail?.text || "").trim();
    if (!txt) return;
    showPlayerSpeechBubble(txt.slice(0, 42), String(event.detail?.name || getProfile().name || "You"));
  });

  function speakMandarinQuick(text) {
    speakMandarin(text);
  }

  quickChatBtn?.addEventListener("click", () => {
    quickChatDrawer.hidden = !quickChatDrawer.hidden;
    quickChatBtn.classList.toggle("is-active", !quickChatDrawer.hidden);
    audio.playClick();
  });
  quickChatDrawer.querySelector("[data-quick-chat-close]")?.addEventListener("click", () => {
    quickChatDrawer.hidden = true;
    quickChatBtn?.classList.remove("is-active");
  });
  quickChatDrawer.addEventListener("click", event => {
    const btn = event.target.closest("[data-quick-phrase]");
    if (!btn) return;
    const phrase = QUICK_CHINESE_PHRASES[Number(btn.dataset.quickPhrase)];
    if (!phrase) return;
    showPlayerSpeechBubble(phrase.hanzi, phrase.pinyin);
    speakMandarinQuick(phrase.hanzi);
    playEmote("Wave");
    const fresh = getProfile();
    updateProfile({ xp: (fresh.xp || 0) + 3 });
    showQuestToast(`💬 ${phrase.hanzi} (${phrase.en}) · +3 XP`);
    // Also populate Plaza Chat if connected so friends see it
    const chatInput = document.querySelector("[data-chat-input]");
    const chatForm = document.querySelector("[data-chat-form]");
    if (chatInput && !chatInput.disabled && chatForm) {
      chatInput.value = `${phrase.hanzi} (${phrase.en})`;
      chatForm.requestSubmit?.();
    }
    quickChatDrawer.hidden = true;
    quickChatBtn?.classList.remove("is-active");
  });

  function onQuickChatEvent(e) {
    const d = e.detail;
    if (!d?.zh) return;
    showPlayerSpeechBubble(d.zh, d.py || "");
    playEmote("Celebrate");
    showQuestToast(`${d.emoji || "💬"} ${d.zh}${d.en ? ` (${d.en})` : ""}`);
  }
  window.addEventListener("world:quick-chat", onQuickChatEvent);

  function enterScenicMode(spotId) {
    if (spotId && SCENIC_SPOTS[spotId]) selectScenicSpot(spotId);
    scenicMode = true;
    worldFrame?.classList.add("in-scenic");
    setQuestsOpen(false);
    if (scenicBanner) scenicBanner.hidden = false;
    if (scenicToggleBtn) scenicToggleBtn.classList.add("is-active");
    if (avatar?.root) avatar.root.visible = true;
    playChime("scenic");
  }

  function exitScenicMode() {
    if (!scenicMode) return;
    scenicMode = false;
    worldFrame?.classList.remove("in-scenic");
    if (scenicBanner) scenicBanner.hidden = true;
    if (scenicToggleBtn) scenicToggleBtn.classList.remove("is-active");
    if (avatar?.root) avatar.root.visible = cameraMode !== "first";
  }

  scenicToggleBtn?.addEventListener("click", () => {
    if (scenicMode) exitScenicMode();
    else enterScenicMode();
  });
  scenicExitBtn?.addEventListener("click", () => {
    exitScenicMode();
  });

  function onKeyDown(event) {
    if (!visible) return;
    if (event.code === "Escape" || event.code === "F11") {
      if (isFullscreenActive()) {
        event.preventDefault();
        exitFullscreen();
        return;
      }
    }
    if (event.target?.closest?.("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
    if (event.target?.closest?.(".world-dm-drawer") && !document.querySelector("#world-dm-drawer")?.hidden) return;
    // If a HUD toolbar button kept focus after clicking, blur it so Space/WASD always control the avatar!
    if (event.target?.closest?.("button") && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "ShiftLeft", "ShiftRight"].includes(event.code)) {
      event.target.blur?.();
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "KeyE" && !event.repeat) { openNearest(); return; }
    if (event.code === "KeyG" && !event.repeat && activeServedFood) { takeBiteOrSip(); return; }
    if (event.code === "KeyV" && !event.repeat) { cycleCameraMode(); return; }
    if (event.code === "KeyT" && !event.repeat) { cycleSkyMode(); return; }
    if (event.code === "KeyH" && !event.repeat) { setCleanHud(!cleanHudMode); return; }
    if (event.code === "KeyR" && !event.repeat) { toggleScooterRide(); return; }
    if (event.code === "KeyK" && !event.repeat) { toggleBundFireworks(); return; }
    if (event.code === "KeyM" && !event.repeat) { document.querySelector("#world-mic-toggle")?.click(); return; }
    if (event.code === "Enter" && !event.repeat) {
      const inlineChat = document.querySelector("#world-inline-chat-input");
      if (inlineChat && document.activeElement !== inlineChat) {
        event.preventDefault();
        inlineChat.focus();
        return;
      }
    }
    const emotes = { Digit1: "Wave", Digit2: "Sit", Digit3: "Dance", Digit4: "Celebrate" };
    if (emotes[event.code] && !event.repeat) { playEmote(emotes[event.code]); return; }
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) { if (scenicMode) exitScenicMode(); autoWalkTarget = null; autoWalkWaypoints = []; if (mapRouteActive) worldMapStatus.textContent = "Walking stopped. Choose another destination or use the controls."; mapRouteActive = false; if (findSchool) findSchool.innerHTML = "🏫 Walk to the School Gate <span>along the road →</span>"; if (findCulture) findCulture.innerHTML = "🌏 Explore Culture Street <span>three stalls · three stories</span>"; }
    keys.add(event.code);
  }
  function onKeyUp(event) { keys.delete(event.code); }
  function playEmote(name) {
    const sitButton = emoteBar.querySelector('[data-world-emote="Sit"]');
    if (name === "Sit") {
      if (activeEmote === "Sit") {
        activeEmote = null;
        activeEmoteTime = 0;
        activeSeatY = 0;
        if (sitButton) sitButton.textContent = "🪑";
        player.position.y = insideRoom ? 0 : getOutdoorGroundHeight(player.position.x, player.position.z);
        yaw = sitCameraYaw;
        avatar.setAnimation("Idle");
        return;
      }
      if (insideRoom?.sitSpots?.length) {
        const spot = insideRoom.sitSpots.reduce((best, candidate) => {
          const x = insideRoom.x + candidate.x, z = insideRoom.z + candidate.z;
          const distance = (player.position.x - x) ** 2 + (player.position.z - z) ** 2;
          return !best || distance < best.distance ? { candidate, distance } : best;
        }, null)?.candidate;
        if (spot) {
          activeSeatY = spot.y || 0.06;
          player.position.set(insideRoom.x + spot.x, activeSeatY, insideRoom.z + spot.z);
          player.rotation.y = spot.yaw;
          sitCameraYaw = yaw;
          yaw = spot.yaw + 0.55;
        }
      } else {
        const bestOutdoor = outdoorSitSpots.reduce((best, candidate) => {
          const distance = (player.position.x - candidate.x) ** 2 + (player.position.z - candidate.z) ** 2;
          return !best || distance < best.distance ? { candidate, distance } : best;
        }, null);
        if (bestOutdoor && bestOutdoor.distance < 36) {
          const spot = bestOutdoor.candidate;
          activeSeatY = spot.y || 0.08;
          player.position.set(spot.x, activeSeatY, spot.z);
          player.rotation.y = spot.yaw;
          sitCameraYaw = yaw;
          yaw = spot.yaw + Math.PI;
        } else {
          activeSeatY = 0;
          sitCameraYaw = yaw;
        }
      }
      player.userData.horizontalVelocity?.set(0, 0, 0);
      velocityY = 0;
      grounded = true;
      activeEmote = "Sit";
      activeEmoteTime = Infinity;
      if (sitButton) { sitButton.disabled = false; sitButton.textContent = "🧍"; sitButton.title = "Stand up (F)"; }
      avatar.setAnimation("Sit");
      return;
    }
    activeEmote = name;
    activeEmoteTime = name === "Dance" ? 2 : name === "Wave" ? 1.2 : 1.1;
    avatar.setAnimation(name);
  }
  function onRoomSeatRequest() {
    if (activeEmote !== "Sit") playEmote("Sit");
  }
  function onAvatarEmote(event) {
    if (!insideRoom) return;
    const anim = event.detail?.animation;
    if (anim === "Exercise") { activeEmote = "Exercise"; activeEmoteTime = 3.2; avatar.setAnimation("Exercise"); return; }
    if (anim === "Dance") {
      if (insideRoom.id === "nightclub") {
        player.position.set(insideRoom.x, 0, insideRoom.z + 0.2);
        player.rotation.y = 0;
      }
      activeEmote = "Dance"; activeEmoteTime = 8.0; avatar.setAnimation("Dance");
    }
  }
  function onServeOrder(event) {
    const detail = event.detail || {};
    const targetRoomId = detail.roomId;
    const foodPayload = {
      dish: detail.dish || "咖啡",
      pinyin: detail.pinyin || "",
      meaning: detail.meaning || "",
      emoji: detail.emoji || (detail.isDrink ? "🥤" : "🍽️"),
      isDrink: Boolean(detail.isDrink)
    };
    const agent = insideRoom ? serviceAgents.find(item => item.roomId === insideRoom.id && (!targetRoomId || item.roomId === targetRoomId)) : null;
    if (!agent) {
      // Outdoors (Bund Café) or rooms without a walking server (HeyTea, Times Mall): serve real 3D food immediately!
      spawnServedFoodItem(foodPayload);
      audio.playCoinSound();
      showQuestToast(`${foodPayload.emoji} Served 【${foodPayload.dish}】(${foodPayload.meaning || foodPayload.pinyin})! Tap Eat/Drink or press G!`);
      return;
    }
    agent.from.copy(agent.group.position);
    // Walk from behind the counter right over toward the player's current seat/table!
    const localPlayerX = THREE.MathUtils.clamp(player.position.x - insideRoom.x, -insideRoom.width / 2 + 1.8, insideRoom.width / 2 - 1.8);
    const localPlayerZ = THREE.MathUtils.clamp(player.position.z - insideRoom.z, -insideRoom.depth / 2 + 2.0, 2.2);
    agent.to.set(localPlayerX + (localPlayerX < 0 ? 1.1 : -1.1), 0, localPlayerZ + 0.6);
    agent.dishName = foodPayload.dish;
    agent.dishEmoji = foodPayload.emoji;
    agent.foodPayload = foodPayload;
    agent.progress = 0;
    agent.state = "to-table";
    agent.tray.visible = true;
  }
  window.addEventListener("world:sit-seat", onRoomSeatRequest);
  window.addEventListener("world:avatar-emote", onAvatarEmote);
  window.addEventListener("world:serve-order", onServeOrder);
  let joystickTouchId = null;
  let joystickRestCenter = null;
  let joystickOrigin = null;
  function isMobileTouchLayout() {
    return window.matchMedia("(max-width: 960px), (pointer: coarse), (hover: none)").matches;
  }
  function beginFloatingJoystick(clientX, clientY, snapToTouch) {
    if (!joystick) return;
    joystick.classList.add("is-active");
    if (snapToTouch) {
      // Measure resting center (with zero offset) so we can float the joystick cleanly under the thumb
      joystick.style.setProperty("--joy-offset-x", "0px");
      joystick.style.setProperty("--joy-offset-y", "0px");
      const rest = joystick.getBoundingClientRect();
      joystickRestCenter = { x: rest.left + rest.width / 2, y: rest.top + rest.height / 2 };
      const ox = clientX - joystickRestCenter.x;
      const oy = clientY - joystickRestCenter.y;
      joystick.style.setProperty("--joy-offset-x", `${ox}px`);
      joystick.style.setProperty("--joy-offset-y", `${oy}px`);
      joystickOrigin = { x: clientX, y: clientY };
    } else {
      const rect = joystick.getBoundingClientRect();
      joystickOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }
  function moveJoystickAt(clientX, clientY) {
    if (!joystick) return;
    const rect = joystick.getBoundingClientRect();
    const radius = Math.max(24, Math.min(rect.width, rect.height) * 0.36);
    const cx = joystickOrigin ? joystickOrigin.x : rect.left + rect.width / 2;
    const cy = joystickOrigin ? joystickOrigin.y : rect.top + rect.height / 2;
    const dx = (clientX - cx) / radius;
    const dy = (clientY - cy) / radius;
    const length = Math.hypot(dx, dy);
    const scale = length > 1 ? 1 / length : 1;
    const x = dx * scale, y = dy * scale;
    joystickVector.set(x, -y);
    joystickKnob?.style.setProperty("--joystick-x", `${x * radius}px`);
    joystickKnob?.style.setProperty("--joystick-y", `${y * radius}px`);
  }
  function cancelAutoWalkOnManualMove() {
    autoWalkTarget = null;
    autoWalkWaypoints = [];
    if (mapRouteActive) worldMapStatus.textContent = "Walking stopped. Choose another destination or use the controls.";
    mapRouteActive = false;
    if (findSchool) findSchool.innerHTML = "🏫 Walk to the School Gate <span>along the road →</span>";
    if (findCulture) findCulture.innerHTML = "🌏 Explore Culture Street <span>three stalls · three stories</span>";
  }
  function releaseJoystick() {
    joystickPointerId = null;
    joystickTouchId = null;
    joystickOrigin = null;
    joystickRestCenter = null;
    joystickVector.set(0, 0);
    joystick?.classList.remove("is-active");
    joystick?.style.setProperty("--joy-offset-x", "0px");
    joystick?.style.setProperty("--joy-offset-y", "0px");
    joystickKnob?.style.setProperty("--joystick-x", "0px");
    joystickKnob?.style.setProperty("--joystick-y", "0px");
  }
  let userZoom = 5.8;
  function onWheel(event) {
    if (!visible) return;
    event.preventDefault();
    userZoom = THREE.MathUtils.clamp(userZoom + Math.sign(event.deltaY) * 0.75, insideRoom ? 3.0 : 2.6, insideRoom ? 6.5 : 16.0);
  }
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("contextmenu", event => event.preventDefault());

  let cameraPointerId = null;
  let cameraTouchId = null;
  let cameraTouchX = 0;
  let cameraTouchY = 0;
  function pointerDown(event) {
    if (event.pointerType === "touch") return; // Handled by native two-thumb touch engine below!
    if (event.pointerType === "mouse" && !isFullscreenActive() && !userManuallyExitedFs && !isMobileTouchLayout()) {
      enterFullscreen();
    }
    if (cameraPointerId !== null) return;
    cameraPointerId = event.pointerId;
    dragging = true;
    previousX = event.clientX;
    previousY = event.clientY;
    try { canvas.setPointerCapture(event.pointerId); } catch {}
  }
  function pointerMove(event) {
    if (event.pointerType === "touch") return;
    if (!dragging || event.pointerId !== cameraPointerId) return;
    const dx = event.clientX - previousX;
    const dy = event.clientY - previousY;
    yaw -= dx * 0.0065;
    pitch = THREE.MathUtils.clamp(pitch + dy * 0.0045, insideRoom ? -0.55 : -0.85, insideRoom ? 0.65 : 0.85);
    previousX = event.clientX;
    previousY = event.clientY;
  }
  function pointerUp(event) {
    if (event?.pointerType === "touch") return;
    if (event && cameraPointerId !== null && event.pointerId !== cameraPointerId) return;
    dragging = false;
    cameraPointerId = null;
    try { if (event?.pointerId) canvas.releasePointerCapture(event.pointerId); } catch {}
  }

  // True Roblox-style Two-Thumb Mobile Touch Engine:
  // • Touch ANYWHERE on lower-left half -> dynamic floating joystick snaps under thumb!
  // • Touch ANYWHERE on right half (or upper screen) -> smooth independent camera look!
  function onCanvasTouchStart(event) {
    if (event.cancelable) event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    for (let i = 0; i < event.changedTouches.length; i++) {
      const t = event.changedTouches[i];
      const inLeftMoveZone = isMobileTouchLayout()
        && joystickTouchId === null
        && t.clientX < rect.left + rect.width * 0.46
        && t.clientY > rect.top + rect.height * 0.28;
      if (inLeftMoveZone) {
        joystickTouchId = t.identifier;
        cancelAutoWalkOnManualMove();
        beginFloatingJoystick(t.clientX, t.clientY, true);
        moveJoystickAt(t.clientX, t.clientY);
      } else if (cameraTouchId === null) {
        cameraTouchId = t.identifier;
        cameraTouchX = t.clientX;
        cameraTouchY = t.clientY;
      }
    }
  }
  function onCanvasTouchMove(event) {
    if (event.cancelable) event.preventDefault();
    for (let i = 0; i < event.touches.length; i++) {
      const t = event.touches[i];
      if (t.identifier === cameraTouchId) {
        const dx = t.clientX - cameraTouchX;
        const dy = t.clientY - cameraTouchY;
        yaw -= dx * 0.0072;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.005, insideRoom ? -0.55 : -0.85, insideRoom ? 0.65 : 0.85);
        cameraTouchX = t.clientX;
        cameraTouchY = t.clientY;
      }
    }
  }
  function onCanvasTouchEnd(event) {
    for (let i = 0; i < event.changedTouches.length; i++) {
      if (event.changedTouches[i].identifier === cameraTouchId) {
        cameraTouchId = null;
      }
    }
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    // Use balanced FOV for both narrow portrait phones and wide landscape phones
    camera.fov = rect.width < 520 ? 66 : rect.height < 480 ? 54 : 58;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas.parentElement);
  let rotateTimers = [];
  function onViewportRotateOrResize() {
    releaseJoystick();
    cameraTouchId = null;
    dragging = false;
    resize();
    rotateTimers.forEach(clearTimeout);
    rotateTimers = [
      setTimeout(resize, 120),
      setTimeout(resize, 340),
    ];
  }
  window.addEventListener("resize", onViewportRotateOrResize);
  window.addEventListener("orientationchange", onViewportRotateOrResize);
  window.visualViewport?.addEventListener("resize", onViewportRotateOrResize);
  resize();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);
  canvas.addEventListener("touchstart", onCanvasTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onCanvasTouchMove, { passive: false });
  canvas.addEventListener("touchend", onCanvasTouchEnd);
  canvas.addEventListener("touchcancel", onCanvasTouchEnd);
  function onBlur() { keys.clear(); heldTouch.clear(); releaseJoystick(); }
  window.addEventListener("blur", onBlur);
  let localFaceCamActive = false;
  function onLocalFaceCam(e) {
    localFaceCamActive = Boolean(e.detail?.active);
    if (localNameplate) localNameplate.visible = !localFaceCamActive;
  }
  window.addEventListener("world:local-facecam", onLocalFaceCam);
  function onProfile(e) {
    const saved = e.detail;
    if (saved.appearance?.characterId && saved.appearance.characterId !== player.userData.characterId) {
      const position = player.position.clone();
      avatar.dispose(); scene.remove(player);
      avatar = createCharacter({ characterId: saved.appearance.characterId, appearance: saved.appearance, playerIdentity: saved.name, onStatus: updateAvatarStatus });
      player = avatar.root;
      localNameplate = createPortraitNameplate({
        name: saved.name || "Little learner",
        characterId: saved.appearance.characterId,
        status: insideRoom?.id === "study-loft" ? localFocusStatus : "",
        yOffset: 2.38,
        scale: 0.88,
        isOnline: true,
      });
      localNameplate.visible = !localFaceCamActive;
      player.add(localNameplate);
      setAvatarRoomLayers(player); player.scale.setScalar(0.92 * player.userData.renderScale); player.position.copy(position); scene.add(player);
    } else {
      avatar.updateAppearance(saved.appearance || {});
      avatar.root.userData.playerIdentity = saved.name;
      localNameplate?.userData?.updateNameplate?.({
        name: saved.name || "Little learner",
        characterId: saved.appearance?.characterId || player.userData.characterId,
      });
    }
  }
  window.addEventListener("lantern:profile", onProfile);

  const emoteBar = document.createElement("div");
  emoteBar.className = "world-emotes";
  emoteBar.setAttribute("aria-label", "Avatar emotes");
  emoteBar.innerHTML = '<button data-world-emote="Wave" title="Wave (1)">👋</button><button data-world-emote="Sit" title="Sit / Stand (2)" disabled>🪑</button><button data-world-emote="Dance" title="Dance (3)">💃</button><button data-world-emote="Celebrate" title="Celebrate (4)">🎉</button>';
  canvas.parentElement.appendChild(emoteBar);
  emoteBar.addEventListener("click", event => { const button = event.target.closest("[data-world-emote]"); if (button) playEmote(button.dataset.worldEmote); });

  // Native Touch Events for phones (100% reliable on iOS Safari, Chrome Android & in-app WebViews)
  function onJoystickTouchStart(event) {
    if (!joystick || !event.changedTouches?.length) return;
    event.preventDefault();
    event.stopPropagation();
    const t = event.changedTouches[0];
    joystickTouchId = t.identifier;
    cancelAutoWalkOnManualMove();
    beginFloatingJoystick(t.clientX, t.clientY, false);
    moveJoystickAt(t.clientX, t.clientY);
  }
  function onJoystickTouchMove(event) {
    if (joystickTouchId === null) return;
    for (let i = 0; i < event.touches.length; i++) {
      const t = event.touches[i];
      if (t.identifier === joystickTouchId) {
        event.preventDefault();
        moveJoystickAt(t.clientX, t.clientY);
        return;
      }
    }
  }
  function onJoystickTouchEnd(event) {
    if (joystickTouchId === null) return;
    for (let i = 0; i < event.changedTouches.length; i++) {
      if (event.changedTouches[i].identifier === joystickTouchId) {
        releaseJoystick();
        return;
      }
    }
  }
  function onJoystickWindowPointerMove(event) {
    if (joystickPointerId !== null && event.pointerId === joystickPointerId) {
      moveJoystickAt(event.clientX, event.clientY);
    }
  }
  function onJoystickWindowPointerUp(event) {
    if (joystickPointerId !== null && event.pointerId === joystickPointerId) {
      releaseJoystick();
    }
  }

  joystick?.addEventListener("touchstart", onJoystickTouchStart, { passive: false });
  window.addEventListener("touchmove", onJoystickTouchMove, { passive: false });
  window.addEventListener("touchend", onJoystickTouchEnd);
  window.addEventListener("touchcancel", onJoystickTouchEnd);

  joystick?.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") return; // Handled cleanly by native touchstart/touchmove above
    event.preventDefault();
    event.stopPropagation();
    joystickPointerId = event.pointerId;
    cancelAutoWalkOnManualMove();
    beginFloatingJoystick(event.clientX, event.clientY, false);
    try { joystick.setPointerCapture(event.pointerId); } catch {}
    moveJoystickAt(event.clientX, event.clientY);
  });
  window.addEventListener("pointermove", onJoystickWindowPointerMove);
  window.addEventListener("pointerup", onJoystickWindowPointerUp);
  window.addEventListener("pointercancel", onJoystickWindowPointerUp);

  document.querySelectorAll("[data-move]").forEach(button => {
    const dir = button.dataset.move;
    if (dir === "interact") { button.addEventListener("click", openNearest); return; }
    const key = { forward: "KeyW", back: "KeyS", left: "KeyA", right: "KeyD", run: "ShiftLeft", jump: "Space" }[dir];
    if (dir === "jump") {
      const doJump = event => { event.preventDefault(); event.stopPropagation(); if (grounded) { velocityY = 7; grounded = false; } };
      button.addEventListener("touchstart", doJump, { passive: false });
      button.addEventListener("pointerdown", e => { if (e.pointerType !== "touch") doJump(e); });
      return;
    }
    button.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); heldTouch.add(key); }, { passive: false });
    ["touchend", "touchcancel"].forEach(name => button.addEventListener(name, () => heldTouch.delete(key)));
    button.addEventListener("pointerdown", e => { if (e.pointerType === "touch") return; e.preventDefault(); heldTouch.add(key); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(name => button.addEventListener(name, () => heldTouch.delete(key)));
  });

  const _tempHoldPos = new THREE.Vector3();
  const _defaultHomePos = new THREE.Vector3(2.2, 0, 5.6);
  let previousTime = 0, frame = 0;
  function animate(time) {
    if (!running || !visible) return;
    const dt = Math.min((time - previousTime) / 1000 || 0, 0.08); previousTime = time;
    // Door prompts belong to their doorway. Walking away dismisses the prompt,
    // cancels a not-yet-finished entry, and lets the door animate shut.
    if (!insideRoom && activePlace?.route === "room") {
      const doorway = exteriorEntrances.find(item => item.roomId === activePlace.roomId);
      if (!doorway || Math.hypot(player.position.x - doorway.x, player.position.z - doorway.facadeZ) > 5.2) {
        dismissDoorPrompt(activePlace);
        hidePlace();
      }
    }
    if (!insideRoom && !pendingRoomEntry) {
      const nearbyDoor = exteriorEntrances
        .map(doorway => ({ doorway, distance: Math.hypot(player.position.x - doorway.x, player.position.z - doorway.facadeZ) }))
        .filter(({ doorway, distance }) => doorway.roomId !== dismissedDoorRoomId
          && distance < 3.8
          && doorway.frontSign * (player.position.z - doorway.facadeZ) > -0.2)
        .sort((a, b) => a.distance - b.distance)[0];
      if (nearbyDoor && !activePlace) {
        const place = landmarks.find(item => item.roomId === nearbyDoor.doorway.roomId);
        if (place) showPlace(place);
      }
      if (dismissedDoorRoomId) {
        const dismissedDoor = exteriorEntrances.find(item => item.roomId === dismissedDoorRoomId);
        if (!dismissedDoor || Math.hypot(player.position.x - dismissedDoor.x, player.position.z - dismissedDoor.facadeZ) > 5.2) dismissedDoorRoomId = null;
      }
    }
    plazaStars.forEach((star, index) => {
      star.group.position.y = 1.18 + Math.sin(time * 0.0028 + star.phase) * 0.16;
      star.crystal.rotation.y += dt * 1.7;
      star.crystal.rotation.x = Math.sin(time * 0.0017 + star.phase) * 0.13;
      star.halo.rotation.z += dt * (index % 2 ? -0.65 : 0.65);
      if (!insideRoom && (player.position.x - star.x) ** 2 + (player.position.z - star.z) ** 2 < 1.65 ** 2) collectPlazaStar(star);
    });
    plazaBalloons.forEach(({ group, phase }) => {
      group.position.y = Math.sin(time * 0.0014 + phase) * 0.1;
      group.rotation.z = Math.sin(time * 0.001 + phase) * 0.045;
    });
    animatedDoorways.forEach(doorway => {
      doorway.doors.forEach(({ hinge, openAngle }) => {
        hinge.rotation.y = THREE.MathUtils.damp(hinge.rotation.y, doorway.openRequested ? openAngle : 0, 7, dt);
      });
    });
    if (pendingRoomEntry) {
      const doorway = animatedDoorways.find(item => item.roomId === pendingRoomEntry);
      if (doorway?.doors.every(({ hinge, openAngle }) => Math.abs(hinge.rotation.y - openAngle) < 0.12)) {
        const roomId = pendingRoomEntry;
        pendingRoomEntry = null;
        doorway.openRequested = false;
        enterRoom(roomId);
      }
    }
    const forward = THREE.MathUtils.clamp(Number(keys.has("KeyW") || keys.has("ArrowUp") || heldTouch.has("KeyW")) - Number(keys.has("KeyS") || keys.has("ArrowDown") || heldTouch.has("KeyS")) + joystickVector.y, -1, 1);
    const side = THREE.MathUtils.clamp(Number(keys.has("KeyD") || heldTouch.has("KeyD")) - Number(keys.has("KeyA") || heldTouch.has("KeyA")) + joystickVector.x, -1, 1);
    // Allow direct camera rotation with Arrow keys both outdoors and indoors
    if (!scenicMode) {
      if (keys.has("ArrowLeft")) yaw += 2.8 * dt;
      if (keys.has("ArrowRight")) yaw -= 2.8 * dt;
    }
    const runningFast = keys.has("ShiftLeft") || keys.has("ShiftRight") || heldTouch.has("ShiftLeft");
    if (keys.has("Space") && grounded) { velocityY = 8.4; grounded = false; }
    const speed = (scooter.isRiding && !insideRoom)
      ? (runningFast ? 15.8 : 11.2)
      : (runningFast ? 10.5 : 6.2);
    const direction = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(direction.z, 0, -direction.x);
    // Camera is positioned at (target + roomCameraSide * direction * dist).
    // Outdoors: roomCameraSide = 1, camera looks along -direction -> forward = -direction, screen-right = +right.
    // Indoors: roomCameraSide = -1, camera looks along +direction -> forward = +direction, screen-right = -right!
    const forwardSign = insideRoom ? 1 : -1;
    const sideSign = insideRoom ? -1 : 1;
    let movement = direction.multiplyScalar(forward * forwardSign).add(right.multiplyScalar(side * sideSign));
    if (autoWalkTarget && !insideRoom) {
      const waypoint = autoWalkWaypoints[0] || new THREE.Vector3(autoWalkTarget.x, 0, autoWalkTarget.z);
      const dx = waypoint.x - player.position.x, dz = waypoint.z - player.position.z;
      if (Math.hypot(dx, dz) < 1.25 && autoWalkWaypoints.length) {
        autoWalkWaypoints.shift();
        movement.set(0, 0, 0);
      } else if (Math.hypot(dx, dz) < 1.45) {
        const destination = autoWalkTarget; autoWalkTarget = null; autoWalkWaypoints = [];
        if (mapRouteActive) { mapRouteActive = false; worldMapPanel.hidden = true; worldMapButton?.setAttribute("aria-expanded", "false"); worldMapStatus.textContent = `You’re at ${destination.name}. Choose another place any time.`; }
        if (destination.id === "noodle-house") { if (findSchool) findSchool.textContent = "🥟 You’re at Food Street"; }
        else if (destination.id === "street-pho") { if (findCulture) findCulture.textContent = "🌏 You’re at Culture Street"; }
        else if (destination.id === "classroom") { if (findSchool) findSchool.textContent = "🏫 You’re at the School Gate"; }
        else if (findSchool) findSchool.textContent = `📍 You’re at ${destination.name}`;
        showPlace(destination); movement.set(0, 0, 0);
      } else {
        const targetYaw = Math.atan2(-dx, -dz);
        yaw = targetYaw;
        movement.set(dx, 0, dz).normalize();
      }
    }
    const inputStrength = Math.min(1, movement.length());
    if (inputStrength > 0) movement.normalize().multiplyScalar(speed * inputStrength);
    else movement.set(0, 0, 0);
    const horizontalVelocity = player.userData.horizontalVelocity || (player.userData.horizontalVelocity = new THREE.Vector3());
    horizontalVelocity.lerp(movement, 1 - Math.exp(-15 * dt));
    const previousX = player.position.x, previousZ = player.position.z;
    const nextX = previousX + horizontalVelocity.x * dt;
    const nextZ = previousZ + horizontalVelocity.z * dt;
    if (isRidingTram) {
      const seatWorldPos = new THREE.Vector3();
      passengerSeatNode.getWorldPosition(seatWorldPos);
      player.position.set(seatWorldPos.x, seatWorldPos.y, seatWorldPos.z);
      player.rotation.y = heritageTram.rotation.y + Math.PI / 2;
      velocityY = 0;
      grounded = true;
      horizontalVelocity.set(0, 0, 0);
      tramHudBtn.hidden = false;
      tramHudBtn.innerHTML = "<span>⬇</span> 离开铛铛车 · Disembark Tram <small style='opacity:0.8;font-size:11px;margin-left:4px;'>[E / Space]</small>";
    } else if (insideRoom) {
      const room = insideRoom;
      if (room.circularRadius) {
        let dx = nextX - room.x;
        let dz = nextZ - room.z;
        const dist = Math.hypot(dx, dz);
        if (dist > room.circularRadius) {
          dx = (dx / dist) * room.circularRadius;
          dz = (dz / dist) * room.circularRadius;
        }
        player.position.set(room.x + dx, player.position.y, room.z + dz);
      } else {
        const frontWallZ = room.z - room.depth / 2;
        const backWallZ = room.z + room.depth / 2;
        const currentLocal = { x: player.position.x - room.x, z: player.position.z - room.z };
        const wasInsideFurniture = room.group.userData.walkBlockers.some(c => Math.abs(currentLocal.x - c.x) < c.halfX && Math.abs(currentLocal.z - c.z) < c.halfZ);
        let roomX = THREE.MathUtils.clamp(nextX, room.x - room.width / 2 + 0.55, room.x + room.width / 2 - 0.55);
        const nearDoor = Math.abs(roomX - room.x) < (room.doorWidth || 3.4) / 2 + 0.35;
        // Strictly block all 4 walls so the player NEVER steps outside the house into the void!
        // Generous Exit Door mat zone (+1.35m) so walking up to the Exit Door exits smoothly at any speed.
        const hitExitDoor = nearDoor && nextZ <= frontWallZ + 1.35 && horizontalVelocity.z < -0.02;
        let roomZ = THREE.MathUtils.clamp(nextZ, frontWallZ + 0.48, backWallZ - 0.55);
        const toLocal = (x, z) => ({ x: x - room.x, z: z - room.z });
        const xCandidate = toLocal(roomX, player.position.z);
        if (!wasInsideFurniture && room.group.userData.walkBlockers.some(c => Math.abs(xCandidate.x - c.x) < c.halfX && Math.abs(xCandidate.z - c.z) < c.halfZ)) {
          roomX = player.position.x; horizontalVelocity.x = 0;
        }
        const zCandidate = toLocal(roomX, roomZ);
        if (!wasInsideFurniture && room.group.userData.walkBlockers.some(c => Math.abs(zCandidate.x - c.x) < c.halfX && Math.abs(zCandidate.z - c.z) < c.halfZ)) {
          roomZ = player.position.z; horizontalVelocity.z = 0;
        }
        player.position.set(roomX, player.position.y, roomZ);
        if (hitExitDoor) leaveRoom();
      }
    } else {
      const candX = nextX;
      const candZ = nextZ;
      const wasBlocked = isBlockedOutdoor(player.position.x, player.position.z);

      if (wasBlocked || !isBlockedOutdoor(candX, player.position.z)) player.position.x = candX;
      else horizontalVelocity.x = 0;
      if (wasBlocked || !isBlockedOutdoor(player.position.x, candZ)) player.position.z = candZ;
      else horizontalVelocity.z = 0;

      // Radial safety constraint for elevated Skybridge circular deck:
      // Prevents diagonal movement from ever clipping through the outer or inner curved glass balustrades.
      // Strictly scoped to the elevated circular ring deck (y > 2.0, ringDist < 13.5), never on stairs or ground!
      if (onSkybridgeLevel && player.position.y > 2.0 && Math.hypot(player.position.x, player.position.z) < 13.5 && !isOnSkybridgeRamp(player.position.x, player.position.z)) {
        const ringDist = Math.hypot(player.position.x, player.position.z);
        if (ringDist > 0.1) {
          if (ringDist < 9.20) {
            const factor = 9.20 / ringDist;
            player.position.x *= factor;
            player.position.z *= factor;
          } else if (ringDist > 11.80) {
            const factor = 11.80 / ringDist;
            player.position.x *= factor;
            player.position.z *= factor;
          }
        }
      }
      player.position.x = THREE.MathUtils.clamp(player.position.x, -56, 56);
      player.position.z = THREE.MathUtils.clamp(player.position.z, -56, 56);
      const entered = exteriorEntrances.find(entrance => {
        const crossed = entrance.frontSign > 0 ? previousZ > entrance.facadeZ && player.position.z <= entrance.facadeZ : previousZ < entrance.facadeZ && player.position.z >= entrance.facadeZ;
        return crossed && Math.abs(player.position.x - entrance.x) < entrance.doorWidth / 2 - 0.45;
      });
      if (entered && mapRouteActive && entered.roomId !== autoWalkTarget?.roomId) {
        player.position.z = previousZ; horizontalVelocity.z = 0; autoWalkTarget = null; autoWalkWaypoints = []; mapRouteActive = false;
        worldMapStatus.textContent = `Route paused at ${rooms.get(entered.roomId)?.name || "a building"}. Choose another destination or continue walking manually.`;
      } else if (entered) {
        // Never silently teleport through a closed entrance. Stop at the
        // threshold and show the same Open door & enter prompt as nearby.
        player.position.z = previousZ; horizontalVelocity.z = 0;
        const place = landmarks.find(item => item.roomId === entered.roomId);
        if (place && !activePlace) showPlace(place);
      }
    }
    if (horizontalVelocity.lengthSq() > 0.025) {
      const targetHeading = Math.atan2(horizontalVelocity.x, horizontalVelocity.z);
      // Interpolate the shortest angular distance so left/right changes never
      // spin the avatar the long way across the +/- PI boundary.
      const headingDelta = Math.atan2(Math.sin(targetHeading - player.rotation.y), Math.cos(targetHeading - player.rotation.y));
      player.rotation.y += headingDelta * (1 - Math.exp(-12 * dt));
    }

    // Smooth Follow Camera:
    // Gently align behind the avatar ONLY while walking forward (never spin in circles when strafing A/D or backing up S!)
    if (!insideRoom && !scenicMode && !dragging && !isRidingTram && cameraMode === "third") {
      if (horizontalVelocity.lengthSq() > 0.25 && forward > 0.25 && Math.abs(side) < 0.25) {
        const moveHeading = Math.atan2(horizontalVelocity.x, horizontalVelocity.z);
        const desiredYaw = moveHeading + Math.PI;
        const yawDelta = Math.atan2(Math.sin(desiredYaw - yaw), Math.cos(desiredYaw - yaw));
        yaw += yawDelta * (1 - Math.exp(-1.8 * dt));
      }
    }
    // Dynamic surface-dependent footstep audio
    if (!isRidingTram && grounded && horizontalVelocity.lengthSq() > 0.35) {
      let surface = "granite";
      if (insideRoom && insideRoom.id === "apartment") surface = "carpet";
      else if (onSkybridgeLevel || isOnSkybridgeRamp(player.position.x, player.position.z)) surface = "metal";
      else if (player.position.z < -38 && player.position.x > 14) surface = "wood";
      audio.step(surface, runningFast ? 1.4 : 1.0);
    }
    // Skybridge Glass Elevator HUD check (no street stairs!):
    if (!insideRoom) {
      const nearGroundElevator = Math.hypot(player.position.x + 2.4, player.position.z + 5.9) < 4.5 && !onSkybridgeLevel && player.position.y < 1.5 && !isRidingTram;
      const nearTopElevator = onSkybridgeLevel && player.position.y > 2.0 && !isRidingTram;
      if (nearGroundElevator) {
        skybridgeLiftBtn.hidden = false;
        skybridgeLiftBtn.innerHTML = `<span>🛗</span> Skybridge Lift Up ⬆ <small style="opacity:0.75;font-size:11px;margin-left:4px;">[E / Click]</small>`;
      } else if (nearTopElevator) {
        skybridgeLiftBtn.hidden = false;
        skybridgeLiftBtn.innerHTML = `<span>⬇</span> 返回地面街道 · Take Escalator Down <small style="opacity:0.75;font-size:11px;margin-left:4px;">[E / Click]</small>`;
      } else {
        skybridgeLiftBtn.hidden = true;
      }

      // 4. Proximity prompt for Living City Ambient Walking NPCs (Voice Speaking + Friendship Hearts!)
      ambientNpcSystem.update(dt, time, player.position);
      nearbyNpc = ambientNpcSystem.getNearestNpc(player.position, 3.8);
      if (nearbyNpc) {
        const fPts = getProfile().npcFriends?.[nearbyNpc.data.id]?.points || 0;
        const fLv = getNpcLevelInfo(fPts).lv;
        npcPromptBtn.hidden = false;
        npcPromptBtn.innerHTML = `<span>🎤</span> Speak with ${nearbyNpc.data.name} · ❤️ Lv.${fLv} <small style="opacity:0.75;font-size:11px;margin-left:4px;">[E / Click]</small>`;
      } else {
        npcPromptBtn.hidden = true;
      }

      // 5. Proximity prompt for Nanjing Road Heritage Tram
      if (!isRidingTram) {
        const distToTram = Math.hypot(player.position.x - heritageTram.position.x, player.position.z - heritageTram.position.z);
        if (distToTram < 4.8) {
          tramHudBtn.hidden = false;
          tramHudBtn.innerHTML = `<span>🚋</span> 登上南京路铛铛车 · Board Heritage Tram <small style="opacity:0.75;font-size:11px;margin-left:4px;">[E / Click]</small>`;
        } else {
          tramHudBtn.hidden = true;
        }
      }
    } else {
      skybridgeLiftBtn.hidden = true;
      npcPromptBtn.hidden = true;
      if (!isRidingTram) tramHudBtn.hidden = true;
    }

    // Worldmates v16/v17 live 3D systems: E-Scooter, 3D Pet, Bund Fireworks & Blossom/Ember Atmosphere
    scooter.update(dt, horizontalVelocity.length(), side, Boolean(insideRoom));
    petCompanion.update(dt, time, player.position, player.position.y, insideRoom);
    bundFireworks.update(dt, Boolean(insideRoom));
    shanghaiAtmosphere.update(dt, time, player.position, currentSkyMode, insideRoom);

    // 6. Contextual Action & Sit HUD Dock (Indoors in EVERY house + Outdoors near chairs/stalls)
    const sitEmoteBtn = emoteBar.querySelector('[data-world-emote="Sit"]');
    if (isRidingTram) {
      interactPromptBtn.hidden = true;
      sitPromptBtn.hidden = true;
      nearbyStation = null;
      nearbyOutdoorPlace = null;
    } else if (insideRoom) {
      nearbyOutdoorPlace = null;
      const exitFrontZ = insideRoom.z - (insideRoom.depth || 14) / 2;
      nearIndoorExit = !insideRoom.openAir
        && Math.abs(player.position.x - insideRoom.x) < (insideRoom.doorWidth || 3.4) / 2 + 0.65
        && (player.position.z - exitFrontZ) < 3.4;
      let bestStation = null, bestStationDist = Infinity;
      for (const { place } of insideRoom.markers) {
        const d = Math.hypot(player.position.x - place.x, player.position.z - place.z);
        if (d < bestStationDist) { bestStation = place; bestStationDist = d; }
      }
      // Prioritize Exit Outside prompt when near the Exit Door, otherwise show closest indoor station!
      if (nearIndoorExit) {
        nearbyStation = null;
        interactPromptBtn.hidden = false;
        interactPromptBtn.innerHTML = `<span>🚪</span> Exit Outside · 出去 <small>E / Click</small>`;
      } else if (bestStation && bestStationDist < 14) {
        nearbyStation = bestStation;
        interactPromptBtn.hidden = false;
        interactPromptBtn.innerHTML = `<span>${escapeHtml(bestStation.icon)}</span> ${escapeHtml(bestStation.name)} <small>E / Click</small>`;
      } else {
        nearbyStation = null;
        interactPromptBtn.hidden = true;
      }

      // Show Sit / Stand pill whenever inside a room that has seats
      if (insideRoom.sitSpots?.length) {
        const nearestSeat = insideRoom.sitSpots.reduce((best, s) => {
          const d = Math.hypot(player.position.x - (insideRoom.x + s.x), player.position.z - (insideRoom.z + s.z));
          return !best || d < best.d ? { s, d } : best;
        }, null);
        nearbySeatLabel = nearestSeat?.s?.label || "Chair · 座位";
        sitPromptBtn.hidden = false;
        if (activeEmote === "Sit") {
          sitPromptBtn.classList.add("is-seated");
          sitPromptBtn.innerHTML = `<span>🧍</span> Stand Up · 起身 <small>F / Click</small>`;
        } else {
          sitPromptBtn.classList.remove("is-seated");
          sitPromptBtn.innerHTML = `<span>🪑</span> Sit at ${escapeHtml(nearbySeatLabel)} <small>F / Click</small>`;
        }
        if (sitEmoteBtn) sitEmoteBtn.disabled = false;
      } else {
        sitPromptBtn.hidden = true;
      }
    } else {
      nearIndoorExit = false;
      nearbyStation = null;
      // Outdoor non-door landmarks (Wukang Bakery, Bund Café, Food Stalls, Fortune Shrine, Yu Garden, Metro, Word Hunt)
      let bestOut = null, bestOutDist = Infinity;
      for (const { place } of markers) {
        if (place.route === "room" || place.route === "skybridge" || place.route === "tram") continue;
        const d = Math.hypot(player.position.x - place.x, player.position.z - place.z);
        if (d < bestOutDist) { bestOut = place; bestOutDist = d; }
      }
      if (bestOut && bestOutDist < 4.5 && !activePlace) {
        nearbyOutdoorPlace = bestOut;
        interactPromptBtn.hidden = false;
        interactPromptBtn.innerHTML = `<span>${escapeHtml(bestOut.icon)}</span> ${escapeHtml(bestOut.action || bestOut.name)} <small>E / Click</small>`;
      } else {
        nearbyOutdoorPlace = null;
        interactPromptBtn.hidden = true;
      }

      // Outdoor seats (Bund Café, Wukang Bistro, Yu Garden Pavilion, Skybridge Lounge, Plaza Benches)
      const bestSeat = outdoorSitSpots.reduce((best, s) => {
        const d = Math.hypot(player.position.x - s.x, player.position.z - s.z);
        return !best || d < best.d ? { s, d } : best;
      }, null);
      if (activeEmote === "Sit" || (bestSeat && bestSeat.d < 4.8)) {
        sitPromptBtn.hidden = false;
        if (activeEmote === "Sit") {
          sitPromptBtn.classList.add("is-seated");
          sitPromptBtn.innerHTML = `<span>🧍</span> Stand Up · 起身 <small>F / Click</small>`;
        } else {
          sitPromptBtn.classList.remove("is-seated");
          sitPromptBtn.innerHTML = `<span>🪑</span> Sit at ${escapeHtml(bestSeat.s.label || "Bench")} <small>F / Click</small>`;
        }
        if (sitEmoteBtn) { sitEmoteBtn.disabled = false; sitEmoteBtn.title = "Sit on nearby seat"; }
      } else {
        sitPromptBtn.hidden = true;
        if (sitEmoteBtn) { sitEmoteBtn.disabled = true; sitEmoteBtn.title = "Walk near a chair or enter a building to sit"; }
      }
    }

    // The room/outdoor movement branches already constrain the player to the
    // walkable floor and handle doorway transitions before gravity is applied.
    const outdoorFloorY = insideRoom ? 0 : getOutdoorGroundHeight(player.position.x, player.position.z);
    if (activeEmote === "Sit" && !isRidingTram) {
      player.position.y = Math.max(outdoorFloorY, activeSeatY || outdoorFloorY);
      velocityY = 0;
      grounded = true;
    } else {
      // Smooth step-down onto street/decks (<= 0.45m) so stepping off a curb or terrace never triggers an airborne stumble!
      if (grounded && !keys.has("Space") && player.position.y > outdoorFloorY && player.position.y - outdoorFloorY <= 0.45) {
        player.position.y = outdoorFloorY;
        velocityY = 0;
      } else {
        velocityY -= 19 * dt;
        player.position.y += velocityY * dt;
        if (player.position.y <= outdoorFloorY) {
          const wasRealFall = !grounded && velocityY < -4.2;
          player.position.y = outdoorFloorY;
          velocityY = 0;
          if (wasRealFall) landingTime = 0.24;
          grounded = true;
        }
      }
    }
    // Update drifting cherry blossom petals
    const petalPos = petalGeo.attributes.position;
    for (let i = 0; i < petalCount; i++) {
      const v = petalVelocities[i];
      v.sway += dt * 1.5;
      petalPos.setY(i, petalPos.getY(i) + v.vy * dt);
      petalPos.setX(i, petalPos.getX(i) + (v.vx + Math.sin(v.sway) * 0.28) * dt);
      petalPos.setZ(i, petalPos.getZ(i) + (v.vz + Math.cos(v.sway) * 0.28) * dt);
      if (petalPos.getY(i) < 0.2) {
        petalPos.setY(i, 13 + Math.random() * 2);
        petalPos.setX(i, (Math.random() - 0.5) * 80);
        petalPos.setZ(i, (Math.random() - 0.5) * 80);
      }
    }
    petalPos.needsUpdate = true;

    // Animate 1930s Shanghai Heritage Sightseeing Tram along the 154m Loop
    if (tramDwellTimer > 0) {
      tramDwellTimer -= dt;
      if (tramDwellTimer <= 0) {
        audio.playTramChime();
      }
    } else {
      tramDistance += tramSpeed * dt;
      const s = ((tramDistance % TRAM_TOTAL_LEN) + TRAM_TOTAL_LEN) % TRAM_TOTAL_LEN;
      for (const st of tramStations) {
        if (Math.abs(s - st.dist) < 0.65 && tramLastStationId !== st.id) {
          tramDwellTimer = 4.5;
          tramLastStationId = st.id;
          audio.playTramChime();
          showQuestToast(`🚋 铛铛车进站：${st.name} · 停靠4秒`);
          break;
        }
      }
      if (tramLastStationId) {
        const lastSt = tramStations.find(item => item.id === tramLastStationId);
        if (lastSt && Math.abs(s - lastSt.dist) > 3.2) {
          tramLastStationId = null;
        }
      }
    }
    const tramPose = getTramPose(tramDistance);
    heritageTram.position.set(tramPose.x, 0, tramPose.z);
    heritageTram.rotation.y = tramPose.yaw;

    // Animate Shanghai Cruise Ship gliding along the Huangpu River
    if (cruiseShip) {
      cruiseShipX += cruiseShipDir * 3.2 * dt;
      if (cruiseShipX > 52) { cruiseShipDir = -1; cruiseShip.rotation.y = Math.PI; }
      else if (cruiseShipX < -52) { cruiseShipDir = 1; cruiseShip.rotation.y = 0; }
      cruiseShip.position.x = cruiseShipX;
      cruiseShip.position.y = 0.2 + Math.sin(time * 0.0025) * 0.08;
      cruiseShip.rotation.z = Math.sin(time * 0.002) * 0.025;
    }

    // Animate Floating Lotus Water Lanterns
    floatingWaterLanterns.forEach(({ group, originY, phase }) => {
      group.position.y = originY + Math.sin(time * 0.0022 + phase) * 0.045;
      group.rotation.y += dt * 0.25;
    });

    // Animate Oriental Pearl Aviation Beacon Light
    if (pearlBeaconLight) {
      pearlBeaconLight.material.opacity = (Math.sin(time * 0.006) > 0.1) ? 1.0 : 0.2;
    }

    // Gentle river water shimmer
    if (riverWaterMesh) {
      riverWaterMesh.position.y = -0.06 + Math.sin(time * 0.0014) * 0.035;
    }

    if (speechBubbleTimer > 0) {
      speechBubbleTimer -= dt;
      speechSprite.position.y = (activeEmote === "Sit" ? 2.65 : 3.08) + Math.sin(time * 0.003) * 0.05;
      if (speechBubbleTimer <= 0) speechSprite.visible = false;
    }

    if (scenicMode) {
      if (horizontalVelocity.lengthSq() > 0.04) {
        exitScenicMode();
      } else {
        const spot = SCENIC_SPOTS[activeScenicSpot] || SCENIC_SPOTS.bund;
        const { pos, look } = spot.getPose(time);
        camera.position.lerp(new THREE.Vector3(pos[0], pos[1], pos[2]), 1 - Math.exp(-3.5 * dt));
        camera.lookAt(look[0], look[1], look[2]);
      }
    }
    if (!scenicMode) {
      const roomCameraSide = insideRoom ? -1 : 1;
      const target = new THREE.Vector3(
        player.position.x,
        player.position.y + (activeEmote === "Sit" ? 0.82 : insideRoom ? 1.05 : 1.2),
        player.position.z
      );

      const clampPosInsideRoom = (vec, room) => {
        if (!room || room.openAir) return vec;
        const pad = 0.44;
        const maxY = Math.max(1.4, (room.height || 4.5) - 0.38);
        vec.x = THREE.MathUtils.clamp(vec.x, room.x - room.width / 2 + pad, room.x + room.width / 2 - pad);
        vec.z = THREE.MathUtils.clamp(vec.z, room.z - room.depth / 2 + pad, room.z + room.depth / 2 - pad);
        vec.y = THREE.MathUtils.clamp(vec.y, 0.72, maxY);
        return vec;
      };

      if (wideRoomCamera && insideRoom?.id === "study-loft") {
        // Iconic gogh high-corner wide-angle room view framing vinyl turntable, neon sign, PC desks, friends & sunlit windows!
        const camGoal = new THREE.Vector3(insideRoom.x - 7.3, 4.15, insideRoom.z - 6.5);
        camera.position.lerp(camGoal, 1 - Math.exp(-5 * dt));
        camera.lookAt(insideRoom.x + 1.1, 1.35, insideRoom.z + 1.5);
      } else if (wideRoomCamera && insideRoom?.id === "future-hub") {
        // Iconic Cluster/VRChat wide circular amphitheater plaza view framing stage, friends, neon rings & hologram portal!
        const camGoal = new THREE.Vector3(insideRoom.x, 5.4, insideRoom.z - 13.8);
        camera.position.lerp(camGoal, 1 - Math.exp(-5 * dt));
        camera.lookAt(insideRoom.x, 2.8, insideRoom.z + 4.5);
      } else if (cameraMode === "first") {
        // 1st-Person Eye View: immersive sightline right from character's eyes
        const eyeY = player.position.y + (activeEmote === "Sit" ? 1.18 : 1.56);
        const lookDirSign = insideRoom ? 1 : -1;
        const lookX = player.position.x + lookDirSign * Math.sin(yaw) * Math.cos(pitch) * 10;
        const lookY = eyeY - Math.sin(pitch) * 8.5;
        const lookZ = player.position.z + lookDirSign * Math.cos(yaw) * Math.cos(pitch) * 10;
        camera.position.lerp(clampPosInsideRoom(new THREE.Vector3(player.position.x, eyeY, player.position.z), insideRoom), 1 - Math.exp(-18 * dt));
        camera.lookAt(lookX, lookY, lookZ);
      } else if (cameraMode === "selfie") {
        // Selfie Cam: frames front of character, outfit, emotes & live 3D Face Cam bubble!
        const selfieDist = insideRoom ? 2.6 : 2.95;
        const faceYaw = player.rotation.y;
        const sx = player.position.x + Math.sin(faceYaw) * selfieDist;
        const sz = player.position.z + Math.cos(faceYaw) * selfieDist;
        const sy = player.position.y + (activeEmote === "Sit" ? 1.38 : 1.72) + Math.sin(pitch) * 0.6;
        const desiredSelfie = clampPosInsideRoom(new THREE.Vector3(sx, sy, sz), insideRoom);
        camera.position.lerp(desiredSelfie, 1 - Math.exp(-10 * dt));
        clampPosInsideRoom(camera.position, insideRoom);
        camera.lookAt(player.position.x, player.position.y + (activeEmote === "Sit" ? 1.15 : 1.55), player.position.z);
      } else if (cameraMode === "drone") {
        // Drone / Bird's-Eye View: elevated city overview (auto-lowers below ceiling indoors)
        const droneDist = insideRoom ? 5.4 : 16.5;
        const droneHeight = insideRoom ? Math.min(3.6, (insideRoom.height || 4.5) - 1.0) : 16.0;
        const dx = target.x + roomCameraSide * Math.sin(yaw) * droneDist;
        const dz = target.z + roomCameraSide * Math.cos(yaw) * droneDist;
        const desiredDrone = clampPosInsideRoom(new THREE.Vector3(dx, target.y + droneHeight, dz), insideRoom);
        camera.position.lerp(desiredDrone, 1 - Math.exp(-8 * dt));
        clampPosInsideRoom(camera.position, insideRoom);
        camera.lookAt(target.x, target.y, target.z);
      } else {
        // 3rd-Person Default Follow Camera
        let cameraDistance = activeEmote === "Sit" ? 3.8 : insideRoom?.id === "future-hub" ? 8.6 : insideRoom ? 5.0 : userZoom;

        // Smart camera obstacle avoidance: clamp distance so camera never penetrates building walls
        if (!insideRoom) {
          const dirX = Math.sin(yaw) * Math.cos(pitch);
          const dirZ = Math.cos(yaw) * Math.cos(pitch);
          const obstacleDist = getCameraObstacleDistance(target.x, target.z, dirX, dirZ, cameraDistance);
          if (obstacleDist < cameraDistance) {
            cameraDistance = Math.max(1.35, obstacleDist - 0.22);
          }
        } else if (!insideRoom.openAir) {
          // Ray-box collision against all 4 indoor room walls so camera pulls smoothly forward instead of clipping outside into the starry sky!
          const rayX = roomCameraSide * Math.sin(yaw) * Math.cos(pitch);
          const rayZ = roomCameraSide * Math.cos(yaw) * Math.cos(pitch);
          const pad = 0.46;
          const minX = insideRoom.x - insideRoom.width / 2 + pad;
          const maxX = insideRoom.x + insideRoom.width / 2 - pad;
          const minZ = insideRoom.z - insideRoom.depth / 2 + pad;
          const maxZ = insideRoom.z + insideRoom.depth / 2 - pad;
          let maxDist = cameraDistance;
          if (Math.abs(rayX) > 1e-4) {
            const tx = ((rayX > 0 ? maxX : minX) - target.x) / rayX;
            if (tx > 0 && tx < maxDist) maxDist = tx;
          }
          if (Math.abs(rayZ) > 1e-4) {
            const tz = ((rayZ > 0 ? maxZ : minZ) - target.z) / rayZ;
            if (tz > 0 && tz < maxDist) maxDist = tz;
          }
          cameraDistance = Math.max(1.05, maxDist);
        }

        let camY = Math.max(0.65, target.y + (insideRoom ? 1.65 : 1.25) + Math.sin(pitch) * cameraDistance * 0.65);

        // Prevent camera clipping into underside of circular skybridge when walking on ground
        if (!insideRoom && player.position.y < 1.8) {
          const camDistCenter = Math.hypot(
            target.x + roomCameraSide * Math.sin(yaw) * Math.cos(pitch) * cameraDistance,
            target.z + roomCameraSide * Math.cos(yaw) * Math.cos(pitch) * cameraDistance
          );
          if (camDistCenter >= 7.8 && camDistCenter <= 13.2) {
            camY = Math.min(camY, 3.12);
          }
        }

        const desiredCamera = clampPosInsideRoom(new THREE.Vector3(
          target.x + roomCameraSide * Math.sin(yaw) * Math.cos(pitch) * cameraDistance,
          camY,
          target.z + roomCameraSide * Math.cos(yaw) * Math.cos(pitch) * cameraDistance
        ), insideRoom);
        camera.position.lerp(desiredCamera, 1 - Math.exp(-12 * dt));
        clampPosInsideRoom(camera.position, insideRoom);

        // Dynamic look target: eye-level view showing the skyline and city horizons
        const lookPitchOffset = -Math.sin(pitch) * (cameraDistance * 0.85);
        camera.lookAt(target.x, target.y + (activeEmote === "Sit" ? 0.18 : 0.38) + lookPitchOffset, target.z);
      }
    }
    markers.forEach(({ orb, ring, originY }, i) => { orb.rotation.y += dt * 0.75; orb.position.y = (originY || 2.2) + Math.sin(time * 0.0015 + i) * 0.18; ring.material.opacity = 0.75 + Math.sin(time * 0.003 + i) * 0.2; });
    roomMarkers.forEach(({ orb, ring }, i) => { orb.rotation.y += dt * 0.9; orb.position.y = 1.65 + Math.sin(time * 0.002 + i) * 0.14; ring.rotation.z += dt * 0.6; });
    // Live Club Animation: LED dancefloor pulse, disco ball spin, EQ bars & dancing crowd!
    if (insideRoom?.id === "nightclub") {
      audio.clubBeatPulse = Math.max(0, (audio.clubBeatPulse || 0) - dt * 3.4);
      const beat = audio.clubBeatPulse;
      if (clubAnimState.discoBall) clubAnimState.discoBall.rotation.y += dt * (audio.clubPlaying ? 1.5 : 0.45);
      if (clubAnimState.djNpc) {
        clubAnimState.djNpc.position.y = 0.84 + Math.abs(Math.sin(time * 0.007)) * (0.06 + beat * 0.12);
        clubAnimState.djNpc.rotation.z = Math.sin(time * 0.004) * 0.09;
      }
      clubAnimState.eqBars.forEach(({ mesh, phase }) => {
        const s = 0.25 + (Math.sin(time * 0.011 + phase) * 0.5 + 0.5) * (0.75 + beat * 0.85);
        mesh.scale.y = s;
        mesh.position.y = 1.95 + s * 0.9;
      });
      clubAnimState.danceTiles.forEach(({ mat: tMat, phase }) => {
        tMat.opacity = 0.42 + (Math.sin(time * 0.006 + phase) * 0.5 + 0.5) * 0.36 + beat * 0.22;
      });
      clubAnimState.spotLights.forEach((sl, idx) => {
        sl.intensity = 28 + beat * 24 + Math.sin(time * 0.005 + idx * 2.1) * 10;
      });
    }
    // Live Shibuya Crossing Neon Particles & Portal Gate
    if (!insideRoom && shibuyaCrossing) {
      shibuyaCrossing.update(dt, time);
    }
    // Live Cozy Study Loft Vinyl Record Spin & Ambient Neon Tube Glow
    if (insideRoom?.id === "study-loft" && studyLoftAnim) {
      if (studyLoftAnim.vinylRecord) {
        studyLoftAnim.vinylRecord.rotation.y += dt * (studyLoftHud.isPlaying() ? 1.85 : 0.2);
      }
      if (studyLoftAnim.ledTube) {
        const hue = (time * 0.00004) % 1;
        studyLoftAnim.ledTube.material.color.setHSL(0.38 + Math.sin(hue * Math.PI * 2) * 0.24, 0.85, 0.6);
        if (studyLoftAnim.ledGlow) studyLoftAnim.ledGlow.color.copy(studyLoftAnim.ledTube.material.color);
      }
      studyLoftAnim.friends?.forEach(f => {
        const ph = f.userData.phase || 0;
        if (f.userData.body) f.userData.body.position.y = Math.sin(time * 0.0022 + ph) * 0.015;
      });
    }
    // Live Future Social Hub Hologram Portal & Floating Sky Banners
    if (insideRoom?.id === "future-hub" && futureHubAnim) {
      if (futureHubAnim.outerRing) futureHubAnim.outerRing.rotation.z += dt * 0.22;
      if (futureHubAnim.innerRing) futureHubAnim.innerRing.rotation.z -= dt * 0.42;
      if (futureHubAnim.hologramCore) {
        futureHubAnim.hologramCore.material.opacity = 0.66 + Math.sin(time * 0.0025) * 0.14;
      }
      futureHubAnim.skyBanners?.forEach(b => {
        b.mesh.position.y = b.baseY + Math.sin(time * 0.0018 + b.phase) * 0.24;
      });
      futureHubAnim.friends?.forEach((f, idx) => {
        const ph = f.userData.phase || 0;
        if (f.userData.body) f.userData.body.position.y = Math.sin(time * 0.003 + ph) * (idx % 2 === 0 ? 0.03 : 0.016);
        if (f.userData.armR && idx === 0) f.userData.armR.rotation.z = -2.2 + Math.sin(time * 0.008) * 0.35;
      });
    }
    if (activeServedFood) {
      activeServedFood.meshGroup.rotation.y += dt * 0.65;
      // If the player walks around holding their coffee/cocktail/food, smoothly carry it in front of them!
      if (horizontalVelocity.lengthSq() > 0.05) {
        const fwdX = Math.sin(player.rotation.y);
        const fwdZ = Math.cos(player.rotation.y);
        const holdY = player.position.y + 0.96;
        _tempHoldPos.set(player.position.x + fwdX * 0.72, holdY, player.position.z + fwdZ * 0.72);
        activeServedFood.group.position.lerp(_tempHoldPos, 1 - Math.exp(-10 * dt));
      }
    }
    if (!insideRoom) {
      animatedLanterns.forEach(({ mesh, origin, phase }) => { mesh.position.y = origin + Math.sin(time * 0.0012 + phase) * 0.045; mesh.rotation.z = Math.sin(time * 0.0008 + phase) * 0.035; });
    }
    serviceAgents.forEach(agent => {
      if (agent.state === "to-table") {
        agent.progress = Math.min(1, agent.progress + dt / 1.55);
        agent.group.position.lerpVectors(agent.from, agent.to, agent.progress);
        agent.group.position.y = Math.abs(Math.sin(time * 0.008)) * 0.05;
        agent.group.rotation.y = Math.atan2(agent.to.x - agent.from.x, agent.to.z - agent.from.z);
        if (agent.progress >= 1) {
          agent.state = "serving";
          agent.wait = 2.6;
          agent.tray.visible = true;
          audio.playCoinSound();
          if (agent.foodPayload) spawnServedFoodItem(agent.foodPayload);
          showQuestToast(`${agent.dishEmoji || "☕"} ${agent.name || "Barista"} served your 【${agent.dishName || "咖啡"}】! Tap Eat/Drink or press G!`);
        }
      } else if (agent.state === "serving") {
        agent.wait -= dt;
        if (agent.wait <= 0) { agent.from.copy(agent.group.position); agent.progress = 0; agent.state = "to-counter"; }
      } else if (agent.state === "to-counter") {
        const homePos = agent.home || _defaultHomePos;
        agent.progress = Math.min(1, agent.progress + dt / 1.7);
        agent.group.position.lerpVectors(agent.from, homePos, agent.progress);
        agent.group.position.y = Math.abs(Math.sin(time * 0.008)) * 0.05;
        agent.group.rotation.y = Math.atan2(homePos.x - agent.from.x, homePos.z - agent.from.z);
        if (agent.progress >= 1) { agent.state = "idle"; agent.group.position.y = 0; agent.group.rotation.y = Math.PI; agent.tray.visible = false; }
      }
    });
    landingTime = Math.max(0, landingTime - dt);
    if (!grounded || horizontalVelocity.lengthSq() > 0.025) {
      if (activeEmote === "Sit") {
        const sb = emoteBar.querySelector('[data-world-emote="Sit"]');
        if (sb) { sb.textContent = "🪑"; sb.title = "Sit (F)"; }
        activeSeatY = 0;
      }
      activeEmote = null;
    }
    if (activeEmote) { activeEmoteTime -= dt; if (activeEmoteTime <= 0) activeEmote = null; }
    const nextAnimation = !grounded ? "Jump" : landingTime > 0 ? "Land" : activeEmote || (horizontalVelocity.lengthSq() > 0.12 ? (runningFast ? "Run" : "Walk") : "Idle");
    if (avatar.animation !== nextAnimation.toLowerCase()) avatar.setAnimation(nextAnimation);
    avatar.update(dt);
    socialRoom.update(dt, time);
    socialRoom.publish(time);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(animate);
  }
  let visible = true;
  frame = requestAnimationFrame(animate);

  function setVisible(nextVisible) {
    visible = Boolean(nextVisible);
    if (!visible) { cancelAnimationFrame(frame); keys.clear(); heldTouch.clear(); releaseJoystick(); socialRoom.setVisible(false); }
    else { previousTime = 0; resize(); socialRoom.setVisible(true); frame = requestAnimationFrame(animate); }
  }

  function dispose() {
    running = false; cancelAnimationFrame(frame); resizeObserver.disconnect();
    audio.stopClubMusic(false);
    document.removeEventListener("fullscreenchange", handleFullscreenChange);
    document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    if (document.body.classList.contains("game-fullscreen")) {
      document.body.classList.remove("game-fullscreen");
      worldFrame?.classList.remove("is-fullscreen");
    }
    window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur); window.removeEventListener("lantern:profile", onProfile); window.removeEventListener("world:local-facecam", onLocalFaceCam); window.removeEventListener("world:find-food", onFindFood);
    window.removeEventListener("world:sit-seat", onRoomSeatRequest); window.removeEventListener("world:avatar-emote", onAvatarEmote); window.removeEventListener("world:serve-order", onServeOrder);
    window.removeEventListener("world:map-place", onWorldMapPlaceRequest);
    window.removeEventListener("world:quick-chat", onQuickChatEvent);
    window.removeEventListener("touchmove", onJoystickTouchMove);
    window.removeEventListener("touchend", onJoystickTouchEnd);
    window.removeEventListener("touchcancel", onJoystickTouchEnd);
    window.removeEventListener("pointermove", onJoystickWindowPointerMove);
    window.removeEventListener("pointerup", onJoystickWindowPointerUp);
    window.removeEventListener("pointercancel", onJoystickWindowPointerUp);
    window.removeEventListener("resize", onViewportRotateOrResize);
    window.removeEventListener("orientationchange", onViewportRotateOrResize);
    window.visualViewport?.removeEventListener("resize", onViewportRotateOrResize);
    rotateTimers.forEach(clearTimeout);
    joystick?.removeEventListener("touchstart", onJoystickTouchStart);
    canvas.removeEventListener("touchstart", onCanvasTouchStart);
    canvas.removeEventListener("touchmove", onCanvasTouchMove);
    canvas.removeEventListener("touchend", onCanvasTouchEnd);
    canvas.removeEventListener("touchcancel", onCanvasTouchEnd);
    socialRoom.dispose();
    privateChat.dispose();
    wordStudy.dispose();
    clearServedFood();
    roomExit?.removeEventListener("click", leaveRoom);
    canvas.removeEventListener("pointerdown", pointerDown); canvas.removeEventListener("pointermove", pointerMove); canvas.removeEventListener("pointerup", pointerUp); canvas.removeEventListener("pointercancel", pointerUp);
    emoteBar.remove();
    worldActionDock.remove();
    quickChatDrawer.remove();
    renderer.dispose(); scene.traverse(obj => { if (obj.geometry) obj.geometry.dispose(); if (obj.material && !Array.isArray(obj.material)) obj.material.dispose(); });
  }
  return { dispose, showNearest: openNearest, setVisible };
}
