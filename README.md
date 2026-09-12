# Kolotibablo-Style Captcha Earning — Next.js Full-Stack Clone

A faithful light-theme clone of a captcha-earning site (kolotibablo.com style) built with
Next.js 15 App Router. Real captcha tile images stream **from the backend** (a ~220 MB local
dataset of 5035 KB-S tiles). The DOM structures replicate exactly what the CaptchaMaster
extension content scripts target, so this works as a training/testing ground.

## Flow

1. **`/`** — Landing page (kolotibablo-style marketing)
2. **`/login`** — Worker sign-in (username + password)
3. **`/login/captcha?user=...`** — KB Login captcha gate appears **after** sign-in.
   Uses real tiles from the dataset, `.oldsolver` + `img` grid structure (kbs.login/a.html style).
4. **`/work?user=...&logged=1`** — Main earning area:
   - Primary task: **KB-S Square Net** (`a.html` style — `.comment-row`, `.oldsolver`,
     `.row-solver`, `.recaptcha-square`, `.btn-submit`) with real backend tile images.
   - Every few solves a **random interleaved challenge** appears:
     - **Google reCAPTCHA** (checkbox → image tile challenge)
     - **hCaptcha** (checkbox → cat tile challenge)
     - **Cloudflare Turnstile** (verification widget)
   - Balance / accuracy / streak scoreboard + session log (kolotibablo `score-silver` / `score-gold` chips).

## Backend (real images)

Dataset copied to `data/kbs/` (airplan, bicycle, boat, bus, motorcycle, mountain,
seaplane, train, truck, room, others).

- `GET /api/kbs/categories` — category metadata
- `GET /api/kbs/round` — random 9-tile round, server-side ground truth
- `GET /api/kbs/img/:cat/:file` — streams the actual PNG/JPEG file (path-traversal protected)

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build + type-check + lint
npm run start
```

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + Open Sans (kolotibablo visual language)
- Server API routes (no external DB needed)
