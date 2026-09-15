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
  recaptcha, awswaf, geetest, arkose) exposing `*_CONFIGURED`, a script loader
  and a `waitFor*`.
- Real widget panels live in `src/components/captcha/panels.tsx`
  (`RecaptchaPanel`, `HcaptchaPanel`, `TurnstilePanel`, `AwsWafPanel`,
  `GeetestPanel`, `ArkosePanel`, `TextCaptchaPanel`) and are shared by `/work`
  and `/demo`. Never duplicate a panel — add it there.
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

## Demo-mode fallbacks

Providers without a real configured key still render, labelled as a demo:

| Provider | Fallback | UI label |
|---|---|---|
| hCaptcha | official integration-test sitekey | "DEMO" badge in panel |
| GeeTest | official public demo captcha id | "Demo key" in `/demo` menu |
| Arkose | SDK keyless mode, key pasteable at runtime | "KEYLESS" badge in panel |

`HCAPTCHA_USING_DEMO_KEY`, `GEETEST_CAPTCHA_ID.length === 0` and
`!ARKOSE_KEY_CONFIGURED` in `src/lib/demo-data.ts` drive the menu badges.
