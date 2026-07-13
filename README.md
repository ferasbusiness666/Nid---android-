# Markdown Studio

A fully working **Markdown viewer and editor** for Android, built with Expo (SDK 57).

## Features

- **Editor with live preview** — write Markdown and toggle a rendered preview (headings, bold/italic, lists, task lists, quotes, inline code, code blocks, links, tables, etc.).
- **Formatting toolbar** — one-tap Bold, Italic, Strikethrough, H1–H3, bullet/numbered/task lists, quote, inline code, code block, and link. Works on the current selection and toggles off.
- **Save / load** — create, open, rename, and delete `.md` files. Autosaves as you type.
- **App-private storage** — notes live in the app's own document directory (`expo-file-system`).
- **Export anywhere** — share/export any note through the Android share sheet (save to Files, Drive, send to another app…).
- **Import** — pull existing `.md`/`.txt` files from the device into the app.
- Dark, distraction-free UI. Minimum supported version: **Android 8 (API 26)**.

## Project structure

```
App.tsx                     Root: switches between the list and the editor
index.ts                    Expo entry point
src/
  storage.ts                File CRUD + share/import (expo-file-system, expo-sharing, expo-document-picker)
  formatting.ts             Pure text-transform helpers used by the toolbar
  markdownStyles.ts         Styles for the rendered preview
  theme.ts                  Colors / spacing / radii
  components/
    Toolbar.tsx             Formatting toolbar
    PromptModal.tsx         Cross-platform text-input dialog
  screens/
    HomeScreen.tsx          Note list (new / open / rename / export / delete / import)
    EditorScreen.tsx        Editor + preview + toolbar + autosave
```

## Run in Expo Go (development)

```bash
npm install
npx expo start
```

Scan the QR code with the Expo Go app (Android 8+). Everything the app uses is
included in Expo Go, so no custom native build is required for development.

## Build an installable Android APK (EAS)

The `preview` profile in `eas.json` produces a standalone `.apk`:

```bash
npx eas-cli build --platform android --profile preview
```

`production` builds an `.aab` (app bundle) for the Play Store. The
`expo-build-properties` plugin pins `minSdkVersion` to 26 (Android 8).
