/*
 * qa/check.js — automated self-check for Noor Prayer (Node, no deps).
 * Run: node qa/check.js   (exit code 0 = all checks passed)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const failures = [];
function ok(cond, label, detail) {
  if (cond) { pass++; console.log('  PASS  ' + label + (detail ? ' — ' + detail : '')); }
  else { fail++; failures.push(label); console.log('  FAIL  ' + label + (detail ? ' — ' + detail : '')); }
}
function loadJs(file) {
  const sandbox = { window: {}, console };
  sandbox.window = sandbox; // files attach to window.* and read window.*
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
  return sandbox;
}
const mins = (h, m) => h * 60 + m;
const fmt = (x) => x === null ? '—' : Math.floor(x / 60) + ':' + String(Math.round(x % 60)).padStart(2, '0');

/* ============ 1. Prayer calculation sanity ============ */
console.log('\n[1] Prayer times — engine sanity (2026-12-03)');
const S = loadJs('js/praytimes.js');
const PC = S.PrayerCalc;
function compute(y, m, d, lat, lng, tz, method, asr) {
  return PC.compute({ year: y, month: m, day: d, lat, lng, tzOffset: PC.tzOffsetHours(y, m, d, tz), method, asrFactor: asr });
}
const CASES = [
  // Dubai expectations = the UAE official (GAIAE) timetable for the app's own
  // coordinates, 2026-12-03 (prayertime.info "Dubai method" table, linked to
  // awqaf.gov.ae; corroborated by azkar.me / gccguide / hijridates).
  { name: 'Dubai (UAE official, Shafi‘i)', args: [2026, 12, 3, 25.2048, 55.2708, 'Asia/Dubai', 'UAE', 1], tol: 1,
    exp: { fajr: mins(5, 27), sunrise: mins(6, 46), dhuhr: mins(12, 12), asr: mins(15, 11), maghrib: mins(17, 32), isha: mins(18, 50) } },
  { name: 'Dubai (UAE official) 2026-12-15', args: [2026, 12, 15, 25.2048, 55.2708, 'Asia/Dubai', 'UAE', 1], tol: 1,
    exp: { fajr: mins(5, 34), sunrise: mins(6, 53), dhuhr: mins(12, 17), asr: mins(15, 15), maghrib: mins(17, 34), isha: mins(18, 54) } },
  { name: 'Dubai (UAE official) 2027-01-01', args: [2027, 1, 1, 25.2048, 55.2708, 'Asia/Dubai', 'UAE', 1], tol: 1,
    exp: { fajr: mins(5, 42), sunrise: mins(7, 1), dhuhr: mins(12, 25), asr: mins(15, 24), maghrib: mins(17, 43), isha: mins(19, 3) } },
  // Karachi expectations = published Karachi-method/Hanafi timetable, 2026-12-03
  // (prayertime.info Karachi table; prayertime.online and miqatlive agree).
  { name: 'Karachi (Karachi method, Hanafi)', args: [2026, 12, 3, 24.8608, 67.0011, 'Asia/Karachi', 'KARACHI', 2], tol: 1,
    exp: { fajr: mins(5, 40), sunrise: mins(7, 1), dhuhr: mins(12, 22), asr: mins(16, 6), maghrib: mins(17, 42), isha: mins(19, 3) } },
  // London has no single official timetable; expectations are the values an
  // independent NOAA solar calculation produces for MWL/Shafi'i (engine math
  // cross-check, tolerance 2 min for the coarse NOAA approximation).
  { name: 'London (MWL, Shafi‘i) vs NOAA calc', args: [2026, 12, 3, 51.5074, -0.1278, 'Europe/London', 'MWL', 1], tol: 2,
    exp: { fajr: mins(5, 44), sunrise: mins(7, 46), dhuhr: mins(11, 51), asr: mins(13, 37), maghrib: mins(15, 55), isha: mins(17, 50) } }
];
const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
for (const c of CASES) {
  const t = compute(...c.args);
  let ordered = true;
  for (let i = 1; i < ORDER.length; i++) if (!(t[ORDER[i - 1]] < t[ORDER[i]])) ordered = false;
  ok(ordered, c.name + ': strict order fajr<sunrise<dhuhr<asr<maghrib<isha',
     ORDER.map(k => k + ' ' + fmt(t[k])).join(', '));
  for (const k of ORDER) {
    const diff = Math.abs(t[k] - c.exp[k]);
    ok(diff <= c.tol, c.name + ': ' + k + ' within ±' + c.tol + ' min of known approx',
       'got ' + fmt(t[k]) + ', expected ~' + fmt(c.exp[k]) + ' (Δ' + diff.toFixed(1) + ')');
  }
}
// Qibla bearings vs known values
const qbDubai = PC.qiblaBearing(25.2048, 55.2708);
ok(Math.abs(qbDubai - 258.2) <= 2, 'Qibla from Dubai ≈ 258°', qbDubai.toFixed(1) + '°');
const qbLondon = PC.qiblaBearing(51.5074, -0.1278);
ok(Math.abs(qbLondon - 119.0) <= 2, 'Qibla from London ≈ 119°', qbLondon.toFixed(1) + '°');
const qbKarachi = PC.qiblaBearing(24.8608, 67.0011);
ok(Math.abs(qbKarachi - 267.7) <= 0.5, 'Qibla from Karachi ≈ 267.7°', qbKarachi.toFixed(1) + '°');
// High-latitude summer does not crash (fallback path)
const hl = compute(2026, 6, 21, 65.0, 25.5, 'Europe/Helsinki', 'MWL', 1);
ok(hl.fajr !== null && hl.isha !== null, 'High-latitude (65°N, solstice) Fajr/Isha defined via fallback', 'fajr ' + fmt(hl.fajr) + ', isha ' + fmt(hl.isha));

