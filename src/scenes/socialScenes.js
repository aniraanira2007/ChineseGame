import * as THREE from "three";

function makeCanvasTexture(w, h, drawFn) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  drawFn(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFriendPill(name, status, accent = "#fb7185") {
  const tex = makeCanvasTexture(384, 112, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
    ctx.beginPath(); ctx.roundRect(14, 18, w - 28, 76, 36); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 3; ctx.stroke();
    // Tiny top status dot
    ctx.beginPath(); ctx.arc(w / 2, 16, 10, 0, Math.PI * 2);
    ctx.fillStyle = accent; ctx.fill();
    ctx.fillStyle = "#f8fafc"; ctx.font = 'bold 24px "Segoe UI", "Microsoft YaHei", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(status || name, w / 2, 46);
    ctx.fillStyle = "#94a3b8"; ctx.font = '600 18px "Segoe UI", sans-serif';
    ctx.fillText(status ? name : "Online", w / 2, 74);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(1.42, 0.42, 1);
  return sp;
}

/**
 * Builds a cute stylized anime/chibi social friend (seated or standing) with hair, eyes, hoodie/outfit & gentle animation!
 */
function buildSocialFriend({ name, status, hair, outfit, pants = "#1e293b", skin = "#f6d5be", accent = "#38bdf8", seated = false, isBot = false, x = 0, y = 0, z = 0, yaw = 0 }) {
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = yaw;

  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.4 });
  const topMat = new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.65 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.5 });

  const body = new THREE.Group();
  root.add(body);

  if (isBot) {
    // Cute chibi TV-head mascot friend!
    const tvHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.34), new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25 }));
    tvHead.position.y = seated ? 1.08 : 1.38;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.02), new THREE.MeshBasicMaterial({ color: "#0f172a" }));
    screen.position.set(0, seated ? 1.08 : 1.38, 0.17);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.10, 0.025), new THREE.MeshBasicMaterial({ color: accent }));
    eyeL.position.set(-0.075, seated ? 1.08 : 1.38, 0.18);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.075;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.36, 6, 10), topMat);
    torso.position.y = seated ? 0.68 : 0.94;
    body.add(tvHead, screen, eyeL, eyeR, torso);
  } else {
    // Stylized anime social friend
    const headY = seated ? 1.18 : 1.48;
    const torsoY = seated ? 0.76 : 1.04;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), skinMat);
    head.position.y = headY;
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
    hairCap.position.set(0, headY + 0.03, -0.02);
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), hairMat);
    bangs.position.set(0, headY + 0.08, 0.15);
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.14), hairMat);
    backHair.position.set(0, headY - 0.06, -0.14);
    const eyeMat = new THREE.MeshBasicMaterial({ color: "#1e293b" });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
    eyeL.position.set(-0.068, headY - 0.01, 0.185);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.068;

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 10), topMat);
    torso.position.y = torsoY;

    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.30, 4, 8), topMat);
    armL.position.set(-0.22, torsoY - 0.02, seated ? 0.10 : 0);
    armL.rotation.set(seated ? -0.65 : 0, 0, seated ? 0.18 : 0.15);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.30, 4, 8), topMat);
    armR.position.set(0.22, torsoY - 0.02, seated ? 0.10 : 0);
    armR.rotation.set(seated ? -0.65 : 0, 0, seated ? -0.18 : -0.15);

    body.add(head, hairCap, bangs, backHair, eyeL, eyeR, torso, armL, armR);
    root.userData.armR = armR;
  }

  if (seated) {
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 4, 8), pantsMat);
    legL.position.set(-0.09, 0.48, 0.18); legL.rotation.x = Math.PI / 2;
    const legR = legL.clone(); legR.position.x = 0.09;
    const shinL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.32, 4, 8), pantsMat);
    shinL.position.set(-0.09, 0.24, 0.34);
    const shinR = shinL.clone(); shinR.position.x = 0.09;
    body.add(legL, legR, shinL, shinR);
  } else {
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.48, 4, 8), pantsMat);
    legL.position.set(-0.09, 0.36, 0);
    const legR = legL.clone(); legR.position.x = 0.09;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.18), shoeMat);
    shoeL.position.set(-0.09, 0.05, 0.04);
    const shoeR = shoeL.clone(); shoeR.position.x = 0.09;
    body.add(legL, legR, shoeL, shoeR);
  }

  const pill = makeFriendPill(name, status, accent);
  pill.position.y = seated ? 1.78 : 2.08;
  root.add(pill);
  root.userData.body = body;
  root.userData.seated = seated;
  root.userData.phase = Math.random() * Math.PI * 2;
  return root;
}

