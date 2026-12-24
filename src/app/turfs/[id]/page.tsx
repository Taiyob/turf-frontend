'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  MapPin,
  Clock,
  CheckCircle2,
  Calendar,
  CreditCard,
  AlertCircle,
  ArrowLeft,
  Loader2,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { formatSportType } from '@/components/StatusBadge';
import type { Booking, TurfDetails } from '@/types';

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

export default function TurfDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');

  const [turf, setTurf] = useState<TurfDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTurfDetails = useCallback(
    async (dateStr: string, initial = false) => {
      if (initial) setLoading(true);
      else setSlotsLoading(true);
      setError('');
      try {
        const res = await apiFetch<{ success: boolean; data: TurfDetails }>(
          `/turfs/${params.id}?date=${encodeURIComponent(dateStr)}`,
          { skipAuth: true }
        );
        setTurf(res.data);
        setSelectedSlot((prev) => (res.data.bookedSlots.includes(prev) ? '' : prev));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load turf details.');
      } finally {
        setLoading(false);
        setSlotsLoading(false);
      }
    },
    [params.id]
  );

  useEffect(() => {
    loadTurfDetails(selectedDate, !turf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, params.id]);

  const handleBookAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');

    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(`/turfs/${params.id}`)}`);
      return;
    }

    if (!selectedSlot) {
      setActionError('Please select an available hourly time slot.');
      return;
    }

    if (notes.length > 300) {
      setActionError('Notes must be 300 characters or fewer.');
      return;
    }

    setSubmitting(true);
    try {
      // Step 1: Reserve slot on server (enforces NO DOUBLE BOOKING inside transaction)
      const bookingRes = await apiFetch<{ success: boolean; data: Booking }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          turfId: params.id,
          bookingDate: selectedDate,
          timeSlot: selectedSlot,
          notes: notes.trim(),
        }),
      });

      // Step 2: Create Stripe Checkout Session on server
      const checkoutRes = await apiFetch<{
        success: boolean;
        data: { url: string; sessionId: string };
      }>('/payments/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: bookingRes.data.id,
        }),
      });

      // Step 3: Redirect to Stripe Sandbox Checkout
      toast.success('Slot reserved! Redirecting to Stripe Checkout...');
      window.location.href = checkoutRes.data.url;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process booking.';
      setActionError(msg);
      toast.error(msg);
      loadTurfDetails(selectedDate, false);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !turf) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">Unable to load turf</h2>
        <p className="mt-1 text-sm text-slate-600">{error || 'Turf not found.'}</p>
        <Link
          href="/turfs"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Turfs
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/turfs"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all turfs
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        {/* Left: Turf Info */}
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative h-72 w-full sm:h-96">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={turf.imageUrl} alt={turf.name} className="h-full w-full object-cover" />
              <span className="absolute left-4 top-4 rounded-full bg-slate-900/85 px-3.5 py-1 text-xs font-semibold text-white">
                {formatSportType(turf.sportType)}
              </span>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{turf.name}</h1>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="h-4 w-4 text-emerald-600" />
                    {turf.address}, {turf.city}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 px-4 py-2 text-right">
                  <p className="text-xs font-semibold uppercase text-emerald-700">Hourly Rate</p>
                  <p className="text-2xl font-extrabold text-emerald-700">${turf.pricePerHour}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-4 border-y border-slate-100 py-3 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  Open {turf.openTime} – {turf.closeTime}
                </span>
                {turf.owner && (
                  <span className="inline-flex items-center gap-1.5">
                    <UserIcon className="h-4 w-4 text-emerald-600" />
                    Managed by {turf.owner.name}
                  </span>
                )}
              </div>

              <div className="mt-5">
                <h2 className="text-base font-bold text-slate-900">About this venue</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{turf.description}</p>
              </div>

              <div className="mt-6">
                <h2 className="text-base font-bold text-slate-900">Amenities</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {turf.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Slot Selection & Stripe Checkout */}
        <div>
          <form
            onSubmit={handleBookAndPay}
            className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-bold text-slate-900">Book an Hourly Slot</h2>
            <p className="mt-1 text-xs text-slate-500">
              Select a date and an open slot. Double bookings are automatically blocked on our
              server.
            </p>

            {/* Date Picker */}
            <div className="mt-5">
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Calendar className="h-4 w-4 text-emerald-600" />
                Select Date
              </label>
              <input
                type="date"
                min={getTodayDateString()}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* Hourly Slots Grid */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  Available Time Slots
                </label>
                {slotsLoading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {turf.allSlots.map((slot) => {
                  const isBooked = turf.bookedSlots.includes(slot);
                  const isSelected = selectedSlot === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isBooked}
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                        isBooked
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                          : isSelected
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
                      }`}
                    >
                      {slot}
                      {isBooked && <span className="block text-[10px] no-underline">Booked</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div className="mt-5">
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Match Notes (optional)
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="E.g. 7v7 match, need bibs or extra football..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            {/* Summary */}
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Date</span>
                <span className="font-semibold text-slate-900">{selectedDate}</span>
              </div>
              <div className="mt-1.5 flex justify-between text-slate-600">
                <span>Time Slot</span>
                <span className="font-semibold text-slate-900">
                  {selectedSlot || 'Not selected'}
                </span>
              </div>
              <div className="mt-3 flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="text-emerald-600">${turf.pricePerHour} USD</span>
              </div>
            </div>

            {actionError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Redirecting to Stripe Checkout...
                </>
              ) : user ? (
                <>
                  <CreditCard className="h-4 w-4" />
                  Book & Pay ${turf.pricePerHour} with Stripe
                </>
              ) : (
                'Log in to Book This Slot'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
