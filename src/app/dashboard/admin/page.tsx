'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Users,
  CreditCard,
  CalendarCheck,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { confirmAction } from '@/lib/alerts';
import { useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardShell } from '@/components/DashboardShell';
import {
  BookingStatusBadge,
  PaymentStatusBadge,
  RoleBadge,
} from '@/components/StatusBadge';
import type { Booking, Payment, Role, User } from '@/types';

interface AdminStats {
  totalUsers: number;
  totalPlayers: number;
  totalOwners: number;
  blockedUsers: number;
  totalTurfs: number;
  totalBookings: number;
  paidPaymentsCount: number;
  totalRevenue: number;
  statusBreakdown: Array<{ name: string; count: number }>;
  revenueBySport: Array<{ name: string; revenue: number }>;
}

function AdminDashboardContent() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [paymentSummary, setPaymentSummary] = useState({
    totalRevenue: 0,
    paidCount: 0,
    unpaidCount: 0,
  });
  const [userSearch, setUserSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, usersRes, paymentsRes, bookingsRes] = await Promise.all([
        apiFetch<{ success: boolean; data: AdminStats }>('/dashboard/stats'),
        apiFetch<{ success: boolean; data: User[] }>('/admin/users'),
        apiFetch<{
          success: boolean;
          data: Payment[];
          summary: { totalRevenue: number; paidCount: number; unpaidCount: number };
        }>('/payments'),
        apiFetch<{ success: boolean; data: Booking[] }>('/bookings'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setPayments(paymentsRes.data);
      setPaymentSummary(paymentsRes.summary);
      setBookings(bookingsRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRoleChange = async (userId: string, role: Role) => {
    setBusyId(userId);
    try {
      await apiFetch(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      toast.success(`User role updated to ${role}.`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBlock = async (target: User) => {
    const action = target.isBlocked ? 'Unblock' : 'Block';
    const confirmed = await confirmAction({
      title: `${action} User?`,
      text: target.isBlocked
        ? `${target.name} will regain access to TurfZone.`
        : `${target.name} will be blocked from logging in or calling any API.`,
      confirmText: `Yes, ${action.toLowerCase()}`,
      variant: target.isBlocked ? 'primary' : 'danger',
    });
    if (!confirmed) return;
    setBusyId(target.id);
    try {
      await apiFetch(`/admin/users/${target.id}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ isBlocked: !target.isBlocked }),
      });
      toast.success(
        target.isBlocked ? `${target.name} has been unblocked.` : `${target.name} has been blocked.`
      );
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update block status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const confirmed = await confirmAction({
      title: 'Delete Booking?',
      text: 'This booking will be permanently removed from the database.',
      confirmText: 'Yes, delete it',
      variant: 'danger',
    });
    if (!confirmed) return;
    setBusyId(bookingId);
    try {
      await apiFetch(`/bookings/${bookingId}`, { method: 'DELETE' });
      toast.success('Booking deleted permanently.');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete booking.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const tabs = [
    { id: 'overview', label: 'Platform Stats', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'users',
      label: 'Manage Users',
      icon: <Users className="h-4 w-4" />,
      badge: users.length,
    },
    {
      id: 'payments',
      label: 'All Payments',
      icon: <CreditCard className="h-4 w-4" />,
      badge: payments.length,
    },
    {
      id: 'bookings',
      label: 'All Bookings',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: bookings.length,
    },
  ];

  return (
    <DashboardShell
      title="Admin Control Panel"
      subtitle="Oversee platform users, roles, blocked accounts, all Stripe payments, and bookings."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mr-2 h-6 w-6 animate-spin text-emerald-600" />
          Loading admin console...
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
                  { label: 'Total Users', value: stats.totalUsers, sub: `${stats.blockedUsers} blocked` },
                  { label: 'Listed Turfs', value: stats.totalTurfs, sub: `${stats.totalOwners} owners` },
                  { label: 'Total Bookings', value: stats.totalBookings, sub: `${stats.paidPaymentsCount} paid` },
                  { label: 'Platform Revenue', value: `$${stats.totalRevenue}`, sub: 'Verified Stripe' },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {card.label}
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">{card.value}</p>
                    <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900">Bookings by Status</h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.statusBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900">Revenue by Sport (USD)</h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.revenueBySport}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#0284c7" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">All Users ({filteredUsers.length})</h2>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name or email..."
                  className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Activity</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u) => {
                        const isSelf = u.id === currentUser?.id;
                        return (
                          <tr key={u.id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{u.name}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </td>
                            <td className="px-4 py-3">
                              <RoleBadge role={u.role} />
                            </td>
                            <td className="px-4 py-3">
                              {u.isBlocked ? (
                                <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                                  BLOCKED
                                </span>
                              ) : (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                  ACTIVE
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {u._count?.turfs || 0} turfs • {u._count?.bookings || 0} bookings
                            </td>
                            <td className="px-4 py-3">
                              {isSelf ? (
                                <span className="text-xs text-slate-400">Current Admin</span>
                              ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    disabled={busyId === u.id}
                                    value={u.role}
                                    onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                                  >
                                    <option value="PLAYER">PLAYER</option>
                                    <option value="OWNER">OWNER</option>
                                    <option value="ADMIN">ADMIN</option>
                                  </select>

                                  <button
                                    disabled={busyId === u.id}
                                    onClick={() => handleToggleBlock(u)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                      u.isBlocked
                                        ? 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                        : 'border border-red-200 text-red-600 hover:bg-red-50'
                                    }`}
                                  >
                                    {u.isBlocked ? (
                                      <>
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        Unblock
                                      </>
                                    ) : (
                                      <>
                                        <ShieldBan className="h-3.5 w-3.5" />
                                        Block
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-500">Total Collected Revenue</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                    ${paymentSummary.totalRevenue}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-500">Paid Transactions</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">
                    {paymentSummary.paidCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-semibold text-slate-500">Unpaid / Pending</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600">
                    {paymentSummary.unpaidCount}
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Player</th>
                        <th className="px-4 py-3">Turf & Slot</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Stripe Session</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{p.user?.name}</p>
                            <p className="text-xs text-slate-500">{p.user?.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-800">{p.booking?.turf?.name}</p>
                            <p className="text-xs text-slate-500">
                              {p.booking?.bookingDate} ({p.booking?.timeSlot})
                            </p>
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">${p.amount}</td>
                          <td className="px-4 py-3">
                            <PaymentStatusBadge status={p.status} />
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-500">
                            {p.stripeSessionId ? `${p.stripeSessionId.slice(0, 22)}...` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Turf & Slot</th>
                      <th className="px-4 py-3">Player</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{b.turf.name}</p>
                          <p className="text-xs text-slate-500">
                            {b.bookingDate} • {b.timeSlot}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{b.player.name}</p>
                          <p className="text-xs text-slate-500">{b.player.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3">
                          <PaymentStatusBadge status={b.payment?.status || 'UNPAID'} />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            disabled={busyId === b.id}
                            onClick={() => handleDeleteBooking(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <AdminDashboardContent />
      </ProtectedRoute>
    </Suspense>
  );
}
