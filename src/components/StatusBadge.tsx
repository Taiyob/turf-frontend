import type { BookingStatus, PaymentStatus, Role, SportType } from '@/types';

const bookingStyles: Record<BookingStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  PAID: 'bg-blue-100 text-blue-800 border-blue-200',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  COMPLETED: 'bg-slate-200 text-slate-800 border-slate-300',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
};

const paymentStyles: Record<PaymentStatus, string> = {
  UNPAID: 'bg-amber-50 text-amber-700 border-amber-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  REFUNDED: 'bg-purple-50 text-purple-700 border-purple-200',
};

const roleStyles: Record<Role, string> = {
  PLAYER: 'bg-sky-100 text-sky-800',
  OWNER: 'bg-purple-100 text-purple-800',
  ADMIN: 'bg-emerald-100 text-emerald-800',
};

const sportLabels: Record<SportType, string> = {
  FOOTBALL: 'Football',
  CRICKET: 'Cricket',
  BADMINTON: 'Badminton',
  TENNIS: 'Tennis',
  BASKETBALL: 'Basketball',
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${bookingStyles[status]}`}
    >
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${paymentStyles[status]}`}
    >
      {status}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleStyles[role]}`}>
      {role}
    </span>
  );
}

export function formatSportType(sport: SportType) {
  return sportLabels[sport] || sport;
}
