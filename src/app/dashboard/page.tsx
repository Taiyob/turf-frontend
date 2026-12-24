'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getDashboardPathByRole, useAuth } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';

function DashboardRedirectInner() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.replace(getDashboardPathByRole(user.role));
    }
  }, [user, router]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-600">
      <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      <p className="text-sm font-medium">Opening your role dashboard...</p>
    </div>
  );
}

export default function DashboardIndexPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-slate-500">Loading...</div>}>
      <ProtectedRoute>
        <DashboardRedirectInner />
      </ProtectedRoute>
    </Suspense>
  );
}
