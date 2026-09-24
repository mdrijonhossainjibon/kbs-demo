import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GeeTest v3 challenge registration.
 *
 * v3 (unlike v4) cannot initialise from a static id alone: the widget needs a
 * fresh `challenge` minted by the GeeTest register API together with the `gt`.
 * Doing that call here — instead of in the browser — keeps a single origin for
 * the request and lets us sign the call properly when an own account is used.
 *
 *   own account : https://api.geetest.com/register.php?gt=<gt>&new_captcha=1
 *   demo        : https://www.geetest.com/demo/gt/register-<type>?t=<ts>
 *
 * The demo endpoints each map to a DIFFERENT challenge form — this is how v3
 * picks slide vs click vs voice. They return a full `{ gt, challenge,
 * new_captcha }` payload and are CORS-open, so they back the gallery when
 * `NEXT_PUBLIC_GEETEST_V3_GT` is unset — the same "public demo credentials"
 * fallback the other providers use.
 */

const V3_GT = process.env.NEXT_PUBLIC_GEETEST_V3_GT ?? "";

/** v3 challenge forms, each backed by its own public demo endpoint. */
export type GeetestV3Challenge = "slide" | "click" | "voice" | "icon" | "fullpage";

const DEMO_REGISTER: Record<GeetestV3Challenge, string> = {
  slide: "https://www.geetest.com/demo/gt/register-slide",
  click: "https://www.geetest.com/demo/gt/register-click",
  voice: "https://www.geetest.com/demo/gt/register-voice",
  icon: "https://www.geetest.com/demo/gt/register-icon",
  fullpage: "https://www.geetest.com/demo/gt/register-fullpage",
};

interface RegisterPayload {
  gt: string;
  challenge: string;
  new_captcha: boolean;
  offline?: boolean;
  demo?: boolean;
}

function normalizeType(value: string | null): GeetestV3Challenge {
  switch (value) {
    case "click":
    case "voice":
    case "icon":
    case "fullpage":
      return value;
    default:
      return "slide";
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const type = normalizeType(url.searchParams.get("type"));

  try {
    const payload = V3_GT ? await registerOwn(V3_GT) : await registerDemo(type);
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ error: "register_failed" }, { status: 502 });
  }
}

/** Register with our own gt (returns the bare challenge string). */
async function registerOwn(gt: string): Promise<RegisterPayload> {
  const url = `https://api.geetest.com/register.php?gt=${encodeURIComponent(gt)}&new_captcha=1`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("register_failed");
  const challenge = (await res.text()).trim();
  if (!challenge) throw new Error("empty_challenge");
  return { gt, challenge, new_captcha: true, offline: false };
}

/** Register against GeeTest's public demo endpoint for the requested form. */
async function registerDemo(type: GeetestV3Challenge): Promise<RegisterPayload> {
  const base = DEMO_REGISTER[type];
  let lastError: unknown = null;

  // These public endpoints are flaky (they throttle and occasionally 404), so a
  // short bounded retry avoids surfacing a transient failure to the panel.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const url = `${base}${base.includes("?") ? "&" : "?"}t=${Date.now()}`;
      const res = await fetch(url, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        // Bound each attempt so a throttled endpoint cannot stall the panel.
        signal: AbortSignal.timeout(6000),
      });
      const text = (await res.text()).trim();
      if (!res.ok || !text) throw new Error(`register_${res.status}`);

      if (!text.startsWith("{")) throw new Error("malformed_register");
      const data = JSON.parse(text) as Partial<RegisterPayload>;
      if (!data?.gt || !data?.challenge) throw new Error("malformed_register");
      return {
        gt: data.gt,
        challenge: data.challenge,
        new_captcha: data.new_captcha ?? true,
        offline: false,
        demo: true,
      };
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }

  throw lastError ?? new Error("register_failed");
}