// ============================================================================
// 1. COZY GOGH-STYLE MULTIPLAYER STUDY LOFT (学习自习室 · STUDY TOGETHER)
// ============================================================================
export function buildStudyLoftInterior(group, config, { roomBox, mat, materials, sitSpots }) {
  const roomW = config.width || 18;
  const roomD = config.depth || 16;
  const roomH = config.height || 5.4;

  // Warm sunlit wood-plank floor texture
  const woodFloorTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#8a6038";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,220,175,0.08)" : "rgba(40,22,8,0.08)";
      ctx.fillRect(0, i * 32, w, 30);
      ctx.fillStyle = "rgba(38,20,8,0.28)";
      ctx.fillRect(0, i * 32 + 30, w, 2);
    }
  });
  woodFloorTex.wrapS = woodFloorTex.wrapT = THREE.RepeatWrapping;
  woodFloorTex.repeat.set(5, 5);
  const woodFloorMat = new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.62, metalness: 0.05 });

  // Warm concrete loft walls & dark wood ceiling slats
  const concreteMat = mat("#9b9585", 0.88);
  const trimMat = mat("#5a4636", 0.7);
  const whiteMat = mat("#f4f2ec", 0.42);
  const darkMetal = mat("#262b36", 0.35);
  const sofaMat = mat("#b47647", 0.85);
  const cushionA = mat("#f2e6d8", 0.88);
  const cushionB = mat("#e88c7d", 0.88);
  const plantLeaf = mat("#4b7f52", 0.72);
  const potMat = mat("#d5cfc2", 0.78);

  // Floor & Walls
  roomBox(group, 0, -0.12, 0, roomW, 0.24, roomD, woodFloorMat);
  const doorW = 3.4;
  const span = roomW / 2 - doorW / 2;
  const fx = doorW / 2 + span / 2;
  roomBox(group, -fx, roomH / 2, -roomD / 2, span, roomH, 0.25, concreteMat);
  roomBox(group, fx, roomH / 2, -roomD / 2, span, roomH, 0.25, concreteMat);
  roomBox(group, 0, roomH - 0.75, -roomD / 2, doorW, 1.5, 0.25, concreteMat);
  roomBox(group, 0, roomH / 2, roomD / 2, roomW, roomH, 0.25, concreteMat);
  roomBox(group, -roomW / 2, roomH / 2, 0, 0.25, roomH, roomD, concreteMat);
  roomBox(group, roomW / 2, roomH / 2, 0, 0.25, roomH, roomD, concreteMat);
  roomBox(group, 0, roomH + 0.05, 0, roomW, 0.2, roomD, mat("#e8e4da", 0.9));

  // Acoustic dark-wood ceiling stripes (signature gogh-room ceiling!)
  for (let i = -7; i <= 7; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, roomD - 0.4), mat("#30333c", 0.65));
    slat.position.set(i * 1.15, roomH - 0.05, 0);
    group.add(slat);
  }

  // Two hanging warm studio LED bar lights over the study island
  for (const lx of [-2.2, 2.2]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.45), darkMetal);
    housing.position.set(lx, roomH - 0.65, 0.4);
    group.add(housing);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 0.32), new THREE.MeshBasicMaterial({ color: "#fff4d2" }));
    bulb.position.set(lx, roomH - 0.73, 0.4);
    group.add(bulb);
    for (const cx of [-1.2, 1.2]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), darkMetal);
      rod.position.set(lx + cx, roomH - 0.32, 0.4);
      group.add(rod);
    }
  }

  // Warm sunlit lighting inside the loft
  const loftSun = new THREE.PointLight("#ffe3b3", 58, 28, 1.35);
  loftSun.position.set(6.4, 3.8, 0.8);
  group.add(loftSun);
  const loftFill = new THREE.PointLight("#ffd6a5", 26, 22, 1.5);
  loftFill.position.set(-4.2, 4.1, 1.0);
  group.add(loftFill);

  // Left Wall: White loft door + glowing Coral Neon "worldmates · 自习室" sign!
  roomBox(group, -roomW / 2 + 0.16, 1.35, -1.6, 0.12, 2.7, 1.45, whiteMat);
  roomBox(group, -roomW / 2 + 0.24, 1.25, -1.08, 0.06, 0.06, 0.24, darkMetal);
  const neonSignTex = makeCanvasTexture(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.shadowColor = "#ff6b4a";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#ff7854";
    ctx.font = 'bold 64px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("study · 自习室", w / 2, h / 2);
  });
  const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.95), new THREE.MeshBasicMaterial({ map: neonSignTex, transparent: true }));
  neonSign.position.set(-roomW / 2 + 0.18, 3.35, -1.6);
  neonSign.rotation.y = Math.PI / 2;
  group.add(neonSign);

  // Right Wall: Two Wide Sunlit Double Windows + Translucent Golden Sunbeams!
  const skyViewTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#7dd3fc");
    grad.addColorStop(0.55, "#e0f2fe");
    grad.addColorStop(0.56, "#65a30d");
    grad.addColorStop(1, "#3f6212");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,250,210,0.65)";
    ctx.beginPath(); ctx.arc(195, 58, 34, 0, Math.PI * 2); ctx.fill();
  });
  const windowGlassMat = new THREE.MeshBasicMaterial({ map: skyViewTex });
  const sunbeams = [];
  for (const wz of [-2.0, 2.8]) {
    roomBox(group, roomW / 2 - 0.18, 2.45, wz, 0.14, 2.25, 3.25, whiteMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), windowGlassMat);
    pane.position.set(roomW / 2 - 0.27, 2.45, wz);
    pane.rotation.y = -Math.PI / 2;
    group.add(pane);
    // Window mullion divider
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.08), whiteMat);
    mullion.position.set(roomW / 2 - 0.25, 2.45, wz);
    group.add(mullion);
    // Golden volumetric sunbeam shaft slanting onto the floor
    const beamMat = new THREE.MeshBasicMaterial({ color: "#ffe7a3", transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.1), beamMat);
    beam.position.set(roomW / 2 - 2.2, 1.35, wz);
    beam.rotation.set(0, 0, 0.58);
    beam.rotation.y = Math.PI / 2;
    group.add(beam);
    sunbeams.push(beamMat);
  }
  // White radiator under right window + AC unit high on back-right wall
  roomBox(group, roomW / 2 - 0.32, 0.62, -2.0, 0.22, 0.85, 1.6, mat("#e2e8f0", 0.4));
  roomBox(group, 5.4, 4.45, roomD / 2 - 0.35, 2.1, 0.52, 0.42, whiteMat);

  // Back Wall: Cozy Plush Sofa (2 sit spots!), Chalkboard, Wooden Bookshelf & Bunting Flags
  roomBox(group, -4.4, 0.45, 5.9, 3.8, 0.42, 1.35, sofaMat);
  roomBox(group, -4.4, 0.95, 6.45, 3.8, 0.88, 0.35, sofaMat);
  roomBox(group, -6.2, 0.72, 5.9, 0.32, 0.68, 1.35, sofaMat);
  roomBox(group, -2.6, 0.72, 5.9, 0.32, 0.68, 1.35, sofaMat);
  // Plush pillows
  roomBox(group, -5.5, 0.82, 6.08, 0.52, 0.42, 0.22, cushionA);
  roomBox(group, -3.3, 0.82, 6.08, 0.52, 0.42, 0.22, cushionB);
  sitSpots.push({ x: -5.1, z: 5.75, y: 0.08, yaw: Math.PI, label: "Cozy Loft Sofa" });
  sitSpots.push({ x: -3.7, z: 5.75, y: 0.08, yaw: Math.PI, label: "Cozy Loft Sofa" });

  // Back-Right Low Wooden Bookshelf + Green Study Chalkboard
  roomBox(group, 2.8, 0.72, 6.65, 6.2, 1.44, 0.75, mat("#b58c5a", 0.7));
  for (let b = 0; b < 10; b++) {
    const bookCol = ["#e11d48", "#2563eb", "#059669", "#d97706", "#7c3aed"][b % 5];
    roomBox(group, 0.4 + b * 0.52, 1.62, 6.65, 0.26, 0.36 + (b % 2) * 0.08, 0.36, mat(bookCol, 0.65));
  }
  const boardTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#224436"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#926239"; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = "#f8fafc"; ctx.font = 'bold 40px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
    ctx.fillText("每日学习 · STUDY LOFT", w / 2, 86);
    ctx.fillStyle = "#fde68a"; ctx.font = '26px "Microsoft YaHei", sans-serif';
    ctx.fillText("你好 (nǐ hǎo) · 加油 (jiāyóu)!", w / 2, 152);
    ctx.fillStyle = "#bae6fd"; ctx.font = '22px sans-serif';
    ctx.fillText("Sit at any PC desk & press F · Lo-Fi Beats ON", w / 2, 206);
  });
  const chalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.85), new THREE.MeshBasicMaterial({ map: boardTex }));
  chalkMesh.position.set(1.2, 2.95, 7.75);
  chalkMesh.rotation.y = Math.PI;
  group.add(chalkMesh);

  // Center Shared 4-Seat Multiplayer PC Study Desk Island! (Exact centerpiece of Image 3!)
  roomBox(group, 0.3, 0.86, 0.4, 4.8, 0.12, 2.55, whiteMat);
  for (const lx of [-1.95, 2.55]) {
    for (const lz of [-0.75, 1.55]) {
      roomBox(group, lx, 0.42, lz, 0.09, 0.84, 0.09, darkMetal);
    }
  }

  // Monitor screen textures (cozy anime/code/HSK study screens!)
  const screenColors = [
    ["#1e1b4b", "#38bdf8", "HSK 1 · 中文学习"],
    ["#1f2937", "#f472b6", "LO-FI STUDY RADIO"],
    ["#0f172a", "#34d399", "HANZI PRACTICE · 汉字"],
    ["#1e1b4b", "#fbbf24", "WORLDMATES CLUB"],
  ];
  const deskSeats = [
    { x: -0.9, z: -1.65, yaw: 0, monZ: -0.22, monRot: Math.PI, label: "PC Study Desk 1" },
    { x: 1.5, z: -1.65, yaw: 0, monZ: -0.22, monRot: Math.PI, label: "PC Study Desk 2" },
    { x: -0.9, z: 2.45, yaw: Math.PI, monZ: 1.02, monRot: 0, label: "PC Study Desk 3" },
    { x: 1.5, z: 2.45, yaw: Math.PI, monZ: 1.02, monRot: 0, label: "PC Study Desk 4" },
  ];

  deskSeats.forEach((seat, idx) => {
    // Glowing Widescreen Monitor + Stand
    const [bg, accent, label] = screenColors[idx % screenColors.length];
    const scrTex = makeCanvasTexture(256, 160, (ctx, w, h) => {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent; ctx.fillRect(14, 16, w - 28, 12);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fillRect(14, 38, 108, 102); ctx.fillRect(134, 38, 108, 102);
      ctx.fillStyle = "#fff"; ctx.font = 'bold 20px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center";
      ctx.fillText(label, w / 2, 96);
    });
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.64, 0.06), darkMetal);
    monFrame.position.set(seat.x, 1.38, seat.monZ);
    group.add(monFrame);
    const monDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.56), new THREE.MeshBasicMaterial({ map: scrTex }));
    monDisplay.position.set(seat.x, 1.38, seat.monZ + (seat.monRot === Math.PI ? -0.036 : 0.036));
    monDisplay.rotation.y = seat.monRot;
    group.add(monDisplay);
    const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), darkMetal);
    monStand.position.set(seat.x, 1.02, seat.monZ);
    group.add(monStand);

    // Keyboard & Steaming Coffee Mug on Desk
    const kbZ = seat.monZ + (seat.monRot === Math.PI ? -0.45 : 0.45);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.2), mat("#334155", 0.5));
    kb.position.set(seat.x, 0.94, kbZ);
    group.add(kb);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.11, 10), mat(idx % 2 === 0 ? "#fb7185" : "#fbbf24", 0.3));
    mug.position.set(seat.x + 0.46, 0.98, kbZ);
    group.add(mug);

    // Sleek Rolling Swivel Office Study Chair!
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.64), mat("#272b36", 0.65));
    chairSeat.position.set(seat.x, 0.5, seat.z);
    group.add(chairSeat);
    const backOffset = seat.yaw === 0 ? -0.3 : 0.3;
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.1), mat("#1e2330", 0.65));
    chairBack.position.set(seat.x, 0.88, seat.z + backOffset);
    group.add(chairBack);
    const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.44, 8), darkMetal);
    chairStem.position.set(seat.x, 0.24, seat.z);
    group.add(chairStem);
    const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 5), darkMetal);
    chairBase.position.set(seat.x, 0.04, seat.z);
    group.add(chairBase);

    sitSpots.push({ x: seat.x, z: seat.z, y: 0.08, yaw: seat.yaw, label: seat.label });
  });

  // Glowing RGB PC Tower beside the study desk (matching Image 3!)
  roomBox(group, 2.85, 0.36, 0.8, 0.34, 0.68, 0.62, darkMetal);
  for (const fy of [0.22, 0.48]) {
    const fan = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 16), new THREE.MeshBasicMaterial({ color: "#a855f7" }));
    fan.position.set(2.85, fy, 1.12);
    group.add(fan);
  }

  // Front-Left Corner: Vinyl Turntable Stand + Live Spinning Record + RGB Neon Corner Tube!
  roomBox(group, -6.5, 0.52, -5.2, 2.2, 1.04, 1.1, mat("#7a5130", 0.65));
  // Turntable deck + spinning black vinyl + glowing cyan label
  const deckBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.62), darkMetal);
  deckBase.position.set(-6.5, 1.09, -5.2);
  group.add(deckBase);
  const vinylRecord = new THREE.Group();
  vinylRecord.position.set(-6.56, 1.15, -5.2);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.015, 24), mat("#090b10", 0.25));
  const discLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.018, 16), new THREE.MeshBasicMaterial({ color: "#38bdf8" }));
  const grooveMark = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.018), new THREE.MeshBasicMaterial({ color: "#94a3b8" }));
  grooveMark.position.x = 0.09;
  vinylRecord.add(disc, discLabel, grooveMark);
  group.add(vinylRecord);
  // Twin Studio Speakers
  for (const sx of [-7.32, -5.68]) {
    roomBox(group, sx, 1.32, -5.25, 0.34, 0.52, 0.36, darkMetal);
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), mat("#f59e0b", 0.3));
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(sx, 1.24, -5.06);
    group.add(woofer);
  }
  // Vertical Glowing Neon Green/Pink Corner Light Tube (iconic detail from Image 3!)
  const ledTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 2.1, 10),
    new THREE.MeshBasicMaterial({ color: "#4ade80" })
  );
  ledTube.position.set(-8.2, 1.12, -5.8);
  group.add(ledTube);
  const ledGlow = new THREE.PointLight("#4ade80", 12, 8, 1.8);
  ledGlow.position.set(-7.9, 1.3, -5.4);
  group.add(ledGlow);

  // Lush Potted Monstera Plants in Corners
  for (const [px, pz, scale] of [[-7.6, 0.6, 1.15], [7.3, 5.6, 1.0], [-7.5, 5.8, 0.9]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.24 * scale, 0.48 * scale, 12), potMat);
    pot.position.set(px, 0.24 * scale, pz);
    group.add(pot);
    for (let l = 0; l < 6; l++) {
      const ang = (l / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26 * scale, 8, 6), plantLeaf);
      leaf.scale.set(1.2, 0.45, 0.8);
      leaf.position.set(px + Math.cos(ang) * 0.28 * scale, (0.72 + (l % 2) * 0.22) * scale, pz + Math.sin(ang) * 0.28 * scale);
      group.add(leaf);
    }
  }

  // Friendly gogh-style Study Loft Companions (sitting at PC desks, sofa & standing by vinyl!)
  // Leaves PC Study Desk 1 (-0.9, -1.65) and Sofa spot 1 (-5.1, 5.75) wide open for the player!
  const loftFriends = [
    buildSocialFriend({ name: "Mina · 米娜", status: "📖 HSK 2 Review", hair: "#f59e0b", outfit: "#3b82f6", accent: "#fb7185", seated: true, x: 1.5, y: 0, z: -1.65, yaw: 0 }),
    buildSocialFriend({ name: "Kenji · 健二", status: "🎧 Lo-Fi Coding", hair: "#38bdf8", outfit: "#6366f1", accent: "#38bdf8", seated: true, x: -0.9, y: 0, z: 2.45, yaw: Math.PI }),
    buildSocialFriend({ name: "Yuki · 由纪", status: "✍️ Writing Hanzi", hair: "#f472b6", outfit: "#f8fafc", accent: "#a855f7", seated: true, x: 1.5, y: 0, z: 2.45, yaw: Math.PI }),
    buildSocialFriend({ name: "Sora · 空", status: "☕ Matcha Break", hair: "#1e293b", outfit: "#10b981", accent: "#4ade80", seated: true, x: -3.7, y: 0, z: 5.75, yaw: Math.PI }),
    buildSocialFriend({ name: "Kiki · 琪琪", status: "🎵 Vinyl Beats", hair: "#38bdf8", outfit: "#a855f7", accent: "#f472b6", seated: false, x: -5.4, y: 0, z: -3.2, yaw: 0.7 }),
  ];
  loftFriends.forEach(f => group.add(f));

  return { vinylRecord, ledTube, ledGlow, sunbeams, friends: loftFriends };
}