/* ============ 2. Duas data ============ */
console.log('\n[2] Duas library');
const D = loadJs('js/duas.js');
ok(D.DUAS.LIST.length === 22, 'Duas count is 22', 'got ' + D.DUAS.LIST.length);
let duasComplete = true;
for (const d of D.DUAS.LIST) {
  if (!d.id || !d.ar || !d.tr || !d.en || !d.ur || !d.hi || !d.ref || D.DUAS.CATEGORIES.indexOf(d.cat) === -1) duasComplete = false;
  if (!/[\u0600-\u06FF]/.test(d.ar)) duasComplete = false;
}
ok(duasComplete, 'Every dua has id, Arabic (Arabic script), transliteration, EN/UR/HI, source ref, valid category');

/* ============ 3. Namaz Guide data ============ */
console.log('\n[3] Namaz Guide');
const N = loadJs('js/namaz.js');
ok(N.NAMAZ.ITEMS.length === 14, 'Recitation items count is 14', 'got ' + N.NAMAZ.ITEMS.length);
const EXPECTED_IDS = ['takbir', 'sana', 'taawwuz', 'basmala', 'fatiha', 'ikhlas', 'ruku', 'samiallah', 'sajdah', 'jalsah', 'tashahhud', 'durood', 'dua-after-durood', 'salam'];
ok(JSON.stringify(N.NAMAZ.ITEMS.map(i => i.id)) === JSON.stringify(EXPECTED_IDS), 'Recitations are in prayer order (Takbir → Salam)');
let namazComplete = true;
for (const it of N.NAMAZ.ITEMS) {
  if (!it.ar || !/[\u0600-\u06FF]/.test(it.ar) || !it.tr || !it.en || !it.ur || !it.hi || !it.ref) namazComplete = false;
}
ok(namazComplete, 'Every recitation has Arabic text, transliteration, EN/UR/HI translation and a source ref');
ok(N.NAMAZ.STEPS.length === 8, 'Step sequence has 8 steps', 'got ' + N.NAMAZ.STEPS.length);
let stepsComplete = true;
for (const s of N.NAMAZ.STEPS) for (const l of ['en', 'ur', 'hi', 'ar']) if (!s.name[l] || !s.text[l]) stepsComplete = false;
ok(stepsComplete, 'Every step has name + instructions in EN/UR/HI/AR');
const rakahSum = N.NAMAZ.RAKAHS.reduce((a, r) => a + r.n, 0);
ok(rakahSum === 17 && N.NAMAZ.RAKAHS.length === 5, 'Fard rak‘ah counts: 2+4+4+3+4 = 17 across 5 prayers');
// Cross-check: dua-after-durood Arabic matches duas.js rabbana-atina exactly
const rabbana = D.DUAS.LIST.find(d => d.id === 'rabbana-atina');
const afterDurood = N.NAMAZ.ITEMS.find(i => i.id === 'dua-after-durood');
ok(rabbana && afterDurood && rabbana.ar === afterDurood.ar && rabbana.en === afterDurood.en.replace(/ \(A well-known dua[^)]*\)/, ''),
   'Dua after Durood reuses duas.js Rabbana-atina text verbatim');

