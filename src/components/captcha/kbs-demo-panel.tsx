"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, ShieldCheck, Zap } from "lucide-react";
import { composeGrid } from "@/lib/compose-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface RoundTile {
  index: number;
  cat: string;
  label: string;
  url: string;
  isTarget: boolean;
}
interface Round {
  targetLabel: string;
  targetCat: string;
  targetCount: number;
  tiles: RoundTile[];
  gridDataUrl: string;
}

export interface KbsDemoOutcome {
  ok: boolean;
  selected: number;
  expected: number[];
}

/**
 * Self-contained KB-S tile challenge for the demo gallery.
 *
 * Reuses the same `/api/kbs/round` data source as the work bench but keeps its
 * own state, so the demo can be solved repeatedly without touching the worker's
 * scheduler or persisted stats.
 */
export function KbsDemoPanel({
  onResult,
  onSkip,
}: {
  onResult: (outcome: KbsDemoOutcome) => void;
  onSkip: () => void;
}) {
  const [round, setRound] = useState<Round | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    setLocked(false);
    setSelected(new Set());
    setRound(null);
    try {
      const res = await fetch("/api/kbs/round", { cache: "no-store" });
      if (!res.ok) throw new Error("round");
      const raw: Omit<Round, "gridDataUrl"> = await res.json();
      const tiles = [...raw.tiles].sort((a, b) => a.index - b.index);
      const gridDataUrl = await composeGrid(tiles.map((t) => t.url));
      setRound({ ...raw, tiles, gridDataUrl });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function toggleTile(i: number) {
    if (locked || loading) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function verify() {
    if (!round || locked || loading) return;
    setLocked(true);
    const correctSet = new Set(round.tiles.filter((t) => t.isTarget).map((t) => t.index));
    const ok = selected.size === correctSet.size && [...selected].every((i) => correctSet.has(i));
    onResult({ ok, selected: selected.size, expected: [...correctSet] });
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface py-20 shadow-card">
        <div className="relative grid size-12 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand/10" />
          <Loader2 className="size-6 animate-spin text-brand" />
        </div>
        <span className="text-sm font-medium text-ink-2">Loading captcha…</span>
      </div>
    );
  }

  if (error || !round) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-danger/30 bg-danger/5 py-16 text-center shadow-card">
        <p className="text-sm font-bold text-danger">Failed to load the tile challenge</p>
        <p className="max-w-xs text-xs text-ink-2">
          The KB-S dataset endpoint did not respond. Check that <code className="font-mono">data/kbs</code> exists.
        </p>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCw className="size-4" /> Retry
        </Button>
      </div>
    );
  }

  const tgtCount = round.tiles.filter((t) => t.isTarget).length;

  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
      <div className="flex flex-col items-center gap-2 border-b border-line px-4 pb-4 pt-5">
        <Badge tone="brand" dot>
          Tile challenge
        </Badge>
        <p className="comment-row decrease-comment-xs text-center text-base font-extrabold leading-snug">
          Find object &quot;{round.targetLabel}&quot;
        </p>
      </div>

      <div className="oldsolver relative mx-auto" style={{ width: 460, maxWidth: "100%" }}>
        {round.gridDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="gr-image block w-full"
            src={round.gridDataUrl}
            alt="captcha grid"
            draggable={false}
            style={{ aspectRatio: "1/1" }}
          />
        )}
        <div className="absolute inset-0 grid grid-cols-3">
          {round.tiles.map((t) => {
            const sel = selected.has(t.index);
            return (
              <button
                key={t.index}
                type="button"
                onClick={() => toggleTile(t.index)}
                disabled={locked}
                aria-label={`tile ${t.index}`}
                aria-pressed={sel}
                className={`recaptcha-square relative transition active:scale-[0.99] ${sel ? "selected" : ""}`}
              >
                {sel && (
                  <span className="absolute inset-0 grid place-items-center bg-emerald-400/30">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-9 text-emerald-600 drop-shadow"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={4}
                    >
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pb-4 pt-4 text-center">
        <div className="mb-3 flex items-center justify-center gap-3 text-[11px] font-semibold text-ink-3">
          <span className="inline-flex items-center gap-1">
            <Zap className="size-3.5 text-warning" /> {tgtCount} matching tile{tgtCount > 1 ? "s" : ""}
          </span>
          <span className="size-1 rounded-full bg-line-strong" />
          <span>selected {selected.size}</span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={locked}
            onClick={() => {
              setLocked(true);
              onSkip();
              void load();
            }}
          >
            <RefreshCw className="size-4" /> Skip
          </Button>
          <Button
            size="sm"
            disabled={locked}
            onClick={verify}
            className="rounded-[9px] px-8"
          >
            <ShieldCheck className="size-4" /> Submit
          </Button>
        </div>
      </div>
    </div>
  );
}
