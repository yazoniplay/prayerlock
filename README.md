# PrayerLock

A Muslim prayer, Quran and daily-practice companion for Android and the web.

## Product direction

PrayerLock combines accurate prayer times, Quran reading, daily ayat, hadith, adhkar, Qibla, prayer tracking and a deliberate prayer-time focus experience.

The defining feature is **PrayerLock Mode**: a user-configured Android restriction experience that encourages the user to pause distractions and complete their prayer. The experience must always include transparent permissions, clear setup, accessible emergency/recovery paths and safeguards against accidental lockouts. A submitted prayer-mat photo is an accountability prompt, not proof that worship occurred.

## Stack

- Expo SDK 54
- React Native + TypeScript
- Expo Router
- Android-first, with Expo Web as the companion web target
- `adhan` for on-device prayer-time calculations
- `expo-location` for opt-in foreground location
- Native Android modules will be introduced for capabilities that cannot be implemented safely or reliably in the JavaScript layer.

## Implemented

- Premium PrayerLock home experience.
- Location-aware prayer-time setup for Android and secure web contexts.
- On-device prayer calculations with selectable calculation method, Asr madhab and high-latitude adjustment.
- Foreground-only location permission; no background location permission is requested.
- Prayer preferences persist locally on the device (coordinates, location label, method, madhab and high-latitude rule).
- Dashboard reads the saved settings and displays the actual daily schedule, next prayer and a live countdown.
- Dashboard refreshes saved prayer settings and the daily prayer log when returning to the home screen.
- Private, device-local prayer tracking with manual post-prayer check-ins.
- Track & Improve screen with selectable recent days, a five-prayer daily checklist, month-to-date completion and a full-day consistency streak.
- Home dashboard progress is calculated from the actual local prayer log.

## Not implemented yet

- Mosque-specific offsets and verified local prayer-time comparisons.
- Quran corpus, translations, audio and search.
- Hadith and adhkar libraries.
- Qibla compass and Islamic calendar.
- Prayer reminders and notifications.
- Android PrayerLock enforcement engine, camera accountability flow and recovery controls.
- Accounts, cloud sync and AI.

No sample religious text, fabricated prayer times, fake tracking or simulated device locking should be presented as live functionality.

## Development

```bash
npm install
npx expo start
```

Web:

```bash
npm run web
```

Android:

```bash
npm run android
```

Type checking:

```bash
npm run typecheck
```

## Engineering principles

1. Never fabricate prayer times or religious references.
2. Keep prayer calculation method, madhab/Asr setting, timezone and high-latitude rules explicit.
3. Keep sensitive permissions opt-in and explain why they are needed.
4. Never claim a photo proves a prayer took place.
5. Never create an unrecoverable device lockout.
6. Keep AI behind a provider interface; no AI provider or key is required for the initial app.
7. Keep Android-native enforcement separate from the cross-platform UI.
