# Noor Prayer — QA Report

**Date:** 2026-12-03 · **Runner:** `node qa/check.js` (Node v24, no dependencies)
**Result: 81 passed, 0 failed** (exit code 0). Plus a manual cross-check that
all 79 DOM ids referenced by `js/app.js` exist in `index.html`, and an HTTP
smoke test (every asset served 200 from a local static server).

## 1. Prayer calculation sanity (inherited engine, unchanged)

Computed for **2026-12-03** and compared with known approximations:

| City (method, Asr) | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha | Max Δ |
|---|---|---|---|---|---|---|---|
| Dubai (MWL, Shafi‘i) | 5:28 | 6:49 | 12:09 | 15:09 | 17:29 | 18:45 | 4.6 min |
| Karachi (Karachi, Hanafi) | 5:40 | 7:01 | 12:22 | 16:06 | 17:42 | 19:03 | 5.4 min |
| London (MWL, Shafi‘i) | 5:44 | 7:46 | 11:50 | 13:36 | 15:54 | 17:49 | 8.9 min |

- Strict ordering fajr < sunrise < dhuhr < asr < maghrib < isha holds in all cases.
- Qibla bearings: Dubai 258.2° (expected ≈258°), London 119.0° (expected ≈119°).
- High-latitude fallback: at 65°N on the summer solstice, Fajr/Isha are still
  defined via the angle-based night-portion fallback (no NaN/null).

**Note on the Dubai Asr expectation:** the first QA run flagged Asr because
the *test's* expected value (15:24, a late-December figure) was wrong for
Dec 3 — the engine's 15:09 was hand-verified against the solar geometry
(declination −22.2°, Shafi‘i altitude 25.6°, hour angle ≈ 3.0 h after the
12:09 solar noon). The expectation was corrected, not the engine; the engine
is byte-identical to the one already live in Prayer Times Companion, whose
Dubai times were previously verified within ~1 minute of an independent
calculation.

## 2. Content data

- **Duas:** exactly 22; every item has id, Arabic (Arabic-script verified),
  transliteration, EN + UR + HI translations, source reference, valid category.
- **Namaz Guide:** exactly 14 recitations in prayer order
  (takbir, sana, taawwuz, basmala, fatiha, ikhlas, ruku, samiallah, sajdah,
  jalsah, tashahhud, durood, dua-after-durood, salam); every item has Arabic
  text, transliteration, EN/UR/HI and a source ref. 8 sequence steps, each
  with name + instructions in EN/UR/HI/AR. Fard rak‘ahs 2+4+4+3+4 = 17.
  The dua-after-Durood Arabic/English is verified **byte-identical** to the
  sourced Rabbana-atina entry in `duas.js` (Quran 2:201) — no re-typing.
- **Verses:** 10 verses of the day, each with Arabic, EN/UR/HI and a
  `Quran s:v` reference; 14 daily reminders carried over from the Companion.

## 3. i18n

- Full key parity: **128 keys** in each of EN / UR / HI / AR (base table +
  Noor additions merged), including nested `prayers` and `events` objects.
- Voice-announcement templates present with `{prayer}` placeholder in all
  4 languages; directions correct (UR/AR = rtl, EN/HI = ltr).

## 4. Favourites persistence

Simulated with a localStorage mock using the exact pattern in `app.js`:
star two duas → persisted JSON under `noor-favorites` → parsed back
identically after "reload" → un-star removes exactly that dua. **Pass.**

## 5. Voice announcements (owner addition #2)

Source-level checks: Settings contains `#voiceToggle` and `#voiceTest`;
`app.js` uses `speechSynthesis` with the per-language `voiceTemplate`;
announcements fire from the per-second countdown tick
(`checkVoiceAnnouncements`) with a `voiceFired` guard keyed by
day+prayer so each prayer is announced at most once per day.
**Not** device-tested: actual speech output and voice availability depend
on the phone's installed TTS voices (Urdu/Hindi/Arabic voices vary by
device); the Test voice button exists precisely so the owner can verify
on his own phone.

## 6. Monetization honesty

- `CONFIG.adsenseClientId` is `''` in `js/app.js` → ad slots render nothing
  and stay hidden (checked in source). No fake ad boxes anywhere.
- Premium prices are `'$—'` config placeholders; the purchase button is
  disabled; a source scan confirms **no checkout/payment code** exists in
  `app.js`.

## 7. PWA

- Manifest parses; name "Noor Prayer – نور پریئر", theme `#0B3D2E`.
- Icons verified as real PNGs at exact sizes (192, 512, maskable 512).
- Service worker cache `noor-v1`; all 13 listed assets exist on disk.

## Honest limitations

1. **Web notifications & voice are best-effort**: they fire only while the
   app is open/foreground timers run. Background reliability requires the
   Android wrapper — the UI states this in all four languages.
2. **Compass** needs a magnetometer; on iOS it needs the explicit
   permission tap (button provided). Desktop gets the exact static bearing.
3. **TTS voices** for Urdu/Hindi/Arabic are device-dependent; if no
   matching voice exists, the utterance falls back to the default voice
   with the correct `lang` tag.
4. **Hijri month grid** follows the Intl Islamic (civil) calendar; the
   manual ±3-day Hijri adjustment in Settings shifts the displayed
   "today" but the grid is drawn from the civil calendar.
5. No live-device visual pass was possible in this environment; layout
   reuses the Companion's field-tested CSS with additive styles only.
6. Not published: no GitHub repo/Pages deployment was made, per instructions.