// ============================================================================
// 2. CIRCULAR FUTURISTIC SOCIAL PLAZA (未来社交广场 · VRCHAT / CLUSTER HUB)
// ============================================================================
export function buildFutureHubPlaza(group, config, { mat, sitSpots }) {
  // Bright open-air futuristic sky dome!
  const skyTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3b82f6");
    g.addColorStop(0.45, "#93c5fd");
    g.addColorStop(0.72, "#e0f2fe");
    g.addColorStop(1, "#f8fafc");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(76, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  group.add(skyDome);

  // Bright futuristic daylight illumination
  const hubDir = new THREE.DirectionalLight("#ffffff", 2.2);
  hubDir.position.set(-14, 28, -16);
  group.add(hubDir);
  const hubHemi = new THREE.HemisphereLight("#dbeafe", "#64748b", 1.8);
  group.add(hubHemi);

  const stageMat = mat("#e2e8f0", 0.28);
  const darkRingMat = mat("#334155", 0.48);
  const stepMat = mat("#475569", 0.55);
  const whiteArchMat = mat("#f1f5f9", 0.22);
  const neonCyan = new THREE.MeshBasicMaterial({ color: "#00e5ff" });
  const neonBlue = new THREE.MeshBasicMaterial({ color: "#38bdf8" });

  // Gleaming Circular Central Stage (r = 12.4m)
  const centerFloor = new THREE.Mesh(new THREE.CylinderGeometry(12.4, 12.4, 0.24, 64), stageMat);
  centerFloor.position.set(0, -0.12, 0);
  centerFloor.receiveShadow = true;
  group.add(centerFloor);

  // Dark contrast outer stage inlay + 2 Glowing Cyan Neon Concentric Floor Rings (Image 1!)
  const darkBand = new THREE.Mesh(new THREE.RingGeometry(9.6, 12.1, 64), darkRingMat);
  darkBand.rotation.x = -Math.PI / 2;
  darkBand.position.y = 0.015;
  group.add(darkBand);

  for (const r of [10.4, 5.2]) {
    const neonFloorRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.11, 10, 72), neonCyan);
    neonFloorRing.rotation.x = Math.PI / 2;
    neonFloorRing.position.y = 0.03;
    group.add(neonFloorRing);
  }

  // 6 Concentric Stepped Amphitheater Seating Rings framing the plaza!
  for (let tier = 0; tier < 6; tier++) {
    const innerR = 12.4 + tier * 1.15;
    const outerR = innerR + 1.18;
    const h = 0.36 + tier * 0.36;
    const ringGeo = new THREE.RingGeometry(innerR, outerR, 64);
    const tierTop = new THREE.Mesh(ringGeo, tier % 2 === 0 ? stepMat : darkRingMat);
    tierTop.rotation.x = -Math.PI / 2;
    tierTop.position.y = h;
    group.add(tierTop);

    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR, innerR, 0.38, 64, 1, true),
      mat("#1e293b", 0.5)
    );
    riser.position.y = h - 0.19;
    group.add(riser);
  }

  // Outer upper promenade ring walkway
  const upperDeck = new THREE.Mesh(new THREE.RingGeometry(19.3, 30.0, 64), mat("#cbd5e1", 0.55));
  upperDeck.rotation.x = -Math.PI / 2;
  upperDeck.position.y = 2.16;
  group.add(upperDeck);

  // 8 Amphitheater Rim Sit Spots facing center stage!
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const sx = Math.sin(ang) * 11.4;
    const sz = Math.cos(ang) * 11.4;
    sitSpots.push({ x: sx, z: sz, y: 0.02, yaw: ang + Math.PI, label: "Amphitheater Ring Seat" });
  }

  // GIANT TRANSLUCENT CYAN HOLOGRAM PORTAL ARCH at North Rim (z = +13.2) — Iconic centerpiece of Image 1!
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 6.2, 13.8);
  group.add(portalGroup);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.38, 16, 72), neonCyan);
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.16, 12, 64),
    new THREE.MeshBasicMaterial({ color: "#7dd3fc", transparent: true, opacity: 0.9 })
  );
  const holoTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(186, 230, 253, 0.65)");
    g.addColorStop(0.55, "rgba(56, 189, 248, 0.38)");
    g.addColorStop(1, "rgba(0, 229, 255, 0.05)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.38)";
    ctx.lineWidth = 3;
    for (let i = 1; i < 12; i++) {
      ctx.beginPath(); ctx.moveTo(0, i * 44); ctx.lineTo(w, i * 44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i * 44, 0); ctx.lineTo(i * 44, h); ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 46px "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("WORLDMATES", w / 2, h / 2 - 14);
    ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText("未来社交广场 · FUTURE HUB", w / 2, h / 2 + 34);
  });
  const hologramCore = new THREE.Mesh(
    new THREE.CircleGeometry(6.35, 64),
    new THREE.MeshBasicMaterial({ map: holoTex, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  hologramCore.rotation.y = Math.PI;
  portalGroup.add(outerRing, innerRing, hologramCore);

  // Futuristic White & Blue Structural Buttress Pillars flanking the Hologram Portal
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.5, 1.4), whiteArchMat);
    pillar.position.set(side * 8.2, 5.2, 13.5);
    pillar.rotation.z = side * 0.16;
    group.add(pillar);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.8, 1.48), neonBlue);
    stripe.position.set(side * 7.65, 5.2, 13.5);
    stripe.rotation.z = side * 0.16;
    group.add(stripe);
  }

  // Twin Floating Angled Social Sky Banners (#Worldmates on left & @ShanghaiHub on right of portal!)
  const skyBanners = [];
  const bannerSpecs = [
    { x: 6.4, y: 8.6, z: 11.2, rotY: -0.22, rotZ: 0.05, bg: "#ffffff", accent: "#ec4899", tag: "#Worldmates", sub: "MEET · LEARN · SHARE" },
    { x: -6.4, y: 8.2, z: 11.4, rotY: 0.22, rotZ: -0.05, bg: "#ffffff", accent: "#3b82f6", tag: "@ShanghaiHub", sub: "LIVE 3D SOCIAL PLAZA" },
  ];
  bannerSpecs.forEach((b, idx) => {
    const tex = makeCanvasTexture(512, 220, (ctx, w, h) => {
      ctx.fillStyle = b.bg;
      ctx.beginPath(); ctx.roundRect(8, 8, w - 16, h - 16, 26); ctx.fill();
      ctx.strokeStyle = b.accent; ctx.lineWidth = 10; ctx.stroke();
      ctx.fillStyle = b.accent;
      ctx.beginPath(); ctx.roundRect(22, 22, 118, h - 44, 18); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 62px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(idx === 0 ? "#" : "✦", 81, h / 2);
      ctx.fillStyle = "#0f172a"; ctx.font = 'bold 46px "Segoe UI", sans-serif'; ctx.textAlign = "left";
      ctx.fillText(b.tag, 162, h / 2 - 22);
      ctx.fillStyle = "#475569"; ctx.font = 'bold 24px "Segoe UI", sans-serif';
      ctx.fillText(b.sub, 162, h / 2 + 28);
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.set(0, Math.PI + b.rotY, b.rotZ);
    group.add(mesh);
    skyBanners.push({ mesh, baseY: b.y, phase: idx * 1.9 });
  });

  // Sleek White Futuristic Diagonal Architecture & Lush Green Boulevard Trees around the outer ring!
  const trunkMat = mat("#6b4f35", 0.85);
  const foliageMat = mat("#4d9e58", 0.72);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const dist = 22.8;
    const tx = Math.sin(ang) * dist;
    const tz = Math.cos(ang) * dist;
    // Skip right behind the giant hologram portal
    if (Math.abs(tx) < 8.5 && tz > 10) continue;

    if (i % 2 === 0) {
      // Sleek white futuristic angled fin pillar + glowing blue strip
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 12.0, 2.4), whiteArchMat);
      fin.position.set(tx, 7.6, tz);
      fin.lookAt(0, 7.6, 0);
      group.add(fin);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 9.5, 0.25), neonBlue);
      glow.position.set(tx * 0.94, 6.8, tz * 0.94);
      group.add(glow);
    } else {
      // Bright green avenue tree in white futuristic planter
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.7, 12), whiteArchMat);
      planter.position.set(tx, 2.5, tz);
      group.add(planter);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.2, 8), trunkMat);
      trunk.position.set(tx, 4.2, tz);
      group.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.85, 1), foliageMat);
      crown.position.set(tx, 6.4, tz);
      group.add(crown);
    }
  }

  // Friendly VRChat/Cluster-style Social Plaza Visitors gathered across the glowing cyan stage!
  const hubFriends = [
    buildSocialFriend({ name: "Aoi · 葵", status: "👋 Welcome to Hub!", hair: "#f472b6", outfit: "#ffffff", accent: "#ec4899", x: -3.6, z: 3.4, yaw: -0.45 }),
    buildSocialFriend({ name: "Renji · 莲", status: "✨ Studying B1", hair: "#38bdf8", outfit: "#1e293b", accent: "#38bdf8", x: 3.8, z: 3.0, yaw: 0.52 }),
    buildSocialFriend({ name: "Mochi-02", status: "📺 Beep Boop!", hair: "#fff", outfit: "#e2e8f0", accent: "#00f0ff", isBot: true, x: -5.8, z: 0.6, yaw: -1.1 }),
    buildSocialFriend({ name: "Mei · 小梅", status: "💬 Practice Mandarin", hair: "#2b1e1a", outfit: "#e11d48", accent: "#fbbf24", x: 5.6, z: 1.1, yaw: 1.2 }),
    buildSocialFriend({ name: "Luka · 露卡", status: "🎵 Vibing", hair: "#fde047", outfit: "#7c3aed", accent: "#a855f7", x: -2.2, z: 6.4, yaw: -0.2 }),
    buildSocialFriend({ name: "Hana · 花", status: "🌸 Nice Fit!", hair: "#c084fc", outfit: "#fb7185", accent: "#f472b6", x: 2.6, z: 6.2, yaw: 0.25 }),
    buildSocialFriend({ name: "Taro · 太郎", status: "🎓 HSK Squad", hair: "#0f172a", outfit: "#0284c7", accent: "#34d399", seated: true, x: -7.9, z: 7.9, yaw: Math.PI * 0.75 }),
  ];
  hubFriends.forEach(f => group.add(f));

  return { outerRing, innerRing, hologramCore, skyBanners, friends: hubFriends };
}

