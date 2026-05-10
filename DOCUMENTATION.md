# Langfella Angular — Codebase Documentation

> **Last updated:** May 2026  
> **Stack:** Angular 17 (Standalone Components) · Angular Material · Ionic/Capacitor · SSR (Angular Universal)

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [Application Architecture](#3-application-architecture)
4. [Routing](#4-routing)
5. [Feature Modules (Folder Breakdown)](#5-feature-modules-folder-breakdown)
   - 5.1 [Onboarding](#51-onboarding)
   - 5.2 [In-App (Authenticated Area)](#52-in-app-authenticated-area)
   - 5.3 [Shared](#53-shared)
6. [Services](#6-services)
7. [Data Models](#7-data-models)
8. [Authentication Flow](#8-authentication-flow)
9. [Build & Deployment](#9-build--deployment)
10. [Known Issues & Code Review](#10-known-issues--code-review)

---

## 1. Project Overview

**Langfella** is a language-learning web + mobile application that allows users to:

- Browse and import reading material (articles / ePub books).
- Read articles chapter by chapter with an interactive word-click translation feature.
- Save vocabulary words for later review (with a basic flashcard mode).
- Authenticate via email/password with email verification and password-reset flows.

The application is built with **Angular 17** using the new standalone component API, wrapped with **Ionic Capacitor** for native iOS/Android deployments, and supports **Server-Side Rendering (SSR)** via Angular Universal.

---

## 2. Tech Stack & Dependencies

| Concern | Library / Tool | Version |
|---|---|---|
| Framework | Angular | ^17 |
| UI Components | Angular Material | ^17 |
| Mobile wrapper | Ionic Capacitor (iOS + Android) | 5.x |
| SSR | @angular/ssr + Express | ^17 / ^4.18 |
| Reactive programming | RxJS | ~7.8 |
| Animations | Lottie Player | ^2.0 |
| DOM manipulation | jQuery | ^3.7 (used minimally) |
| Documentation | Compodoc | ^1.1.23 |
| Testing | Karma + Jasmine | ~6.4 / ~5.1 |

---

## 3. Application Architecture

```
src/
└── app/
    ├── app.component.ts          # Root component – triggers autoLogin
    ├── app.config.ts             # App-level providers (router, HTTP, animations, SSR hydration)
    ├── app.routes.ts             # Top-level route definitions
    │
    ├── onboarding/               # Public-facing area (site + auth flows)
    ├── in-app/                   # Protected area (authenticated users)
    ├── shared/
    │   ├── components/           # Reusable UI components
    │   ├── models/               # TypeScript interfaces & classes
    │   └── services/             # Injectable services (HTTP + auth state)
    └── core/                     # (Empty – reserved for guards, interceptors, etc.)
```

The app follows a **feature-folder** structure without NgModules (Angular 17 standalone). There is no state management library; state is held in component properties and a single `BehaviorSubject<User | null>` in `AuthService`.

---

## 4. Routing

```
/                                 → SiteComponent         (public landing page)
/lobby/login                      → LoginComponent
/lobby/signup                     → SignUpComponent
/lobby/verification/:verifyId     → VerificationComponent
/lobby/resetPassword/:code        → ResetPasswordComponent

/app                              → InAppComponent (shell with Navbar)
/app                              → MainScreenComponent   (article library)
/app/word                         → WordsComponent        (vocabulary list + flashcards)
/app/settings                     → SettingsComponent     (stub)
/app/read/:articleId              → ReadingComponent
/app/read/:articleId/:chapterId   → ReadingComponent
```

> ⚠️ **No route guards are implemented.** The `/app/**` routes are fully accessible without authentication.

---

## 5. Feature Modules (Folder Breakdown)

### 5.1 Onboarding

| Component | Path | Purpose |
|---|---|---|
| `OnboardingComponent` | `/lobby` | Shell/wrapper for all public auth pages |
| `SiteComponent` | `/` | Public landing / marketing page |
| `SiteNavComponent` | child | Navigation bar for the landing page |
| `LoginComponent` | `/lobby/login` | Email + password login form (Angular Material + Reactive Forms) |
| `SignUpComponent` | `/lobby/signup` | Registration form |
| `VerificationComponent` | `/lobby/verification/:id` | Email verification handler |
| `ResetPasswordComponent` | `/lobby/resetPassword/:code` | Password reset form |

### 5.2 In-App (Authenticated Area)

| Component | Path | Purpose |
|---|---|---|
| `InAppComponent` | `/app` | Shell with `NavbarComponent` + `<router-outlet>` |
| `MainScreenComponent` | `/app` | Displays article library and user-imported articles; logout button |
| `ReadingListItemComponent` | (child) | Single article card in the library list |
| `ReadingComponent` | `/app/read/:id` | Article detail — chapter list; loads `DetailedArticle` from API |
| `ChapterComponent` | (child) | Renders chapter contents; handles word selection, translation calls, text-to-speech |
| `TranslateDialogComponent` | (child) | Overlay showing translation results; allows saving word to vocabulary |
| `ImportArticlesComponent` | (child) | ePub file upload form |
| `WordsComponent` | `/app/word` | Saved vocabulary list + basic flashcard mode |
| `SettingsComponent` | `/app/settings` | **Stub – no implementation yet** |

### 5.3 Shared

#### Components

| Component | Purpose |
|---|---|
| `NavbarComponent` | Bottom navigation bar for the in-app area |
| `LogoBasicComponent` | Reusable brand logo |
| `LoadingComponent` | Spinner / loading indicator |
| `DialogComponent` | Generic dialog wrapper (usage not wired up broadly) |

---

## 6. Services

All services are `providedIn: 'root'` singletons.

### `AuthService`

Manages authentication state and user session.

| Method | Description |
|---|---|
| `login(email, password)` | POST `/Users/login` → stores JWT in `localStorage` |
| `signup(email, password, userName)` | POST `/Users/register` |
| `logout()` | GET `/Users/logout` → clears `localStorage` |
| `verify(verificationCode)` | POST `/Users/verify` |
| `resetPassword(email)` | GET `/Users/resetPassword/:email` |
| `verifyPasswordReset(code, newPassword)` | POST `/Users/verifyPasswordReset` |
| `autoLogin()` | Restores session from `localStorage` on app init |
| `token` (getter) | Reads JWT from `localStorage` |
| `user` | `BehaviorSubject<User \| null>` — auth state stream |

### `ArticleService`

| Method | Description |
|---|---|
| `getArticles()` | GET `/Articles` — public article library |
| `getImportedArticles()` | GET `/Learner/Articles` — user-imported articles |
| `getArticle(id)` | GET `/Articles/:id` — full article with chapters |
| `importEpubFromFile(formData)` | POST `/Epub/importEpubBookFromFile` |

### `WordsService`

| Method | Description |
|---|---|
| `getWords()` | GET `/Words` |
| `postWord(word)` | POST `/Words` |
| `deleteWord(id)` | DELETE `/Words/:id` |

### `TranslationService`

| Method | Description |
|---|---|
| `getTranslation(text, source, target)` | POST `/Translations/Translate` |

### `service-config.ts`

Hardcodes the backend base URL:

```typescript
export default {
  baseUrl: "https://localhost:5001"
};
```

> ⚠️ This is hardcoded to `localhost` — see issues section.

---

## 7. Data Models

### `User` (class)

```typescript
class User {
  email: string;
  userId: string;
  private _jwt: string;  // exposed via getter
}
```

### `Article` / `DetailedArticle` (interfaces)

`Article` — lightweight list item (id, title, level, word counts, etc.)  
`DetailedArticle` — full article with `chapters[]`, `words[]`, `authors[]`

### `Chapter` → `Content[]`

Each chapter has an ordered list of `Content` objects with a `tag` (HTML tag type) and `content` (text).

### `Word` / `UserWord` / `TranslationResult`

`Word` — server-side word record with familiarity level and example sentences.  
`UserWord` — payload for saving a new word.  
`TranslationResult` — `{ translatorName, translation }`.

---

## 8. Authentication Flow

```
App starts
  └─ AppComponent.ngOnInit()
       └─ AuthService.autoLogin()        ← restores User from localStorage
            └─ user BehaviorSubject.next()

Login page
  └─ LoginComponent.submit()
       └─ AuthService.login()
            └─ HTTP POST /Users/login
                 └─ handleUser() → localStorage + BehaviorSubject
                      └─ navigate('/app')

Subsequent API calls
  └─ Services read AuthService.token (getter → localStorage)
       └─ Set as Authorization: Bearer <jwt> header manually per request
```

---

## 9. Build & Deployment

```bash
# Development server
npm run dev          # ng serve --host 0.0.0.0

# SSR production build
npm run build        # ng build (outputs to dist/)
npm run start        # node dist/langfella/server/server.mjs

# Mobile (Capacitor)
npx cap sync         # sync web assets to iOS/Android
npx cap open ios     # open in Xcode
npx cap open android # open in Android Studio

# Documentation
npm run compodoc     # generates HTML docs at http://localhost:4201
```

A `Dockerfile` is present for containerised deployment.

---

## 10. Known Issues & Code Review

See [CODE_REVIEW.md](./CODE_REVIEW.md) for the full honest architectural review.

