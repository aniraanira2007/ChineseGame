import * as THREE from "three";
import { audio } from "./audioEngine.js";
import { getProfile, updateProfile } from "./profile.js";
import { speakMandarin } from "./utils/mandarinVoice.js";
import { createPortraitNameplate } from "./utils/portraitNameplate.js";

// Authentic Shanghai ambient characters with natural beginner Chinese
export const AMBIENT_NPCS = [
  {
    id: "npc-mei",
    name: "小梅 Mei",
    role: "Exchange Student · 留学生",
    zh: "外滩的夜景真漂亮！",
    py: "Wàitān de yèjǐng zhēn piàoliang!",
    en: "The Bund night view is gorgeous!",
    color: "#e880a6",
    skin: "#f4cdb0",
    hair: "#2b1e1a",
    outfit: "#3ba8b7",
    icon: "📸",
    waypoints: [
      { x: -8, z: -45.5, pause: 2 },
      { x: 8, z: -45.5, pause: 1 },
      { x: 22, z: -45.5, pause: 4 }, // Stops at telescope
      { x: 10, z: -45.5, pause: 1 },
      { x: -5, z: -45.5, pause: 2 }
    ]
  },
  {
    id: "npc-kai",
    name: "阿凯 Kai",
    role: "Skyline Explorer · 观景青年",
    zh: "在天桥上看东方明珠！",
    py: "Zài tiānqiáo shàng kàn Dōngfāng Míngzhū!",
    en: "Look at Oriental Pearl Tower from the skybridge!",
    color: "#4f7ec7",
    skin: "#f0c9a7",
    hair: "#1b2631",
    outfit: "#2c3e50",
    icon: "🏙️",
    elevation: 3.60, // Walks high on the skybridge ring deck!
    waypoints: [
      { x: 0, z: -10.5, pause: 2 },
      { x: 7.42, z: -7.42, pause: 4 }, // Stops at skybridge viewing bench
      { x: 10.5, z: 0, pause: 2 },
      { x: 7.42, z: 7.42, pause: 3 },
      { x: 0, z: 10.5, pause: 2 },
      { x: -7.42, z: 7.42, pause: 3 },
      { x: -10.5, z: 0, pause: 2 },
      { x: -7.42, z: -7.42, pause: 3 }
    ]
  },
  {
    id: "npc-lin",
    name: "林店长 Barista Lin",
    role: "HeyTea Master · 喜茶店长",
    zh: "欢迎光临喜茶！喝奶茶吗？",
    py: "Huānyíng guānglín! Hē nǎichá ma?",
    en: "Welcome to HeyTea! Care for bubble tea?",
    color: "#e67e22",
    skin: "#edd0be",
    hair: "#3e2723",
    outfit: "#d35400",
    icon: "🧋",
    waypoints: [
      { x: 28, z: 27, pause: 2 },
      { x: 32, z: 27, pause: 4 }, // Outside HeyTea shop
      { x: 32, z: 35, pause: 3 },
      { x: 26, z: 35, pause: 2 }
    ]
  },
  {
    id: "npc-yuki",
    name: "由纪 Yuki",
    role: "Foodie Explorer · 美食达人",
    zh: "小笼包和煎饼果子真好吃！",
    py: "Xiǎolóngbāo hé jiānbing guǒzi zhēn hǎochī!",
    en: "Xiao long bao and Jianbing are so tasty!",
    color: "#68b88b",
    skin: "#fae5d3",
    hair: "#4a235a",
    outfit: "#27ae60",
    icon: "🥟",
    waypoints: [
      { x: 17, z: -25.5, pause: 3 }, // Pho stall
      { x: 25, z: -25.5, pause: 3 }, // Yatai
      { x: 33, z: -25.5, pause: 4 }, // Xiaolongbao stall
      { x: 25, z: -25.5, pause: 2 }
    ]
  },
  {
    id: "npc-wang",
    name: "王大爷 Uncle Wang",
    role: "Old Shanghainese · 老上海居民",
    zh: "铛铛车是老上海的回忆！",
    py: "Dāngdāngchē shì Lǎo Shànghǎi de huíyì!",
    en: "The tram is a cherished memory of Old Shanghai!",
    color: "#851422",
    skin: "#d7bde2",
    hair: "#7f8c8d",
    outfit: "#5d6d7e",
    icon: "🚋",
    waypoints: [
      { x: -6, z: 8, pause: 2 },
      { x: -3.5, z: 12, pause: 4 }, // Looking at vintage tram
      { x: 4, z: 12, pause: 3 },
      { x: -2, z: 8, pause: 2 }
    ]
  },
  {
    id: "npc-chen",
    name: "陈老师 Teacher Chen",
    role: "Chinese Teacher · 汉语老师",
    zh: "每天学五个生词，慢慢来！",
    py: "Měitiān xué wǔ gè shēngcí, mànmàn lái!",
    en: "Learn 5 new words each day, take your time!",
    color: "#8e44ad",
    skin: "#f5cba7",
    hair: "#17202a",
    outfit: "#5b2c6f",
    icon: "📚",
    waypoints: [
      { x: -16, z: -2, pause: 3 },
      { x: -18, z: 12, pause: 2 },
      { x: -19, z: 26, pause: 4 }, // Yu Garden Lotus Pond
      { x: -18, z: 10, pause: 2 }
    ]
  },
  // Lively Nanjing Road Pedestrian Street Strolling Crowd (南京路步行街游客与潮人)
  {
    id: "npc-nanjing-1",
    name: "苏菲 Sophie",
    role: "Nanjing Rd Shopper · 南京路潮人",
    zh: "南京路晚上好热闹啊！霓虹灯太美了！",
    py: "Nánjīng Lù wǎnshang hǎo rènào a! Níhóngdēng tài měi le!",
    en: "Nanjing Road is so lively tonight! The neon lights are gorgeous!",
    color: "#ff477e",
    skin: "#f6d2b8",
    hair: "#241614",
    outfit: "#c0392b",
    icon: "🛍️",
    waypoints: [
      { x: -46, z: -2.4, pause: 1.2 },
      { x: -24, z: -2.6, pause: 1.5 },
      { x: -4, z: -2.2, pause: 1.0 },
      { x: 18, z: -2.5, pause: 1.8 },
      { x: 34, z: -2.0, pause: 1.5 },
      { x: 12, z: 2.3, pause: 1.2 },
      { x: -18, z: 2.5, pause: 1.4 },
      { x: -44, z: 2.1, pause: 1.2 }
    ]
  },
  {
    id: "npc-nanjing-2",
    name: "杰克 Jack",
    role: "DJ & Clubgoer · 电音达人",
    zh: "前面就是外滩电音酒吧，进去听歌跳舞吧！",
    py: "Qiánmiàn jiùshì Wàitān Diànyīn Jiǔbā, jìnqù tīnggē tiàowǔ ba!",
    en: "Shanghai Neon Club is right ahead — let's go listen to music and dance!",
    color: "#38bdf8",
    skin: "#e9bfa0",
    hair: "#121826",
    outfit: "#1e3a8a",
    icon: "🎧",
    waypoints: [
      { x: -48, z: 5.5, pause: 2.5 },
      { x: -34, z: 3.4, pause: 1.2 },
      { x: -16, z: 3.8, pause: 1.5 },
      { x: -34, z: -1.8, pause: 1.5 },
      { x: -50, z: 4.0, pause: 2.0 }
    ]
  },
  {
    id: "npc-nanjing-3",
    name: "小雨 Xiaoyu",
    role: "Street Photographer · 街拍摄影师",
    zh: "帮我在永安钟楼前拍张照片吧！",
    py: "Bāng wǒ zài Yǒng'ān Zhōnglóu qián pāi zhāng zhàopiàn ba!",
    en: "Take a photo of me in front of the Wing On Clock Tower!",
    color: "#f59e0b",
    skin: "#f8d8c0",
    hair: "#3c2317",
    outfit: "#d97706",
    icon: "📷",
    waypoints: [
      { x: -52, z: -0.5, pause: 3.2 },
      { x: -36, z: 0.6, pause: 1.8 },
      { x: -20, z: -0.8, pause: 2.0 },
      { x: -38, z: -2.8, pause: 1.5 },
      { x: -51, z: -1.2, pause: 2.5 }
    ]
  },
  {
    id: "npc-nanjing-4",
    name: "阿明 Ming",
    role: "Pearl City Tourist · 上海游客",
    zh: "珍珠城和老凤祥都在这条步行街上！",
    py: "Zhēnzhūchéng hé Lǎofèngxiáng dōu zài zhè tiáo bùxíngjiē shàng!",
    en: "Pearl City and Lao Feng Xiang are right on this pedestrian street!",
    color: "#a855f7",
    skin: "#edc4a3",
    hair: "#1c1917",
    outfit: "#6d28d9",
    icon: "✨",
    waypoints: [
      { x: 38, z: 2.6, pause: 1.5 },
      { x: 14, z: 2.8, pause: 1.2 },
      { x: -12, z: 2.4, pause: 1.6 },
      { x: -32, z: 2.2, pause: 1.4 },
      { x: -10, z: -3.2, pause: 1.2 },
      { x: 22, z: -3.0, pause: 1.5 }
    ]
  },
  {
    id: "npc-nanjing-5",
    name: "莉莉 Lily",
    role: "Pastry Lover · 甜品控",
    zh: "武康路烘焙馆的蝴蝶酥超级脆！",
    py: "Wǔkāng Lù hōngbèiguǎn de húdiésū chāojí cuì!",
    en: "The butterfly pastries at Wukang Bakery are super crispy!",
    color: "#fb7185",
    skin: "#fae0cb",
    hair: "#4a2511",
    outfit: "#be185d",
    icon: "🥐",
    waypoints: [
      { x: -25, z: -3.6, pause: 2.4 },
      { x: -14, z: -3.2, pause: 1.2 },
      { x: 4, z: -3.4, pause: 1.8 },
      { x: -12, z: 1.6, pause: 1.5 },
      { x: -27, z: -2.0, pause: 2.0 }
    ]
  },
  {
    id: "npc-nanjing-6",
    name: "大卫 David",
    role: "Music Traveler · 音乐旅人",
    zh: "今晚想去酒吧听一首上海电音！",
    py: "Jīnwǎn xiǎng qù jiǔbā tīng yì shǒu Shànghǎi diànyīn!",
    en: "Tonight I want to hit the club and listen to Shanghai electronic music!",
    color: "#14b8a6",
    skin: "#e8be9e",
    hair: "#27272a",
    outfit: "#0f766e",
    icon: "🍸",
    waypoints: [
      { x: 28, z: -1.2, pause: 1.5 },
      { x: 2, z: -0.4, pause: 1.2 },
      { x: -26, z: 0.8, pause: 1.4 },
      { x: -45, z: 3.5, pause: 2.5 },
      { x: -22, z: 3.6, pause: 1.2 },
      { x: 8, z: 3.2, pause: 1.4 }
    ]
  },
  {
    id: "npc-nanjing-7",
    name: "佳佳 Jiajia",
    role: "Night Walker · 都市漫步者",
    zh: "和朋友一起在南京路散步聊天最开心！",
    py: "Hé péngyou yìqǐ zài Nánjīng Lù sànbù liáotiān zuì kāixīn!",
    en: "Walking and chatting with friends on Nanjing Road is the happiest!",
    color: "#ec4899",
    skin: "#f7d5bd",
    hair: "#1f1410",
    outfit: "#db2777",
    icon: "💬",
    waypoints: [
      { x: -40, z: -3.8, pause: 1.6 },
      { x: -15, z: -3.5, pause: 1.2 },
      { x: 16, z: -3.6, pause: 1.8 },
      { x: 40, z: -1.6, pause: 1.5 },
      { x: 20, z: 1.5, pause: 1.2 },
      { x: -14, z: 1.2, pause: 1.6 }
    ]
  }
];

