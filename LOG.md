# ArchiText Project Log

- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- **Date:** 2026-12-28
- **Branch:** `main`

---

## Summary of Audit Findings

### Server Security Vulnerabilities & Bugs
1. **CORS wildcard (`server/main.js`)** — `origin.endsWith(".vercel.app")` allowed any Vercel deployment to send credentialed cross-origin requests.
2. **Misconfigured general rate limiter (`server/main.js`)** — `app.use("/api/", apiLimiter)` matched zero routes because API routes are mounted at root (`/login`, `/register`, `/project`, `/messages`, `/user`, `/ai-chat`).
3. **Unauthenticated/cross-user OTP abuse & broken settings password reset (`server/routes/user.js`)** — `/user/send-otp` and `/user/reset-password` accepted `req.body.email` while `req.user` only contained `_id` (no `email`), breaking the settings page reset flow and allowing any authenticated user to trigger/brute-force OTPs for other users without `authLimiter`.
4. **Missing registration validation (`server/routes/auth/Register.js`)** — `validateRegister` and `handleValidationErrors` were imported but never applied.
5. **Sensitive data exposure (`server/routes/auth/login.js`, `server/routes/auth/Register.js`)** — full Mongoose user documents (including `password` hash, `resetOtp`, `resetOtpExpiry`) were returned in API responses.
6. **Weak OTP generation & storage (`server/Controllers/Auth.js`, `server/Controllers/User.js`)** — used `Math.random()` instead of `crypto.randomInt`, stored plaintext OTPs, and compared with `!==` instead of hashed timing-safe comparison.
7. **HTML injection in welcome email (`server/Controllers/Auth.js`)** — interpolated raw user `name` directly into HTML email markup.
8. **Missing input validation (`server/routes/auth/*`, `server/routes/user.js`, `server/routes/aiResponse.js`, `server/routes/projects.js`)** — missing type/format checks on `email`, `otp`, `name`, `newPassword`, `userMsg`, and unbounded/negative pagination (`page`, `limit`).
9. **Ownership middleware crashes (`server/middleware/checkOwnership.js`)** — missing `mongoose.isValidObjectId` check (caused 500 CastError) and unsafe `req.body.projectId` access on bodyless requests.
10. **Rate limit `keyGenerator` bug (`server/middleware/rateLimit.js`)** — returning `undefined` triggers IPv6/key validation warnings in `express-rate-limit` v8.
11. **Unguarded `JSON.parse` (`server/services/groq.js`, `server/routes/aiResponse.js`)** — malformed AI JSON responses caused unhandled 500 errors.
12. **Password regex flaw (`server/middleware/validation.js`)** — trailing `[A-Za-z\d@$!%*?&]` rejected valid passwords starting with other special characters.
13. **Server startup in test env (`server/main.js`, `server/__tests__/setup.js`)** — importing `main.js` triggered `connectDB()` and `app.listen()`; test teardown failed if `MongoMemoryServer` failed to start.
14. **Dockerfile runs as root (`server/Dockerfile`)** — container process ran as root instead of `node`.
15. **Hardcoded SMTP placeholders (`server/Controllers/Auth.js`, `server/Controllers/User.js`)** — fell back to `"your-email@gmail.com"` / `"your-app-password"`.

### Client Errors, Lint Issues & Bugs
1. **ESLint errors (`ThemeButton.jsx`, `ThemeDropDown.jsx`, `settings/profile/page.js`)** — 3 `react-hooks/set-state-in-effect` errors.
2. **ESLint warning (`MindMap.jsx`)** — missing `useEffect` dependencies (`downloadFile`, `setDownloadFormat`).
3. **MindMap blank tree & stale fit (`MindMap.jsx`, `MindMapLabels.jsx`)** — passed `{}` to tree generator when empty, never reset `hasInitialFit` on project switch, and missed optional chaining on `model.fields` / `paths`.
4. **Chat UI issues (`Conversation.jsx`)** — `mounted` never set to `true` when no project was selected, missing project guard on submit, race condition when switching projects, single-line input instead of textarea, missing auto-scroll, missing loading state, barebones styling, and array index keys.
5. **API error handling (`client/app/api/Project.js`, `Auth.js`, `User.js`)** — missing `.catch(() => ({}))` on JSON parsing and missing `!response.ok` check in `deleteProject`.
6. **Misc bugs (`login/page.jsx`, `register/page.jsx`, `reset-password/page.jsx`, `home/page.js`)** — unused `setSession`/`ThemeButton`, raw error strings shown in toasts, unguarded `res.error`, and resize handler clobbering panel state.

