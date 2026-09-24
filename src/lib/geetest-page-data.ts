import type { GeetestV3Product, GeetestV3Challenge } from "@/lib/geetest-v3";
import type { GeetestProduct } from "@/lib/geetest";

/**
 * GeeTest challenge-form catalog.
 *
 * Both protocol generations expose several distinct CHALLENGE FORMS (not just
 * the float/popup/bind presentation styles). Each form is selected differently:
 *   - v3 (`gt.js`): the form comes from the registered `gt`/`challenge`, which we
 *       fetch from our own `/api/geetest/register?type=…` route:
 *         slide → classic slide puzzle
 *         click → click-in-order captcha
 *         voice → audio captcha
 *   - v4 (`gt4.js`): the form is chosen with the `riskType` init option:
 *         nine     → Image grid
 *         winlinze → Gobang (five-in-a-row)
 *         match    → IconCrush (match pairs)
 *         icon     → Icon selection
 *         slide    → classic slider
 *
 * The `riskType` values and the demo captcha id are verified against GeeTest's
 * own v4 demos (gt4.geetest.com); the v3 forms are verified against the public
 * `www.geetest.com/demo/gt/register-*` endpoints.
 */

export type GeetestTabId =
  | "all"
  | "v3-slide"
  | "v3-click"
  | "v3-voice"
  | "v3-icon"
  | "v3-fullpage"
  | "v4-image"
  | "v4-gobang"
  | "v4-iconcrush"
  | "v4-icon";

export interface GeetestV3Tab {
  id: GeetestTabId;
  label: string;
  /** Chip label shown in the tab strip. */
  chip: string;
  blurb: string;
  version: 3;
  product: GeetestV3Product;
  /** v3 challenge form resolved by the server register route. */
  challengeType: GeetestV3Challenge;
  needsTrigger: boolean;
}

export interface GeetestV4Tab {
  id: GeetestTabId;
  label: string;
  chip: string;
  blurb: string;
  version: 4;
  product: GeetestProduct;
  riskType: string;
  needsTrigger: boolean;
}

export type GeetestTab = GeetestV3Tab | GeetestV4Tab;

/** All concrete challenge forms (the "ALL" overview tab is separate). */
export const GEETEST_CHALLENGE_TABS: GeetestTab[] = [
  {
    id: "v3-slide",
    label: "Slide",
    chip: "Geetest v3 · Slide",
    blurb: "v3 classic slide puzzle — drag the piece into place.",
    version: 3,
    product: "float",
    challengeType: "slide",
    needsTrigger: false,
  },
  {
    id: "v3-click",
    label: "Click",
    chip: "Geetest v3 · Click",
    blurb: "v3 click captcha — tap the requested characters in the right order.",
    version: 3,
    product: "float",
    challengeType: "click",
    needsTrigger: false,
  },
  {
    id: "v3-voice",
    label: "Voice",
    chip: "Geetest v3 · Voice",
    blurb: "v3 audio captcha — listen and enter the spoken characters.",
    version: 3,
    product: "float",
    challengeType: "voice",
    needsTrigger: false,
  },
  {
    id: "v3-icon",
    label: "Icon",
    chip: "Geetest v3 · Icon",
    blurb: "v3 icon captcha — tap the icons named in the prompt, in order.",
    version: 3,
    product: "popup",
    challengeType: "icon",
    needsTrigger: false,
  },
  {
    id: "v3-fullpage",
    label: "Fullpage",
    chip: "Geetest v3 · Fullpage",
    blurb: "v3 one-click fullpage mode — press the button and pass without a puzzle (risk-based).",
    version: 3,
    product: "float",
    challengeType: "fullpage",
    needsTrigger: false,
  },
  {
    id: "v4-image",
    label: "Image",
    chip: "Geetest v4 · Image",
    blurb: "v4 image grid challenge — select the matching pictures in order (riskType: nine).",
    version: 4,
    product: "popup",
    riskType: "nine",
    needsTrigger: false,
  },
  {
    id: "v4-gobang",
    label: "Gobang",
    chip: "Geetest v4 · Gobang",
    blurb: "v4 Gobang board — line up five stones in a row to pass (riskType: winlinze).",
    version: 4,
    product: "popup",
    riskType: "winlinze",
    needsTrigger: false,
  },
  {
    id: "v4-iconcrush",
    label: "IconCrush",
    chip: "Geetest v4 · IconCrush",
    blurb: "v4 IconCrush — clear the board by matching icon pairs (riskType: match).",
    version: 4,
    product: "popup",
    riskType: "match",
    needsTrigger: false,
  },
  {
    id: "v4-icon",
    label: "Icon",
    chip: "Geetest v4 · Icon",
    blurb: "v4 icon selection — tap the prompted icons in the right order (riskType: icon).",
    version: 4,
    product: "popup",
    riskType: "icon",
    needsTrigger: false,
  },
];

/** The single tab wired to the live panel at a time. */
export const GEETEST_TABS: GeetestTab[] = GEETEST_CHALLENGE_TABS;

export function isGeetestTabId(value: string | null): value is GeetestTabId {
  if (value === "all") return true;
  return value !== null && GEETEST_CHALLENGE_TABS.some((t) => t.id === value);
}

export function findGeetestTab(id: GeetestTabId): GeetestTab | undefined {
  return GEETEST_CHALLENGE_TABS.find((t) => t.id === id);
}