/* ============ 4. Verses ============ */
console.log('\n[4] Verses of the day');
const V = loadJs('js/verses.js');
ok(V.VERSES.LIST.length >= 8, 'Verse set has at least 8 verses', 'got ' + V.VERSES.LIST.length);
let versesOk = true;
for (const v of V.VERSES.LIST) {
  if (!/^Quran \d+:\d+$/.test(v.ref) || !v.ar || !/[\u0600-\u06FF]/.test(v.ar) || !v.en || !v.ur || !v.hi) versesOk = false;
}
ok(versesOk, 'Every verse has Arabic, EN/UR/HI and a "Quran s:v" reference');
ok(V.VERSES.REMINDERS.length === 14, 'Daily reminders carried over (14)', 'got ' + V.VERSES.REMINDERS.length);

/* ============ 5. i18n parity ============ */
console.log('\n[5] i18n — key parity across EN/UR/HI/AR (base + extra)');
const I = loadJs('js/i18n.js');
// i18n-extra merges into window.I18N — run it in the same context
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/i18n-extra.js'), 'utf8'), I, { filename: 'js/i18n-extra.js' });
function flatKeys(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    if (k === 'dir' || k === 'locale') continue;
    const key = prefix ? prefix + '.' + k : k;
    if (obj[k] && typeof obj[k] === 'object') flatKeys(obj[k], key, out); else out.push(key);
  }
  return out;
}
const baseKeys = flatKeys(I.I18N.TRANSLATIONS.en, '', []).sort();
for (const lang of ['ur', 'hi', 'ar']) {
  const keys = flatKeys(I.I18N.TRANSLATIONS[lang], '', []).sort();
  const missing = baseKeys.filter(k => keys.indexOf(k) === -1);
  const extra = keys.filter(k => baseKeys.indexOf(k) === -1);
  ok(missing.length === 0 && extra.length === 0, 'Language "' + lang + '" has full key parity (' + baseKeys.length + ' keys)',
     missing.length ? 'missing: ' + missing.join(',') : (extra.length ? 'extra: ' + extra.join(',') : 'exact match'));
}
for (const lang of ['en', 'ur', 'hi', 'ar']) {
  const tpl = I.I18N.TRANSLATIONS[lang].voiceTemplate;
  ok(typeof tpl === 'string' && tpl.indexOf('{prayer}') !== -1 && tpl.indexOf('{time}') !== -1,
     'Voice template has {prayer} and {time} for "' + lang + '"', tpl);
  ok(I.I18N.TRANSLATIONS[lang].dir === (lang === 'ur' || lang === 'ar' ? 'rtl' : 'ltr'), 'Direction for "' + lang + '" is ' + I.I18N.TRANSLATIONS[lang].dir);
  const dis = I.I18N.TRANSLATIONS[lang].askDisclaimer;
  ok(typeof dis === 'string' && dis.length > 10, 'Ask disclaimer present for "' + lang + '"', dis);
  ok(typeof I.I18N.TRANSLATIONS[lang].navAsk === 'string' && typeof I.I18N.TRANSLATIONS[lang].askSend === 'string',
     'Ask UI strings present for "' + lang + '"');
}

