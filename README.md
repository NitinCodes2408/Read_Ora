# eReader

A **pure-offline, privacy-first mobile eBook reader** built with **Expo (SDK 58)**, **React Native**, and **TypeScript**.  
Designed for distraction-free reading across **PDF**, **EPUB**, and **TXT** books — with zero internet dependency, no trackers, local SQLite storage, and customizable reading themes.

---

## ✨ Key Features

### 📚 Multi-Format Offline Reader
- **PDF Reader (`PdfReaderView`)**: Powered by a bundled local **PDF.js** engine (no CDN requests), featuring physical book page-turn animations, zoom persistence, selectable text layer, line highlighter pen, and page pre-rendering.
- **EPUB Reader (`EpubReaderView`)**: Local archive extraction with `jszip`, chapter navigation, Table of Contents, and precision scroll-percentage restoration.
- **TXT Reader (`TxtReaderView`)**: Deterministic character-offset pagination so your exact reading spot stays consistent across sessions.
- **Offline Cover Extraction**: Automatically generates local cover thumbnails when importing books from device storage (`expo-document-picker`).

### 🖍️ Highlights, Underlines, Notes & Undo/Redo
- **10 Highlight Colors**: `Gold`, `Emerald`, `Sky`, `Rose`, `Purple`, `Coral`, `Teal`, `Amber`, `Crimson`, and `Mint` (remembers your last-used color).
- **Undo / Redo History**: Instantly undo or redo highlight changes while reading.
- **Personal Notes**: Attach, edit, or delete margin notes on any highlighted or underlined passage.
- **Global Quotes & Highlights Notebook (`HighlightsNotebookModal`)**: Browse all highlights and notes across every book in your library, jump back to the exact page/chapter, or share a quote directly as a story card.

### 🔍 In-Book Search & Page Jump Scrubber
- **Offline In-Book Search (`ReaderSearchModal`)**: Search words or phrases inside the current **PDF**, **EPUB**, or **TXT** book and tap any matching snippet to jump straight to that page or chapter.
- **Interactive Scrubber Slider (`ReaderFooter`)**: Drag across the footer progress track for a live `Page X of Y` preview bubble, or tap the page indicator to type and jump directly to an exact page/chapter number.

### 🌙 Focus Mode & Android DND Shield
- **Distraction-Free Reading**: Hides system chrome, keeps the screen gently awake (`expo-keep-awake`), and supports a custom native Android **Do Not Disturb (DND) Focus Shield** (`modules/ereader-focus/`) while actively reading, automatically restoring state on exit.

### 🎨 5 Whole-App Reading Themes
Switch themes globally across the library, modals, and reader (`src/constants/themes.ts`):
- **Deep Midnight Navy** (`midnight`) — Signature dark navy & gold elegance
- **Pure Obsidian OLED** (`obsidian`) — Pitch-black contrast for OLED screens
- **Emerald Study** (`forest`) — Deep library green with warm brass accents
- **Warm Sepia** (`sepia`) — Cozy vintage parchment
- **Warm Ivory Light** (`ivory`) — Crisp sunlit daylight interface

### 📊 Insights & Reading Story Cards
- **Reading Insights (`insights.tsx`)**: Tracks reading sessions, pages/books progress, and local library metrics offline in SQLite.
- **Shareable Story Cards (`ReadingStoryModal`)**: Render custom reading progress or favorite quote cards (`react-native-view-shot`) and save them to your gallery (`expo-media-library`) or share them (`expo-sharing`).

### 🔄 Animated Intro & OTA Updates
- **60fps Animated Intro (`IntroVideoScreen`)**: Branded eReader launch animation built with `react-native-reanimated`.
- **Over-the-Air Updates (`expo-updates`)**: Automatic update checks on launch plus manual update check support in **Settings**.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Expo `~58.0.21`, Expo Router `~58.0.28`, React `19.3.0`, React Native `0.88.0` (React Compiler enabled) |
| **Language** | TypeScript `~6.0.3` |
| **Local Storage & DB** | `expo-sqlite`, `@react-native-async-storage/async-storage`, `expo-file-system` |
| **Book Parsing & Rendering** | Bundled offline PDF.js, `jszip`, `react-native-webview` |
| **UI & Animations** | `react-native-reanimated`, `react-native-gesture-handler`, `@expo/vector-icons`, `expo-image`, `expo-glass-effect` |
| **Sharing & Focus Native Tools** | `react-native-view-shot`, `expo-sharing`, `expo-media-library`, `expo-keep-awake`, `expo-navigation-bar`, custom `./modules/ereader-focus` plugin |
| **Build & Delivery** | EAS Build & EAS Update (`expo-updates`) |

