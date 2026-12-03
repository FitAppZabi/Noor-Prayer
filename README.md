# Noor Prayer – نور پریئر

A premium, offline-first web/PWA successor to **Prayer Times Companion** — same
proven on-device prayer-time engine and sourced duas library, upgraded with a
verse of the day, favourite duas, a step-by-step **Namaz Guide**, a Hijri month
grid, and **voice announcements** at prayer time.

**Status: LIVE** at https://fitappzabi.github.io/Noor-Prayer/ (GitHub Pages,
repo github.com/FitAppZabi/Noor-Prayer). Play Store release is a separate
step (store pack in `play-launch/`).

## Features

- **Prayer times** computed entirely on-device (no network): 13 calculation
  methods (MWL, ISNA, Egypt, Umm Al-Qura, Karachi, Diyanet, Moonsighting,
  plus official regional conventions — UAE/GAIAE, Qatar, Kuwait, Singapore
  MUIS, Malaysia JAKIM, Indonesia Kemenag), Hanafi / Shafi‘i Asr,
  per-prayer ±60-minute adjustments, high-latitude fallback. Picking a
  built-in city (or a GPS fix) automatically applies that region's official
  method + Asr school; the UAE method reproduces the official GAIAE Dubai
  timetable within 1 minute across a 30-day check. GPS geolocation with
  permission handling, or a built-in list of 46 cities with IANA timezones.
- **Home**: Hijri + Gregorian date, next-prayer live countdown, today's six
  times, method chip, daily reminder, and a rotating **verse of the day**
  (10 sourced Quran verses, stored locally in `js/verses.js`).
- **Qibla compass**: exact bearing, gold-trim compass with Kaaba marker,
  live heading from `deviceorientationabsolute` / absolute samples only
  (relative samples are rejected — they are not north-referenced), circular
  smoothing, screen-orientation compensation, the iOS permission button, a
  "rotate the phone X°" pill, direction/heading/coordinates stat chips, and
  an honest static fallback when no absolute heading is available.
- **Duas library**: the 22 sourced duas from Prayer Times Companion
  (Arabic, transliteration, EN/UR/HI, source reference, repeat counts),
  categories + search, and **favourite stars** persisted in localStorage
  with a Favourites filter.
- **Namaz Guide (Learn Namaz)**: all 14 recitations of the Salah in prayer
  order (Takbir → Salam) with Arabic, transliteration, Urdu/English/Hindi
  translations and sources, an 8-step position sequence, and the fard
  rak‘ah counts. Texts are the fixed, universally transmitted recitations;
  the Rabbana-atina item reuses `duas.js` verbatim (verified by QA).
- **Hijri calendar**: today's Hijri date, a full Hijri month grid with
  Gregorian equivalents, important Islamic dates, and a monthly
  prayer-times table.
- **Tasbih counter**: 4 adhkar, targets 33/99/100/custom, rounds/today/
  all-time stats, undo, vibration — unchanged from the Companion.
- **Notifications**: per-prayer toggles via the Notification API
  (best-effort on web), optional adhan-style wording.
- **Voice announcements**: optional spoken announcement when a prayer time
  arrives while the app is open — Web Speech API, in the app's language
  (EN/UR/HI/AR templates), speaking the prayer **name and its time**
  (e.g. «مغرب کی نماز کا وقت ہو گیا ہے، وقت ہے 5 بج کر 32 منٹ»), fired once
  per prayer per day from the same tick that drives the countdown. Found
  in **Settings**, in its own "Voice announcement at prayer time" section
  below Prayer Notifications, with a **Test voice** button that shows the
  spoken sentence on screen (and a clear "voice unavailable" message
  instead of ever failing silently), plus an honest note that background
  alerts come with the Android app.
- **Languages**: English, اردو, हिन्दी, العربية — full UI translation
  (128 keys per language, parity-checked) with RTL layouts for Urdu/Arabic.
- **Themes**: premium dark-green (#0B3D2E) + gold identity, with a clean
  light variant.

## Monetization (honest by design)

- **Ads**: an ad-slot component exists (Duas and Calendar screens only —
  never near prayer times). It stays **completely invisible** until a real
  AdSense publisher ID is set in `CONFIG.adsenseClientId` in `js/app.js`.
  No fake ads, no placeholder boxes.
- **Premium**: a Premium screen lists the planned benefits. Prices are
  config placeholders (`CONFIG.premium`), the purchase button is disabled,
  and the copy states plainly that purchases open at the Google Play
  launch. There is **no checkout code** in the web version (QA-verified).
  Prayer times, Qibla, basic duas, the Namaz guide and tasbih stay free.

## Privacy

No account, no sign-up, no analytics code. Location is optional, used only
on-device, never sent anywhere. Settings, favourites and tasbih counts live
only in the browser's localStorage (`noor-settings`, `noor-favorites`,
`noor-tasbih`).

## Files

```
index.html            app shell (8 views, 6-tab bottom nav)
css/styles.css        premium green/gold design system (dark + light)
js/praytimes.js       prayer-time engine (reused verbatim from Companion)
js/i18n.js            base UI translations EN/UR/HI/AR (reused)
js/i18n-extra.js      Noor additions: Namaz, Premium, voice, verse keys
js/duas.js            22 sourced duas (reused verbatim)
js/verses.js          verse of the day set + daily reminders
js/namaz.js           Namaz Guide data (recitations, steps, rak‘ahs)
js/app.js             application logic + CONFIG (ads/premium placeholders)
manifest.json, sw.js  PWA manifest + offline service worker (noor-v5)
icons/                generated green/gold crescent icons (192/512/maskable)
qa/check.js           automated self-check — run: node qa/check.js
QA-REPORT.md          latest QA results and honest limitations
```

## Run locally

```bash
python3 -m http.server 8000 --directory ~/workspace/noor-prayer
# open http://localhost:8000
node qa/check.js   # 134 automated checks
```

## Known limitations (honest)

- Web notifications and voice announcements only fire **while the app is
  open** (browser timers/speech do not run reliably in the background);
  the UI says so, and the Android wrapper is the reliable-alerts path.
- The compass needs a device with a magnetometer and (on iOS) an explicit
  permission tap; otherwise the exact bearing is shown statically.
- Speech quality/voice availability depends on the device's installed
  TTS voices for Urdu/Hindi/Arabic.
- Hijri dates use the device's Intl Islamic calendar (with the manual
  ±day adjustment in Settings); confirmed dates still depend on local
  moon sighting.
