'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';

/** Wait for persisted auth, then validate session via cookie-backed /auth/me. */
export const useAuthHydration = () => {
  const [hydrated, setHydrated] = useState(false);
  const { clearAuth } = useAuthStore();

  useEffect(() => {
    const finish = () => setHydrated(true);
    const unsub = useAuthStore.persist.onFinishHydration(finish);
    if (useAuthStore.persist.hasHydrated()) finish();
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    let cancelled = false;

    api
      .get('/auth/me')
      .then(({ data }) => {
        if (cancelled) return;
        const profile = data.data as {
          id: string;
          email: string;
          firstName: string;
          lastName: string;
          role: string;
          tenantId: string;
          flatNumber?: string;
          tenant?: { name: string; slug: string; logoUrl?: string };
        };
        const store = useAuthStore.getState();
        if (store.isAuthenticated && store.user) {
          store.updateUser({ ...profile, tenant: profile.tenant });
        } else {
          store.setAuth({
            id: profile.id,
            email: profile.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
            role: profile.role,
            tenantId: profile.tenantId,
            flatNumber: profile.flatNumber,
            tenant: profile.tenant,
          });
        }
      })
      .catch((error: { response?: { status?: number } }) => {
        if (cancelled) return;
        if (error.response?.status === 401) clearAuth();
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, clearAuth]);

  return hydrated;
};
