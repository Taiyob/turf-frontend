'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { confirmAction } from '@/lib/alerts';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardShell } from '@/components/DashboardShell';
import {
  BookingStatusBadge,
  formatSportType,
  PaymentStatusBadge,
} from '@/components/StatusBadge';
import type { Booking, SportType, Turf } from '@/types';

interface OwnerStats {
  totalTurfs: number;
  activeTurfs: number;
  totalBookings: number;
  pendingApprovals: number;
  approvedCount: number;
  completedCount: number;
  totalRevenue: number;
  revenueByTurf: Array<{ name: string; bookings: number; revenue: number }>;
}

const SPORTS: SportType[] = ['FOOTBALL', 'CRICKET', 'BADMINTON', 'TENNIS', 'BASKETBALL'];

const EMPTY_TURF_FORM = {
  name: '',
  description: '',
  sportType: 'FOOTBALL' as SportType,
  city: 'Dhaka',
  address: '',
  pricePerHour: '30',
  imageUrl:
    'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=1200&q=80',
  amenitiesText: 'Floodlights, Parking, Drinking Water',
  openTime: '06:00',
  closeTime: '23:00',
};

function OwnerDashboardContent() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<OwnerStats | null>(null);
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTurf, setEditingTurf] = useState<Turf | null>(null);
  const [form, setForm] = useState(EMPTY_TURF_FORM);
  const [formError, setFormError] = useState('');
  const [savingTurf, setSavingTurf] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, turfsRes, bookingsRes] = await Promise.all([
        apiFetch<{ success: boolean; data: OwnerStats }>('/dashboard/stats'),
        apiFetch<{ success: boolean; data: Turf[] }>('/turfs/my'),
        apiFetch<{ success: boolean; data: Booking[] }>('/bookings/owner'),
      ]);
      setStats(statsRes.data);
      setTurfs(turfsRes.data);
      setBookings(bookingsRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load owner dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingTurf(null);
    setForm(EMPTY_TURF_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (t: Turf) => {
    setEditingTurf(t);
    setForm({
      name: t.name,
      description: t.description,
      sportType: t.sportType,
      city: t.city,
      address: t.address,
      pricePerHour: String(t.pricePerHour),
      imageUrl: t.imageUrl,
      amenitiesText: t.amenities.join(', '),
      openTime: t.openTime,
      closeTime: t.closeTime,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveTurf = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const price = Number(form.pricePerHour);
    const amenities = form.amenitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (form.name.trim().length < 3) return setFormError('Turf name must be at least 3 characters.');
    if (form.description.trim().length < 15)
      return setFormError('Description must be at least 15 characters.');
    if (!Number.isInteger(price) || price < 5 || price > 1000)
      return setFormError('Hourly price must be a whole number between $5 and $1000.');
    if (amenities.length === 0) return setFormError('Add at least one amenity (comma-separated).');
    if (form.closeTime <= form.openTime)
      return setFormError('Close time must be later than open time.');

    setSavingTurf(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        sportType: form.sportType,
        city: form.city.trim(),
        address: form.address.trim(),
        pricePerHour: price,
        imageUrl: form.imageUrl.trim(),
        amenities,
        openTime: form.openTime,
        closeTime: form.closeTime,
      };

      if (editingTurf) {
        await apiFetch(`/turfs/${editingTurf.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast.success('Turf updated successfully.');
      } else {
        await apiFetch('/turfs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('New turf created successfully.');
      }

      setModalOpen(false);
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save turf.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSavingTurf(false);
    }
  };

  const handleDeleteTurf = async (id: string) => {
    const confirmed = await confirmAction({
      title: 'Delete Turf?',
      text: 'This turf and its associated booking records will be permanently deleted.',
      confirmText: 'Yes, delete turf',
      variant: 'danger',
    });
    if (!confirmed) return;
    setBusyId(id);
    try {
      await apiFetch(`/turfs/${id}`, { method: 'DELETE' });
      toast.success('Turf deleted successfully.');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete turf.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBookingStatus = async (bookingId: string, status: 'APPROVED' | 'COMPLETED' | 'CANCELLED') => {
    if (status === 'CANCELLED') {
      const confirmed = await confirmAction({
        title: 'Cancel Player Booking?',
        text: 'Are you sure you want to cancel this booking and free the time slot?',
        confirmText: 'Yes, cancel it',
        variant: 'warning',
      });
      if (!confirmed) return;
    }
    setBusyId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(`Booking marked as ${status}.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredBookings = statusFilter
    ? bookings.filter((b) => b.status === statusFilter)
    : bookings;

  const tabs = [
    { id: 'overview', label: 'Overview & Revenue', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'turfs',
      label: 'My Turfs',
      icon: <Building2 className="h-4 w-4" />,
      badge: turfs.length,
    },
    {
      id: 'bookings',
      label: 'Incoming Bookings',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: stats?.pendingApprovals || 0,
    },
  ];

  return (
    <DashboardShell
      title="Turf Owner Dashboard"
      subtitle="Manage your sports venues, approve paid player bookings, and monitor revenue."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin text-emerald-600" />
          Loading owner workspace...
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
                  { label: 'My Turfs', value: stats.totalTurfs },
                  { label: 'Total Bookings', value: stats.totalBookings },
                  { label: 'Awaiting Approval (Paid)', value: stats.pendingApprovals },
                  { label: 'Total Revenue', value: `$${stats.totalRevenue}` },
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
                <h2 className="text-base font-bold text-slate-900">Revenue by Turf (USD)</h2>
                <p className="text-xs text-slate-500">Based on verified Stripe payments</p>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.revenueByTurf}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'turfs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Manage My Turfs</h2>
                <button
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Add New Turf
                </button>
              </div>

              {turfs.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                  <p className="font-semibold text-slate-800">You haven&apos;t listed any turf yet.</p>
                  <button
                    onClick={openCreateModal}
                    className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Create Your First Turf
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {turfs.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-slate-900">{t.name}</h3>
                            <p className="text-xs text-slate-500">
                              {formatSportType(t.sportType)} • {t.city} • ${t.pricePerHour}/hr
                            </p>
                          </div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {t._count?.bookings || 0} bookings
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">{t.description}</p>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                        <button
                          onClick={() => openEditModal(t)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          disabled={busyId === t.id}
                          onClick={() => handleDeleteTurf(t.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Incoming Bookings</h2>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="PAID">Paid (Needs Approval)</option>
                  <option value="APPROVED">Approved</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="PENDING">Pending Payment</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Turf & Slot</th>
                        <th className="px-4 py-3">Player</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBookings.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                            No bookings found for this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredBookings.map((b) => (
                          <tr key={b.id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{b.turf.name}</p>
                              <p className="text-xs text-slate-500">
                                {b.bookingDate} • {b.timeSlot}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-800">{b.player.name}</p>
                              <p className="text-xs text-slate-500">{b.player.email}</p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold">${b.totalAmount}</p>
                              <PaymentStatusBadge status={b.payment?.status || 'UNPAID'} />
                            </td>
                            <td className="px-4 py-3">
                              <BookingStatusBadge status={b.status} />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1.5">
                                {b.status === 'PAID' && (
                                  <button
                                    disabled={busyId === b.id}
                                    onClick={() => handleBookingStatus(b.id, 'APPROVED')}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                )}
                                {b.status === 'APPROVED' && (
                                  <button
                                    disabled={busyId === b.id}
                                    onClick={() => handleBookingStatus(b.id, 'COMPLETED')}
                                    className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-900"
                                  >
                                    Complete
                                  </button>
                                )}
                                {['PENDING', 'PAID', 'APPROVED'].includes(b.status) && (
                                  <button
                                    disabled={busyId === b.id}
                                    onClick={() => handleBookingStatus(b.id, 'CANCELLED')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create / Edit Turf Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTurf ? 'Edit Turf' : 'Add New Turf'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTurf} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Turf Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Sport Type</label>
                <select
                  value={form.sportType}
                  onChange={(e) => setForm({ ...form, sportType: e.target.value as SportType })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {SPORTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Price Per Hour (USD)
                </label>
                <input
                  type="number"
                  min={5}
                  max={1000}
                  required
                  value={form.pricePerHour}
                  onChange={(e) => setForm({ ...form, pricePerHour: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Address</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Open Time (HH:00)
                </label>
                <input
                  required
                  pattern="\d{2}:00"
                  value={form.openTime}
                  onChange={(e) => setForm({ ...form, openTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Close Time (HH:00)
                </label>
                <input
                  required
                  pattern="\d{2}:00"
                  value={form.closeTime}
                  onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Image URL</label>
                <input
                  type="url"
                  required
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Amenities (comma-separated)
                </label>
                <input
                  required
                  value={form.amenitiesText}
                  onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {formError && (
                <div className="sm:col-span-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTurf}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {savingTurf ? 'Saving...' : editingTurf ? 'Save Changes' : 'Create Turf'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function OwnerDashboardPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <ProtectedRoute allowedRoles={['OWNER', 'ADMIN']}>
        <OwnerDashboardContent />
      </ProtectedRoute>
    </Suspense>
  );
}
