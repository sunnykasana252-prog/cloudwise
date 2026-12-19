import Link from "next/link";
import { APP_INFO } from "@/lib/config";
import "./globals.css";

export const metadata = {
  title: `${APP_INFO.name} — ${APP_INFO.tagline}`,
  description:
    "Cloud service-model advisor, cost comparator, and 24-hour elasticity simulator for startups.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-sm font-bold text-white shadow-xs">
                CW
              </div>
              <div>
                <p className="text-base font-bold leading-tight tracking-tight text-slate-900">
                  {APP_INFO.name}
                </p>
                <p className="text-xs text-slate-500">{APP_INFO.tagline}</p>
              </div>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-2 sm:gap-4"
            >
              <Link
                href="/"
                className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 sm:text-sm"
              >
                Overview
              </Link>
              <span
                title="Coming in Phase 2"
                className="hidden cursor-not-allowed rounded-lg px-3 py-1.5 text-sm font-medium text-slate-400 sm:inline-block"
              >
                Advisor
              </span>
              <span
                title="Coming in Phase 2"
                className="hidden cursor-not-allowed rounded-lg px-3 py-1.5 text-sm font-medium text-slate-400 sm:inline-block"
              >
                How We Decide
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                Phase 1
              </span>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              <span className="font-semibold text-slate-700">
                {APP_INFO.name}
              </span>{" "}
              • Cloud Hackathon 2026 (Problem 2)
            </p>
            <p>{APP_INFO.disclaimer}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
