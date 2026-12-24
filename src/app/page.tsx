'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShieldCheck,
  CalendarCheck,
  CreditCard,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { TurfCard } from '@/components/TurfCard';
import type { SportType, Turf } from '@/types';

const SPORTS: Array<{ value: SportType; label: string }> = [
  { value: 'FOOTBALL', label: 'Football' },
  { value: 'CRICKET', label: 'Cricket' },
  { value: 'BADMINTON', label: 'Badminton' },
  { value: 'TENNIS', label: 'Tennis' },
  { value: 'BASKETBALL', label: 'Basketball' },
];

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [sportType, setSportType] = useState('');
  const [featuredTurfs, setFeaturedTurfs] = useState<Turf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeatured = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ success: boolean; data: Turf[] }>('/turfs?limit=6&sort=newest', {
        skipAuth: true,
      });
      setFeaturedTurfs(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load featured turfs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeatured();
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (sportType) params.set('sportType', sportType);
    router.push(`/turfs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 py-16 text-white sm:py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.28),_transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
              Real-Time Hourly Slot Locking • Zero Double Booking
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Book your next <span className="text-emerald-400">turf or court</span> in seconds.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Find verified football turfs, box cricket arenas, badminton, tennis, and basketball
              courts across the city. Pick an available hourly slot, pay securely via Stripe, and
              get instant owner confirmation.
            </p>
          </div>

          <form
            onSubmit={handleHeroSearch}
            className="mt-8 grid gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl sm:grid-cols-[1fr_200px_auto]"
          >
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by turf name, area, or city (e.g. Dhaka, Football)..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <select
              value={sportType}
              onChange={(e) => setSportType(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">All Sports</option>
              {SPORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Find Turfs
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Popular sports:</span>
            {SPORTS.map((sport) => (
              <Link
                key={sport.value}
                href={`/turfs?sportType=${sport.value}`}
                className="rounded-full border border-slate-700 bg-slate-800/80 px-3.5 py-1 text-xs font-medium text-slate-200 transition hover:border-emerald-500 hover:text-emerald-300"
              >
                {sport.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Turfs */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Featured Arenas</h2>
            <p className="mt-1 text-sm text-slate-600">
              Top-rated turfs and indoor courts available for hourly booking today.
            </p>
          </div>
          <Link
            href="/turfs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Explore all turfs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="h-44 rounded-xl bg-slate-200" />
                <div className="mt-4 h-5 w-3/4 rounded bg-slate-200" />
                <div className="mt-2 h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-2 text-sm font-medium text-red-700">{error}</p>
            <button
              onClick={loadFeatured}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : featuredTurfs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            No turfs have been listed yet. Sign up as a Turf Owner to add the first arena!
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTurfs.map((turf) => (
              <TurfCard key={turf.id} turf={turf} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">How TurfZone Works</h2>
            <p className="mt-2 text-sm text-slate-600">
              Simple, transparent booking workflow backed by server-side slot verification.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: <CalendarCheck className="h-6 w-6 text-emerald-600" />,
                title: '1. Pick Date & Hourly Slot',
                desc: 'Browse turfs by city, sport, and price. Already booked slots are automatically disabled in real time.',
              },
              {
                icon: <CreditCard className="h-6 w-6 text-emerald-600" />,
                title: '2. Pay Online via Stripe',
                desc: 'Complete checkout safely in Stripe test mode. Our Express server verifies every transaction before confirming.',
              },
              {
                icon: <ShieldCheck className="h-6 w-6 text-emerald-600" />,
                title: '3. Owner Approves & Play',
                desc: 'The turf owner approves your paid slot from their dashboard. Track status and download your booking receipt anytime.',
              },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100">
                  {step.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
