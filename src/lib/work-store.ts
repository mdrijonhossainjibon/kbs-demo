/**
 * localStorage persistence for the work session.
 *
 * Stats (balance / total / correct / wrong / v3Score), the session log and the
 * worker's preferences are stored under a single versioned key so a page reload
 * resumes where the worker left off. Everything is guarded for SSR + private
 * mode (where `localStorage` may throw).
 */

const STORAGE_KEY = "captask.work.v1";

export interface WorkStats {
  balance: number;
  total: number;
  correct: number;
  wrong: number;
  v3Score: string;
}

export interface WorkSettings {
  /** persist stats + log across reloads */
  saveProgress: boolean;
  /** keep the session log in localStorage too */
  keepLog: boolean;
}

export interface WorkLogLine {
  t: string;
  m: string;
  k: "info" | "ok" | "err" | "warn";
}

export interface WorkStore {
  stats: WorkStats;
  settings: WorkSettings;
  log: WorkLogLine[];
  user: string;
  updatedAt: number;
}

export const DEFAULT_SETTINGS: WorkSettings = {
  saveProgress: true,
  keepLog: true,
};

export const DEFAULT_STATS: WorkStats = {
  balance: 0,
  total: 0,
  correct: 0,
  wrong: 0,
  v3Score: "-.-",
};

function canStore(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const probe = "__captask_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Read the whole store. Returns null when nothing is saved or storage fails. */
export function readStore(): WorkStore | null {
  if (!canStore()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkStore>;
    return {
      stats: { ...DEFAULT_STATS, ...(parsed.stats ?? {}) },
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      log: Array.isArray(parsed.log) ? parsed.log.slice(-80) : [],
      user: typeof parsed.user === "string" ? parsed.user : "",
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

/** Write the whole store. Silently no-ops when storage is unavailable. */
export function writeStore(value: WorkStore): void {
  if (!canStore()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value, updatedAt: Date.now() }));
  } catch {
    /* quota / private mode — ignore */
  }
}

/** Remove everything this app persisted. */
export function clearStore(): void {
  if (!canStore()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Save just the session snapshot (stats + log + settings). Helper so callers do
 * not have to build the whole object.
 */
export function saveSession(params: {
  stats: WorkStats;
  settings: WorkSettings;
  log: WorkLogLine[];
  user: string;
}): void {
  if (!params.settings.saveProgress) return;
  writeStore({
    stats: params.stats,
    settings: params.settings,
    log: params.settings.keepLog ? params.log : [],
    user: params.user,
    updatedAt: Date.now(),
  });
}
