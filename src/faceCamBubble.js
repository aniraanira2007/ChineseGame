import * as THREE from "three";

/**
 * Style 1: Floating Circular Face-Cam Halo above a 3D character's head.
 * Uses THREE.VideoTexture with automatic center-square aspect cropping,
 * glowing border ring, live indicator nameplate, and camera-facing billboarding.
 */
export function createFaceCamBubble({
  videoEl,
  isLocal = false,
  label = "You",
  accentColor = isLocal ? "#facc15" : "#34d399",
  baseY = 2.42,
  radius = 0.44,
} = {}) {
  const group = new THREE.Group();
  group.name = "face-cam-bubble";
  group.position.set(0, baseY, 0);
  group.visible = false;

  // 1. Live VideoTexture on circular disc
  const videoTexture = new THREE.VideoTexture(videoEl);
  videoTexture.colorSpace = THREE.SRGBColorSpace;
  videoTexture.minFilter = THREE.LinearFilter;
  videoTexture.magFilter = THREE.LinearFilter;
  videoTexture.generateMipmaps = false;
  videoTexture.wrapS = THREE.ClampToEdgeWrapping;
  videoTexture.wrapT = THREE.ClampToEdgeWrapping;

  const discGeo = new THREE.CircleGeometry(radius, 40);
  const discMat = new THREE.MeshBasicMaterial({
    map: videoTexture,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const discMesh = new THREE.Mesh(discGeo, discMat);
  discMesh.position.z = 0.012;
  group.add(discMesh);

  // Dark backing disc so there's never a transparent hole from behind or before first frame
  const backGeo = new THREE.CircleGeometry(radius + 0.005, 36);
  const backMat = new THREE.MeshBasicMaterial({
    color: "#111827",
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.position.z = -0.008;
  group.add(backMesh);

  // 2. Crisp glowing circular frame ring
  const ringGeo = new THREE.RingGeometry(radius, radius + 0.052, 44);
  const ringMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.z = 0.018;
  group.add(ringMesh);

  // 3. Soft translucent outer aura halo
  const haloGeo = new THREE.RingGeometry(radius + 0.052, radius + 0.125, 44);
  const haloMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.z = 0.005;
  group.add(haloMesh);

  // 4. Compact "● LIVE · Name" pill badge below the circle
  const badgeCanvas = document.createElement("canvas");
  badgeCanvas.width = 320;
  badgeCanvas.height = 72;
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.MeshBasicMaterial({
    map: badgeTexture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const badgeGeo = new THREE.PlaneGeometry(0.92, 0.21);
  const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
  badgeMesh.position.set(0, -(radius + 0.11), 0.024);
  group.add(badgeMesh);

  function drawBadge(nextLabel) {
    const ctx = badgeCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, badgeCanvas.width, badgeCanvas.height);
    // Dark pill background
    ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(10, 8, 300, 56, 28);
    else ctx.rect(10, 8, 300, 56);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Pulsing green LIVE dot
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(42, 36, 10, 0, Math.PI * 2);
    ctx.fill();

    // Text
    ctx.fillStyle = isLocal ? "#fef08a" : "#ffffff";
    ctx.font = 'bold 28px system-ui, -apple-system, "Noto Sans SC", sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const text = `LIVE · ${String(nextLabel || (isLocal ? "You" : "Friend")).slice(0, 14)}`;
    ctx.fillText(text, 64, 37, 234);
    badgeTexture.needsUpdate = true;
  }
  drawBadge(label);

  // Enable all outdoor (0) + indoor room layers (1..20) so Face Cam works everywhere!
  function enableAllLayers() {
    group.traverse(obj => {
      for (let layer = 0; layer <= 24; layer++) obj.layers.enable(layer);
    });
  }
  enableAllLayers();

  // Center-crop non-square webcam feed (e.g. 4:3 or 16:9) cleanly into a 1:1 circle
  let lastW = 0;
  let lastH = 0;
  function syncAspectCrop() {
    const vw = videoEl?.videoWidth || 0;
    const vh = videoEl?.videoHeight || 0;
    if (!vw || !vh || (vw === lastW && vh === lastH)) return;
    lastW = vw;
    lastH = vh;
    const aspect = vw / vh;
    let repX = 1;
    let repY = 1;
    let offX = 0;
    let offY = 0;
    if (aspect > 1) {
      // Landscape webcam -> crop left & right evenly
      repX = 1 / aspect;
      offX = (1 - repX) / 2;
    } else if (aspect < 1) {
      // Portrait webcam -> crop top & bottom evenly
      repY = aspect;
      offY = (1 - repY) / 2;
    }
    if (isLocal) {
      // Mirror local webcam horizontally so it feels natural like a mirror
      videoTexture.repeat.set(-repX, repY);
      videoTexture.offset.set(1 - offX, offY);
    } else {
      videoTexture.repeat.set(repX, repY);
      videoTexture.offset.set(offX, offY);
    }
    videoTexture.needsUpdate = true;
  }

  let currentBaseY = baseY;
  const worldCamPos = new THREE.Vector3();
  let lastVideoTime = -1;

  function update(camera, time = 0, { seated = false } = {}) {
    if (!group.visible) return;
    syncAspectCrop();
    // Only upload GPU texture when the webcam actually produced a new frame (huge FPS boost!)
    if (videoEl && videoEl.readyState >= 2 && videoEl.currentTime !== lastVideoTime) {
      lastVideoTime = videoEl.currentTime;
      videoTexture.needsUpdate = true;
    }
    const targetY = (seated ? currentBaseY - 0.36 : currentBaseY) + Math.sin(time * 0.0028) * 0.045;
    group.position.y += (targetY - group.position.y) * 0.22;

    if (camera) {
      camera.getWorldPosition(worldCamPos);
      group.lookAt(worldCamPos);
    }
  }

  function setVisible(nextVisible) {
    group.visible = Boolean(nextVisible);
    if (group.visible) {
      syncAspectCrop();
      enableAllLayers();
    }
  }

  function setLabel(nextLabel) {
    drawBadge(nextLabel);
  }

  function dispose() {
    group.parent?.remove(group);
    discGeo.dispose();
    discMat.dispose();
    videoTexture.dispose();
    backGeo.dispose();
    backMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    haloGeo.dispose();
    haloMat.dispose();
    badgeGeo.dispose();
    badgeMat.dispose();
    badgeTexture.dispose();
  }

  return { group, update, setVisible, setLabel, dispose };
}
