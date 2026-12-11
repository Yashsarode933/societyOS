'use client';

import { create } from 'zustand';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (n: Notification) => void;
  setNotifications: (ns: Notification[], unreadCount: number) => void;
  markAllRead: () => void;
}

export const useNotificationStore = create<NotificationStore>((set) => ({
  notifications: [],
  unreadCount: 0,
  addNotification: (n) =>
    set((state) => {
      // Prevent duplicate notifications with the same ID
      if (state.notifications.some((existing) => existing.id === n.id)) {
        return state;
      }
      return {
        notifications: [n, ...state.notifications],
        unreadCount: state.unreadCount + (n.isRead ? 0 : 1),
      };
    }),
  setNotifications: (notifications, unreadCount) => set({ notifications, unreadCount }),
  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    })),
}));
