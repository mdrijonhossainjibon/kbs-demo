import { listCategories, listImages, CATEGORY_LABELS, DISTRACTOR_ONLY } from "@/lib/dataset";

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface RoundTile {
  index: number; // 1..9
  cat: string;
  label: string;
  url: string; // /api/kbs/img/<cat>/<file>
  isTarget: boolean;
}

export interface Round {
  targetLabel: string;
  targetCat: string;
  targetCount: number;
  tiles: RoundTile[];
  gridImage: string | null; // composed single-image data URL server-side
}

// Build a single (server-rendered) count: pick a target category (not distractor-only),
// place 2..4 target tiles, fill the rest with random other categories.
export function buildRound(): Round {
  const cats = listCategories();
  const targetable = cats.filter((c) => c.targetable && c.count > 0);
  const targetCatObj = pick(targetable);
  const targetCat = targetCatObj.key;
  const targetLabel = CATEGORY_LABELS[targetCat] || targetCat;
  const targetCount = 2 + Math.floor(Math.random() * 3); // 2..4

  const targetPool = listImages(targetCat);
  const allCats = cats.filter((c) => c.count > 0);
  const distractorCats = allCats.filter((c) => c.key !== targetCat);

  const tiles: RoundTile[] = [];
  for (let i = 0; i < 9; i++) {
    const isTarget = i < targetCount;
    let cat: string;
    if (isTarget) {
      cat = targetCat;
    } else {
      // Prefer a distractor-only category when possible; else any other category.
      const dOnly = distractorCats.filter((c) => DISTRACTOR_ONLY.has(c.key));
      cat = (dOnly.length ? pick(dOnly) : pick(distractorCats)).key;
    }
    const pool = isTarget
      ? targetPool
      : listImages(cat);
    const file = pick(pool);
    tiles.push({
      index: i + 1,
      cat,
      label: CATEGORY_LABELS[cat] || cat,
      url: `/api/kbs/img/${encodeURIComponent(cat)}/${encodeURIComponent(file)}`,
      isTarget,
    });
  }

  return {
    targetLabel,
    targetCat,
    targetCount,
    tiles: shuffle(tiles),
    gridImage: null,
  };
}