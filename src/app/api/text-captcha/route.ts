import { NextResponse } from "next/server";
import { createTextCaptcha, verifyTextCaptcha } from "@/lib/text-captcha";

export const dynamic = "force-dynamic";

/**
 * Issue a fresh text CAPTCHA (signed token + rendered SVG).
 *
 * `?length=` optionally requests 4–8 characters; it is clamped server-side.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw = Number(url.searchParams.get("length"));
  const length = Number.isFinite(raw) ? raw : 6;

  const challenge = createTextCaptcha(length);

  return NextResponse.json(challenge, {
    headers: {
      // The challenge must never be cached: every request gets a fresh code.
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

/** Verify an answer for a previously issued token. */
export async function POST(request: Request) {
  let body: { token?: unknown; answer?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "malformed" }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  const answer = typeof body.answer === "string" ? body.answer : "";
  if (!token) return NextResponse.json({ ok: false, reason: "malformed" }, { status: 400 });

  const result = verifyTextCaptcha(token, answer);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
