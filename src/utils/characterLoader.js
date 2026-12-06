import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { clone as cloneSkinnedScene } from "three/addons/utils/SkeletonUtils.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import catalog from "../data/characters.json";
import { getCustomVrmUrl } from "./customVrmStore.js";
import {
  WARDROBE_TOPS,
  WARDROBE_BOTTOMS,
  WARDROBE_SHOES,
  WARDROBE_HEADWEAR,
  WARDROBE_BACKGEAR,
  getAllWardrobeItems,
  getWardrobeItem,
  getWardrobeTop,
  getWardrobeBottom,
  getWardrobeShoes,
  renderWardrobeThumbSvg,
  getStyledTopTexture,
  getStyledBottomTexture,
  getStyledShoesTexture,
  buildModularHeadwear,
  buildModularBackGear,
  attachModularClothingMesh,
} from "./modularWardrobe.js";
import mageModelUrl from "../assets/models/characters/anime-female-mage/anime_female_mage.glb?url";
import boyBaseVrmUrl from "../assets/models/characters/boy-base.vrm?url";
import girlBaseVrmUrl from "../assets/models/characters/girl-base.vrm?url";
import violetStarVrmUrl from "../assets/models/characters/vroid-sakura-set.vrm?url";
import headTextureUrl from "../assets/models/characters/anime-female-mage/textures/head_color.webp?url";
import bodyTextureUrl from "../assets/models/characters/anime-female-mage/textures/body_color.webp?url";
import eyesTextureUrl from "../assets/models/characters/anime-female-mage/textures/eyes_color.webp?url";
import hairTextureUrl from "../assets/models/characters/anime-female-mage/textures/hair_color.webp?url";
import outfitTextureUrl from "../assets/models/characters/anime-female-mage/textures/outfit_color.webp?url";

const loader = new GLTFLoader();
const vrmLoader = new GLTFLoader();
vrmLoader.register(parser => new VRMLoaderPlugin(parser));
const fbxLoader = new FBXLoader();
const textureLoader = new THREE.TextureLoader();
const assetCache = new Map();
let mageTexturePromise;
let maidTexturePromise;
const catalogById = new Map(catalog.freeCharacters.map(character => [character.id, character]));

const publicAssetUrl = path => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;
const maidModelUrl = publicAssetUrl("assets/models/characters/maid/Maid.fbx");
const pumpkinModelUrl = publicAssetUrl("assets/models/characters/jack-pumpkin/Jack.fbx");

const modelUrls = {
  "boy-base": boyBaseVrmUrl,
  "girl-base": girlBaseVrmUrl,
  "violet-star-set": violetStarVrmUrl,
};

const LEGACY_CHARACTER_MAP = {
  "ren-base": "boy-base",
  "kai-blue": "boy-base",
  "ren-dj": "boy-base",
  "sora-scholar": "boy-base",
  "juniper-tech": "boy-base",
  "mochi-bot": "boy-base",
  "kaito-bot": "boy-base",
  "sakura-street": "girl-base",
  "violet-atelier": "girl-base",
  "mei-crimson": "girl-base",
  "yuki-idol": "girl-base",
};

const toonGradient = new THREE.DataTexture(
  new Uint8Array([165, 165, 165, 220, 220, 220, 255, 255, 255]),
  3,
  1,
  THREE.RGBFormat
);
toonGradient.minFilter = THREE.NearestFilter;
toonGradient.magFilter = THREE.NearestFilter;
toonGradient.generateMipmaps = false;
toonGradient.needsUpdate = true;

function modelUrl(characterId) {
  const character = catalogById.get(characterId);
  if (!character) throw new Error(`Unknown character: ${characterId}`);
  const url = modelUrls[characterId];
  if (!url) throw new Error(`No bundled model URL for ${character.name}`);
  return url;
}

function loadMageTextures() {
  if (!mageTexturePromise) {
    const files = { head: headTextureUrl, body: bodyTextureUrl, eyes: eyesTextureUrl, hair: hairTextureUrl, outfit: outfitTextureUrl };
    mageTexturePromise = Promise.all(Object.entries(files).map(async ([name, url]) => {
      const texture = await textureLoader.loadAsync(url);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = true;
      texture.needsUpdate = true;
      return [name, texture];
    })).then(entries => Object.fromEntries(entries)).catch(error => {
      mageTexturePromise = null;
      throw error;
    });
  }
  return mageTexturePromise;
}

function loadMaidTextures() {
  if (!maidTexturePromise) {
    const names = ["Body_Tex", "Clothes_Tex", "Eyebrows_tex", "EyeHighlights_tex", "Eyelashes_Tex", "Eyes_Tex", "EyeWhite_Tex", "Face_Tex", "Hair1_Tex", "Hair2_Tex", "Mouth_tex", "Shoes_Tex"];
    maidTexturePromise = Promise.all(names.map(async name => {
      const texture = await textureLoader.loadAsync(publicAssetUrl(`assets/models/characters/maid/Textures/${name}.png`));
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      return [name.toLowerCase(), texture];
    })).then(entries => Object.fromEntries(entries)).catch(error => {
      maidTexturePromise = null;
      throw error;
    });
  }
  return maidTexturePromise;
}

function applyMaidTextures(scene, textures) {
  scene.traverse(object => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      const name = material.name.toLowerCase();
      let textureName = null;
      let isAlphaCutout = false;
      let isOverlayDecal = false;
      if (name.includes("body_00_skin")) {
        textureName = "body_tex";
      } else if (name.includes("face_00_skin")) {
        textureName = "face_tex";
      } else if (name.includes("hairback")) {
        textureName = "hair1_tex";
        isAlphaCutout = true;
      } else if (name.includes("hair_00")) {
        textureName = "hair2_tex";
        material.side = THREE.DoubleSide;
      } else if (name.includes("tops")) {
        textureName = "clothes_tex";
        isAlphaCutout = true;
      } else if (name.includes("shoes")) {
        textureName = "shoes_tex";
        isAlphaCutout = true;
      } else if (name.includes("facemouth")) {
        textureName = "mouth_tex";
        isOverlayDecal = true;
      } else if (name.includes("eyewhite")) {
        textureName = "eyewhite_tex";
        isAlphaCutout = true;
      } else if (name.includes("eyeiris")) {
        textureName = "eyes_tex";
        isAlphaCutout = true;
        material.polygonOffset = true;
        material.polygonOffsetFactor = -1;
      } else if (name.includes("eyehighlight")) {
        textureName = "eyehighlights_tex";
        isOverlayDecal = true;
        material.polygonOffset = true;
        material.polygonOffsetFactor = -2;
      } else if (name.includes("facebrow")) {
        textureName = "eyebrows_tex";
        isOverlayDecal = true;
        material.polygonOffset = true;
        material.polygonOffsetFactor = -1;
      } else if (name.includes("faceeyeline")) {
        textureName = "eyelashes_tex";
        isOverlayDecal = true;
        material.polygonOffset = true;
        material.polygonOffsetFactor = -2;
      }
      const map = textureName && textures[textureName];
      if (map) {
        material.map = map;
        material.color.set("#ffffff");
        if (isAlphaCutout) {
          material.alphaTest = 0.45;
          material.transparent = false;
          material.side = THREE.DoubleSide;
          material.depthWrite = true;
        } else if (isOverlayDecal) {
          material.transparent = true;
          material.alphaTest = 0.05;
          material.side = THREE.DoubleSide;
          material.depthWrite = false;
        }
        material.needsUpdate = true;
      }
    }
  });
}

export function loadCharacterModel(characterId) {
  const url = modelUrl(characterId);
  if (!assetCache.has(url)) {
    const format = catalogById.get(characterId).modelFormat;
    const promise = (format === "fbx"
      ? fbxLoader.loadAsync(url).then(scene => ({ scene, animations: scene.animations || [] }))
      : loader.loadAsync(url)).catch(error => {
      assetCache.delete(url);
      throw new Error(`Could not load ${catalogById.get(characterId).name}: ${error.message}`);
    });
    assetCache.set(url, promise);
  }
  return assetCache.get(url);
}

/** Load an independent official @pixiv/three-vrm instance (with its own blinking & hair physics). */
async function loadOfficialVrm(url) {
  const gltf = await vrmLoader.loadAsync(url);
  const vrm = gltf.userData?.vrm;
  if (!vrm) throw new Error("This file does not contain a valid VRM humanoid avatar.");
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons(gltf.scene);
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse(obj => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.frustumCulled = false;
    }
  });
  return { vrm, animations: gltf.animations || [] };
}

