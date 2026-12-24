'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  CalendarCheck,
  CreditCard,
  Trash2,
  Edit3,
  XCircle,
  Printer,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { confirmAction } from '@/lib/alerts';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardShell } from '@/components/DashboardShell';
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/StatusBadge';
import { ReceiptModal } from '@/components/ReceiptModal';
import type { Booking, Payment } from '@/types';

interface PlayerStats {
  totalBookings: number;
  pendingPayment: number;
  upcomingConfirmed: number;
  completedGames: number;
  totalSpent: number;
  statusBreakdown: Array<{ name: string; count: number }>;
}

function PlayerDashboardContent() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editNotes, setEditNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, bookingsRes, paymentsRes] = await Promise.all([
        apiFetch<{ success: boolean; data: PlayerStats }>('/dashboard/stats'),
        apiFetch<{ success: boolean; data: Booking[] }>('/bookings/my'),
        apiFetch<{ success: boolean; data: Payment[] }>('/payments/my'),
      ]);
      setStats(statsRes.data);
      setBookings(bookingsRes.data);
      setPayments(paymentsRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load player dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePayNow = async (bookingId: string) => {
    setBusyId(bookingId);
    try {
      const res = await apiFetch<{ success: boolean; data: { url: string } }>(
        '/payments/create-checkout-session',
        {
          method: 'POST',
          body: JSON.stringify({ bookingId }),
        }
      );
      toast.success('Redirecting to Stripe Checkout...');
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not start Stripe Checkout.');
      setBusyId(null);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    const confirmed = await confirmAction({
      title: 'Cancel Booking?',
      text: 'This pending booking will be cancelled and the slot will become available for other players.',
      confirmText: 'Yes, cancel booking',
      variant: 'warning',
    });
    if (!confirmed) return;
    setBusyId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      toast.success('Booking cancelled successfully.');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const confirmed = await confirmAction({
      title: 'Delete Booking?',
      text: 'This booking will be permanently removed from your history.',
      confirmText: 'Yes, delete it',
      variant: 'danger',
    });
    if (!confirmed) return;
    setBusyId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}`, { method: 'DELETE' });
      toast.success('Booking deleted from your history.');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete booking.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    setBusyId(editingBooking.id);
    try {
      await apiFetch(`/bookings/${editingBooking.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ notes: editNotes }),
      });
      setEditingBooking(null);
      toast.success('Booking notes updated.');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update notes.');
    } finally {
      setBusyId(null);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview & Stats', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'bookings',
      label: 'My Bookings',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: bookings.length,
    },
    { id: 'payments', label: 'Payment History', icon: <CreditCard className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      title="Player Dashboard"
      subtitle="Track your turf reservations, complete Stripe payments, and download receipts."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin text-emerald-600" />
          Loading your dashboard...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            onClick={loadAll}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Bookings', value: stats.totalBookings },
                  { label: 'Confirmed / Paid', value: stats.upcomingConfirmed },
                  { label: 'Completed Games', value: stats.completedGames },
                  { label: 'Total Spent', value: `$${stats.totalSpent}` },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {card.label}
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">{card.value}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">My Bookings by Status</h2>
                <p className="text-xs text-slate-500">Live distribution from PostgreSQL</p>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.statusBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                  <p className="text-lg font-semibold text-slate-800">No bookings yet</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Explore available turfs and book your first hourly game slot.
                  </p>
                  <Link
                    href="/turfs"
                    className="mt-4 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Explore Turfs
                  </Link>
                </div>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <Link
                          href={`/turfs/${b.turf.id}`}
                          className="text-lg font-bold text-slate-900 hover:text-emerald-600"
                        >
                          {b.turf.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {b.turf.city} • {b.bookingDate} • <strong>{b.timeSlot}</strong> •{' '}
                          <strong className="text-emerald-700">${b.totalAmount}</strong>
                        </p>
                        {b.notes && (
                          <p className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                            Note: {b.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <BookingStatusBadge status={b.status} />
                        <PaymentStatusBadge status={b.payment?.status || 'UNPAID'} />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      {b.status === 'PENDING' && (
                        <button
                          disabled={busyId === b.id}
                          onClick={() => handlePayNow(b.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Pay Now (${b.totalAmount})
                        </button>
                      )}

                      {!['COMPLETED', 'CANCELLED'].includes(b.status) && (
                        <button
                          onClick={() => {
                            setEditingBooking(b);
                            setEditNotes(b.notes || '');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Note
                        </button>
                      )}

                      {b.status === 'PENDING' && (
                        <button
                          disabled={busyId === b.id}
                          onClick={() => handleCancelBooking(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      )}

                      {['PENDING', 'CANCELLED'].includes(b.status) && (
                        <button
                          disabled={busyId === b.id}
                          onClick={() => handleDeleteBooking(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}

                      {b.payment?.status === 'PAID' && (
                        <button
                          onClick={() => setReceiptBooking(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Receipt
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Turf</th>
                      <th className="px-4 py-3">Slot</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                          No payment records found.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {p.booking?.turf?.name || 'Turf Booking'}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {p.booking?.bookingDate} ({p.booking?.timeSlot})
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">${p.amount}</td>
                          <td className="px-4 py-3">
                            <PaymentStatusBadge status={p.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {new Date(p.paidAt || p.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit Notes Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveNotes}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Update Booking Notes</h3>
            <p className="mt-1 text-xs text-slate-500">{editingBooking.turf.name}</p>
            <textarea
              rows={3}
              maxLength={300}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="mt-4 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === editingBooking.id}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      <ReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
    </DashboardShell>
  );
}

export default function PlayerDashboardPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <ProtectedRoute allowedRoles={['PLAYER', 'OWNER', 'ADMIN']}>
        <PlayerDashboardContent />
      </ProtectedRoute>
    </Suspense>
  );
}
