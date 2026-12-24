'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, AlertCircle, Printer, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/StatusBadge';
import { ReceiptModal } from '@/components/ReceiptModal';
import type { Booking } from '@/types';

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError('Missing Stripe checkout session ID.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch<{ success: boolean; data: Booking }>(
          '/payments/verify-session',
          {
            method: 'POST',
            body: JSON.stringify({ sessionId }),
          }
        );
        if (!cancelled) setBooking(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to verify payment with Stripe.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Verifying payment with Stripe...
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Please wait while our server confirms your payment and locks your booking.
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center py-6 text-center">
            <AlertCircle className="h-12 w-12 text-red-500" />
            <h2 className="mt-4 text-xl font-bold text-slate-900">Verification Failed</h2>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <Link
              href="/dashboard/player"
              className="mt-6 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Go to My Bookings
            </Link>
          </div>
        ) : booking ? (
          <div>
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="mt-4 text-2xl font-bold text-slate-900">Payment Verified!</h1>
              <p className="mt-1 text-sm text-slate-600">
                Your slot has been paid and sent to the turf owner for approval.
              </p>
            </div>

            <div className="mt-6 space-y-2.5 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Turf</span>
                <span className="font-semibold text-slate-900">{booking.turf.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Slot</span>
                <span className="font-semibold text-slate-900">
                  {booking.bookingDate} | {booking.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-bold text-emerald-600">${booking.totalAmount} USD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Status</span>
                <BookingStatusBadge status={booking.status} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status</span>
                <PaymentStatusBadge status={booking.payment?.status || 'PAID'} />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => setShowReceipt(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                View / Print Receipt
              </button>
              <Link
                href="/dashboard/player"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                My Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {showReceipt && <ReceiptModal booking={booking} onClose={() => setShowReceipt(false)} />}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <ProtectedRoute>
        <PaymentSuccessContent />
      </ProtectedRoute>
    </Suspense>
  );
}
