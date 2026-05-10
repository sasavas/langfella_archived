# Langfella Angular — Honest Code & Architecture Review

> Reviewed: May 2026  
> Reviewer: GitHub Copilot (automated static analysis)

---

## Overall Verdict

The codebase is a **functional early-stage prototype** with a working feature set (auth, article reading, word saving, translation, ePub import). However, it carries significant technical debt that will make it increasingly difficult to scale, test, or hand off to another developer. The issues below are ranked by severity.

---

## 🔴 Critical Issues

### 1. No Route Guards — Authentication is purely cosmetic

**File:** `app.routes.ts`

The entire `/app/**` section is unprotected. Any user who types `/app` in the browser gets full access without being logged in. The `isAuthenticated` flag in `InAppComponent` is declared but never read.

**Fix:** Implement an `AuthGuard` using `CanActivateFn`, inject `AuthService`, and protect the `/app` route tree.

```typescript
// core/guards/auth.guard.ts
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.user.pipe(
    take(1),
    map(user => !!user || router.createUrlTree(['/lobby/login']))
  );
};
```

---

### 2. Hardcoded `localhost` backend URL

**File:** `shared/services/service-config.ts`

```typescript
export default { baseUrl: "https://localhost:5001" };
```

This breaks every deployed environment. There are no Angular `environment` files (`environment.ts` / `environment.prod.ts`).

**Fix:** Use Angular's standard environment system:

```typescript
// environments/environment.prod.ts
export const environment = { baseUrl: 'https://api.yourdomain.com' };
```

---

### 3. Translation target language is hardcoded to Turkish (`"tr"`)

**File:** `chapter.component.ts` (lines 90, 170, 221)

```typescript
this.translationService.getTranslation(this.translation, this.sourceLanguage, "tr")
```

This is hardcoded in three separate places. The app is supposed to be a multi-language learning tool. This is a core feature broken by a magic string.

**Fix:** Read the user's target language from a user profile/settings service, and centralise the translation call to avoid repetition.

---

### 4. No HTTP Interceptor — Auth headers duplicated in every service

Every service method manually constructs `HttpHeaders` with `Authorization: Bearer ${this.authService.token}`. This is repeated ~10 times across 4 service files.

**Fix:** One `HttpInterceptorFn` should attach the token globally:

```typescript
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;
  if (token) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
```

---

## 🟠 High Severity

### 5. `alert()` used for all error handling

`alert(err)` / `alert(this.error)` appears in at least 8 places across components. This:
- Blocks the UI thread.
- Is inaccessible (screen readers, mobile).
- Looks unprofessional and breaks SSR (no `window` on the server).

**Fix:** Use Angular Material's `MatSnackBar` or a dedicated toast/notification service.

---

### 6. `console.log` left throughout production code

There are `console.log(response)` calls in `MainScreenComponent`, `ReadingComponent`, `ChapterComponent`, `LoginComponent`, `AuthService`, and others. This leaks user data (email, JWT responses, article content) into the browser console.

**Fix:** Remove all debug logs. If logging is needed, use a proper logging service that is a no-op in production.

---

### 7. `settings.component.ts` is an empty stub

`SettingsComponent` has no functionality whatsoever, yet it is routable and appears in the navbar. The user can navigate to `/app/settings` and see a blank screen.

**Fix:** Either implement the minimum viable settings (e.g., change target language) or hide the route/nav link until it is ready.

---

### 8. No loading state coordination — multiple parallel requests update `loading` incorrectly

**File:** `main-screen.component.ts`

```typescript
ngOnInit() {
  this.loading = true;
  this.articleService.getArticles().subscribe({ ..., next: () => { this.loading = false; } });
  this.articleService.getImportedArticles().subscribe({ ..., next: () => { this.loading = false; } });
}
```

Two parallel requests both set `loading = false` on completion. The first one to finish hides the spinner even if the second is still in flight. A `forkJoin` would be the correct approach.

---

### 9. `getRandomElement` throws a Turkish error message

**File:** `words.component.ts`

```typescript
if(words.length === 0) throw new Error("Dizi boş.");
```

A localisation inconsistency—the rest of the UI is in English. More importantly, throwing an uncaught error crashes the component.

---

## 🟡 Medium Severity

### 10. `any` type used extensively

Multiple components use `any[]`, `any`, or untyped parameters throughout:

- `words: any[]` in `WordsComponent`
- `currentChapter: any` in `ReadingComponent`
- `chapterData: any` in `ChapterComponent`
- `uname: any` in `AppComponent` and `InAppComponent`

This defeats the purpose of TypeScript and makes refactoring dangerous.

**Fix:** Replace with proper interfaces from `shared/models/`.

---

### 11. `InAppComponent.isAuthenticated` is declared but never used

