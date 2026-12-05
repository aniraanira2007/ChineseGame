// ============================================================================
// WORLDMATES CHINESE ACADEMY — DEEP GUIDED 4-SKILL PRACTICE (A1 → C2)
// • 17 deep practice exercises per level (5 Listening · 5 Reading · 4 Speaking
//   · 3 Writing tasks + Hanzi brushstroke trace) = 102 guided exercises!
// • Official CEFR Workplace "Can-Do" Competency Statements printed on Diplomas
//   and Employer Verification Pages for CV / LinkedIn credibility.
// ============================================================================

export const LEVEL_CAN_DO = {
  A1: "Can handle polite greetings, personal introductions, numbers, time, prices, and basic everyday service requests in Mandarin Chinese.",
  A2: "Can navigate daily routines, public transportation, directions, comparisons, shopping, and simple past-tense conversations in Mandarin Chinese.",
  B1: "Can communicate independently during travel and everyday workplace interactions, read standard Chinese characters without Pinyin, and write structured messages.",
  B2: "Can participate effectively in Chinese workplace meetings and academic discussions, interpret formal written texts without Pinyin, and compose clear analytical arguments.",
  C1: "Can analyze complex professional, economic, and cultural topics in formal Chinese register, apply Chinese idioms accurately, and write persuasive proposals.",
  C2: "Demonstrates near-native mastery of editorial, academic, and executive Chinese—identifying subtle grammatical flaws, interpreting classical allusions, and synthesizing nuanced policy arguments.",
};

