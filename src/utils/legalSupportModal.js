import { supabaseClient } from "../supabaseClient.js";
import { showToast } from "./toast.js";
import { t } from "./i18n.js";

const getLegalTabs = () => [
  { id: "support", label: t("legalTabSupport") },
  { id: "refund",  label: t("legalTabRefund") },
  { id: "terms",   label: t("legalTabTerms") },
  { id: "privacy", label: t("legalTabPrivacy") },
];

let legalModalEl = null;
let activeTab = "support";

function ensureLegalModal() {
  if (legalModalEl) return legalModalEl;
  legalModalEl = document.createElement("div");
  legalModalEl.id = "wm-legal-modal";
  legalModalEl.className = "wm-coin-upsell-backdrop";
  legalModalEl.style.zIndex = "10090";
  legalModalEl.hidden = true;
  legalModalEl.addEventListener("click", e => {
    if (e.target === legalModalEl || e.target.closest("[data-legal-close]")) {
      legalModalEl.hidden = true;
      return;
    }
    const tab = e.target.closest("[data-legal-tab]");
    if (tab) {
      activeTab = tab.dataset.legalTab;
      renderLegalModal();
    }
  });
  window.addEventListener("keydown", e => {
    if (e.key === "Escape" && legalModalEl && !legalModalEl.hidden) legalModalEl.hidden = true;
  });
  document.body.appendChild(legalModalEl);
  return legalModalEl;
}

function renderLegalBody() {
  if (activeTab === "refund") {
    return `
      <div class="wm-legal-body">
        <h3>Worldmates Digital Purchases &amp; Refund Policy</h3>
        <p>All Coins, 3D avatar bundles, outfits, exams, and Worldmates Club passes are delivered digitally and instantly once payment is confirmed via PayPal, Card, or VietQR.</p>
        <ul>
          <li><b>Missing or delayed delivery?</b> If Coins or an unlock did not appear within 5 minutes of payment, please submit your Order ID in the <b>Support &amp; Help</b> tab — we resolve delivery issues within 24 hours.</li>
          <li><b>Duplicate or accidental charges:</b> Duplicate payments or technical billing errors are eligible for a full refund within <b>7 days</b> of purchase.</li>
          <li><b>Consumed items:</b> Digital Coins that have already been spent on in-game items are generally non-refundable unless required by applicable consumer law.</li>
          <li><b>Please contact us first</b> before opening a payment dispute so we can credit or refund your order right away.</li>
        </ul>
      </div>`;
  }
  if (activeTab === "terms") {
    return `
      <div class="wm-legal-body">
        <h3>Terms of Service</h3>
        <p>Welcome to <b>Worldmates</b>, an interactive 3D Mandarin language learning &amp; social world.</p>
        <ul>
          <li><b>Accounts:</b> You are responsible for keeping your login credentials safe. One account per player; do not impersonate others or abuse chat/voice.</li>
          <li><b>Virtual Items &amp; Coins:</b> Worldmates Coins and 3D cosmetic items are virtual in-game items with no cash value and cannot be resold or exchanged for real money outside Worldmates.</li>
          <li><b>Community Safety:</b> Respectful behavior is required in 3D Shanghai plaza chat, voice, and DMs. Accounts violating community safety may be restricted.</li>
          <li><b>Updates:</b> We continuously improve Worldmates and may update pricing, catalog items, or features over time without revoking previously purchased unlocks.</li>
        </ul>
      </div>`;
  }
  if (activeTab === "privacy") {
    return `
      <div class="wm-legal-body">
        <h3>Privacy Policy</h3>
        <p>Your privacy matters. Worldmates collects only what is needed to run your account, cloud saves, and optional purchases:</p>
        <ul>
          <li><b>Private Email:</b> Your sign-in email is kept strictly private and is never shown to other players.</li>
          <li><b>Payment Security:</b> Worldmates never sees or stores your credit card number or banking password. Payments are processed directly by <b>PayPal</b> or <b>VietQR / SePay</b>.</li>
          <li><b>Public Student Card:</b> Only the display name, avatar, and optional study interests you choose to share appear in the directory or 3D plaza.</li>
          <li><b>Data Deletion:</b> You may request account or data deletion anytime through the <b>Support &amp; Help</b> tab.</li>
        </ul>
      </div>`;
  }

  return `
    <form class="wm-qauth-form" id="wm-support-form" novalidate>
      <p style="margin:0 0 4px;font-size:12.5px;color:#475569;line-height:1.5">
        Need help with a Coin purchase, VietQR order, refund, or account issue? Send a ticket directly to the Worldmates team — include your <b>Order ID</b> if you have one!
      </p>
      <label class="wm-qauth-field">
        <span>Your Email (so we can reply)</span>
        <input id="wm-sup-email" type="email" autocomplete="email" placeholder="you@example.com" required />
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <label class="wm-qauth-field">
          <span>Topic</span>
          <select id="wm-sup-cat" style="padding:10px 11px;border-radius:11px;border:1.5px solid #cbd5e1;background:#f8fafc;font:600 13px 'DM Sans',sans-serif;color:#0f172a">
            <option value="payment">Payment / Missing Coins</option>
            <option value="refund">Refund Request</option>
            <option value="account">Account / Login</option>
            <option value="bug">Bug Report</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label class="wm-qauth-field">
          <span>Order ID (optional)</span>
          <input id="wm-sup-order" type="text" maxlength="80" placeholder="e.g. WM8K4P2N7X" />
        </label>
      </div>
      <label class="wm-qauth-field">
        <span>Message</span>
        <textarea id="wm-sup-msg" rows="3" maxlength="1200" placeholder="Tell us how we can help…" style="padding:10px 12px;border-radius:11px;border:1.5px solid #cbd5e1;background:#f8fafc;font:500 13px 'DM Sans',sans-serif;color:#0f172a;resize:vertical" required></textarea>
      </label>
      <p class="wm-qauth-status" id="wm-sup-status" hidden role="status"></p>
      <button type="submit" class="wm-qauth-submit" id="wm-sup-submit">Send Support Ticket →</button>
    </form>`;
}

