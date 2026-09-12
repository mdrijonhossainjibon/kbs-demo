// Dashboard demo data — replace with real API later.

export interface DayEarning {
  day: string;
  label: string;
  tasks: number;
  amount: number;
}

export const WEEK_EARNINGS: DayEarning[] = [
  { day: "Mon", label: "Monday", tasks: 320, amount: 4.2 },
  { day: "Tue", label: "Tuesday", tasks: 410, amount: 5.8 },
  { day: "Wed", label: "Wednesday", tasks: 285, amount: 3.9 },
  { day: "Thu", label: "Thursday", tasks: 520, amount: 7.6 },
  { day: "Fri", label: "Friday", tasks: 610, amount: 9.4 },
  { day: "Sat", label: "Saturday", tasks: 742, amount: 11.2 },
  { day: "Sun", label: "Today", tasks: 268, amount: 4.1 },
];

export interface TaskItem {
  id: string;
  name: string;
  type: "captcha" | "data" | "text";
  reward: number;
  eta: string;
  remaining: number;
  difficulty: "Easy" | "Medium" | "Hard";
  desc: string;
  href?: string;
}

export const TASK_QUEUE: TaskItem[] = [
  {
    id: "t1",
    name: "KB-S Square Net",
    type: "captcha",
    reward: 0.6,
    eta: "~30s",
    remaining: 4820,
    difficulty: "Easy",
    desc: "Select all tiles matching the target label.",
    href: "/work",
  },
  {
    id: "t2",
    name: "Street Sign Verification",
    type: "data",
    reward: 0.28,
    eta: "~45s",
    remaining: 3100,
    difficulty: "Easy",
    desc: "Confirm street names match the attached photo.",
  },
  {
    id: "t3",
    name: "Image Object Tagging",
    type: "data",
    reward: 0.19,
    eta: "~20s",
    remaining: 9640,
    difficulty: "Easy",
    desc: "Draw boxes around requested objects.",
  },
  {
    id: "t4",
    name: "Short Text Transcription",
    type: "text",
    reward: 0.24,
    eta: "~60s",
    remaining: 2205,
    difficulty: "Medium",
    desc: "Type exactly what you see in the image.",
  },
];

export interface Withdrawal {
  id: string;
  method: string;
  network: string;
  amount: number;
  status: "completed" | "pending" | "processing";
  date: string;
  address: string;
}

export const WITHDRAWALS: Withdrawal[] = [
  {
    id: "W-8F21",
    method: "USDT",
    network: "TRC-20",
    amount: 24.8,
    status: "completed",
    date: "Sep 5, 2026 · 09:14",
    address: "TQm3…Kp21",
  },
  {
    id: "W-9A04",
    method: "BTC",
    network: "Bitcoin",
    amount: 12.4,
    status: "completed",
    date: "Sep 3, 2026 · 18:42",
    address: "bc1q…nL8w",
  },
  {
    id: "W-B1C7",
    method: "USDT",
    network: "ERC-20",
    amount: 40.0,
    status: "processing",
    date: "Sep 6, 2026 · 11:02",
    address: "0x4a2…8fD3",
  },
  {
    id: "W-C2E9",
    method: "TRX",
    network: "TRON",
    amount: 6.2,
    status: "pending",
    date: "Sep 6, 2026 · 12:40",
    address: "TQm3…Kp21",
  },
];

export interface PerformancePoint {
  label: string;
  accuracy: number;
  speed: number;
}

export const PERFORMANCE: PerformancePoint[] = [
  { label: "Mon", accuracy: 96, speed: 4.1 },
  { label: "Tue", accuracy: 97, speed: 4.4 },
  { label: "Wed", accuracy: 95, speed: 4.2 },
  { label: "Thu", accuracy: 98, speed: 4.8 },
  { label: "Fri", accuracy: 99, speed: 5.1 },
  { label: "Sat", accuracy: 98, speed: 5.3 },
];

export type NotificationType = "success" | "promo" | "system";

export const NOTIFICATIONS = [
  {
    id: 1,
    type: "success" as NotificationType,
    title: "Withdrawal completed",
    desc: "Your USDT payout of $24.80 has arrived.",
    time: "2m ago",
    unread: true,
  },
  {
    id: 2,
    type: "promo" as NotificationType,
    title: "2× earnings weekend",
    desc: "Bonus rates active on all tasks until Sunday.",
    time: "1h ago",
    unread: true,
  },
  {
    id: 3,
    type: "system" as NotificationType,
    title: "New task batch live",
    desc: "1,200 image-tagging tasks just dropped.",
    time: "3h ago",
    unread: false,
  },
];

export const profile = {
  name: "Riya Demo",
  username: "riya_demo",
  email: "riya@captask.io",
  level: "Gold Solver",
  joined: "March 2024",
  referralCode: "CAP-RIYA-DEMO",
  payoutAddress: "TQm3xP…Kp21 (TRC-20)",
};
