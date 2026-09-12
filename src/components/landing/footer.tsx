import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

const footerCols = [
  { heading: "Product", links: ["Features", "Pricing", "Workers", "Earnings", "Payouts"] },
  { heading: "Company", links: ["About", "Careers", "Press", "Partners"] },
  { heading: "Legal", links: ["User Agreement", "Privacy Policy", "Terms of Service", "AML Policy"] },
  { heading: "Support", links: ["Help Center", "Community", "Contact Us", "Status"] },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface">
      <div className="pointer-events-none absolute -left-40 -top-40 size-96 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 size-96 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_2fr]">
          <div>
            <Wordmark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-2">
              The modern human-task marketplace. Simple microtasks, instant rewards,
              real payouts — everywhere.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <ThemeToggle />
              <a
                href="https://t.me/captask"
                className="rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink-2 transition hover:border-brand/40 hover:text-brand"
              >
                Join Telegram
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {footerCols.map((col) => (
              <div key={col.heading}>
                <h5 className="text-xs font-bold uppercase tracking-widest text-ink-3">
                  {col.heading}
                </h5>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a
                        href="#"
                        className="text-sm font-medium text-ink-2 transition hover:text-brand"
                      >
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:flex-row">
          <p className="text-xs text-ink-3">© {new Date().getFullYear()} Captask Labs. All rights reserved.</p>
          <div className="flex items-center gap-2 text-[11px] font-medium text-ink-3">
            <span className="size-1.5 rounded-full bg-success" />
            All systems operational
          </div>
        </div>
      </div>
    </footer>
  );
}