function renderLegalModal() {
  const el = ensureLegalModal();
  const tabsHtml = getLegalTabs().map(tab =>
    `<button type="button" class="wm-pay-tab ${activeTab === tab.id ? "is-active" : ""}" data-legal-tab="${tab.id}">${tab.label}</button>`
  ).join("");

  el.innerHTML = `
    <section class="wm-coin-upsell-card" style="max-width:560px" role="dialog" aria-modal="true" aria-labelledby="wm-legal-title">
      <button type="button" class="wm-coin-upsell-close" data-legal-close aria-label="Close">×</button>
      <p class="wm-coin-upsell-kicker">WORLDMATES TRUST &amp; SUPPORT</p>
      <h2 id="wm-legal-title">${t("legalTitle")}</h2>
      <div class="wm-pay-tabs" style="grid-template-columns:repeat(4,minmax(0,1fr))" role="tablist">${tabsHtml}</div>
      ${renderLegalBody()}
      <div class="wm-coin-upsell-footer" style="margin-top:14px">
        <span style="font-size:11px;color:#64748b">${t("trustCheckout")}</span>
        <button type="button" class="wm-coin-upsell-cancel-btn" data-legal-close>${t("paySheetCancel")}</button>
      </div>
    </section>`;

  const form = el.querySelector("#wm-support-form");
  if (form) {
    supabaseClient?.auth.getSession().then(({ data }) => {
      const emailEl = el.querySelector("#wm-sup-email");
      if (emailEl && !emailEl.value && data?.session?.user?.email) {
        emailEl.value = data.session.user.email;
      }
    }).catch(() => {});

    form.addEventListener("submit", async e => {
      e.preventDefault();
      const email = el.querySelector("#wm-sup-email")?.value.trim() || "";
      const category = el.querySelector("#wm-sup-cat")?.value || "payment";
      const orderCode = el.querySelector("#wm-sup-order")?.value.trim() || null;
      const message = el.querySelector("#wm-sup-msg")?.value.trim() || "";
      const statusEl = el.querySelector("#wm-sup-status");
      const submitBtn = el.querySelector("#wm-sup-submit");

      const setMsg = (txt, kind = "") => {
        if (!statusEl) return;
        statusEl.hidden = !txt;
        statusEl.className = `wm-qauth-status ${kind ? `is-${kind}` : ""}`;
        statusEl.textContent = txt;
      };

      if (!email || !email.includes("@") || message.length < 5) {
        setMsg("Please enter a valid email and describe your question (at least 5 characters).", "error");
        return;
      }
      if (!supabaseClient) {
        setMsg("Support service is offline right now. Please try again shortly.", "error");
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
      try {
        const { data: sess } = await supabaseClient.auth.getSession();
        const { error } = await supabaseClient.from("support_tickets").insert({
          user_id: sess?.session?.user?.id || null,
          contact_email: email,
          category,
          order_code: orderCode,
          message,
        });
        if (error) throw error;
        setMsg("✓ Ticket received! We'll reply to your email within 24 hours.", "success");
        showToast("✓ Support ticket sent! We'll reply soon.", "success", 3600);
        form.reset();
      } catch (err) {
        setMsg(err?.message || "Could not send ticket. Please try again.", "error");
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Support Ticket →";
      }
    });
  }
}

export function openLegalModal(tab = "support") {
  activeTab = tab;
  const el = ensureLegalModal();
  renderLegalModal();
  el.hidden = false;
}

export function mountLegalLinks() {
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-open-legal]");
    if (!trigger) return;
    event.preventDefault();
    openLegalModal(trigger.dataset.openLegal || "support");
  });
}
