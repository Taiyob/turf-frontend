import Link from 'next/link';
import { MapPin, Clock, ArrowRight } from 'lucide-react';
import type { Turf } from '@/types';
import { formatSportType } from './StatusBadge';

export function TurfCard({ turf }: { turf: Turf }) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={turf.imageUrl}
          alt={turf.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-slate-900/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          {formatSportType(turf.sportType)}
        </span>
        <span className="absolute bottom-3 right-3 rounded-lg bg-emerald-600 px-3 py-1 text-sm font-bold text-white shadow">
          ${turf.pricePerHour}/hr
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 text-lg font-bold text-slate-900">{turf.name}</h3>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className="truncate">
            {turf.city} — {turf.address}
          </span>
        </div>

        <p className="mt-2.5 line-clamp-2 text-sm text-slate-600">{turf.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {turf.amenities.slice(0, 3).map((item) => (
            <span
              key={item}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
            >
              {item}
            </span>
          ))}
          {turf.amenities.length > 3 && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
              +{turf.amenities.length - 3}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {turf.openTime} – {turf.closeTime}
          </span>
          <Link
            href={`/turfs/${turf.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
          >
            View & Book
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
