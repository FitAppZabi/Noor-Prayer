/*
 * namaz.js — Namaz Guide (Learn Namaz) data for Noor Prayer.
 *
 * STRICT ACCURACY RULE: every Arabic recitation below is a fixed,
 * universally transmitted text of the Salah (Quran, or the well-known
 * hadith collections named in `ref`). Translations follow the widely
 * published standard Urdu / English / Hindi renderings. The Rabbana
 * atina item reuses the exact text and translations of duas.js
 * (Quran 2:201). Nothing here is improvised.
 *
 * Fields per item: id, pos (position key into STEPS), ar, tr,
 *   en / ur / hi meanings, ref (source), repeat (optional times),
 *   note {en,ur,hi,ar} (optional short instruction).
 */
(function (global) {
  'use strict';

  /* Fard rak'ah counts — the agreed-upon obligatory units per prayer. */
  var RAKAHS = [
    { prayer: 'fajr', n: 2 }, { prayer: 'dhuhr', n: 4 }, { prayer: 'asr', n: 4 },
    { prayer: 'maghrib', n: 3 }, { prayer: 'isha', n: 4 }
  ];

  /* Step / position sequence of a two-rak'ah prayer, in order. */
  var STEPS = [
    {
      key: 'qiyam', items: ['takbir', 'sana', 'taawwuz', 'basmala', 'fatiha', 'ikhlas'],
      name: { en: 'Qiyam — Standing', ur: 'قیام — کھڑے ہونا', hi: 'क़ियाम — खड़े होना', ar: 'القيام' },
      text: {
        en: 'Stand facing the Qibla, raise both hands and say the Takbir, then fold the hands. Recite Sana, Ta‘awwuz, Basmala, Surah Al-Fatiha and a short surah.',
        ur: 'قبلہ رخ کھڑے ہو کر دونوں ہاتھ اٹھا کر تکبیر کہیں، پھر ہاتھ باندھ لیں۔ ثنا، تعوذ، بسملہ، سورۃ الفاتحہ اور ایک مختصر سورت پڑھیں۔',
        hi: 'क़िबले की ओर मुख करके खड़े हों, दोनों हाथ उठाकर तकबीर कहें, फिर हाथ बाँध लें। सना, तअव्वुज़, बिस्मिल्लाह, सूरह अल-फ़ातिहा और एक छोटी सूरह पढ़ें।',
        ar: 'قف مستقبلاً القبلة، وارفع يديك وكبّر، ثم ضع يديك. اقرأ الثناء والتعوذ والبسملة وسورة الفاتحة وسورة قصيرة.'
      }
    },
    {
      key: 'ruku', items: ['ruku'],
      name: { en: 'Ruku — Bowing', ur: 'رکوع — جھکنا', hi: 'रुकू — झुकना', ar: 'الركوع' },
      text: {
        en: 'Say “Allahu Akbar” and bow, keeping the back level and hands on the knees. Recite the tasbih of Ruku three times.',
        ur: '’’اللہ اکبر‘‘ کہہ کر رکوع کریں، پیٹھ سیدھی رکھیں اور ہاتھ گھٹنوں پر رکھیں۔ رکوع کی تسبیح تین بار پڑھیں۔',
        hi: '“अल्लाहु अकबर” कहकर रुकू करें, पीठ सीधी रखें और हाथ घुटनों पर रखें। रुकू की तसबीह तीन बार पढ़ें।',
        ar: 'كبّر واركع، وسوِّ ظهرك وضع يديك على ركبتيك. قل تسبيح الركوع ثلاث مرات.'
      }
    },
    {
      key: 'qawmah', items: ['samiallah'],
      name: { en: 'Qawmah — Standing after Ruku', ur: 'قومہ — رکوع کے بعد کھڑے ہونا', hi: 'क़ौमह — रुकू के बाद खड़े होना', ar: 'القومة' },
      text: {
        en: 'Rise from Ruku saying “Sami Allahu liman hamidah”, stand still for a moment and say “Rabbana wa lakal hamd”.',
        ur: 'رکوع سے ’’سمع اللہ لمن حمدہ‘‘ کہتے ہوئے اٹھیں، تھوڑی دیر سیدھا کھڑے رہیں اور ’’ربنا ولک الحمد‘‘ کہیں۔',
        hi: 'रुकू से “समिअल्लाहु लिमन हमिदह” कहते हुए उठें, क्षण भर सीधे खड़े रहें और “रब्बना व लकल हम्द” कहें।',
        ar: 'ارفع من الركوع قائلاً «سمع الله لمن حمده»، وقف مطمئناً وقل «ربنا ولك الحمد».'
      }
    },
    {
      key: 'sajdah1', items: ['sajdah'],
      name: { en: 'Sajdah — Prostration', ur: 'سجدہ — پیشانی زمین پر', hi: 'सजदा — माथा ज़मीन पर', ar: 'السجود' },
      text: {
        en: 'Say “Allahu Akbar” and prostrate: forehead, nose, both hands, knees and toes on the ground. Recite the tasbih of Sajdah three times.',
        ur: '’’اللہ اکبر‘‘ کہہ کر سجدہ کریں: پیشانی، ناک، دونوں ہاتھ، گھٹنے اور پاؤں کی انگلیاں زمین پر ہوں۔ سجدے کی تسبیح تین بار پڑھیں۔',
        hi: '“अल्लाहु अकबर” कहकर सजदा करें: माथा, नाक, दोनों हाथ, घुटने और पैरों की उंगलियाँ ज़मीन पर हों। सजदे की तसबीह तीन बार पढ़ें।',
        ar: 'كبّر واسجد: الجبهة والأنف واليدان والركبتان وأطراف القدمين على الأرض. قل تسبيح السجود ثلاث مرات.'
      }
    },
    {
      key: 'jalsah', items: ['jalsah'],
      name: { en: 'Jalsah — Sitting between the two Sajdahs', ur: 'جلسہ — دو سجدوں کے درمیان بیٹھنا', hi: 'जलसा — दो सजदों के बीच बैठना', ar: 'الجلسة بين السجدتين' },
      text: {
        en: 'Sit up calmly between the two prostrations and say “Rabbighfir li” twice.',
        ur: 'دونوں سجدوں کے درمیان اطمینان سے بیٹھیں اور دو بار ’’رب اغفر لی‘‘ کہیں۔',
        hi: 'दोनों सजदों के बीच शांति से बैठें और दो बार “रब्बिग़फ़िर ली” कहें।',
        ar: 'اجلس مطمئناً بين السجدتين وقل «رب اغفر لي» مرتين.'
      }
    },
    {
      key: 'sajdah2', items: ['sajdah'],
      name: { en: 'Second Sajdah, then the next Rak‘ah', ur: 'دوسرا سجدہ، پھر اگلی رکعت', hi: 'दूसरा सजदा, फिर अगली रकअत', ar: 'السجدة الثانية ثم الركعة التالية' },
      text: {
        en: 'Prostrate a second time with the same tasbih. Then stand for the second rak‘ah and repeat Al-Fatiha and a surah, then Ruku and the two Sajdahs as before.',
        ur: 'اسی تسبیح کے ساتھ دوسرا سجدہ کریں۔ پھر دوسری رکعت کے لیے کھڑے ہو جائیں اور الفاتحہ اور سورت دہرائیں، پھر پہلے کی طرح رکوع اور دو سجدے کریں۔',
        hi: 'उसी तसबीह के साथ दूसरा सजदा करें। फिर दूसरी रकअत के लिए खड़े हो जाएँ और अल-फ़ातिहा व सूरह दोहराएँ, फिर पहले की तरह रुकू और दो सजदे करें।',
        ar: 'اسجد مرة ثانية بنفس التسبيح. ثم قم للركعة الثانية وكرر الفاتحة وسورة، ثم الركوع والسجدتين كما سبق.'
      }
    },
    {
      key: 'qadah', items: ['tashahhud', 'durood', 'dua-after-durood'],
      name: { en: 'Qa‘dah — The Final Sitting', ur: 'قعدہ — آخری بیٹھک', hi: 'क़अदह — अंतिम बैठक', ar: 'القعدة الأخيرة' },
      text: {
        en: 'After the last rak‘ah, sit and recite the Tashahhud. In the final rak‘ah of the prayer, add Durood-e-Ibrahim and then a dua — such as Rabbana atina.',
        ur: 'آخری رکعت کے بعد بیٹھ کر تشہد پڑھیں۔ نماز کی آخری رکعت میں درودِ ابراہیمی اور پھر کوئی دعا — مثلاً ربنا آتنا — پڑھیں۔',
        hi: 'अंतिम रकअत के बाद बैठकर तशह्हुद पढ़ें। नमाज़ की अंतिम रकअत में दुरूद-ए-इब्राहीमी और फिर कोई दुआ — जैसे रब्बना आतिना — पढ़ें।',
        ar: 'بعد الركعة الأخيرة اجلس واقرأ التشهد. وفي الركعة الأخيرة من الصلاة أضف الصلاة الإبراهيمية ثم دعاءً مثل «ربنا آتنا».'
      }
    },
    {
      key: 'salam', items: ['salam'],
      name: { en: 'Salam — Ending the Prayer', ur: 'سلام — نماز کا اختتام', hi: 'सलाम — नमाज़ का समापन', ar: 'التسليم' },
      text: {
        en: 'Turn the face to the right and say the Salam, then to the left and say it again. The prayer is complete.',
        ur: 'چہرہ دائیں طرف پھیر کر سلام کہیں، پھر بائیں طرف پھیر کر دوبارہ کہیں۔ نماز مکمل ہو گئی۔',
        hi: 'चेहरा दाईं ओर मोड़कर सलाम कहें, फिर बाईं ओर मोड़कर दोबारा कहें। नमाज़ पूर्ण हो गई।',
        ar: 'التفت بوجهك إلى اليمين وقل السلام، ثم إلى اليسار وقلها مرة أخرى. تمت الصلاة.'
      }
    }
  ];

  /* The recitations themselves, in prayer order. */
  var ITEMS = [
    {
      id: 'takbir', pos: 'qiyam', ref: 'Agreed upon — Bukhari & Muslim',
      ar: 'اللهُ أَكْبَرُ',
      tr: 'Allahu Akbar.',
      en: 'Allah is the Greatest. (The opening Takbir — Takbir-e-Tahrima — begins the prayer.)',
      ur: 'اللہ سب سے بڑا ہے۔ (تکبیرِ تحریمہ — اسی سے نماز شروع ہوتی ہے۔)',
      hi: 'अल्लाह सबसे बड़ा है। (तकबीर-ए-तहरीमा — इसी से नमाज़ आरंभ होती है।)'
    },
    {
      id: 'sana', pos: 'qiyam', ref: 'Abu Dawud 776 · At-Tirmidhi 243',
      ar: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ',
      tr: 'Subhanakallahumma wa bihamdika, wa tabarakasmuka, wa ta‘ala jadduka, wa la ilaha ghayruk.',
      en: 'Glory be to You, O Allah, and praise be to You; blessed is Your name, exalted is Your majesty, and there is no god but You.',
      ur: 'اے اللہ! تو پاک ہے اور تیری ہی تعریف ہے، تیرا نام بابرکت ہے، تیری شان بلند ہے، اور تیرے سوا کوئی معبود نہیں۔',
      hi: 'हे अल्लाह! तू पवित्र है और तेरी ही प्रशंसा है, तेरा नाम बरकत वाला है, तेरी शान ऊँची है, और तेरे सिवा कोई पूज्य नहीं।'
    },
    {
      id: 'taawwuz', pos: 'qiyam', ref: 'Quran 16:98',
      ar: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
      tr: 'A‘udhu billahi minash-shaytanir-rajim.',
      en: 'I seek refuge in Allah from Satan, the rejected. (Said quietly before reciting.)',
      ur: 'میں مردود شیطان سے اللہ کی پناہ چاہتا ہوں۔ (قرأت سے پہلے آہستہ کہا جاتا ہے۔)',
      hi: 'मैं धिक्कारे हुए शैतान से अल्लाह की शरण चाहता हूँ। (पढ़ने से पहले धीरे से कहा जाता है।)'
    },
    {
      id: 'basmala', pos: 'qiyam', ref: 'Quran 1:1',
      ar: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      tr: 'Bismillahir-Rahmanir-Rahim.',
      en: 'In the name of Allah, the Most Gracious, the Most Merciful.',
      ur: 'اللہ کے نام سے، جو بڑا مہربان، نہایت رحم والا ہے۔',
      hi: 'अल्लाह के नाम से, जो अत्यंत दयालु, असीम कृपावान है।'
    },
    {
      id: 'fatiha', pos: 'qiyam', ref: 'Quran 1:1–7',
      ar: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمَٰنِ الرَّحِيمِ ﴿٣﴾ مَالِكِ يَوْمِ الدِّينِ ﴿٤﴾ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ﴿٥﴾ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ﴿٦﴾ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ﴿٧﴾',
      tr: 'Bismillahir-Rahmanir-Rahim. Alhamdu lillahi Rabbil-‘alamin. Ar-Rahmanir-Rahim. Maliki yawmid-din. Iyyaka na‘budu wa iyyaka nasta‘in. Ihdinas-siratal-mustaqim. Siratal-ladhina an‘amta ‘alayhim, ghayril-maghdubi ‘alayhim wa lad-dallin.',
      en: 'In the name of Allah, the Most Gracious, the Most Merciful. All praise is for Allah, Lord of the worlds. The Most Gracious, the Most Merciful. Master of the Day of Judgement. You alone we worship, and You alone we ask for help. Guide us along the Straight Path — the path of those You have blessed; not of those who earned Your anger, nor of those who went astray. (Then say: Ameen.)',
      ur: 'اللہ کے نام سے، جو بڑا مہربان، نہایت رحم والا ہے۔ سب تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا رب ہے۔ بڑا مہربان، نہایت رحم والا۔ بدلے کے دن کا مالک۔ ہم تیری ہی عبادت کرتے ہیں اور تجھ ہی سے مدد چاہتے ہیں۔ ہمیں سیدھا راستہ دکھا۔ ان لوگوں کا راستہ جن پر تو نے انعام فرمایا؛ نہ ان کا جن پر غضب ہوا اور نہ گمراہوں کا۔ (پھر کہیں: آمین)',
      hi: 'अल्लाह के नाम से, जो अत्यंत दयालु, असीम कृपावान है। सारी प्रशंसा अल्लाह के लिए है जो समस्त संसारों का रब है। अत्यंत दयालु, असीम कृपावान। बदले के दिन का स्वामी। हम तेरी ही उपासना करते हैं और तुझ ही से सहायता चाहते हैं। हमें सीधा मार्ग दिखा। उन लोगों का मार्ग जिन पर तूने कृपा की; न उनका जिन पर क्रोध हुआ और न भटके हुओं का। (फिर कहें: आमीन)'
    },
    {
      id: 'ikhlas', pos: 'qiyam', ref: 'Quran 112:1–4',
      ar: 'قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾',
      tr: 'Qul huwallahu ahad. Allahus-samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.',
      en: 'Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born. And there is none like Him. (A short surah recited after Al-Fatiha in the first two rak‘ahs.)',
      ur: 'کہہ دو: وہ اللہ ایک ہے۔ اللہ بے نیاز ہے۔ نہ اس نے کسی کو جنا اور نہ وہ جنا گیا۔ اور کوئی اس کے برابر نہیں۔ (پہلی دو رکعتوں میں الفاتحہ کے بعد پڑھی جانے والی ایک مختصر سورت۔)',
      hi: 'कह दो: वह अल्लाह एक है। अल्लाह निस्पृह है। न उसने किसी को जन्म दिया और न वह जन्मा गया। और कोई उसके समान नहीं। (पहली दो रकअतों में अल-फ़ातिहा के बाद पढ़ी जाने वाली एक छोटी सूरह।)'
    },
    {
      id: 'ruku', pos: 'ruku', ref: 'Sahih Muslim 772', repeat: 3,
      ar: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
      tr: 'Subhana Rabbiyal-‘Azim.',
      en: 'Glory be to my Lord, the Most Great. (Said three times in Ruku.)',
      ur: 'پاک ہے میرا رب، عظمت والا۔ (رکوع میں تین بار کہا جاتا ہے۔)',
      hi: 'पवित्र है मेरा रब, महानता वाला। (रुकू में तीन बार कहा जाता है।)'
    },
    {
      id: 'samiallah', pos: 'qawmah', ref: 'Bukhari 796 · Sahih Muslim 392',
      ar: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ، رَبَّنَا وَلَكَ الْحَمْدُ',
      tr: 'Sami‘Allahu liman hamidah. Rabbana wa lakal-hamd.',
      en: 'Allah hears the one who praises Him. Our Lord, and to You belongs all praise. (Said while rising from Ruku and standing.)',
      ur: 'اللہ نے اس کی سن لی جس نے اس کی تعریف کی۔ اے ہمارے رب! اور تیرے ہی لیے سب تعریف ہے۔ (رکوع سے اٹھتے اور کھڑے ہو کر کہا جاتا ہے۔)',
      hi: 'अल्लाह ने उसकी सुन ली जिसने उसकी प्रशंसा की। हे हमारे रब! और तेरे ही लिए सारी प्रशंसा है। (रुकू से उठते और खड़े होकर कहा जाता है।)'
    },
    {
      id: 'sajdah', pos: 'sajdah1', ref: 'Sahih Muslim 772', repeat: 3,
      ar: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
      tr: 'Subhana Rabbiyal-A‘la.',
      en: 'Glory be to my Lord, the Most High. (Said three times in each Sajdah.)',
      ur: 'پاک ہے میرا رب، سب سے بلند۔ (ہر سجدے میں تین بار کہا جاتا ہے۔)',
      hi: 'पवित्र है मेरा रब, सबसे ऊँचा। (प्रत्येक सजदे में तीन बार कहा जाता है।)'
    },
    {
      id: 'jalsah', pos: 'jalsah', ref: 'Abu Dawud 874 · Ibn Majah 897', repeat: 2,
      ar: 'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي',
      tr: 'Rabbighfir li, Rabbighfir li.',
      en: 'My Lord, forgive me; my Lord, forgive me. (Said sitting between the two prostrations.)',
      ur: 'اے میرے رب! مجھے بخش دے، اے میرے رب! مجھے بخش دے۔ (دونوں سجدوں کے درمیان بیٹھ کر کہا جاتا ہے۔)',
      hi: 'हे मेरे रब! मुझे क्षमा कर, हे मेरे रब! मुझे क्षमा कर। (दोनों सजदों के बीच बैठकर कहा जाता है।)'
    },
    {
      id: 'tashahhud', pos: 'qadah', ref: 'Bukhari 831 · Sahih Muslim 402',
      ar: 'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
      tr: 'At-tahiyyatu lillahi was-salawatu wat-tayyibat. As-salamu ‘alayka ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. As-salamu ‘alayna wa ‘ala ‘ibadillahis-salihin. Ash-hadu an la ilaha illallah, wa ash-hadu anna Muhammadan ‘abduhu wa rasuluh.',
      en: 'All compliments, prayers and pure words are for Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness that there is no god but Allah, and I bear witness that Muhammad is His servant and His Messenger.',
      ur: 'تمام تعریفیں، نمازیں اور پاکیزہ کلمات اللہ کے لیے ہیں۔ اے نبی! آپ پر سلام ہو اور اللہ کی رحمت اور اس کی برکتیں ہوں۔ ہم پر اور اللہ کے نیک بندوں پر سلام ہو۔ میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، اور میں گواہی دیتا ہوں کہ محمد ﷺ اس کے بندے اور اس کے رسول ہیں۔',
      hi: 'सारी प्रशंसाएँ, नमाज़ें और पवित्र वचन अल्लाह के लिए हैं। हे नबी! आप पर सलाम हो और अल्लाह की दया और उसकी बरकतें हों। हम पर और अल्लाह के नेक बंदों पर सलाम हो। मैं गवाही देता हूँ कि अल्लाह के सिवा कोई पूज्य नहीं, और मैं गवाही देता हूँ कि मुहम्मद ﷺ उसके बंदे और उसके दूत हैं।'
    },
    {
      id: 'durood', pos: 'qadah', ref: 'Bukhari 3370 · Sahih Muslim 406',
      ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',
      tr: 'Allahumma salli ‘ala Muhammadin wa ‘ala ali Muhammad, kama sallayta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidun Majid. Allahumma barik ‘ala Muhammadin wa ‘ala ali Muhammad, kama barakta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidun Majid.',
      en: 'O Allah, send blessings upon Muhammad and upon the family of Muhammad, as You sent blessings upon Ibrahim and upon the family of Ibrahim — indeed, You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim — indeed, You are Praiseworthy, Glorious. (Durood-e-Ibrahim, recited in the final sitting.)',
      ur: 'اے اللہ! محمد ﷺ پر اور آلِ محمد پر رحمت نازل فرما، جیسا کہ تو نے ابراہیم علیہ السلام پر اور آلِ ابراہیم پر رحمت نازل فرمائی؛ بے شک تو قابلِ تعریف، بزرگی والا ہے۔ اے اللہ! محمد ﷺ پر اور آلِ محمد پر برکت نازل فرما، جیسا کہ تو نے ابراہیم علیہ السلام پر اور آلِ ابراہیم پر برکت نازل فرمائی؛ بے شک تو قابلِ تعریف، بزرگی والا ہے۔ (درودِ ابراہیمی، آخری قعدے میں پڑھا جاتا ہے۔)',
      hi: 'हे अल्लाह! मुहम्मद ﷺ पर और मुहम्मद के परिवार पर दया भेज, जैसा कि तूने इब्राहीम अलैहिस्सलाम पर और इब्राहीम के परिवार पर दया भेजी; निश्चय ही तू प्रशंसनीय, महिमावान है। हे अल्लाह! मुहम्मद ﷺ पर और मुहम्मद के परिवार पर बरकत भेज, जैसा कि तूने इब्राहीम अलैहिस्सलाम पर और इब्राहीम के परिवार पर बरकत भेजी; निश्चय ही तू प्रशंसनीय, महिमावान है। (दुरूद-ए-इब्राहीमी, अंतिम बैठक में पढ़ा जाता है।)'
    },
    {
      id: 'dua-after-durood', pos: 'qadah', ref: 'Quran 2:201',
      ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
      tr: 'Rabbana atina fid-dunya hasanah, wa fil-akhirati hasanah, wa qina ‘adhaban-nar.',
      en: 'Our Lord, give us good in this world and good in the Hereafter, and shield us from the punishment of the Fire. (A well-known dua recited after the Durood, before the Salam.)',
      ur: 'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما، اور ہمیں آگ کے عذاب سے بچا۔ (درود کے بعد، سلام سے پہلے پڑھی جانے والی مشہور دعا۔)',
      hi: 'हे हमारे रब! हमें दुनिया में भी भलाई दे और आख़िरत में भी भलाई दे, और हमें आग के अज़ाब से बचा। (दुरूद के बाद, सलाम से पहले पढ़ी जाने वाली प्रसिद्ध दुआ।)'
    },
    {
      id: 'salam', pos: 'salam', ref: 'Abu Dawud 996',
      ar: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
      tr: 'As-salamu ‘alaykum wa rahmatullah.',
      en: 'Peace be upon you and the mercy of Allah. (Said turning the face to the right, then again to the left — the prayer ends.)',
      ur: 'تم پر سلامتی ہو اور اللہ کی رحمت ہو۔ (چہرہ دائیں طرف پھیر کر، پھر بائیں طرف پھیر کر کہا جاتا ہے — نماز ختم ہو جاتی ہے۔)',
      hi: 'तुम पर शांति हो और अल्लाह की दया हो। (चेहरा दाईं ओर मोड़कर, फिर बाईं ओर मोड़कर कहा जाता है — नमाज़ समाप्त हो जाती है।)'
    }
  ];

  global.NAMAZ = { RAKAHS: RAKAHS, STEPS: STEPS, ITEMS: ITEMS };
})(window);