/* ============ 6. Favourites persistence logic ============ */
console.log('\n[6] Favourites persistence (localStorage pattern used by app.js)');
const store = {};
const mockLS = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); }
};
let favorites = [];
try { favorites = JSON.parse(mockLS.getItem('noor-favorites') || '[]'); } catch (e) { favorites = []; }
function saveFavorites() { mockLS.setItem('noor-favorites', JSON.stringify(favorites)); }
function toggleFavorite(id) {
  const i = favorites.indexOf(id);
  if (i === -1) favorites.push(id); else favorites.splice(i, 1);
  saveFavorites();
  return i === -1;
}
ok(toggleFavorite('rabbana-atina') === true && toggleFavorite('asbahna') === true, 'Starring two duas adds them');
const reloaded = JSON.parse(mockLS.getItem('noor-favorites') || '[]');
ok(JSON.stringify(reloaded) === JSON.stringify(['rabbana-atina', 'asbahna']), 'Favourites survive a reload (parsed back identically)');
ok(toggleFavorite('rabbana-atina') === false && JSON.parse(mockLS.getItem('noor-favorites')).length === 1, 'Un-starring removes exactly that dua');

/* ============ 7. App wiring / honesty checks (source level) ============ */
console.log('\n[7] App wiring & monetization honesty');
const appSrc = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
ok(appSrc.indexOf("LS_FAVORITES = 'noor-favorites'") !== -1, 'app.js persists favourites under noor-favorites');
ok(html.indexOf('id="voiceToggle"') !== -1, 'Settings contains the voice announcement toggle (#voiceToggle)');
ok(html.indexOf('id="voiceTest"') !== -1, 'Settings contains the Test voice button (#voiceTest)');
ok(appSrc.indexOf('speechSynthesis') !== -1 && appSrc.indexOf('voiceTemplate') !== -1, 'app.js uses speechSynthesis with the localized voiceTemplate');
ok(appSrc.indexOf('checkVoiceAnnouncements') !== -1 && appSrc.indexOf('voiceFired') !== -1, 'Voice fires from the per-second tick with a once-per-prayer-per-day guard');
ok(appSrc.indexOf('function spokenTime') !== -1 && appSrc.indexOf('بج کر') !== -1 && appSrc.indexOf('announcePrayer(key, tmins)') !== -1,
   'Voice announcement speaks prayer name + time (spokenTime, incl. Urdu "baj kar" phrasing)');
ok(appSrc.indexOf('u.onerror') !== -1 && appSrc.indexOf('function buildAnnouncement') !== -1 && appSrc.indexOf("'🔊 ' + text") !== -1,
   'Test voice can never fail silently: status line shows the spoken text, utterance onerror surfaces "voice unavailable"');
ok(appSrc.indexOf("deviceorientationabsolute") !== -1 && appSrc.indexOf('e.absolute') !== -1 && appSrc.indexOf('smoothX') !== -1,
   'Compass uses absolute orientation events, rejects relative samples, and smooths the heading');
ok(appSrc.indexOf("LS_CALC_MIGRATED = 'noor-calc-migrated-v5'") !== -1 && appSrc.indexOf('CITY_CALC') !== -1,
   'app.js has the one-time regional-calculation migration + per-city official methods');
