# Kylo

Kylo is a desktop and Android app for taking care of your pets: profiles, nutrition, health, behavior and enrichment in one place. The interface is in Spanish, with a cozy cream-paper aesthetic and warm tones, and is designed mobile-first.

> Tambien disponible en [espanol](README.es.md).

## Features

- **Pet profiles**: dog, cat, turtle, hamster, ferret, bird, fish, rabbit, horse, cow and chicken. You can add new pets from the Pets section without repeating the onboarding questionnaire. Each profile stores date of birth (age is computed automatically), weight chart and body condition score (BCS 1-9), activity level, neutered status, vet/emergency contacts, allergies, medication and microchip. Includes estimated daily ration (RER × DER), timeline, notes diary, health episodes, vet report and a shareable/copyable care sheet. From a pet's edit view you can also delete it together with its associated records.
- **Food**: catalog of 1,843 foods with nutritional values, toxicity and species-specific caution alerts, portion evaluation and nutritional requirements alongside the form. Includes meat, organs, dairy, fish and seafood, cereals, legumes, vegetables, fruits, seeds, forage, compound feeds, homemade food and fish food. Supports custom foods from label values, saved usual portions, repeating history meals and per-meal target display. Long names are shown in full and the history can expand the ingredients of each portion with grams, protein, fat and calories. Foods are sorted from most to least recommended for the species, and the top 25 carry a green label.
- **Health**: library of 555 diseases and conditions with search, filters by species, urgency, category and veterinary care, a symptom-guide mode, per-pet episodes and paginated lists with “Show more” (search always scans the whole catalog). Includes fish-specific conditions, rabbits, horses, cows and chickens.
- **Behavior**: 587 ethology cards with context, observable signs, meaning, recommended response, urgencies, sources and links to species activities. Covers all eleven species.
- **Entertainment**: 143 enrichment and play activities with materials, steps, benefits, safety notes, activity logging and paginated lists. Includes activities for fish and farm animals.
- **Reminders**: vaccines, deworming, medication, checkups and meals with overdue/today badges and access from Home and the navigation bar. Uses the official `tauri-plugin-notification`: on Android notifications are scheduled with AlarmManager even with the app closed; on desktop, closing the window keeps Kylo in the system tray and a native Rust scheduler fires them; “Quit” in the tray menu ends the process. On the web it uses Web Notifications while the tab is open.
- **Global search and active pet**: search foods, health, behavior and entertainment at once and open the section already filtered. The active pet pre-filters sections by species and personalizes daily Home suggestions.
- **Local data and backups**: everything is stored on the device and the app works offline. Export/import JSON, export meals to CSV and restore the previous automatic backup.
- **Themes**: system, light and dark. 
- **Languages**: the UI supports 20 languages; Settings shows the real translation coverage of each one. Data catalogs (foods, health, behavior and entertainment) stay in Spanish as the source language.
- **Updates**: on desktop and Android the app checks the latest GitHub release and shows a prompt to download the new version whenever the repository assets change.
- **Installable on mobile**: the web app ships a `manifest.webmanifest`, 192/512 icons and an `apple-touch-icon` so it can be added to the home screen on iPhone and Android.

## Tech stack

- Astro 7 + React 19 + Tailwind CSS 4
- Tauri 2 for desktop (Rust + WebView2) and Android
- TypeScript and pnpm
- Local storage and bundled JSON catalogs

## Requirements

- Node.js 22 or newer
- pnpm
- Rust (rustup) and Visual Studio build tools with the C/C++ workload on Windows
- WebView2 (included in Windows 11 and up-to-date Windows 10)
- For Android: Android Studio or Android SDK Platform 37, Build Tools 37, JDK 17+ and Android NDK r29 (Tauri CLI uses 29.0.13846066; 29.0.14206865 also works by setting `NDK_HOME`)

## Development

```sh
pnpm install
pnpm dev
```

The dev server opens at `http://localhost:4321`. The app lives at `/` and the presentation landing page at `/landing`.

