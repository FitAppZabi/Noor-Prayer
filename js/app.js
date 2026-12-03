/*
 * app.js — Noor Prayer application logic.
 * Successor to Prayer Times Companion: the prayer-time engine
 * (js/praytimes.js), duas data (js/duas.js) and i18n base table
 * (js/i18n.js) are reused unchanged; this file adds the verse of
 * the day, favourite duas (stars), the Namaz Guide, a Hijri month
 * grid, voice announcements (Web Speech API), an honest ad-slot
 * component and a Premium screen. Times are computed locally and
 * everything works offline after first load — the only network
 * call in the app is the optional Ask view (js/ask.js), which
 * talks to Google Gemini only when the user has saved their own
 * API key and asks a question.
 */
(function () {
  'use strict';

  /* ---------------- Monetization CONFIG (honest placeholders) ---------------
   * Ads stay INVISIBLE until a real publisher ID is entered here.
   * Premium prices are placeholders shown as-is; no checkout exists
   * in the web version — purchases open at the Google Play launch. */
  var CONFIG = {
    adsenseClientId: '',            // e.g. 'ca-pub-XXXXXXXXXXXXXXXX' — empty = no ads, ever
    admobAppId: '',                 // reserved for the Android build
    premium: {
      monthlyPrice: '$—',           // placeholder until Play Console products exist
      yearlyPrice: '$—'
    }
  };

  /* Adapter over the engine API (window.PrayerCalc in js/praytimes.js). */
  var PC = (function () {
    var C = window.PrayerCalc;
    return {
      METHODS: C.METHODS,
      METHOD_ORDER: ['UAE', 'MAKKAH', 'KARACHI', 'MWL', 'ISNA', 'EGYPT', 'DIYANET', 'QATAR', 'KUWAIT', 'SINGAPORE', 'JAKIM', 'KEMENAG', 'MOON'],
      qiblaBearing: C.qiblaBearing,
      getTimes: function (y, m, d, lat, lng, tz, method, asr) {
        return C.compute({
          year: y, month: m, day: d, lat: lat, lng: lng,
          tzOffset: C.tzOffsetHours(y, m, d, tz), method: method, asrFactor: asr
        });
      },
      formatTime: function (mins) {
        if (mins === null || mins === undefined || isNaN(mins)) return '—';
        var total = Math.round(mins), h24 = Math.floor(total / 60) % 24, mm = total % 60;
        var h = h24 % 12; if (h === 0) h = 12;
        return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h24 < 12 ? 'AM' : 'PM');
      }
    };
  })();
  var TR = window.I18N.TRANSLATIONS;
  var LS_SETTINGS = 'noor-settings', LS_TASBIH = 'noor-tasbih', LS_FAVORITES = 'noor-favorites';

  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- Cities (name, country, lat, lng, IANA tz) ---------------- */
  var CITIES = [
    ['Makkah', 'Saudi Arabia', 21.4225, 39.8262, 'Asia/Riyadh'],
    ['Madinah', 'Saudi Arabia', 24.4672, 39.6111, 'Asia/Riyadh'],
    ['Jeddah', 'Saudi Arabia', 21.4858, 39.1925, 'Asia/Riyadh'],
    ['Riyadh', 'Saudi Arabia', 24.7136, 46.6753, 'Asia/Riyadh'],
    ['Dubai', 'UAE', 25.2048, 55.2708, 'Asia/Dubai'],
    ['Abu Dhabi', 'UAE', 24.4539, 54.3773, 'Asia/Dubai'],
    ['Sharjah', 'UAE', 25.3463, 55.4209, 'Asia/Dubai'],
    ['Doha', 'Qatar', 25.2854, 51.5310, 'Asia/Qatar'],
    ['Kuwait City', 'Kuwait', 29.3759, 47.9774, 'Asia/Kuwait'],
    ['Muscat', 'Oman', 23.5880, 58.3829, 'Asia/Muscat'],
    ['Manama', 'Bahrain', 26.2285, 50.5860, 'Asia/Bahrain'],
    ['Karachi', 'Pakistan', 24.8608, 67.0011, 'Asia/Karachi'],
    ['Lahore', 'Pakistan', 31.5497, 74.3436, 'Asia/Karachi'],
    ['Islamabad', 'Pakistan', 33.7294, 73.0931, 'Asia/Karachi'],
    ['Faisalabad', 'Pakistan', 31.4504, 73.1350, 'Asia/Karachi'],
    ['Peshawar', 'Pakistan', 34.0151, 71.5249, 'Asia/Karachi'],
    ['Delhi', 'India', 28.6139, 77.2090, 'Asia/Kolkata'],
    ['Mumbai', 'India', 19.0760, 72.8777, 'Asia/Kolkata'],
    ['Hyderabad', 'India', 17.3850, 78.4867, 'Asia/Kolkata'],
    ['Bangalore', 'India', 12.9716, 77.5946, 'Asia/Kolkata'],
    ['Chennai', 'India', 13.0827, 80.2707, 'Asia/Kolkata'],
    ['Dhaka', 'Bangladesh', 23.8103, 90.4125, 'Asia/Dhaka'],
    ['Colombo', 'Sri Lanka', 6.9271, 79.8612, 'Asia/Colombo'],
    ['Kabul', 'Afghanistan', 34.5553, 69.2075, 'Asia/Kabul'],
    ['Tehran', 'Iran', 35.6892, 51.3890, 'Asia/Tehran'],
    ['Baghdad', 'Iraq', 33.3152, 44.3661, 'Asia/Baghdad'],
    ['Jerusalem', 'Palestine', 31.7683, 35.2137, 'Asia/Jerusalem'],
    ['Amman', 'Jordan', 31.9454, 35.9284, 'Asia/Amman'],
    ['Cairo', 'Egypt', 30.0444, 31.2357, 'Africa/Cairo'],
    ['Istanbul', 'Türkiye', 41.0082, 28.9784, 'Europe/Istanbul'],
    ['Ankara', 'Türkiye', 39.9334, 32.8597, 'Europe/Istanbul'],
    ['Jakarta', 'Indonesia', -6.2088, 106.8456, 'Asia/Jakarta'],
    ['Kuala Lumpur', 'Malaysia', 3.1390, 101.6869, 'Asia/Kuala_Lumpur'],
    ['Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
    ['London', 'United Kingdom', 51.5074, -0.1278, 'Europe/London'],
    ['Paris', 'France', 48.8566, 2.3522, 'Europe/Paris'],
    ['Berlin', 'Germany', 52.5200, 13.4050, 'Europe/Berlin'],
    ['Toronto', 'Canada', 43.6532, -79.3832, 'America/Toronto'],
    ['New York', 'USA', 40.7128, -74.0060, 'America/New_York'],
    ['Chicago', 'USA', 41.8781, -87.6298, 'America/Chicago'],
    ['Houston', 'USA', 29.7604, -95.3698, 'America/Chicago'],
    ['Los Angeles', 'USA', 34.0522, -118.2437, 'America/Los_Angeles'],
    ['Sydney', 'Australia', -33.8688, 151.2093, 'Australia/Sydney'],
    ['Melbourne', 'Australia', -37.8136, 144.9631, 'Australia/Sydney'],
    ['Auckland', 'New Zealand', -36.8485, 174.7633, 'Pacific/Auckland'],
    ['Cape Town', 'South Africa', -33.9249, 18.4241, 'Africa/Johannesburg']
  ];

  var PRAYERS = [
    { key: 'fajr', arabic: 'الفجر', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 6V3M4.9 9.9l-1.4-1.4M19.1 9.9l1.4-1.4"/></svg>' },
    { key: 'sunrise', arabic: 'الشروق', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h16M6 20a6 6 0 0 1 12 0M12 8V4M5.6 11 4 9.4M18.4 11 20 9.4"/></svg>' },
    { key: 'dhuhr', arabic: 'الظهر', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>' },
    { key: 'asr', arabic: 'العصر', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="3.4"/><path d="M11 4.5V2.8M4.5 11H2.8M6.1 6.1 4.9 4.9M17 21l3.5-3.5M21 14.5A8 8 0 0 1 9.5 21"/></svg>' },
    { key: 'maghrib', arabic: 'المغرب', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 16h16M6 16a6 6 0 0 1 12 0M12 4V7M5 8.5 3.8 7.3M19 8.5l1.2-1.2M3 20h18"/></svg>' },
    { key: 'isha', arabic: 'العشاء', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/></svg>' }
  ];
  var PRAYER_KEYS = PRAYERS.map(function (p) { return p.key; });
  var ANNOUNCE_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  var DHIKR = [
    { ar: 'سُبْحَانَ الله', tr: 'SubhanAllah' },
    { ar: 'الْحَمْدُ لِلَّه', tr: 'Alhamdulillah' },
    { ar: 'اللهُ أَكْبَر', tr: 'Allahu Akbar' },
    { ar: 'لَا إِلَهَ إِلَّا الله', tr: 'La ilaha illallah' }
  ];

  /* ---------------- Settings & state ---------------- */
  function zeroAdjust() { return { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }; }
  function zeroNotif() { return { fajr: false, sunrise: false, dhuhr: false, asr: false, maghrib: false, isha: false }; }

  /* Official calculation convention per built-in city: [method, asrFactor],
     parallel to CITIES (same index). null = keep the generic MWL default.
     Applied when the user picks the city (and via TZ_CALC for GPS), so a
     Dubai user gets the UAE official times instead of generic MWL. */
  var CITY_CALC = [
    ['MAKKAH', 1], ['MAKKAH', 1], ['MAKKAH', 1], ['MAKKAH', 1],   // Makkah, Madinah, Jeddah, Riyadh
    ['UAE', 1], ['UAE', 1], ['UAE', 1],                            // Dubai, Abu Dhabi, Sharjah
    ['QATAR', 1],                                                  // Doha
    ['KUWAIT', 1],                                                 // Kuwait City
    null, null,                                                    // Muscat, Manama (no clear single convention)
    ['KARACHI', 2], ['KARACHI', 2], ['KARACHI', 2], ['KARACHI', 2], ['KARACHI', 2], // Karachi..Peshawar
    ['KARACHI', 2], ['KARACHI', 2], ['KARACHI', 2], ['KARACHI', 2], ['KARACHI', 2], // Delhi..Chennai
    ['KARACHI', 2],                                                // Dhaka
    ['KARACHI', 2],                                                // Colombo
    ['KARACHI', 2],                                                // Kabul
    null, null, null, null,                                        // Tehran, Baghdad, Jerusalem, Amman
    ['EGYPT', 1],                                                  // Cairo
    ['DIYANET', 2], ['DIYANET', 2],                                // Istanbul, Ankara (Diyanet Asr is Hanafi)
    ['KEMENAG', 1],                                                // Jakarta
    ['JAKIM', 1],                                                  // Kuala Lumpur
    ['SINGAPORE', 1],                                              // Singapore
    null, null, null,                                              // London, Paris, Berlin
    ['ISNA', 1], ['ISNA', 1], ['ISNA', 1], ['ISNA', 1], ['ISNA', 1], // Toronto..Los Angeles
    null, null, null, null                                         // Sydney, Melbourne, Auckland, Cape Town
  ];
  /* Same idea keyed by IANA timezone, for GPS (custom) locations. */
  var TZ_CALC = {
    'Asia/Dubai': ['UAE', 1], 'Asia/Riyadh': ['MAKKAH', 1], 'Asia/Qatar': ['QATAR', 1],
    'Asia/Kuwait': ['KUWAIT', 1], 'Asia/Karachi': ['KARACHI', 2], 'Asia/Kolkata': ['KARACHI', 2],
    'Asia/Dhaka': ['KARACHI', 2], 'Asia/Colombo': ['KARACHI', 2], 'Asia/Kabul': ['KARACHI', 2],
    'Africa/Cairo': ['EGYPT', 1], 'Europe/Istanbul': ['DIYANET', 2],
    'Asia/Jakarta': ['KEMENAG', 1], 'Asia/Kuala_Lumpur': ['JAKIM', 1], 'Asia/Singapore': ['SINGAPORE', 1]
  };
  function applyCalc(calc) {
    if (!calc) return;
    settings.method = calc[0]; settings.asr = calc[1];
  }

  var settings = {
    method: 'UAE', asr: 1, cityIndex: 4, custom: null,
    lang: 'en', theme: 'light', hijriAdj: 0,
    adjust: zeroAdjust(), notif: zeroNotif(), adhan: false, voice: false
  };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_SETTINGS) || 'null');
    if (saved) {
      for (var k in settings) if (saved[k] !== undefined) settings[k] = saved[k];
      settings.adjust = Object.assign(zeroAdjust(), saved.adjust || {});
      settings.notif = Object.assign(zeroNotif(), saved.notif || {});
    }
  } catch (e) { /* fresh start */ }

  /* One-time theme migration (owner's order, 2026-12-03): the app used to
     default to the dark theme, so installed copies may carry a stored
     theme:'dark' that overrides the new white/green default. Force 'light'
     exactly once; after this migration a deliberate Dark choice made in
     Settings is respected (the flag prevents re-forcing). */
  var LS_THEME_MIGRATED = 'noor-theme-migrated-v2';
  try {
    if (!localStorage.getItem(LS_THEME_MIGRATED)) {
      if (settings.theme !== 'light') { settings.theme = 'light'; saveSettings(); }
      localStorage.setItem(LS_THEME_MIGRATED, '1');
    }
  } catch (e) { /* ignore */ }

  /* One-time calculation migration (accuracy fix, 2026-12-03): installs made
     before the regional-methods release carry the old factory default
     method 'MWL' everywhere — for Dubai that meant Isha ~5 minutes early
     and Dhuhr/Maghrib ~3 minutes early versus the UAE official timetable.
     If the stored method is still that untouched default, switch to the
     official convention for the user's current city (or GPS timezone).
     A method the user deliberately picked (anything but 'MWL') is kept. */
  var LS_CALC_MIGRATED = 'noor-calc-migrated-v5';
  try {
    if (!localStorage.getItem(LS_CALC_MIGRATED)) {
      if (settings.method === 'MWL') {
        if (settings.custom && settings.custom.tz) applyCalc(TZ_CALC[settings.custom.tz]);
        else applyCalc(CITY_CALC[settings.cityIndex]);
        saveSettings();
      }
      localStorage.setItem(LS_CALC_MIGRATED, '1');
    }
  } catch (e) { /* ignore */ }

  function saveSettings() { try { localStorage.setItem(LS_SETTINGS, JSON.stringify(settings)); } catch (e) {} }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  var tasbih = { date: todayKey(), count: 0, rounds: 0, todayTotal: 0, total: 0, target: 33, dhikr: 0, vibrate: true };
  try {
    var ts = JSON.parse(localStorage.getItem(LS_TASBIH) || 'null');
    if (ts) tasbih = ts;
    if (tasbih.date !== todayKey()) {
      tasbih = { date: todayKey(), count: 0, rounds: 0, todayTotal: 0,
                 total: tasbih.total || 0, target: tasbih.target || 33,
                 dhikr: tasbih.dhikr || 0, vibrate: tasbih.vibrate !== false };
    }
  } catch (e) { /* ignore */ }
  function saveTasbih() { try { localStorage.setItem(LS_TASBIH, JSON.stringify(tasbih)); } catch (e) {} }

  /* Favourite duas — a persisted array of dua ids. */
  var favorites = [];
  try { favorites = JSON.parse(localStorage.getItem(LS_FAVORITES) || '[]'); } catch (e) { favorites = []; }
  if (!Array.isArray(favorites)) favorites = [];
  function saveFavorites() { try { localStorage.setItem(LS_FAVORITES, JSON.stringify(favorites)); } catch (e) {} }
  function toggleFavorite(id) {
    var i = favorites.indexOf(id);
    if (i === -1) favorites.push(id); else favorites.splice(i, 1);
    saveFavorites();
    return i === -1;
  }

  var duaCat = 'all', duaQuery = '';
  var monthOffset = 0;
  var notifTimers = [];
  var currentView = 'times';
  var voiceFired = {};   // "dayStamp|prayerKey" -> true, guards repeat announcements

  /* ---------------- i18n helpers ---------------- */
  function t(key) {
    var d = TR[settings.lang] || TR.en;
    return d[key] !== undefined ? d[key] : TR.en[key];
  }
  function prayerName(key) { return (t('prayers') || TR.en.prayers)[key]; }
  function locale() { return (TR[settings.lang] || TR.en).locale; }

  function applyI18n() {
    document.documentElement.lang = settings.lang;
    document.documentElement.dir = (TR[settings.lang] || TR.en).dir;
    var els = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var v = t(els[i].getAttribute('data-i18n'));
      if (typeof v === 'string') els[i].textContent = v;
    }
    $('citySearch').placeholder = t('searchCity');
    $('duaSearch').placeholder = t('searchDuas');
  }

  function applyTheme() { document.documentElement.setAttribute('data-theme', settings.theme); }

  /* ---------------- Location helpers ---------------- */
  function currentLoc() {
    if (settings.custom) return settings.custom;
    var c = CITIES[settings.cityIndex] || CITIES[4];
    return { name: c[0] + ', ' + c[1], lat: c[2], lng: c[3], tz: c[4], manual: true };
  }

  function partsIn(tz, date) {
    var dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false
    });
    var o = {};
    dtf.formatToParts(date).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
    if (o.hour === 24) o.hour = 0;
    return o;
  }

  function adjusted(raw) {
    var out = {};
    PRAYER_KEYS.forEach(function (key) {
      out[key] = (raw[key] === null || raw[key] === undefined) ? null : raw[key] + (settings.adjust[key] || 0);
    });
    return out;
  }
  function computeFor(y, m, d, loc) {
    var raw = PC.getTimes(y, m, d, loc.lat, loc.lng, loc.tz, settings.method, settings.asr);
    return adjusted(raw);
  }
  function todaysTimes(loc) {
    var p = partsIn(loc.tz, new Date());
    return { times: computeFor(p.year, p.month, p.day, loc), parts: p };
  }

  function fmt(mins, loc) {
    if (mins === null || mins === undefined || isNaN(mins)) return '—';
    var dt = new Date(Date.UTC(2000, 0, 1, 0, 0) + Math.round(mins) * 60000);
    try {
      return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(dt);
    } catch (e) { return PC.formatTime(mins); }
  }
  function fmtPlain(mins) { return PC.formatTime(mins); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------------- Hijri ---------------- */
  function hijriPartsRaw(y, m, d) {
    var date = new Date(Date.UTC(y, m - 1, d));
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-u-ca-islamic', { year: 'numeric', month: 'numeric', day: 'numeric' })
        .formatToParts(date).forEach(function (p) { parts[p.type] = parseInt(p.value, 10); });
      if (parts.year) return parts;
    } catch (e) { /* fall through */ }
    return arithmeticHijri(y, m, d);
  }
  function hijriParts(y, m, d) {
    var shifted = new Date(Date.UTC(y, m - 1, d) + settings.hijriAdj * 86400000);
    return hijriPartsRaw(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate());
  }
  function hijriLong(y, m, d) {
    var shifted = new Date(Date.UTC(y, m - 1, d) + settings.hijriAdj * 86400000);
    try {
      return new Intl.DateTimeFormat(locale() + '-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(shifted);
    } catch (e) {
      var h = hijriParts(y, m, d);
      return h.day + ' / ' + h.month + ' / ' + h.year + ' AH';
    }
  }
  function arithmeticHijri(gy, gm, gd) {
    var jd = Math.floor(Date.UTC(gy, gm - 1, gd) / 86400000) + 2440588;
    var l = jd - 1948440 + 10632, n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    return { month: Math.floor((24 * l) / 709), day: l - Math.floor((709 * Math.floor((24 * l) / 709)) / 24), year: 30 * n + j - 30 };
  }
  function hijriToGregorian(hy, hm, hd) {
    var jd = hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948439.5;
    var base = new Date(Math.round(jd - 2440587.5) * 86400000);
    var candidates = [0, -1, 1, -2, 2, -3, 3];
    for (var i = 0; i < candidates.length; i++) {
      var cand = new Date(base.getTime() + candidates[i] * 86400000);
      var hp = hijriPartsRaw(cand.getUTCFullYear(), cand.getUTCMonth() + 1, cand.getUTCDate());
      if (hp.month === hm && hp.day === hd) return cand;
    }
    return base;
  }

  var ISLAMIC_EVENTS = [
    { key: 'newYear', m: 1, d: 1 }, { key: 'ashura', m: 1, d: 10 },
    { key: 'mawlid', m: 3, d: 12 }, { key: 'ramadan', m: 9, d: 1 },
    { key: 'fitr', m: 10, d: 1 }, { key: 'arafah', m: 12, d: 9 }, { key: 'adha', m: 12, d: 10 }
  ];

  /* ---------------- Render: times, verse, countdown ---------------- */
  var state = { nextKey: null, nextMins: null, nextIsTomorrow: false, loc: null, parts: null, dayStamp: '', todayTimes: null };

  function dayIndex() { return Math.floor(Date.now() / 86400000); }

  function renderVerse() {
    var verses = (window.VERSES && window.VERSES.LIST) || [];
    if (!verses.length) return;
    var v = verses[dayIndex() % verses.length];
    $('verseAr').textContent = v.ar;
    $('verseMean').textContent = v[settings.lang] || v.en;
    $('verseRef').textContent = v.ref;
    var reminders = (window.VERSES && window.VERSES.REMINDERS) || [];
    if (reminders.length) $('dailyReminder').textContent = reminders[dayIndex() % reminders.length];
  }

  function renderTimes() {
    var loc = currentLoc();
    var res = todaysTimes(loc);
    var times = res.times, p = res.parts;
    state.loc = loc; state.parts = p; state.todayTimes = times;
    state.dayStamp = p.year + '-' + p.month + '-' + p.day;

    var dateObj = new Date(Date.UTC(p.year, p.month - 1, p.day, 12));
    $('gregorianDate').textContent = new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dateObj);
    $('hijriDate').textContent = hijriLong(p.year, p.month, p.day);
    $('locationName').textContent = loc.name;

    var nowMin = p.hour * 60 + p.minute + p.second / 60;
    var nextKey = null;
    for (var i = 0; i < PRAYER_KEYS.length; i++) {
      if (times[PRAYER_KEYS[i]] !== null && times[PRAYER_KEYS[i]] > nowMin) { nextKey = PRAYER_KEYS[i]; break; }
    }
    var isTomorrow = false, nextMins;
    if (!nextKey) {
      nextKey = 'fajr'; isTomorrow = true;
      var tmr = new Date(Date.UTC(p.year, p.month - 1, p.day) + 86400000);
      nextMins = computeFor(tmr.getUTCFullYear(), tmr.getUTCMonth() + 1, tmr.getUTCDate(), loc).fajr;
    } else nextMins = times[nextKey];
    state.nextKey = nextKey; state.nextMins = nextMins; state.nextIsTomorrow = isTomorrow;

    $('nextName').textContent = prayerName(nextKey);
    $('nextTime').textContent = fmt(nextMins, loc) + (isTomorrow ? ' · ' + t('tomorrow') : '');
    $('nextSub').textContent = t('until') + ' ' + prayerName(nextKey);
    $('methodChip').textContent = t('methodChip') + ': ' + PC.METHODS[settings.method].label +
      ' · ' + (settings.asr === 2 ? t('asrHanafi') : t('asrShafii'));
    $('tzNote').textContent = t('timesFor') + ' ' + loc.name + ' (' + loc.tz.replace(/_/g, ' ') + ')';

    renderVerse();

    var list = $('prayerList'); list.innerHTML = '';
    PRAYERS.forEach(function (pr) {
      var li = document.createElement('li');
      if (pr.key === nextKey && !isTomorrow) li.className = 'next';
      else if (!isTomorrow && times[pr.key] !== null && times[pr.key] <= nowMin) li.className = 'passed';
      li.innerHTML = '<span class="p-icon">' + pr.icon + '</span>' +
        '<span class="p-name">' + prayerName(pr.key) + '<small lang="ar" dir="rtl">' + pr.arabic + '</small></span>' +
        '<span class="p-time">' + fmt(times[pr.key], loc) + '</span>';
      list.appendChild(li);
    });

    renderQibla(loc);
    renderCalendar(loc, p);
    if (currentView === 'calendar') renderMonth();
    scheduleNotifications();
  }

  function tickCountdown() {
    if (!state.loc) return;
    var p = partsIn(state.loc.tz, new Date());
    if (state.dayStamp && (p.year + '-' + p.month + '-' + p.day) !== state.dayStamp) { renderTimes(); return; }
    var nowMin = p.hour * 60 + p.minute + p.second / 60;
    var target = state.nextMins + (state.nextIsTomorrow ? 1440 : 0);
    var remainSec = Math.max(0, Math.round((target - nowMin) * 60));
    $('countdown').textContent = pad(Math.floor(remainSec / 3600)) + ':' + pad(Math.floor(remainSec % 3600 / 60)) + ':' + pad(remainSec % 60);
    checkVoiceAnnouncements(nowMin);
    if (remainSec === 0) renderTimes();
  }

  /* ---------------- Voice announcements (Web Speech API) ---------------- */
  function setVoiceStatus(txt) {
    var el = $('voiceStatus');
    if (el) el.textContent = txt;
  }
  /* Speaks text; NEVER fails silently — any error (no voices, synthesis
     error, exception) is routed to onFail so the UI can show the
     "voice unavailable" status instead of silence. */
  function speak(text, onFail) {
    if (!('speechSynthesis' in window)) { if (onFail) onFail(); return false; }
    try {
      var synth = window.speechSynthesis;
      var u = new SpeechSynthesisUtterance(text);
      var loc = locale();
      u.lang = loc;
      var prefix = loc.split('-')[0];
      var voices = synth.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].lang && voices[i].lang.toLowerCase().indexOf(prefix) === 0) { u.voice = voices[i]; break; }
      }
      u.rate = 0.95;
      u.onerror = function () { if (onFail) onFail(); };
      synth.cancel();   // clear any stuck queue before speaking
      synth.speak(u);
      return true;
    } catch (e) { if (onFail) onFail(); return false; }
  }
  /* Spoken form of a time (minutes since midnight) in the app's language:
     Urdu/Hindi use the natural "X baj kar Y minute" phrasing, Arabic uses
     its locale format, English the standard "5:27 PM". */
  function spokenTime(mins) {
    if (mins === null || mins === undefined || isNaN(mins)) return '';
    var total = Math.round(mins);
    var h24 = Math.floor(total / 60) % 24, mm = total % 60;
    var h12 = h24 % 12; if (h12 === 0) h12 = 12;
    if (settings.lang === 'ur') return h12 + ' بج کر ' + mm + ' منٹ';
    if (settings.lang === 'hi') return h12 + ' बजकर ' + mm + ' मिनट';
    if (settings.lang === 'ar') {
      try {
        return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true })
          .format(new Date(Date.UTC(2000, 0, 1, h24, mm)));
      } catch (e) { /* fall through */ }
    }
    return PC.formatTime(mins);
  }
  function buildAnnouncement(key, mins) {
    var tpl = t('voiceTemplate');
    if (typeof tpl !== 'string') return '';
    if (mins === undefined && state.todayTimes) mins = state.todayTimes[key];
    return tpl.replace('{prayer}', prayerName(key)).replace('{time}', spokenTime(mins));
  }
  function announcePrayer(key, mins) {
    var text = buildAnnouncement(key, mins);
    if (!text) return false;
    return speak(text, function () { setVoiceStatus(t('voiceUnsupported')); });
  }
  /* Fires once per prayer per day while the app is open (see tick). */
  function checkVoiceAnnouncements(nowMin) {
    if (!settings.voice || !state.todayTimes) return;
    ANNOUNCE_KEYS.forEach(function (key) {
      var tmins = state.todayTimes[key];
      if (tmins === null || tmins === undefined) return;
      var stamp = state.dayStamp + '|' + key;
      if (voiceFired[stamp]) return;
      if (nowMin >= tmins && nowMin - tmins < 2) {
        voiceFired[stamp] = true;
        announcePrayer(key, tmins);
      }
    });
  }

  /* ---------------- Qibla ---------------- */
  var qiblaBearing = null, compassOn = false, lastHeading = null;

  function renderQibla(loc) {
    qiblaBearing = PC.qiblaBearing(loc.lat, loc.lng);
    $('bearingText').textContent = qiblaBearing.toFixed(1) + '°';
    $('qiblaLoc').textContent = t('qiblaFrom') + ' ' + loc.name;
    $('statDirection').textContent = Math.round(qiblaBearing) + '°';
    $('statCoords').textContent = loc.lat.toFixed(4) + ', ' + loc.lng.toFixed(4);
    $('coordsText').textContent = loc.lat.toFixed(5) + ', ' + loc.lng.toFixed(5);
    positionKaaba(lastHeading || 0);
    updateCompassNote(lastHeading);
  }
  function positionKaaba(heading) {
    if (qiblaBearing === null) return;
    var face = $('compass').querySelector('.compass-face');
    face.style.transform = 'rotate(' + (-heading) + 'deg)';
    /* The marker sits INSIDE the rotating face, so it must be placed at the
       fixed Qibla bearing on the dial — the face rotation already accounts
       for the heading. Placing it at (bearing - heading) instead counted
       the heading twice: the marker drifted at double rate as the phone
       turned, so the compass pointed wrong except when facing north. */
    var rad = (qiblaBearing - 90) * Math.PI / 180;
    var marker = $('kaabaMarker');
    marker.style.left = (50 + Math.cos(rad) * 36) + '%';
    marker.style.top = (50 + Math.sin(rad) * 36) + '%';
  }
  function updateCompassNote(heading) {
    var note = $('compassNote');
    var pill = $('rotatePill');
    if (compassOn && typeof heading === 'number') {
      $('statHeading').textContent = Math.round(heading) + '°';
      var rel = ((qiblaBearing - heading) % 360 + 360) % 360;
      if (rel < 6 || rel > 354) {
        note.textContent = t('compassAligned');
        pill.textContent = t('compassAligned');
        pill.classList.remove('hidden');
      } else if (rel <= 180) {
        pill.textContent = t('rotateRight').replace('{deg}', Math.round(rel));
        pill.classList.remove('hidden');
        note.textContent = t('compassTurn') + ' ' + t('compassFacing') + ' ' + Math.round(heading) + '°.';
      } else {
        pill.textContent = t('rotateLeft').replace('{deg}', Math.round(360 - rel));
        pill.classList.remove('hidden');
        note.textContent = t('compassTurn') + ' ' + t('compassFacing') + ' ' + Math.round(heading) + '°.';
      }
    } else if (compassOn) {
      note.textContent = t('compassLive');
      pill.classList.add('hidden');
    } else {
      note.textContent = ('DeviceOrientationEvent' in window) ? t('compassHold') : t('compassFallback');
      pill.classList.add('hidden');
      $('statHeading').textContent = '—';
    }
  }
  /* Compass heading extraction.
     The old code listened only to the plain `deviceorientation` event and
     treated its alpha as a north-referenced heading. On Android that event
     is usually RELATIVE (alpha is measured from wherever the phone happened
     to point when the sensor started), so the compass could be off by any
     amount — the "broken compass" the owner reported. Now:
       - iOS: webkitCompassHeading (true-north heading) is used as-is.
       - Android/others: only ABSOLUTE samples are accepted — from the
         `deviceorientationabsolute` event, or a `deviceorientation` sample
         flagged absolute === true. Relative samples are ignored.
       - Alpha-derived headings get screen-orientation compensation.
       - Accepted headings are smoothed on the unit circle (no jitter, no
         359°→0° spin), and a watchdog falls back to the honest static
         bearing message when no absolute heading ever arrives. */
  var smoothX = null, smoothY = null;
  function screenOrientAngle() {
    var a = 0;
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') a = window.screen.orientation.angle;
    else if (typeof window.orientation === 'number') a = window.orientation;
    return ((a % 360) + 360) % 360;
  }
  function extractHeading(e, isAbsoluteEvent) {
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
      return e.webkitCompassHeading;   // iOS: degrees clockwise from true north
    }
    if (e.alpha === null || e.alpha === undefined || isNaN(e.alpha)) return null;
    if (!isAbsoluteEvent && e.absolute !== true) return null;  // relative sample: not north-referenced
    return ((360 - e.alpha) + screenOrientAngle()) % 360;
  }
  function onOrientation(e) {
    var heading = extractHeading(e, e.type === 'deviceorientationabsolute');
    if (heading === null) return;
    var rad = heading * Math.PI / 180;
    if (smoothX === null) { smoothX = Math.cos(rad); smoothY = Math.sin(rad); }
    else {
      smoothX = smoothX * 0.75 + Math.cos(rad) * 0.25;
      smoothY = smoothY * 0.75 + Math.sin(rad) * 0.25;
    }
    var smoothed = ((Math.atan2(smoothY, smoothX) * 180 / Math.PI) + 360) % 360;
    if (lastHeading !== null && Math.abs(((smoothed - lastHeading + 540) % 360) - 180) > 179.7) return; // sub-0.3° jitter: skip redraw
    lastHeading = smoothed;
    positionKaaba(smoothed);
    updateCompassNote(smoothed);
  }
  function enableCompass() {
    function start() {
      window.addEventListener('deviceorientationabsolute', onOrientation, true);
      window.addEventListener('deviceorientation', onOrientation, true);
      compassOn = true; $('compassBtn').classList.add('hidden'); updateCompassNote();
      // Watchdog: if no absolute heading arrives (no magnetometer, desktop,
      // or a browser that only serves relative samples), say so honestly
      // instead of leaving a live-looking but meaningless compass.
      setTimeout(function () {
        if (compassOn && lastHeading === null) $('compassNote').textContent = t('compassNoSensor');
      }, 3000);
    }
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (res) {
        if (res === 'granted') start();
        else $('compassNote').textContent = t('compassDenied');
      }).catch(function () { $('compassNote').textContent = t('compassNoSensor'); });
    } else if ('DeviceOrientationEvent' in window) start();
    else $('compassNote').textContent = t('compassNoSensor');
  }

  /* ---------------- Calendar view ---------------- */
  function renderCalendar(loc, p) {
    $('calHijri').textContent = hijriLong(p.year, p.month, p.day);
    var dateObj = new Date(Date.UTC(p.year, p.month - 1, p.day, 12));
    $('calGreg').textContent = new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dateObj);
    $('calLoc').textContent = loc.name;

    renderHijriMonth(p);

    var hp = hijriParts(p.year, p.month, p.day);
    var todayUTC = Date.UTC(p.year, p.month - 1, p.day);
    var names = t('events') || TR.en.events;
    var items = ISLAMIC_EVENTS.map(function (ev) {
      var g = hijriToGregorian(hp.year, ev.m, ev.d);
      if (g.getTime() < todayUTC - 86400000) g = hijriToGregorian(hp.year + 1, ev.m, ev.d);
      return { ev: ev, date: g };
    }).sort(function (a, b) { return a.date - b.date; });

    var ul = $('eventList'); ul.innerHTML = '';
    var markedNext = false;
    items.forEach(function (item) {
      var li = document.createElement('li');
      var past = item.date.getTime() < todayUTC;
      if (past) li.className = 'past';
      else if (!markedNext) { li.className = 'next-event'; markedNext = true; }
      var hijriLabel, gregLabel;
      try {
        hijriLabel = new Intl.DateTimeFormat(locale() + '-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(item.date);
        gregLabel = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(item.date);
      } catch (e) { hijriLabel = item.ev.d + '/' + item.ev.m; gregLabel = item.date.toDateString(); }
      li.innerHTML = '<span class="event-name">' + names[item.ev.key] + '<small>' + hijriLabel + '</small></span>' +
        '<span class="event-date">' + gregLabel + '</span>';
      ul.appendChild(li);
    });
  }

  /* Hijri month grid: every day of the current Hijri month with its
   * Gregorian date beneath, today highlighted. */
  function renderHijriMonth(p) {
    var hp = hijriParts(p.year, p.month, p.day);
    var first = hijriToGregorian(hp.year, hp.month, 1);
    try {
      $('hijriMonthTitle').textContent = new Intl.DateTimeFormat(locale() + '-u-ca-islamic', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
    } catch (e) { $('hijriMonthTitle').textContent = hp.month + ' / ' + hp.year + ' AH'; }

    var head = $('hijriWeekRow'); head.innerHTML = '';
    for (var w = 0; w < 7; w++) {
      var th = document.createElement('th');
      var ref = new Date(Date.UTC(2023, 0, 1 + w)); // 1 Jan 2023 was a Sunday
      try { th.textContent = new Intl.DateTimeFormat(locale(), { weekday: 'narrow', timeZone: 'UTC' }).format(ref); }
      catch (e) { th.textContent = 'SMTWTFS'[w]; }
      head.appendChild(th);
    }

    var grid = $('hijriGrid'); grid.innerHTML = '';
    var lead = first.getUTCDay();
    for (var b = 0; b < lead; b++) {
      var blank = document.createElement('div');
      blank.className = 'hj-cell blank'; grid.appendChild(blank);
    }
    for (var d = 0; d < 31; d++) {
      var g = new Date(first.getTime() + d * 86400000);
      var h = hijriPartsRaw(g.getUTCFullYear(), g.getUTCMonth() + 1, g.getUTCDate());
      if (h.month !== hp.month) break;
      var cell = document.createElement('div');
      cell.className = 'hj-cell' + ((h.day === hp.day) ? ' today' : '');
      cell.innerHTML = '<strong>' + h.day + '</strong><small>' + g.getUTCDate() + '</small>';
      grid.appendChild(cell);
    }
  }

  /* ---------------- Month prayer-times table ---------------- */
  function renderMonth() {
    var loc = currentLoc();
    var p = partsIn(loc.tz, new Date());
    var base = new Date(Date.UTC(p.year, p.month - 1 + monthOffset, 1));
    var y = base.getUTCFullYear(), m = base.getUTCMonth() + 1;
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    $('monthTitle').textContent = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(y, m - 1, 12)));
    $('monthSub').textContent = loc.name + ' · ' + PC.METHODS[settings.method].label;

    var head = $('monthHeadRow'); head.innerHTML = '';
    var th0 = document.createElement('th'); th0.textContent = '#'; head.appendChild(th0);
    PRAYERS.forEach(function (pr) {
      var th = document.createElement('th'); th.textContent = prayerName(pr.key); head.appendChild(th);
    });
    var body = $('monthBody'); body.innerHTML = '';
    var todayP = partsIn(loc.tz, new Date());
    for (var d = 1; d <= days; d++) {
      var times = computeFor(y, m, d, loc);
      var tr = document.createElement('tr');
      if (monthOffset === 0 && d === todayP.day) tr.className = 'today';
      var cells = [d].concat(PRAYER_KEYS.map(function (key) { return fmtPlain(times[key]); }));
      cells.forEach(function (c) {
        var td = document.createElement('td'); td.textContent = c; tr.appendChild(td);
      });
      body.appendChild(tr);
    }
  }

  /* ---------------- Duas (with favourite stars) ---------------- */
  var STAR = '<svg viewBox="0 0 24 24" fill="{FILL}" stroke="currentColor" stroke-width="1.8"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6 3.7 9.6l5.8-.7z"/></svg>';

  function renderDuaCats() {
    var wrap = $('duaCats'); wrap.innerHTML = '';
    var defs = [{ id: 'all', label: t('allCats') }, { id: 'fav', label: '★ ' + t('favorites') }]
      .concat(window.DUAS.CATEGORIES.map(function (c) { return { id: c, label: t('cat_' + c) }; }));
    defs.forEach(function (def) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = def.label;
      if (duaCat === def.id) b.className = 'active';
      b.addEventListener('click', function () { duaCat = def.id; renderDuaCats(); renderDuas(); });
      wrap.appendChild(b);
    });
  }
  function renderDuas() {
    var list = $('duaList'); list.innerHTML = '';
    var lang = settings.lang;
    var q = duaQuery.trim().toLowerCase();
    var catNames = {};
    window.DUAS.CATEGORIES.forEach(function (c) { catNames[c] = t('cat_' + c); });
    var shown = 0;
    window.DUAS.LIST.forEach(function (dua) {
      if (duaCat === 'fav' && favorites.indexOf(dua.id) === -1) return;
      if (duaCat !== 'all' && duaCat !== 'fav' && dua.cat !== duaCat) return;
      if (q) {
        var hay = (dua.ar + ' ' + dua.tr + ' ' + dua.en + ' ' + dua.ur + ' ' + dua.hi + ' ' + dua.ref + ' ' + catNames[dua.cat]).toLowerCase();
        if (hay.indexOf(q) === -1) return;
      }
      shown++;
      var saved = favorites.indexOf(dua.id) !== -1;
      var item = document.createElement('article');
      item.className = 'dua-item';
      var meaning = dua[lang] || dua.en;
      item.innerHTML =
        '<div class="dua-head"><span class="dua-cat">' + catNames[dua.cat] + '</span>' +
        '<button class="dua-star' + (saved ? ' saved' : '') + '" aria-label="favourite" aria-pressed="' + saved + '">' +
        STAR.replace('{FILL}', saved ? 'currentColor' : 'none') + '</button></div>' +
        '<p class="dua-ar" lang="ar" dir="rtl">' + dua.ar + '</p>' +
        '<p class="dua-tr">' + dua.tr + '</p>' +
        '<p class="dua-mean"></p>' +
        '<div class="dua-meta"><span>' + t('source') + ': ' + dua.ref + '</span>' +
        (dua.repeat ? '<span class="dua-repeat">' + t('repeat') + ' ' + dua.repeat + '×</span>' : '') + '</div>';
      item.querySelector('.dua-mean').textContent = meaning;
      item.querySelector('.dua-star').addEventListener('click', function () {
        toggleFavorite(dua.id);
        renderDuas();
      });
      list.appendChild(item);
    });
    if (!shown) {
      var empty = document.createElement('p');
      empty.className = 'dua-empty'; empty.textContent = t('noDuas');
      list.appendChild(empty);
    }
  }

  /* ---------------- Namaz Guide ---------------- */
  function stepNameFor(itemId, lang) {
    var steps = window.NAMAZ.STEPS;
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].items.indexOf(itemId) !== -1) return steps[i].name[lang] || steps[i].name.en;
    }
    return '';
  }
  function renderNamaz() {
    var lang = settings.lang;

    var rk = $('rakahRow'); rk.innerHTML = '';
    window.NAMAZ.RAKAHS.forEach(function (r) {
      var chip = document.createElement('div');
      chip.className = 'rakah-chip';
      chip.innerHTML = '<strong>' + r.n + '</strong><span>' + prayerName(r.prayer) + '</span>';
      rk.appendChild(chip);
    });

    var stepsWrap = $('namazSteps'); stepsWrap.innerHTML = '';
    window.NAMAZ.STEPS.forEach(function (step, i) {
      var div = document.createElement('div');
      div.className = 'nz-step';
      div.innerHTML = '<div class="nz-num">' + (i + 1) + '</div>' +
        '<div class="nz-step-body"><h3></h3><p></p></div>';
      div.querySelector('h3').textContent = step.name[lang] || step.name.en;
      div.querySelector('p').textContent = step.text[lang] || step.text.en;
      stepsWrap.appendChild(div);
    });

    var list = $('namazList'); list.innerHTML = '';
    window.NAMAZ.ITEMS.forEach(function (item) {
      var meaning = item[lang] || item.en;
      var card = document.createElement('article');
      card.className = 'dua-item nz-item';
      card.innerHTML =
        '<div class="dua-head"><span class="dua-cat">' + stepNameFor(item.id, lang) + '</span>' +
        (item.repeat ? '<span class="dua-repeat">' + t('repeat') + ' ' + item.repeat + '×</span>' : '') + '</div>' +
        '<p class="dua-ar" lang="ar" dir="rtl">' + item.ar + '</p>' +
        '<p class="dua-tr">' + item.tr + '</p>' +
        '<p class="dua-mean"></p>' +
        '<div class="dua-meta"><span>' + t('source') + ': ' + item.ref + '</span></div>';
      card.querySelector('.dua-mean').textContent = meaning;
      list.appendChild(card);
    });
  }

  /* ---------------- Tasbih ---------------- */
  function renderTasbih() {
    $('tasbihCount').textContent = tasbih.count;
    $('tasbihTarget').textContent = '/ ' + tasbih.target;
    $('tasbihRounds').textContent = tasbih.rounds;
    $('tasbihToday').textContent = tasbih.todayTotal;
    $('tasbihTotal').textContent = tasbih.total;
    $('tasbihProgress').style.width = Math.min(100, tasbih.count / tasbih.target * 100) + '%';
    $('vibrateToggle').checked = tasbih.vibrate !== false;
    var row = $('dhikrRow'); row.innerHTML = '';
    DHIKR.forEach(function (d, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = d.tr + ' · <span lang="ar">' + d.ar + '</span>';
      if (i === tasbih.dhikr) b.className = 'active';
      b.addEventListener('click', function () { tasbih.dhikr = i; saveTasbih(); renderTasbih(); });
      row.appendChild(b);
    });
    $('targetRow').querySelectorAll('button').forEach(function (b) {
      var v = b.getAttribute('data-target');
      b.classList.toggle('active', v !== 'custom' && parseInt(v, 10) === tasbih.target);
    });
  }
  function tasbihTap() {
    tasbih.count++; tasbih.todayTotal++; tasbih.total++;
    if (tasbih.count >= tasbih.target) {
      tasbih.rounds++; tasbih.count = 0;
      if (tasbih.vibrate !== false && navigator.vibrate) navigator.vibrate([60, 40, 60]);
    } else if (tasbih.vibrate !== false && navigator.vibrate) navigator.vibrate(8);
    saveTasbih(); renderTasbih();
  }
  function tasbihUndoFn() {
    if (tasbih.count > 0) tasbih.count--;
    else if (tasbih.rounds > 0) { tasbih.rounds--; tasbih.count = tasbih.target - 1; }
    else return;
    tasbih.todayTotal = Math.max(0, tasbih.todayTotal - 1);
    tasbih.total = Math.max(0, tasbih.total - 1);
    saveTasbih(); renderTasbih();
  }

  /* ---------------- Notifications ---------------- */
  function notifBodyFor(key) {
    var tpl = settings.adhan ? t('notifBodyAdhan') : t('notifBody');
    return tpl.replace('{prayer}', prayerName(key));
  }
  function scheduleNotifications() {
    notifTimers.forEach(clearTimeout); notifTimers = [];
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var loc = currentLoc();
    var res = todaysTimes(loc);
    var p = res.parts;
    var nowMs = (p.hour * 3600 + p.minute * 60 + p.second) * 1000;
    PRAYER_KEYS.forEach(function (key) {
      if (!settings.notif[key] || res.times[key] === null) return;
      var delay = res.times[key] * 60000 - nowMs;
      if (delay <= 0) return;
      var timer = setTimeout(function () {
        try { new Notification(t('notifTitle'), { body: notifBodyFor(key), icon: 'icons/icon-192.png', tag: 'noor-' + key }); } catch (e) {}
        scheduleNotifications();
      }, Math.min(delay, 2147483647));
      notifTimers.push(timer);
    });
  }
  function buildNotifList() {
    var wrap = $('notifList'); wrap.innerHTML = '';
    PRAYER_KEYS.forEach(function (key) {
      var label = document.createElement('label');
      label.className = 'switch-row';
      var span = document.createElement('span'); span.textContent = prayerName(key);
      var input = document.createElement('input');
      input.type = 'checkbox'; input.checked = !!settings.notif[key];
      input.addEventListener('change', function () {
        if (input.checked) {
          if (!('Notification' in window)) { input.checked = false; $('notifStatus').textContent = t('notifUnsupported'); return; }
          if (Notification.permission === 'granted') {
            settings.notif[key] = true; saveSettings(); scheduleNotifications();
          } else if (Notification.permission === 'denied') {
            input.checked = false; $('notifStatus').textContent = t('notifDenied');
          } else {
            Notification.requestPermission().then(function (perm) {
              if (perm === 'granted') { settings.notif[key] = true; $('notifStatus').textContent = ''; }
              else { input.checked = false; settings.notif[key] = false; $('notifStatus').textContent = t('notifDenied'); }
              saveSettings(); scheduleNotifications();
            });
            return;
          }
        } else settings.notif[key] = false;
        saveSettings(); scheduleNotifications();
      });
      label.appendChild(span); label.appendChild(input);
      wrap.appendChild(label);
    });
    $('adhanToggle').checked = !!settings.adhan;
    $('voiceToggle').checked = !!settings.voice;
  }

  /* ---------------- Adjustments UI ---------------- */
  function buildAdjGrid() {
    var grid = $('adjGrid'); grid.innerHTML = '';
    PRAYER_KEYS.forEach(function (key) {
      var item = document.createElement('div');
      item.className = 'adj-item';
      item.innerHTML = '<label>' + prayerName(key) + '</label><div class="adj-ctrl">' +
        '<button type="button" data-d="-1">−</button><output>' +
        (settings.adjust[key] > 0 ? '+' : '') + settings.adjust[key] + '</output>' +
        '<button type="button" data-d="1">+</button></div>';
      item.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = parseInt(b.getAttribute('data-d'), 10);
          settings.adjust[key] = Math.max(-60, Math.min(60, (settings.adjust[key] || 0) + d));
          saveSettings(); buildAdjGrid(); renderTimes();
        });
      });
      grid.appendChild(item);
    });
    $('hijriAdjVal').textContent = (settings.hijriAdj > 0 ? '+' : '') + settings.hijriAdj;
  }

  /* ---------------- Controls ---------------- */
  function fillCitySelect(sel, query) {
    sel.innerHTML = '';
    var q = (query || '').trim().toLowerCase();
    CITIES.forEach(function (c, i) {
      if (q && (c[0] + ' ' + c[1]).toLowerCase().indexOf(q) === -1) return;
      var opt = document.createElement('option');
      opt.value = i; opt.textContent = c[0] + ', ' + c[1];
      sel.appendChild(opt);
    });
    if (!settings.custom) sel.value = settings.cityIndex;
  }
  function fillMethods(sel) {
    sel.innerHTML = '';
    PC.METHOD_ORDER.forEach(function (key) {
      var opt = document.createElement('option');
      opt.value = key; opt.textContent = PC.METHODS[key].label;
      sel.appendChild(opt);
    });
    sel.value = settings.method;
  }
  function fillLangs() {
    var sel = $('langSelect'); sel.innerHTML = '';
    window.I18N.LANGS.forEach(function (l) {
      var opt = document.createElement('option');
      opt.value = l.code; opt.textContent = l.label;
      sel.appendChild(opt);
    });
    sel.value = settings.lang;
  }
  function markSegmented(wrap, attr, val) {
    wrap.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute(attr) === String(val));
    });
  }
  function syncControls() {
    fillCitySelect($('citySelect'), $('citySearch').value);
    fillCitySelect($('citySelect2'), '');
    fillMethods($('methodSelect')); fillMethods($('methodSelect2'));
    fillLangs();
    markSegmented($('asrSegmented'), 'data-asr', settings.asr);
    markSegmented($('asrSegmented2'), 'data-asr', settings.asr);
    markSegmented($('themeSegmented'), 'data-theme-val', settings.theme);
    buildAdjGrid(); buildNotifList();
  }
  function setCityFromSelect(sel) {
    var idx = parseInt(sel.value, 10);
    if (!isNaN(idx)) {
      settings.cityIndex = idx; settings.custom = null;
      applyCalc(CITY_CALC[idx]);   // official method + Asr for this city, where one exists
      saveSettings(); renderTimes(); syncControls();
    }
  }
  function wireSegmented(wrap, fn) {
    wrap.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { fn(b); });
    });
  }

  /* ---------------- Ads (honest: invisible until configured) ---------------- */
  function initAds() {
    var slots = document.querySelectorAll('.ad-slot');
    if (!CONFIG.adsenseClientId) {
      slots.forEach(function (el) { el.classList.add('hidden'); el.innerHTML = ''; });
      return;
    }
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CONFIG.adsenseClientId;
    s.crossOrigin = 'anonymous';
    document.head.appendChild(s);
    slots.forEach(function (el) {
      el.classList.remove('hidden');
      el.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' +
        CONFIG.adsenseClientId + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    });
  }

  /* ---------------- Premium ---------------- */
  function renderPremium() {
    $('premiumMonthly').textContent = CONFIG.premium.monthlyPrice;
    $('premiumYearly').textContent = CONFIG.premium.yearlyPrice;
  }

  /* ---------------- Navigation ---------------- */
  var VIEWS = ['times', 'qibla', 'tasbih', 'duas', 'namaz', 'ask', 'calendar', 'settings', 'premium'];
  function showView(name) {
    currentView = name;
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + name); });
    document.querySelectorAll('.bottom-nav button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === name);
    });
    if (name === 'calendar') renderMonth();
    if (name === 'ask' && window.NoorAsk) window.NoorAsk.render();
    if (name === 'qibla') updateCompassNote(lastHeading);
    window.scrollTo(0, 0);
  }

  /* ---------------- Init ---------------- */
  function init() {
    applyTheme(); applyI18n(); syncControls(); renderTimes(); renderTasbih();
    renderDuaCats(); renderDuas(); renderNamaz(); renderPremium(); initAds();
    if (window.NoorAsk) window.NoorAsk.init({ t: t, lang: function () { return settings.lang; } });
    tickCountdown();
    setInterval(tickCountdown, 1000);
    setInterval(function () { if (state.loc) renderTimes(); }, 30000);
    if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = function () { /* voices ready for speak() */ };
    }

    document.querySelectorAll('.bottom-nav button').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-view')); });
    });
    document.querySelectorAll('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-goto')); });
    });
    var hash = (location.hash || '').replace('#', '');
    if (VIEWS.indexOf(hash) !== -1) showView(hash);
    if (hash === 'month') showView('calendar');

    if ('DeviceOrientationEvent' in window) $('compassBtn').classList.remove('hidden');
    $('compassBtn').addEventListener('click', enableCompass);

    $('citySearch').addEventListener('input', function () { fillCitySelect($('citySelect'), this.value); });
    $('citySelect').addEventListener('change', function () { setCityFromSelect(this); });
    $('citySelect2').addEventListener('change', function () { setCityFromSelect(this); });
    $('methodSelect').addEventListener('change', function () { settings.method = this.value; saveSettings(); syncControls(); renderTimes(); });
    $('methodSelect2').addEventListener('change', function () { settings.method = this.value; saveSettings(); syncControls(); renderTimes(); });
    wireSegmented($('asrSegmented'), function (b) { settings.asr = parseInt(b.getAttribute('data-asr'), 10); saveSettings(); syncControls(); renderTimes(); });
    wireSegmented($('asrSegmented2'), function (b) { settings.asr = parseInt(b.getAttribute('data-asr'), 10); saveSettings(); syncControls(); renderTimes(); });
    wireSegmented($('themeSegmented'), function (b) { settings.theme = b.getAttribute('data-theme-val'); saveSettings(); applyTheme(); markSegmented($('themeSegmented'), 'data-theme-val', settings.theme); });
    $('langSelect').addEventListener('change', function () {
      settings.lang = this.value; saveSettings();
      applyI18n(); syncControls(); renderTimes(); renderDuaCats(); renderDuas(); renderNamaz();
      if (window.NoorAsk) window.NoorAsk.render();
    });

    $('hijriMinus').addEventListener('click', function () { settings.hijriAdj = Math.max(-3, settings.hijriAdj - 1); saveSettings(); buildAdjGrid(); renderTimes(); });
    $('hijriPlus').addEventListener('click', function () { settings.hijriAdj = Math.min(3, settings.hijriAdj + 1); saveSettings(); buildAdjGrid(); renderTimes(); });

    $('adhanToggle').addEventListener('change', function () { settings.adhan = this.checked; saveSettings(); scheduleNotifications(); });
    $('voiceToggle').addEventListener('change', function () {
      settings.voice = this.checked; saveSettings();
      if (this.checked && !('speechSynthesis' in window)) {
        $('voiceStatus').textContent = t('voiceUnsupported');
      } else { $('voiceStatus').textContent = ''; }
    });
    $('voiceTest').addEventListener('click', function () {
      if (!('speechSynthesis' in window)) { setVoiceStatus(t('voiceUnsupported')); return; }
      // Visible feedback first: show exactly what is being spoken, so a
      // silent device/browser can never look like a dead button. If speech
      // then errors, speak()'s onFail swaps in the "unavailable" message.
      var text = buildAnnouncement(state.nextKey || 'maghrib', state.nextMins);
      setVoiceStatus('🔊 ' + text);
      if (!speak(text, function () { setVoiceStatus(t('voiceUnsupported')); })) {
        setVoiceStatus(t('voiceUnsupported'));
      }
    });

    $('geoBtn').addEventListener('click', function () {
      var status = $('geoStatus');
      if (!navigator.geolocation) { status.textContent = t('geoUnsupported'); return; }
      status.textContent = t('locating');
      navigator.geolocation.getCurrentPosition(function (pos) {
        settings.custom = {
          name: pos.coords.latitude.toFixed(2) + ', ' + pos.coords.longitude.toFixed(2),
          lat: pos.coords.latitude, lng: pos.coords.longitude,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', manual: false
        };
        applyCalc(TZ_CALC[settings.custom.tz]);   // regional official method where the timezone identifies one
        saveSettings(); status.textContent = t('geoOk'); renderTimes(); syncControls();
      }, function () { status.textContent = t('geoFail'); }, { timeout: 12000, maximumAge: 600000 });
    });

    $('monthPrev').addEventListener('click', function () { monthOffset--; renderMonth(); });
    $('monthNext').addEventListener('click', function () { monthOffset++; renderMonth(); });

    $('duaSearch').addEventListener('input', function () { duaQuery = this.value; renderDuas(); });

    $('tasbihBtn').addEventListener('click', tasbihTap);
    $('tasbihUndo').addEventListener('click', tasbihUndoFn);
    $('tasbihReset').addEventListener('click', function () {
      tasbih.count = 0; tasbih.rounds = 0; saveTasbih(); renderTasbih();
    });
    $('vibrateToggle').addEventListener('change', function () { tasbih.vibrate = this.checked; saveTasbih(); });
    $('targetRow').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-target');
        if (v === 'custom') {
          var n = parseInt(prompt(t('customPrompt'), String(tasbih.target)), 10);
          if (!isNaN(n) && n > 0) tasbih.target = n;
        } else tasbih.target = parseInt(v, 10);
        if (tasbih.count >= tasbih.target) tasbih.count = 0;
        saveTasbih(); renderTasbih();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
