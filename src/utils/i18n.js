const LANG_STORAGE_KEY = "worldmates-ui-lang-v1";

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "vi" || saved === "en" || saved === "zh") return saved;
  } catch { /* ignore */ }
  const nav = (navigator.language || "").toLowerCase();
  if (nav.startsWith("vi")) return "vi";
  if (nav.startsWith("zh")) return "zh";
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
  zh: {
    // Nav & Topbar
    navCaption: "我的空间",
    navHome: "首页",
    navSchool: "中文学院",
    navWorld: "3D上海世界",
    navWardrobe: "我的衣橱",
    navShop: "时尚商店与充值",
    navExam: "HSK考试中心",
    signIn: "登录",
    buyChip: "+ 充值",
    topbarGreeting: "交友 · 学中文 · 探索世界",
    // Home Hero
    homeEyebrow: "3D 上海 · 学中文 · 结交朋友 · 3D 萌宠",
    homeTitleHtml: '用中文连接世界<br /><span>从一句</span> <em>你好</em> <span>开始</span><span class="title-star">✳</span>',
    homeCopy: "骑电动滑板车逛3D上海外滩，领养3D熊猫宝宝，装修808公寓，在霓虹酒吧打碟，DIY专属T恤，在真实场景中轻松掌握中文。",
    btnEnterWorld: "▶ 进入3D上海",
    btnDailyQuest: "每日中文任务 →",
    btnMyWardrobe: "👕 我的衣橱 →",
    btnShopCoins: "🛍️ 商店与金币 →",
    btnInstallApp: "📲 安装手机版",
    btnInviteFriend: "邀请好友一起玩 ↗",
    btnStyleFit: "👕 穿搭造型",
    btnPlayNow: "▶ 立即开始",
    homeSectionEyebrow: "属于你的3D学习世界",
    homeSectionTitle: "探索、学习与结交朋友",
    card1Title: "你的第一个中文美食任务",
    card1Desc: "学习5个实用美食词汇，在上海美食街与小林一起练习点餐，学习进度与金币奖励自动保存。",
    card1Cta: "开始今日任务",
    card2Title: "Worldmates 3D 社交世界",
    card2Desc: "漫步3D上海外滩、陆家嘴天桥与校园，与AI居民语音对话，沉浸体验中国日常生活与文化。",
    card2Cta: "进入3D世界",
    card3Title: "HSK 中文考试中心",
    card3Desc: "覆盖 A1–C2 听说读写四项实战练习与模拟考，通关即可获得带防伪二维码的官方成绩证书。",
    card3Cta: "进入考试中心",
    // Footer & Legal
    footerTerms: "服务条款",
    footerPrivacy: "隐私政策",
    footerRefund: "退款政策",
    footerSupport: "客服支持",
    footerBillingSupport: "💬 支付客服",
    // Fashion Shop & Coin Bank
    shopEyebrow: "3D 时尚精品店 · 免费实时试穿",
    shopTitleHtml: "时尚<em>商店</em>与金币银行",
    shopSubHtml: "在下方快速充值金币，或点击任意 3D 角色、上衣、裤子、鞋子和翅膀卡片即可<b>免费3D实时试穿</b>！",
    shopBuyCoinsBtn: "💳 + 充值金币",
    shopWardrobeBtn: "👕 我的衣橱",
    shopBackGameBtn: "← 返回游戏",
    coinBankTitle: "💰 极速充值金币",
    coinBankSubVn: "支持 <b>🇻🇳 VietQR / MoMo / 银行扫码</b> 或 <b>💳 银行卡 / PayPal</b> — 最高额外赠送 <b>+50% 金币</b>！",
    coinBankSubGlobal: "支持 <b>💳 Visa / Mastercard 银行卡</b> 或 <b>PayPal</b> 安全支付 — 最高额外赠送 <b>+50% 金币</b>！",
    starterTag: "新手限时特惠 · 4折立省60%",
    starterTitle: "VIP 新手豪华礼包 · ◉ 50 金币 + 3D 发光天使翅膀 + 3D 黄金星冠",
    starterDesc: "原价超 $7.50 — 支付后秒到账，自动解锁衣橱与金币余额！",
    starterClaimed: "✓ 已领取新手豪华礼包",
    starterCtaVn: "🎁 立即抢购 · 49k đ / $1.99",
    starterCtaGlobal: "🎁 立即抢购 · $1.99",
    fittingRoomTitle: "✨ 3D 试衣镜",
    fittingDragHint: "拖动 360° 旋转查看",
    fittingTapTitle: "✨ 点击任意服饰即可实时试穿！",
    fittingTapDesc: "点击上衣、裤子、鞋子、3D角色或翅膀卡片，立即穿在你的3D角色身上查看效果。",
    catalogTitle: "浏览并实时3D试穿",
    catAll: "全部款式",
    catAvatar: "3D 角色",
    catTop: "上衣",
    catBottom: "裤装与裙子",
    catShoes: "鞋子",
    catHeadwear: "头饰与眼镜",
    catBackGear: "翅膀与背饰",
    btnWearNow: "✨ 立即穿戴",
    btnWearingNow: "✓ 正在穿戴",
    btnBuyCoinsItem: "◉ 购买 · {n} 金币",
    // Not Enough Coins Modal
    upsellTitleShortfall: "金币不足？立即极速充值！",
    upsellTitleGeneral: "💰 获取更多 Worldmates 金币",
    upsellNeedMore: "还差 ◉ {n} 金币",
    upsellForItem: " 即可解锁 {item}",
    upsellCostNote: "物品价格：◉ {n} 金币 · 支付完成后秒到账！",
    upsellHaveChip: "当前余额：◉ {n} 金币",
    upsellBalanceChip: "当前余额：◉ {n} 金币",
    upsellBestMatch: "★ 最适合当前物品",
    upsellGoShop: "🛍️ 前往金币与时尚商店 →",
    upsellLater: "稍后再说",
    upsellTip: "小贴士：完成中文课程、每日宝箱和珍珠奶茶小游戏也可免费赚取金币！",
    // Quick Auth
    authWelcomeTitle: "欢迎来到 Worldmates！",
    authWelcomeSub: "开始前只需登录 1 次，系统将自动保持登录状态，永久保存你的金币、3D穿搭与购买记录！",
    authTabSignIn: "登录账号",
    authTabSignUp: "注册新账号",
    authEmail: "电子邮箱",
    authPassword: "密码（至少 8 位）",
    authSubmitLogin: "登录一次并继续 →",
    authSubmitSignup: "创建账号并继续 →",
    authGuest: "先以游客身份试玩 →",
    authPerk1: "✓ 自动保持登录状态",
    authPerk2: "✓ 一键快捷充值金币",
    authPerk3: "✓ 跨设备云端同步存档",
    // Checkout Sheet
    paySheetKicker: "🔒 WORLDMATES 安全收银台",
    paySheetTotal: "应付金额",
    paySheetSubVn: "支持 <b>VietQR / MoMo 扫码</b> 或 <b>银行卡 / PayPal</b> — 秒到账！",
    paySheetSubGlobal: "支持 <b>Visa / Mastercard 银行卡</b>（无需 PayPal 账号）或 <b>PayPal</b> 支付 — 秒到账！",
    paySheetCancel: "取消",
    vietQrPulse: "⏳ 请使用银行 App / MoMo / ZaloPay 扫码支付 — 约 3 秒自动到账！",
    vietQrStore: "官方商店",
    vietQrAmount: "金额",
    vietQrOrderId: "订单号（转账备注）",
    vietQrCopy: "复制",
    vietQrCopied: "✓ 已复制",
    // Legal Modal
    legalTitle: "帮助中心、政策与支付支持",
    legalTabSupport: "💬 联系客服",
    legalTabRefund: "💳 退款政策",
    legalTabTerms: "📜 服务条款",
    legalTabPrivacy: "🔒 隐私政策",
    // Club & Trust Footer
    trustCheckout: "🔒 安全加密支付 · 支付成功后自动极速到账",
  },
};

