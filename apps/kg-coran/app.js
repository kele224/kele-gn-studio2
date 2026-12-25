/* =====================================================================
   KG-Coran — Application communautaire complète
   ID Android : com.kelegn.kgcoran
   Signature obligatoire : # Kele-GN #
   ===================================================================== */
(function () {
  "use strict";

  const APP_SIGNATURE = "# Kele-GN #";
  const APP_ID = "com.kelegn.kgcoran";

  /* -------------------------------------------------------------------
     Stockage local sécurisé (aucune SecurityError en iframe sandboxée)
     ------------------------------------------------------------------- */
  const memStore = new Map();
  const safeStorage = {
    get(key, fallback = null) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return memStore.has(key) ? memStore.get(key) : fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        memStore.set(key, value);
      }
    },
    remove(key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        memStore.delete(key);
      }
    }
  };

  /* -------------------------------------------------------------------
     Catalogue complet des 114 sourates (données hors-ligne exactes)
     Format : [num, nomFr, arabe, type(M=Mecquoise,D=Médinoise), versets]
     ------------------------------------------------------------------- */
  const SURAHS = [
    [1, "Al-Fatiha", "الفاتحة", "M", 7],
    [2, "Al-Baqara", "البقرة", "D", 286],
    [3, "Al-Imran", "آل عمران", "D", 200],
    [4, "An-Nisa", "النساء", "D", 176],
    [5, "Al-Ma'ida", "المائدة", "D", 120],
    [6, "Al-An'am", "الأنعام", "M", 165],
    [7, "Al-A'raf", "الأعراف", "M", 206],
    [8, "Al-Anfal", "الأنفال", "D", 75],
    [9, "At-Tawba", "التوبة", "D", 129],
    [10, "Yunus", "يونس", "M", 109],
    [11, "Hud", "هود", "M", 123],
    [12, "Yusuf", "يوسف", "M", 111],
    [13, "Ar-Ra'd", "الرعد", "D", 43],
    [14, "Ibrahim", "إبراهيم", "M", 52],
    [15, "Al-Hijr", "الحجر", "M", 99],
    [16, "An-Nahl", "النحل", "M", 128],
    [17, "Al-Isra", "الإسراء", "M", 111],
    [18, "Al-Kahf", "الكهف", "M", 110],
    [19, "Maryam", "مريم", "M", 98],
    [20, "Ta-Ha", "طه", "M", 135],
    [21, "Al-Anbiya", "الأنبياء", "M", 112],
    [22, "Al-Hajj", "الحج", "D", 78],
    [23, "Al-Mu'minun", "المؤمنون", "M", 118],
    [24, "An-Nur", "النور", "D", 64],
    [25, "Al-Furqan", "الفرقان", "M", 77],
    [26, "Ash-Shu'ara", "الشعراء", "M", 227],
    [27, "An-Naml", "النمل", "M", 93],
    [28, "Al-Qasas", "القصص", "M", 88],
    [29, "Al-Ankabut", "العنكبوت", "M", 69],
    [30, "Ar-Rum", "الروم", "M", 60],
    [31, "Luqman", "لقمان", "M", 34],
    [32, "As-Sajda", "السجدة", "M", 30],
    [33, "Al-Ahzab", "الأحزاب", "D", 73],
    [34, "Saba", "سبأ", "M", 54],
    [35, "Fatir", "فاطر", "M", 45],
    [36, "Ya-Sin", "يس", "M", 83],
    [37, "As-Saffat", "الصافات", "M", 182],
    [38, "Sad", "ص", "M", 88],
    [39, "Az-Zumar", "الزمر", "M", 75],
    [40, "Ghafir", "غافر", "M", 85],
    [41, "Fussilat", "فصلت", "M", 54],
    [42, "Ash-Shura", "الشورى", "M", 53],
    [43, "Az-Zukhruf", "الزخرف", "M", 89],
    [44, "Ad-Dukhan", "الدخان", "M", 59],
    [45, "Al-Jathiya", "الجاثية", "M", 37],
    [46, "Al-Ahqaf", "الأحقاف", "M", 35],
    [47, "Muhammad", "محمد", "D", 38],
    [48, "Al-Fath", "الفتح", "D", 29],
    [49, "Al-Hujurat", "الحجرات", "D", 18],
    [50, "Qaf", "ق", "M", 45],
    [51, "Adh-Dhariyat", "الذاريات", "M", 60],
    [52, "At-Tur", "الطور", "M", 49],
    [53, "An-Najm", "النجم", "M", 62],
    [54, "Al-Qamar", "القمر", "M", 55],
    [55, "Ar-Rahman", "الرحمن", "D", 78],
    [56, "Al-Waqi'a", "الواقعة", "M", 96],
    [57, "Al-Hadid", "الحديد", "D", 29],
    [58, "Al-Mujadila", "المجادلة", "D", 22],
    [59, "Al-Hashr", "الحشر", "D", 24],
    [60, "Al-Mumtahana", "الممتحنة", "D", 13],
    [61, "As-Saff", "الصف", "D", 14],
    [62, "Al-Jumu'a", "الجمعة", "D", 11],
    [63, "Al-Munafiqun", "المنافقون", "D", 11],
    [64, "At-Taghabun", "التغابن", "D", 18],
    [65, "At-Talaq", "الطلاق", "D", 12],
    [66, "At-Tahrim", "التحريم", "D", 12],
    [67, "Al-Mulk", "الملك", "M", 30],
    [68, "Al-Qalam", "القلم", "M", 52],
    [69, "Al-Haqqa", "الحاقة", "M", 52],
    [70, "Al-Ma'arij", "المعارج", "M", 44],
    [71, "Nuh", "نوح", "M", 28],
    [72, "Al-Jinn", "الجن", "M", 28],
    [73, "Al-Muzzammil", "المزمل", "M", 20],
    [74, "Al-Muddathir", "المدثر", "M", 56],
    [75, "Al-Qiyama", "القيامة", "M", 40],
    [76, "Al-Insan", "الإنسان", "D", 31],
    [77, "Al-Mursalat", "المرسلات", "M", 50],
    [78, "An-Naba", "النبأ", "M", 40],
    [79, "An-Nazi'at", "النازعات", "M", 46],
    [80, "Abasa", "عبس", "M", 42],
    [81, "At-Takwir", "التكوير", "M", 29],
    [82, "Al-Infitar", "الانفطار", "M", 19],
    [83, "Al-Mutaffifin", "المطففين", "M", 36],
    [84, "Al-Inshiqaq", "الانشقاق", "M", 25],
    [85, "Al-Buruj", "البروج", "M", 22],
    [86, "At-Tariq", "الطارق", "M", 17],
    [87, "Al-A'la", "الأعلى", "M", 19],
    [88, "Al-Ghashiya", "الغاشية", "M", 26],
    [89, "Al-Fajr", "الفجر", "M", 30],
    [90, "Al-Balad", "البلد", "M", 20],
    [91, "Ash-Shams", "الشمس", "M", 15],
    [92, "Al-Layl", "الليل", "M", 21],
    [93, "Ad-Duha", "الضحى", "M", 11],
    [94, "Ash-Sharh", "الشرح", "M", 8],
    [95, "At-Tin", "التين", "M", 8],
    [96, "Al-Alaq", "العلق", "M", 19],
    [97, "Al-Qadr", "القدر", "M", 5],
    [98, "Al-Bayyina", "البينة", "D", 8],
    [99, "Az-Zalzala", "الزلزلة", "D", 8],
    [100, "Al-Adiyat", "العاديات", "M", 11],
    [101, "Al-Qari'a", "القارعة", "M", 11],
    [102, "At-Takathur", "التكاثر", "M", 8],
    [103, "Al-Asr", "العصر", "M", 3],
    [104, "Al-Humaza", "الهمزة", "M", 9],
    [105, "Al-Fil", "الفيل", "M", 5],
    [106, "Quraysh", "قريش", "M", 4],
    [107, "Al-Ma'un", "الماعون", "M", 7],
    [108, "Al-Kawthar", "الكوثر", "M", 3],
    [109, "Al-Kafirun", "الكافرون", "M", 6],
    [110, "An-Nasr", "النصر", "D", 3],
    [111, "Al-Masad", "المسد", "M", 5],
    [112, "Al-Ikhlas", "الإخلاص", "M", 4],
    [113, "Al-Falaq", "الفلق", "M", 5],
    [114, "An-Nas", "الناس", "M", 6]
  ].map((s) => ({
    number: s[0],
    name: s[1],
    arabic: s[2],
    revelation: s[3] === "M" ? "Mecquoise" : "Médinoise",
    ayahs: s[4]
  }));

  /* Sourates intégrales pré-embarquées pour lecture 100% hors-ligne immédiate */
  const BUILTIN_SURAHS = {
    1: [
      ["بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux."],
      ["الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", "Louange à Allah, Seigneur de l'univers."],
      ["الرَّحْمَٰنِ الرَّحِيمِ", "Le Tout Miséricordieux, le Très Miséricordieux,"],
      ["مَالِكِ يَوْمِ الدِّينِ", "Maître du Jour de la rétribution."],
      ["إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "C'est Toi seul que nous adorons, et c'est Toi seul dont nous implorons secours."],
      ["اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ", "Guide-nous dans le droit chemin,"],
      ["صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ", "le chemin de ceux que Tu as comblés de faveurs, non pas de ceux qui ont encouru Ta colère, ni des égarés."]
    ],
    103: [
      ["وَالْعَصْرِ", "Par le Temps !"],
      ["إِنَّ الْإِنسَانَ لَفِي خُسْرٍ", "L'homme est certes, en perdition,"],
      ["إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ", "sauf ceux qui croient et accomplissent les bonnes œuvres, s'enjoignent mutuellement la vérité et s'enjoignent mutuellement l'endurance."]
    ],
    108: [
      ["إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ", "Nous t'avons certes, accordé l'Abondance (Al-Kawthar)."],
      ["فَصَلِّ لِرَبِّكَ وَانْحَرْ", "Accomplis la Salat pour ton Seigneur et sacrifie."],
      ["إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ", "Celui qui te hait sera certes, sans postérité."]
    ],
    110: [
      ["إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ", "Lorsque vient le secours d'Allah ainsi que la victoire,"],
      ["وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا", "et que tu vois les gens entrer en foule dans la religion d'Allah,"],
      ["فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ۚ إِنَّهُ كَانَ تَوَّابًا", "alors, par la louange, célèbre la gloire de ton Seigneur et implore Son pardon. Car c'est Lui le grand Accueillant au repentir."]
    ],
    112: [
      ["قُلْ هُوَ اللَّهُ أَحَدٌ", "Dis : Il est Allah, Unique."],
      ["اللَّهُ الصَّمَدُ", "Allah, Le Seul à être imploré pour ce que nous désirons."],
      ["لَمْ يَلِدْ وَلَمْ يُولَدْ", "Il n'a jamais engendré, n'a pas été engendré non plus."],
      ["وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", "Et nul n'est égal à Lui."]
    ],
    113: [
      ["قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", "Dis : Je cherche protection auprès du Seigneur de l'aube naissante,"],
      ["مِن شَرِّ مَا خَلَقَ", "contre le mal des êtres qu'Il a créés,"],
      ["وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ", "contre le mal de l'obscurité quand elle s'approfondit,"],
      ["وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ", "contre le mal de celles qui soufflent sur les nœuds,"],
      ["وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", "et contre le mal de l'envieux quand il envie."]
    ],
    114: [
      ["قُلْ أَعُوذُ بِرَبِّ النَّاسِ", "Dis : Je cherche protection auprès du Seigneur des hommes,"],
      ["مَلِكِ النَّاسِ", "Le Souverain des hommes,"],
      ["إِلَٰهِ النَّاسِ", "Dieu des hommes,"],
      ["مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ", "contre le mal du mauvais conseiller, furtif,"],
      ["الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ", "qui souffle le mal dans les poitrines des hommes,"],
      ["مِنَ الْجِنَّةِ وَالنَّاسِ", "qu'il (le conseiller) soit un djinn, ou un être humain."]
    ]
  };

  /* Récitateurs maîtres du Tajwid (identifiants & bitrates officiels Al Quran Cloud CDN) */
  const RECITERS = [
    { id: "ar.alafasy", name: "Mishary Rashid Alafasy (Murattal)", kbps: 128 },
    { id: "ar.husary", name: "Mahmoud Khalil Al-Husary (Murattal)", kbps: 128 },
    { id: "ar.minshawi", name: "Muhammad Siddiq Al-Minshawi (Murattal)", kbps: 128 },
    { id: "ar.minshawimujawwad", name: "Al-Minshawi (Mujawwad — Tajwid)", kbps: 64 },
    { id: "ar.sudais", name: "Abdur-Rahman As-Sudais", kbps: 192 },
    { id: "ar.shuraim", name: "Saud Al-Shuraim", kbps: 128 },
    { id: "ar.abdulbasit", name: "Abdul Basit Abdus Samad (Murattal)", kbps: 192 },
    { id: "ar.abdulbasitmujawwad", name: "Abdul Basit (Mujawwad — Tajwid)", kbps: 192 },
    { id: "ar.hudhaify", name: "Ali Al-Hudhaify", kbps: 128 },
    { id: "ar.ajamy", name: "Ahmed ibn Ali Al-Ajamy", kbps: 128 }
  ];

  /* Dictionnaire des mots du Coran (arabe coranique enrichi — 36 mots clés) */
  const DICTIONARY = [
    { ar: "رَحْمَة", tr: "Raḥma", fr: "Miséricorde, grâce", root: "ر-ح-م", cat: "Attributs", ex: "وَكَانَ بِالْمُؤْمِنِينَ رَحِيمًا (33:43)" },
    { ar: "هُدًى", tr: "Hudā", fr: "Guidance, bonne direction", root: "ه-د-ي", cat: "Guidance", ex: "هُدًى لِّلْمُتَّقِينَ (2:2)" },
    { ar: "نُور", tr: "Nūr", fr: "Lumière", root: "ن-و-ر", cat: "Guidance", ex: "اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ (24:35)" },
    { ar: "صَبْر", tr: "Ṣabr", fr: "Patience, endurance", root: "ص-ب-ر", cat: "Actions", ex: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ (2:153)" },
    { ar: "شُكْر", tr: "Shukr", fr: "Gratitude, reconnaissance", root: "ش-ك-ر", cat: "Actions", ex: "لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ (14:7)" },
    { ar: "إِيمَان", tr: "Īmān", fr: "Foi, confiance profonde", root: "أ-م-ن", cat: "Foi", ex: "الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم (13:28)" },
    { ar: "تَقْوَى", tr: "Taqwā", fr: "Piété, conscience d'Allah", root: "و-ق-ي", cat: "Foi", ex: "خَيْرَ الزَّادِ التَّقْوَىٰ (2:197)" },
    { ar: "قَلْب", tr: "Qalb", fr: "Cœur", root: "ق-ل-ب", cat: "Nature", ex: "بِقَلْبٍ سَلِيمٍ (26:89)" },
    { ar: "عِلْم", tr: "'Ilm", fr: "Science, savoir", root: "ع-ل-م", cat: "Guidance", ex: "وَقُل رَّبِّ زِدْنِي عِلْمًا (20:114)" },
    { ar: "ذِكْر", tr: "Dhikr", fr: "Rappel, invocation", root: "ذ-ك-ر", cat: "Actions", ex: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ (13:28)" },
    { ar: "سَمَاء", tr: "Samā'", fr: "Ciel", root: "س-م-و", cat: "Nature", ex: "وَالسَّمَاءَ رَفَعَهَا (55:7)" },
    { ar: "أَرْض", tr: "Arḍ", fr: "Terre", root: "أ-ر-ض", cat: "Nature", ex: "هُوَ الَّذِي جَعَلَ لَكُمُ الْأَرْضَ ذَلُولًا (67:15)" },
    { ar: "حِكْمَة", tr: "Ḥikma", fr: "Sagesse", root: "ح-ك-م", cat: "Guidance", ex: "يُؤْتِي الْحِكْمَةَ مَن يَشَاءُ (2:269)" },
    { ar: "تَوْبَة", tr: "Tawba", fr: "Repentir, retour vers Allah", root: "ت-و-ب", cat: "Actions", ex: "إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ (2:222)" },
    { ar: "سَلَام", tr: "Salām", fr: "Paix, sérénité", root: "س-ل-م", cat: "Attributs", ex: "سَلَامٌ قَوْلًا مِّن رَّبٍّ رَّحِيمٍ (36:58)" },
    { ar: "يَقِين", tr: "Yaqīn", fr: "Certitude absolue", root: "ي-ق-ن", cat: "Foi", ex: "وَاعْبُدْ رَبَّكَ حَتَّىٰ يَأْتِيَكَ الْيَقِينُ (15:99)" },
    { ar: "رَبّ", tr: "Rabb", fr: "Seigneur, Éducateur", root: "ر-ب-ب", cat: "Attributs", ex: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ (1:2)" },
    { ar: "مَلِك", tr: "Malik", fr: "Souverain, Roi", root: "م-ل-ك", cat: "Attributs", ex: "مَلِكِ النَّاسِ (114:2)" },
    { ar: "حَقّ", tr: "Ḥaqq", fr: "Vérité, droit", root: "ح-ق-ق", cat: "Foi", ex: "وَقُلْ جَاءَ الْحَقُّ (17:81)" },
    { ar: "صِرَاط", tr: "Ṣirāṭ", fr: "Chemin, voie droite", root: "ص-ر-ط", cat: "Guidance", ex: "اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ (1:6)" },
    { ar: "كِتَاب", tr: "Kitāb", fr: "Livre, Écriture", root: "ك-ت-ب", cat: "Guidance", ex: "ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ (2:2)" },
    { ar: "آيَة", tr: "Āya", fr: "Verset, signe", root: "أ-ي-ي", cat: "Guidance", ex: "تِلْكَ آيَاتُ الْكِتَابِ الْحَكِيمِ (10:1)" },
    { ar: "دُعَاء", tr: "Du'ā'", fr: "Invocation, prière du cœur", root: "د-ع-و", cat: "Actions", ex: "ادْعُونِي أَسْتَجِبْ لَكُمْ (40:60)" },
    { ar: "صَلَاة", tr: "Ṣalāh", fr: "Prière rituelle", root: "ص-ل-و", cat: "Actions", ex: "وَأَقِيمُوا الصَّلَاةَ (2:43)" },
    { ar: "زَكَاة", tr: "Zakāh", fr: "Aumône purificatrice", root: "ز-ك-و", cat: "Actions", ex: "وَآتُوا الزَّكَاةَ (2:43)" },
    { ar: "جَنَّة", tr: "Janna", fr: "Paradis, jardin", root: "ج-ن-ن", cat: "Nature", ex: "وَجَنَّاتٍ تَجْرِي مِن تَحْتِهَا الْأَنْهَارُ (2:25)" },
    { ar: "مَاء", tr: "Mā'", fr: "Eau", root: "م-و-ه", cat: "Nature", ex: "وَجَعَلْنَا مِنَ الْمَاءِ كُلَّ شَيْءٍ حَيٍّ (21:30)" },
    { ar: "شَمْس", tr: "Shams", fr: "Soleil", root: "ش-م-س", cat: "Nature", ex: "وَالشَّمْسِ وَضُحَاهَا (91:1)" },
    { ar: "قَمَر", tr: "Qamar", fr: "Lune", root: "ق-م-ر", cat: "Nature", ex: "وَالْقَمَرِ إِذَا تَلَاهَا (91:2)" },
    { ar: "لَيْل", tr: "Layl", fr: "Nuit", root: "ل-ي-ل", cat: "Nature", ex: "وَاللَّيْلِ إِذَا يَغْشَىٰ (92:1)" },
    { ar: "نَهَار", tr: "Nahār", fr: "Jour", root: "ن-ه-ر", cat: "Nature", ex: "وَالنَّهَارِ إِذَا تَجَلَّىٰ (92:2)" },
    { ar: "عَدْل", tr: "'Adl", fr: "Justice, équité", root: "ع-د-ل", cat: "Actions", ex: "إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ (16:90)" },
    { ar: "مَغْفِرَة", tr: "Maghfira", fr: "Pardon", root: "غ-ف-ر", cat: "Attributs", ex: "وَمَغْفِرَةٌ وَأَجْرٌ عَظِيمٌ (48:29)" },
    { ar: "تَوَكُّل", tr: "Tawakkul", fr: "Confiance en Allah", root: "و-ك-ل", cat: "Foi", ex: "وَعَلَى اللَّهِ فَلْيَتَوَكَّلِ الْمُؤْمِنُونَ (5:11)" },
    { ar: "إِحْسَان", tr: "Iḥsān", fr: "Excellence, bienfaisance", root: "ح-س-ن", cat: "Actions", ex: "إِنَّ اللَّهَ يُحِبُّ الْمُحْسِنِينَ (2:195)" },
    { ar: "بَصِيرَة", tr: "Baṣīra", fr: "Clairvoyance, discernement", root: "ب-ص-ر", cat: "Guidance", ex: "عَلَىٰ بَصِيرَةٍ أَنَا وَمَنِ اتَّبَعَنِي (12:108)" }
  ];

  const COMPLETE_VERSE_GAMES = [
    { q: "بِسْمِ اللَّهِ الرَّحْمَٰنِ ...", answer: "الرَّحِيمِ", options: ["الرَّحِيمِ", "الْعَالَمِينَ", "الْحَكِيمِ", "الْعَظِيمِ"] },
    { q: "قُلْ هُوَ اللَّهُ ...", answer: "أَحَدٌ", options: ["أَحَدٌ", "الصَّمَدُ", "الْفَلَقِ", "النَّاسِ"] },
    { q: "فَإِنَّ مَعَ الْعُسْرِ ...", answer: "يُسْرًا", options: ["يُسْرًا", "صَبْرًا", "نُورًا", "خَيْرًا"] },
    { q: "وَقُل رَّبِّ زِدْنِي ...", answer: "عِلْمًا", options: ["عِلْمًا", "مَالًا", "رِزْقًا", "حِلْمًا"] },
    { q: "الْحَمْدُ لِلَّهِ رَبِّ ...", answer: "الْعَالَمِينَ", options: ["الْعَالَمِينَ", "النَّاسِ", "الْفَلَقِ", "الْمُسْتَقِيمِ"] },
    { q: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ ...", answer: "نَسْتَعِينُ", options: ["نَسْتَعِينُ", "نَحْمَدُ", "نَسْتَغْفِرُ", "نَشْكُرُ"] },
    { q: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ ...", answer: "الْقُلُوبُ", options: ["الْقُلُوبُ", "النُّفُوسُ", "الْعُقُولُ", "الصُّدُورُ"] },
    { q: "إِنَّ اللَّهَ مَعَ ...", answer: "الصَّابِرِينَ", options: ["الصَّابِرِينَ", "الْمُسَافِرِينَ", "النَّائِمِينَ", "السَّائِلِينَ"] },
    { q: "وَالْعَصْرِ • إِنَّ الْإِنسَانَ لَفِي ...", answer: "خُسْرٍ", options: ["خُسْرٍ", "نُورٍ", "صَبْرٍ", "فَجْرٍ"] },
    { q: "قُلْ أَعُوذُ بِرَبِّ ...", answer: "الْفَلَقِ", options: ["الْفَلَقِ", "الْقَلَمِ", "الْعَصْرِ", "الْقَدْرِ"] }
  ];

  /* Azkar (Matin, Soir, Avant de dormir) */
  const DEFAULT_AZKAR_MOMENTS = [
    { id: "matin", label: "Matin", icon: "🌅", builtin: true },
    { id: "soir", label: "Soir", icon: "🌇", builtin: true },
    { id: "sommeil", label: "Avant de dormir", icon: "🌙", builtin: true },
    { id: "apres_priere", label: "Après la prière", icon: "🕌", builtin: true }
  ];

  const DEFAULT_AZKAR = {
    matin: [
      { id: "m1", title: "Ayat al-Kursi", ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ", fr: "Allah ! Point de divinité à part Lui, le Vivant, Celui qui subsiste par Lui-même.", target: 1 },
      { id: "m2", title: "Sourate Al-Ikhlas", ar: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ", fr: "Dis : Il est Allah, Unique. Allah, le Seul à être imploré...", target: 3 },
      { id: "m3", title: "Sourate Al-Falaq", ar: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ", fr: "Dis : Je cherche protection auprès du Seigneur de l'aube naissante...", target: 3 },
      { id: "m4", title: "Sourate An-Nas", ar: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ", fr: "Dis : Je cherche protection auprès du Seigneur des hommes...", target: 3 },
      { id: "m5", title: "Louange matinale", ar: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ", fr: "Nous voici au matin et le royaume appartient à Allah, louange à Allah.", target: 1 },
      { id: "m6", title: "Entrée dans le matin", ar: "اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ", fr: "Ô Allah, c'est par Toi que nous entrons dans le matin, que nous vivons et mourons, et vers Toi est la résurrection.", target: 1 },
      { id: "m7", title: "Sayyid al-Istighfar", ar: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ", fr: "Ô Allah, Tu es mon Seigneur, point de divinité à part Toi. Tu m'as créé et je suis Ton serviteur...", target: 1 },
      { id: "m8", title: "Protection du matin", ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", fr: "Au nom d'Allah, tel qu'avec Son nom rien ne peut nuire ni sur terre ni dans le ciel.", target: 3 },
      { id: "m9", title: "Satisfaction en Islam", ar: "رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", fr: "Je suis satisfait d'Allah comme Seigneur, de l'Islam comme religion et de Muhammad comme Prophète.", target: 3 },
      { id: "m10", title: "Allah me suffit", ar: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", fr: "Allah me suffit, point de divinité à part Lui. En Lui je place ma confiance.", target: 7 },
      { id: "m11", title: "Demande de santé", ar: "اللَّهُمَّ عَافِنِي فِي بَدَنِي اللَّهُمَّ عَافِنِي فِي سَمْعِي اللَّهُمَّ عَافِنِي فِي بَصَرِي", fr: "Ô Allah, accorde-moi la santé dans mon corps, mon ouïe et ma vue.", target: 3 },
      { id: "m12", title: "Savoir utile & subsistance", ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا", fr: "Ô Allah, je Te demande un savoir utile, une subsistance licite et une œuvre agréée.", target: 1 },
      { id: "m13", title: "Pardon et préservation", ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ", fr: "Ô Allah, je Te demande le pardon et la préservation ici-bas et dans l'au-delà.", target: 1 },
      { id: "m14", title: "Secours du Vivant", ar: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ", fr: "Ô Vivant, ô Subsistant, par Ta miséricorde j'implore secours, réforme toute ma situation.", target: 1 },
      { id: "m15", title: "Unicité (Tahlil)", ar: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", fr: "Point de divinité sauf Allah, Seul sans associé ; à Lui la royauté et la louange.", target: 10 },
      { id: "m16", title: "SubhanAllahi wa bihamdihi", ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", fr: "Gloire et louange à Allah.", target: 100 }
    ],
    soir: [
      { id: "s1", title: "Ayat al-Kursi", ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ", fr: "Allah ! Point de divinité à part Lui, le Vivant, Celui qui subsiste par Lui-même.", target: 1 },
      { id: "s2", title: "Sourate Al-Ikhlas", ar: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ", fr: "Dis : Il est Allah, Unique...", target: 3 },
      { id: "s3", title: "Sourate Al-Falaq", ar: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ", fr: "Dis : Je cherche protection auprès du Seigneur de l'aube naissante...", target: 3 },
      { id: "s4", title: "Sourate An-Nas", ar: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ", fr: "Dis : Je cherche protection auprès du Seigneur des hommes...", target: 3 },
      { id: "s5", title: "Louange du soir", ar: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ", fr: "Nous voici au soir et le royaume appartient à Allah, louange à Allah.", target: 1 },
      { id: "s6", title: "Entrée dans le soir", ar: "اللَّهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ", fr: "Ô Allah, c'est par Toi que nous entrons dans le soir, vivons et mourons, et vers Toi est le retour.", target: 1 },
      { id: "s7", title: "Sayyid al-Istighfar", ar: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ", fr: "Ô Allah, Tu es mon Seigneur, point de divinité à part Toi. Tu m'as créé et je suis Ton serviteur...", target: 1 },
      { id: "s8", title: "Protection du soir", ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ", fr: "Au nom d'Allah, tel qu'avec Son nom rien ne peut nuire ni sur terre ni dans le ciel.", target: 3 },
      { id: "s9", title: "Paroles parfaites d'Allah", ar: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ", fr: "Je cherche protection auprès des paroles parfaites d'Allah contre le mal de ce qu'Il a créé.", target: 3 },
      { id: "s10", title: "Satisfaction en Islam", ar: "رَضِيتُ بِاللَّهِ رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا", fr: "Je suis satisfait d'Allah comme Seigneur, de l'Islam comme religion et de Muhammad comme Prophète.", target: 3 },
      { id: "s11", title: "Allah me suffit", ar: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ", fr: "Allah me suffit, point de divinité à part Lui. En Lui je place ma confiance.", target: 7 },
      { id: "s12", title: "Demande de santé", ar: "اللَّهُمَّ عَافِنِي فِي بَدَنِي اللَّهُمَّ عَافِنِي فِي سَمْعِي اللَّهُمَّ عَافِنِي فِي بَصَرِي", fr: "Ô Allah, accorde-moi la santé dans mon corps, mon ouïe et ma vue.", target: 3 },
      { id: "s13", title: "Sérénité sur la saine nature", ar: "أَمْسَيْنَا عَلَىٰ فِطْرَةِ الْإِسْلَامِ وَعَلَىٰ كَلِمَةِ الْإِخْلَاصِ", fr: "Nous voici au soir sur la saine nature de l'Islam et sur la parole de sincérité.", target: 1 },
      { id: "s14", title: "Demande de repentir", ar: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ", fr: "Je demande pardon à Allah le Très Grand et je me repens vers Lui.", target: 33 },
      { id: "s15", title: "Prière sur le Prophète", ar: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ", fr: "Ô Allah, prie et salue notre Prophète Muhammad.", target: 10 },
      { id: "s16", title: "SubhanAllahi wa bihamdihi", ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", fr: "Gloire et louange à Allah.", target: 100 }
    ],
    sommeil: [
      { id: "n1", title: "Invocation du sommeil", ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", fr: "C'est en Ton nom, ô Allah, que je meurs et que je vis.", target: 1 },
      { id: "n2", title: "Ayat al-Kursi", ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ", fr: "Protection divine toute la nuit jusqu'au matin.", target: 1 },
      { id: "n3", title: "Deux derniers versets d'Al-Baqara", ar: "آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ", fr: "Ils suffisent à celui qui les récite la nuit (2:285-286).", target: 1 },
      { id: "n4", title: "Sourate Al-Ikhlas", ar: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ", fr: "À souffler dans les mains et passer sur le corps.", target: 3 },
      { id: "n5", title: "Sourate Al-Falaq", ar: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ", fr: "Protection avant de dormir.", target: 3 },
      { id: "n6", title: "Sourate An-Nas", ar: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ", fr: "Protection avant de dormir.", target: 3 },
      { id: "n7", title: "Tasbih de Fatima (SubhanAllah)", ar: "سُبْحَانَ اللَّهِ", fr: "Gloire à Allah (33 fois).", target: 33 },
      { id: "n8", title: "Tahmid (Alhamdulillah)", ar: "الْحَمْدُ لِلَّهِ", fr: "Louange à Allah (33 fois).", target: 33 },
      { id: "n9", title: "Takbir (Allahu Akbar)", ar: "اللَّهُ أَكْبَرُ", fr: "Allah est le Plus Grand (34 fois).", target: 34 },
      { id: "n10", title: "Protection contre le châtiment", ar: "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ", fr: "Ô Allah, préserve-moi de Ton châtiment le Jour où Tu ressusciteras Tes serviteurs.", target: 3 },
      { id: "n11", title: "Louange du repos", ar: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَكَفَانَا وَآوَانَا", fr: "Louange à Allah qui nous a nourris, abreuvés, suffis et abrités.", target: 1 },
      { id: "n12", title: "Confiance à Allah", ar: "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ وَفَوَّضْتُ أَمْرِي إِلَيْكَ", fr: "Ô Allah, je soumets mon âme à Toi et je m'en remets à Toi.", target: 1 },
      { id: "n13", title: "Par Ton nom je me couche", ar: "بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ", fr: "En Ton nom, ô mon Seigneur, je pose mon flanc et par Toi je le relève.", target: 1 },
      { id: "n14", title: "Pardon et protection de l'âme", ar: "اللَّهُمَّ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا لَكَ مَمَاتُهَا وَمَحْيَاهَا", fr: "Ô Allah, Tu as créé mon âme et Tu la reprends ; à Toi sa mort et sa vie.", target: 1 },
      { id: "n15", title: "Demande de pardon", ar: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ", fr: "Je demande pardon à Allah le Très Grand, le Vivant, le Subsistant, et je me repens vers Lui.", target: 3 },
      { id: "n16", title: "Sourate Al-Mulk (rappel)", ar: "تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", fr: "Il est recommandé de réciter sourate Al-Mulk (67) avant de dormir.", target: 1 }
    ],
    apres_priere: [
      { id: "p1", title: "Triple Istighfar", ar: "أَسْتَغْفِرُ اللَّهَ", fr: "Je demande pardon à Allah (3 fois juste après le salut).", target: 3 },
      { id: "p2", title: "Demande de paix", ar: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", fr: "Ô Allah, Tu es la Paix et de Toi vient la paix. Béni sois-Tu, ô Détenteur de majesté et de générosité.", target: 1 },
      { id: "p3", title: "Unicité d'Allah", ar: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", fr: "Point de divinité sauf Allah, Seul sans associé, à Lui la royauté et la louange.", target: 1 },
      { id: "p4", title: "Nul ne peut empêcher Ton don", ar: "اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ وَلَا مُعْطِيَ لِمَا مَنَعْتَ", fr: "Ô Allah, nul ne peut empêcher ce que Tu donnes ni donner ce que Tu retiens.", target: 1 },
      { id: "p5", title: "Aide à l'adoration", ar: "اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ", fr: "Ô Allah, aide-moi à T'évoquer, à Te remercier et à bien T'adorer.", target: 1 },
      { id: "p6", title: "SubhanAllah (Tasbih)", ar: "سُبْحَانَ اللَّهِ", fr: "Gloire à Allah (33 fois).", target: 33 },
      { id: "p7", title: "Alhamdulillah (Tahmid)", ar: "الْحَمْدُ لِلَّهِ", fr: "Louange à Allah (33 fois).", target: 33 },
      { id: "p8", title: "Allahu Akbar (Takbir)", ar: "اللَّهُ أَكْبَرُ", fr: "Allah est le Plus Grand (33 fois).", target: 33 },
      { id: "p9", title: "Clôture du centième", ar: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", fr: "Pour compléter à 100 après les prières.", target: 1 },
      { id: "p10", title: "Ayat al-Kursi", ar: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ", fr: "Celui qui la récite après chaque prière prescrite, seule la mort le sépare du Paradis.", target: 1 },
      { id: "p11", title: "Sourate Al-Ikhlas", ar: "قُلْ هُوَ اللَّهُ أَحَدٌ", fr: "1 fois (3 fois après Fajr et Maghrib).", target: 1 },
      { id: "p12", title: "Sourate Al-Falaq", ar: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", fr: "1 fois (3 fois après Fajr et Maghrib).", target: 1 },
      { id: "p13", title: "Sourate An-Nas", ar: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", fr: "1 fois (3 fois après Fajr et Maghrib).", target: 1 },
      { id: "p14", title: "Savoir, subsistance & œuvre (Fajr)", ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا", fr: "Surtout après la prière du Fajr.", target: 1 },
      { id: "p15", title: "Protection du feu (Fajr/Maghrib)", ar: "اللَّهُمَّ أَجِرْنِي مِنَ النَّارِ", fr: "Ô Allah, préserve-moi du Feu (7 fois après Fajr et Maghrib).", target: 7 },
      { id: "p16", title: "Prière sur le Prophète", ar: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ", fr: "Ô Allah, prie sur Muhammad et sur la famille de Muhammad.", target: 10 }
    ]
  };

  /* Versets inspirants du jour */
  const DAILY_VERSES = [
    { ref: "13:28", ar: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ", fr: "N'est-ce pas par l'évocation d'Allah que se tranquillisent les cœurs ?" },
    { ref: "94:6", ar: "إِنَّ مَعَ الْعُسْرِ يُسْرًا", fr: "À côté de la difficulté est, certes, une facilité." },
    { ref: "20:114", ar: "وَقُل رَّبِّ زِدْنِي عِلْمًا", fr: "Et dis : « Ô mon Seigneur, accroît mes connaissances ! »" },
    { ref: "2:152", ar: "فَاذْكُرُونِي أَذْكُرْكُمْ", fr: "Souvenez-vous de Moi donc, Je vous récompenserai." },
    { ref: "1:5", ar: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", fr: "C'est Toi seul que nous adorons, et c'est Toi seul dont nous implorons secours." }
  ];

  /* Sonneries intégrées synthétisées */
  const BUILTIN_TONES = [
    { id: "builtin:chime", label: "🔔 Carillon doux (intégré)" },
    { id: "builtin:fajr", label: "🌅 Mélodie Fajr (intégré)" },
    { id: "builtin:zen", label: "🎶 Tonalité sereine (intégré)" },
    { id: "surah:1", label: "📖 Sourate Al-Fatiha (Audio)" },
    { id: "surah:112", label: "📖 Sourate Al-Ikhlas (Audio)" },
    { id: "surah:67", label: "📖 Sourate Al-Mulk (Audio)" }
  ];

  /* -------------------------------------------------------------------
     Helpers UI
     ------------------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  let toastTimer = null;

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2800);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* -------------------------------------------------------------------
     Navigation par menu dédié ☰
     ------------------------------------------------------------------- */
  const VIEW_TITLES = {
    home: "Accueil",
    quran: "Coran (114 sourates) & Audio",
    memo20: "Méthode 20 min / page",
    quiz: "Révision & Quiz aléatoire",
    games: "Jeux & Arabe coranique",
    dict: "Dictionnaire coranique",
    pitch: "Ton, Rythme & Gamme",
    azkar: "Azkar",
    prayer: "Prières, Calendriers & Qibla",
    alarms: "Alarmes & Sommeil",
    journal: "Journal / Bloc-notes",
    security: "Verrouillage & Sécurité",
    settings: "Paramètres & Hors-ligne"
  };

  function openDrawer() {
    $("drawer").classList.add("open");
    $("drawerBackdrop").classList.remove("hidden");
  }

  function closeDrawer() {
    $("drawer").classList.remove("open");
    $("drawerBackdrop").classList.add("hidden");
  }

  function switchView(viewName) {
    document.querySelectorAll(".view").forEach((el) => el.classList.add("hidden"));
    const target = $("view-" + viewName);
    if (target) target.classList.remove("hidden");

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    $("headerSubtitle").textContent = VIEW_TITLES[viewName] || "KG-Coran";
    closeDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $("menuOpenBtn").addEventListener("click", openDrawer);
  $("homeOpenMenuBtn").addEventListener("click", openDrawer);
  $("menuCloseBtn").addEventListener("click", closeDrawer);
  $("drawerBackdrop").addEventListener("click", closeDrawer);
  $("drawerNav").addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-item");
    if (btn && btn.dataset.view) switchView(btn.dataset.view);
  });

  /* -------------------------------------------------------------------
     Double calendrier (Grégorien & Hégirien) + Verset du jour
     ------------------------------------------------------------------- */
  function getDatesText() {
    const now = new Date();
    const greg = new Intl.DateTimeFormat("fr-FR", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(now);

    let hijri = "";
    try {
      hijri = new Intl.DateTimeFormat("fr-TN-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(now);
    } catch (e) {
      hijri = "Calendrier Hégirien";
    }
    return { greg, hijri };
  }

  function renderHomeInfo() {
    const { greg, hijri } = getDatesText();
    $("homeGregDate").textContent = greg;
    $("homeHijriDate").textContent = hijri;
    $("prayerGregDate").textContent = greg;
    $("prayerHijriDate").textContent = hijri;

    const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_VERSES.length;
    const v = DAILY_VERSES[dayIndex];
    $("dailyVerseRef").textContent = v.ref;
    $("dailyVerseAr").textContent = v.ar;
    $("dailyVerseFr").textContent = "« " + v.fr + " »";
  }

  /* -------------------------------------------------------------------
     Module Coran (114 sourates), Modes de lecture & Hors-ligne
     ------------------------------------------------------------------- */
  let favorites = safeStorage.get("kgc_favs", [1, 36, 67, 112]);
  let offlineTexts = safeStorage.get("kgc_offline_texts", {});
  let lastRead = safeStorage.get("kgc_last_read", { surah: 1, reciter: "ar.alafasy" });
  let quranFilter = "all";
  let readMode = "both";
  let currentSurahNum = null;

  function populateReciters() {
    const sel = $("reciterSelect");
    sel.innerHTML = RECITERS.map(
      (r) => `<option value="${r.id}">${escapeHtml(r.name)}</option>`
    ).join("");
    sel.value = lastRead.reciter || RECITERS[0].id;
    sel.addEventListener("change", () => {
      lastRead.reciter = sel.value;
      safeStorage.set("kgc_last_read", lastRead);
    });
  }

  function isSurahOffline(num) {
    return Boolean(BUILTIN_SURAHS[num] || offlineTexts[num]);
  }

  function renderSurahList() {
    const q = $("quranSearch").value.trim().toLowerCase();
    const list = SURAHS.filter((s) => {
      const matchSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.arabic.includes(q) ||
        String(s.number) === q;
      const matchFilter =
        quranFilter === "all" ||
        (quranFilter === "fav" && favorites.includes(s.number)) ||
        (quranFilter === "offline" && isSurahOffline(s.number)) ||
        s.revelation === quranFilter;
      return matchSearch && matchFilter;
    });

    $("surahCountLabel").textContent =
      list.length + " sourate" + (list.length > 1 ? "s" : "");
    $("offlineCountLabel").textContent = String(
      Object.keys(BUILTIN_SURAHS).length + Object.keys(offlineTexts).length
    );

    $("surahList").innerHTML = list.length
      ? list
          .map((s) => {
            const fav = favorites.includes(s.number) ? " ★" : "";
            const off = isSurahOffline(s.number)
              ? ' <span class="badge badge-ok" style="margin-left:4px;">Hors-ligne</span>'
              : "";
            return `<div class="surah-item" data-num="${s.number}">
              <div class="surah-num">${s.number}</div>
              <div class="surah-info">
                <div class="surah-name">${escapeHtml(s.name)}${fav}${off}</div>
                <div class="surah-meta">${s.revelation} • ${s.ayahs} versets</div>
              </div>
              <div class="surah-ar">${s.arabic}</div>
            </div>`;
          })
          .join("")
      : '<div class="card" style="text-align:center;color:var(--text-muted);">Aucune sourate trouvée.</div>';
  }

  async function fetchSurahVerses(num) {
    if (offlineTexts[num]) return offlineTexts[num];
    if (BUILTIN_SURAHS[num]) return BUILTIN_SURAHS[num];

    const url = `https://api.alquran.cloud/v1/surah/${num}/editions/quran-uthmani,fr.hamidullah`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Réseau indisponible");
    const json = await res.json();
    const arList = json.data[0].ayahs;
    const frList = json.data[1].ayahs;
    const verses = arList.map((a, i) => [a.text, frList[i] ? frList[i].text : ""]);
    return verses;
  }

  function renderVersesHtml(num, verses) {
    const showBismillah = num !== 1 && num !== 9;
    const modeClass = readMode === "memo" ? "memorize-blur" : "";
    const arOnly = readMode === "ar";
    return (
      (showBismillah ? '<div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' : "") +
      verses
        .map(
          (v, idx) => `<div class="ayah-card ${modeClass}" data-ayah="${idx + 1}">
            <div class="ayah-top">
              <div class="row-wrap" style="gap:6px;">
                <span class="badge">${num}:${idx + 1}</span>
                <button class="btn btn-sm" style="padding:3px 8px;font-size:11px;" data-playayah="${idx + 1}" type="button" title="Écouter & répéter ce verset">▶ Verset</button>
              </div>
              ${readMode === "memo" ? '<span style="font-size:11px;color:var(--text-muted);">Toucher pour révéler</span>' : ""}
            </div>
            <p class="ayah-ar">${escapeHtml(v[0])}</p>
            ${arOnly ? "" : `<p class="ayah-fr">${escapeHtml(v[1])}</p>`}
          </div>`
        )
        .join("")
    );
  }

  let currentVerses = [];

  async function openSurah(num) {
    const meta = SURAHS.find((s) => s.number === Number(num));
    if (!meta) return;
    currentSurahNum = meta.number;
    lastRead.surah = meta.number;
    safeStorage.set("kgc_last_read", lastRead);

    $("quranListPanel").classList.add("hidden");
    $("quranReaderPanel").classList.remove("hidden");
    $("quranBackToList").classList.remove("hidden");
    $("readerTitle").textContent = `${meta.number}. ${meta.name}`;
    $("readerMeta").textContent = `${meta.arabic} • ${meta.revelation} • ${meta.ayahs} versets`;
    $("repStartAyah").value = "1";
    $("repStartAyah").max = String(meta.ayahs);
    $("repEndAyah").value = String(meta.ayahs);
    $("repEndAyah").max = String(meta.ayahs);
    updateReaderFavBtn();

    const status = $("readerStatus");
    status.classList.add("hidden");
    $("readerVerses").innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-muted);">Chargement des versets...</div>';

    try {
      currentVerses = await fetchSurahVerses(meta.number);
      $("readerVerses").innerHTML = renderVersesHtml(meta.number, currentVerses);
    } catch (e) {
      currentVerses = [];
      status.classList.remove("hidden");
      status.textContent = "Connexion Internet requise pour charger cette sourate la première fois. Utilisez « Sauver texte » dès qu'elle est ouverte pour la garder hors-ligne.";
      $("readerVerses").innerHTML = `<div style="text-align:center;padding:20px;">
        <div class="surah-ar" style="font-size:32px;margin-bottom:8px;">${meta.arabic}</div>
        <p style="font-size:13px;color:var(--text-muted);">Les sourates Al-Fatiha, Al-Asr, Al-Kawthar, An-Nasr, Al-Ikhlas, Al-Falaq et An-Nas sont disponibles immédiatement hors-ligne.</p>
      </div>`;
    }
  }

  function updateReaderFavBtn() {
    const isFav = favorites.includes(currentSurahNum);
    $("readerFavBtn").textContent = isFav ? "★ Favori" : "☆ Favori";
  }

  $("quranSearch").addEventListener("input", renderSurahList);
  document.querySelectorAll("[data-qfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      quranFilter = btn.dataset.qfilter;
      document.querySelectorAll("[data-qfilter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderSurahList();
    });
  });

  $("surahList").addEventListener("click", (e) => {
    const item = e.target.closest(".surah-item");
    if (item) openSurah(Number(item.dataset.num));
  });

  $("quranBackToList").addEventListener("click", () => {
    $("quranReaderPanel").classList.add("hidden");
    $("quranListPanel").classList.remove("hidden");
    $("quranBackToList").classList.add("hidden");
    renderSurahList();
  });

  $("readerFavBtn").addEventListener("click", () => {
    if (!currentSurahNum) return;
    const idx = favorites.indexOf(currentSurahNum);
    if (idx >= 0) favorites.splice(idx, 1);
    else favorites.push(currentSurahNum);
    safeStorage.set("kgc_favs", favorites);
    updateReaderFavBtn();
  });

  document.querySelectorAll("[data-readmode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      readMode = btn.dataset.readmode;
      document.querySelectorAll("[data-readmode]").forEach((b) => b.classList.toggle("active", b === btn));
      if (currentSurahNum && currentVerses.length) {
        $("readerVerses").innerHTML = renderVersesHtml(currentSurahNum, currentVerses);
      }
    });
  });

  $("readerVerses").addEventListener("click", (e) => {
    const playBtn = e.target.closest("[data-playayah]");
    if (playBtn && currentSurahNum) {
      e.stopPropagation();
      const ayahNum = Number(playBtn.dataset.playayah);
      const repPer = Math.max(1, Number($("repPerAyah").value) || 1);
      startAyahSequence(currentSurahNum, ayahNum, ayahNum, repPer, 1, $("reciterSelect").value);
      return;
    }
    const card = e.target.closest(".memorize-blur");
    if (card) card.classList.toggle("revealed");
  });

  $("readerDownloadTextBtn").addEventListener("click", async () => {
    if (!currentSurahNum) return;
    try {
      const verses = currentVerses.length ? currentVerses : await fetchSurahVerses(currentSurahNum);
      offlineTexts[currentSurahNum] = verses;
      safeStorage.set("kgc_offline_texts", offlineTexts);
      showToast("Sourate sauvegardée hors-ligne ✓");
      renderSurahList();
    } catch (e) {
      showToast("Connexion requise pour sauvegarder.");
    }
  });

  $("homeResumeBtn").addEventListener("click", () => {
    switchView("quran");
    openSurah(lastRead.surah || 1);
  });

  /* -------------------------------------------------------------------
     Lecteur Audio Persistant + Répétition verset & intervalle
     (MediaSession écran verrouillé + bitrates officiels CDN)
     ------------------------------------------------------------------- */
  const audioEl = $("audioEl");
  const audioBar = $("audioBar");
  let currentAudioSurah = null;
  let audioPositions = safeStorage.get("kgc_audio_pos", {});
  let repeatState = null; // null = mode sourate complète, sinon mode verset par verset

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function getReciterObj(reciterId) {
    return RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  }

  function getGlobalAyah(surahNum, ayahNum) {
    let g = 0;
    for (let i = 0; i < surahNum - 1; i++) g += SURAHS[i].ayahs;
    return g + ayahNum;
  }

  function getSurahAudioUrl(num, reciterId) {
    const rec = getReciterObj(reciterId);
    return `https://cdn.islamic.network/quran/audio-surah/${rec.kbps}/${rec.id}/${num}.mp3`;
  }

  function getAyahAudioUrl(surahNum, ayahNum, reciterId) {
    const rec = getReciterObj(reciterId);
    const globalNum = getGlobalAyah(surahNum, ayahNum);
    return `https://cdn.islamic.network/quran/audio/${rec.kbps}/${rec.id}/${globalNum}.mp3`;
  }

  function highlightActiveAyah(ayahNum) {
    document.querySelectorAll("#readerVerses .ayah-card.playing").forEach((el) => el.classList.remove("playing"));
    if (!ayahNum) return;
    const card = document.querySelector(`#readerVerses .ayah-card[data-ayah="${ayahNum}"]`);
    if (card) {
      card.classList.add("playing");
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function playCurrentRepeatAyah() {
    if (!repeatState) return;
    const { surahNum, curAyah, ayahRep, perAyah, rangeRep, totalRange, reciterId } = repeatState;
    const meta = SURAHS[surahNum - 1];
    const rec = getReciterObj(reciterId);

    currentAudioSurah = surahNum;
    audioEl.loop = false;
    audioEl.src = getAyahAudioUrl(surahNum, curAyah, rec.id);
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
    audioBar.classList.remove("hidden");
    document.body.classList.add("has-audio");

    $("audioTitle").textContent = `${meta.name} ${surahNum}:${curAyah} — Rep. ${ayahRep}/${perAyah}`;
    $("audioSub").textContent = `${rec.name} • Passage ${rangeRep}/${totalRange}`;
    highlightActiveAyah(curAyah);

    audioEl.play().then(() => {
      $("audioPlayPauseBtn").textContent = "⏸";
      updateMediaSession(meta, rec, `Verset ${surahNum}:${curAyah} (${ayahRep}/${perAyah})`);
    }).catch(() => {
      showToast(`Audio indisponible pour ${rec.name} (vérifiez la connexion).`);
    });
  }

  function startAyahSequence(surahNum, startAyah, endAyah, perAyah, totalRange, reciterId) {
    const meta = SURAHS[surahNum - 1];
    if (!meta) return;
    let s = Math.max(1, Math.min(meta.ayahs, Number(startAyah) || 1));
    let e = Math.max(1, Math.min(meta.ayahs, Number(endAyah) || meta.ayahs));
    if (s > e) { const t = s; s = e; e = t; }

    repeatState = {
      surahNum,
      startAyah: s,
      endAyah: e,
      curAyah: s,
      ayahRep: 1,
      perAyah: Math.max(1, Math.min(50, Number(perAyah) || 1)),
      rangeRep: 1,
      totalRange: Math.max(1, Math.min(50, Number(totalRange) || 1)),
      reciterId
    };
    playCurrentRepeatAyah();
  }

  function playSurahAudio(num, reciterId) {
    const meta = SURAHS.find((s) => s.number === Number(num));
    if (!meta) return;
    const rec = getReciterObj(reciterId);
    repeatState = null;
    highlightActiveAyah(null);
    currentAudioSurah = meta.number;

    const fullUrl = getSurahAudioUrl(meta.number, rec.id);
    audioEl.src = fullUrl;
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
    audioBar.classList.remove("hidden");
    document.body.classList.add("has-audio");
    $("audioTitle").textContent = `${meta.number}. ${meta.name} — ${meta.arabic}`;
    $("audioSub").textContent = rec.name;

    const savedPos = Number(audioPositions[meta.number]) || 0;
    const onMeta = () => {
      if (!repeatState && savedPos > 3 && savedPos < (audioEl.duration || Infinity) - 3) {
        audioEl.currentTime = savedPos;
      }
      audioEl.removeEventListener("loadedmetadata", onMeta);
    };
    audioEl.addEventListener("loadedmetadata", onMeta);

    audioEl.play().then(() => {
      $("audioPlayPauseBtn").textContent = "⏸";
      updateMediaSession(meta, rec);
    }).catch(() => {
      // Fallback automatique vers la lecture verset par verset si le MP3 complet échoue
      showToast("Passage en lecture verset par verset...");
      startAyahSequence(meta.number, 1, meta.ayahs, 1, 1, rec.id);
    });
  }

  function updateMediaSession(meta, rec, customSubtitle) {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: customSubtitle ? `${meta.name} — ${customSubtitle}` : `${meta.number}. ${meta.name}`,
        artist: rec.name,
        album: "KG-Coran — # Kele-GN #"
      });
      navigator.mediaSession.setActionHandler("play", () => audioEl.play());
      navigator.mediaSession.setActionHandler("pause", () => audioEl.pause());
      navigator.mediaSession.setActionHandler("previoustrack", () => $("audioPrevBtn").click());
      navigator.mediaSession.setActionHandler("nexttrack", () => $("audioNextBtn").click());
    } catch (e) {}
  }

  audioEl.addEventListener("error", () => {
    // Si l'URL sourate complète échoue (ex. certains récitateurs), bascule automatiquement verset par verset
    if (!repeatState && currentAudioSurah) {
      const meta = SURAHS[currentAudioSurah - 1];
      if (meta) {
        showToast("Source sourate indisponible — bascule verset par verset.");
        startAyahSequence(meta.number, 1, meta.ayahs, 1, 1, $("reciterSelect").value);
      }
    }
  });

  $("readerPlayBtn").addEventListener("click", () => {
    if (currentSurahNum) playSurahAudio(currentSurahNum, $("reciterSelect").value);
  });

  $("readerPlayRepeatBtn").addEventListener("click", () => {
    if (!currentSurahNum) return;
    startAyahSequence(
      currentSurahNum,
      $("repStartAyah").value,
      $("repEndAyah").value,
      $("repPerAyah").value,
      $("repRange").value,
      $("reciterSelect").value
    );
  });

  $("readerDownloadAudioBtn").addEventListener("click", async () => {
    if (!currentSurahNum) return;
    const url = getSurahAudioUrl(currentSurahNum, $("reciterSelect").value);
    try {
      const cache = await caches.open("kg-coran-audio-v1");
      showToast("Téléchargement audio en cours...");
      await cache.add(url);
      showToast("Audio téléchargé hors-ligne ✓");
    } catch (e) {
      showToast("Téléchargement audio impossible (essayez un autre récitateur ou vérifiez la connexion).");
    }
  });

  $("audioPrevBtn").addEventListener("click", () => {
    if (repeatState) {
      if (repeatState.curAyah > repeatState.startAyah) {
        repeatState.curAyah -= 1;
        repeatState.ayahRep = 1;
      }
      playCurrentRepeatAyah();
      return;
    }
    if (currentAudioSurah && currentAudioSurah > 1) {
      playSurahAudio(currentAudioSurah - 1, $("reciterSelect").value);
    }
  });

  $("audioNextBtn").addEventListener("click", () => {
    if (repeatState) {
      if (repeatState.curAyah < repeatState.endAyah) {
        repeatState.curAyah += 1;
        repeatState.ayahRep = 1;
        playCurrentRepeatAyah();
      } else {
        showToast("Fin de l'intervalle.");
      }
      return;
    }
    if (currentAudioSurah && currentAudioSurah < 114) {
      playSurahAudio(currentAudioSurah + 1, $("reciterSelect").value);
    }
  });

  $("audioPlayPauseBtn").addEventListener("click", () => {
    if (audioEl.paused) audioEl.play().catch(() => {});
    else audioEl.pause();
  });

  audioEl.addEventListener("play", () => { $("audioPlayPauseBtn").textContent = "⏸"; });
  audioEl.addEventListener("pause", () => { $("audioPlayPauseBtn").textContent = "▶"; });
  audioEl.addEventListener("ended", () => {
    if (repeatState) {
      if (repeatState.ayahRep < repeatState.perAyah) {
        repeatState.ayahRep += 1;
        playCurrentRepeatAyah();
      } else if (repeatState.curAyah < repeatState.endAyah) {
        repeatState.curAyah += 1;
        repeatState.ayahRep = 1;
        playCurrentRepeatAyah();
      } else if (repeatState.rangeRep < repeatState.totalRange) {
        repeatState.rangeRep += 1;
        repeatState.curAyah = repeatState.startAyah;
        repeatState.ayahRep = 1;
        playCurrentRepeatAyah();
      } else {
        repeatState = null;
        highlightActiveAyah(null);
        showToast("Répétition terminée — MashaAllah ✓");
      }
      return;
    }

    if (currentAudioSurah) {
      delete audioPositions[currentAudioSurah];
      safeStorage.set("kgc_audio_pos", audioPositions);
    }
    if (audioEl.loop) return;
    if (currentAudioSurah && currentAudioSurah < 114) {
      playSurahAudio(currentAudioSurah + 1, $("reciterSelect").value);
    }
  });

  let lastSavedSec = 0;
  audioEl.addEventListener("timeupdate", () => {
    if (audioEl.duration) {
      $("audioSeek").value = String((audioEl.currentTime / audioEl.duration) * 100);
      $("audioTimeLabel").textContent = `${fmtTime(audioEl.currentTime)} / ${fmtTime(audioEl.duration)}`;
      if (!repeatState && currentAudioSurah && Math.abs(audioEl.currentTime - lastSavedSec) >= 5) {
        lastSavedSec = audioEl.currentTime;
        audioPositions[currentAudioSurah] = Math.floor(audioEl.currentTime);
        safeStorage.set("kgc_audio_pos", audioPositions);
      }
    }
  });

  $("audioSeek").addEventListener("input", () => {
    if (audioEl.duration) {
      audioEl.currentTime = (Number($("audioSeek").value) / 100) * audioEl.duration;
    }
  });

  $("audioSpeedSelect").addEventListener("change", () => {
    audioEl.playbackRate = Number($("audioSpeedSelect").value) || 1;
  });

  $("audioLoopBtn").addEventListener("click", () => {
    audioEl.loop = !audioEl.loop;
    $("audioLoopBtn").style.borderColor = audioEl.loop ? "var(--gold)" : "var(--border)";
    showToast(audioEl.loop ? "Répétition activée" : "Répétition désactivée");
  });

  $("audioCloseBtn").addEventListener("click", () => {
    audioEl.pause();
    repeatState = null;
    highlightActiveAyah(null);
    audioBar.classList.add("hidden");
    document.body.classList.remove("has-audio");
  });

  /* -------------------------------------------------------------------
     Module Méthode 20 min / page
     ------------------------------------------------------------------- */
  const MEMO_STEPS = [
    { name: "1. Écoute & compréhension", secs: 300 },
    { name: "2. Répétition guidée", secs: 420 },
    { name: "3. Récitation sans regarder", secs: 300 },
    { name: "4. Consolidation finale", secs: 180 }
  ];
  const MEMO_TOTAL = 1200;
  let memoRemaining = MEMO_TOTAL;
  let memoInterval = null;
  let memoCompleted = safeStorage.get("kgc_memo_pages", 0);

  function updateMemoUI() {
    const mins = String(Math.floor(memoRemaining / 60)).padStart(2, "0");
    const secs = String(memoRemaining % 60).padStart(2, "0");
    $("memoTimerDisplay").textContent = `${mins}:${secs}`;
    const elapsed = MEMO_TOTAL - memoRemaining;
    $("memoProgressFill").style.width = Math.min(100, (elapsed / MEMO_TOTAL) * 100) + "%";
    $("memoCompletedBadge").textContent = `${memoCompleted} page${memoCompleted > 1 ? "s" : ""}`;

    let acc = 0;
    let activeIdx = 0;
    $("memoStepList").innerHTML = MEMO_STEPS.map((st, idx) => {
      const start = acc;
      acc += st.secs;
      const isAct = elapsed >= start && elapsed < acc;
      if (isAct) activeIdx = idx;
      return `<div class="step-row ${isAct ? "active" : ""}">
        <span>${st.name}</span>
        <span>${st.secs / 60} min</span>
      </div>`;
    }).join("");
    $("memoStepTitle").textContent = MEMO_STEPS[activeIdx].name;
  }

  $("memoStartBtn").addEventListener("click", () => {
    if (memoInterval) return;
    memoInterval = setInterval(() => {
      if (memoRemaining <= 0) {
        clearInterval(memoInterval);
        memoInterval = null;
        memoCompleted += 1;
        safeStorage.set("kgc_memo_pages", memoCompleted);
        playSynthTone("chime");
        showToast("MashaAllah ! Session de 20 min terminée 🎉");
        updateMemoUI();
        return;
      }
      memoRemaining -= 1;
      updateMemoUI();
    }, 1000);
  });

  $("memoPauseBtn").addEventListener("click", () => {
    clearInterval(memoInterval);
    memoInterval = null;
  });

  $("memoResetBtn").addEventListener("click", () => {
    clearInterval(memoInterval);
    memoInterval = null;
    memoRemaining = MEMO_TOTAL;
    updateMemoUI();
  });

  /* -------------------------------------------------------------------
     Module Suivi des 30 Juz (Lecture & Mémorisation)
     ------------------------------------------------------------------- */
  const JUZ_START = [
    { juz: 1, surah: 1, ayah: 1, ref: "Al-Fatiha 1:1" },
    { juz: 2, surah: 2, ayah: 142, ref: "Al-Baqara 2:142" },
    { juz: 3, surah: 2, ayah: 253, ref: "Al-Baqara 2:253" },
    { juz: 4, surah: 3, ayah: 93, ref: "Ali 'Imran 3:93" },
    { juz: 5, surah: 4, ayah: 24, ref: "An-Nisa 4:24" },
    { juz: 6, surah: 4, ayah: 148, ref: "An-Nisa 4:148" },
    { juz: 7, surah: 5, ayah: 82, ref: "Al-Ma'ida 5:82" },
    { juz: 8, surah: 6, ayah: 111, ref: "Al-An'am 6:111" },
    { juz: 9, surah: 7, ayah: 88, ref: "Al-A'raf 7:88" },
    { juz: 10, surah: 8, ayah: 41, ref: "Al-Anfal 8:41" },
    { juz: 11, surah: 9, ayah: 93, ref: "At-Tawba 9:93" },
    { juz: 12, surah: 11, ayah: 6, ref: "Hud 11:6" },
    { juz: 13, surah: 12, ayah: 53, ref: "Yusuf 12:53" },
    { juz: 14, surah: 15, ayah: 1, ref: "Al-Hijr 15:1" },
    { juz: 15, surah: 17, ayah: 1, ref: "Al-Isra 17:1" },
    { juz: 16, surah: 18, ayah: 75, ref: "Al-Kahf 18:75" },
    { juz: 17, surah: 21, ayah: 1, ref: "Al-Anbiya 21:1" },
    { juz: 18, surah: 23, ayah: 1, ref: "Al-Mu'minun 23:1" },
    { juz: 19, surah: 25, ayah: 21, ref: "Al-Furqan 25:21" },
    { juz: 20, surah: 27, ayah: 56, ref: "An-Naml 27:56" },
    { juz: 21, surah: 29, ayah: 46, ref: "Al-'Ankabut 29:46" },
    { juz: 22, surah: 33, ayah: 31, ref: "Al-Ahzab 33:31" },
    { juz: 23, surah: 36, ayah: 28, ref: "Ya-Sin 36:28" },
    { juz: 24, surah: 39, ayah: 32, ref: "Az-Zumar 39:32" },
    { juz: 25, surah: 41, ayah: 47, ref: "Fussilat 41:47" },
    { juz: 26, surah: 46, ayah: 1, ref: "Al-Ahqaf 46:1" },
    { juz: 27, surah: 51, ayah: 31, ref: "Adh-Dhariyat 51:31" },
    { juz: 28, surah: 58, ayah: 1, ref: "Al-Mujadila 58:1" },
    { juz: 29, surah: 67, ayah: 1, ref: "Al-Mulk 67:1" },
    { juz: 30, surah: 78, ayah: 1, ref: "An-Naba 78:1" }
  ];

  let juzProgress = safeStorage.get("kgc_juz_progress", {});
  let juzFilter = "all";

  function renderJuzTracker() {
    if (!$("juzList")) return;
    const readCount = JUZ_START.filter((j) => juzProgress[j.juz] && juzProgress[j.juz].read).length;
    const memoCount = JUZ_START.filter((j) => juzProgress[j.juz] && juzProgress[j.juz].memo).length;
    $("juzReadBadge").textContent = `${readCount} / 30 lus`;
    $("juzMemoBadge").textContent = `${memoCount} / 30 mém.`;
    $("juzReadBar").style.width = `${Math.round((readCount / 30) * 100)}%`;
    $("juzMemoBar").style.width = `${Math.round((memoCount / 30) * 100)}%`;

    const filtered = JUZ_START.filter((j) => {
      const st = juzProgress[j.juz] || {};
      if (juzFilter === "todo") return !(st.read && st.memo);
      if (juzFilter === "memo") return Boolean(st.memo);
      return true;
    });

    if (!filtered.length) {
      $("juzList").innerHTML = `<div style="text-align:center;font-size:12.5px;color:var(--text-muted);padding:10px 0;">Aucun Juz dans ce filtre.</div>`;
      return;
    }

    $("juzList").innerHTML = filtered
      .map((j) => {
        const st = juzProgress[j.juz] || {};
        return `<div class="prayer-row" style="gap:8px;flex-wrap:wrap;">
          <div>
            <strong>Juz ${j.juz}</strong>
            <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(j.ref)}</div>
          </div>
          <div class="row-wrap" style="gap:6px;">
            <button class="btn btn-sm ${st.read ? "btn-primary" : ""}" data-juzread="${j.juz}" type="button">${st.read ? "✓ Lu" : "Lu"}</button>
            <button class="btn btn-sm ${st.memo ? "btn-gold" : ""}" data-juzmemo="${j.juz}" type="button">${st.memo ? "✓ Mémorisé" : "Mémoriser"}</button>
            <button class="btn btn-sm" data-juzopen="${j.surah}" type="button" title="Ouvrir la sourate de départ">📖</button>
          </div>
        </div>`;
      })
      .join("");
    if (typeof updateHomeStats === "function") updateHomeStats();
  }

  document.querySelectorAll("[data-juzfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      juzFilter = btn.dataset.juzfilter;
      document.querySelectorAll("[data-juzfilter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderJuzTracker();
    });
  });

  if ($("juzList")) {
    $("juzList").addEventListener("click", (e) => {
      const rBtn = e.target.closest("[data-juzread]");
      const mBtn = e.target.closest("[data-juzmemo]");
      const oBtn = e.target.closest("[data-juzopen]");
      if (rBtn) {
        const j = rBtn.dataset.juzread;
        juzProgress[j] = { ...(juzProgress[j] || {}), read: !(juzProgress[j] && juzProgress[j].read) };
        safeStorage.set("kgc_juz_progress", juzProgress);
        triggerHaptic("light");
        renderJuzTracker();
      } else if (mBtn) {
        const j = mBtn.dataset.juzmemo;
        juzProgress[j] = { ...(juzProgress[j] || {}), memo: !(juzProgress[j] && juzProgress[j].memo) };
        safeStorage.set("kgc_juz_progress", juzProgress);
        triggerHaptic("medium");
        renderJuzTracker();
      } else if (oBtn) {
        switchView("quran");
        openSurah(Number(oBtn.dataset.juzopen));
      }
    });
  }

  if ($("juzResetBtn")) {
    $("juzResetBtn").addEventListener("click", () => {
      juzProgress = {};
      safeStorage.set("kgc_juz_progress", juzProgress);
      renderJuzTracker();
      showToast("Progression des 30 Juz réinitialisée.");
    });
  }

  /* -------------------------------------------------------------------
     Module Révision & Quiz aléatoire SANS répétition
     ------------------------------------------------------------------- */
  let revPool = safeStorage.get("kgc_rev_pool", []);
  let revHistory = safeStorage.get("kgc_rev_history", []);
  let lastDrawn = null;

  function populateRevSelects() {
    const opts = SURAHS.map((s) => `<option value="${s.number}">${s.number}. ${escapeHtml(s.name)}</option>`).join("");
    $("revStartSurah").innerHTML = opts;
    $("revEndSurah").innerHTML = opts;
    $("revStartSurah").value = "1";
    $("revEndSurah").value = "1";
    updateRevBadge();
  }

  function buildRevisionPool() {
    let s1 = Number($("revStartSurah").value);
    let a1 = Math.max(1, Number($("revStartAyah").value) || 1);
    let s2 = Number($("revEndSurah").value);
    let a2 = Math.max(1, Number($("revEndAyah").value) || 1);

    if (s1 > s2 || (s1 === s2 && a1 > a2)) {
      const ts = s1; s1 = s2; s2 = ts;
      const ta = a1; a1 = a2; a2 = ta;
    }

    const pool = [];
    for (let s = s1; s <= s2; s++) {
      const meta = SURAHS[s - 1];
      const start = s === s1 ? Math.min(a1, meta.ayahs) : 1;
      const end = s === s2 ? Math.min(a2, meta.ayahs) : meta.ayahs;
      for (let a = start; a <= end; a++) {
        pool.push({ s, a, name: meta.name });
      }
    }

    // Mélange Fisher-Yates
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }

    revPool = pool;
    revHistory = [];
    safeStorage.set("kgc_rev_pool", revPool);
    safeStorage.set("kgc_rev_history", revHistory);
    updateRevBadge();
    showToast(`Session prête : ${revPool.length} questions uniques.`);
  }

  function updateRevBadge() {
    $("revRemainingBadge").textContent = `${revPool.length} question${revPool.length > 1 ? "s" : ""} restante${revPool.length > 1 ? "s" : ""}`;
    $("revHistoryBox").innerHTML = revHistory.length
      ? "<strong>Déjà tirées :</strong> " + revHistory.slice(0, 6).map((h) => `${h.name} ${h.s}:${h.a}`).join(" • ")
      : "";
  }

  $("revBuildPoolBtn").addEventListener("click", buildRevisionPool);
  $("revDrawBtn").addEventListener("click", () => {
    if (!revPool.length) {
      $("revQuestionBox").innerHTML = "Intervalle terminé ou non généré. Cliquez sur <strong>Générer / Réinitialiser la session</strong>.";
      return;
    }
    const item = revPool.pop();
    const target = revPool.length ? revPool[Math.floor(Math.random() * Math.min(3, revPool.length))] : item;
    lastDrawn = item;
    revHistory.unshift(item);
    safeStorage.set("kgc_rev_pool", revPool);
    safeStorage.set("kgc_rev_history", revHistory);

    const endText =
      target.s === item.s && target.a > item.a
        ? `jusqu'au verset <strong>${target.a}</strong>`
        : `jusqu'à <strong>${escapeHtml(target.name)} ${target.s}:${target.a}</strong> (ou la suite du passage)`;

    $("revQuestionBox").innerHTML = `Récitez à partir de <strong style="color:var(--gold-light);">${escapeHtml(item.name)} (${item.s}:${item.a})</strong> ${endText}.`;
    updateRevBadge();
  });

  $("revOpenSurahBtn").addEventListener("click", () => {
    if (lastDrawn) {
      switchView("quran");
      openSurah(lastDrawn.s);
    }
  });

  /* -------------------------------------------------------------------
     Module Jeux & Arabe coranique
     ------------------------------------------------------------------- */
  let gameMode = "meaning";
  let gameScore = safeStorage.get("kgc_game_score", 0);
  let gameCurrentAnswer = "";

  function loadGameQuestion() {
    $("gameScoreBadge").textContent = `Score : ${gameScore}`;
    $("gameFeedback").textContent = "";

    if (gameMode === "complete") {
      const q = COMPLETE_VERSE_GAMES[Math.floor(Math.random() * COMPLETE_VERSE_GAMES.length)];
      gameCurrentAnswer = q.answer;
      $("gamePrompt").innerHTML = `<div class="daily-verse-ar">${q.q}</div><div style="font-size:12.5px;color:var(--text-muted);">Complétez le mot manquant</div>`;
      renderGameOptions([...q.options].sort(() => Math.random() - 0.5), true);
      return;
    }

    const w = DICTIONARY[Math.floor(Math.random() * DICTIONARY.length)];
    if (gameMode === "meaning") {
      gameCurrentAnswer = w.fr;
      $("gamePrompt").innerHTML = `<div class="daily-verse-ar" style="font-size:36px;">${w.ar}</div><div style="color:var(--gold-light);font-weight:700;">${w.tr}</div>`;
      const wrongs = DICTIONARY.filter((d) => d.fr !== w.fr).sort(() => Math.random() - 0.5).slice(0, 3).map((d) => d.fr);
      renderGameOptions([w.fr, ...wrongs].sort(() => Math.random() - 0.5), false);
    } else {
      gameCurrentAnswer = w.root;
      $("gamePrompt").innerHTML = `<div class="daily-verse-ar" style="font-size:36px;">${w.ar}</div><div style="color:var(--text-muted);font-size:13px;">Quelle est la racine trilitère de ce mot (${w.fr}) ?</div>`;
      const wrongs = DICTIONARY.filter((d) => d.root !== w.root).sort(() => Math.random() - 0.5).slice(0, 3).map((d) => d.root);
      renderGameOptions([w.root, ...wrongs].sort(() => Math.random() - 0.5), true);
    }
  }

  function renderGameOptions(opts, arabicFont) {
    $("gameOptions").innerHTML = opts
      .map(
        (o) => `<button class="btn" data-ans="${escapeHtml(o)}" style="${arabicFont ? "font-family:var(--font-arabic);font-size:20px;" : ""}" type="button">${escapeHtml(o)}</button>`
      )
      .join("");
  }

  $("gameOptions").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.ans === gameCurrentAnswer) {
      gameScore += 10;
      safeStorage.set("kgc_game_score", gameScore);
      $("gameScoreBadge").textContent = `Score : ${gameScore}`;
      $("gameFeedback").innerHTML = '<span style="color:#6ee7b7;">Bonne réponse ! +10 points ✓</span>';
    } else {
      $("gameFeedback").innerHTML = `<span style="color:#fca5a5;">Réponse attendue : ${escapeHtml(gameCurrentAnswer)}</span>`;
    }
  });

  $("gameNextBtn").addEventListener("click", loadGameQuestion);
  document.querySelectorAll("[data-gamemode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      gameMode = btn.dataset.gamemode;
      document.querySelectorAll("[data-gamemode]").forEach((b) => b.classList.toggle("active", b === btn));
      loadGameQuestion();
    });
  });

  /* -------------------------------------------------------------------
     Module Dictionnaire coranique
     ------------------------------------------------------------------- */
  let dictCat = "all";
  function renderDictionary() {
    const q = $("dictSearch").value.trim().toLowerCase();
    const list = DICTIONARY.filter((d) => {
      const mCat = dictCat === "all" || d.cat === dictCat;
      const mQ = !q || d.fr.toLowerCase().includes(q) || d.tr.toLowerCase().includes(q) || d.ar.includes(q) || d.root.includes(q);
      return mCat && mQ;
    });

    $("dictList").innerHTML = list
      .map(
        (d) => `<div class="dict-card">
          <div class="dict-head">
            <div>
              <strong style="color:var(--gold-light);font-size:15px;">${escapeHtml(d.fr)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(d.tr)} • Racine : <strong>${d.root}</strong></div>
            </div>
            <div class="dict-ar">${d.ar}</div>
          </div>
          <div style="margin-top:6px;font-size:12.5px;color:var(--text-muted);direction:rtl;text-align:right;">${d.ex}</div>
        </div>`
      )
      .join("");
  }

  $("dictSearch").addEventListener("input", renderDictionary);
  document.querySelectorAll("[data-dcat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      dictCat = btn.dataset.dcat;
      document.querySelectorAll("[data-dcat]").forEach((b) => b.classList.toggle("active", b === btn));
      renderDictionary();
    });
  });

  /* -------------------------------------------------------------------
     Module Ton, Rythme & Gamme (Microphone Web Audio API)
     ------------------------------------------------------------------- */
  let pitchStream = null;
  let pitchCtx = null;
  let pitchRaf = null;
  const NOTES = ["Do", "Do#", "Ré", "Ré#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];

  function autoCorrelate(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / buf.length);
    if (rms < 0.015) return { hz: -1, rms };

    let bestOffset = -1;
    let bestCorr = 0;
    const maxOffset = Math.min(buf.length - 1, Math.floor(sampleRate / 70));
    for (let offset = Math.floor(sampleRate / 700); offset < maxOffset; offset++) {
      let corr = 0;
      for (let i = 0; i < buf.length - offset; i++) {
        corr += buf[i] * buf[i + offset];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestOffset = offset;
      }
    }
    return bestOffset > 0 ? { hz: sampleRate / bestOffset, rms } : { hz: -1, rms };
  }

  function stopPitch() {
    cancelAnimationFrame(pitchRaf);
    if (pitchStream) pitchStream.getTracks().forEach((t) => t.stop());
    if (pitchCtx) pitchCtx.close().catch(() => {});
    pitchStream = null;
    pitchCtx = null;
    $("pitchStartBtn").classList.remove("hidden");
    $("pitchStopBtn").classList.add("hidden");
  }

  $("pitchStartBtn").addEventListener("click", async () => {
    try {
      pitchStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      pitchCtx = new (window.AudioContext || window.webkitAudioContext)();
      const src = pitchCtx.createMediaStreamSource(pitchStream);
      const analyser = pitchCtx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);

      const buf = new Float32Array(analyser.fftSize);
      const canvas = $("pitchCanvas");
      const c = canvas.getContext("2d");

      $("pitchStartBtn").classList.add("hidden");
      $("pitchStopBtn").classList.remove("hidden");
      $("pitchStatus").textContent = "Analyse vocale active — récitez pour suivre votre ton et rythme.";

      const draw = () => {
        analyser.getFloatTimeDomainData(buf);
        const { hz, rms } = autoCorrelate(buf, pitchCtx.sampleRate);

        c.fillStyle = "#03110c";
        c.fillRect(0, 0, canvas.width, canvas.height);
        c.strokeStyle = "#d4af37";
        c.lineWidth = 2;
        c.beginPath();
        const slice = canvas.width / buf.length;
        for (let i = 0; i < buf.length; i++) {
          const y = (buf[i] * 0.45 + 0.5) * canvas.height;
          if (i === 0) c.moveTo(0, y);
          else c.lineTo(i * slice, y);
        }
        c.stroke();

        if (hz > 0) {
          const midi = Math.round(12 * Math.log2(hz / 440) + 69);
          $("pitchHz").textContent = Math.round(hz) + " Hz";
          $("pitchNote").textContent = NOTES[((midi % 12) + 12) % 12];
        } else {
          $("pitchHz").textContent = "-- Hz";
          $("pitchNote").textContent = "--";
        }
        $("pitchRhythm").textContent = Math.min(100, Math.round(rms * 400)) + "%";
        pitchRaf = requestAnimationFrame(draw);
      };
      draw();
    } catch (e) {
      $("pitchStatus").textContent = "Accès microphone refusé ou non disponible dans cet aperçu.";
    }
  });
  $("pitchStopBtn").addEventListener("click", stopPitch);

  /* -------------------------------------------------------------------
     Module Azkar (Matin, Soir, Sommeil, Après la prière & Moments libres)
     ------------------------------------------------------------------- */
  function cloneDefaultAzkar() {
    const copy = {};
    Object.keys(DEFAULT_AZKAR).forEach((k) => {
      copy[k] = DEFAULT_AZKAR[k].map((item) => ({ ...item }));
    });
    return copy;
  }

  let azkarMoments = safeStorage.get("kgc_azkar_moments", null);
  if (!Array.isArray(azkarMoments) || !azkarMoments.length) {
    azkarMoments = DEFAULT_AZKAR_MOMENTS.map((m) => ({ ...m }));
  } else {
    // S'assurer que les 4 moments par défaut existent (ex: migration vers "apres_priere")
    DEFAULT_AZKAR_MOMENTS.forEach((dm) => {
      if (!azkarMoments.some((m) => m.id === dm.id)) azkarMoments.push({ ...dm });
    });
  }

  let azkarData = safeStorage.get("kgc_azkar_data", null);
  if (!azkarData || typeof azkarData !== "object") {
    azkarData = cloneDefaultAzkar();
  } else {
    Object.keys(DEFAULT_AZKAR).forEach((k) => {
      if (!Array.isArray(azkarData[k])) azkarData[k] = DEFAULT_AZKAR[k].map((item) => ({ ...item }));
    });
  }

  let azkarTab = azkarMoments[0] ? azkarMoments[0].id : "matin";
  let azkarCounts = safeStorage.get("kgc_azkar_counts", {});
  let azkarFavs = safeStorage.get("kgc_azkar_favs", []);
  let azkarFavOnly = false;
  let azkarSearchQuery = "";

  function getAllAzkar() {
    const all = [];
    azkarMoments.forEach((m) => {
      (azkarData[m.id] || []).forEach((item) => {
        all.push({ ...item, momentId: m.id, momentLabel: m.label });
      });
    });
    return all;
  }

  function saveAzkarState() {
    safeStorage.set("kgc_azkar_moments", azkarMoments);
    safeStorage.set("kgc_azkar_data", azkarData);
    safeStorage.set("kgc_azkar_counts", azkarCounts);
  }

  function renderAzkarMomentTabs() {
    if (!azkarMoments.some((m) => m.id === azkarTab)) {
      azkarTab = azkarMoments[0] ? azkarMoments[0].id : "matin";
    }
    $("azkarTabs").innerHTML = azkarMoments
      .map((m) => {
        const count = (azkarData[m.id] || []).length;
        return `<button class="pill ${m.id === azkarTab ? "active" : ""}" data-azkar="${escapeHtml(m.id)}" type="button">${escapeHtml(m.icon || "🤲")} ${escapeHtml(m.label)} <span style="opacity:.72;font-size:11px;">(${count})</span></button>`;
      })
      .join("");

    const sel = $("newAzkarMoment");
    if (sel) {
      sel.innerHTML = azkarMoments
        .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.icon || "🤲")} ${escapeHtml(m.label)}</option>`)
        .join("");
      sel.value = azkarTab;
    }

    const activeMoment = azkarMoments.find((m) => m.id === azkarTab);
    if ($("deleteMomentBtn")) {
      $("deleteMomentBtn").classList.toggle("hidden", !activeMoment || Boolean(activeMoment.builtin));
    }
  }

  function renderAzkar() {
    renderAzkarMomentTabs();
    const q = azkarSearchQuery.trim().toLowerCase();
    const baseItems = azkarFavOnly
      ? getAllAzkar().filter((a) => azkarFavs.includes(a.id))
      : (azkarData[azkarTab] || []);
    const items = q
      ? baseItems.filter((a) =>
          (a.title || "").toLowerCase().includes(q) ||
          (a.ar || "").toLowerCase().includes(q) ||
          (a.fr || "").toLowerCase().includes(q)
        )
      : baseItems;

    const doneCount = baseItems.filter((a) => (azkarCounts[a.id] || 0) >= Math.max(1, Number(a.target) || 1)).length;
    if ($("azkarMomentMeta")) {
      $("azkarMomentMeta").textContent = `${doneCount} / ${baseItems.length} complétés`;
      $("azkarMomentMeta").className = "badge " + (baseItems.length > 0 && doneCount === baseItems.length ? "badge-ok" : "");
    }
    if ($("azkarFavFilterBtn")) {
      $("azkarFavFilterBtn").classList.toggle("active", azkarFavOnly);
    }

    if (!items.length) {
      $("azkarList").innerHTML = `<div class="card" style="text-align:center;color:var(--text-muted);font-size:13px;">${
        azkarFavOnly
          ? "Aucun Azkar favori pour l'instant. Touchez l'étoile ☆ d'une invocation."
          : q
            ? "Aucun Azkar ne correspond à votre recherche."
            : "Aucune invocation dans ce moment pour l'instant. Cliquez sur <strong>+ Azkar</strong> pour en ajouter."
      }</div>`;
      if (typeof updateHomeStats === "function") updateHomeStats();
      return;
    }

    $("azkarList").innerHTML = items
      .map((a) => {
        const target = Math.max(1, Number(a.target) || 1);
        const cur = azkarCounts[a.id] || 0;
        const done = cur >= target;
        const isFav = azkarFavs.includes(a.id);
        const momTag = azkarFavOnly && a.momentLabel ? ` <span style="font-size:11px;color:var(--text-muted);">(${escapeHtml(a.momentLabel)})</span>` : "";
        return `<div class="azkar-card">
          <div class="card-title">
            <span>${escapeHtml(a.title)}${momTag}</span>
            <span class="badge ${done ? "badge-ok" : ""}">${cur} / ${target}</span>
          </div>
          ${a.ar ? `<p class="ayah-ar" style="font-size:24px;">${escapeHtml(a.ar)}</p>` : ""}
          ${a.fr ? `<p class="ayah-fr" style="margin-bottom:10px;">${escapeHtml(a.fr)}</p>` : ""}
          <div class="row-wrap" style="justify-content:space-between;align-items:center;gap:8px;">
            <div class="row-wrap" style="gap:6px;">
              <button class="btn btn-primary btn-sm" data-ztap="${escapeHtml(a.id)}" type="button">+1 Compter</button>
              <button class="btn btn-sm" data-zreset="${escapeHtml(a.id)}" type="button" title="Remettre ce compteur à 0">↺</button>
              <button class="btn btn-sm ${isFav ? "btn-gold" : ""}" data-zfav="${escapeHtml(a.id)}" type="button" title="Ajouter / retirer des favoris">${isFav ? "★" : "☆"}</button>
            </div>
            <div class="row-wrap" style="gap:6px;align-items:center;">
              <label style="font-size:11px;color:var(--text-muted);margin:0;">Fois</label>
              <input class="input" data-ztarget="${escapeHtml(a.id)}" data-zmoment="${escapeHtml(a.momentId || azkarTab)}" type="number" min="1" max="10000" value="${target}" style="width:68px;padding:5px 7px;font-size:12px;text-align:center;" />
              <button class="btn btn-danger btn-sm" data-zdel="${escapeHtml(a.id)}" data-zmoment="${escapeHtml(a.momentId || azkarTab)}" type="button" title="Supprimer cet Azkar">🗑</button>
            </div>
          </div>
        </div>`;
      })
      .join("");
    if (typeof updateHomeStats === "function") updateHomeStats();
  }

  $("azkarTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-azkar]");
    if (!btn) return;
    azkarTab = btn.dataset.azkar;
    azkarFavOnly = false;
    triggerHaptic("light");
    renderAzkar();
  });

  if ($("azkarSearch")) {
    $("azkarSearch").addEventListener("input", (e) => {
      azkarSearchQuery = e.target.value || "";
      renderAzkar();
    });
  }

  if ($("azkarFavFilterBtn")) {
    $("azkarFavFilterBtn").addEventListener("click", () => {
      azkarFavOnly = !azkarFavOnly;
      triggerHaptic("light");
      renderAzkar();
    });
  }

  $("azkarList").addEventListener("click", (e) => {
    const tap = e.target.closest("[data-ztap]");
    const rst = e.target.closest("[data-zreset]");
    const fav = e.target.closest("[data-zfav]");
    const del = e.target.closest("[data-zdel]");
    if (tap) {
      const id = tap.dataset.ztap;
      azkarCounts[id] = (azkarCounts[id] || 0) + 1;
      safeStorage.set("kgc_azkar_counts", azkarCounts);
      triggerHaptic("light");
      renderAzkar();
    } else if (rst) {
      azkarCounts[rst.dataset.zreset] = 0;
      safeStorage.set("kgc_azkar_counts", azkarCounts);
      renderAzkar();
    } else if (fav) {
      const id = fav.dataset.zfav;
      if (azkarFavs.includes(id)) {
        azkarFavs = azkarFavs.filter((x) => x !== id);
      } else {
        azkarFavs.push(id);
      }
      safeStorage.set("kgc_azkar_favs", azkarFavs);
      triggerHaptic("light");
      renderAzkar();
    } else if (del) {
      const id = del.dataset.zdel;
      const mom = del.dataset.zmoment || azkarTab;
      azkarData[mom] = (azkarData[mom] || []).filter((item) => item.id !== id);
      azkarFavs = azkarFavs.filter((x) => x !== id);
      delete azkarCounts[id];
      safeStorage.set("kgc_azkar_favs", azkarFavs);
      saveAzkarState();
      populateAlarmSelectors();
      renderAzkar();
      showToast("Azkar supprimé.");
    }
  });

  $("azkarList").addEventListener("change", (e) => {
    const inp = e.target.closest("[data-ztarget]");
    if (!inp) return;
    const id = inp.dataset.ztarget;
    const mom = inp.dataset.zmoment || azkarTab;
    const val = Math.max(1, Math.min(10000, Number(inp.value) || 1));
    inp.value = String(val);
    const list = azkarData[mom] || [];
    const item = list.find((x) => x.id === id);
    if (item) {
      item.target = val;
      saveAzkarState();
      renderAzkar();
      showToast(`Nombre de répétitions réglé à ${val}×`);
    }
  });

  $("toggleAddAzkarBtn").addEventListener("click", () => {
    $("addAzkarPanel").classList.toggle("hidden");
    $("addMomentPanel").classList.add("hidden");
    renderAzkarMomentTabs();
  });

  $("cancelAzkarBtn").addEventListener("click", () => {
    $("addAzkarPanel").classList.add("hidden");
  });

  $("saveAzkarBtn").addEventListener("click", () => {
    const momentId = $("newAzkarMoment").value || azkarTab;
    const title = $("newAzkarTitle").value.trim();
    const ar = $("newAzkarAr").value.trim();
    const fr = $("newAzkarFr").value.trim();
    const target = Math.max(1, Math.min(10000, Number($("newAzkarTarget").value) || 1));
    if (!title && !ar && !fr) return showToast("Saisissez au moins un titre ou un texte.");
    if (!Array.isArray(azkarData[momentId])) azkarData[momentId] = [];
    azkarData[momentId].push({
      id: "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      title: title || "Invocation personnalisée",
      ar,
      fr,
      target,
      custom: true
    });
    azkarTab = momentId;
    saveAzkarState();
    populateAlarmSelectors();
    $("newAzkarTitle").value = "";
    $("newAzkarAr").value = "";
    $("newAzkarFr").value = "";
    $("newAzkarTarget").value = "33";
    $("addAzkarPanel").classList.add("hidden");
    renderAzkar();
    showToast("Azkar ajouté ✓");
  });

  $("toggleAddMomentBtn").addEventListener("click", () => {
    $("addMomentPanel").classList.toggle("hidden");
    $("addAzkarPanel").classList.add("hidden");
  });

  $("cancelMomentBtn").addEventListener("click", () => {
    $("addMomentPanel").classList.add("hidden");
  });

  $("saveMomentBtn").addEventListener("click", () => {
    const label = $("newMomentLabel").value.trim();
    const icon = $("newMomentIcon").value.trim() || "🤲";
    if (!label) return showToast("Donnez un nom à ce moment.");
    const id = "m-" + Date.now().toString(36);
    azkarMoments.push({ id, label, icon, builtin: false });
    azkarData[id] = [];
    azkarTab = id;
    saveAzkarState();
    $("newMomentLabel").value = "";
    $("addMomentPanel").classList.add("hidden");
    renderAzkar();
    showToast(`Moment « ${label} » créé ✓`);
  });

  $("deleteMomentBtn").addEventListener("click", () => {
    const m = azkarMoments.find((x) => x.id === azkarTab);
    if (!m || m.builtin) return;
    azkarMoments = azkarMoments.filter((x) => x.id !== m.id);
    delete azkarData[m.id];
    azkarTab = azkarMoments[0] ? azkarMoments[0].id : "matin";
    saveAzkarState();
    populateAlarmSelectors();
    renderAzkar();
    showToast(`Moment « ${m.label} » supprimé.`);
  });

  $("resetMomentCountsBtn").addEventListener("click", () => {
    (azkarData[azkarTab] || []).forEach((item) => {
      azkarCounts[item.id] = 0;
    });
    safeStorage.set("kgc_azkar_counts", azkarCounts);
    renderAzkar();
    showToast("Compteurs de ce moment remis à 0.");
  });

  $("restoreDefaultAzkarBtn").addEventListener("click", () => {
    azkarMoments = DEFAULT_AZKAR_MOMENTS.map((m) => ({ ...m }));
    azkarData = cloneDefaultAzkar();
    azkarTab = "matin";
    saveAzkarState();
    populateAlarmSelectors();
    renderAzkar();
    showToast("Azkar par défaut restaurés (16 × 4 moments) ✓");
  });

  if ($("exportAzkarBtn")) {
    $("exportAzkarBtn").addEventListener("click", () => {
      const payload = {
        app: "KG-Coran",
        type: "azkar",
        signature: APP_SIGNATURE,
        azkarMoments,
        azkarData,
        azkarFavs,
        azkarCounts
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "kg-coran-azkar.json";
      a.click();
      showToast("Azkar exportés (.json) ✓");
    });
  }

  if ($("importAzkarBtn") && $("importAzkarInput")) {
    $("importAzkarBtn").addEventListener("click", () => $("importAzkarInput").click());
    $("importAzkarInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || "{}"));
          if (Array.isArray(data.azkarMoments)) azkarMoments = data.azkarMoments;
          if (data.azkarData && typeof data.azkarData === "object") azkarData = data.azkarData;
          if (Array.isArray(data.azkarFavs)) azkarFavs = data.azkarFavs;
          if (data.azkarCounts && typeof data.azkarCounts === "object") azkarCounts = data.azkarCounts;
          safeStorage.set("kgc_azkar_favs", azkarFavs);
          saveAzkarState();
          populateAlarmSelectors();
          renderAzkar();
          showToast("Azkar importés avec succès ✓");
        } catch (_) {
          showToast("Fichier JSON Azkar invalide.");
        }
        e.target.value = "";
      };
      reader.readAsText(file);
    });
  }

  /* -------------------------------------------------------------------
     Module Prières (Auto/Manuel) & Boussole Qibla
     ------------------------------------------------------------------- */
  const PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  let prayerCfg = safeStorage.get("kgc_prayer_cfg", {
    mode: "auto",
    lat: 9.537,
    lng: -13.677,
    tz: 0,
    manual: { Fajr: "05:30", Dhuhr: "12:55", Asr: "16:20", Maghrib: "19:00", Isha: "20:15" },
    notify: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true }
  });

  function calcQibla(lat, lng) {
    const kaabaLat = (21.4225 * Math.PI) / 180;
    const kaabaLng = (39.8262 * Math.PI) / 180;
    const pLat = (lat * Math.PI) / 180;
    const dLng = kaabaLng - (lng * Math.PI) / 180;
    const y = Math.sin(dLng);
    const x = Math.cos(pLat) * Math.tan(kaabaLat) - Math.sin(pLat) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function toHHMM(hours) {
    let h = ((hours % 24) + 24) % 24;
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return `${String(hh).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
  }

  function computeAutoPrayers(lat, lng, tz) {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const doy = Math.floor((now - start) / 86400000);
    const B = (2 * Math.PI * (doy - 81)) / 365;
    const eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
    const decl = (-23.45 * Math.cos((2 * Math.PI * (doy + 10)) / 365) * Math.PI) / 180;
    const solarNoon = 12 + tz - lng / 15 - eot;
    const latRad = (lat * Math.PI) / 180;

    function hourAngle(deg) {
      const cosH = (Math.sin((deg * Math.PI) / 180) - Math.sin(latRad) * Math.sin(decl)) / (Math.cos(latRad) * Math.cos(decl));
      if (cosH > 1 || cosH < -1) return 6;
      return (Math.acos(cosH) * 180) / Math.PI / 15;
    }

    const sunsetH = hourAngle(-0.833);
    const fajrH = hourAngle(-18);
    const ishaH = hourAngle(-17);
    const asrAlt = (Math.atan(1 / (1 + Math.tan(Math.abs(latRad - decl)))) * 180) / Math.PI;
    const asrH = hourAngle(asrAlt);

    return {
      Fajr: toHHMM(solarNoon - fajrH),
      Dhuhr: toHHMM(solarNoon + 0.03),
      Asr: toHHMM(solarNoon + asrH),
      Maghrib: toHHMM(solarNoon + sunsetH),
      Isha: toHHMM(solarNoon + ishaH)
    };
  }

  function getActivePrayers() {
    return prayerCfg.mode === "manual"
      ? prayerCfg.manual
      : computeAutoPrayers(prayerCfg.lat, prayerCfg.lng, prayerCfg.tz);
  }

  function renderPrayers() {
    const times = getActivePrayers();
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    let nextName = "Fajr";
    let nextTime = times.Fajr;
    let minDiff = 9999;

    PRAYER_NAMES.forEach((n) => {
      const [h, m] = times[n].split(":").map(Number);
      let diff = h * 60 + m - nowMins;
      if (diff <= 0) diff += 1440;
      if (diff < minDiff) {
        minDiff = diff;
        nextName = n;
        nextTime = times[n];
      }
    });

    $("homeNextPrayerName").textContent = nextName;
    $("homeNextPrayerTime").textContent = nextTime;
    $("homeNextPrayerCountdown").textContent = `dans ${Math.floor(minDiff / 60)}h ${minDiff % 60}min`;

    $("prayerModeAuto").classList.toggle("active", prayerCfg.mode === "auto");
    $("prayerModeManual").classList.toggle("active", prayerCfg.mode === "manual");
    $("prayerAutoControls").classList.toggle("hidden", prayerCfg.mode === "manual");

    $("prayerList").innerHTML = PRAYER_NAMES.map((n) => {
      const isNext = n === nextName;
      const bellOn = Boolean(prayerCfg.notify && prayerCfg.notify[n]);
      const control =
        prayerCfg.mode === "manual"
          ? `<input class="input" style="width:105px;padding:6px 8px;" type="time" data-pmanual="${n}" value="${times[n]}">`
          : `<strong style="color:var(--gold-light);font-size:16px;">${times[n]}</strong>`;
      return `<div class="prayer-row ${isNext ? "next" : ""}">
        <div>
          <strong>${n}</strong>
          ${isNext ? '<span class="badge badge-ok" style="margin-left:6px;">Prochaine</span>' : ""}
        </div>
        <div class="row-wrap">
          ${control}
          <button class="icon-btn" style="width:34px;height:34px;font-size:14px;border-color:${bellOn ? "var(--gold)" : "var(--border)"};opacity:${bellOn ? "1" : "0.45"};" data-pnotify="${n}" title="Rappel ${n}" type="button">${bellOn ? "🔔" : "🔕"}</button>
        </div>
      </div>`;
    }).join("");

    const qAngle = Math.round(calcQibla(prayerCfg.lat, prayerCfg.lng));
    $("qiblaAngleBadge").textContent = `${qAngle}°`;
    $("qiblaNeedle").setAttribute("transform", `rotate(${qAngle} 110 110)`);
  }

  $("prayerModeAuto").addEventListener("click", () => {
    prayerCfg.mode = "auto";
    safeStorage.set("kgc_prayer_cfg", prayerCfg);
    renderPrayers();
  });
  $("prayerModeManual").addEventListener("click", () => {
    prayerCfg.mode = "manual";
    safeStorage.set("kgc_prayer_cfg", prayerCfg);
    renderPrayers();
  });
  $("cityPresetSelect").addEventListener("change", () => {
    const [lat, lng, tz] = $("cityPresetSelect").value.split(",").map(Number);
    prayerCfg.lat = lat; prayerCfg.lng = lng; prayerCfg.tz = tz;
    safeStorage.set("kgc_prayer_cfg", prayerCfg);
    renderPrayers();
  });
  $("prayerList").addEventListener("change", (e) => {
    if (e.target.dataset.pmanual) {
      prayerCfg.manual[e.target.dataset.pmanual] = e.target.value;
      safeStorage.set("kgc_prayer_cfg", prayerCfg);
      renderPrayers();
    }
  });
  $("prayerList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pnotify]");
    if (!btn) return;
    const name = btn.dataset.pnotify;
    if (!prayerCfg.notify) prayerCfg.notify = {};
    prayerCfg.notify[name] = !prayerCfg.notify[name];
    safeStorage.set("kgc_prayer_cfg", prayerCfg);
    renderPrayers();
    showToast(`Rappel ${name} ${prayerCfg.notify[name] ? "activé" : "désactivé"}`);
  });
  $("gpsLocateBtn").addEventListener("click", () => {
    if (!navigator.geolocation) return showToast("GPS non disponible.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        prayerCfg.lat = pos.coords.latitude;
        prayerCfg.lng = pos.coords.longitude;
        prayerCfg.tz = -new Date().getTimezoneOffset() / 60;
        safeStorage.set("kgc_prayer_cfg", prayerCfg);
        renderPrayers();
        showToast("Position mise à jour ✓");
      },
      () => showToast("Impossible d'obtenir la position GPS.")
    );
  });

  $("enableCompassBtn").addEventListener("click", () => {
    const qBase = calcQibla(prayerCfg.lat, prayerCfg.lng);
    const handler = (ev) => {
      const heading = ev.webkitCompassHeading ?? (ev.alpha != null ? 360 - ev.alpha : null);
      if (heading != null) {
        const rot = (qBase - heading + 360) % 360;
        $("qiblaNeedle").setAttribute("transform", `rotate(${rot} 110 110)`);
        $("qiblaStatus").textContent = `Boussole active — cap Qibla : ${Math.round(qBase)}°`;
      }
    };
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      DeviceOrientationEvent.requestPermission().then((st) => {
        if (st === "granted") window.addEventListener("deviceorientation", handler);
      }).catch(() => {});
    } else {
      window.addEventListener("deviceorientation", handler);
      showToast("Boussole activée (si capteur présent).");
    }
  });

  /* -------------------------------------------------------------------
     Module Alarmes & Alarme Sommeil/Réveil avec Chapelet OBLIGATOIRE
     ------------------------------------------------------------------- */
  let customTones = safeStorage.get("kgc_custom_tones", []);
  let alarms = safeStorage.get("kgc_alarms", []);
  let sleepAlarmState = safeStorage.get("kgc_sleep_alarm", { sleepAt: null, wakeTime: null, azkarId: "n1", target: 33, toneId: "builtin:chime" });
  let ringCtx = null;
  let ringTimer = null;
  let activeTasbihCount = 0;
  let activeTasbihTarget = 33;

  function getAllTones() {
    return [...BUILTIN_TONES, ...customTones];
  }

  function populateAlarmSelectors() {
    const toneOpts = getAllTones().map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.label)}</option>`).join("");
    $("sleepToneSelect").innerHTML = toneOpts;
    $("newAlarmTone").innerHTML = toneOpts;

    const allAz = getAllAzkar();
    $("mandatoryAzkarSelect").innerHTML = allAz
      .map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.title)} (${escapeHtml(a.momentLabel || "")})</option>`)
      .join("");
    if (allAz.some((a) => a.id === sleepAlarmState.azkarId)) {
      $("mandatoryAzkarSelect").value = sleepAlarmState.azkarId;
    } else if (allAz[0]) {
      $("mandatoryAzkarSelect").value = allAz[0].id;
    }
  }

  function playSynthTone(type) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = type === "fajr" ? "triangle" : "sine";
      osc.frequency.value = type === "fajr" ? 523.25 : type === "zen" ? 396 : 659.25;
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch (e) {}
  }

  function startAlarmRinging(toneId) {
    stopAlarmRinging();
    if (toneId && toneId.startsWith("builtin:")) {
      const kind = toneId.split(":")[1];
      playSynthTone(kind);
      ringTimer = setInterval(() => playSynthTone(kind), 1300);
    } else if (toneId && toneId.startsWith("surah:")) {
      const sNum = Number(toneId.split(":")[1]);
      audioEl.src = getSurahAudioUrl(sNum, "ar.alafasy");
      audioEl.loop = true;
      audioEl.play().catch(() => {
        ringTimer = setInterval(() => playSynthTone("chime"), 1300);
      });
    } else if (toneId && toneId.startsWith("url:")) {
      audioEl.src = toneId.slice(4);
      audioEl.loop = true;
      audioEl.play().catch(() => {
        ringTimer = setInterval(() => playSynthTone("chime"), 1300);
      });
    } else {
      playSynthTone("chime");
      ringTimer = setInterval(() => playSynthTone("chime"), 1300);
    }
  }

  function stopAlarmRinging() {
    clearInterval(ringTimer);
    ringTimer = null;
    if (audioEl.loop) {
      audioEl.pause();
      audioEl.loop = false;
    }
  }

  function triggerTasbihAlarm(title, azkarId, target, toneId, mandatory = true) {
    const allAz = getAllAzkar();
    const az = allAz.find((a) => a.id === azkarId) || allAz[0] || { ar: "سُبْحَانَ اللَّهِ", fr: "Gloire à Allah." };
    activeTasbihCount = 0;
    activeTasbihTarget = Math.max(1, Number(target) || 33);

    $("tasbihAlarmTitle").textContent = title;
    $("tasbihAlarmAzkarAr").textContent = az.ar;
    $("tasbihAlarmAzkarFr").textContent = az.fr;
    $("tasbihCount").textContent = "0";
    $("tasbihTarget").textContent = `/ ${activeTasbihTarget}`;
    $("tasbihStopSimpleBtn").classList.toggle("hidden", mandatory);
    $("tasbihAlarmHelp").textContent = mandatory
      ? "Touchez le chapelet jusqu'à atteindre le nombre requis pour couper l'alarme."
      : "Rappel / Alarme active — vous pouvez réciter vos Azkar ou arrêter directement.";
    $("tasbihAlarmOverlay").classList.remove("hidden");

    startAlarmRinging(toneId);
  }

  $("tasbihStopSimpleBtn").addEventListener("click", () => {
    stopAlarmRinging();
    $("tasbihAlarmOverlay").classList.add("hidden");
    showToast("Alarme arrêtée.");
  });

  $("tasbihTapBtn").addEventListener("click", () => {
    activeTasbihCount += 1;
    $("tasbihCount").textContent = String(activeTasbihCount);
    triggerHaptic("medium");
    if (activeTasbihCount >= activeTasbihTarget) {
      triggerHaptic("heavy");
      stopAlarmRinging();
      $("tasbihAlarmOverlay").classList.add("hidden");
      showToast("Alarme arrêtée — Qu'Allah accepte vos Azkar ✓");
    }
  });

  function updateSleepStatusUI() {
    const hasSleep = Boolean(sleepAlarmState.sleepAt);
    const hasWake = Boolean(sleepAlarmState.wakeTime);
    $("cancelSleepWakeBtn").classList.toggle("hidden", !(hasSleep || hasWake));
    if (!hasSleep && !hasWake) {
      $("sleepCountdownStatus").classList.add("hidden");
      return;
    }
    const parts = [];
    if (hasSleep) {
      const remSec = Math.max(0, Math.ceil((sleepAlarmState.sleepAt - Date.now()) / 1000));
      parts.push(`Sommeil dans ${fmtTime(remSec)}`);
    }
    if (hasWake) {
      parts.push(`Réveil à ${sleepAlarmState.wakeTime} (${sleepAlarmState.target}× Azkar)`);
    }
    $("sleepCountdownStatus").classList.remove("hidden");
    $("sleepCountdownStatus").textContent = parts.join(" • ");
  }

  $("startSleepCountdownBtn").addEventListener("click", () => {
    const mins = Math.max(1, Number($("sleepMinutes").value) || 30);
    sleepAlarmState.sleepAt = Date.now() + mins * 60000;
    sleepAlarmState.azkarId = $("mandatoryAzkarSelect").value;
    sleepAlarmState.target = Math.max(1, Number($("mandatoryCountInput").value) || 33);
    sleepAlarmState.toneId = $("sleepToneSelect").value;
    safeStorage.set("kgc_sleep_alarm", sleepAlarmState);
    scheduleNativeAlarm(
      1001,
      "KG-Coran — Alarme Sommeil",
      `Il est temps de réciter vos Azkar du sommeil (${sleepAlarmState.target}×).`,
      new Date(sleepAlarmState.sleepAt),
      false
    );
    updateSleepStatusUI();
    showToast(`Alarme sommeil dans ${mins} min`);
  });

  $("armWakeAlarmBtn").addEventListener("click", () => {
    sleepAlarmState.wakeTime = $("wakeTimeInput").value;
    sleepAlarmState.azkarId = $("mandatoryAzkarSelect").value;
    sleepAlarmState.target = Math.max(1, Number($("mandatoryCountInput").value) || 33);
    sleepAlarmState.toneId = $("sleepToneSelect").value;
    safeStorage.set("kgc_sleep_alarm", sleepAlarmState);
    const [wh, wm] = String(sleepAlarmState.wakeTime || "05:00").split(":").map(Number);
    const wakeDate = new Date();
    wakeDate.setHours(wh || 5, wm || 0, 0, 0);
    if (wakeDate.getTime() <= Date.now()) wakeDate.setDate(wakeDate.getDate() + 1);
    scheduleNativeAlarm(
      1002,
      "KG-Coran — Alarme Réveil",
      `Debout pour le dhikr (${sleepAlarmState.target}×).`,
      wakeDate,
      true
    );
    updateSleepStatusUI();
    showToast(`Réveil armé à ${sleepAlarmState.wakeTime}`);
  });

  $("cancelSleepWakeBtn").addEventListener("click", () => {
    sleepAlarmState.sleepAt = null;
    sleepAlarmState.wakeTime = null;
    safeStorage.set("kgc_sleep_alarm", sleepAlarmState);
    cancelNativeAlarm(1001);
    cancelNativeAlarm(1002);
    updateSleepStatusUI();
    showToast("Alarme Sommeil / Réveil annulée.");
  });

  $("testTasbihAlarmBtn").addEventListener("click", () => {
    triggerTasbihAlarm(
      "Alarme Azkar (Test)",
      $("mandatoryAzkarSelect").value,
      Number($("mandatoryCountInput").value) || 5,
      $("sleepToneSelect").value,
      true
    );
  });

  $("localAudioUpload").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    customTones.push({ id: "url:" + url, label: "📱 " + f.name });
    populateAlarmSelectors();
    showToast("Fichier audio ajouté (session active) ✓");
  });

  $("addCustomToneBtn").addEventListener("click", async () => {
    const url = $("customToneUrl").value.trim();
    if (!url) return;
    customTones.push({ id: "url:" + url, label: "🌐 " + url.split("/").pop().slice(0, 28) });
    safeStorage.set("kgc_custom_tones", customTones);
    $("customToneUrl").value = "";
    populateAlarmSelectors();
    showToast("Sonnerie ajoutée ✓");
  });

  function renderAlarmsList() {
    $("alarmsList").innerHTML = alarms.length
      ? alarms
          .map(
            (a) => `<div class="prayer-row">
              <div>
                <strong>${escapeHtml(a.label)}</strong>
                <div style="font-size:11.5px;color:var(--text-muted);">${a.time} • ${escapeHtml(a.toneLabel || a.toneId)}</div>
              </div>
              <button class="btn btn-danger btn-sm" data-delalarm="${a.id}" type="button">✕</button>
            </div>`
          )
          .join("")
      : '<div style="font-size:12.5px;color:var(--text-muted);">Aucune alarme personnalisée.</div>';
  }

  $("addAlarmBtn").addEventListener("click", () => {
    const label = $("newAlarmLabel").value.trim() || "Rappel Coran";
    const time = $("newAlarmTime").value || "21:00";
    const toneId = $("newAlarmTone").value;
    const tone = getAllTones().find((t) => t.id === toneId);
    alarms.push({ id: String(Date.now()), label, time, toneId, toneLabel: tone ? tone.label : "" });
    safeStorage.set("kgc_alarms", alarms);
    $("newAlarmLabel").value = "";
    renderAlarmsList();
    showToast("Alarme ajoutée ✓");
  });

  $("alarmsList").addEventListener("click", (e) => {
    const del = e.target.closest("[data-delalarm]");
    if (!del) return;
    alarms = alarms.filter((a) => a.id !== del.dataset.delalarm);
    safeStorage.set("kgc_alarms", alarms);
    renderAlarmsList();
  });

  // Vérification périodique des alarmes et rappels de prière (chaque seconde)
  let lastTriggeredMin = "";
  updateSleepStatusUI();
  setInterval(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    if (sleepAlarmState.sleepAt) {
      if (Date.now() >= sleepAlarmState.sleepAt) {
        sleepAlarmState.sleepAt = null;
        safeStorage.set("kgc_sleep_alarm", sleepAlarmState);
        updateSleepStatusUI();
        triggerTasbihAlarm("Alarme Sommeil — Azkar", sleepAlarmState.azkarId, sleepAlarmState.target, sleepAlarmState.toneId, true);
      } else {
        updateSleepStatusUI();
      }
    }

    if (hhmm !== lastTriggeredMin) {
      if (sleepAlarmState.wakeTime === hhmm) {
        lastTriggeredMin = hhmm;
        triggerTasbihAlarm("Alarme Réveil — Azkar", sleepAlarmState.azkarId, sleepAlarmState.target, sleepAlarmState.toneId, true);
      }
      const due = alarms.find((a) => a.time === hhmm);
      if (due) {
        lastTriggeredMin = hhmm;
        triggerTasbihAlarm(due.label, "m1", 3, due.toneId, false);
      }
      const pTimes = getActivePrayers();
      const duePrayer = PRAYER_NAMES.find((p) => prayerCfg.notify && prayerCfg.notify[p] && pTimes[p] === hhmm);
      if (duePrayer) {
        lastTriggeredMin = hhmm;
        triggerTasbihAlarm(`Heure de prière : ${duePrayer}`, "m1", 1, "builtin:fajr", false);
      }
    }
  }, 1000);

  /* -------------------------------------------------------------------
     Module Journal / Bloc-notes multi-chapitres
     ------------------------------------------------------------------- */
  let notes = safeStorage.get("kgc_notes", [
    { id: "n-1", title: "Mes objectifs de mémorisation", body: "Objectif : 1 page par jour avec la méthode 20 min.\n# Kele-GN #", updated: new Date().toLocaleString("fr-FR") }
  ]);
  let activeNoteId = notes[0].id;

  function renderNotesUI() {
    $("noteSelect").innerHTML = notes.map((n) => `<option value="${n.id}">${escapeHtml(n.title)}</option>`).join("");
    const active = notes.find((n) => n.id === activeNoteId) || notes[0];
    if (!active) return;
    activeNoteId = active.id;
    $("noteSelect").value = active.id;
    $("noteTitleInput").value = active.title;
    $("noteBodyInput").value = active.body;
    $("noteSavedMeta").textContent = `Dernière sauvegarde : ${active.updated}`;
  }

  $("noteSelect").addEventListener("change", () => {
    activeNoteId = $("noteSelect").value;
    renderNotesUI();
  });

  $("newNoteBtn").addEventListener("click", () => {
    const id = "n-" + Date.now();
    notes.push({ id, title: "Nouvelle page " + (notes.length + 1), body: "", updated: new Date().toLocaleString("fr-FR") });
    activeNoteId = id;
    safeStorage.set("kgc_notes", notes);
    renderNotesUI();
  });

  $("saveNoteBtn").addEventListener("click", () => {
    const n = notes.find((x) => x.id === activeNoteId);
    if (!n) return;
    n.title = $("noteTitleInput").value.trim() || "Sans titre";
    n.body = $("noteBodyInput").value;
    n.updated = new Date().toLocaleString("fr-FR");
    safeStorage.set("kgc_notes", notes);
    renderNotesUI();
    showToast("Page sauvegardée ✓");
  });

  $("deleteNoteBtn").addEventListener("click", () => {
    if (notes.length <= 1) return showToast("Conservez au moins une page.");
    notes = notes.filter((x) => x.id !== activeNoteId);
    activeNoteId = notes[0].id;
    safeStorage.set("kgc_notes", notes);
    renderNotesUI();
  });

  $("exportNoteBtn").addEventListener("click", () => {
    const n = notes.find((x) => x.id === activeNoteId);
    if (!n) return;
    const blob = new Blob([`${n.title}\n\n${n.body}\n\n— KG-Coran ${APP_SIGNATURE}`], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kg-coran-note.txt";
    a.click();
  });

  /* -------------------------------------------------------------------
     Module Verrouillage & Sécurité (Code de réinitialisation UNIQUE)
     ------------------------------------------------------------------- */
  let secCfg = safeStorage.get("kgc_security", { enabled: false, mode: "pin", pinHash: "", resetHash: "" });

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function generateUniqueResetCode() {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    return `KGC-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
  }

  function updateSecurityUI() {
    $("secStatusBadge").textContent = secCfg.enabled ? "Activé" : "Désactivé";
    $("secStatusBadge").className = "badge " + (secCfg.enabled ? "badge-ok" : "");
    $("secLockNowBtn").classList.toggle("hidden", !secCfg.enabled);
    $("secDisableBtn").classList.toggle("hidden", !secCfg.enabled);
    $("unlockBioBtn").classList.toggle("hidden", !(secCfg.enabled && secCfg.mode === "biometric"));
  }

  $("secEnableBtn").addEventListener("click", async () => {
    const pin = $("secPinInput").value.trim();
    if (pin.length < 4) return showToast("Choisissez un mot de passe d'au moins 4 caractères.");

    const resetCode = generateUniqueResetCode();
    secCfg = {
      enabled: true,
      mode: $("secModeSelect").value,
      pinHash: await sha256(pin),
      resetHash: await sha256(resetCode)
    };
    safeStorage.set("kgc_security", secCfg);
    $("secPinInput").value = "";
    updateSecurityUI();

    // Afficher le code de réinitialisation UNIQUE une seule fois
    $("resetCodeValue").textContent = resetCode;
    $("confirmResetCodeCheck").checked = false;
    $("closeResetCodeModalBtn").disabled = true;
    $("resetCodeModal").classList.remove("hidden");
  });

  $("confirmResetCodeCheck").addEventListener("change", (e) => {
    $("closeResetCodeModalBtn").disabled = !e.target.checked;
  });

  $("copyResetCodeBtn").addEventListener("click", () => {
    const code = $("resetCodeValue").textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    showToast("Code copié !");
  });

  $("closeResetCodeModalBtn").addEventListener("click", () => {
    $("resetCodeModal").classList.add("hidden");
    $("resetCodeValue").textContent = "";
    showToast("Protection activée ✓");
  });

  $("secLockNowBtn").addEventListener("click", () => $("lockOverlay").classList.remove("hidden"));
  $("secDisableBtn").addEventListener("click", () => {
    secCfg = { enabled: false, mode: "pin", pinHash: "", resetHash: "" };
    safeStorage.set("kgc_security", secCfg);
    updateSecurityUI();
    showToast("Verrouillage désactivé.");
  });

  $("unlockBtn").addEventListener("click", async () => {
    const h = await sha256($("unlockPinInput").value.trim());
    if (h === secCfg.pinHash) {
      $("lockOverlay").classList.add("hidden");
      $("unlockPinInput").value = "";
      $("unlockError").textContent = "";
    } else {
      $("unlockError").textContent = "Mot de passe incorrect.";
    }
  });

  $("forgotPinBtn").addEventListener("click", () => {
    $("resetRecoveryBox").classList.toggle("hidden");
    $("unlockError").textContent = "";
  });

  $("confirmRecoveryBtn").addEventListener("click", async () => {
    const code = $("unlockResetCodeInput").value.trim().toUpperCase();
    if (!code) {
      $("unlockError").textContent = "Saisissez votre code unique (KGC-XXXX-XXXX-XXXX).";
      return;
    }
    if ((await sha256(code)) === secCfg.resetHash) {
      secCfg.enabled = false;
      safeStorage.set("kgc_security", secCfg);
      $("lockOverlay").classList.add("hidden");
      $("resetRecoveryBox").classList.add("hidden");
      $("unlockResetCodeInput").value = "";
      updateSecurityUI();
      showToast("Accès réinitialisé via votre code unique ✓");
    } else {
      $("unlockError").textContent = "Code de réinitialisation invalide.";
    }
  });

  $("unlockBioBtn").addEventListener("click", () => {
    $("unlockError").textContent = "Biométrie matérielle complète disponible dans l'APK natif Android (plugin BiometricPrompt). Utilisez votre mot de passe ici.";
  });

  /* -------------------------------------------------------------------
     Paramètres & Export
     ------------------------------------------------------------------- */
  function updateHomeStats() {
    if ($("homeStatPages")) $("homeStatPages").textContent = String(memoCompleted || 0);
    if ($("homeStatJuz")) {
      const readC = JUZ_START.filter((j) => juzProgress[j.juz] && juzProgress[j.juz].read).length;
      const memoC = JUZ_START.filter((j) => juzProgress[j.juz] && juzProgress[j.juz].memo).length;
      $("homeStatJuz").textContent = `${readC} / 30`;
      if ($("homeStatJuzMemo")) $("homeStatJuzMemo").textContent = String(memoC);
    }
    if ($("homeStatAzkar")) {
      const allAz = getAllAzkar();
      const doneAz = allAz.filter((a) => (azkarCounts[a.id] || 0) >= Math.max(1, Number(a.target) || 1)).length;
      $("homeStatAzkar").textContent = `${doneAz} / ${allAz.length}`;
    }
    const offCount = Object.keys(offlineTexts || {}).length;
    if ($("homeStatOffline")) $("homeStatOffline").textContent = `${offCount} / 114`;
    if ($("offlineCountLabel")) $("offlineCountLabel").textContent = String(offCount);
  }

  let packDownloadBusy = false;
  async function downloadSurahPack(surahNums, label) {
    if (packDownloadBusy) return showToast("Téléchargement déjà en cours...");
    packDownloadBusy = true;
    const statusEl = $("packDownloadStatus");
    const barEl = $("packDownloadBar");
    let done = 0;
    let failed = 0;
    const total = surahNums.length;

    if (statusEl) statusEl.textContent = `Préparation : ${label} (${total} sourates)...`;
    if (barEl) barEl.style.width = "0%";

    for (const num of surahNums) {
      if (offlineTexts[num]) {
        done += 1;
      } else {
        try {
          const verses = await fetchSurahVerses(num);
          offlineTexts[num] = verses;
          done += 1;
        } catch (_) {
          failed += 1;
        }
      }
      const pct = Math.round(((done + failed) / total) * 100);
      if (barEl) barEl.style.width = `${pct}%`;
      if (statusEl) {
        statusEl.textContent = `${label} : ${done}/${total} sauvegardées${failed ? ` (${failed} échec(s))` : ""}...`;
      }
      if ((done + failed) % 3 === 0) {
        safeStorage.set("kgc_offline_texts", offlineTexts);
      }
    }

    safeStorage.set("kgc_offline_texts", offlineTexts);
    packDownloadBusy = false;
    renderSurahList();
    updateHomeStats();
    if (statusEl) {
      statusEl.textContent = failed
        ? `Terminé : ${done}/${total} sauvegardées (${failed} non disponibles sans réseau).`
        : `Terminé ✓ ${done}/${total} sourates disponibles hors-ligne.`;
    }
    showToast(failed ? `Pack partiel : ${done}/${total}` : `Pack hors-ligne prêt (${done}/${total}) ✓`);
  }

  if ($("downloadEssentialPackBtn")) {
    $("downloadEssentialPackBtn").addEventListener("click", () => {
      const nums = [1];
      for (let i = 78; i <= 114; i++) nums.push(i);
      downloadSurahPack(nums, "Essentiel (Al-Fatiha + Juz 'Amma)");
    });
  }

  if ($("downloadAllPackBtn")) {
    $("downloadAllPackBtn").addEventListener("click", () => {
      const nums = [];
      for (let i = 1; i <= 114; i++) nums.push(i);
      downloadSurahPack(nums, "Coran complet (1–114)");
    });
  }

  $("clearOfflineBtn").addEventListener("click", async () => {
    offlineTexts = {};
    safeStorage.remove("kgc_offline_texts");
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    renderSurahList();
    updateHomeStats();
    if ($("packDownloadBar")) $("packDownloadBar").style.width = "0%";
    if ($("packDownloadStatus")) $("packDownloadStatus").textContent = "Caches vidés.";
    showToast("Caches hors-ligne vidés.");
  });

  $("exportAllDataBtn").addEventListener("click", () => {
    const data = {
      app: "KG-Coran",
      appId: APP_ID,
      signature: APP_SIGNATURE,
      favorites,
      memoCompleted,
      notes,
      alarms,
      azkarCounts,
      azkarMoments,
      azkarData,
      azkarFavs,
      juzProgress
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kg-coran-backup.json";
    a.click();
    showToast("Sauvegarde complète exportée ✓");
  });

  if ($("importAllDataBtn") && $("importAllDataInput")) {
    $("importAllDataBtn").addEventListener("click", () => $("importAllDataInput").click());
    $("importAllDataInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || "{}"));
          if (Array.isArray(data.favorites)) {
            favorites = data.favorites;
            safeStorage.set("kgc_favorites", favorites);
          }
          if (typeof data.memoCompleted === "number") {
            memoCompleted = data.memoCompleted;
            safeStorage.set("kgc_memo_pages", memoCompleted);
          }
          if (Array.isArray(data.notes) && data.notes.length) {
            notes = data.notes;
            activeNoteId = notes[0].id;
            safeStorage.set("kgc_notes", notes);
          }
          if (Array.isArray(data.alarms)) {
            alarms = data.alarms;
            safeStorage.set("kgc_alarms", alarms);
          }
          if (data.azkarCounts && typeof data.azkarCounts === "object") azkarCounts = data.azkarCounts;
          if (Array.isArray(data.azkarMoments)) azkarMoments = data.azkarMoments;
          if (data.azkarData && typeof data.azkarData === "object") azkarData = data.azkarData;
          if (Array.isArray(data.azkarFavs)) {
            azkarFavs = data.azkarFavs;
            safeStorage.set("kgc_azkar_favs", azkarFavs);
          }
          if (data.juzProgress && typeof data.juzProgress === "object") {
            juzProgress = data.juzProgress;
            safeStorage.set("kgc_juz_progress", juzProgress);
          }
          saveAzkarState();
          updateMemoUI();
          renderJuzTracker();
          renderAzkar();
          populateAlarmSelectors();
          renderAlarmsList();
          renderNotesUI();
          renderSurahList();
          updateHomeStats();
          showToast("Sauvegarde complète restaurée ✓");
        } catch (_) {
          showToast("Fichier de sauvegarde JSON invalide.");
        }
        e.target.value = "";
      };
      reader.readAsText(file);
    });
  }

  /* -------------------------------------------------------------------
     Pont natif Capacitor 6 (avec repli Web propre sans erreur)
     ------------------------------------------------------------------- */
  function getCapPlugin(name) {
    try {
      const cap = window.Capacitor;
      if (cap && cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
    } catch (_) {}
    return null;
  }

  function triggerHaptic(level = "light") {
    const Haptics = getCapPlugin("Haptics");
    if (Haptics && typeof Haptics.impact === "function") {
      const style = level === "heavy" ? "HEAVY" : level === "medium" ? "MEDIUM" : "LIGHT";
      Haptics.impact({ style }).catch(() => {});
      return;
    }
    if (navigator.vibrate) {
      navigator.vibrate(level === "heavy" ? 45 : level === "medium" ? 25 : 16);
    }
  }

  function scheduleNativeAlarm(id, title, body, atDate, repeats = false) {
    const LN = getCapPlugin("LocalNotifications");
    if (!LN || typeof LN.schedule !== "function") return;
    const notif = {
      id: Number(id) || Math.floor(Math.random() * 100000),
      title,
      body,
      schedule: repeats
        ? { on: { hour: atDate.getHours(), minute: atDate.getMinutes() }, allowWhileIdle: true }
        : { at: atDate, allowWhileIdle: true }
    };
    LN.schedule({ notifications: [notif] }).catch(() => {});
  }

  function cancelNativeAlarm(id) {
    const LN = getCapPlugin("LocalNotifications");
    if (!LN || typeof LN.cancel !== "function") return;
    LN.cancel({ notifications: [{ id: Number(id) }] }).catch(() => {});
  }

  async function initCapacitorNative() {
    try {
      const Splash = getCapPlugin("SplashScreen");
      if (Splash && typeof Splash.hide === "function") {
        Splash.hide().catch(() => {});
      }
      const StatusBar = getCapPlugin("StatusBar");
      if (StatusBar && typeof StatusBar.setBackgroundColor === "function") {
        const theme = safeStorage.get("kgc_theme", "emerald");
        const color = theme === "night" ? "#050a14" : theme === "sepia" ? "#e8dec7" : "#07261c";
        StatusBar.setBackgroundColor({ color }).catch(() => {});
        if (typeof StatusBar.setStyle === "function") {
          StatusBar.setStyle({ style: theme === "sepia" ? "LIGHT" : "DARK" }).catch(() => {});
        }
      }
      const LN = getCapPlugin("LocalNotifications");
      if (LN && typeof LN.requestPermissions === "function") {
        LN.requestPermissions().catch(() => {});
      }
    } catch (_) {}
  }

  /* -------------------------------------------------------------------
     Confort de lecture : Taille arabe (A− / A+) & Thèmes
     ------------------------------------------------------------------- */
  let arabicSize = Math.min(44, Math.max(18, Number(safeStorage.get("kgc_arabic_size", 27)) || 27));
  let currentTheme = safeStorage.get("kgc_theme", "emerald");

  function applyReadingComfort() {
    document.documentElement.style.setProperty("--arabic-size", `${arabicSize}px`);
    document.body.dataset.theme = currentTheme;
    document.querySelectorAll("[data-theme-opt]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeOpt === currentTheme);
    });
    const StatusBar = getCapPlugin("StatusBar");
    if (StatusBar && typeof StatusBar.setBackgroundColor === "function") {
      const color = currentTheme === "night" ? "#050a14" : currentTheme === "sepia" ? "#e8dec7" : "#07261c";
      StatusBar.setBackgroundColor({ color }).catch(() => {});
      if (typeof StatusBar.setStyle === "function") {
        StatusBar.setStyle({ style: currentTheme === "sepia" ? "LIGHT" : "DARK" }).catch(() => {});
      }
    }
  }

  if ($("fontMinusBtn")) {
    $("fontMinusBtn").addEventListener("click", () => {
      arabicSize = Math.max(18, arabicSize - 2);
      safeStorage.set("kgc_arabic_size", arabicSize);
      applyReadingComfort();
      triggerHaptic("light");
      showToast(`Taille arabe : ${arabicSize}px`);
    });
  }

  if ($("fontPlusBtn")) {
    $("fontPlusBtn").addEventListener("click", () => {
      arabicSize = Math.min(44, arabicSize + 2);
      safeStorage.set("kgc_arabic_size", arabicSize);
      applyReadingComfort();
      triggerHaptic("light");
      showToast(`Taille arabe : ${arabicSize}px`);
    });
  }

  document.querySelectorAll("[data-theme-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentTheme = btn.dataset.themeOpt || "emerald";
      safeStorage.set("kgc_theme", currentTheme);
      applyReadingComfort();
      triggerHaptic("light");
    });
  });

  /* -------------------------------------------------------------------
     Initialisation & Service Worker
     ------------------------------------------------------------------- */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  applyReadingComfort();
  initCapacitorNative();
  renderHomeInfo();
  populateReciters();
  renderSurahList();
  updateMemoUI();
  renderJuzTracker();
  populateRevSelects();
  loadGameQuestion();
  renderDictionary();
  renderAzkar();
  updateHomeStats();
  renderPrayers();
  populateAlarmSelectors();
  renderAlarmsList();
  renderNotesUI();
  updateSecurityUI();

  if (secCfg.enabled) {
    $("lockOverlay").classList.remove("hidden");
  }

  console.log("KG-Coran prêt — 114 sourates —", APP_SIGNATURE);
})();