// ============================================================================
// 3. SHIBUYA-STYLE ILLUMINATED NEON BILLBOARDS + PORTALS ON NANJING ROAD
// ============================================================================
export function buildShibuyaNeonCrossing(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // 4 Vibrant Shibuya×Shanghai Illuminated Media Billboards flanking Nanjing Road Crossing (Image 2!)
  const mediaPanels = [
    { x: -13.5, y: 10.6, z: -12.6, rotY: 0.45, w: 6.4, h: 4.4, title: "SHANGHAI LIVE", sub: "魔都霓虹 · WORLDMATES 24H", c1: "#1d4ed8", c2: "#ec4899", badge: "LIVE ●" },
    { x: 13.5, y: 10.6, z: -12.6, rotY: -0.45, w: 6.4, h: 4.4, title: "ANIME × MANDARIN", sub: "沉浸式中文社交元宇宙", c1: "#0f766e", c2: "#38bdf8", badge: "NEW ✦" },
    { x: -14.2, y: 9.8, z: 12.8, rotY: Math.PI - 0.45, w: 5.8, h: 3.8, title: "COZY STUDY LOFT", sub: "LO-FI BEATS · 一起自习", c1: "#9d174d", c2: "#fb923c", badge: "LO-FI 🎧" },
    { x: 14.2, y: 9.8, z: 12.8, rotY: Math.PI + 0.45, w: 5.8, h: 3.8, title: "FUTURE HUB PLAZA", sub: "未来圆形广场 · 立即传送", c1: "#312e81", c2: "#00e5ff", badge: "HUB 💠" },
  ];

  mediaPanels.forEach(p => {
    const tex = makeCanvasTexture(512, 340, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, p.c1);
      g.addColorStop(1, p.c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Stylized cyber diagonal scan stripes
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      for (let i = -3; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 95, 0); ctx.lineTo(i * 95 + 32, 0);
        ctx.lineTo(i * 95 - 70, h); ctx.lineTo(i * 95 - 102, h);
        ctx.closePath(); ctx.fill();
      }
      // Crisp glowing neon border
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
      // Top badge pill
      ctx.fillStyle = "rgba(10, 15, 28, 0.82)";
      ctx.beginPath(); ctx.roundRect(26, 26, 148, 44, 22); ctx.fill();
      ctx.fillStyle = "#fde047"; ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(p.badge, 100, 48);
      // Bold headline + Chinese subhead
      ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 14;
      ctx.fillStyle = "#ffffff"; ctx.font = '900 50px "Segoe UI", sans-serif'; ctx.textAlign = "center";
      ctx.fillText(p.title, w / 2, h / 2 + 12);
      ctx.fillStyle = "#e0f2fe"; ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
      ctx.fillText(p.sub, w / 2, h / 2 + 76);
    });
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(p.w + 0.35, p.h + 0.35, 0.32),
      new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.35, metalness: 0.6 })
    );
    frame.position.set(p.x, p.y, p.z);
    frame.rotation.y = p.rotY;
    group.add(frame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(p.w, p.h),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    screen.position.set(p.x + Math.sin(p.rotY) * 0.18, p.y, p.z + Math.cos(p.rotY) * 0.18);
    screen.rotation.y = p.rotY;
    group.add(screen);
  });

  // Glowing Cyan Hologram Mini-Portal Arch on Nanjing Road (walk in or click Places -> Future Social Hub!)
  const portalGate = new THREE.Group();
  portalGate.position.set(0, 0, -16.5);
  group.add(portalGate);
  const gateRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.14, 12, 48),
    new THREE.MeshBasicMaterial({ color: "#00e5ff" })
  );
  gateRing.position.y = 2.35;
  portalGate.add(gateRing);
  const gateDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.98, 40),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  );
  gateDisc.position.y = 2.35;
  portalGate.add(gateDisc);
  const gateSignTex = makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = "rgba(8, 18, 36, 0.9)";
    ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 22); ctx.fill();
    ctx.strokeStyle = "#00e5ff"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#e0f2fe"; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("💠 FUTURE SOCIAL HUB · 未来广场", w / 2, h / 2);
  });
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.95), new THREE.MeshBasicMaterial({ map: gateSignTex, transparent: true, side: THREE.DoubleSide }));
  gateSign.position.set(0, 4.95, 0);
  portalGate.add(gateSign);

  // Subtle Upward-Floating Neon Emerald & Cyan Digital Particles over the Crossing (Image 2 signature atmosphere!)
  const particleCount = 26;
  const particles = [];
  const pGeo = new THREE.BoxGeometry(0.08, 0.42, 0.08);
  for (let i = 0; i < particleCount; i++) {
    const pMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? "#34d399" : "#38bdf8",
      transparent: true,
      opacity: 0.65,
    });
    const m = new THREE.Mesh(pGeo, pMat);
    const px = (Math.random() - 0.5) * 34;
    const pz = (Math.random() - 0.5) * 24;
    const py = 0.8 + Math.random() * 8.5;
    m.position.set(px, py, pz);
    group.add(m);
    particles.push({ mesh: m, speed: 0.65 + Math.random() * 0.9, maxH: 10.5 });
  }

  return {
    update(dt, time) {
      gateRing.rotation.z += dt * 0.6;
      gateDisc.material.opacity = 0.24 + Math.sin(time * 0.003) * 0.1;
      for (const p of particles) {
        p.mesh.position.y += dt * p.speed;
        if (p.mesh.position.y > p.maxH) p.mesh.position.y = 0.6;
      }
    },
  };
}