function createBubbleTexture(npc) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");

  // Rounded translucent bubble card
  ctx.fillStyle = "rgba(12, 19, 31, 0.90)";
  ctx.strokeStyle = "#e6ad52";
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(8, 8, 496, 204, 22);
  else ctx.rect(8, 8, 496, 204);
  ctx.fill();
  ctx.stroke();

  // Name & Role Header
  ctx.font = "bold 24px sans-serif";
  ctx.fillStyle = "#ffde59";
  ctx.textAlign = "left";
  ctx.fillText(`${npc.icon} ${npc.name}`, 26, 42);

  ctx.font = "17px sans-serif";
  ctx.fillStyle = "#90caf9";
  ctx.textAlign = "right";
  ctx.fillText(npc.role, 484, 42);

  // Chinese Text
  ctx.font = "bold 32px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText(npc.zh, 26, 92);

  // Pinyin
  ctx.font = "italic 21px sans-serif";
  ctx.fillStyle = "#4dd0e1";
  ctx.fillText(npc.py, 26, 128);

  // English Translation
  ctx.font = "19px sans-serif";
  ctx.fillStyle = "#cfd8dc";
  ctx.fillText(npc.en, 26, 162);

  // Interaction CTA
  ctx.font = "bold 16px sans-serif";
  ctx.fillStyle = "#ffd54f";
  ctx.textAlign = "right";
  ctx.fillText("🔊 Click / [E] to Listen (+5 XP)", 484, 194);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createAmbientNpcs(scene) {
  const npcs = [];
  const toastEl = document.createElement("div");
  toastEl.className = "npc-speech-toast";
  toastEl.hidden = true;
  document.body.appendChild(toastEl);

  AMBIENT_NPCS.forEach(data => {
    const group = new THREE.Group();
    const startWp = data.waypoints[0];
    const groundY = data.elevation || 0;
    group.position.set(startWp.x, groundY, startWp.z);
    scene.add(group);

    // Stylized Anime Stylist NPC Model
    // 1. Torso & Stylish Jacket
    const bodyMat = new THREE.MeshStandardMaterial({ color: data.outfit, roughness: 0.45, metalness: 0.1 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 4, 10), bodyMat);
    body.position.y = 1.15;
    body.castShadow = true;
    group.add(body);

    // 2. Head with facial warmth
    const headMat = new THREE.MeshStandardMaterial({ color: data.skin, roughness: 0.6 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), headMat);
    head.position.y = 1.94;
    head.castShadow = true;
    group.add(head);

    // 3. Hair & Bangs
    const hairMat = new THREE.MeshStandardMaterial({ color: data.hair, roughness: 0.35 });
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), hairMat);
    hairTop.position.set(0, 2.02, -0.04);
    group.add(hairTop);
    const hairBangs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.18), hairMat);
    hairBangs.position.set(0, 2.05, 0.18);
    group.add(hairBangs);

    // 4. Legs for walking cycle
    const legMat = new THREE.MeshStandardMaterial({ color: "#1f2937", roughness: 0.5 });
    const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.65, 4, 8), legMat);
    leftLeg.position.set(-0.14, 0.45, 0);
    group.add(leftLeg);
    const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.65, 4, 8), legMat);
    rightLeg.position.set(0.14, 0.45, 0);
    group.add(rightLeg);

    // 5. Virtual Shibuya Circular Portrait Nameplate (always visible, compact) + Proximity Speech Bubble!
    const npcTag = createPortraitNameplate({
      name: data.name,
      accentColor: data.color,
      emojiOverride: data.icon,
      yOffset: 2.62,
      scale: 0.72,
      isOnline: true,
    });
    group.add(npcTag);

    const bubbleTexture = createBubbleTexture(data);
    const spriteMat = new THREE.SpriteMaterial({ map: bubbleTexture, transparent: true, depthTest: true });
    const bubbleSprite = new THREE.Sprite(spriteMat);
    bubbleSprite.scale.set(2.35, 0.98, 1);
    bubbleSprite.position.y = 3.28;
    bubbleSprite.visible = false;
    group.add(bubbleSprite);

    npcs.push({
      data,
      group,
      leftLeg,
      rightLeg,
      bubbleSprite,
      currentIndex: 0,
      pauseTime: 0,
      walking: true,
      lastRewardTime: 0
    });
  });

  function speakNpc(npc) {
    speakMandarin(npc.data.zh);

    audio.playCoinSound();

    // Reward XP once per 10 seconds per NPC
    const now = performance.now();
    if (now - npc.lastRewardTime > 10000) {
      npc.lastRewardTime = now;
      const current = getProfile();
      updateProfile({ xp: current.xp + 5 });
      showToast(`✨ Practiced with ${npc.data.name}: +5 XP! <span>"${npc.data.zh}"</span>`);
    } else {
      showToast(`🔊 ${npc.data.name}: <span>"${npc.data.zh}"</span>`);
    }

    // Friendly wave motion
    npc.group.rotation.y += 0.25;
  }

  function showToast(html) {
    toastEl.innerHTML = html;
    toastEl.hidden = false;
    toastEl.classList.add("visible");
    setTimeout(() => {
      toastEl.classList.remove("visible");
      setTimeout(() => { toastEl.hidden = true; }, 300);
    }, 3500);
  }

  function update(dt, time, playerPos) {
    npcs.forEach(npc => {
      const waypoints = npc.data.waypoints;
      const targetWp = waypoints[npc.currentIndex];
      const dx = targetWp.x - npc.group.position.x;
      const dz = targetWp.z - npc.group.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.35) {
        // Reached waypoint: pause
        if (npc.pauseTime <= 0) {
          npc.pauseTime = targetWp.pause || 2;
          npc.walking = false;
        } else {
          npc.pauseTime -= dt;
          if (npc.pauseTime <= 0) {
            npc.currentIndex = (npc.currentIndex + 1) % waypoints.length;
            npc.walking = true;
          }
        }
      }

      if (npc.walking) {
        const speed = 1.35;
        const moveX = (dx / dist) * speed * dt;
        const moveZ = (dz / dist) * speed * dt;
        npc.group.position.x += moveX;
        npc.group.position.z += moveZ;

        const targetYaw = Math.atan2(dx, dz);
        npc.group.rotation.y = targetYaw;

        // Walking leg swing animation
        const swing = Math.sin(time * 0.0075) * 0.42;
        npc.leftLeg.rotation.x = swing;
        npc.rightLeg.rotation.x = -swing;
        npc.group.position.y = (npc.data.elevation || 0) + Math.abs(Math.sin(time * 0.0075)) * 0.04;
      } else {
        // Idle gentle breathing
        npc.leftLeg.rotation.x = 0;
        npc.rightLeg.rotation.x = 0;
        npc.group.position.y = (npc.data.elevation || 0) + Math.sin(time * 0.002) * 0.015;
      }

      // Gentle floating speech bubble bob
      npc.bubbleSprite.position.y = 2.65 + Math.sin(time * 0.003 + npc.currentIndex) * 0.05;

      // Only show speech bubble when player walks right next to this NPC (keeps street uncluttered!)
      if (playerPos) {
        const pDist = Math.hypot(playerPos.x - npc.group.position.x, playerPos.z - npc.group.position.z);
        npc.bubbleSprite.visible = pDist < 7.5;
      }
    });
  }

  function getNearestNpc(playerPos, maxDist = 4.0) {
    if (!playerPos) return null;
    let closest = null;
    let minD = maxDist;
    npcs.forEach(npc => {
      const d = Math.hypot(playerPos.x - npc.group.position.x, playerPos.z - npc.group.position.z);
      if (d < minD) {
        minD = d;
        closest = npc;
      }
    });
    return closest;
  }

  return {
    npcs,
    update,
    speakNpc,
    getNearestNpc
  };
}
