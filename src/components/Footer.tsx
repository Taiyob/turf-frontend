import Link from 'next/link';
import { Trophy } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <div className="flex items-center gap-2 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
              <Trophy className="h-4 w-4" />
            </span>
            <span className="text-lg font-bold">TurfZone</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Book verified football turfs, box cricket arenas, badminton, tennis, and basketball
            courts with instant slot locking and secure Stripe payments.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/turfs" className="hover:text-emerald-400">
                Browse All Turfs
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-emerald-400">
                List Your Turf (Owners)
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-emerald-400">
                My Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">
            Platform Highlights
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>Real-time hourly slot availability</li>
            <li>Zero double-booking guarantee</li>
            <li>Verified Stripe sandbox checkout</li>
            <li>Role-based dashboards for Players, Owners & Admins</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} TurfZone. Built with Next.js, Express, PostgreSQL & Stripe.
      </div>
    </footer>
  );
}
