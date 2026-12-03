# Noor Prayer — QA Report

**Latest run: 2026-12-03 (accuracy release, cache noor-v5) · Runner: `node qa/check.js` (Node v24, no dependencies)**
**Result: 134 passed, 0 failed** (exit code 0). HTTP smoke test: every asset
served 200 from a local static server. Live at
https://fitappzabi.github.io/Noor-Prayer/ (GitHub Pages, repo
github.com/FitAppZabi/Noor-Prayer).

## 0. Accuracy release — 2026-12-03 (owner complaint: Dubai timings off, compass broken)

### What was wrong
1. **The app defaulted to the generic MWL method everywhere.** For Dubai that
   produced (2026-12-03) Fajr 05:28, Sunrise 06:49, Dhuhr 12:09, Asr 15:09,
   Maghrib 17:29, Isha 18:45 — versus the UAE official timetable's 05:27,
   06:46, 12:12, 15:11, 17:32, 18:50. Isha was **5 minutes early**, Dhuhr and
   Maghrib **3 minutes early**. The astronomy was fine (an independent NOAA
   solar calculation reproduces the engine's raw times within 1 minute); the
   *convention* was wrong.
2. **The compass trusted the plain `deviceorientation` event.** On Android
   that event's alpha is usually *relative* (measured from wherever the phone
   pointed when the sensor started), so the displayed heading — and the whole
   compass — could be off by an arbitrary amount. There was also no smoothing
   (jitter) and no detection of "no absolute heading ever arrives".

### Timing fix
- New engine method **UAE — Official (GAIAE)**: Fajr 18.2°, Isha 18.2°, plus
  the UAE's published minute adjustments (sunrise −3, Dhuhr +3, Asr +3,
  Maghrib +3). The engine now supports per-method `tune` offsets.
- Fitted and verified against the GAIAE-based Dubai timetable at the app's
  own coordinates (25.2048, 55.2708; prayertime.info "Dubai method" table,
  which links the method to awqaf.gov.ae; corroborated by azkar.me,
  gccguide.com and hijridates.com): over **30 days × 6 prayers**
  (2026-12-03 → 2027-01-01) the maximum absolute difference is **1 minute**
  and the mean difference is ≈ 0.0 on every prayer. Abu Dhabi spot-check:
  5 of 6 prayers within 1 minute of the published table (Asr Δ2 vs one
  aggregator). Sharjah lands 1–2 minutes before Dubai, as it should.
- **Per-city official conventions**: picking a built-in city now applies its
  official method + Asr school automatically (Saudi → Umm Al-Qura; UAE →
  UAE official; Doha → Qatar (Isha = Maghrib + 90 min); Kuwait City → Kuwait
  18°/17.5°; Pakistan/India/Bangladesh/Sri Lanka/Kabul → Karachi + Hanafi;
  Cairo → Egyptian; Istanbul/Ankara → Diyanet + Hanafi; Jakarta → Kemenag;
  Kuala Lumpur → JAKIM; Singapore → MUIS; North America → ISNA). GPS
  locations get the same treatment via their IANA timezone. Cities with no
  single clear convention keep MWL. New methods are also selectable manually
  in Settings.
- **One-time migration** (`noor-calc-migrated-v5`): existing installs still
  carrying the untouched factory default (MWL) are switched to their city's
  official convention on first run of the new version; a method the user
  deliberately chose is never overridden. Fresh installs default to Dubai +
  UAE method.
- Honest limit: "exact" means *matching the UAE official convention*. Other
  legitimate conventions (e.g. MWL) differ from it by up to ~5 minutes on
  Isha; the app now follows the official one for each mapped city, and the
  ± minute adjustments in Settings remain for mosque-specific timetables.

### Cross-checks (2026-12-03)
| City (method, Asr) | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha | vs reference |
|---|---|---|---|---|---|---|---|
| Dubai (UAE, Shafi‘i) | 5:27 | 6:46 | 12:12 | 15:12 | 17:32 | 18:50 | official GAIAE table: max Δ 1 min |
| Karachi (Karachi, Hanafi) | 5:40 | 7:01 | 12:22 | 16:06 | 17:42 | 19:03 | published Karachi tables: max Δ 1 min |
| London (MWL, Shafi‘i) | 5:44 | 7:46 | 11:50 | 13:36 | 15:54 | 17:49 | independent NOAA calc: max Δ ~1 min |
| Makkah (Umm Al-Qura) | 5:22 | 6:43 | 12:10 | 15:16 | 17:38 | 19:08 | NOAA calc within 1–2 min |

- Strict ordering fajr < sunrise < dhuhr < asr < maghrib < isha holds.
- High-latitude fallback intact (65°N solstice still yields defined Fajr/Isha).