function cloneMaterials(scene, renderStyle) {
  scene.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = false;

    const toAnimeMaterial = (source, hasVertexPaint) => {
      const material = new THREE.MeshToonMaterial({
        name: source.name,
        color: renderStyle === "vertex-painted" ? new THREE.Color("#ffffff") : (source.color?.clone() || new THREE.Color("#ffffff")),
        map: source.map || null,
        gradientMap: toonGradient,
        side: source.side ?? THREE.FrontSide,
        transparent: source.transparent,
        opacity: source.opacity,
        alphaTest: source.transparent ? 0.15 : 0,
        vertexColors: renderStyle === "vertex-painted" ? hasVertexPaint : Boolean(source.vertexColors),
        depthWrite: source.depthWrite ?? true,
        emissive: new THREE.Color("#2a2830"),
        emissiveIntensity: 0.24,
      });
      material.name = source.name;
      return material;
    };
    const hasVertexPaint = Boolean(object.geometry?.getAttribute("color"));
    if (Array.isArray(object.material)) object.material = object.material.map(material => toAnimeMaterial(material, hasVertexPaint));
    else object.material = toAnimeMaterial(object.material, hasVertexPaint);
  });
}

function applyArtistTextures(scene, textures) {
  scene.traverse(object => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      const texture = textures[material.name.toLowerCase()];
      if (!texture) continue;
      material.map = texture;
      material.color.set("#ffffff");
      material.needsUpdate = true;
    }
  });
}

const OUTFITS = {
  "teal-traveler": { cloth: "#48a2b2", cloth2: "#d8f2f5", pants: "#292a35", shoe: "#493a37", accessory: "#6e4e3f" },
  "petal-pop": { cloth: "#ff8ab8", cloth2: "#ffe0ed", pants: "#5e4869", shoe: "#55444a", accessory: "#f2adc0" },
  "rose-afterglow": { cloth: "#d96090", cloth2: "#ffd1e2", pants: "#54436b", shoe: "#4c3f48", accessory: "#f3c1d0" },
  "skyline-bomber": { cloth: "#5ba3e0", cloth2: "#eef8ff", pants: "#3e5268", shoe: "#f2f7fb", accessory: "#d9eefb" },
  "cloud-campus": { cloth: "#f0f7fc", cloth2: "#a8d2ee", pants: "#435d7a", shoe: "#f5fbff", accessory: "#b7dcef" },
  "iris-layered": { cloth: "#a577cc", cloth2: "#f1dcff", pants: "#684883", shoe: "#49374e", accessory: "#dabbea" },
  "amethyst-evening": { cloth: "#8854b0", cloth2: "#f5dcff", pants: "#5e3d78", shoe: "#fff1fc", accessory: "#c6a0d8" },
  "forest-runner": { cloth: "#3d7a6c", cloth2: "#bdf299", pants: "#293633", shoe: "#b9e984", accessory: "#8ec96a" },
  "moss-after-dark": { cloth: "#2d574d", cloth2: "#9ee878", pants: "#202c2b", shoe: "#aff183", accessory: "#a4e978" },
  "shanghai-qipao": { cloth: "#e0354b", cloth2: "#ffbfca", pants: "#7f1d1d", shoe: "#5c1111", accessory: "#fbbf24" },
  "neon-dj": { cloth: "#3b357a", cloth2: "#ff5ca8", pants: "#1e293b", shoe: "#38bdf8", accessory: "#c084fc" },
  "bund-tuxedo": { cloth: "#334155", cloth2: "#f8fafc", pants: "#1e293b", shoe: "#27272a", accessory: "#facc15" },
  "wukang-trench": { cloth: "#d4ac80", cloth2: "#fef3c7", pants: "#57534e", shoe: "#6b4830", accessory: "#3f7050" },
  "jade-scholar": { cloth: "#348c6a", cloth2: "#e8f8ef", pants: "#26473a", shoe: "#3b322c", accessory: "#facc15" },
  "maid-pink": { cloth: "#ffffff", cloth2: "#ffffff", pants: "#ffffff", shoe: "#ffffff", accessory: "#ffbfd4" },
  "pumpkin-classic": { cloth: "#394a33", cloth2: "#e97932", pants: "#302b2b", shoe: "#231f20", accessory: "#f59e0b" }
};

const HAIR_COLORS = { rose: "#f28cb1", midnight: "#384b6e", violet: "#8b64b8", espresso: "#8c6552", silver: "#e4e7f2", mint: "#84d1b8" };
const SKIN_TONES = { warm: "#fce0ce", peach: "#f5cdb4", bronze: "#d9a282", deep: "#a6755b", porcelain: "#fff0e6" };
const EYE_COLORS = { ocean: "#68a8d8", amber: "#d9924c", violet: "#b584e0", green: "#68ba96" };

const outfitTextureCache = new Map();

function getRecoloredOutfitTexture(baseTexture, outfitId) {
  if (!baseTexture?.image || outfitId === "teal-traveler") return baseTexture;
  const cacheKey = `${baseTexture.uuid}:${outfitId}`;
  if (outfitTextureCache.has(cacheKey)) return outfitTextureCache.get(cacheKey);
  const targets = {
    "shanghai-qipao": [210, 38, 62],
    "petal-pop": [242, 120, 170],
    "rose-afterglow": [220, 82, 138],
    "amethyst-evening": [145, 78, 205],
    "neon-dj": [110, 56, 225],
  };
  const rgb = targets[outfitId];
  if (!rgb) return baseTexture;
  const img = baseTexture.image;
  const c = document.createElement("canvas");
  c.width = img.width || 512;
  c.height = img.height || 512;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max > 0 ? (max - min) / max : 0;
    if (sat > 0.16 && b >= r * 0.95 && g >= r * 0.9) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const boost = Math.min(1.35, 0.45 + lum * 1.15);
      px[i] = Math.min(255, Math.round(rgb[0] * boost));
      px[i + 1] = Math.min(255, Math.round(rgb[1] * boost));
      px[i + 2] = Math.min(255, Math.round(rgb[2] * boost));
    }
  }
  ctx.putImageData(data, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.needsUpdate = true;
  outfitTextureCache.set(cacheKey, tex);
  return tex;
}

const baseBodyTextureCache = new Map();

/**
 * Creates a clean, modest athletic starter base texture (fitted white tank + dark charcoal shorts)
 * painted cleanly over the intact VRoid/Maid body UV map so Boy Base & Girl Base look great with NO outfit!
 */
function getCleanBaseBodyTexture(baseTex, kind = "vrm-boy") {
  if (!baseTex?.image) return baseTex;
  if (baseBodyTextureCache.has(kind)) return baseBodyTextureCache.get(kind);
  const img = baseTex.image;
  const w = Math.min(1024, img.width || 1024);
  const h = Math.min(1024, img.height || 1024);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");

  // Fill solid warm anime skin background first so zero transparent alpha holes ever show!
  ctx.fillStyle = kind === "vrm-boy" ? "#f9dfd0" : "#fde9dc";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  if (kind === "vrm-boy") {
    // 1. Clean warm skin over full torso, arms, hips, thighs, calves & feet
    ctx.fillStyle = "#f5d6c3";
    ctx.fillRect(w * 0.23, h * 0.11, w * 0.54, h * 0.67); // torso + pelvis + feet
    ctx.fillRect(0, h * 0.48, w * 0.24, h * 0.52);        // left leg + calf + sock area
    ctx.fillRect(w * 0.76, h * 0.48, w * 0.24, h * 0.52); // right leg + calf + sock area

    // 2. Masculine athletic crewneck T-shirt (cool heather slate-grey with short sleeves on upper arms!)
    ctx.fillStyle = "#d8dfe8";
    ctx.fillRect(w * 0.23, h * 0.12, w * 0.54, h * 0.36); // full crewneck torso
    ctx.fillRect(0, 0, w * 0.24, h * 0.23);               // left T-shirt short sleeve
    ctx.fillRect(w * 0.76, 0, w * 0.24, h * 0.23);        // right T-shirt short sleeve
    // Crisp dark crewneck collar & sleeve cuff hems
    ctx.fillStyle = "#475569";
    ctx.fillRect(w * 0.23, h * 0.12, w * 0.54, h * 0.024);
    ctx.fillRect(0, h * 0.215, w * 0.24, h * 0.016);
    ctx.fillRect(w * 0.76, h * 0.215, w * 0.24, h * 0.016);
    // Minimalist chest stripe detail
    ctx.fillStyle = "#334155";
    ctx.fillRect(w * 0.28, h * 0.23, w * 0.44, h * 0.025);

    // 3. Longer knee-length masculine navy/charcoal gym shorts over pelvis & thighs
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(w * 0.22, h * 0.46, w * 0.56, h * 0.18);
    ctx.fillRect(0, h * 0.47, w * 0.24, h * 0.23);
    ctx.fillRect(w * 0.76, h * 0.47, w * 0.24, h * 0.23);
    // Athletic waistband & white side trim stripe on shorts
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(w * 0.22, h * 0.46, w * 0.56, h * 0.026);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, h * 0.685, w * 0.24, h * 0.014);
    ctx.fillRect(w * 0.76, h * 0.685, w * 0.24, h * 0.014);
  } else {
    // Girl Base (Maid.fbx Body_Tex): smooth skin + crisp full-length white tank + solid dark athletic shorts!
    ctx.fillStyle = "#fde9dc";
    ctx.fillRect(0, 0, w, h); // completely smooth warm anime skin base (removes wrist bands, grey midriff shadow, stocking lines!)

    // Modest crisp fitted white athletic tank top cleanly meeting waistband (no midriff gap!)
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(w * 0.22, h * 0.19, w * 0.56, h * 0.31);
    ctx.fillRect(w * 0.27, h * 0.10, w * 0.09, h * 0.11); // left strap
    ctx.fillRect(w * 0.64, h * 0.10, w * 0.09, h * 0.11); // right strap

    // Solid dark charcoal athletic shorts over hips & upper thighs
    ctx.fillStyle = "#2b3648";
    ctx.fillRect(w * 0.22, h * 0.48, w * 0.56, h * 0.14);
    ctx.fillRect(0, h * 0.51, w * 0.23, h * 0.11);
    ctx.fillRect(w * 0.77, h * 0.51, w * 0.23, h * 0.11);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(w * 0.22, h * 0.48, w * 0.56, h * 0.02);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = baseTex.flipY;
  tex.needsUpdate = true;
  baseBodyTextureCache.set(kind, tex);
  return tex;
}

