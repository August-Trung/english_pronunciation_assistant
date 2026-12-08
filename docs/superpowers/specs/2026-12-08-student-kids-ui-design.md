# Student Kids UI Overhaul & Teacher/Admin Separation Design

**Date:** 2026-12-08
**Status:** Approved for Spec Review

## 1. Goal & Constraints
Redesign the Student UI into a true primary-school (Grade 1–5) experience inspired by **Starfall** (clean, visual-first hub with large illustrated cards) and **Duolingo** (focused, step-by-step full-screen practice flow), while cleanly separating the **Teacher / Admin / Parent** portals and **Teacher/Admin Login** into a clean, adult Vuetify interface.

**Hard Constraints:**
1. **No features hidden or deleted:** Every existing student feature (`Speaking`, `Shadowing`, `Homework`, `Flashcards`, `Describe Picture`, `Leaderboard`, `History Log`, `Analytics/Stats`, `Weak Words`, `Achievements & Badges`, `Profile`, `Settings`, `Studio Tour`, `Remember Result`, `PDF Report`) and all Teacher/Admin/Parent portals must remain accessible and functional.
2. **100% Academic/Kid-friendly English UI:** All general UI labels, buttons, headers, and badges remain in English (`AGENTS.md`).
3. **Mandatory Confirmation Dialogs:** Destructive or session-altering actions (e.g., `Sign Out`, `Clear History`, deletions) must still trigger a confirmation dialog before executing.
4. **Preserve `myhanh` domain mode:** Respect `isMyHanhDomain` route/card filtering, adding `/speaking` to its allowed routes.

---

## 2. Architecture & Visual Separation

### 2.1 Scoped Kids Theme (`frontend/src/styles/kids-theme.scss`)
- Currently `kids-theme.scss` overrides `.v-application`, `.v-navigation-drawer`, and `.v-app-bar` globally, causing Teacher/Admin/Parent views and Login to look childish.
- **Change:** Scope all global application/background/drawer/app-bar overrides inside `.kids-studio-root` (e.g., `.kids-studio-root.v-application` or `.kids-studio-root` wrapper).
- Teacher (`/teacher`), Admin (`/admin`), Parent (`/parent`), and the Teacher/Admin login tab render outside `.kids-studio-root` using standard Vuetify `lightTheme` (`#F4F6F9` background, clean flat cards, standard typography).

### 2.2 Student Shell (`frontend/src/App.vue`)
- **Remove** the desktop `v-navigation-drawer` sidebar and mobile `custom-bottom-nav` from the student experience.
- **Replace with a minimal Kids Top Bar** inside `.kids-studio-root`:
  - **Left:**
    - On `/` (`StudentHubView`): Mascot + `FLUENT Kids` brand badge.
    - On any learning route (`/speaking`, `/shadowing`, `/homework`, `/flashcards`, `/picture-practice`, `/leaderboard`, `/history`, `/stats`, `/profile`, `/settings`): Large circular **Home / Back to Hub** button (`to="/"`) + current activity title pill.
  - **Right:**
    - **Streak Pill** (fire icon + day count).
    - **Quick Icon Buttons** (circular with tooltips): **Leaderboard** (`/leaderboard`) and **Badges** (opens `AchievementsDialog`).
    - **Avatar Menu:** Shows student name/role, links to **My Profile** (`/profile`), **Settings** (`/settings`), **Teacher Hub / Admin Console** (if role permits), and **Sign Out** (with confirmation dialog).

---

## 3. Dual-Mode Login (`frontend/src/components/LoginPage.vue`)
- Clean, neutral outer container (not `.kids-studio-root` globally).
- Two explicit tabs at the top of the auth card:
  1. **`I'm a Student` (Default):**
     - Friendly sky-blue header with Buddy mascot.
     - Large **Sign in with Google** button.
     - Simple **Try as Guest** form (Display Name + big `Start Learning!` pill button).
  2. **`Teacher / Admin`:**
     - Clean, professional Vuetify card (no kids stickers or candy bevels).
     - Standard **Email & Password** form + **Sign in with Google** button.

---

## 4. Starfall-Style Student Hub (`frontend/src/views/StudentHubView.vue` at `/`)
- **Router Update (`frontend/src/router/index.js`):**
  - `/` → `StudentHubView.vue`
  - `/speaking` → `PracticeView.vue` (added to `myhanh` allowed routes)
  - All other routes (`/shadowing`, `/homework`, `/flashcards`, `/picture-practice`, `/leaderboard`, `/history`, `/stats`, `/profile`, `/settings`, `/join`, `/teacher`, `/admin`, `/parent`) remain intact.
- **Hub Layout:**
  - **Greeting Banner:** Mascot Buddy + short greeting (`"Hi, <Name>! Ready to play & speak?"`).
  - **Primary 2×2 Grid (Large Illustrated Starfall-style Cards):**
    1. **Speaking** (`/speaking`) — Sky Blue gradient, `icon-speaking-duo.svg`, *"Say words & sentences"*
    2. **Shadowing** (`/shadowing`) — Purple gradient, `icon-shadowing-duo.svg`, *"Listen & repeat"*
    3. **Homework** (`/homework`) — Gold/Coral gradient, `icon-homework-duo.svg`, *"My class tasks"* + urgent homework badge count
    4. **Flashcards** (`/flashcards`, hidden if `isMyHanhDomain`) — Mint Green gradient, `icon-flashcards-duo.svg`, *"Learn new words"*
  - **More Activities & Progress Strip (Compact Kid-Friendly Tiles below the 4 hero cards):**
    - Ensures zero hidden/deleted features with 1-click access:
      - **Describe Picture** (`/picture-practice`, hidden if `isMyHanhDomain`)
      - **Weak Words** (opens `WeakWordsDialog`)
      - **History Log** (`/history`)
      - **My Stats** (`/stats`, hidden if `isMyHanhDomain`)
      - **Leaderboard** (`/leaderboard`)
      - **Badges** (opens `AchievementsDialog`)

---

## 5. Duolingo-Style Step-by-Step Practice (`PracticeTab.vue` & `ShadowingView.vue`)

### 5.1 `PracticeTab.vue` (at `/speaking`)
Replace the 2-column `sticky-left-col` workspace with a centered, single-column **3-step flow** (`max-width: 760px`), preserving every existing control and feature:
- **Compact Step Header:**
  - Step indicator pills (`1. Choose` → `2. Speak` → `3. Result`) + `Remember Result` toggle + `Studio Tour` (`?`) button.
- **Step 1 — Choose (`Select`):**
  - Toggle between `Free Speaking Topic` and `Model Sentence` (Reading), topic/level selectors, sample sentence cards, or custom text input, plus a prominent **`Start Practice →`** button.
- **Step 2 — Speak (`Speak`):**
  - Centered `kids-question-box` displaying the target sentence / topic prompt in large readable typography + **Listen** (TTS) button + audio speed control.
  - Large centered **Microphone** button with visual recording/waveform state and `Back to Choose` link.
- **Step 3 — Result & Celebrate (`Celebrate`):**
  - Star rating / score summary, word-by-word color-coded pronunciation breakdown (clickable words to hear pronunciation), AI feedback, **PDF Report** button, **Try Again**, and **Next / New Practice** buttons.

### 5.2 `ShadowingView.vue` (at `/shadowing`)
- Apply the same centered single-column focus: compact top progress/lesson selector → media player + large subtitle prompt → centered Mic button → clear result feedback card directly below.

### 5.3 `AIAgentWidget.vue`
- Ensure the floating assistant bubble stays compact in the bottom-right corner and does not overlap the centered Mic button on mobile screens.
