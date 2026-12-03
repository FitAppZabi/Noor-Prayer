/*
 * verses.js — Verse of the day + daily reminders for Noor Prayer.
 *
 * Verses are short, universally transmitted Quranic verses quoted with
 * their exact references. Translations are faithful renderings in the
 * style of the widely published standard translations (Saheeh
 * International for English). Reminders are carried over from the
 * Prayer Times Companion app (original one-line reflections, not
 * religious texts). Everything is local — works fully offline.
 */
(function (global) {
  'use strict';

  var VERSES = [
    {
      ref: 'Quran 94:6',
      ar: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
      en: 'Indeed, with hardship comes ease.',
      ur: 'بے شک مشکل کے ساتھ آسانی ہے۔',
      hi: 'निश्चय ही कठिनाई के साथ आसानी है।'
    },
    {
      ref: 'Quran 13:28',
      ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
      en: 'Verily, in the remembrance of Allah do hearts find rest.',
      ur: 'سنو! اللہ کے ذکر ہی سے دلوں کو اطمینان حاصل ہوتا ہے۔',
      hi: 'सुनो! अल्लाह के स्मरण ही से दिलों को शांति मिलती है।'
    },
    {
      ref: 'Quran 2:152',
      ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
      en: 'So remember Me; I will remember you. Be grateful to Me and do not deny Me.',
      ur: 'پس تم مجھے یاد کرو، میں تمہیں یاد کروں گا، اور میرا شکر ادا کرو اور ناشکری نہ کرو۔',
      hi: 'अतः तुम मुझे याद करो, मैं तुम्हें याद करूँगा, और मेरा आभार मानो और कृतघ्न न बनो।'
    },
    {
      ref: 'Quran 2:286',
      ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
      en: 'Allah does not burden a soul beyond what it can bear.',
      ur: 'اللہ کسی جان پر اس کی طاقت سے زیادہ بوجھ نہیں ڈالتا۔',
      hi: 'अल्लाह किसी प्राण पर उसकी क्षमता से अधिक बोझ नहीं डालता।'
    },
    {
      ref: 'Quran 65:3',
      ar: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
      en: 'And whoever relies upon Allah — then He is sufficient for him.',
      ur: 'اور جو اللہ پر بھروسا کرے تو وہ اس کے لیے کافی ہے۔',
      hi: 'और जो अल्लाह पर भरोसा करे तो वह उसके लिए पर्याप्त है।'
    },
    {
      ref: 'Quran 40:60',
      ar: 'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
      en: 'And your Lord says: Call upon Me; I will respond to you.',
      ur: 'اور تمہارے رب نے فرمایا: مجھے پکارو، میں تمہاری دعا قبول کروں گا۔',
      hi: 'और तुम्हारे रब ने कहा: मुझे पुकारो, मैं तुम्हारी दुआ स्वीकार करूँगा।'
    },
    {
      ref: 'Quran 14:7',
      ar: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
      en: 'If you are grateful, I will surely increase you in favour.',
      ur: 'اگر تم شکر ادا کرو گے تو میں تمہیں ضرور اور زیادہ عطا کروں گا۔',
      hi: 'यदि तुम आभार मानोगे तो मैं तुम्हें अवश्य और अधिक दूँगा।'
    },
    {
      ref: 'Quran 3:160',
      ar: 'إِن يَنصُرْكُمُ اللَّهُ فَلَا غَالِبَ لَكُمْ',
      en: 'If Allah helps you, no one can overcome you.',
      ur: 'اگر اللہ تمہاری مدد کرے تو کوئی تم پر غالب نہیں آ سکتا۔',
      hi: 'यदि अल्लाह तुम्हारी सहायता करे तो कोई तुम पर विजय नहीं पा सकता।'
    },
    {
      ref: 'Quran 2:186',
      ar: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ',
      en: 'And when My servants ask you about Me — indeed, I am near.',
      ur: 'اور جب میرے بندے آپ سے میرے بارے میں پوچھیں تو (کہہ دیجیے) میں قریب ہوں۔',
      hi: 'और जब मेरे बंदे आपसे मेरे बारे में पूछें तो (कह दीजिए) मैं निकट हूँ।'
    },
    {
      ref: 'Quran 29:69',
      ar: 'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا',
      en: 'And those who strive for Us — We will surely guide them to Our paths.',
      ur: 'اور جو لوگ ہمارے راستے میں کوشش کرتے ہیں، ہم ضرور انہیں اپنے راستوں کی ہدایت دیتے ہیں۔',
      hi: 'और जो लोग हमारे मार्ग में प्रयास करते हैं, हम अवश्य उन्हें अपने मार्गों की ओर मार्गदर्शन देते हैं।'
    }
  ];

  /* One-line daily reflections (from Prayer Times Companion). */
  var REMINDERS = [
    'Begin with Bismillah — the day opens with His name.',
    'The five prayers are five pauses that give the day its shape.',
    'A short prayer on time is worth more than a long one delayed.',
    'After Fajr, a few quiet minutes of remembrance set the tone for everything.',
    'Gratitude turns an ordinary meal into a blessing.',
    'Call your parents today — a small call, a large reward.',
    'Forgive someone today; it lightens your own heart first.',
    'One page of the Quran a day keeps the heart connected.',
    'Give something small in charity — it never decreases wealth.',
    'Before sleep, end the day the way it began: with His name.',
    'Patience is also worship — especially when it is hardest.',
    'The best dhikr is a heart that remembers, not only a tongue that counts.',
    'Make dua for others; the angels say “Ameen, and for you the same.”',
    'Friday is a gift in the middle of the week — dress well, arrive early, listen.'
  ];

  global.VERSES = { LIST: VERSES, REMINDERS: REMINDERS };
})(window);