function applyAppearance(scene, appearance, renderStyle, textureSet, isCustomVrm = false) {
  // User-uploaded custom .vrm avatars keep their 100% original VRoid Studio colors & shaders untouched!
  if (renderStyle === "authored" || isCustomVrm) return;
  const outfit = OUTFITS[appearance.outfitId] || OUTFITS["cloud-campus"];
  const topId = appearance.topId ?? "none";
  const bottomId = appearance.bottomId ?? "none";
  const shoesId = appearance.shoesId ?? "none";
  const topSlot = getWardrobeTop(topId, appearance.customTop);
  const bottomSlot = getWardrobeBottom(bottomId);
  const shoesSlot = getWardrobeShoes(shoesId);
  const hasTop = topId !== "none";
  const hasBottom = bottomId !== "none";
  const hasShoes = shoesId !== "none";
  const topHex = topSlot?.color || outfit.cloth;
  const bottomHex = bottomSlot?.color || outfit.pants;
  const shoeHex = shoesSlot?.color || outfit.shoe;
  const hair = HAIR_COLORS[appearance.hairColor] || HAIR_COLORS.espresso;
  const skin = SKIN_TONES[appearance.skinTone] || SKIN_TONES.warm;
  const eyes = EYE_COLORS[appearance.eyeColor] || EYE_COLORS.ocean;
  const white = new THREE.Color("#ffffff");

  scene.traverse(object => {
    if (!object.isMesh) return;
    const apply = material => {
      if (!material?.color) return;
      const name = (material.name || "").toLowerCase();
      if (renderStyle === "vrm" || textureSet === "maid") {
        if (name.includes("tops") || name.includes("clothes")) {
          material.visible = hasTop;
          if (hasTop) {
            if (material.userData.origTopMap === undefined) material.userData.origTopMap = material.map || null;
            if (topSlot && topSlot.style && topSlot.style !== "base") {
              const styledTex = getStyledTopTexture(topSlot, material.userData.origTopMap);
              material.map = styledTex;
              if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                material.shadeMultiplyTexture = styledTex;
              }
              material.color.set("#ffffff");
              material.needsUpdate = true;
            } else {
              if (material.userData.origTopMap !== undefined && material.map !== material.userData.origTopMap) {
                material.map = material.userData.origTopMap;
                if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                  material.shadeMultiplyTexture = material.userData.origTopMap;
                }
                material.needsUpdate = true;
              }
              material.color.set(topHex).lerp(white, 0.22);
            }
          }
        } else if (name.includes("bottoms")) {
          material.visible = hasBottom;
          if (hasBottom) {
            if (material.userData.origBottomMap === undefined) material.userData.origBottomMap = material.map || null;
            if (bottomSlot && bottomSlot.style && bottomSlot.style !== "base") {
              const styledBottom = getStyledBottomTexture(bottomSlot, material.userData.origBottomMap);
              material.map = styledBottom;
              if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                material.shadeMultiplyTexture = styledBottom;
              }
              material.color.set("#ffffff");
              material.needsUpdate = true;
            } else {
              if (material.userData.origBottomMap !== undefined && material.map !== material.userData.origBottomMap) {
                material.map = material.userData.origBottomMap;
                if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                  material.shadeMultiplyTexture = material.userData.origBottomMap;
                }
                material.needsUpdate = true;
              }
              material.color.set(bottomHex).lerp(white, 0.25);
            }
          }
        } else if (name.includes("shoes")) {
          material.visible = hasShoes;
          if (hasShoes) {
            if (material.userData.origShoesMap === undefined) material.userData.origShoesMap = material.map || null;
            if (shoesSlot && shoesSlot.style && shoesSlot.style !== "base") {
              const styledShoes = getStyledShoesTexture(shoesSlot, material.userData.origShoesMap);
              material.map = styledShoes;
              if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                material.shadeMultiplyTexture = styledShoes;
              }
              material.color.set("#ffffff");
              material.needsUpdate = true;
            } else {
              if (material.userData.origShoesMap !== undefined && material.map !== material.userData.origShoesMap) {
                material.map = material.userData.origShoesMap;
                if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                  material.shadeMultiplyTexture = material.userData.origShoesMap;
                }
                material.needsUpdate = true;
              }
              material.color.set(shoeHex).lerp(white, 0.30);
            }
          }
        } else if (name.includes("accessory") || name.includes("tie")) {
          material.visible = hasTop;
          if (hasTop) material.color.set(topSlot?.accent || outfit.accessory).lerp(white, 0.2);
        } else if (name.includes("hair")) {
          if (appearance.hairColor === "midnight") material.color.set("#ffffff");
          else material.color.set(hair).lerp(white, 0.35);
        } else if (name.includes("body") || name.includes("skin")) {
          // Ensure full intact body mesh renders cleanly with modest athletic starter tee/tank + shorts underneath!
          if (name.includes("body")) {
            if (!material.userData.baseBodyApplied && material.map) {
              material.userData.baseBodyApplied = true;
              const isMaleVrm = name.startsWith("m00") || appearance.characterId === "boy-base";
              const cleanBodyTex = getCleanBaseBodyTexture(material.map, isMaleVrm ? "vrm-boy" : "maid-girl");
              material.map = cleanBodyTex;
              if ("shadeMultiplyTexture" in material && material.shadeMultiplyTexture) {
                material.shadeMultiplyTexture = cleanBodyTex;
              }
              material.alphaTest = 0;
              material.transparent = false;
              material.needsUpdate = true;
            }
          }
          material.color.set(skin).lerp(new THREE.Color("#fff7f2"), 0.80);
          if (material.emissive) {
            material.emissive.set("#443026");
            material.emissiveIntensity = 0.18;
          }
        } else if (name.includes("eyeiris")) {
          material.color.set(eyes).lerp(white, 0.35);
        }
        return;
      }
      if (renderStyle === "vertex-painted") {
        if (name === "head" || name === "body") material.color.set(skin).lerp(white, 0.85);
        else if (name === "eyes") material.color.set(eyes).lerp(white, 0.6);
        else if (name === "hair") {
          if (appearance.hairColor === "espresso") material.color.set("#ffffff");
          else material.color.set(hair).lerp(white, 0.45);
        } else if (name === "outfit") {
          if (!material.userData.baseOutfitMap && material.map) material.userData.baseOutfitMap = material.map;
          if (material.userData.baseOutfitMap) {
            material.map = getRecoloredOutfitTexture(material.userData.baseOutfitMap, appearance.outfitId);
            material.color.set("#ffffff");
            material.needsUpdate = true;
          }
        }
      }
    };
    const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
    objectMaterials.forEach(apply);
  });
}

