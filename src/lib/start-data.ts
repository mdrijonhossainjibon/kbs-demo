/** Data for the anti-captcha / kolotibablo style "Start Working" console. */

export interface StartTaskRow {
  key: string;
  value: string;
}

export interface StartTaskCheck {
  label: string;
  ok: boolean;
  hint?: string;
}

export interface StartTask {
  id: string;
  title: string;
  subtitle: string;
  bid: string;
  demand: number;
  rows?: StartTaskRow[];
  checks?: StartTaskCheck[];
  note?: string;
  requiresSetup?: boolean;
  badge?: string;
  badgeTone?: "brand" | "success" | "warning" | "violet";
  defaultOn?: boolean;
  accent: string;
  href?: string;
}

export const START_TASKS: StartTask[] = [
  {
    id: "recaptcha",
    title: "Solve reCAPTCHA",
    subtitle: "Solve captchas from Google",
    bid: "$0.10 / 1000",
    demand: 76,
    accent: "from-sky-500 to-brand",
    badge: "Primary",
    badgeTone: "brand",
    requiresSetup: true,
    checks: [
      { label: "Compatible browser", ok: true },
      { label: "Certificate installed", ok: true },
      { label: "Browser extension installed", ok: false, hint: "Installation instructions" },
      { label: "Account status", ok: true },
    ],
    note: "Browser extension and certificate installation are required to solve this type of task.",
  },
  {
    id: "image",
    title: "Solve image captcha",
    subtitle: "Usual image captcha tasks",
    bid: "$0.40 / 1000",
    demand: 50,
    accent: "from-violet-500 to-fuchsia-500",
    defaultOn: true,
    rows: [
      { key: "Monthly entries", value: "26" },
      { key: "Monthly earnings", value: "$0.0153" },
    ],
  },
  {
    id: "funcaptcha",
    title: "FunCaptcha",
    subtitle: "Captcha with games",
    bid: "$8.00 / 1000",
    demand: 30,
    accent: "from-warning to-orange-500",
    badge: "High pay",
    badgeTone: "warning",
    requiresSetup: true,
    note: "Browser extension and certificate installation are required to solve this type of task.",
  },
  {
    id: "geetest",
    title: "GeeTest",
    subtitle: "Sliding captcha",
    bid: "$1.00 / 1000",
    demand: 76,
    accent: "from-teal-500 to-emerald-500",
    requiresSetup: true,
    note: "Browser extension and certificate installation are required to solve this type of task.",
  },
  {
    id: "antigate",
    title: "AntiGate Tasks",
    subtitle: "Custom tasks",
    bid: "$2.60 / 1000",
    demand: 80,
    accent: "from-indigo-500 to-violet-500",
    requiresSetup: true,
    note: "Browser extension and certificate installation are required to solve this type of task.",
  },
  {
    id: "coordinates",
    title: "Image to Coordinates",
    subtitle: "Provide coordinates of objects in images",
    bid: "$0.50 / 1000",
    demand: 33,
    accent: "from-rose-500 to-pink-500",
    defaultOn: true,
  },
  {
    id: "awswaf",
    title: "AWS WAF Captcha",
    subtitle: "Solve Amazon WAF captchas",
    bid: "$0.20 / 1000",
    demand: 42,
    accent: "from-amber-500 to-orange-600",
    badge: "New",
    badgeTone: "warning",
    requiresSetup: true,
    checks: [
      { label: "Compatible browser", ok: true },
      { label: "Certificate installed", ok: true },
      { label: "WAF captcha configured", ok: true },
      { label: "Account status", ok: true },
    ],
    note: "Requires NEXT_PUBLIC_AWS_WAF_CAPTCHA_URL and NEXT_PUBLIC_AWS_WAF_CAPTCHA_API_KEY generated in the AWS WAF console.",
  },
  {
    id: "moderation",
    title: "Image Moderator",
    subtitle: "Moderate other users' entries",
    bid: "$0.50 / 1000",
    demand: 33,
    accent: "from-slate-500 to-slate-700",
    rows: [
      { key: "Moderator level", value: "Level 1" },
      { key: "Points", value: "0" },
      { key: "Votes", value: "0" },
    ],
  },
];

export const QUICK_ACCESS = [
  { id: "work", label: "Work via Web", icon: "zap", href: "/work" },
  { id: "send", label: "Send Money", icon: "send", href: "/dashboard" },
  { id: "stats", label: "Track Stats", icon: "chart", href: "/dashboard" },
  { id: "refer", label: "Refer others", icon: "users", href: "/dashboard" },
] as const;

export const MENU_GROUPS: {
  id: string;
  label: string;
  items: { label: string; href: string; active?: boolean }[];
}[] = [
  {
    id: "captchas",
    label: "Captchas",
    items: [
      { label: "Start Working", href: "/start", active: true },
      { label: "My Stats", href: "/dashboard" },
      { label: "My Errors", href: "/dashboard" },
      { label: "Top Workers", href: "/dashboard" },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    items: [
      { label: "Withdraw", href: "/dashboard" },
      { label: "History", href: "/dashboard" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    items: [{ label: "Account", href: "/dashboard" }],
  },
  {
    id: "referrals",
    label: "Referrals",
    items: [
      { label: "Links & Stats", href: "/dashboard" },
      { label: "Top Referrers", href: "/dashboard" },
    ],
  },
  {
    id: "info",
    label: "Information",
    items: [
      { label: "FAQ", href: "/#faq" },
      { label: "Captcha Priority", href: "/#features" },
      { label: "Install Plugin", href: "/#how" },
      { label: "Fingerprint Check", href: "/dashboard" },
      { label: "Feedback", href: "/dashboard" },
    ],
  },
];

export const NEWS: { date: string; text: string }[] = [
  {
    date: "2026-08-24",
    text: "Announcing a war on cheaters. All automation will be banned. Honest workers can enjoy increased bids with cheating competitors removed.",
  },
  {
    date: "2026-06-07",
    text: "Released an extension fix version 3.36 that addresses compatibility issues in Chrome 148 and Firefox Nightly.",
  },
  {
    date: "2026-02-16",
    text: "Released extension version 3.35 which addresses the issues introduced in Chrome version 144+.",
  },
  {
    date: "2025-10-02",
    text: "Fixed the issue with reCAPTCHA v3 which failed to load. Please update your plugin to version 3.33.",
  },
  {
    date: "2025-07-02",
    text: "We are announcing the deprecation of our Android app. Please use the web version instead.",
  },
  {
    date: "2025-03-14",
    text: "Disable AntiGate template tasks if you are not able to follow the instructions and solve captchas reliably.",
  },
];

export const ANNOUNCEMENT =
  "Total war on cheaters is live. All automation will be banned. Honest workers can enjoy increased bids with cheating competitors removed. Best regards, Admin.";