### Notes
- `server/Controllers/SameUser.js` is an empty (0-byte) placeholder file.
- `client/app/login/page.jsx` intentionally sets a client cookie for Next.js `middleware.js` route guards on cross-origin deployments; consider moving auth middleware checks to a server-verified session/BFF proxy in a future hardening pass.
- Running `npm test` in `server/` requires downloading a MongoDB binary for `mongodb-memory-server` (requires network access or a pre-cached binary).

---

## Change Log

### 1. Environment Templates & Project Log
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Added `client/.env.example` with `NEXT_PUBLIC_API_URL`.
- Added `server/.env.example` documenting all server environment variables (`PORT`, `NODE_ENV`, `LOG_LEVEL`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY`, `EMAIL_USER`, `EMAIL_PASS`).
- Updated `client/.gitignore` and `server/.gitignore` with `!.env.example` so example env files are tracked by Git.
- Created `LOG.md` with conversation ID and full audit report.

### 2. Server Security Hardening & Bug Fixes
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Added `server/utils/security.js` (`generateOtp`, `hashOtp`, `verifyOtpHash`, `escapeHtml`, `sanitizeUser`, `isEmailConfigured`).
- Hardened `server/main.js`: removed permissive `.vercel.app` wildcard CORS, supported `ALLOWED_ORIGINS` env var, fixed `apiLimiter` mount paths (`/project`, `/messages`, `/user`, `/ai-chat`), skipped `connectDB()`/`app.listen()` in `NODE_ENV=test`.
- Hardened `server/middleware/auth.js`: safe optional chaining on `req.cookies?.token`.
- Hardened `server/middleware/checkOwnership.js`: validated ObjectId format, guarded optional `req.body?.projectId`, used `logger`, compared string IDs safely.
- Fixed `server/middleware/rateLimit.js`: used `ipKeyGenerator(req.ip)` for IPv6-safe fallback key generation.
- Updated `server/middleware/validation.js`: fixed password strength regex and added reusable validators (`validateEmail`, `validateResetPassword`, `validateAuthenticatedResetPassword`, `validatePasswordChange`, `validateProfileUpdate`, `validateAiChat`).
- Hardened `server/Controllers/Auth.js` & `server/Controllers/User.js`: switched to `crypto.randomInt` OTP generation, SHA-256 hashed OTP storage with `crypto.timingSafeEqual`, HTML escaping for welcome emails, `JWT_SECRET` guard, removed hardcoded SMTP fallback credentials, and added `userId`-scoped OTP/reset helpers (`sendOtpByUserId`, `resetPasswordWithOtpByUserId`) plus generic forgot-password response to avoid user enumeration.
- Hardened `server/Controllers/Project.js`: replaced raw `console.log` with `logger.warn`.
- Updated `server/routes/auth/Register.js`, `login.js`, `sendRegisterOtp.js`, `forgotPassword.js`, `resetPassword.js`: applied validation middleware and sanitized user responses with `sanitizeUser` (never exposes `password`/`resetOtp`).
- Updated `server/routes/user.js`: applied validation and `authLimiter`, removed `console.log(req.user)`, fixed `/user/send-otp` and `/user/reset-password` to always scope to `req.user._id` instead of trusting `req.body.email`.
- Updated `server/routes/aiResponse.js`: added `validateAiChat`, safe `JSON.parse` with 502 error response, validated `architecture` is a plain object, replaced `console.log` with `logger`.
- Updated `server/routes/projects.js`: clamped pagination `page >= 1` and `1 <= limit <= 100`.
- Updated `server/services/groq.js`: safe `JSON.parse` in `decideLayout` with validation/fallback to `"tree"`.
- Updated `server/Dockerfile`: switched container runtime to non-root `USER node`.
- Updated `server/__tests__/setup.js` & `auth.test.js`: safe cleanup guards, hook timeouts, hashed test OTPs, and sanitized login assertion.

### 3. Client Bug Fixes, ESLint Fixes & Hardening
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Fixed `react-hooks/set-state-in-effect` ESLint errors in `client/app/Components/ThemeButton.jsx` and `client/app/Components/ThemeDropDown.jsx` using `useSyncExternalStore`.
- Fixed `react-hooks/set-state-in-effect` ESLint error in `client/app/settings/profile/page.js` using derived state (`nameDraft`).
- Fixed `MindMap.jsx` ESLint warning (wrapped `downloadFile` in `useCallback` and updated `useEffect` deps), prevented rendering an empty tree when no architecture exists, guarded image export when there are no nodes, and reset `hasInitialFit` when switching projects.
- Added optional chaining in `client/app/Components/MindMapLabels.jsx` for `model.fields` and `paths`.
- Hardened JSON parsing and HTTP error checks in `client/app/api/Auth.js`, `client/app/api/Project.js`, and `client/app/api/User.js`.
- Removed unused imports/selectors and raw error strings from toasts in `client/app/login/page.jsx`, `client/app/register/page.jsx`, and `client/app/reset-password/page.jsx`.
- Updated `client/app/home/page.js` to guard `res?.error` and avoid clobbering panel state on same-mode window resizes.

### 4. Chat UI Redesign
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Upgraded `client/app/Components/MessageCard.jsx`: added distinct avatars, role labels, timestamps, themed user/assistant/error bubbles, markdown code/link polish (`rel="noopener noreferrer"`), copy-to-clipboard button with confirmation state, and retry action for failed prompts.
- Upgraded `client/app/ui/Conversation.jsx`:
  - Refined header with icon badge, live message count, and status subtitle.
  - Fixed no-project overlay so it always renders when `!projectId`.
  - Added loading skeleton placeholders while switching projects and race-condition guard (`activeProjectIdRef`) for stale responses.
  - Added empty state with 4 clickable starter architecture prompt suggestions.
  - Added smooth auto-scroll with floating "jump to latest" button when scrolled up.
  - Upgraded typing indicator to 3 animated dots with status label.
  - Replaced single-line input with auto-resizing `<textarea>` (`Enter` send, `Shift+Enter` newline), 4000-char limit matching server validation, character counter when nearing limit, and disabled/spinner send button.
  - Switched list keys from array index to stable message IDs.
- Added chat animations and themed scrollbar styles in `client/app/globals.css`.

### 5. Verification Results
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- **Server JS syntax checks (`node --check`):** Passed for all server `.js` files.
- **Server security utility check (`server/utils/security.js`):** Passed (`generateOtp`, `hashOtp`, `verifyOtpHash`, `escapeHtml`, `sanitizeUser`).
- **Client ESLint (`npm run lint`):** Passed with 0 errors and 0 warnings (down from 3 errors, 1 warning).
- **Client production build (`npm run build`):** Passed (`next build` compiled cleanly, TypeScript check passed, all 13 routes prerendered).
  - *Note:* Next.js 16 warns that `client/middleware.js` convention is deprecated in favor of `proxy.js`.
- **Server Jest tests (`npm test`):** Not executed to completion in the offline sandbox because `mongodb-memory-server` attempted to download a MongoDB binary; `server/__tests__/setup.js` and `auth.test.js` were updated for safe teardown and hashed OTPs.

### Commits Produced in This Session
1. `8b7d767` — `chore: add .env.example files and project audit log`
2. `a7f02a7` — `fix(server): harden auth, CORS, OTP, rate limiting, and validation`
3. `0fb4bcf` — `fix(client): resolve lint errors, MindMap edge cases, and API error handling`
4. `9eeef5a` — `feat(chat-ui): redesign conversation panel and message cards`

### 6. Fix Login Redirect Issue
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Fixed `client/app/login/page.jsx`:
  - Replaced `NODE_ENV`-based `SameSite=None; Secure` client cookie flags with `SameSite=Lax` (and `; Secure` only when `window.location.protocol === "https:"`) so the frontend middleware cookie is never silently rejected on HTTP (`localhost`).
  - Switched post-login navigation from soft `router.push("/home")` to `window.location.replace("/home")` so Next.js middleware always receives the fresh `Cookie` header without replaying a cached redirect.
  - Kept the loading spinner active while redirecting and displayed `res.error` fallback on login failure.
- Updated `client/app/api/Auth.js` to clear the cookie with matching `SameSite=Lax` / `Secure` attributes on logout.
- Updated `client/middleware.js` to check `req.cookies.get("token")?.value` so empty token cookies are not treated as authenticated.
- Updated `server/routes/auth/login.js` and `server/routes/auth/logout.js` to set `SameSite=None; Secure` only when `NODE_ENV === "production"` **and** the request is over HTTPS (`req.secure` or `x-forwarded-proto === "https"`).

### 7. Update Documentation (All READMEs)
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Updated root `README.md` with `.env.example` setup, new env vars (`ALLOWED_ORIGINS`, `LOG_LEVEL`), upgraded chat UI details, security hardening summary, and current tech/project structure.
- Rewrote `client/README.md` to accurately reflect the current Next.js 16 / React 19 / Express backend architecture, upgraded chat UI features, themes, scripts, and authentication cookie/redirect flow.
- Rewrote `server/README.md` to accurately reflect Express 5, MongoDB/Mongoose 9, `llama-3.3-70b-versatile`, full env var table, complete endpoint reference with rate limits, testing notes, and security controls.

### 8. Add Workspace Screenshot to READMEs
- **Conversation ID:** `4bced851-f8a2-4bb0-894e-08261f00ba1b`
- Embedded `client/public/screenshots/hero.png` in root `README.md` (new Preview section) and `client/README.md` (using relative path `public/screenshots/hero.png`).