function buildHeadAccessory(type) {
  if (!type) return null;
  const g = new THREE.Group();
  g.name = "WearableHeadAccessory";
  if (type === "headphones") {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.018, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#1e1b4b", roughness: 0.3, metalness: 0.6 })
    );
    band.position.set(0, 0.14, 0);
    g.add(band);
    const glowMat = new THREE.MeshBasicMaterial({ color: "#00f0ff" });
    const cupMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.3, metalness: 0.5 });
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.145, 0.10, 0);
      g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 18), glowMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * 0.168, 0.10, 0);
      g.add(ring);
    }
  } else if (type === "crown") {
    const goldMat = new THREE.MeshStandardMaterial({ color: "#facc15", emissive: "#b45309", emissiveIntensity: 0.35, metalness: 0.75, roughness: 0.25 });
    const rubyMat = new THREE.MeshBasicMaterial({ color: "#ff2a6d" });
    const base = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 20), goldMat);
    base.rotation.x = Math.PI / 2;
    base.position.set(0, 0.21, 0.01);
    g.add(base);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.065, 6), goldMat);
      spike.position.set(Math.cos(ang) * 0.082, 0.24, Math.sin(ang) * 0.082 + 0.01);
      g.add(spike);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018), rubyMat);
    gem.position.set(0, 0.23, 0.095);
    g.add(gem);
  } else if (type === "catears") {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.012, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: "#2d1a2e", roughness: 0.4 })
    );
    band.position.set(0, 0.14, 0);
    g.add(band);
    const outerMat = new THREE.MeshStandardMaterial({ color: "#3b233d", roughness: 0.45 });
    const innerMat = new THREE.MeshBasicMaterial({ color: "#ff7eb6" });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.10, 4), outerMat);
      ear.position.set(side * 0.085, 0.24, 0.01);
      ear.rotation.z = -side * 0.24;
      g.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.06, 4), innerMat);
      inner.position.set(side * 0.085, 0.235, 0.024);
      inner.rotation.z = -side * 0.24;
      g.add(inner);
    }
  } else if (type === "glasses") {
    const rimMat = new THREE.MeshStandardMaterial({ color: "#d4af37", metalness: 0.8, roughness: 0.2 });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0045, 8, 18), rimMat);
      lens.position.set(side * 0.042, 0.085, -0.105);
      g.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.005, 0.005), rimMat);
    bridge.position.set(0, 0.088, -0.105);
    g.add(bridge);
  }
  return g;
}

/** Cute Cluster/VRChat-inspired Glossy Retro TV-Bot Mascot with live animated LED eyes! */
function buildTvBotRig(theme, appearance) {
  const isCyber = theme === "cyber";
  const outfit = OUTFITS[appearance.outfitId] || (isCyber ? OUTFITS["neon-dj"] : OUTFITS["cloud-campus"]);
  const accentHex = HAIR_COLORS[appearance.hairColor] || (isCyber ? "#00f0ff" : "#ef4444");
  const eyeHex = EYE_COLORS[appearance.eyeColor] || (isCyber ? "#00f0ff" : "#ffffff");

  const root = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: isCyber ? "#1e1b38" : "#f8fafc", roughness: 0.24, metalness: isCyber ? 0.35 : 0.1 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: outfit.cloth, roughness: 0.35, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.4, roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#151a26", roughness: 0.4 });
  const screenMat = new THREE.MeshStandardMaterial({ color: "#161d2e", roughness: 0.15, metalness: 0.4 });
  const ledMat = new THREE.MeshBasicMaterial({ color: isCyber ? "#00f0ff" : eyeHex });

  // Torso group (bounces & sways cleanly)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.62;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.30, 8, 18), bodyMat);
  torso.position.y = 0.24; torso.castShadow = true; bodyPivot.add(torso);
  const chestBand = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 8, 24), trimMat);
  chestBand.rotation.x = Math.PI / 2; chestBand.position.y = 0.26; bodyPivot.add(chestBand);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.12, 14), darkMat);
  neck.position.y = 0.52; bodyPivot.add(neck);

  // Glossy Retro TV Head
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.78;
  bodyPivot.add(headPivot);

  const tvCase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.44), shellMat);
  tvCase.castShadow = true; headPivot.add(tvCase);
  const tvBezel = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.04), darkMat);
  tvBezel.position.set(0, 0, 0.215); headPivot.add(tvBezel);
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.02), screenMat);
  tvScreen.position.set(0, 0, 0.232); headPivot.add(tvScreen);

  // Animated LED Eyes (pill bars that blink & turn into happy arcs!)
  const eyeL = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 6, 10), ledMat);
  eyeL.position.set(-0.105, 0.02, 0.248); headPivot.add(eyeL);
  const eyeR = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 6, 10), ledMat);
  eyeR.position.set(0.105, 0.02, 0.248); headPivot.add(eyeR);
  // Cute blush cheeks
  const blushMat = new THREE.MeshBasicMaterial({ color: "#ff7eb6" });
  const blushL = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), blushMat);
  blushL.position.set(-0.165, -0.06, 0.246); headPivot.add(blushL);
  const blushR = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), blushMat);
  blushR.position.set(0.165, -0.06, 0.246); headPivot.add(blushR);

  // Bouncing Antenna(s) on top of TV head
  const antennaGroup = new THREE.Group();
  antennaGroup.position.set(0, 0.24, 0);
  headPivot.add(antennaGroup);
  if (isCyber) {
    for (const s of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.22, 8), darkMat);
      rod.position.set(s * 0.14, 0.10, 0); rod.rotation.z = -s * 0.28; antennaGroup.add(rod);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), trimMat);
      orb.position.set(s * 0.18, 0.20, 0); antennaGroup.add(orb);
    }
  } else {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.22, 8), darkMat);
    rod.position.y = 0.10; antennaGroup.add(rod);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), trimMat);
    orb.position.y = 0.22; antennaGroup.add(orb);
  }

  // Smooth Articulated Arms
  const makeArm = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.30, 0.42, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 6, 12), shellMat);
    sleeve.position.y = -0.18; sleeve.castShadow = true; pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), trimMat);
    hand.position.y = -0.35; pivot.add(hand);
    bodyPivot.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Smooth Articulated Legs & Boots
  const makeLeg = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.125, 0.56, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.30, 6, 12), darkMat);
    leg.position.y = -0.22; leg.castShadow = true; pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.24), shellMat);
    shoe.position.set(0, -0.49, 0.04); shoe.castShadow = true; pivot.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.03, 0.25), trimMat);
    sole.position.set(0, -0.545, 0.04); pivot.add(sole);
    root.add(pivot);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  return {
    root,
    parts: { bodyPivot, headPivot, antennaGroup, armL, armR, legL, legR, eyeL, eyeR, bodyMat, trimMat, ledMat, shellMat },
    recolor(nextAppearance) {
      const nextOutfit = OUTFITS[nextAppearance.outfitId] || (isCyber ? OUTFITS["neon-dj"] : OUTFITS["cloud-campus"]);
      const nextAccent = HAIR_COLORS[nextAppearance.hairColor] || (isCyber ? "#00f0ff" : "#ef4444");
      const nextEye = EYE_COLORS[nextAppearance.eyeColor] || (isCyber ? "#00f0ff" : "#ffffff");
      bodyMat.color.set(nextOutfit.cloth);
      trimMat.color.set(nextAccent);
      trimMat.emissive.set(nextAccent);
      ledMat.color.set(isCyber ? nextEye : nextEye);
    }
  };
}

function normalizeCharacterBounds(model, targetHeight = 1.72) {
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  if (size.y > 0.05 && Number.isFinite(size.y)) {
    const unitScale = targetHeight / size.y;
    model.scale.multiplyScalar(unitScale);
    model.updateMatrixWorld(true);
    const scaledBounds = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(scaledBounds.min.y)) {
      model.position.y -= scaledBounds.min.y;
    }
  }
}

