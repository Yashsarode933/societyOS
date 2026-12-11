'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth.store';

export const useBranding = () => {
  const { user } = useAuthStore();

  useEffect(() => {
    if (user?.tenant?.primaryColor) {
      document.documentElement.style.setProperty('--primary', user.tenant.primaryColor);
    }
    if (user?.tenant?.secondaryColor) {
      document.documentElement.style.setProperty('--secondary', user.tenant.secondaryColor);
    }
  }, [user?.tenant?.primaryColor, user?.tenant?.secondaryColor]);

  return {
    logoUrl: user?.tenant?.logoUrl,
    primaryColor: user?.tenant?.primaryColor,
    secondaryColor: user?.tenant?.secondaryColor,
  };
};