export function getUiLang() {
  return currentLang;
}

export function setUiLang(lang) {
  const next = lang === "vi" || lang === "zh" ? lang : "en";
  if (next === currentLang) {
    applyDomTranslations();
    return;
  }
  currentLang = next;
  try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* ignore */ }
  document.documentElement.lang = next === "zh" ? "zh-CN" : next;
  applyDomTranslations();
  window.dispatchEvent(new CustomEvent("worldmates:lang-change", { detail: { lang: next } }));
}

export function toggleUiLang() {
  const order = ["en", "vi", "zh"];
  const next = order[(order.indexOf(currentLang) + 1) % order.length];
  setUiLang(next);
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
    btn.textContent = currentLang === "vi" ? "🇻🇳 VI" : currentLang === "zh" ? "🇨🇳 中文" : "🇬🇧 EN";
    btn.title = currentLang === "vi"
      ? "Chuyển sang 中文 (Chinese)"
      : currentLang === "zh"
        ? "Switch to English"
        : "Chuyển sang Tiếng Việt / 中文";
  });
}

export function mountLanguageSwitcher() {
  document.documentElement.lang = currentLang === "zh" ? "zh-CN" : currentLang;
  document.addEventListener("click", event => {
    if (event.target.closest("[data-lang-toggle]")) {
      toggleUiLang();
    }
  });
  applyDomTranslations();
}