/** Reusable character scene controller for Three.js world & studio preview. */
export function createCharacter({ characterId = "boy-base", outfitId, playerIdentity = "guest", appearance = {}, onStatus = () => {} } = {}) {
  const isCustomVrm = typeof characterId === "string" && characterId.startsWith("custom-vrm:");
  const resolvedId = isCustomVrm ? characterId : (LEGACY_CHARACTER_MAP[characterId] || characterId);
  const character = isCustomVrm
    ? { id: characterId, name: appearance.customVrmName || "Custom VRM Avatar", renderStyle: "vrm", renderScale: 1.04, outfitId: "cloud-campus" }
    : (catalogById.get(resolvedId) || catalogById.get("boy-base") || catalog.freeCharacters[0]);

  const root = new THREE.Group();
  root.name = `PlayerAvatar:${playerIdentity}`;
  root.userData.playerIdentity = playerIdentity;
  root.userData.characterId = character.id;
  root.userData.renderScale = character.renderScale || 1;

  let mixer = null, actions = new Map(), currentAction = null, model = null, loaded = false;
  let vrmInstance = null;
  let tvBot = null;
  let currentState = "idle";
  let proceduralTime = 0;
  let blinkTimer = 2.0 + Math.random() * 2.5;
  let blinkPhase = 0;
  let wearableGroup = null;
  let backGearGroup = null;
  let headAnchor = null;
  let chestAnchor = null;
  let wearableScaleFix = false;
  const restPose = new Map();
  let armBones = [];
  let legBones = [];
  let spineBones = [];
  let baseModelScale = new THREE.Vector3(1, 1, 1);
  let baseModelPosition = new THREE.Vector3();
  let baseModelRotation = new THREE.Euler();
  const state = {
    topId: "none",
    bottomId: "none",
    shoesId: "none",
    accessoryId: "none",
    backGearId: "none",
    ...appearance,
    outfitId: outfitId || appearance.outfitId || character.outfitId,
  };
  const isMixamo = Boolean(character.isMixamoRig);

  function copyRootLayers(obj) {
    if (!obj) return;
    obj.traverse(child => { child.layers.mask = root.layers.mask; });
  }

  function syncWearables() {
    // VRM 0.x raw bones have -Z forward / +Z backward (after rotateVRM0 rotates vrm.scene by PI).
    // Modular headwear/backgear are authored with +Z forward / -Z backward, so flip Y by PI on VRM 0.x!
    const isVrm0 = Boolean(vrmInstance && vrmInstance.meta?.metaVersion === "0");

    // 1. Live 3D Headwear slot (signature | none | headphones | glasses | cat-ears | cap | beanie | halo | crown)
    if (wearableGroup) {
      wearableGroup.parent?.remove(wearableGroup);
      wearableGroup = null;
    }
    const rawHeadwear = state.accessoryId || "signature";
    const resolvedHeadwear = rawHeadwear === "signature" ? (character.headAccessory || "none") : rawHeadwear;
    if (resolvedHeadwear && resolvedHeadwear !== "none" && !tvBot) {
      wearableGroup = buildModularHeadwear(resolvedHeadwear);
      if (wearableGroup) {
        if (isVrm0) wearableGroup.rotation.y = Math.PI;
        if (headAnchor) {
          if (wearableScaleFix) {
            const ws = new THREE.Vector3();
            headAnchor.getWorldScale(ws);
            if (ws.x > 0.001) wearableGroup.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
            if (character.renderStyle === "vertex-painted" && resolvedHeadwear === "crown") {
              wearableGroup.position.set(0, -0.14, 0.01);
            }
          }
          headAnchor.add(wearableGroup);
        } else if (model) {
          wearableGroup.position.set(0, 1.54, 0);
          model.add(wearableGroup);
        }
        copyRootLayers(wearableGroup);
      }
    }

    // 2. Live 3D Back Gear slot (none | backpack | cyber-wings | angel-wings | guitar | scarf-cape)
    if (backGearGroup) {
      backGearGroup.parent?.remove(backGearGroup);
      backGearGroup = null;
    }
    const resolvedBack = state.backGearId || "none";
    if (resolvedBack && resolvedBack !== "none") {
      backGearGroup = buildModularBackGear(resolvedBack);
      if (backGearGroup) {
        if (isVrm0) backGearGroup.rotation.y = Math.PI;
        if (tvBot) {
          backGearGroup.position.set(0, 0.24, -0.05);
          tvBot.parts.bodyPivot.add(backGearGroup);
        } else if (chestAnchor) {
          if (wearableScaleFix) {
            const ws = new THREE.Vector3();
            chestAnchor.getWorldScale(ws);
            if (ws.x > 0.001) backGearGroup.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
          }
          chestAnchor.add(backGearGroup);
        } else if (model) {
          backGearGroup.position.set(0, 1.15, 0);
          model.add(backGearGroup);
        }
        copyRootLayers(backGearGroup);
      }
    }
  }

  let ready;
  if (character.renderStyle === "tv-bot") {
    // Instant adorable animated TV-Bot!
    tvBot = buildTvBotRig(character.botTheme || "white", state);
    model = tvBot.root;
    baseModelScale.copy(model.scale);
    baseModelPosition.copy(model.position);
    baseModelRotation.copy(model.rotation);
    root.add(model);
    syncWearables();
    loaded = true;
    ready = Promise.resolve(model).then(m => {
      onStatus({ state: "ready", character: character.name });
      return m;
    });
  } else if (character.renderStyle === "vrm") {
    // Official @pixiv/three-vrm pipeline (blinking eyes, live hair/hoodie physics, universal VRM 0.x & 1.0 support!)
    ready = (async () => {
      const url = isCustomVrm ? await getCustomVrmUrl(character.id) : modelUrl(character.id);
      if (!url) throw new Error("Custom VRM avatar was not found on this device.");
      const { vrm, animations } = await loadOfficialVrm(url);
      vrmInstance = vrm;
      // VRMUtils.rotateVRM0 standardizes both VRM 0.x and VRM 1.0 to face +Z cleanly toward camera & forward motion!
      const wrapper = new THREE.Group();
      wrapper.add(vrm.scene);
      normalizeCharacterBounds(wrapper, 1.72);
      applyAppearance(vrm.scene, state, "vrm", null, isCustomVrm || Boolean(character.preserveAuthored));

      // Bind official VRM Head & Chest bones for live hot-swappable 3D Headwear & Back Gear!
      headAnchor = vrm.humanoid?.getRawBoneNode("head") || null;
      chestAnchor = vrm.humanoid?.getRawBoneNode("upperChest") || vrm.humanoid?.getRawBoneNode("chest") || vrm.humanoid?.getRawBoneNode("spine") || null;
      wearableScaleFix = false;

      model = wrapper;
      baseModelScale.copy(model.scale);
      baseModelPosition.copy(model.position);
      baseModelRotation.copy(model.rotation);
      root.add(model);
      syncWearables();
      mixer = new THREE.AnimationMixer(vrm.scene);
      for (const clip of animations) actions.set(clip.name.toLowerCase(), mixer.clipAction(clip));
      loaded = true;
      setAnimation(currentState, 0);
      onStatus({ state: "ready", character: character.name });
      return model;
    })().catch(error => {
      onStatus({ state: "error", character: character.name, error });
      return null;
    });
  } else {
    // High-detail GLB / FBX anime models (Mira, Mei, Hana, Yuki, Jack)
    ready = Promise.all([
      loadCharacterModel(character.id),
      character.renderStyle === "vertex-painted" ? loadMageTextures() : character.textureSet === "maid" ? loadMaidTextures() : Promise.resolve(null),
    ]).then(([gltf, textures]) => {
      model = cloneSkinnedScene(gltf.scene);
      normalizeCharacterBounds(model, 1.72);
      cloneMaterials(model, character.renderStyle);
      if (textures && character.renderStyle === "vertex-painted") applyArtistTextures(model, textures);
      if (textures && character.textureSet === "maid") applyMaidTextures(model, textures);
      applyAppearance(model, state, character.renderStyle, character.textureSet, false);

      let headBone = null;
      model.traverse(object => {
        if (!object.isBone) return;
        restPose.set(object, object.quaternion.clone());
        const raw = object.name.toLowerCase();
        if (/\.\d{3}$/.test(raw)) return;
        const clean = raw.replace(/[^a-z]/g, "");
        if (!headBone && (clean.endsWith("head") || raw === "def-spine.006")) headBone = object;
        if (raw.includes("upper_arm") || raw.includes("forearm") || raw.includes("upperarm") || raw.includes("lowerarm") || raw.includes("leftarm") || raw.includes("rightarm")) {
          armBones.push(object);
        } else if (clean.includes("upperleg") || clean.includes("upleg") || clean.includes("thigh") || clean.includes("lowerleg") || clean.includes("calf") || clean.includes("shin") || raw.endsWith("leftleg") || raw.endsWith("rightleg")) {
          legBones.push(object);
        } else if (clean === "spine" || clean === "chest" || clean === "upperchest") {
          spineBones.push(object);
        }
      });

      headAnchor = headBone;
      chestAnchor = spineBones[spineBones.length - 1] || spineBones[0] || null;
      wearableScaleFix = true;

      baseModelScale.copy(model.scale);
      baseModelPosition.copy(model.position);
      baseModelRotation.copy(model.rotation);
      root.add(model);
      syncWearables();
      mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) actions.set(clip.name.toLowerCase(), mixer.clipAction(clip));
      loaded = true;
      setAnimation(currentState, 0);
      onStatus({ state: "ready", character: character.name });
      return model;
    }).catch(error => {
      onStatus({ state: "error", character: character.name, error });
      return null;
    });
  }

  function resetProceduralBones() {
    if (!model) return;
    if (vrmInstance?.humanoid) {
      vrmInstance.humanoid.resetNormalizedPose();
    } else {
      for (const [bone, baseQuat] of restPose.entries()) bone.quaternion.copy(baseQuat);
    }
    model.position.copy(baseModelPosition);
    model.scale.copy(baseModelScale);
    model.rotation.copy(baseModelRotation);
  }

  function resolveClipKey(key) {
    if (actions.has(key)) return key;
    if (key === "walk" && actions.has("run")) return "run";
    if (key === "dance" && actions.has("combat_idle_01")) return "combat_idle_01";
    if (key === "celebrate" && actions.has("combat_spin_up_01")) return "combat_spin_up_01";
    if (key === "wave" && actions.has("scratch_head_01")) return "scratch_head_01";
    if (key === "jump" && actions.has("run")) return "run";
    if (key === "exercise" && actions.has("run")) return "run";
    return actions.has("idle") ? "idle" : null;
  }

  function setAnimation(nextState, crossFade = 0.18) {
    const key = String(nextState || "Idle").toLowerCase();
    const prevClip = resolveClipKey(currentState);
    if (!prevClip || currentState === "sit") resetProceduralBones();
    currentState = key;
    proceduralTime = 0;

    if (tvBot || vrmInstance) return;

    const clipKey = resolveClipKey(key);
    const action = clipKey ? actions.get(clipKey) : null;
    if (key === "sit" && !actions.has("sit") && mixer) {
      if (currentAction) { currentAction.stop(); currentAction = null; }
      resetProceduralBones();
      return;
    }
    if (!action) return;
    action.timeScale = (key === "walk" && clipKey === "run") ? 0.62 : 1;
    if (action === currentAction) return;
    action.reset();
    action.enabled = true;
    action.setEffectiveWeight(1);
    const oneShot = ["jump", "land", "wave", "celebrate"].includes(key) && actions.has(clipKey);
    action.setLoop(oneShot ? THREE.LoopOnce : THREE.LoopRepeat, oneShot ? 1 : Infinity);
    action.clampWhenFinished = oneShot;
    if (currentAction) action.crossFadeFrom(currentAction, crossFade, true);
    action.play();
    currentAction = action;
  }

  function setOutfit(nextOutfitId) {
    if (!OUTFITS[nextOutfitId]) return false;
    state.outfitId = nextOutfitId;
    if (tvBot) tvBot.recolor(state);
    else if (vrmInstance) applyAppearance(vrmInstance.scene, state, "vrm", null, isCustomVrm || Boolean(character.preserveAuthored));
    else if (model) applyAppearance(model, state, character.renderStyle, character.textureSet, false);
    return true;
  }

  function updateAppearance(nextAppearance = {}) {
    Object.assign(state, nextAppearance);
    if (loaded) syncWearables();
    if (tvBot) tvBot.recolor(state);
    else if (vrmInstance) applyAppearance(vrmInstance.scene, state, "vrm", null, isCustomVrm || Boolean(character.preserveAuthored));
    else if (model) applyAppearance(model, state, character.renderStyle, character.textureSet, false);
  }

  function applyBoneRotation(bone, euler) {
    const base = restPose.get(bone);
    if (!base) return;
    const offset = new THREE.Quaternion().setFromEuler(euler);
    bone.quaternion.copy(base).multiply(offset);
  }

  const smoothVrmBones = new Map();
  let smoothModelYOffset = 0;
  let smoothModelYawOffset = 0;

  function updateVrmAvatar(delta) {
    const h = vrmInstance.humanoid;
    if (!h) { vrmInstance.update(delta); return; }
    const dt = Math.min(delta, 0.05);
    proceduralTime += dt;
    const t = proceduralTime;
    const wave = currentState === "wave";
    const sit = currentState === "sit";
    const dance = currentState === "dance";
    const celebrate = currentState === "celebrate";
    const exercise = currentState === "exercise";
    const jump = currentState === "jump";
    const land = currentState === "land";
    const running = currentState === "run";
    const walking = currentState === "walk" || running;
    const speed = running ? 10.2 : 6.6;
    const phase = t * speed;
    const swing = walking ? Math.sin(phase) : 0;
    const cosSwing = walking ? Math.cos(phase) : 0;

    // Collect target bone rotations, then smoothly interpolate every bone (zero robotic snapping!)
    // VRM 0.x (after rotateVRM0 180° Y) and VRM 1.0 have opposite X/Z bone signs in normalized space.
    const isVrm1 = vrmInstance.meta?.metaVersion === "1";
    const xzSign = isVrm1 ? -1 : 1;
    const targets = new Map();
    const setRot = (boneName, rx, ry, rz) => {
      targets.set(boneName, [rx * xzSign, ry, rz * xzSign]);
    };

    // Standardized VRM 1.0 Normalized Coordinates:
    // leftUpperArm (+Z drops arm down), rightUpperArm (-Z drops arm down)
    // upperLeg (+X swings leg forward), lowerLeg (-X bends knee backward)
    const breathe = Math.sin(t * 2.0) * 0.024;
    let targetYOffset = 0;
    let targetYawOffset = 0;

    if (sit) {
      targetYOffset = -0.34;
      setRot("hips", 0.04, 0, 0);
      setRot("spine", -0.05, 0, 0);
      setRot("chest", -0.04 + breathe * 0.4, 0, 0);
      setRot("head", 0.03 + Math.sin(t * 1.1) * 0.02, Math.sin(t * 0.65) * 0.06, 0);
      setRot("leftUpperArm", 0.34, 0.08, 1.16);
      setRot("rightUpperArm", 0.34, -0.08, -1.16);
      setRot("leftLowerArm", 0.48, 0.28, 0);
      setRot("rightLowerArm", 0.48, -0.28, 0);
      setRot("leftUpperLeg", 1.32, 0.04, 0.06);
      setRot("rightUpperLeg", 1.32, -0.04, -0.06);
      setRot("leftLowerLeg", -1.36, 0, 0);
      setRot("rightLowerLeg", -1.36, 0, 0);
      setRot("leftFoot", 0.08, 0, 0);
      setRot("rightFoot", 0.08, 0, 0);
    } else if (wave) {
      setRot("hips", 0, 0.05, -0.025);
      setRot("spine", 0.02, -0.03, 0.02);
      setRot("chest", breathe * 0.4, -0.04, 0.025);
      setRot("leftUpperArm", 0.06, 0.04, 1.24 + breathe);
      setRot("leftLowerArm", 0.16, 0.10, 0);
      setRot("rightUpperArm", 0.22, -0.08, 0.48 + Math.sin(t * 7.5) * 0.12);
      setRot("rightLowerArm", 0.28, -0.1, 0.68 + Math.sin(t * 7.5 - 0.35) * 0.22);
      setRot("head", 0.04, Math.sin(t * 3.8) * 0.08, 0.06);
    } else if (dance) {
      const b1 = Math.sin(t * 6.0);
      const b2 = Math.cos(t * 6.0);
      targetYOffset = Math.abs(b1) * 0.055;
      targetYawOffset = Math.sin(t * 3.0) * 0.16;
      setRot("hips", 0.03, b1 * 0.12, b2 * 0.06);
      setRot("spine", 0.04, -b1 * 0.08, -b2 * 0.04);
      setRot("chest", 0.02, b1 * 0.14, b2 * 0.06);
      setRot("leftUpperArm", 0.44 + b1 * 0.26, 0.08, 0.72 + b2 * 0.22);
      setRot("rightUpperArm", 0.44 - b1 * 0.26, -0.08, -0.72 + b2 * 0.22);
      setRot("leftLowerArm", 0.56, 0.36 + b1 * 0.2, 0);
      setRot("rightLowerArm", 0.56, -0.36 + b1 * 0.2, 0);
      setRot("head", Math.abs(b1) * 0.07, -b1 * 0.1, b2 * 0.07);
      setRot("leftUpperLeg", Math.max(0, b1) * 0.24, 0, 0.04);
      setRot("rightUpperLeg", Math.max(0, -b1) * 0.24, 0, -0.04);
      setRot("leftLowerLeg", -Math.max(0, b1) * 0.36, 0, 0);
      setRot("rightLowerLeg", -Math.max(0, -b1) * 0.36, 0, 0);
    } else if (celebrate || jump) {
      const cheer = celebrate ? Math.sin(t * 8.5) * 0.15 : 0;
      setRot("spine", jump ? -0.08 : 0.04, 0, 0);
      setRot("chest", jump ? -0.06 : 0.05, 0, 0);
      setRot("leftUpperArm", 0.24, 0, -0.52 + cheer);
      setRot("rightUpperArm", 0.24, 0, 0.52 - cheer);
      setRot("leftLowerArm", 0.22, 0.08, -0.22);
      setRot("rightLowerArm", 0.22, -0.08, 0.22);
      if (jump) {
        setRot("leftUpperLeg", 0.42, 0, 0.03);
        setRot("rightUpperLeg", 0.22, 0, -0.03);
        setRot("leftLowerLeg", -0.62, 0, 0);
        setRot("rightLowerLeg", -0.36, 0, 0);
        setRot("leftFoot", -0.22, 0, 0);
        setRot("rightFoot", -0.16, 0, 0);
      }
    } else if (exercise) {
      const e = Math.sin(t * 5.2);
      setRot("leftUpperArm", 0.4 + e * 0.35, 0, 0.78);
      setRot("rightUpperArm", 0.4 - e * 0.35, 0, -0.78);
      setRot("leftLowerArm", 0.55, 0, 0);
      setRot("rightLowerArm", 0.55, 0, 0);
    } else if (walking) {
      // Biomechanically natural anime walk & run cycle:
      // Pelvis bob + twist, counter-rotating chest, proper swing-phase knee recovery & ankle pitch!
      const legAmp = running ? 0.62 : 0.38;
      const armAmp = running ? 0.66 : 0.36;
      const kneeAmp = running ? 0.92 : 0.52;
      const leftRecovery = Math.max(0, cosSwing);
      const rightRecovery = Math.max(0, -cosSwing);
      targetYOffset = Math.abs(cosSwing) * (running ? 0.055 : 0.028) - (running ? 0.025 : 0.01);

      setRot("hips", running ? -0.05 : -0.015, -swing * (running ? 0.11 : 0.075), swing * (running ? 0.04 : 0.025));
      setRot("spine", running ? -0.10 : -0.035, swing * (running ? 0.06 : 0.04), -swing * 0.018);
      setRot("chest", running ? -0.07 : -0.02, swing * (running ? 0.11 : 0.07), -swing * 0.02);
      setRot("head", running ? 0.08 : 0.02, -swing * 0.035, 0);

      setRot("leftUpperArm", -swing * armAmp + (running ? 0.12 : 0.04), 0.05, running ? 1.12 : 1.21);
      setRot("rightUpperArm", swing * armAmp + (running ? 0.12 : 0.04), -0.05, running ? -1.12 : -1.21);
      setRot("leftLowerArm", (running ? 0.68 : 0.22) + Math.max(0, -swing) * (running ? 0.42 : 0.24), 0.12, 0);
      setRot("rightLowerArm", (running ? 0.68 : 0.22) + Math.max(0, swing) * (running ? 0.42 : 0.24), -0.12, 0);

      setRot("leftUpperLeg", swing * legAmp + (running ? 0.08 : 0.03), 0, 0.02);
      setRot("rightUpperLeg", -swing * legAmp + (running ? 0.08 : 0.03), 0, -0.02);
      setRot("leftLowerLeg", -0.06 - leftRecovery * kneeAmp, 0, 0);
      setRot("rightLowerLeg", -0.06 - rightRecovery * kneeAmp, 0, 0);
      setRot("leftFoot", leftRecovery * 0.24 - Math.max(0, -swing) * 0.18, 0, 0);
      setRot("rightFoot", rightRecovery * 0.24 - Math.max(0, swing) * 0.18, 0, 0);
    } else {
      // Natural relaxed anime Idle with subtle weight shift, shoulder drop, and breathing!
      const sway = Math.sin(t * 0.95) * 0.018;
      setRot("hips", 0, sway * 0.6, sway);
      setRot("spine", breathe * 0.35, -sway * 0.4, -sway * 0.6);
      setRot("chest", breathe * 0.55, 0, -sway * 0.3);
      setRot("leftUpperArm", 0.05, 0.05, 1.26 + breathe * 0.8);
      setRot("rightUpperArm", 0.05, -0.05, -1.26 - breathe * 0.8);
      setRot("leftLowerArm", 0.16, 0.10, 0);
      setRot("rightLowerArm", 0.16, -0.10, 0);
      setRot("leftUpperLeg", 0.02, 0.03, 0.025);
      setRot("rightUpperLeg", -0.02, -0.03, -0.025);
      setRot("leftLowerLeg", -0.04, 0, 0);
      setRot("rightLowerLeg", -0.04, 0, 0);
      setRot("head", Math.sin(t * 1.05) * 0.022, Math.sin(t * 0.62) * 0.055, Math.sin(t * 0.48) * 0.018);
    }

    // Smoothly blend EVERY humanoid bone toward its target pose (zero jerky snaps!)
    const blend = 1 - Math.exp(-13.5 * dt);
    const allTrackedBones = [
      "hips", "spine", "chest", "head",
      "leftUpperArm", "rightUpperArm", "leftLowerArm", "rightLowerArm",
      "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
      "leftFoot", "rightFoot",
    ];
    h.resetNormalizedPose();
    for (const boneName of allTrackedBones) {
      const [tx, ty, tz] = targets.get(boneName) || [0, 0, 0];
      let cur = smoothVrmBones.get(boneName);
      if (!cur) { cur = [tx, ty, tz]; smoothVrmBones.set(boneName, cur); }
      else {
        cur[0] += (tx - cur[0]) * blend;
        cur[1] += (ty - cur[1]) * blend;
        cur[2] += (tz - cur[2]) * blend;
      }
      const node = h.getNormalizedBoneNode(boneName);
      if (node) node.rotation.set(cur[0], cur[1], cur[2]);
    }

    // Live VRM Facial Expressions (natural eye blinking + happy smile on Wave/Dance/Celebrate!)
    const em = vrmInstance.expressionManager;
    if (em) {
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        blinkPhase += dt * 9.5;
        const blinkVal = Math.sin(Math.min(blinkPhase, Math.PI));
        em.setValue("blink", blinkVal);
        if (blinkPhase >= Math.PI) {
          em.setValue("blink", 0);
          blinkPhase = 0;
          blinkTimer = 2.4 + Math.random() * 3.2;
        }
      }
      const isHappy = wave || dance || celebrate;
      em.setValue("happy", isHappy ? 0.85 : 0);
    }

    smoothModelYOffset += (targetYOffset - smoothModelYOffset) * blend;
    smoothModelYawOffset += (targetYawOffset - smoothModelYawOffset) * blend;
    model.scale.copy(baseModelScale);
    model.position.copy(baseModelPosition);
    model.position.y += smoothModelYOffset;
    if (land) model.scale.y *= 0.93 + Math.min(t / 0.22, 1) * 0.07;
    model.rotation.y = baseModelRotation.y + smoothModelYawOffset;

    // Advance VRM SpringBones (live bouncing hair, hoodie strings, skirts!) + expressionManager!
    vrmInstance.update(dt);
  }

  function updateTvBot(delta) {
    proceduralTime += delta;
    const t = proceduralTime;
    const p = tvBot.parts;
    const walking = currentState === "walk" || currentState === "run";
    const speed = currentState === "run" ? 11 : 7.5;
    const swing = walking ? Math.sin(t * speed) : 0;
    const sit = currentState === "sit";
    const dance = currentState === "dance";
    const wave = currentState === "wave";
    const celebrate = currentState === "celebrate";
    const jump = currentState === "jump";

    // Cute blinking LED eyes
    blinkTimer -= delta;
    let eyeScaleY = 1;
    if (blinkTimer <= 0) {
      blinkPhase += delta * 12;
      eyeScaleY = Math.max(0.12, 1 - Math.sin(Math.min(blinkPhase, Math.PI)) * 0.9);
      if (blinkPhase >= Math.PI) { blinkPhase = 0; blinkTimer = 2.2 + Math.random() * 2.8; }
    }
    const happy = wave || dance || celebrate;
    p.eyeL.scale.set(happy ? 1.25 : 1, happy ? 0.55 : eyeScaleY, 1);
    p.eyeR.scale.set(happy ? 1.25 : 1, happy ? 0.55 : eyeScaleY, 1);

    // Bouncing antenna & head bob
    p.antennaGroup.rotation.z = Math.sin(t * (walking || dance ? 11 : 3.2)) * (walking || dance ? 0.22 : 0.08);
    p.headPivot.rotation.y = dance ? Math.sin(t * 5) * 0.25 : wave ? 0.12 : Math.sin(t * 1.4) * 0.06;
    p.headPivot.rotation.z = dance ? Math.sin(t * 6) * 0.12 : 0;

    // Arms & legs
    if (sit) {
      p.bodyPivot.position.y = 0.44;
      p.legL.position.y = 0.40; p.legR.position.y = 0.40;
      p.legL.rotation.x = -1.35; p.legR.rotation.x = -1.35;
      p.armL.rotation.set(-0.35, 0, -0.15); p.armR.rotation.set(-0.35, 0, 0.15);
    } else {
      p.legL.position.y = 0.56; p.legR.position.y = 0.56;
      p.bodyPivot.position.y = 0.62 + (walking ? Math.abs(swing) * 0.05 : dance ? Math.abs(Math.sin(t * 6)) * 0.07 : Math.sin(t * 2.4) * 0.015);
      p.legL.rotation.x = walking ? swing * 0.55 : jump ? -0.35 : 0;
      p.legR.rotation.x = walking ? -swing * 0.55 : jump ? 0.25 : 0;
      if (wave) {
        p.armL.rotation.set(0, 0, -0.18);
        p.armR.rotation.set(0, 0, 2.5 + Math.sin(t * 9) * 0.32);
      } else if (celebrate || jump) {
        p.armL.rotation.set(0, 0, -2.4 + Math.sin(t * 8) * 0.18);
        p.armR.rotation.set(0, 0, 2.4 - Math.sin(t * 8) * 0.18);
      } else if (dance) {
        p.armL.rotation.set(-0.4, 0, -0.9 + Math.sin(t * 6) * 0.65);
        p.armR.rotation.set(-0.4, 0, 0.9 + Math.sin(t * 6) * 0.65);
      } else {
        p.armL.rotation.set(walking ? -swing * 0.5 : 0, 0, -0.18);
        p.armR.rotation.set(walking ? swing * 0.5 : 0, 0, 0.18);
      }
    }
    model.rotation.y = dance ? baseModelRotation.y + Math.sin(t * 3.2) * 0.22 : baseModelRotation.y;
  }

  function update(delta) {
    if (!loaded) return;
    if (tvBot) { updateTvBot(delta); return; }
    if (vrmInstance) { updateVrmAvatar(delta); return; }
    if (!mixer) return;
    mixer.update(delta);

    const activeClip = resolveClipKey(currentState);
    const useProcedural = (currentState === "sit" && !actions.has("sit")) || (!activeClip && character.proceduralLocomotion);

    if (useProcedural) {
      proceduralTime += delta;
      const wave = currentState === "wave";
      const sit = currentState === "sit";
      const dance = currentState === "dance";
      const celebrate = currentState === "celebrate";
      const exercise = currentState === "exercise";
      const jump = currentState === "jump";
      const land = currentState === "land";
      const walking = currentState === "walk" || currentState === "run";
      const speed = currentState === "run" ? 10.5 : 7.2;
      const swing = walking ? Math.sin(proceduralTime * speed) : 0;

      const armDownSign = isMixamo ? 1 : -1;
      const relaxAngle = isMixamo ? 0.18 : 0.78;
      const legFwdSign = -1;

      for (const bone of armBones) {
        const name = bone.name.toLowerCase();
        const right = name.endsWith(".r") || name.endsWith("_r") || name.includes("_r_") || name.includes("right");
        const upper = name.includes("upper_arm") || name.includes("upperarm") || name.includes("leftarm") || name.includes("rightarm");
        const forearm = name.includes("forearm") || name.includes("lowerarm");
        const sideSign = right ? 1 : -1;
        const relaxZ = sideSign * armDownSign * relaxAngle;

        if (isMixamo) {
          if (wave && right && upper) applyBoneRotation(bone, new THREE.Euler(0, 0, -0.55 + Math.sin(proceduralTime * 8) * 0.16));
          else if (wave && right && forearm) applyBoneRotation(bone, new THREE.Euler(0, 0, -0.55 + Math.sin(proceduralTime * 8) * 0.22));
          else if ((celebrate || jump) && upper) applyBoneRotation(bone, new THREE.Euler(0, 0, -sideSign * 0.48));
          else if (walking && upper) applyBoneRotation(bone, new THREE.Euler(0, sideSign * swing * 0.34, relaxZ));
          else if (dance && upper) {
            const beat = Math.sin(proceduralTime * 6 + (right ? 0 : Math.PI));
            applyBoneRotation(bone, new THREE.Euler(0, sideSign * (0.28 + beat * 0.22), -sideSign * (0.12 + beat * 0.14)));
          } else if (dance && forearm) applyBoneRotation(bone, new THREE.Euler(0, sideSign * 0.45, 0));
          else if (exercise && upper) applyBoneRotation(bone, new THREE.Euler(0, sideSign * (0.25 + Math.sin(proceduralTime * 5) * 0.22), 0));
          else if (sit && upper) applyBoneRotation(bone, new THREE.Euler(0, sideSign * 0.28, relaxZ));
          else if (sit && forearm) applyBoneRotation(bone, new THREE.Euler(0, sideSign * 0.38, 0));
          else if (upper) applyBoneRotation(bone, new THREE.Euler(0, 0, relaxZ + sideSign * Math.sin(proceduralTime * 2.0) * 0.02));
          continue;
        }

        if (wave && right && upper) applyBoneRotation(bone, new THREE.Euler(0, 0, -sideSign * armDownSign * 0.45 + Math.sin(proceduralTime * 8) * 0.22));
        else if ((celebrate || jump) && upper) applyBoneRotation(bone, new THREE.Euler(0, 0, -sideSign * armDownSign * 0.65));
        else if (walking && upper) applyBoneRotation(bone, new THREE.Euler(sideSign * legFwdSign * swing * 0.36, 0, relaxZ));
        else if (dance && upper) {
          const beat = Math.sin(proceduralTime * 6 + (right ? 0 : Math.PI));
          applyBoneRotation(bone, new THREE.Euler(legFwdSign * (0.35 + beat * 0.22), 0, sideSign * armDownSign * (0.85 + beat * 0.22)));
        } else if (dance && forearm) applyBoneRotation(bone, new THREE.Euler(legFwdSign * 0.55, 0, 0));
        else if (sit && upper) applyBoneRotation(bone, new THREE.Euler(legFwdSign * 0.25, 0, sideSign * armDownSign * 1.22));
        else if (sit && forearm) applyBoneRotation(bone, new THREE.Euler(legFwdSign * 0.45, 0, 0));
        else if (upper) applyBoneRotation(bone, new THREE.Euler(0, 0, relaxZ + sideSign * armDownSign * Math.sin(proceduralTime * 2.0) * 0.025));
      }

      if (sit) {
        for (const bone of legBones) {
          const clean = bone.name.toLowerCase().replace(/[^a-z]/g, "");
          if (clean.includes("upperleg") || clean.includes("upleg") || clean.includes("thigh")) applyBoneRotation(bone, new THREE.Euler(legFwdSign * 1.22, 0, 0));
          else if (clean.includes("lowerleg") || clean.includes("calf") || clean.includes("shin") || clean.endsWith("leg")) applyBoneRotation(bone, new THREE.Euler(-legFwdSign * 1.32, 0, 0));
        }
      } else {
        for (const bone of legBones) {
          const raw = bone.name.toLowerCase();
          const clean = raw.replace(/[^a-z]/g, "");
          const right = raw.includes("right") || raw.includes("_r") || raw.endsWith(".r");
          const sideSign = right ? 1 : -1;
          if (clean.includes("upperleg") || clean.includes("upleg") || clean.includes("thigh")) {
            const angle = walking ? -sideSign * legFwdSign * swing * 0.42 : dance ? Math.sin(proceduralTime * 6 + (right ? 0 : Math.PI)) * 0.14 : jump ? legFwdSign * 0.32 : 0;
            applyBoneRotation(bone, new THREE.Euler(angle, 0, 0));
          } else if (clean.includes("lowerleg") || clean.includes("calf") || clean.includes("shin") || raw.endsWith("leftleg") || raw.endsWith("rightleg")) {
            const phase = right ? Math.PI / 2 : -Math.PI / 2;
            const bend = walking ? Math.max(0, Math.sin(proceduralTime * speed + phase)) * 0.48 : jump ? 0.42 : land ? 0.14 : 0;
            applyBoneRotation(bone, new THREE.Euler(-legFwdSign * bend, 0, 0));
          }
        }
        for (const bone of spineBones) {
          if (currentState === "idle") applyBoneRotation(bone, new THREE.Euler(Math.sin(proceduralTime * 1.8) * 0.018, 0, 0));
          else if (walking) applyBoneRotation(bone, new THREE.Euler(-legFwdSign * (currentState === "run" ? 0.07 : 0.03), 0, 0));
          else if (dance) applyBoneRotation(bone, new THREE.Euler(0, Math.sin(proceduralTime * 6) * 0.14, Math.sin(proceduralTime * 3) * 0.06));
        }
      }

      model.scale.copy(baseModelScale);
      model.position.copy(baseModelPosition);
      if (jump) model.position.y += Math.sin(Math.min(proceduralTime / 0.65, 1) * Math.PI) * 0.08;
      else if (land) model.scale.y *= 0.9 + Math.min(proceduralTime / 0.24, 1) * 0.1;
      else if (sit) model.position.y -= 0.34;
      else if (dance) model.position.y += Math.abs(Math.sin(proceduralTime * 6)) * 0.05;
      model.rotation.y = dance ? baseModelRotation.y + Math.sin(proceduralTime * 3.5) * 0.16 : baseModelRotation.y;
    } else if (model) {
      model.scale.copy(baseModelScale);
      model.position.copy(baseModelPosition);
      model.rotation.copy(baseModelRotation);
    }
  }

  function dispose() {
    if (mixer) mixer.stopAllAction();
    if (vrmInstance) VRMUtils.deepDispose(vrmInstance.scene);
    root.parent?.remove(root);
  }

  onStatus({ state: "loading", character: character.name });
  return {
    root,
    ready,
    update,
    setAnimation,
    setOutfit,
    updateAppearance,
    dispose,
    get loaded() { return loaded; },
    get animation() { return currentState; },
    get appearance() { return { ...state }; },
  };
}

export {
  catalog as characterCatalog,
  OUTFITS as freeOutfits,
  HAIR_COLORS as hairColors,
  SKIN_TONES as skinTones,
  EYE_COLORS as eyeColors,
  WARDROBE_TOPS as wardrobeTops,
  WARDROBE_BOTTOMS as wardrobeBottoms,
  WARDROBE_SHOES as wardrobeShoes,
  WARDROBE_HEADWEAR as wardrobeHeadwear,
  WARDROBE_BACKGEAR as wardrobeBackGear,
  getAllWardrobeItems,
  getWardrobeItem,
  renderWardrobeThumbSvg,
  attachModularClothingMesh,
};
