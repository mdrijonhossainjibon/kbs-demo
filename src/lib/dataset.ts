import { readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

// Dataset folders (real KB-S tile categories).
export const CATEGORY_LABELS: Record<string, string> = {
  airplane: "airplane",
  bicycle: "bicycle",
  boat: "boat",
  bus: "bus",
  motorcycle: "motorcycle",
  mountain: "mountain",
  rooms: "rooms",
  seaplane: "seaplane",
  train: "train",
  truck: "truck",
};

// Categories excluded as question *targets* but usable as distractors.
export const DISTRACTOR_ONLY = new Set(["rooms", "others", "mountain"]);

export const DATASET_ROOT = join(process.cwd(), "data", "kbs");

const IMG = [".png", ".jpg", ".jpeg", ".gif", ".webp"];

function isDir(p: string) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

export function listCategories(): Array<{ key: string; label: string; count: number; targetable: boolean }> {
  const out: Array<{ key: string; label: string; count: number; targetable: boolean }> = [];
  if (!isDir(DATASET_ROOT)) return out;
  const dirs = readdirSync(DATASET_ROOT)
    .filter((n) => isDir(join(DATASET_ROOT, n)))
    .sort();
  for (const dir of dirs) {
    const low = dir.toLowerCase();
    if (["__macosx", "test", "validation"].includes(low)) continue;
    const files = listImages(dir);
    const key = dir; // folder name IS the category key
    out.push({
      key,
      label: CATEGORY_LABELS[key] || key,
      count: files.length,
      targetable: files.length > 0 && !DISTRACTOR_ONLY.has(key),
    });
  }
  return out;
}

export function listImages(category: string): string[] {
  const dir = join(DATASET_ROOT, category);
  if (!isDir(dir)) return [];
  try {
    return readdirSync(dir)
      .filter((f) => IMG.includes(extname(f).toLowerCase()))
      .sort();
  } catch {
    return [];
  }
}

export function resolveImagePath(category: string, file: string): string | null {
  // Prevent path traversal
  const cleanFile = file.split(/[/\\]/).pop() || "";
  const cleanCat = category.split(/[/\\]/).pop() || "";
  if (!cleanCat || !cleanFile) return null;
  const candidate = join(DATASET_ROOT, cleanCat, cleanFile);
  if (!candidate.startsWith(DATASET_ROOT)) return null;
  const allowed = IMG.includes(extname(cleanFile).toLowerCase());
  if (!allowed) return null;
  return candidate;
}