### Compass fix
- Heading now comes from `deviceorientationabsolute` (or `deviceorientation`
  samples flagged `absolute === true`); relative samples are **ignored**
  instead of being treated as north-referenced. iOS keeps using
  `webkitCompassHeading` (true north) with the existing permission flow.
- Alpha-derived headings are compensated for screen orientation, and the
  heading is smoothed on the unit circle (EMA 0.25) with a 0.3° deadband —
  no more jitter or 359°→0° spins.
- A 3-second watchdog: if no absolute heading ever arrives (no magnetometer,
  desktop, relative-only browser), the note switches to the honest
  "no sensor" message and the exact static bearing remains the guidance.
- Bearing math was already correct and is unchanged: Dubai **258.2°**,
  Karachi **267.7°**, London **119.0°** (all verified against independent
  Qibla references). Note: phone magnetometers still read *magnetic* north
  on Android (Dubai declination ≈ +2°E, Karachi ≈ +1°E) — inside normal
  compass tolerance; the figure-8 calibration card stays in the UI.
  (One external brief listed Karachi's Qibla as ≈257° — that figure is
  wrong; 267.7° is confirmed by multiple independent sources. ≈256–258° is
  Islamabad/Dubai territory.)

### Voice announcements (owner: "I have not seen the sound option")
- The feature is in **Settings**, in its own clearly labelled section
  **"Voice announcement at prayer time"** directly below the Prayer
  Notifications section: **Settings tab → scroll to "Voice announcement at
  prayer time" → switch on → "Test voice" button**. A live test of the
  previous build confirmed the toggle is visible there (Urdu label renders
  correctly) and its state persists — placement unchanged.
- **Silent-failure defect found by live test and fixed:** pressing
  "Test voice" in a browser with no usable voices produced no sound and
  *no feedback at all*. Now the Test button immediately shows the exact
  sentence being spoken in the status line ("🔊 …"), `speak()` cancels any
  stuck queue before speaking, and any synthesis error (`utterance.onerror`,
  exception, or missing `speechSynthesis`) swaps the status line to the
  localized "voice unavailable" message. It can no longer fail silently.
- Announcements now speak the prayer **name and its time** in the app's
  language, e.g. Urdu «مغرب کی نماز کا وقت ہو گیا ہے، وقت ہے 5 بج کر 32 منٹ»,
  English "It is time for Maghrib prayer. The time is 5:32 PM." Templates
  carry `{prayer}` + `{time}` in all 4 languages (parity-checked); Urdu and
  Hindi use the natural "baj kar" spoken-time phrasing, Arabic its locale
  format. The Test button speaks the *next* prayer with its real time.
- Toggle persistence, the once-per-prayer-per-day guard and the per-second
  tick firing are unchanged and QA-checked at source level. As before,
  announcements fire **only while the app is open** on the web.

## 1–8. Standing checks (unchanged areas, all passing)

- **Duas:** exactly 22, fully sourced, Arabic script verified.
- **Namaz Guide:** 14 recitations in prayer order, 8 steps, rak‘ahs 17;
  Rabbana-atina byte-identical to duas.js.
- **Verses:** 10 sourced verses; 14 reminders.
- **i18n:** full key parity across EN/UR/HI/AR (incl. the new `{time}`
  voice templates); directions correct.
- **Favourites:** persistence pattern verified with a localStorage mock.
- **Voice:** see section 0.
- **Monetization honesty:** AdSense ID empty → ad slots invisible; Premium
  prices are placeholders; no checkout/payment code in app.js.
- **Ask Noor:** on-device key only, no hardcoded key, guardrailed system
  prompt, starters in 4 languages.
- **PWA:** manifest + icons verified; service worker **noor-v5**; all 14
  cached assets exist on disk.

## Honest limitations

1. **Web notifications & voice are best-effort**: they fire only while the
   app is open/foreground timers run. Background reliability requires the
   Android app — the UI states this in all four languages.
2. **Compass** needs a magnetometer and an *absolute* heading source; on
   iOS it needs the explicit permission tap (button provided). Android
   headings are magnetic-north based (declination ≈ +1–2° in UAE/Pakistan).
3. **TTS voices** for Urdu/Hindi/Arabic are device-dependent; if no matching
   voice exists, the utterance falls back to the default voice with the
   correct `lang` tag.
4. **Hijri month grid** follows the Intl Islamic (civil) calendar; confirmed
   dates depend on local moon sighting.
5. Regional methods are applied for the cities listed in section 0; other
   cities keep the MWL default and the method can always be changed
   manually in Settings.
