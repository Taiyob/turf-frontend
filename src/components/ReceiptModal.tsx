'use client';

import React from 'react';
import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { Booking } from '@/types';
import { BookingStatusBadge, PaymentStatusBadge } from './StatusBadge';

export function ReceiptModal({
  booking,
  onClose,
}: {
  booking: Booking | null;
  onClose: () => void;
}) {
  if (!booking) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">TurfZone Booking Receipt</h2>
              <p className="text-xs text-slate-500">Invoice #{booking.id.slice(-8).toUpperCase()}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="no-print rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Venue</span>
            <span className="font-semibold text-slate-900">{booking.turf.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Location</span>
            <span className="text-slate-700">
              {booking.turf.city} — {booking.turf.address}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Player</span>
            <span className="text-slate-700">
              {booking.player.name} ({booking.player.email})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date & Slot</span>
            <span className="font-semibold text-slate-900">
              {booking.bookingDate} | {booking.timeSlot}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Booking Status</span>
            <BookingStatusBadge status={booking.status} />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Status</span>
            <PaymentStatusBadge status={booking.payment?.status || 'UNPAID'} />
          </div>
          {booking.payment?.stripeSessionId && (
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Stripe Ref</span>
              <span className="truncate font-mono text-xs text-slate-600">
                {booking.payment.stripeSessionId}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
            <span>Total Paid</span>
            <span className="text-emerald-600">${booking.totalAmount} USD</span>
          </div>
        </div>

        <div className="no-print mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