```typescript
export class InAppComponent {
  isAuthenticated: boolean = false;  // dead code
}
```

This suggests the auth-guard work was started but abandoned in components rather than implemented correctly at the router level.

---

### 12. `AppComponent.wrapWordsInSpan()` is dead code

A utility method that wraps words in `<span>` tags is defined in `AppComponent` but is never called anywhere in the codebase.

---

### 13. Commented-out code left in `AuthService`

A `loadStyle()` method (~22 lines) is commented out in `auth.service.ts`. Dead code should be removed; version control history preserves it if needed.

---

### 14. `signup()` method logs `user` object to console

```typescript
// auth.service.ts line 112
console.log(user); // logs { email, password, languageCode, userName }
```

Passwords are logged to the browser console during signup. This is a security concern.

---

### 15. `ResetPassword` uses GET with email in URL path

```typescript
return this.http.get<any>(request.url + "/" + email, ...)
```

Sending sensitive data (email) via GET appends it to the URL, which is logged in server access logs, browser history, and proxy logs. A POST body is more appropriate.

---

### 16. OS detection logic duplicated and fragile

`ChapterComponent.getOS()` contains a large if/else block using deprecated `navigator.platform`. This is a known unreliable API and should use a library (e.g., `ua-parser-js`) or Angular's `Platform` service from CDK.

---

## 🟢 Lower Priority / Architecture

### 17. `core/` folder is completely empty

The project has a `core/` folder (standard Angular convention for guards, interceptors, app-wide services) but it contains nothing. Guards and interceptors mentioned above should live here.

---

### 18. No state management

The app currently holds all state in individual component properties. As features grow (user preferences, reading progress, word familiarity levels), this will become unmanageable. Consider NgRx, Akita, or even a simple set of Angular Signals (available since Angular 16).

---

### 19. No lazy loading

All routes are eagerly imported in `app.routes.ts`. For a mobile-first app, lazy loading feature areas (`loadComponent` / `loadChildren`) would significantly improve initial load time.

---

### 20. Only 3 unit test files exist, none with real test cases

`app.component.spec.ts`, `in-app.component.spec.ts`, and others are present but contain only auto-generated boilerplate (`it('should create', ...)`). There is zero test coverage for services, auth logic, or the critical `ChapterComponent`.

---

### 21. SSR compatibility risk

`ChapterComponent` and `TranslateDialogComponent` use browser-only APIs (`window.speechSynthesis`, `document.addEventListener`, `window.getSelection`) without `isPlatformBrowser` guards. These will throw errors during SSR.

---

## Summary Table

| # | Issue | Severity | Effort to Fix |
|---|---|---|---|
| 1 | No auth route guards | 🔴 Critical | Low |
| 2 | Hardcoded localhost URL | 🔴 Critical | Low |
| 3 | Target language hardcoded to "tr" | 🔴 Critical | Medium |
| 4 | No HTTP interceptor (auth headers repeated) | 🔴 Critical | Low |
| 5 | `alert()` for error handling | 🟠 High | Medium |
| 6 | `console.log` in production | 🟠 High | Low |
| 7 | Settings page is empty | 🟠 High | High |
| 8 | Parallel request `loading` race condition | 🟠 High | Low |
| 9 | Turkish error message + uncaught throw | 🟠 High | Low |
| 10 | Excessive `any` typing | 🟡 Medium | Medium |
| 11 | Dead `isAuthenticated` in `InAppComponent` | 🟡 Medium | Low |
| 12 | Dead `wrapWordsInSpan()` in `AppComponent` | 🟡 Medium | Low |
| 13 | Commented-out code | 🟡 Medium | Low |
| 14 | Password logged to console on signup | 🟡 Medium | Low |
| 15 | Email sent via GET URL | 🟡 Medium | Low |
| 16 | Fragile OS detection | 🟡 Medium | Low |
| 17 | Empty `core/` folder | 🟢 Low | Medium |
| 18 | No state management | 🟢 Low | High |
| 19 | No lazy loading | 🟢 Low | Low |
| 20 | No real unit tests | 🟢 Low | High |
| 21 | SSR browser API guards missing | 🟢 Low | Low |

---

## What's Done Well

- ✅ Angular 17 standalone components — modern, correct pattern for new projects.
- ✅ Reactive Forms used for login/signup instead of template-driven.
- ✅ `BehaviorSubject` for auth state — correct RxJS pattern.
- ✅ Clean folder separation between `onboarding` and `in-app` areas.
- ✅ `ngOnDestroy` in `ChapterComponent` properly removes event listeners and cancels speech synthesis.
- ✅ ePub import and text-to-speech are genuinely useful features implemented end-to-end.
- ✅ Android text-selection flow is handled separately from desktop click flow — shows cross-platform awareness.