export const EXPANDED_PRACTICE = {
  A1: {
    listen: [
      { zh: "你好，很高兴认识你。", py: "Nǐ hǎo, hěn gāoxìng rènshi nǐ.", choices: ["Hello, nice to meet you", "Goodbye, see you tomorrow", "Where is the bus station?", "I don't know her name"], answer: 0, note: "你好 (hello) + 很高兴认识你 (very happy to meet you)." },
      { zh: "请问，一杯冰咖啡多少钱？", py: "Qǐngwèn, yì bēi bīng kāfēi duōshao qián?", choices: ["Excuse me, how much is an iced coffee?", "I don't drink coffee", "The café closes at nine", "Please bring me hot tea"], answer: 0, note: "请问 (excuse me) + 一杯 (one cup of) + 多少钱 (how much money)." },
      { zh: "现在是上午九点半。", py: "Xiànzài shì shàngwǔ jiǔ diǎn bàn.", choices: ["It is 9:30 in the morning now", "It is 9:00 at night", "School starts at 8:30", "I wake up at seven"], answer: 0, note: "上午 (morning) · 九点半 (9:30)." },
      { zh: "我爸爸是医生，他在医院工作。", py: "Wǒ bàba shì yīshēng, tā zài yīyuàn gōngzuò.", choices: ["My father is a doctor and works at a hospital", "My father is a teacher at a school", "My mother works at a restaurant", "My brother is visiting the hospital"], answer: 0, note: "医生 (doctor) · 医院 (hospital) · 工作 (work)." },
      { zh: "外面下雨了，我们回家吧。", py: "Wàimiàn xiàyǔ le, wǒmen huíjiā ba.", choices: ["It is raining outside, let's go home", "It is sunny outside, let's go to the park", "Tomorrow will be very hot", "Please open the window"], answer: 0, note: "外面 (outside) · 下雨了 (started raining) · 回家吧 (let's go home)." },
    ],
    read: [
      { zh: "我叫小美，我今年二十岁，我喜欢喝茶。", py: "Wǒ jiào Xiǎoměi, wǒ jīnnián èrshí suì, wǒ xǐhuan hē chá.", choices: ["My name is Xiaomei, I'm 20, and I like drinking tea", "Xiaomei is 12 years old and likes coffee", "Xiaomei works at a tea factory", "Xiaomei doesn't like tea"], answer: 0, note: "叫 (called) · 二十岁 (20 years old) · 喜欢喝茶 (like to drink tea)." },
      { zh: "今天天气很好，我们去学校学习中文。", py: "Jīntiān tiānqì hěn hǎo, wǒmen qù xuéxiào xuéxí Zhōngwén.", choices: ["Today's weather is great; we're going to school to study Chinese", "It is raining today so school is closed", "Tomorrow we are flying to Beijing", "We studied English at home"], answer: 0, note: "天气很好 (weather is great) · 学习中文 (study Chinese)." },
      { zh: "桌子上有三个苹果和一本书。", py: "Zhuōzi shàng yǒu sān gè píngguǒ hé yì běn shū.", choices: ["There are three apples and one book on the table", "There is one apple under the chair", "He bought three books at the shop", "The apples are in the kitchen"], answer: 0, note: "桌子上 (on the table) · 三个苹果 (three apples) · 一本书 (one book)." },
      { zh: "他每天早上七点起床，八点去学校。", py: "Tā měitiān zǎoshang qī diǎn qǐchuáng, bā diǎn qù xuéxiào.", choices: ["He wakes up at 7:00 AM and goes to school at 8:00 AM every day", "He goes to bed at 8:00 PM", "He works at school on Sundays", "He wakes up at 8:00 AM"], answer: 0, note: "每天早上 (every morning) · 起床 (get up)." },
      { zh: "请问，去北京的火车几点开？", py: "Qǐngwèn, qù Běijīng de huǒchē jǐ diǎn kāi?", choices: ["Excuse me, what time does the train to Beijing depart?", "How much is a plane ticket to Beijing?", "Where is the Beijing hotel?", "Is Beijing far from Shanghai?"], answer: 0, note: "火车 (train) · 几点开 (what time does it depart)." },
    ],
    speak: [
      { zh: "你好，我叫小明。", py: "Nǐ hǎo, wǒ jiào Xiǎomíng.", en: "Hello, my name is Xiaoming.", keywords: ["你好", "我叫"] },
      { zh: "请给我一杯茶，谢谢。", py: "Qǐng gěi wǒ yì bēi chá, xièxie.", en: "Please give me a cup of tea, thank you.", keywords: ["茶", "谢谢"] },
      { zh: "我喜欢学习汉语。", py: "Wǒ xǐhuan xuéxí Hànyǔ.", en: "I like studying Mandarin Chinese.", keywords: ["喜欢", "汉语"] },
      { zh: "今天天气很好，我去学校。", py: "Jīntiān tiānqì hěn hǎo, wǒ qù xuéxiào.", en: "Today's weather is great, I'm going to school.", keywords: ["今天", "学校"] },
    ],
    write: {
      traceChar: "好",
      tracePinyin: "hǎo",
      traceMeaning: "good / well (女 woman + 子 child)",
      tasks: [
        { prompt: "Task 1 · Build the sentence: “I like drinking tea.”", tiles: ["我", "喜欢", "喝", "茶", "学校", "水"], expected: "我喜欢喝茶", keywords: ["我", "喜欢", "茶"] },
        { prompt: "Task 2 · Build the sentence: “Hello, my name is Xiaomei.”", tiles: ["你好", "我", "叫", "小美", "谢谢", "医生"], expected: "你好我叫小美", keywords: ["你好", "叫"] },
        { prompt: "Task 3 · Build the sentence: “Today I go to school to study Chinese.”", tiles: ["今天", "我", "去", "学校", "学习", "中文"], expected: "今天我去学校学习中文", keywords: ["今天", "学校", "中文"] },
      ],
    },
  },

  A2: {
    listen: [
      { zh: "昨天我和朋友去上海外滩散步了。", py: "Zuótiān wǒ hé péngyou qù Shànghǎi Wàitān sànbù le.", choices: ["Yesterday I went for a walk on the Shanghai Bund with a friend", "Tomorrow I will fly to Shanghai alone", "My friend lives next to the airport", "I lost my phone at the Bund"], answer: 0, note: "昨天 (yesterday) · 散步 (take a walk) · 了 (completed action)." },
      { zh: "从这里坐地铁到人民广场只要十分钟。", py: "Cóng zhèlǐ zuò dìtiě dào Rénmín Guǎngchǎng zhǐ yào shí fēnzhōng.", choices: ["Taking the subway from here to People's Square only takes 10 minutes", "Walking to People's Square takes 2 hours", "The subway is closed at 10 o'clock", "A taxi costs 100 yuan"], answer: 0, note: "坐地铁 (take the subway) · 只要 (only takes)." },
      { zh: "今天的天气比昨天暖和多了。", py: "Jīntiān de tiānqì bǐ zuótiān nuǎnhuo duō le.", choices: ["Today's weather is much warmer than yesterday's", "Yesterday was hotter than today", "It snowed all morning today", "Tomorrow will be very cold"], answer: 0, note: "A 比 B + adj + 多了 (A is much more ... than B)." },
      { zh: "因为路上堵车，所以我迟到了十五分钟。", py: "Yīnwèi lùshang dǔchē, suǒyǐ wǒ chídàole shíwǔ fēnzhōng.", choices: ["Because of a traffic jam, I was 15 minutes late", "I arrived 15 minutes early by subway", "My friend forgot the meeting address", "The bus never showed up"], answer: 0, note: "因为……所以…… (because ... so ...) · 堵车 (traffic jam)." },
      { zh: "这件红色的衬衫太贵了，能便宜一点吗？", py: "Zhè jiàn hóngsè de chènshān tài guì le, néng piányi yìdiǎn ma?", choices: ["This red shirt is too expensive, can it be a bit cheaper?", "This blue coat is on sale today", "Do you have a larger size?", "I'll take two red shirts"], answer: 0, note: "太贵了 (too expensive) · 便宜一点 (a bit cheaper)." },
    ],
    read: [
      { zh: "虽然今天有点冷，但是我还是想去公园跑步。", py: "Suīrán jīntiān yǒudiǎn lěng, dànshì wǒ háishì xiǎng qù gōngyuán pǎobù.", choices: ["Although it's a bit cold today, I still want to jog in the park", "It's too hot to go outside today", "I went swimming at the gym yesterday", "The park is closed because of snow"], answer: 0, note: "虽然……但是…… (although ... but ...)." },
      { zh: "我已经学了六个月中文，现在能和朋友聊天了。", py: "Wǒ yǐjīng xuéle liù gè yuè Zhōngwén, xiànzài néng hé péngyou liáotiān le.", choices: ["I've studied Chinese for 6 months and can now chat with friends", "I started learning Chinese six days ago", "I cannot understand my friends yet", "I teach Chinese six days a week"], answer: 0, note: "已经 (already) · 六个月 (six months) · 聊天 (chat)." },
      { zh: "从学校往东走两百米，右边就是一家咖啡馆。", py: "Cóng xuéxiào wǎng dōng zǒu liǎngbǎi mǐ, yòubiān jiùshì yì jiā kāfēiguǎn.", choices: ["Walk 200m east from the school and a café is right on the right", "Walk west from the café to find the hospital", "The café is inside the school library", "Take the subway two stops south"], answer: 0, note: "往东走 (walk east) · 右边 (right side)." },
      { zh: "你去过长城吗？我去年秋天去过一次。", py: "Nǐ qùguo Chángchéng ma? Wǒ qùnián qiūtiān qùguo yí cì.", choices: ["Have you been to the Great Wall? I went once last autumn", "I plan to visit the Great Wall next winter", "I have never been to Beijing", "I climb the Great Wall every summer"], answer: 0, note: "去过 (have been to) · 去年秋天 (last autumn)." },
      { zh: "别忘了带雨伞，天气预报说下午会下雨。", py: "Bié wàngle dài yǔsǎn, tiānqì yùbào shuō xiàwǔ huì xiàyǔ.", choices: ["Don't forget an umbrella; the forecast says it'll rain this afternoon", "Bring sunglasses because it's sunny", "The forecast predicts snow tonight", "Leave your umbrella at school"], answer: 0, note: "别忘了 (don't forget) · 天气预报 (weather forecast)." },
    ],
    speak: [
      { zh: "请问，地铁站在哪里？", py: "Qǐngwèn, dìtiězhàn zài nǎlǐ?", en: "Excuse me, where is the subway station?", keywords: ["请问", "地铁"] },
      { zh: "我觉得今天比昨天热。", py: "Wǒ juéde jīntiān bǐ zuótiān rè.", en: "I think today is hotter than yesterday.", keywords: ["今天", "比", "昨天"] },
      { zh: "我已经吃过早饭了。", py: "Wǒ yǐjīng chīguo zǎofàn le.", en: "I have already eaten breakfast.", keywords: ["已经", "吃"] },
      { zh: "因为下雨，所以我们坐地铁去。", py: "Yīnwèi xiàyǔ, suǒyǐ wǒmen zuò dìtiě qù.", en: "Because it's raining, we're taking the subway.", keywords: ["因为", "所以"] },
    ],
    write: {
      traceChar: "学",
      tracePinyin: "xué",
      traceMeaning: "study / learn",
      tasks: [
        { prompt: "Task 1 · Build: “Yesterday I went to Shanghai.”", tiles: ["昨天", "我", "去了", "上海", "明天", "吃饭"], expected: "昨天我去了上海", keywords: ["昨天", "去", "上海"] },
        { prompt: "Task 2 · Build: “Today is warmer than yesterday.”", tiles: ["今天", "比", "昨天", "暖和", "雨伞", "已经"], expected: "今天比昨天暖和", keywords: ["今天", "比", "昨天"] },
        { prompt: "Task 3 · Build: “Because of traffic, I was late.”", tiles: ["因为", "堵车", "所以", "我", "迟到了", "公园"], expected: "因为堵车所以我迟到了", keywords: ["因为", "所以"] },
      ],
    },
  },

  B1: {
    listen: [
      { zh: "请把你的护照和登机牌准备好，马上要开始登机了。", py: "Qǐng bǎ nǐ de hùzhào hé dēngjīpái zhǔnbèi hǎo, mǎshàng yào kāishǐ dēngjī le.", choices: ["Please get your passport and boarding pass ready; boarding starts soon", "Your flight has been canceled until tomorrow", "Please check in your luggage at Gate 5", "The airport shuttle arrives in 20 minutes"], answer: 0, note: "把……准备好 (get ... ready) · 登机牌 (boarding pass)." },
      { zh: "他不但会说汉语，而且还会写漂亮的毛笔字。", py: "Tā búdàn huì shuō Hànyǔ, érqiě hái huì xiě piàoliang de máobǐzì.", choices: ["Not only can he speak Chinese, he also writes beautiful calligraphy", "He can speak Chinese but cannot write characters", "He teaches painting at an art museum", "He stopped learning calligraphy last year"], answer: 0, note: "不但……而且…… (not only ... but also ...)." },
      { zh: "我已经把会议材料发到你的电子邮箱了，请查收。", py: "Wǒ yǐjīng bǎ huìyì cáiliào fādào nǐ de diànzǐ yóuxiāng le, qǐng cháshōu.", choices: ["I have already emailed the meeting materials to your inbox, please check", "Please print the documents before tomorrow", "The meeting was moved online", "I forgot to attach the file"], answer: 0, note: "发到 (send to) · 电子邮箱 (email inbox) · 请查收 (please check receipt)." },
      { zh: "我的自行车被弟弟骑走了，所以我今天只好坐公交车上班。", py: "Wǒ de zìxíngchē bèi dìdi qí zǒu le, suǒyǐ wǒ jīntiān zhǐhǎo zuò gōngjiāochē shàngbān.", choices: ["My younger brother took my bike, so I had to take the bus to work today", "My bike broke down near the office", "My brother bought me a new bicycle", "I walked to work with my brother"], answer: 0, note: "被 (passive voice) · 只好 (had no choice but to)." },
      { zh: "别着急，离电影开始还有二十分钟，肯定来得及。", py: "Bié zháojí, lí diànyǐng kāishǐ hái yǒu èrshí fēnzhōng, kěndìng láidejí.", choices: ["Don't worry, there's still 20 minutes before the movie starts—we'll definitely make it", "We missed the first 20 minutes of the movie", "The theater tickets are already sold out", "The movie lasts 20 minutes"], answer: 0, note: "别着急 (don't rush) · 来得及 (still have enough time)." },
    ],
    read: [
      { zh: "如果明天不下雨，我们就骑自行车去西湖玩儿。", py: "Rúguǒ míngtiān bú xiàyǔ, wǒmen jiù qí zìxíngchē qù Xīhú wánr.", choices: ["If it doesn't rain tomorrow, we will cycle to West Lake", "Even if it rains, we will take a boat to West Lake", "We cycled to West Lake last Sunday", "Renting bicycles near West Lake is forbidden"], answer: 0, note: "如果……就…… (if ... then ...) · 骑自行车 (ride a bicycle)." },
      { zh: "把手机放在书包里，专心听老师讲课吧。", py: "Bǎ shǒujī fàng zài shūbāo lǐ, zhuānxīn tīng lǎoshī jiǎngkè ba.", choices: ["Put your phone in your backpack and focus on the teacher's lecture", "Take out your phone to record the teacher", "Leave your backpack outside the classroom", "The teacher lost her phone in class"], answer: 0, note: "把 A 放在 B 里 (put A inside B) · 专心 (concentrate)." },
      { zh: "这家图书馆周末人特别多，最好上午九点以前到。", py: "Zhè jiā túshūguǎn zhōumò rén tèbié duō, zuìhǎo shàngwǔ jiǔ diǎn yǐqián dào.", choices: ["This library gets very crowded on weekends, so it's best to arrive before 9:00 AM", "The library closes at 9:00 AM on weekends", "Few people visit the library on Saturdays", "You must book library seats online"], answer: 0, note: "最好 (it's best to) · 九点以前 (before 9 o'clock)." },
      { zh: "不管遇到什么困难，只要我们团结合作，就一定能解决。", py: "Bùguǎn yùdào shénme kùnnan, zhǐyào wǒmen tuánjié hézuò, jiù yídìng néng jiějué.", choices: ["No matter what difficulty arises, as long as we cooperate together, we can solve it", "Difficult tasks should be avoided", "Only one person can solve this problem", "Cooperation takes too much time"], answer: 0, note: "不管……只要……就…… (no matter... as long as... then...)." },
      { zh: "原本打算去海边度假，没想到台风来了，只好改去博物馆。", py: "Yuánběn dǎsuàn qù hǎibiān dùjià, méi xiǎngdào táifēng lái le, zhǐhǎo gǎi qù bówùguǎn.", choices: ["We planned a beach vacation, but a typhoon came so we switched to the museum", "We visited both the beach and museum in sunny weather", "The museum closed due to a typhoon", "We canceled our trip entirely"], answer: 0, note: "原本打算 (originally planned) · 没想到 (unexpectedly) · 改去 (switched to going to)." },
    ],
    speak: [
      { zh: "如果我有时间，我一定会去中国旅游。", py: "Rúguǒ wǒ yǒu shíjiān, wǒ yídìng huì qù Zhōngguó lǚyóu.", en: "If I have time, I will definitely travel to China.", keywords: ["如果", "旅游"] },
      { zh: "我已经把作业写完了。", py: "Wǒ yǐjīng bǎ zuòyè xiě wán le.", en: "I have already finished my homework.", keywords: ["把", "作业"] },
      { zh: "虽然汉字有点难，但是我每天坚持练习。", py: "Suīrán Hànzì yǒudiǎn nán, dànshì wǒ měitiān jiānchí liànxí.", en: "Although characters are a bit hard, I keep practicing daily.", keywords: ["虽然", "但是"] },
      { zh: "这家川菜馆不但味道正宗，而且服务很好。", py: "Zhè jiā Chuāncàiguǎn búdàn wèidào zhèngzōng, érqiě fúwù hěn hǎo.", en: "Not only is this Sichuan restaurant authentic, its service is great.", keywords: ["不但", "而且"] },
    ],
    write: {
      traceChar: "把",
      tracePinyin: "bǎ",
      traceMeaning: "object-disposal marker (把 + object + verb)",
      tasks: [
        { prompt: "Task 1 · Build: “Please put the book on the table.”", tiles: ["请", "把", "书", "放在", "桌子上", "已经"], expected: "请把书放在桌子上", keywords: ["把", "书", "桌子"] },
        { prompt: "Task 2 · Build: “If it doesn't rain tomorrow, we will go to the park.”", tiles: ["如果", "明天", "不下雨", "我们就去", "公园", "被"], expected: "如果明天不下雨我们就去公园", keywords: ["如果", "就", "公园"] },
        { prompt: "Task 3 · Build: “Although Chinese is hard, it is very interesting.”", tiles: ["虽然", "中文", "很难", "但是", "很有意思", "因为"], expected: "虽然中文很难但是很有意思", keywords: ["虽然", "但是"] },
      ],
    },
  },

  B2: {
    listen: [
      { zh: "尽管这项任务难度很大，团队还是按时高质量地完成了。", py: "Jǐnguǎn zhè xiàng rènwu nándù hěn dà, tuánduì háishì ànshí gāo zhìliàng de wánchéng le.", choices: ["Although the task was very difficult, the team finished on time with high quality", "The team missed the deadline due to budget cuts", "The project was canceled before it began", "Only one manager worked on the task"], answer: 0, note: "尽管 (even though) · 按时 (on time) · 高质量 (high quality)." },
      { zh: "既然大家都同意这个方案，那我们就从明天起正式执行。", py: "Jìrán dàjiā dōu tóngyì zhège fāng'àn, nà wǒmen jiù cóng míngtiān qǐ zhèngshì zhíxíng.", choices: ["Since everyone agrees on this plan, let's officially launch it tomorrow", "Because half the team disagrees, we need another vote", "The proposal was delayed until next quarter", "Nobody read the proposal before the meeting"], answer: 0, note: "既然……就…… (since/now that ... then ...)." },
      { zh: "本来以为面试会很紧张，没想到我反而发挥得特别自然。", py: "Běnlái yǐwéi miànshì huì hěn jǐnzhāng, méi xiǎngdào wǒ fǎn'ér fāhuī de tèbié zìrán.", choices: ["I thought the interview would be nerve-wracking, yet I performed very naturally instead", "I was too nervous to answer any questions", "The interviewer canceled last minute", "I arrived late to the interview"], answer: 0, note: "本来以为 (originally thought) · 反而 (on the contrary / instead)." },
      { zh: "随着远程办公的普及，越来越多年轻人住在成本较低的城市。", py: "Suízhe yuǎnchéng bàngōng de pǔjí, yuèláiyuè duō niánqīngrén zhùzài chéngběn jiàodī de chéngshì.", choices: ["As remote work spreads, more young people live in lower-cost cities", "Remote work is being banned across industries", "Young professionals only move to expensive capitals", "Office rent dropped to zero"], answer: 0, note: "随着……普及 (with the spread of...) · 生活成本 (living cost)." },
      { zh: "如果只注重速度而忽略细节，返工反而会浪费更多时间。", py: "Rúguǒ zhǐ zhùzhòng sùdù ér hūlüè xìjié, fǎngōng fǎn'ér huì làngfèi gèng duō shíjiān.", choices: ["Focusing only on speed while ignoring details causes rework that wastes even more time", "Working quickly guarantees perfection", "Details don't matter in fast projects", "Reworking always improves morale"], answer: 0, note: "忽略细节 (overlook details) · 返工 (rework)." },
    ],
    read: [
      { zh: "与其一味抱怨环境不够理想，不如先从自己能改变的小事做起。", py: "Yǔqí yíwèi bàoyuàn huánjìng búgòu lǐxiǎng, bùrú xiān cóng zìjǐ néng gǎibiàn de xiǎoshì zuò qǐ.", choices: ["Rather than endlessly complaining about imperfect conditions, start with small things you can change", "Complaining is the fastest way to improve your workplace", "Never try to change your surroundings", "Small actions never make any difference"], answer: 0, note: "与其 A，不如 B (rather than A, it's better to B)." },
      { zh: "适度的压力能激发潜能，然而长期过度焦虑会损害健康与判断力。", py: "Shìdù de yālì néng jīfā qiánnéng, rán'ér chángqī guòdù jiāolǜ huì sǔnhài jiànkāng yǔ pànduànlì.", choices: ["Moderate stress unlocks potential, while chronic excessive anxiety harms health and judgment", "All stress must be eliminated immediately", "Anxiety sharpens decision-making", "Rest has no link to productivity"], answer: 0, note: "适度 (moderate) · 激发潜能 (spark potential) · 然而 (however)." },
      { zh: "在跨文化交流中，了解礼仪习惯与记住字面意思同样至关重要。", py: "Zài kuà wénhuà jiāoliú zhōng, liǎojiě lǐyí xíguàn yǔ jìzhù zìmiàn yìsi tóngyàng zhìguān zhòngyào.", choices: ["Understanding etiquette is just as critical as literal word meanings in cross-cultural exchange", "Dictionaries alone are enough for diplomacy", "Grammar matters far more than respect", "Avoid speaking with international peers"], answer: 0, note: "跨文化交流 (cross-cultural exchange) · 至关重要 (crucially important)." },
      { zh: "这家老字号没有墨守成规，而是将传统工艺与现代审美相结合。", py: "Zhè jiā lǎozìhào méiyǒu mòshǒu chéngguī, érshì jiāng chuántǒng gōngyì yǔ xiàndài shěnměi xiāng jiéhé.", choices: ["This heritage brand didn't cling rigidly to old ways, but blended craft with modern aesthetics", "The heritage brand closed its historic workshops", "It abandoned traditional quality to cut costs", "Only older shoppers buy heritage brands"], answer: 0, note: "老字号 (heritage brand) · 墨守成规 (stick blindly to old rules)." },
      { zh: "无论遇到多大挫折，她从未想过放弃自己的梦想。", py: "Wúlùn yùdào duō dà cuòzhé, tā cóngwèi xiǎngguo fàngqì zìjǐ de mèngxiǎng.", choices: ["No matter how major the setback, she never thought of giving up her dream", "She changed dreams after her first setback", "Setbacks are impossible to overcome", "She stopped pursuing her goals"], answer: 0, note: "无论 (no matter) · 挫折 (setback) · 从未 (never)." },
    ],
    speak: [
      { zh: "我认为学习外语不仅能开拓视野，还能加深文化理解。", py: "Wǒ rènwéi xuéxí wàiyǔ bùjǐn néng kāituò shìyě, hái néng jiāshēn wénhuà lǐjiě.", en: "I believe learning a foreign language broadens horizons and deepens cultural understanding.", keywords: ["认为", "文化"] },
      { zh: "与其过度紧张，不如提前做好充分准备。", py: "Yǔqí guòdù jǐnzhāng, bùrú tíqián zuòhǎo chōngfèn zhǔnbèi.", en: "Rather than stressing excessively, prepare thoroughly ahead of time.", keywords: ["与其", "不如"] },
      { zh: "既然大家都赞成这个方案，我们就按计划推进。", py: "Jìrán dàjiā dōu zànchéng zhège fāng'àn, wǒmen jiù àn jìhuà tuījìn.", en: "Since everyone supports this proposal, let's proceed on schedule.", keywords: ["既然", "就"] },
      { zh: "尽管时间很紧，团队还是圆满完成了任务。", py: "Jǐnguǎn shíjiān hěn jǐn, tuánduì háishì yuánmǎn wánchéngle rènwu.", en: "Even though time was tight, the team successfully completed the task.", keywords: ["尽管", "还是"] },
    ],
    write: {
      traceChar: "赢",
      tracePinyin: "yíng",
      traceMeaning: "win / succeed",
      tasks: [
        { prompt: "Task 1 · Build: “Even though it was hard, we still succeeded.”", tiles: ["尽管", "很难", "我们", "还是", "成功了", "放弃"], expected: "尽管很难我们还是成功了", keywords: ["尽管", "还是"] },
        { prompt: "Task 2 · Build: “Rather than complain, start taking action now.”", tiles: ["与其", "抱怨", "不如", "立刻", "采取行动", "既然"], expected: "与其抱怨不如立刻采取行动", keywords: ["与其", "不如"] },
        { prompt: "Task 3 · Build: “Since everyone agrees, let's start tomorrow.”", tiles: ["既然", "大家", "同意", "就", "明天开始", "反而"], expected: "既然大家同意就明天开始", keywords: ["既然", "就"] },
      ],
    },
  },

  C1: {
    listen: [
      { zh: "面对快速演变的数字经济，企业唯有不断革新，方能在竞争中立于不败之地。", py: "Miànduì kuàisù yǎnbiàn de shùzì jīngjì, qǐyè wéiyǒu búduàn géxīn, fāng néng zài jìngzhēng zhōng lì yú búbài zhī dì.", choices: ["In a fast-evolving digital economy, companies stay unbeaten only through continual innovation", "Traditional companies need not adapt to digital tools", "Competition in tech is disappearing", "Innovation guarantees instant profit without risk"], answer: 0, note: "唯有……方能…… (only through ... can one ...) · 立于不败之地 (remain invincible)." },
      { zh: "所谓“授人以鱼，不如授人以渔”，培养独立思考远比灌输知识重要。", py: "Suǒwèi 'shòu rén yǐ yú, bùrú shòu rén yǐ yú', péiyǎng dúlì sīkǎo yuǎn bǐ guànshū zhīshi zhòngyào.", choices: ["Teaching students to think independently matters far more than rote spoon-feeding", "Memorizing answer sheets is the best method", "Teachers should stop explaining methods", "Independent thinking isn't needed in exams"], answer: 0, note: "授人以鱼，不如授人以渔 (teach a person to fish)." },
      { zh: "如果只盯着短期利益而忽视品牌口碑，无异于杀鸡取卵。", py: "Rúguǒ zhǐ dīngzhe duǎnqī lìyì ér hūshì pǐnpái kǒubēi, wúyìyú shājī qǔluǎn.", choices: ["Chasing short-term gain while neglecting brand reputation is short-sighted self-sabotage", "Brand trust grows automatically overnight", "Short-term discounts always build loyalty", "Long-term strategy is unnecessary"], answer: 0, note: "口碑 (reputation) · 杀鸡取卵 (kill the goose that lays golden eggs)." },
      { zh: "在团队协作中，倾听不同意见能避免决策盲区、集思广益。", py: "Zài tuánduì xiézuò zhōng, qīngtīng bùtóng yìjiàn néng bìmiǎn juécè mángqū, jísī guǎngyì.", choices: ["Listening to differing opinions in teamwork avoids blind spots and pools collective wisdom", "Debate slows down good leaders", "Unanimous silence prevents mistakes", "Solo decisions always outperform teams"], answer: 0, note: "决策盲区 (decision blind spot) · 集思广益 (pool collective wisdom)." },
      { zh: "公关团队第一时间公开真相并提出补救方案，最终化危为机。", py: "Gōngguān tuánduì dìyī shíjiān gōngkāi zhēnxiàng bìng tíchū bǔjiù fāng'àn, zuìzhōng huàwēi wéijī.", choices: ["The PR team promptly shared the truth with practical remedies, turning crisis into opportunity", "They hid the incident until reporters forgot", "They blamed users for the failure", "The crisis forced the company to close"], answer: 0, note: "第一时间 (immediately) · 化危为机 (turn crisis into opportunity)." },
    ],
    read: [
      { zh: "历史街区的保护绝非简单地将其封存，而是赋予其契合当代生活的活力。", py: "Lìshǐ jiēqū de bǎohù juéfēi jiǎndān de jiāng qí fēngcún, érshì fùyǔ qí qìhé dāngdài shēnghuó de huólì.", choices: ["Preserving historic districts isn't freezing them in time, but revitalizing them for modern life", "Historic districts should be demolished for skyscrapers", "Visitors shouldn't enter old neighborhoods", "Old architecture has no practical value today"], answer: 0, note: "绝非……而是…… (by no means ... rather ...)." },
      { zh: "在全球化背景下，任何国家都无法独善其身，唯有加强合作才能应对挑战。", py: "Zài quánqiúhuà bèijǐng xià, rènhé guójiā dōu wúfǎ dúshàn qíshēn, wéiyǒu jiāqiáng hézuò cái néng yìngduì tiǎozhàn.", choices: ["In a globalized world no nation can stand aloof; cooperation is essential to tackle shared challenges", "Isolation solves climate and economic issues", "International cooperation rarely works", "Globalization has ended completely"], answer: 0, note: "独善其身 (stand aloof / look out only for oneself)." },
      { zh: "良好的家庭氛围往往在不知不觉中潜移默化地塑造着孩子的品格。", py: "Liánghǎo de jiātíng fēnwéi wǎngwǎng zài bùzhī bùjué zhōng qiányí mòhuà de sùzào zhe háizi de pǐngé.", choices: ["A warm family atmosphere gradually and subtly shapes a child's character over time", "Strict overnight rules build lasting habits instantly", "Home environments rarely influence youth", "Character is fixed at birth"], answer: 0, note: "潜移默化 (gradual, imperceptible influence)." },
      { zh: "读者在信息时代需要具备甄别信息真伪、核查来源的媒介素养。", py: "Dúzhě zài xìnxī shídài xūyào jùbèi zhēnbié xìnxī zhēnwěi, héchá láiyuán de méijiè sùyǎng.", choices: ["Readers today need media literacy to verify facts and check sources", "Sharing trending posts quickly is most important", "Online headlines are always verified", "Media literacy only matters for journalists"], answer: 0, note: "甄别真伪 (discern truth from falsehood) · 媒介素养 (media literacy)." },
      { zh: "理论研究与实践应用相辅相成，缺一不可。", py: "Lǐlùn yánjiū yǔ shíjiàn yìngyòng xiāngfǔ xiāngchéng, quēyī bùkě.", choices: ["Theoretical research and practical application complement each other and are both indispensable", "Theory and practice contradict each other", "Only hands-on practice has value", "Research has no link to real life"], answer: 0, note: "相辅相成 (mutually complementary) · 缺一不可 (neither can be omitted)." },
    ],
    speak: [
      { zh: "城市更新应当在现代化发展与传统文化传承之间寻求平衡。", py: "Chéngshì gēngxīn yīngdāng zài xiàndàihuà fāzhǎn yǔ chuántǒng wénhuà chuánchéng zhījiān xúnqiú pínghéng.", en: "Urban renewal should seek balance between modernization and heritage preservation.", keywords: ["发展", "平衡"] },
      { zh: "人工智能提升了效率，但真实的人际交流依然不可替代。", py: "Réngōng zhìnéng tíshēngle xiàolǜ, dàn zhēnshí de rénjì jiāoliú yīrán bùkě tìdài.", en: "AI boosts efficiency, yet genuine human connection remains irreplaceable.", keywords: ["人工智能", "交流"] },
      { zh: "在团队中倾听不同意见，有助于集思广益。", py: "Zài tuánduì zhōng qīngtīng bùtóng yìjiàn, yǒuzhùyú jísī guǎngyì.", en: "Listening to diverse views in a team helps pool collective wisdom.", keywords: ["团队", "意见"] },
      { zh: "面对海量信息，我们需要冷静甄别真伪。", py: "Miànduì hǎiliàng xìnxī, wǒmen xūyào lěngjìng zhēnbié zhēnwěi.", en: "Facing vast information, we must calmly verify what is true.", keywords: ["信息", "甄别"] },
    ],
    write: {
      traceChar: "衡",
      tracePinyin: "héng",
      traceMeaning: "balance / weigh",
      tasks: [
        { prompt: "Task 1 · Build: “Technology and culture complement each other.”", tiles: ["科技", "与", "文化", "相辅相成", "彼此", "矛盾"], expected: "科技与文化相辅相成", keywords: ["科技", "文化", "相辅相成"] },
        { prompt: "Task 2 · Build: “Preserving heritage is by no means freezing it, rather revitalizing it.”", tiles: ["保护", "绝非", "封存", "而是", "活化利用", "放弃"], expected: "保护绝非封存而是活化利用", keywords: ["绝非", "而是"] },
        { prompt: "Task 3 · Build: “Only through continual innovation can enterprises stay competitive.”", tiles: ["唯有", "不断创新", "企业", "方能", "赢得未来", "独善其身"], expected: "唯有不断创新企业方能赢得未来", keywords: ["唯有", "方能"] },
      ],
    },
  },

  C2: {
    listen: [
      { zh: "文明因交流而多彩，因互鉴而丰富；唯有秉持开放包容之心，方能成就美美与共的格局。", py: "Wénmíng yīn jiāoliú ér duōcǎi, yīn hùjiàn ér fēngfù; wéiyǒu bǐngchí kāifàng bāoróng zhī xīn, fāng néng chéngjiù měiměi yǔ gòng de géjú.", choices: ["Civilizations flourish through exchange and mutual learning, achieving shared harmony via openness", "Cultures flourish best in total isolation", "Openness erases cultural identity", "Historical exchange had little influence on civilization"], answer: 0, note: "互鉴 (mutual learning) · 美美与共 (shared beauty and harmony)." },
      { zh: "古人讲“君子和而不同”，意即懂得在多元观点中求同存异，而非人云亦云。", py: "Gǔrén jiǎng 'jūnzǐ hé ér bùtóng', yìjí dǒngde zài duōyuán guāndiǎn zhōng qiútóng cúnyì, érfēi rényún yìyún.", choices: ["Seeking harmony while respecting differing views rather than blindly echoing the crowd", "Forcing everyone to hold identical opinions", "Avoiding cooperation with outsiders", "Rejecting all tradition"], answer: 0, note: "和而不同 (harmony in diversity) · 人云亦云 (parrot others blindly)." },
      { zh: "这段社论看似言辞温和，实则绵里藏针，直指形式主义弊端。", py: "Zhè duàn shèlùn kànsì yáncí wēnhé, shízé miánlǐ cángzhēn, zhízhǐ xíngshì zhǔyì bìduān.", choices: ["Mild on the surface yet delivering razor-sharp critique of empty formalism", "Overly aggressive and shallow", "Praising vanity projects", "Unclear and evasive"], answer: 0, note: "绵里藏针 (needle hidden in cotton — gentle wording, sharp point)." },
      { zh: "所谓“当局者迷，旁观者清”，身陷其中往往受情绪牵绊，不如局外人透彻。", py: "Suǒwèi 'dāngjúzhě mí, pángguānzhě qīng', shēnxiàn qízhōng wǎngwǎng shòu qíngxù qiānbàn, bùrú júwàirén tòuchè.", choices: ["Those entangled in a situation are clouded by emotion while outside observers see clearly", "Outside observers never grasp reality", "Emotion always beats reason", "Never ask outsiders for perspective"], answer: 0, note: "当局者迷，旁观者清 (insiders are clouded, onlookers see clearly)." },
      { zh: "在信息高度碎片化的时代，深度阅读是构建系统认知的压舱石。", py: "Zài xìnxī gāodù suìpiànhuà de shídài, shēndù yuèdú shì gòujiàn xìtǒng rènzhī de yācāngshí.", choices: ["In an age of fragmented media, deep reading acts as a ballast anchoring systematic thinking", "Short videos replace systematic knowledge", "Deep reading is obsolete", "Reading slowly lowers comprehension"], answer: 0, note: "碎片化 (fragmentation) · 压舱石 (stabilizing ballast)." },
    ],
    read: [
      { zh: "审慎的学者从不妄下断言，而是在翔实考据的基础上审度时代语境。", py: "Shěnshèn de xuézhě cóng bú wàng xià duànyán, érshì zài xiángshí kǎojù de jīchǔ shàng shěndù shídài yǔjìng.", choices: ["Rigorous scholars avoid rash claims, weighing historical context via thorough evidence", "Scholars rely purely on personal guesses", "Texts should be read without historical context", "Evidence slows down academic insight"], answer: 0, note: "妄下断言 (make rash assertions) · 翔实考据 (thorough textual evidence)." },
      { zh: "【病句练习】请选出没有语病的一项：", py: "Bìngjù liànxí: Qǐng xuǎnchū méiyǒu yǔbìng de yí xiàng:", choices: ["经过三年努力，这座湿地公园的生态环境显著改善。", "通过这次深入调研，使我们彻底弄清了问题。", "为了防止类似事故不再发生，系统全面升级了。", "能否保持谦虚，是取得长远成功的关键。"], answer: 0, note: "Avoid 通过…使… (missing subject), 防止…不再 (double negation), and 能否…成功 (2-vs-1 mismatch)!" },
      { zh: "“水能载舟，亦能覆舟”常被用来比喻技术或舆论的双刃剑效应。", py: "'Shuǐ néng zàizhōu, yì néng fùzhōu' cháng bèi yònglái bǐyù jìshù huò yúlùn de shuāngrènjiàn xiàoyìng.", choices: ["Illustrates the double-edged power of technology or public opinion—able to uplift or capsize", "Describes ship construction methods", "Claims technology carries zero risk", "Argues water transport is outdated"], answer: 0, note: "双刃剑 (double-edged sword)." },
      { zh: "面对外界误解，她始终处之泰然，以扎实成果作出回应。", py: "Miànduì wàijiè wùjiě, tā shǐzhōng chǔzhī tàirán, yǐ zhāshí chéngguǒ zuòchū huíyìng.", choices: ["She remained unruffled amid misunderstanding and answered through solid results", "She panicked and withdrew her research", "She argued angrily on social media", "She abandoned her work"], answer: 0, note: "处之泰然 (composed and unruffled)." },
      { zh: "这两位建筑师的风格大相径庭：一位崇尚留白，一位钟情繁复装饰。", py: "Zhè liǎng wèi jiànzhùshī de fēnggé dàxiāng jìngtíng: yí wèi chóngshàng liúbái, yí wèi zhōngqíng fánfù zhuāngshì.", choices: ["The two architects' styles are poles apart—one favors minimalism, the other ornate detail", "Both architects design identical buildings", "Neither architect cares about style", "They collaborate on every facade"], answer: 0, note: "大相径庭 (poles apart / totally different) · 留白 (minimalist negative space)." },
    ],
    speak: [
      { zh: "跨文明对话并非抹平差异，而是在尊重多元的基础上凝聚共识。", py: "Kuà wénmíng duìhuà bìngfēi mǒpíng chāyì, érshì zài zūnzhòng duōyuán de jīchǔ shàng níngjù gòngshí.", en: "Cross-civilizational dialogue doesn't erase differences; it builds consensus grounded in respect.", keywords: ["尊重", "共识"] },
      { zh: "唯有以史为鉴、守正创新，城市才能保有独特精神底色。", py: "Wéiyǒu yǐshǐ wéijiàn, shǒuzhèng chuàngxīn, chéngshì cái néng bǎoyǒu dútè jīngshén dǐsè.", en: "Only by learning from history while innovating can cities preserve their unique spirit.", keywords: ["创新", "城市"] },
      { zh: "在碎片化信息时代，深度阅读仍是培养系统思考的基石。", py: "Zài suìpiànhuà xìnxī shídài, shēndù yuèdú réng shì péiyǎng xìtǒng sīkǎo de jīshí.", en: "In a fragmented media era, deep reading remains the cornerstone of systematic thinking.", keywords: ["阅读", "思考"] },
      { zh: "社交媒体犹如双刃剑，水能载舟亦能覆舟，需理性审视。", py: "Shèjiāo méitǐ yóurú shuāngrènjiàn, shuǐ néng zàizhōu yì néng fùzhōu, xū lǐxìng shěnshì.", en: "Social media is a double-edged sword requiring rational discernment.", keywords: ["媒体", "理性"] },
    ],
    write: {
      traceChar: "鉴",
      tracePinyin: "jiàn",
      traceMeaning: "mirror / reflect / learn from",
      tasks: [
        { prompt: "Task 1 · Build the classical aphorism: “Take history as a mirror to understand rise and fall.”", tiles: ["以史为鉴", "可以", "知兴替", "盲目", "忘却"], expected: "以史为鉴可以知兴替", keywords: ["以史为鉴", "知兴替"] },
        { prompt: "Task 2 · Fix the HSK 6 faulty sentence (drop 使!): “Through this discussion, I understood cooperation.”", tiles: ["通过", "这次讨论", "我", "明白了", "合作的重要性", "使"], expected: "通过这次讨论我明白了合作的重要性", keywords: ["通过", "我", "明白"] },
        { prompt: "Task 3 · Build: “Admittedly transition brings pain, yet long-term upgrading is essential.”", tiles: ["诚然", "转型", "伴随阵痛", "但", "升级势在必行", "不再"], expected: "诚然转型伴随阵痛但升级势在必行", keywords: ["诚然", "但"] },
      ],
    },
  },
};
