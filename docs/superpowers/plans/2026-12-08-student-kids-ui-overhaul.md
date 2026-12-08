# Student Kids UI Overhaul & Teacher/Admin Separation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Student UI into a Starfall-style visual hub and Duolingo-style step-by-step practice flow for primary school learners (Grades 1–5), while cleanly isolating Teacher/Admin/Parent portals and Teacher/Admin login into an adult Vuetify interface.

**Architecture:** Scope `kids-theme.scss` under `.kids-studio-root` so adult portals (`/teacher`, `/admin`, `/parent`, and the Teacher/Admin login tab) use clean Vuetify styling. Replace the student sidebar/bottom-nav shell in `App.vue` with a minimal Kids Top Bar and a new `StudentHubView.vue` at `/`, moving `PracticeView.vue` to `/speaking`. Refactor `PracticeTab.vue` and `ShadowingView.vue` from 2-column tool layouts into centered, single-column step-by-step flows without removing any existing feature.

**Tech Stack:** Vue 3 (Composition API `<script setup>`), Vuetify 4, Vue Router 4, SCSS (`sass-embedded`), Vite 8.

**Spec:** [2026-12-08-student-kids-ui-design.md](file:///d:/Study/Projects/Python%20project/english_pronunciation_assistant/docs/superpowers/specs/2026-12-08-student-kids-ui-design.md)

## Global Constraints

- **No features hidden or deleted:** Every existing student feature (`Speaking`, `Shadowing`, `Homework`, `Flashcards`, `Describe Picture`, `Leaderboard`, `History Log`, `Analytics/Stats`, `Weak Words`, `Achievements & Badges`, `Profile`, `Settings`, `Studio Tour`, `Remember Result`, `PDF Report`) and all Teacher/Admin/Parent portals must remain accessible and functional.
- **100% Academic/Kid-friendly English UI:** All general UI labels, buttons, headers, and badges must remain in English (`AGENTS.md`).
- **Mandatory Confirmation Dialogs:** Destructive or session-altering actions (`Sign Out`, `Clear History`, deletions) must still trigger a confirmation dialog before executing.
- **Preserve `myhanh` domain mode:** Respect `isMyHanhDomain` route/card filtering and include `/speaking` in its allowed routes.
- **Clean Modern Vue 3 / JS:** Follow `AGENTS.md` and global rules (use optional chaining `?.`, `??`, no redundant boolean/length checks).

---

### Task 1: Scope `kids-theme.scss` to `.kids-studio-root`

**Files:**
- Modify: `frontend/src/styles/kids-theme.scss:37-52`

**Interfaces:**
- Produces: `.kids-studio-root` CSS scope so `.v-application` background/overrides only apply inside Student Studio, leaving `/teacher`, `/admin`, `/parent`, and Teacher Login on clean Vuetify `lightTheme`.

- [ ] **Step 1: Inspect global overrides in `frontend/src/styles/kids-theme.scss`**

Verify lines 37–52 of `frontend/src/styles/kids-theme.scss`:
```scss
// Global Application Background (Soft, Fresh Sky/Ocean Tint)
.v-application {
  background-color: var(--kids-bg-soft) !important;
  color: #1E293B !important;
}

.v-navigation-drawer {
  background: #FFFFFF !important;
  border-right: 2.5px solid #E2E8F0 !important;
}

.v-app-bar {
  background: #FFFFFF !important;
  border-bottom: 2.5px solid #E2E8F0 !important;
}
```

- [ ] **Step 2: Scope `.v-application`, `.v-navigation-drawer`, and `.v-app-bar` under `.kids-studio-root`**

Update `frontend/src/styles/kids-theme.scss`:
```scss
// Scoped Student Studio Background (Soft, Fresh Sky/Ocean Tint)
.kids-studio-root {
  background-color: var(--kids-bg-soft) !important;
  color: #1E293B !important;
  min-height: 100vh;

  .v-navigation-drawer {
    background: #FFFFFF !important;
    border-right: 2.5px solid #E2E8F0 !important;
  }

  .v-app-bar {
    background: rgba(255, 255, 255, 0.92) !important;
    backdrop-filter: blur(10px);
    border-bottom: 2.5px solid #E2E8F0 !important;
  }
}
```
Also add Starfall-style Hub card helpers at the bottom of `frontend/src/styles/kids-theme.scss`:
```scss
// Starfall-style Hero Activity Cards
.kids-hub-card {
  border-radius: 28px !important;
  border: 3px solid rgba(255, 255, 255, 0.55) !important;
  border-bottom: 7px solid rgba(15, 23, 42, 0.22) !important;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.1) !important;
  transition: transform 0.16s ease, box-shadow 0.16s ease !important;
  cursor: pointer;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 18px 34px rgba(15, 23, 42, 0.16) !important;
  }

  &:active {
    transform: translateY(2px);
  }
}

.kids-mini-tile {
  border-radius: 20px !important;
  border: 2px solid #E2E8F0 !important;
  border-bottom: 4px solid #CBD5E1 !important;
  background: #FFFFFF !important;
  transition: transform 0.14s ease, border-color 0.14s ease !important;
  cursor: pointer;

  &:hover {
    transform: translateY(-2px);
    border-color: #7DD3FC !important;
    border-bottom-color: #38BDF8 !important;
  }
}
```

- [ ] **Step 3: Verify build passes**

Run: `npm --prefix frontend run build`
Expected: Exit code 0, no SCSS compilation errors.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/styles/kids-theme.scss
git commit -m "style: scope kids-theme to .kids-studio-root and add hub card styles"
```

---

### Task 2: Update Router & Create `StudentHubView.vue` (Starfall-Style Hub)

**Files:**
- Create: `frontend/src/views/StudentHubView.vue`
- Modify: `frontend/src/router/index.js:1-51`

**Interfaces:**
- Consumes from `App.vue` `<router-view>`: `userName`, `streak`, `urgentHomeworkCount` (optional prop or fallback), and emits `open-achievements`, `open-weak-words` (or receives callbacks/events).
- Produces: Route `/` → `StudentHubView.vue`, Route `/speaking` → `PracticeView.vue`.

- [ ] **Step 1: Create `frontend/src/views/StudentHubView.vue`**

Create `frontend/src/views/StudentHubView.vue` with:
- Greeting banner featuring `mascot-buddy-duo.svg` and `"Hi, {{ firstName }}! Ready to play & speak?"`
- 2×2 Primary Starfall Cards (`kids-hub-card`):
  1. **Speaking** (`to="/speaking"`, `.kids-gradient-sky`, `icon-speaking-duo.svg`, subtitle `"Say words & sentences"`)
  2. **Shadowing** (`to="/shadowing"`, `.kids-gradient-purple`, `icon-shadowing-duo.svg`, subtitle `"Listen & repeat"`)
  3. **Homework** (`to="/homework"`, `.kids-gradient-gold`, `icon-homework-duo.svg`, subtitle `"My class tasks"`, badge when `urgentHomeworkCount > 0`)
  4. **Flashcards** (`to="/flashcards"`, `.kids-gradient-mint`, `icon-flashcards-duo.svg`, subtitle `"Learn new words"`, `v-if="!isMyHanhDomain"`)
- Compact **"More Activities & My Progress"** strip (`kids-mini-tile`) below the 4 cards so zero features are hidden:
  - **Describe Picture** (`to="/picture-practice"`, `v-if="!isMyHanhDomain"`)
  - **Weak Words** (`@click="$emit('open-weak-words')"`)
  - **History Log** (`to="/history"`)
  - **My Stats** (`to="/stats"`, `v-if="!isMyHanhDomain"`)
  - **Leaderboard** (`to="/leaderboard"`)
  - **Badges** (`@click="$emit('open-achievements')"`)

- [ ] **Step 2: Update `frontend/src/router/index.js`**

Update routes:
```js
import StudentHubView from '@/views/StudentHubView.vue'
// ...
const routes = [
  { path: '/', name: 'hub', component: StudentHubView },
  { path: '/speaking', name: 'practice', component: PracticeView },
  // ... rest unchanged
]
```
And update `myhanh` allowed routes:
```js
const allowed = ['/join', '/', '/speaking', '/shadowing', '/homework', '/leaderboard', '/history', '/profile', '/teacher']
```

- [ ] **Step 3: Verify build passes**

Run: `npm --prefix frontend run build`
Expected: Exit code 0.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/views/StudentHubView.vue frontend/src/router/index.js
git commit -m "feat(ui): add Starfall-style StudentHubView at / and move PracticeView to /speaking"
```

---

### Task 3: Redesign Student Shell in `App.vue` (Minimal Kids Top Bar, Remove Sidebar & Bottom Nav)

**Files:**
- Modify: `frontend/src/App.vue`

**Interfaces:**
- Consumes: `StudentHubView.vue` (`@open-achievements`, `@open-weak-words`), `.kids-studio-root` from `kids-theme.scss`.
- Produces: Clean separation where `isStandalonePortalRoute` (`/teacher`, `/admin`, `/parent`) renders outside `.kids-studio-root`, and logged-in students render inside `.kids-studio-root` with a minimal top bar (no drawer sidebar, no mobile bottom nav).

- [ ] **Step 1: Wrap student workspace in `.kids-studio-root` and remove `v-navigation-drawer` + `custom-bottom-nav`**

In `frontend/src/App.vue`:
- Keep `isStandalonePortalRoute` (`<template v-else-if="isStandalonePortalRoute">`) completely outside `.kids-studio-root`.
- Replace `<template v-else>` student shell with `<div v-else class="kids-studio-root">`:
  - **Minimal Kids Top Bar (`v-app-bar`):**
    - Left:
      - When `route.path === '/'`: Mascot `mascot-buddy-duo.svg` + `FLUENT` + `Kids Studio` pill.
      - When `route.path !== '/'`: Large circular **Home / Back** button (`to="/"`, `mdi-arrow-left` or `mdi-home`) + current `activePageInfo.title` pill.
    - Right:
      - **Streak Pill** (`streak > 0` gold fire pill, `0` muted pill).
      - **Circular Leaderboard Button** (`to="/leaderboard"`, trophy icon + tooltip).
      - **Circular Badges Button** (`@click="showAchievements = true"`, medal/star icon + tooltip).
      - **Avatar Dropdown Menu:** User header + `My Profile` (`/profile`), `Settings` (`/settings`), `Weak Words Review`, `Teacher Hub` / `Admin Console` (role-gated), `Student Key` (if `@learners.invalid`), and `Sign Out` (`@click="confirmLogout"` — triggers `showLogoutDialog`).
  - **Main Content (`v-main`):**
    - Pass `:urgent-homework-count="urgentHomeworkCount"` to `<router-view>` component and listen to `@open-achievements="showAchievements = true"` and `@open-weak-words="showWeakWords = true"`.
  - Update `activePageInfo` computed property to include `/` (`Kids Hub`) and `/speaking` (`Speaking Studio`).

- [ ] **Step 2: Verify build passes**

Run: `npm --prefix frontend run build`
Expected: Exit code 0.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/App.vue
git commit -m "feat(ui): replace student sidebar with minimal Starfall/Duolingo top bar"
```

---

### Task 4: Dual-Mode `LoginPage.vue` (`I'm a Student` vs `Teacher / Admin`)

**Files:**
- Modify: `frontend/src/components/LoginPage.vue`

**Interfaces:**
- Preserves existing props (`backendUrl`) and emits (`login`), plus all 3 auth flows (`handleGoogleSignIn`, `submitEmailPasswordLogin`, `submitGuestLogin`).

- [ ] **Step 1: Add `loginMode` tab state (`'student' | 'staff'`) and split the card UI**

In `frontend/src/components/LoginPage.vue`:
- Outer container uses clean neutral `#F4F6F9` background (adult-safe).
- Top segmented toggle (`I'm a Student` | `Teacher / Admin`):
  - **`I'm a Student` tab:** Friendly sky-blue card header with `mascot-buddy-duo.svg`, large **Sign in with Google** button, and simple **Try as Guest** form (`Your Name` + big `Start Learning!` button).
  - **`Teacher / Admin` tab:** Clean, flat Vuetify card (`border`, no kids bevels/mascot) with **Email Address**, **Password**, `Sign In` button, and **Sign in with Google**.

- [ ] **Step 2: Verify build passes**

Run: `npm --prefix frontend run build`
Expected: Exit code 0.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/LoginPage.vue
git commit -m "feat(ui): split LoginPage into Student and Teacher/Admin tabs"
```

---

### Task 5: Redesign `PracticeTab.vue` into Duolingo 3-Step Flow

**Files:**
- Modify: `frontend/src/components/PracticeTab.vue`

**Interfaces:**
- Preserves all existing props (`backendUrl`, `userId`), emits (`history-updated`), API calls, `Remember Result`, `Studio Tour`, `Topic` / `Reading` mode toggle, `PDF Report`, word-by-word pronunciation breakdown, and AI feedback.

- [ ] **Step 1: Inspect the recording/evaluation state variables in `PracticeTab.vue`**

Read lines 520–680 of `frontend/src/components/PracticeTab.vue` to confirm exact variable names (`practiceStep`, `results`, `isAnalyzing`, `isRecording`, `audioUrl`, `rememberSession`, etc.) before editing.

- [ ] **Step 2: Refactor template into centered single-column 3-step Duolingo flow (`max-width: 780px`)**

- Add `currentStep` ref (`1` = Choose, `2` = Speak, `3` = Result), keeping automatic transitions:
  - Clicking `Start Practice` on Step 1 → moves to Step 2.
  - Completing evaluation (`results` populated) → moves to Step 3.
  - Clicking `Try Again` on Step 3 → clears result and returns to Step 2.
  - Clicking `Choose Another` → returns to Step 1.
- **Step Header:** Step progress pills (`1. Choose` → `2. Speak` → `3. Result`) + `Remember Result` toggle + `Studio Tour` (`?`) button.
- **Step 1 (Choose):** Mode toggle (`Free Speaking Topic` vs `Model Sentence`), topic/level/sentence selector cards, custom input, and large `Start Practice →` button.
- **Step 2 (Speak):** Centered `kids-question-box` with target sentence/topic in large typography, `Listen` (TTS) button + accent/speed controls, and a large centered **Microphone** button + `Evaluate Pronunciation ⭐` action when audio is recorded.
- **Step 3 (Result):** Celebratory score/stars card, word-by-word clickable pronunciation feedback, AI analysis, `PDF Report` button, `Try Again`, and `New Topic / Sentence`.

- [ ] **Step 3: Verify build passes**

Run: `npm --prefix frontend run build`
Expected: Exit code 0.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/PracticeTab.vue
git commit -m "feat(ui): refactor PracticeTab into centered 3-step Duolingo flow"
```

---

### Task 6: Redesign `ShadowingView.vue` & `AIAgentWidget.vue` Mobile Clearance

**Files:**
- Modify: `frontend/src/views/ShadowingView.vue`
- Modify: `frontend/src/components/AIAgentWidget.vue` (floating button position check)

- [ ] **Step 1: Refactor `ShadowingView.vue` from 2-column layout into centered single-column focus (`max-width: 820px`)**

- Compact top bar: Level pills (`Easy`, `Medium`, `Hard`) + sentence selector dropdown/arrows + `Tour` (`?`) button.
- Centered `kids-question-box` with large sentence text, IPA, meaning pill, UK/US accent toggle, **Listen** button, and centered **Microphone** button.
- Result feedback card appears directly below once evaluated, with `Next Sentence` button.

- [ ] **Step 2: Ensure `AIAgentWidget.vue` floating bubble stays compact and clear of centered mic controls on mobile**

Check `AIAgentWidget.vue` floating button CSS (`bottom` / `right` offset) and adjust if needed so it sits cleanly at bottom-right (`bottom: 16px; right: 16px`) without overlapping centered mic buttons.

- [ ] **Step 3: Verify build passes**

Run: `npm --prefix frontend run build`
Expected: Exit code 0.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/views/ShadowingView.vue frontend/src/components/AIAgentWidget.vue
git commit -m "feat(ui): center ShadowingView flow and refine AIAgentWidget placement"
```

---

### Task 7: Final Build & Browser Visual Verification

**Files:**
- Verify: `frontend/dist` build + live dev server screenshots via `browser` subagent.

- [ ] **Step 1: Run production build**

Run: `npm --prefix frontend run build`
Expected: Exit code 0 with zero errors.

- [ ] **Step 2: Start dev server and inspect key views in browser**

Start `npm --prefix frontend run dev` as a daemon, then use `browser` subagent to screenshot and verify:
1. Login Page (`I'm a Student` tab and `Teacher / Admin` tab)
2. Student Hub (`/`) after Guest login (4 big Starfall cards + More Activities strip, no sidebar)
3. Speaking Studio (`/speaking`) 3-step flow
4. Teacher Portal (`/teacher`) clean adult UI without kids background/bevels

- [ ] **Step 3: Fix any visual or console issues found and commit**

---

## Self-Review
1. **Spec coverage:** Every section in `docs/superpowers/specs/2026-12-08-student-kids-ui-design.md` maps to Tasks 1–7:
   - Scoped `kids-theme.scss` → Task 1
   - `StudentHubView.vue` + `/speaking` route + `myhanh` whitelist → Task 2
   - Minimal Kids Top Bar + remove sidebar/bottom-nav + preserve portal isolation → Task 3
   - Dual-mode `LoginPage.vue` → Task 4
   - `PracticeTab.vue` 3-step Duolingo flow → Task 5
   - `ShadowingView.vue` + `AIAgentWidget.vue` → Task 6
   - Build & browser verification → Task 7
2. **Placeholder scan:** No "TBD" or "TODO" placeholders.
3. **Type/route consistency:** `/` → `StudentHubView`, `/speaking` → `PracticeView`, `@open-achievements` / `@open-weak-words` emitted by `StudentHubView` and handled in `App.vue`.
