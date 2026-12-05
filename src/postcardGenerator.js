/**
 * Worldmates Shanghai Postcard & Daily Fortune Story Card Generator
 * Pure HTML5 Canvas 2D compositing engine for viral social sharing.
 * Zero external dependencies.
 */

export function createPostcardGenerator() {
  /**
   * Helper to draw a traditional Chinese square seal (朱文印章)
   */
  function drawChineseSeal(ctx, x, y, size, text) {
    ctx.save();
    ctx.translate(x, y);

    // Red seal background with subtle organic wobble
    ctx.fillStyle = "#b82424";
    ctx.beginPath();
    const r = size * 0.12;
    ctx.roundRect(-size / 2, -size / 2, size, size, r);
    ctx.fill();

    // Inner gold-red border
    ctx.strokeStyle = "#e86262";
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.strokeRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 8);

    // Ancient seal characters in 2x2 grid
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.round(size * 0.38)}px "Noto Serif SC", "SimSun", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const chars = text.slice(0, 4);
    if (chars.length === 4) {
      // Traditional right-to-left, top-to-bottom reading
      ctx.fillText(chars[0], size * 0.22, -size * 0.22);
      ctx.fillText(chars[1], size * 0.22, size * 0.22);
      ctx.fillText(chars[2], -size * 0.22, -size * 0.22);
      ctx.fillText(chars[3], -size * 0.22, size * 0.22);
    } else {
      ctx.fillText(chars, 0, 0);
    }

    ctx.restore();
  }

  /**
   * Helper to draw a circular postal cancellation stamp
   */
  function drawPostalCancellation(ctx, x, y, radius, dateStr) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08); // Authentic slight stamp tilt

    ctx.strokeStyle = "#8b2525";
    ctx.lineWidth = 3;

    // Outer circle
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dashed circle
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // Text along arc
    ctx.fillStyle = "#8b2525";
    ctx.font = `bold ${Math.round(radius * 0.17)}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("中国邮政 · CHINA POST", 0, -radius * 0.44);
    ctx.fillText("SHANGHAI · 陆家嘴", 0, radius * 0.44);

    // Center date
    ctx.font = `800 ${Math.round(radius * 0.21)}px "Nunito", sans-serif`;
    ctx.fillText(dateStr, 0, 0);

    // Wavy postmark cancellation lines extending to the right
    ctx.beginPath();
    for (let line = -2; line <= 2; line++) {
      const ly = line * (radius * 0.22);
      ctx.moveTo(radius * 0.95, ly);
      for (let w = 0; w < 6; w++) {
        const wx = radius * 0.95 + w * 22;
        ctx.quadraticCurveTo(wx + 5, ly - 5, wx + 11, ly);
        ctx.quadraticCurveTo(wx + 16, ly + 5, wx + 22, ly);
      }
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#8b2525";
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Capture 3D Shanghai Scenic Postcard
   */
  function captureShanghaiPostcard(canvas3d, profile = {}) {
    const cardW = 1200;
    const cardH = 800;
    const canvas = document.createElement("canvas");
    canvas.width = cardW;
    canvas.height = cardH;
    const ctx = canvas.getContext("2d");

    // 1. Vintage ivory/cream textured card base
    const bgGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
    bgGrad.addColorStop(0, "#faf6ed");
    bgGrad.addColorStop(1, "#f2ebd9");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cardW, cardH);

    // Outer vintage card border
    ctx.strokeStyle = "#c8b79b";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, cardW - 40, cardH - 40);
    ctx.strokeStyle = "#e8dec8";
    ctx.lineWidth = 1;
    ctx.strokeRect(25, 25, cardW - 50, cardH - 50);

    // 2. Composite the 3D screenshot
    const photoX = 40;
    const photoY = 70;
    const photoW = cardW - 80;
    const photoH = 590;

    // Golden frame around 3D viewport
    ctx.fillStyle = "#1e1e24";
    ctx.fillRect(photoX - 4, photoY - 4, photoW + 8, photoH + 8);
    ctx.strokeStyle = "#c9ad76";
    ctx.lineWidth = 3;
    ctx.strokeRect(photoX - 2, photoY - 2, photoW + 4, photoH + 4);

    // Render 3D frame maintaining aspect ratio
    ctx.drawImage(canvas3d, photoX, photoY, photoW, photoH);

    // Subtle vignette over 3D image edges
    const vig = ctx.createRadialGradient(
      photoX + photoW / 2, photoY + photoH / 2, photoW * 0.28,
      photoX + photoW / 2, photoY + photoH / 2, photoW * 0.65
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = vig;
    ctx.fillRect(photoX, photoY, photoW, photoH);

    // 3. Top Header Ribbon
    ctx.fillStyle = "#5c432d";
    ctx.font = 'bold 24px "Noto Serif SC", serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("上海纪念明信片 · SHANGHAI HERITAGE MEMORY", 45, 45);

    ctx.font = '600 16px "Nunito", sans-serif';
    ctx.fillStyle = "#8a7561";
    ctx.textAlign = "right";
    ctx.fillText("WORLDMATES · LITTLE LANTERN CAMPUS", cardW - 45, 45);

    // 4. Postal Cancellation & Red Seal
    const today = new Date();
    const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, "0")}.${String(today.getDate()).padStart(2, "0")}`;
    drawPostalCancellation(ctx, cardW - 200, 150, 68, dateStr);
    drawChineseSeal(ctx, cardW - 105, cardH - 120, 68, "上海好运");

    // 5. Bottom Calligraphy Banner & Player Badge
    ctx.fillStyle = "#2c241d";
    ctx.font = 'italic 700 24px "Noto Serif SC", "KaiTi", serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("“千里之行，始于足下。”", 45, cardH - 95);

    ctx.fillStyle = "#73604f";
    ctx.font = '600 16px "Nunito", sans-serif';
    ctx.fillText("A journey of a thousand miles begins with a single step.", 45, cardH - 68);

    // Player Badge on bottom
    const playerName = profile.name || "Explorer";
    const playerLevel = profile.level || 1;
    const playerXp = profile.xp || 0;

    ctx.fillStyle = "#3b2f23";
    ctx.font = 'bold 17px "Nunito", "Noto Sans SC", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(`Learner: ${playerName} · Level ${playerLevel} (✦ ${playerXp} XP)`, cardW - 170, cardH - 72);

    return canvas.toDataURL("image/png");
  }

  /**
   * Generate 9:16 Vertical Daily Fortune Story Card for Social Media
   */
  function generateFortuneStoryCard(fortune, profile = {}) {
    const cardW = 1080;
    const cardH = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = cardW;
    canvas.height = cardH;
    const ctx = canvas.getContext("2d");

    // 1. Regal imperial Chinese lacquer red and midnight plum gradient
    const bg = ctx.createLinearGradient(0, 0, 0, cardH);
    bg.addColorStop(0, "#190914");
    bg.addColorStop(0.3, "#3d0e1e");
    bg.addColorStop(0.7, "#581527");
    bg.addColorStop(1, "#15060f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cardW, cardH);

    // 2. Traditional Golden Double Frame & Corner Meander Accents
    ctx.strokeStyle = "#e6c374";
    ctx.lineWidth = 8;
    ctx.strokeRect(50, 50, cardW - 100, cardH - 100);

    ctx.strokeStyle = "rgba(230, 195, 116, 0.4)";
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 66, cardW - 132, cardH - 132);

    // Decorative corner flourishes
    for (const cx of [75, cardW - 75]) {
      for (const cy of [75, cardH - 75]) {
        ctx.fillStyle = "#e6c374";
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Top Banner
    ctx.fillStyle = "#ffd580";
    ctx.font = '800 32px "Nunito", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "6px";
    ctx.fillText("— WORLDMATES SHANGHAI —", cardW / 2, 140);

    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 54px "Noto Serif SC", serif';
    ctx.fillText("今日好运签 · DAILY FORTUNE", cardW / 2, 230);

    const today = new Date();
    const dateStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日 · 陆家嘴`;
    ctx.fillStyle = "rgba(255, 235, 200, 0.75)";
    ctx.font = '600 28px "Noto Sans SC", sans-serif';
    ctx.fillText(dateStr, cardW / 2, 305);

    // 4. Central Idiom Scroll Box
    const boxY = 380;
    const boxH = 580;
    const boxW = cardW - 200;
    const boxX = 100;

    // Glowing scroll background
    ctx.fillStyle = "rgba(20, 6, 12, 0.75)";
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 24);
    ctx.fill();
    ctx.strokeStyle = "#e6c374";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Idiom in massive Chinese calligraphy characters
    ctx.shadowColor = "#ffb84d";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "#fff5db";
    ctx.font = '900 135px "Noto Serif SC", "SimSun", "KaiTi", serif';
    ctx.fillText(fortune.idiom || "一帆风顺", cardW / 2, boxY + 190);
    ctx.shadowBlur = 0;

    // Pinyin
    ctx.fillStyle = "#fbd38d";
    ctx.font = '700 46px "Nunito", sans-serif';
    ctx.fillText(fortune.pinyin || "yī fān fēng shùn", cardW / 2, boxY + 310);

    // Meaning
    ctx.fillStyle = "#ffffff";
    ctx.font = 'italic 700 36px "Nunito", sans-serif';
    ctx.fillText(`“${fortune.meaning || "Smooth sailing in all endeavors"}”`, cardW / 2, boxY + 410);

    // 5. Wisdom Section
    const wisY = 1030;
    const wisW = cardW - 200;
    const wisX = 100;

    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.beginPath();
    ctx.roundRect(wisX, wisY, wisW, 360, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(230, 195, 116, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffd580";
    ctx.font = '800 34px "Noto Sans SC", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("📖 文化智慧 · Cultural Wisdom", wisX + 45, wisY + 65);

    ctx.fillStyle = "#f5f5f5";
    ctx.font = '500 32px "Noto Sans SC", "Nunito", sans-serif';
    // Word wrap wisdom text
    const words = (fortune.wisdom || "Every great journey begins with confidence and clarity.").split("");
    let line = "";
    let lineY = wisY + 140;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n];
      const metrics = ctx.measureText(testLine);
      if (metrics.width > wisW - 90 && n > 0) {
        ctx.fillText(line, wisX + 45, lineY);
        line = words[n];
        lineY += 50;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, wisX + 45, lineY);

    // 6. Lucky Attributes Badges
    const attrY = 1440;
    const badgeW = (cardW - 240) / 2;

    // Lucky Color
    ctx.fillStyle = "rgba(230, 195, 116, 0.15)";
    ctx.beginPath();
    ctx.roundRect(100, attrY, badgeW, 140, 16);
    ctx.fill();
    ctx.strokeStyle = "#e6c374";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ffd580";
    ctx.font = '700 28px "Noto Sans SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("🎨 幸运颜色 · Lucky Color", 100 + badgeW / 2, attrY + 50);
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 38px "Noto Sans SC", sans-serif';
    ctx.fillText(fortune.luckyColor || "中国红 Crimson Red", 100 + badgeW / 2, attrY + 102);

    // Lucky Number
    ctx.fillStyle = "rgba(230, 195, 116, 0.15)";
    ctx.beginPath();
    ctx.roundRect(100 + badgeW + 40, attrY, badgeW, 140, 16);
    ctx.fill();
    ctx.strokeStyle = "#e6c374";
    ctx.stroke();

    ctx.fillStyle = "#ffd580";
    ctx.font = '700 28px "Noto Sans SC", sans-serif';
    ctx.fillText("🔢 幸运数字 · Lucky Number", 100 + badgeW + 40 + badgeW / 2, attrY + 50);
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 38px "Noto Sans SC", sans-serif';
    ctx.fillText(String(fortune.luckyNumber || "8"), 100 + badgeW + 40 + badgeW / 2, attrY + 102);

    // 7. Traditional Seals & Learner Info
    drawChineseSeal(ctx, cardW - 180, 1720, 110, "前程似锦");
    drawChineseSeal(ctx, 180, 1720, 110, "万事胜意");

    const playerName = profile.name || "Little Learner";
    ctx.fillStyle = "#ffd580";
    ctx.font = 'bold 32px "Nunito", "Noto Sans SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(`🎋 Drawn by ${playerName} · Level ${profile.level || 1}`, cardW / 2, 1690);

    ctx.fillStyle = "rgba(255, 235, 200, 0.65)";
    ctx.font = '500 24px "Nunito", sans-serif';
    ctx.fillText("Play Worldmates Shanghai · Master Chinese through Living 3D Worlds", cardW / 2, 1740);

    return canvas.toDataURL("image/png");
  }

  /**
   * Helper: Open interactive share modal with download, copy, and Web Share
   */
  async function openShareModal(dataUrl, title, filename) {
    // Remove existing modal if any
    const existing = document.getElementById("wm-share-modal");
    if (existing) existing.remove();

    const modal = document.createElement("div");
    modal.id = "wm-share-modal";
    modal.className = "wm-share-modal-overlay";
    modal.innerHTML = `
      <div class="wm-share-modal-dialog">
        <div class="wm-share-modal-header">
          <h3><span>📸</span> ${title}</h3>
          <button type="button" class="wm-share-close-btn" aria-label="Close">✕</button>
        </div>
        <div class="wm-share-preview-container">
          <img src="${dataUrl}" alt="${title}" class="wm-share-preview-img" />
        </div>
        <div class="wm-share-modal-actions">
          <button type="button" class="wm-share-btn is-download" id="wm-share-dl-btn">
            <span>📥</span> 下载图片 · Download
          </button>
          <button type="button" class="wm-share-btn is-copy" id="wm-share-copy-btn">
            <span>📋</span> 复制图片 · Copy
          </button>
          <button type="button" class="wm-share-btn is-share" id="wm-share-native-btn">
            <span>📱</span> 分享 · Share
          </button>
        </div>
        <div class="wm-share-toast" id="wm-share-toast" hidden></div>
      </div>
    `;

    document.body.appendChild(modal);

    function showToast(msg) {
      const toast = modal.querySelector("#wm-share-toast");
      if (!toast) return;
      toast.textContent = msg;
      toast.hidden = false;
      setTimeout(() => { if (toast) toast.hidden = true; }, 2600);
    }

    // Convert dataUrl to Blob
    async function getBlob() {
      const res = await fetch(dataUrl);
      return await res.blob();
    }

    // Close
    modal.querySelector(".wm-share-close-btn").addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.remove();
    });

    // 1. Download
    modal.querySelector("#wm-share-dl-btn").addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast("✅ 图片已下载 · Saved to downloads!");
    });

    // 2. Copy to clipboard
    modal.querySelector("#wm-share-copy-btn").addEventListener("click", async () => {
      try {
        const blob = await getBlob();
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob })
        ]);
        showToast("📋 已复制到剪贴板 · Copied to clipboard!");
      } catch (err) {
        showToast("⚠️ 请使用长按/右键另存图片或点击下载");
      }
    });

    // 3. Web Share API
    modal.querySelector("#wm-share-native-btn").addEventListener("click", async () => {
      try {
        const blob = await getBlob();
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: title,
            text: "Check out my Shanghai journey in Worldmates! 🏮✨"
          });
          showToast("🎉 分享成功 · Shared!");
        } else {
          // Fallback to download
          modal.querySelector("#wm-share-dl-btn").click();
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          modal.querySelector("#wm-share-dl-btn").click();
        }
      }
    });
  }

  return {
    captureShanghaiPostcard,
    generateFortuneStoryCard,
    openShareModal
  };
}