To check the web production build:

```sh
pnpm build
pnpm start   # serves dist/ on 0.0.0.0:$PORT (Render and other Node hosts)
```

On Render, `pnpm dev` detects the hosting environment and serves `dist/` automatically instead of starting the dev server.

## Desktop app (Tauri)

The desktop app uses Tauri 2 (Rust + WebView2) and is configured in `src-tauri/tauri.conf.json`.

```sh
pnpm desktop:dev       # open the app in development mode
pnpm desktop:build     # build the executable and NSIS installer
pnpm desktop:installer # same as desktop:build, forcing the NSIS bundle
```

Artifacts are placed in `src-tauri/target/release/`:

- `kylo.exe`: desktop executable.
- `bundle/nsis/Kylo_1.0.0_x64-setup.exe`: Windows installer (installs to `%LOCALAPPDATA%\Kylo`).

The final desktop and Android installers are gathered in `release/` (`Kylo_1.0.0_x64-setup.exe`, `Kylo_1.0.0_universal.apk` and `Kylo_1.0.0_arm64.apk`). GitHub Releases publishes the Windows installer plus both Android APKs; the landing and the in-app updater offer arm64 on compatible devices and fall back to the universal APK otherwise.

## Android app (Tauri)

Before building for the first time, set the Android environment variables (`JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`) and generate the Android project:

```sh
pnpm android:init
pnpm android:build
```

The universal APK is generated at `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`. Release signing uses the local key `build/kylo-release.jks` through `src-tauri/gen/android/keystore.properties` (self-signed key for direct installation; keep both files for future updates). To test on an emulator or connected device:

```sh
pnpm android:dev
```

If you change the app identifier or package name, delete `src-tauri/gen/android` and run `pnpm android:init` again.

The `tauri-plugin-notification` and `tauri-plugin-opener` dependencies are resolved from `src-tauri/vendor/` via `[patch.crates-io]`: their `build.rs` files write inside their own package, which fails when Cargo's cache is read-only.

The Android launcher icon uses the pixel-art cat from the favicon; its adaptive and legacy assets live in `src-tauri/icons/android` and are mirrored into `src-tauri/gen/android/app/src/main/res` when building. The main activity adds window-inset padding so the content clears the Android status bar and navigation bar in edge-to-edge mode.

## Data

Kylo works offline and stores data locally in the WebView2 app storage (`%LOCALAPPDATA%\com.kylo.pets` on Windows). Updates do not erase this information. On desktop, closing the window (X) hides Kylo in the system tray so scheduled reminders are not lost; use “Quit” in the tray menu to end the process.

To back up your data, close Kylo and copy the app's data folder.

## Project structure

```text
src-tauri/            Rust and Tauri configuration (desktop and Android)
scripts/              Validation, catalog expansion and icon scripts
src/pages/            Web routes: app (`/`) and landing (`/landing`)
src/components/react/ React UI components
src/lib/              Storage, nutrition and food breakdown logic
src/mocks/            Food, health, behavior, entertainment and source catalogs
public/fonts/         Local Nunito and Fraunces fonts (offline)
build/                Generated icons
release/              Windows installer and universal Android APK
```

## Data validation

Before building, check that the catalogs match the schema:

```sh
node scripts/validate-data.mjs
```

Catalogs can be expanded reproducibly with:

```sh
node scripts/expand-foods.mjs
node scripts/expand-health-behaviors.mjs
```

Unit tests for nutrition, recommendation and storage:

```sh
pnpm test
```

Views with large catalogs are lazy-loaded and the Home/Nav counts are generated at build time, so the initial bundle does not include the full JSON catalogs.

## Credits

Built with Astro, React, Tailwind CSS and Tauri. Nunito and Fraunces fonts are bundled locally. The app icon reuses the pixel-art tabby cat from the previous icon over a sage background with a honey ring, matching the app's aesthetic; the sprite belongs to CatMegaFree.
