// Global floating toast alert & instant button feedback helper for Worldmates

let styleInjected = false;
let toastTimer = null;

function ensureToastStyle() {
  if (styleInjected || typeof document === "undefined") return;
  styleInjected = true;
  const style = document.createElement("style");
  style.id = "worldmates-toast-style";
  style.textContent = `
    .wm-toast-host {
      position: fixed;
      top: 18px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 99999;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      width: min(92vw, 460px);
    }
    .wm-toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 11px 18px;
      border-radius: 14px;
      font-family: 'DM Sans', 'Nunito', system-ui, sans-serif;
      font-size: 13px;
      font-weight: 700;
      line-height: 1.35;
      color: #ffffff;
      background: #1e293b;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(255, 255, 255, 0.14);
      animation: wmToastIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      max-width: 100%;
    }
    .wm-toast.is-success {
      background: linear-gradient(135deg, #15803d, #16a34a);
      box-shadow: 0 12px 30px rgba(22, 163, 74, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.2);
    }
    .wm-toast.is-warning {
      background: linear-gradient(135deg, #b45309, #d97706);
      box-shadow: 0 12px 30px rgba(217, 119, 6, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.2);
    }
    .wm-toast.is-error {
      background: linear-gradient(135deg, #b91c1c, #dc2626);
      box-shadow: 0 12px 30px rgba(220, 38, 38, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.2);
    }
    .wm-toast.is-info {
      background: linear-gradient(135deg, #1d4ed8, #2563eb);
      box-shadow: 0 12px 30px rgba(37, 99, 235, 0.32), 0 0 0 1px rgba(255, 255, 255, 0.18);
    }
    .wm-toast.is-leaving {
      opacity: 0;
      transform: translateY(-8px) scale(0.96);
      transition: opacity 0.22s ease, transform 0.22s ease;
    }
    .wm-btn-saved {
      background: linear-gradient(135deg, #15803d, #22c55e) !important;
      color: #ffffff !important;
      transform: scale(1.02);
      transition: transform 0.15s ease, background 0.15s ease;
    }
    @keyframes wmToastIn {
      from { opacity: 0; transform: translateY(-12px) scale(0.95); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
  `;
  document.head.appendChild(style);
}

function getToastHost() {
  ensureToastStyle();
  const mountParent = document.fullscreenElement || document.body;
  let host = mountParent.querySelector(":scope > .wm-toast-host");
  if (!host) {
    // Move existing host if fullscreen toggled
    const existing = document.querySelector(".wm-toast-host");
    if (existing) {
      mountParent.appendChild(existing);
      return existing;
    }
    host = document.createElement("div");
    host.className = "wm-toast-host";
    host.setAttribute("role", "status");
    host.setAttribute("aria-live", "polite");
    mountParent.appendChild(host);
  }
  return host;
}

export function showToast(message, type = "info", durationMs = 2800) {
  if (!message || typeof document === "undefined") return;
  const host = getToastHost();
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  host.innerHTML = "";
  const toast = document.createElement("div");
  toast.className = `wm-toast is-${type}`;
  toast.textContent = String(message);
  toast.addEventListener("click", () => {
    toast.classList.add("is-leaving");
    setTimeout(() => toast.remove(), 220);
  });
  host.appendChild(toast);

  toastTimer = setTimeout(() => {
    toast.classList.add("is-leaving");
    setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 240);
  }, durationMs);
}

export function flashButton(button, tempLabel = "✓ Saved!", durationMs = 1700) {
  if (!button) return;
  if (!button.dataset.origLabel) button.dataset.origLabel = button.textContent;
  button.textContent = tempLabel;
  button.classList.add("wm-btn-saved");
  if (button._flashTimer) clearTimeout(button._flashTimer);
  button._flashTimer = setTimeout(() => {
    button.textContent = button.dataset.origLabel || button.textContent;
    button.classList.remove("wm-btn-saved");
  }, durationMs);
}

if (typeof window !== "undefined") {
  window.showWorldmatesToast = showToast;
}
