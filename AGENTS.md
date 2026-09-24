# AGENTS.md

## Build / verify rules

- **Do NOT run `npm run build`.** Use `npx tsc --noEmit` for type checking. The
  user explicitly requested build be skipped.
- `npm run lint` is interactive (no ESLint config committed) — do not run it,
  it blocks on a prompt.
- Verify changes with the dev server (`npm run dev`, port **3000**).

## Dev server

- Before starting, kill anything already listening on port 3000:
  `Get-NetTCPConnection -LocalPort 3000 -State Listen` → `Stop-Process -Id <pid> -Force`
- Start with `npm run dev`, verify routes respond `200`, then stop it.

## Environment

- Real captcha keys live in `.env.local` (gitignored, never commit).
- `NEXT_PUBLIC_*` keys are inlined into client bundles (expected).
- Secrets (`RECAPTCHA_SECRET`, `HCAPTCHA_SECRET`, `TURNSTILE_SECRET`) must NEVER
  be prefixed `NEXT_PUBLIC_` — verify they are absent from `.next/static`.

## Captcha widget conventions

- Each provider has a loader in `src/lib/<provider>.ts` (turnstile, hcaptcha,
  recaptcha, awswaf, geetest, arkose, recaptcha-enterprise) exposing
  `*_CONFIGURED`, a script loader and a `waitFor*`.
- Real widget panels live in `src/components/captcha/panels.tsx`
  (`RecaptchaPanel`, `RecaptchaEnterprisePanel`, `HcaptchaPanel`,
  `TurnstilePanel`, `AwsWafPanel`, `GeetestPanel`, `ArkosePanel`,
  `TextCaptchaPanel`) and are shared by `/work` and `/demo`. Never duplicate a
  panel — add it there.
- Both reCAPTCHA flavours share ONE `window.grecaptcha` typing in
  `src/lib/grecaptcha-types.ts`; never re-declare it in a loader.
- Panels on `/work` are keyed by `taskSeq` so consecutive same-kind challenges
  remount cleanly.
- The text CAPTCHA is local and server-verified: `/api/text-captcha` issues a
  signed token and the answer is checked only in `src/lib/text-captcha.ts`.
- When no provider is configured the scheduler shows the `setup` state — it must
  never fall back to looping the image captcha.
- The demo gallery is `/demo` (deep link `/demo?demo=<id>`); its provider catalog
  and `configured`/`demoKey` flags live in `src/lib/demo-data.ts`.

## Vendor quirks (verified against shipped SDKs)

- AWS WAF `AwsWafCaptcha` exposes ONLY `renderCaptcha` — there is no
  `hideCaptcha`/`getCaptchaType`. Clean up with `clearAwsWafCaptcha`.
- Arkose `api.js` publishes no stable global (name is build-hashed); it hands its
  API object to the script's `data-callback`, so `loadArkose(key)` owns that
  handshake. The key also lives in the script PATH (`/v2/<key>/api.js`) — the
  keyed bundle differs from the keyless one. `onCompleted` receives an OBJECT
  (`response.token`), not a bare token string.
- Arkose keys are domain-locked, so `ArkosePanel` accepts a key at runtime; with
  no key it loads the keyless bundle like `demo.arkoselabs.com`.
- GeeTest v4 uses `initGeetest4({ captchaId }, cb)`; `captchaId` falls back to
  GeeTest's public demo id when `NEXT_PUBLIC_GEETEST_CAPTCHA_ID` is unset.
- hCaptcha falls back to the OFFICIAL integration-test sitekey
  (`10000000-ffff-ffff-ffff-000000000001`) when no key is set. It never
  challenges and provides no protection — demo only, never production.
- reCAPTCHA QR challenges are a Fraud Defense (Preview) feature: a **Universal
  key** on Google's QR allowlist plus a server-side `challenge_rule_groups`
  policy. No client API can force a QR challenge — the SDK only toggles
  `recaptchaJavascriptChallengeQrCodeVisible`/`...Hidden` when the backend chose
  it, so `RecaptchaEnterprisePanel` detects rather than forces it.
- Policy Engine (and therefore Universal keys / policy-based challenges) is
  **Premium-tier only**: a project without billing is auto-assigned to
  Essentials, where the console shows "Your site protection is limited…" and QR
  challenges can never trigger. The first 10,000 assessments/month stay free
  once billing is enabled.

## Demo-mode fallbacks

Providers without a real configured key still render, labelled as a demo:

| Provider | Fallback | UI label |
|---|---|---|
| hCaptcha | official integration-test sitekey | "DEMO" badge in panel |
| GeeTest | official public demo captcha id | "Demo key" in `/demo` menu |
| Arkose | SDK keyless mode, key pasteable at runtime | "KEYLESS" badge in panel |
| reCAPTCHA QR | classic v2 sitekey renders the widget | "Demo key" + a note that QR needs a Universal key |

`HCAPTCHA_USING_DEMO_KEY`, `GEETEST_CAPTCHA_ID.length === 0`,
`!ARKOSE_KEY_CONFIGURED` and `!RECAPTCHA_ENTERPRISE_CONFIGURED` in
`src/lib/demo-data.ts` drive the menu badges.
