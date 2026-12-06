# PrayerLock

A Muslim lifestyle and prayer-discipline app for Android and the web.

## Product direction

PrayerLock combines prayer times, Quran, daily ayat, hadith, adhkar, Qibla, prayer tracking and a deliberate prayer-time focus experience.

The defining feature is **PrayerLock Mode**: a user-configured Android restriction experience that encourages the user to pause distractions and complete their prayer. The experience must always include transparent permissions, clear setup, accessible emergency/recovery paths and safeguards against accidental lockouts. A submitted prayer-mat photo is an accountability prompt, not proof that worship occurred.

## Stack

- Expo SDK 54
- React Native + TypeScript
- Expo Router
- Android-first, with Expo Web as the companion web target
- Native Android modules will be introduced for capabilities that cannot be implemented safely or reliably in the JavaScript layer.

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

## Current status

This is the initial UI and application foundation. Prayer times shown in the dashboard are illustrative placeholders and must not be used for actual prayer scheduling. Location-aware prayer calculations, Quran data, authentication, persistence, notifications and the native PrayerLock engine are not implemented yet.

## Engineering principles

1. Never fabricate prayer times or religious references.
2. Keep prayer calculation method, madhab/asr setting, timezone and high-latitude rules explicit.
3. Keep all sensitive permissions opt-in and explain why they are needed.
4. Never claim a photo proves a prayer took place.
5. Never create an unrecoverable device lockout.
6. Keep AI behind a provider interface; no AI provider or key is required for the initial app.
7. Keep Android-native enforcement separate from the cross-platform UI.