(function () {
  const citiesBlock = appSrc.match(/var CITIES = \[([\s\S]*?)\];/)[1];
  const calcBlock = appSrc.match(/var CITY_CALC = \[([\s\S]*?)\];/)[1];
  const nCities = (citiesBlock.match(/\['/g) || []).length;
  const nCalc = (calcBlock.match(/\]|null/g) || []).length;
  ok(nCities === nCalc && nCities === 46, 'CITY_CALC aligns 1:1 with CITIES (' + nCities + ' cities, ' + nCalc + ' entries)');
})();
ok(/adsenseClientId: ''/.test(appSrc), 'CONFIG.adsenseClientId is empty — ad slots stay invisible (no fake ads)');
ok(appSrc.indexOf("monthlyPrice: '$—'") !== -1, 'Premium prices are config placeholders, no checkout code');
ok(!/buy|checkout|stripe|paypal/i.test(appSrc.replace(/no checkout exists[\s\S]{0,60}/, '')), 'No payment/checkout code anywhere in app.js');
for (const f of ['js/praytimes.js', 'js/i18n.js', 'js/i18n-extra.js', 'js/duas.js', 'js/verses.js', 'js/namaz.js', 'js/ask.js', 'js/app.js']) {
  ok(html.indexOf(f) !== -1, 'index.html loads ' + f);
}
for (const id of ['view-namaz', 'namazList', 'namazSteps', 'rakahRow', 'verseAr', 'hijriGrid', 'statDirection', 'rotatePill', 'premiumMonthly',
                  'view-ask', 'askNoKey', 'askKeyInput', 'askKeySave', 'askChatWrap', 'askStarters', 'askMessages', 'askTyping', 'askForm', 'askInput', 'askSend', 'askDisclaimer']) {
  ok(html.indexOf('id="' + id + '"') !== -1, 'index.html has #' + id);
}
ok(appSrc.indexOf("'namaz', 'ask', 'calendar'") !== -1, 'app.js VIEWS registers the ask view');
ok(appSrc.indexOf("LS_THEME_MIGRATED = 'noor-theme-migrated-v2'") !== -1 && appSrc.indexOf("settings.theme = 'light'") !== -1, 'app.js has the one-time theme migration forcing the white/green default');
ok(html.indexOf('data-view="ask"') !== -1, 'Bottom nav has the Ask tab');

/* ============ 7b. Ask (AI Q&A) — honesty & guardrails ============ */
console.log('\n[7b] Ask AI — key handling, guardrails, starters');
const askSrc = fs.readFileSync(path.join(ROOT, 'js/ask.js'), 'utf8');
ok(askSrc.indexOf('generativelanguage.googleapis.com') !== -1, 'ask.js calls the Gemini API endpoint (DesiCal pattern)');
ok(askSrc.indexOf("'noor-gemini-key'") !== -1, 'ask.js stores the user key only under noor-gemini-key (localStorage, on-device)');
ok(!/AIza[0-9A-Za-z_-]{20,}/.test(askSrc), 'ask.js contains NO hardcoded API key');
const A = loadJs('js/ask.js');
for (const lang of ['en', 'ur', 'hi', 'ar']) {
  const st = A.NoorAskData.STARTERS[lang];
  ok(Array.isArray(st) && st.length >= 3 && st.every(s => typeof s === 'string' && s.length > 3),
     'Starter questions present for "' + lang + '" (' + (st ? st.length : 0) + ')');
}
const SP = A.NoorAskData.SYSTEM_PROMPT;
ok(/do not know/i.test(SP) && /qualified local scholar/i.test(SP) && /not a mufti/i.test(SP),
   'System prompt carries the guardrails (no invented verses/hadith, scholar referral, not a mufti)');
ok(/authentic/i.test(SP) && /reference/i.test(SP), 'System prompt requires references only for confident, authentic quotes');

/* ============ 8. PWA: manifest, icons, service worker ============ */
console.log('\n[8] PWA manifest / icons / service worker');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
ok(manifest.name.indexOf('Noor Prayer') === 0 && manifest.short_name === 'Noor Prayer', 'Manifest names the app "Noor Prayer"');
ok(manifest.theme_color === '#0B3D2E', 'Manifest theme colour is the deep green #0B3D2E');
for (const icon of manifest.icons) {
  const p = path.join(ROOT, icon.src);
  const buf = fs.readFileSync(p);
  const isPng = buf.slice(1, 4).toString() === 'PNG';
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const want = parseInt(icon.sizes.split('x')[0], 10);
  ok(isPng && w === want && h === want, 'Icon ' + icon.src + ' is a valid ' + icon.sizes + ' PNG', 'actual ' + w + 'x' + h);
}
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
ok(sw.indexOf("var CACHE = 'noor-v5'") !== -1, 'Service worker cache is noor-v5');
const assetList = sw.match(/var ASSETS = \[([\s\S]*?)\];/)[1];
const assets = [...assetList.matchAll(/'([^']+)'/g)].map(m => m[1]);
let assetsOk = true;
for (const a of assets) {
  const rel = a === './' ? 'index.html' : a.replace('./', '');
  if (!fs.existsSync(path.join(ROOT, rel))) { assetsOk = false; console.log('    missing asset: ' + a); }
}
ok(assetsOk, 'Every service-worker asset exists on disk (' + assets.length + ' assets)');

console.log('\n========================================');
console.log('TOTAL: ' + pass + ' passed, ' + fail + ' failed');
if (failures.length) console.log('Failures: ' + failures.join(' | '));
process.exit(fail ? 1 : 0);
