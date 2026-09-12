import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { resolveImagePath } from "@/lib/dataset";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ cat: string; file: string }> },
) {
  const { cat, file } = await params;
  const decodedCat = decodeURIComponent(cat);
  const decodedFile = decodeURIComponent(file);
  const path = resolveImagePath(decodedCat, decodedFile);
  if (!path) return new NextResponse("Not found", { status: 404 });

  try {
    const buf = await readFile(path);
    const ext = decodedFile.split(".").pop()?.toLowerCase() || "png";
    const mime =
      ext === "jpg" || ext === "jpeg"
        ? "image/jpeg"
        : ext === "gif"
          ? "image/gif"
          : ext === "webp"
            ? "image/webp"
            : "image/png";
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
