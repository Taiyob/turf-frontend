export type Role = 'PLAYER' | 'OWNER' | 'ADMIN';
export type SportType = 'FOOTBALL' | 'CRICKET' | 'BADMINTON' | 'TENNIS' | 'BASKETBALL';
export type BookingStatus = 'PENDING' | 'PAID' | 'APPROVED' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  phone?: string | null;
  role: Role;
  isBlocked: boolean;
  authProvider: string;
  createdAt: string;
  _count?: {
    turfs: number;
    bookings: number;
  };
}

export interface Turf {
  id: string;
  name: string;
  description: string;
  sportType: SportType;
  city: string;
  address: string;
  pricePerHour: number;
  imageUrl: string;
  amenities: string[];
  openTime: string;
  closeTime: string;
  isActive: boolean;
  ownerId: string;
  owner?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  _count?: {
    bookings: number;
  };
  createdAt: string;
}

export interface TurfDetails extends Turf {
  date: string;
  allSlots: string[];
  bookedSlots: string[];
}

export interface Payment {
  id: string;
  bookingId: string;
  userId: string;
  amount: number;
  currency: string;
  stripeSessionId?: string | null;
  stripePaymentIntentId?: string | null;
  status: PaymentStatus;
  paidAt?: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  booking?: {
    id: string;
    bookingDate: string;
    timeSlot: string;
    status: BookingStatus;
    turf?: {
      id: string;
      name: string;
      city: string;
      sportType: SportType;
    };
  };
}

export interface Booking {
  id: string;
  turfId: string;
  playerId: string;
  bookingDate: string;
  timeSlot: string;
  totalAmount: number;
  notes?: string | null;
  status: BookingStatus;
  createdAt: string;
  turf: {
    id: string;
    name: string;
    sportType: SportType;
    city: string;
    address: string;
    pricePerHour: number;
    imageUrl: string;
    ownerId: string;
  };
  player: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  payment?: Payment | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
