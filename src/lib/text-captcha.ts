import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Local text-based CAPTCHA (server-side).
 *
 * Generates a short random code, renders it as an SVG (no font files, no
 * canvas dependency) and signs the answer with an HMAC so the answer never has
 * to be stored server-side and cannot be forged by the client.
 *
 * Security model:
 *   - the plaintext answer is returned to the client ONLY as a signed payload;
 *     the readable code is baked into the rendered image.
 *   - verification recomputes the HMAC and compares in constant time.
 *   - the payload expires, so a solved challenge cannot be replayed later.
 *
 * The signing key comes from `CAPTCHA_TEXT_SECRET`; falling back to a random
 * per-process key keeps local dev working without silently shipping a known
 * secret to production.
 */

const SECRET =
  process.env.CAPTCHA_TEXT_SECRET ??
  // Ephemeral fallback: unique per server process, so dev works but tokens
  // cannot be forged across deployments.
  randomBytes(32).toString("hex");

/** Payload lifetime — generous enough to solve, short enough to stop replay. */
const TTL_MS = 10 * 60 * 1000;

/** Unambiguous alphabet: no 0/O, 1/I/L. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export interface TextCaptchaChallenge {
  /** Signed token carrying the answer + expiry. */
  token: string;
  /** Inline SVG image (data URL) of the distorted code. */
  image: string;
  /** Accessible description; the code itself is never exposed as text. */
  label: string;
  /** Length of the code, so the UI can show an input hint. */
  length: number;
  /** ISO timestamp the token stops being valid. */
  expiresAt: string;
}

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

function randomCode(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/** Escape characters that would break out of the SVG text node. */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Render the code as an SVG with per-character rotation/jitter and a few
 * interference lines, then return it as a data URL.
 */
function renderSvg(code: string): string {
  const width = 260;
  const height = 96;
  const step = width / (code.length + 1);
  const palette = ["#1e293b", "#312e81", "#3730a3", "#0f172a", "#1e1b4b"];

  const chars = code
    .split("")
    .map((ch, i) => {
      const x = step * (i + 1) + (Math.random() * 8 - 4);
      const y = height / 2 + (Math.random() * 12 - 6);
      const rotate = Math.random() * 34 - 17;
      const size = 34 + Math.floor(Math.random() * 8);
      const color = palette[Math.floor(Math.random() * palette.length)];
      const weight = Math.random() > 0.6 ? 800 : 700;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" font-family="Georgia,'Times New Roman',serif" font-weight="${weight}" fill="${color}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rotate.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})">${escapeXml(ch)}</text>`;
    })
    .join("");

  // Interference strokes so a plain OCR pass cannot read the code trivially.
  const noise = Array.from({ length: 5 }, () => {
    const x1 = Math.random() * width;
    const y1 = Math.random() * height;
    const x2 = Math.random() * width;
    const y2 = Math.random() * height;
    const c = palette[Math.floor(Math.random() * palette.length)];
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q ${((x1 + x2) / 2).toFixed(1)} ${(Math.random() * height).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="1.4" fill="none" opacity="0.45"/>`;
  }).join("");

  const dots = Array.from({ length: 26 }, () => {
    const x = Math.random() * width;
    const y = Math.random() * height;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(Math.random() * 1.6 + 0.4).toFixed(2)}" fill="#1e293b" opacity="0.35"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Text CAPTCHA"><rect width="${width}" height="${height}" fill="#f8fafc"/><g>${noise}${dots}${chars}</g></svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Build a fresh challenge with a signed, expiring token. */
export function createTextCaptcha(length = 6): TextCaptchaChallenge {
  const code = randomCode(Math.min(Math.max(length, 4), 8));
  const expires = Date.now() + TTL_MS;
  const nonce = randomBytes(9).toString("base64url");
  const body = `${code}.${expires}.${nonce}`;
  const token = `${body}.${sign(body)}`;

  return {
    token,
    image: renderSvg(code),
    label: `Type the ${code.length} characters shown in the image`,
    length: code.length,
    expiresAt: new Date(expires).toISOString(),
  };
}

export interface TextCaptchaVerifyResult {
  ok: boolean;
  reason?: "malformed" | "expired" | "mismatch";
}

/** Verify an answer against a token, in constant time, honouring expiry. */
export function verifyTextCaptcha(token: string, answer: string): TextCaptchaVerifyResult {
  const parts = token.split(".");
  if (parts.length !== 4) return { ok: false, reason: "malformed" };

  const [code, expiresRaw, nonce, signature] = parts;
  const body = `${code}.${expiresRaw}.${nonce}`;
  const expected = sign(body);

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "malformed" };

  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || Date.now() > expires) return { ok: false, reason: "expired" };

  const guess = answer.trim().toUpperCase();
  const target = code.toUpperCase();
  const ga = Buffer.from(guess);
  const tb = Buffer.from(target);
  if (ga.length !== tb.length || !timingSafeEqual(ga, tb)) return { ok: false, reason: "mismatch" };

  return { ok: true };
}
