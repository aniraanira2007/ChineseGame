const LANG_STORAGE_KEY = "worldmates-ui-lang-v1";

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch { /* ignore */ }
  const nav = (navigator.language || "").toLowerCase();
  if (nav.startsWith("vi")) return "vi";
  return "en";
}

let currentLang = detectInitialLang();

const DICT = {
  en: {
    // Nav & Topbar
    navCaption: "YOUR SPACE",
    navHome: "Home",
    navSchool: "Worldmates School",
    navWorld: "Social World",
    navWardrobe: "My Wardrobe",
    navShop: "Fashion Shop",
    navExam: "Exam Center",
    signIn: "Sign In",
    buyChip: "+ Buy",
    topbarGreeting: "Meet. Learn. Share.",
    // Home Hero
    homeEyebrow: "3D SHANGHAI · MANDARIN · FRIENDS · PETS",
    homeTitleHtml: 'Meet the world<br /><span>through</span> <em>你好</em><span class="title-star">✳</span>',
    homeCopy: "Explore 3D Shanghai on an E-Scooter, adopt a Baby Panda, decorate Unit 808, spin Bar DJ beats, design custom shirts, and master real Mandarin.",
    btnEnterWorld: "▶ Enter 3D Shanghai",
    btnDailyQuest: "Daily Chinese Quest →",
    btnMyWardrobe: "👕 My Wardrobe →",
    btnShopCoins: "🛍️ Shop & Coins →",
    btnInstallApp: "📲 Install Phone App",
    btnInviteFriend: "Invite a friend ↗",
    btnStyleFit: "👕 Style Fit",
    btnPlayNow: "▶ Play Now",
    homeSectionEyebrow: "YOUR WORLD, YOUR WAY",
    homeSectionTitle: "Explore, learn, and connect",
    card1Title: "Your first Chinese quest",
    card1Desc: "Learn five useful food words, then practise ordering with Lin at Shanghai Food Street. Your progress and rewards save to your player profile.",
    card1Cta: "Begin today’s quest",
    card2Title: "Worldmates Social World",
    card2Desc: "Explore a school-inspired world, practice languages, and discover Chinese culture and everyday life.",
    card2Cta: "Enter the world",
    card3Title: "Chinese Exam Center",
    card3Desc: "Register for a practice level, try four skills, and keep a printable score record on your player profile.",
    card3Cta: "Open Exam Center",
    // Footer & Legal
    footerTerms: "Terms",
    footerPrivacy: "Privacy",
    footerRefund: "Refund Policy",
    footerSupport: "Support",
    footerBillingSupport: "💬 Billing Support",
    // Fashion Shop & Coin Bank
    shopEyebrow: "WORLDMATES 3D BOUTIQUE · FREE LIVE TRY-ON",
    shopTitleHtml: "Fashion <em>Shop</em> &amp; Coin Bank",
    shopSubHtml: "Top up Coins below, or tap any 3D Avatar, shirt, pants, shoes, or wings card to <b>try it on live in 3D</b>!",
    shopBuyCoinsBtn: "💳 + Buy Coins",
    shopWardrobeBtn: "👕 My Wardrobe",
    shopBackGameBtn: "← Back to Game",
    coinBankTitle: "💰 Top Up Coins Instantly",
    coinBankSubVn: "Pay by <b>🇻🇳 VietQR / MoMo / Bank</b> or <b>💳 Card / PayPal</b> — up to <b>+50% bonus Coins</b>!",
    coinBankSubGlobal: "Pay securely by <b>💳 Debit/Credit Card</b> or <b>PayPal</b> — up to <b>+50% bonus Coins</b>!",
    starterTag: "FIRST-TIME WELCOME DEAL · 60% OFF",
    starterTitle: "VIP Starter Bundle · ◉ 50 Coins + 3D Angel Wings + 3D Star Crown",
    starterDesc: "Worth over $7.50 — instant delivery straight into your Wardrobe & Coin balance!",
    starterClaimed: "✓ VIP Starter Claimed",
    starterCtaVn: "🎁 Get Bundle · 49k đ / $1.99",
    starterCtaGlobal: "🎁 Get Bundle · $1.99",
    fittingRoomTitle: "✨ 3D Fitting Room",
    fittingDragHint: "Drag to spin 360°",
    fittingTapTitle: "✨ Tap any item to try it on!",
    fittingTapDesc: "Click any shirt, pants, shoes, avatar, or wings card — it fits right onto your 3D avatar automatically.",
    catalogTitle: "Browse & Try On Live",
    catAll: "All Styles",
    catAvatar: "3D Avatars",
    catTop: "Shirts & Tops",
    catBottom: "Pants & Skirts",
    catShoes: "Shoes",
    catHeadwear: "Headwear",
    catBackGear: "Back Gear",
    btnWearNow: "✨ Wear Now",
    btnWearingNow: "✓ Wearing Now",
    btnBuyCoinsItem: "◉ Buy · {n} Coins",
    // Not Enough Coins Modal
    upsellTitleShortfall: "Not Enough Coins? Top Up Instantly!",
    upsellTitleGeneral: "💰 Get More Worldmates Coins",
    upsellNeedMore: "Need ◉ {n} more Coins",
    upsellForItem: " for {item}",
    upsellCostNote: "Item costs ◉ {n} Coins · Instant delivery right after checkout!",
    upsellHaveChip: "You have: ◉ {n}",
    upsellBalanceChip: "Balance: ◉ {n} Coins",
    upsellBestMatch: "★ BEST MATCH FOR THIS ITEM",
    upsellGoShop: "🛍️ Go to Coin & Fashion Shop →",
    upsellLater: "Maybe Later",
    upsellTip: "Tip: You can also earn free Coins by completing Chinese lessons, Daily Chest & Boba Rush!",
    // Quick Auth
    authWelcomeTitle: "Welcome to Worldmates!",
    authWelcomeSub: "Sign in 1 time before playing so your Coins, 3D avatars, and purchases save permanently — no need to type info again later!",
    authTabSignIn: "Sign In",
    authTabSignUp: "Create Account",
    authEmail: "Email",
    authPassword: "Password (8+ characters)",
    authSubmitLogin: "Sign In Once & Continue →",
    authSubmitSignup: "Create Account & Continue →",
    authGuest: "Play as Guest for now →",
    authPerk1: "✓ Stay signed in automatically",
    authPerk2: "✓ 1-tap Coin purchases",
    authPerk3: "✓ Cloud save across devices",
    // Checkout Sheet
    paySheetKicker: "🔒 WORLDMATES SECURE CHECKOUT",
    paySheetTotal: "Total",
    paySheetSubVn: "Scan <b>VietQR / MoMo / Bank</b> (no Visa needed) or pay by <b>Card / PayPal</b> — instant Coins!",
    paySheetSubGlobal: "Pay by <b>Debit/Credit Card</b> (no PayPal account needed) or <b>PayPal</b> — instant delivery!",
    paySheetCancel: "Cancel",
    vietQrPulse: "⏳ Scan with any VN Bank app, MoMo or ZaloPay — Coins arrive in ~3 seconds!",
    vietQrStore: "Store",
    vietQrAmount: "Amount",
    vietQrOrderId: "Order ID",
    vietQrCopy: "Copy",
    vietQrCopied: "✓ Copied",
    // Legal Modal
    legalTitle: "Help, Policies & Billing Support",
    legalTabSupport: "💬 Support & Help",
    legalTabRefund: "💳 Refund Policy",
    legalTabTerms: "📜 Terms",
    legalTabPrivacy: "🔒 Privacy",
    // Club & Trust Footer
    trustCheckout: "🔒 Protected Checkout · Instant Digital Delivery",
  },
  vi: {
    // Nav & Topbar
    navCaption: "KHÔNG GIAN CỦA BẠN",
    navHome: "Trang chủ",
    navSchool: "Học Tiếng Trung",
    navWorld: "Thế giới 3D",
    navWardrobe: "Tủ đồ của tôi",
    navShop: "Cửa hàng & Xu",
    navExam: "Thi Chứng Chỉ",
    signIn: "Đăng nhập",
    buyChip: "+ Nạp",
    topbarGreeting: "Kết bạn. Học vui. Khám phá.",
    // Home Hero
    homeEyebrow: "THƯỢNG HẢI 3D · TIẾNG TRUNG · BẠN BÈ · THÚ CƯNG",
    homeTitleHtml: 'Kết nối thế giới<br /><span>qua tiếng Trung</span> <em>你好</em><span class="title-star">✳</span>',
    homeCopy: "Lái xe điện khám phá Thượng Hải 3D, nuôi Gấu Trúc nhỏ, trang trí căn hộ 808, nghe nhạc Bar DJ, tự thiết kế áo và luyện nói tiếng Trung thật tự nhiên.",
    btnEnterWorld: "▶ Vào Thượng Hải 3D",
    btnDailyQuest: "Nhiệm vụ hằng ngày →",
    btnMyWardrobe: "👕 Tủ đồ của tôi →",
    btnShopCoins: "🛍️ Cửa hàng & Nạp Xu →",
    btnInstallApp: "📲 Cài App Điện Thoại",
    btnInviteFriend: "Mời bạn bè ↗",
    btnStyleFit: "👕 Phối đồ",
    btnPlayNow: "▶ Chơi ngay",
    homeSectionEyebrow: "THẾ GIỚI CỦA RIÊNG BẠN",
    homeSectionTitle: "Khám phá, học tập & kết nối",
    card1Title: "Nhiệm vụ tiếng Trung đầu tiên",
    card1Desc: "Học 5 từ vựng món ăn quen thuộc, sau đó thực hành gọi món cùng Lin tại Phố Ẩm Thực Thượng Hải. Tiến độ & phần thưởng tự động lưu.",
    card1Cta: "Bắt đầu nhiệm vụ hôm nay",
    card2Title: "Thế giới 3D Worldmates",
    card2Desc: "Khám phá khuôn viên Thượng Hải 3D, luyện nói tiếng Trung với NPC và trải nghiệm văn hóa đời sống hằng ngày.",
    card2Cta: "Vào thế giới 3D",
    card3Title: "Trung tâm Thi Chứng Chỉ HSK",
    card3Desc: "Luyện đủ 4 kỹ năng Nghe · Đọc · Viết · Nói từ A1 đến C2 và nhận chứng chỉ có mã QR xác thực.",
    card3Cta: "Mở Trung tâm Thi",
    // Footer & Legal
    footerTerms: "Điều khoản",
    footerPrivacy: "Bảo mật",
    footerRefund: "Chính sách hoàn tiền",
    footerSupport: "Hỗ trợ",
    footerBillingSupport: "💬 Hỗ trợ Thanh toán",
    // Fashion Shop & Coin Bank
    shopEyebrow: "CỬA HÀNG THỜI TRANG 3D · THỬ ĐỒ MIỄN PHÍ",
    shopTitleHtml: "Cửa hàng <em>Thời trang</em> &amp; Nạp Xu",
    shopSubHtml: "Nạp Xu nhanh bằng VietQR / Thẻ bên dưới, hoặc bấm vào bất kỳ nhân vật 3D, áo, quần, giày, cánh nào để <b>mặc thử trực tiếp 3D</b>!",
    shopBuyCoinsBtn: "💳 + Nạp Xu",
    shopWardrobeBtn: "👕 Tủ đồ của tôi",
    shopBackGameBtn: "← Quay lại Game",
    coinBankTitle: "💰 Nạp Xu Siêu Nhanh",
    coinBankSubVn: "Hỗ trợ <b>🇻🇳 VietQR / MoMo / Ngân hàng VN</b> (không cần Visa!) hoặc <b>💳 Thẻ / PayPal</b> — tặng thêm tới <b>+50% Xu</b>!",
    coinBankSubGlobal: "Thanh toán an toàn qua <b>💳 Thẻ Visa/Mastercard</b> hoặc <b>PayPal</b> — tặng thêm tới <b>+50% Xu</b>!",
    starterTag: "ƯU ĐÃI TÂN THỦ · GIẢM 60%",
    starterTitle: "Gói Tân Thủ VIP · ◉ 50 Xu + Cánh Thiên Thần 3D + Vương Miện 3D",
    starterDesc: "Trị giá hơn 185.000đ — nhận ngay vào Tủ đồ & số dư Xu sau 3 giây!",
    starterClaimed: "✓ Đã nhận Gói Tân Thủ",
    starterCtaVn: "🎁 Mua Gói · 49k đ / $1.99",
    starterCtaGlobal: "🎁 Mua Gói · $1.99",
    fittingRoomTitle: "✨ Phòng Thử Đồ 3D",
    fittingDragHint: "Kéo để xoay 360°",
    fittingTapTitle: "✨ Bấm vào bất kỳ món đồ nào để thử!",
    fittingTapDesc: "Chạm vào áo, quần, giày, nhân vật 3D hay cánh — đồ sẽ tự động mặc lên nhân vật 3D của bạn.",
    catalogTitle: "Xem & Thử Đồ Trực Tiếp",
    catAll: "Tất cả",
    catAvatar: "Nhân vật 3D",
    catTop: "Áo",
    catBottom: "Quần & Váy",
    catShoes: "Giày",
    catHeadwear: "Mũ & Kính",
    catBackGear: "Cánh & Balo",
    btnWearNow: "✨ Mặc ngay",
    btnWearingNow: "✓ Đang mặc",
    btnBuyCoinsItem: "◉ Mua · {n} Xu",
    // Not Enough Coins Modal
    upsellTitleShortfall: "Chưa Đủ Xu? Nạp Ngay Chỉ 3 Giây!",
    upsellTitleGeneral: "💰 Nạp Thêm Xu Worldmates",
    upsellNeedMore: "Cần thêm ◉ {n} Xu",
    upsellForItem: " cho {item}",
    upsellCostNote: "Giá vật phẩm: ◉ {n} Xu · Quét VietQR / Thẻ nhận Xu ngay lập tức!",
    upsellHaveChip: "Bạn đang có: ◉ {n} Xu",
    upsellBalanceChip: "Số dư: ◉ {n} Xu",
    upsellBestMatch: "★ GÓI PHÙ HỢP NHẤT",
    upsellGoShop: "🛍️ Mở Trang Nạp Xu & Thời Trang →",
    upsellLater: "Để sau",
    upsellTip: "Mẹo: Bạn cũng có thể kiếm Xu miễn phí qua bài học tiếng Trung, Quà hằng ngày & game Trà Sữa!",
    // Quick Auth
    authWelcomeTitle: "Chào mừng đến Worldmates!",
    authWelcomeSub: "Đăng nhập 1 lần trước khi chơi để Xu, nhân vật 3D & vật phẩm đã mua luôn được lưu vĩnh viễn — không cần nhập lại nhiều lần!",
    authTabSignIn: "Đăng nhập",
    authTabSignUp: "Tạo tài khoản",
    authEmail: "Email",
    authPassword: "Mật khẩu (ít nhất 8 ký tự)",
    authSubmitLogin: "Đăng nhập 1 lần & Chơi →",
    authSubmitSignup: "Tạo tài khoản & Chơi →",
    authGuest: "Chơi thử với tư cách Khách →",
    authPerk1: "✓ Tự động giữ đăng nhập",
    authPerk2: "✓ Nạp Xu nhanh 1 chạm",
    authPerk3: "✓ Lưu đồng bộ mọi thiết bị",
    // Checkout Sheet
    paySheetKicker: "🔒 THANH TOÁN AN TOÀN WORLDMATES",
    paySheetTotal: "Tổng thanh toán",
    paySheetSubVn: "Quét <b>VietQR / MoMo / Ngân hàng VN</b> (không cần thẻ Visa) hoặc <b>Thẻ / PayPal</b> — nhận Xu sau 3 giây!",
    paySheetSubGlobal: "Thanh toán bằng <b>Thẻ Visa/Mastercard</b> hoặc <b>PayPal</b> — nhận Xu ngay lập tức!",
    paySheetCancel: "Đóng",
    vietQrPulse: "⏳ Quét bằng app Ngân hàng, MoMo hoặc ZaloPay — Xu tự động cộng sau ~3 giây!",
    vietQrStore: "Cửa hàng",
    vietQrAmount: "Số tiền",
    vietQrOrderId: "Mã đơn (Nội dung CK)",
    vietQrCopy: "Sao chép",
    vietQrCopied: "✓ Đã chép",
    // Legal Modal
    legalTitle: "Trợ giúp, Chính sách & Hỗ trợ Thanh toán",
    legalTabSupport: "💬 Gửi Hỗ trợ",
    legalTabRefund: "💳 Hoàn tiền",
    legalTabTerms: "📜 Điều khoản",
    legalTabPrivacy: "🔒 Bảo mật",
    // Club & Trust Footer
    trustCheckout: "🔒 Thanh toán Bảo mật · Giao vật phẩm tự động sau 3 giây",
  },
};

