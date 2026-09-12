import { NextResponse } from "next/server";
import { listCategories, listImages, CATEGORY_LABELS } from "@/lib/dataset";

export const dynamic = "force-dynamic";

export async function GET() {
  const cats = listCategories();
  return NextResponse.json({ categories: cats, labels: CATEGORY_LABELS });
}