---

## 📁 Project Structure

```text
├── app.json                       # Expo config (package: com.nitincodes.ereader, plugins, updates)
├── eas.json                       # EAS build profiles (development, preview, production-apk, production)
├── modules/
│   └── ereader-focus/             # Custom Android DND / Focus Shield native module & config plugin
├── scripts/                       # Verification & helper scripts
└── src/
    ├── app/                       # Expo Router file-based screens
    │   ├── (tabs)/                # Home, Library, Insights, Settings tabs
    │   ├── reader/[id].tsx        # Unified PDF / EPUB / TXT reader screen
    │   ├── index.tsx              # Entry redirect & launch flow
    │   └── onboarding.tsx         # First-launch onboarding
    ├── components/
    │   ├── common/                # Reusable UI, IntroVideoScreen, SearchInput, EReaderLogo
    │   ├── home/                  # GreetingCard, QuickStatsCard, ActionShortcuts
    │   ├── library/               # BookCard, BookGridCard, FilterBar, BookActionModal
    │   ├── reader/                # PdfReaderView, EpubReaderView, TxtReaderView, ReaderSearchModal, ReaderFooter, ReaderHeader, ReaderTocModal, ReaderControlsModal, AnnotationFloatingMenu
    │   └── story/                 # HighlightsNotebookModal, ReadingStoryModal
    ├── constants/                 # Themes (5 palettes), colors, spacing, typography
    ├── context/                   # LibraryContext, ThemeContext
    ├── services/                  # SQLite DB, file storage, PDF.js bundle, EPUB/TXT parsers, cover extraction, focus mode, preferences
    ├── types/                     # TypeScript interfaces & location/annotation schemas
    └── utils/                     # File helpers
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (LTS recommended)
- **npm**
- **Android Studio / Emulator** or a physical Android device (recommended via **Development Build** or **APK** since native modules such as `ereader-focus` and `expo-sqlite` are included)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npx expo start
```

Run directly on Android:
```bash
npx expo run:android
```

---

## ✅ Verification, Linting & Typechecking

Run static checks:
```bash
npx tsc --noEmit
npx expo lint
```

Run the offline verification suites:
```bash
node scripts/verify-offline-pdf-launch.js
node scripts/verify-phase-a-progress.js
node scripts/verify-phase-c-annotations.js
node scripts/verify-offline-story-theme.js
node scripts/verify-pdf-turn-highlight-focus.js
```

---

## 📦 Building & OTA Updates (EAS)

Configured profiles in `eas.json`:
- **Build internal Android APK (`production-apk`)**:
  ```bash
  npx eas-cli@latest build --platform android --profile production-apk
  ```
- **Publish JS/asset OTA update (`production-apk`)**:
  ```bash
  npx eas-cli@latest update --channel production-apk --environment production --platform android --message "Describe update"
  ```

---

## 🔒 Privacy & Permissions

- Designed for **100% offline reading** (`"permissions": []` in `app.json` Android config, plus optional user-prompted photo/gallery access configured via `expo-media-library` only when saving Reading Story cards).
- Books, reading locations, bookmarks, highlights, notes, and reading insights are stored locally on your device.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

## 📱 UI & Snapshots

<p align="center">
  <img src="docs/snapshots/ereader-hero-showcase.jpg" alt="eReader Hero Showcase" width="100%" />
</p>

| Reader & In-Book Search | Library & Highlights Notebook |
| :---: | :---: |
| ![Reader & Search](docs/snapshots/ereader-reader-search.jpg) | ![Library & Highlights Notebook](docs/snapshots/ereader-library-notebook.jpg) |

| Reading Insights & 5 App Themes |
| :---: |
| ![Reading Insights & Themes](docs/snapshots/ereader-insights-themes.jpg) |