export function getUiLang() {
  return currentLang;
}

export function setUiLang(lang) {
  const next = lang === "vi" ? "vi" : "en";
  if (next === currentLang) {
    applyDomTranslations();
    return;
  }
  currentLang = next;
  try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* ignore */ }
  document.documentElement.lang = next === "vi" ? "vi" : "en";
  applyDomTranslations();
  window.dispatchEvent(new CustomEvent("worldmates:lang-change", { detail: { lang: next } }));
}

export function toggleUiLang() {
  setUiLang(currentLang === "vi" ? "en" : "vi");
}

export function t(key, vars = null) {
  const table = DICT[currentLang] || DICT.en;
  let str = table[key] ?? DICT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v ?? ""));
    }
  }
  return str;
}

export function applyDomTranslations() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-html]").forEach(el => {
    const key = el.dataset.i18nHtml;
    if (key) el.innerHTML = t(key);
  });
  document.querySelectorAll("[data-lang-toggle]").forEach(btn => {
    btn.textContent = currentLang === "vi" ? "🇻🇳 VI" : "🇬🇧 EN";
    btn.title = currentLang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt";
  });
}

export function mountLanguageSwitcher() {
  document.documentElement.lang = currentLang === "vi" ? "vi" : "en";
  document.addEventListener("click", event => {
    if (event.target.closest("[data-lang-toggle]")) {
      toggleUiLang();
    }
  });
  applyDomTranslations();
}
