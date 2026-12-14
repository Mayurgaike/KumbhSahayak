import { create } from 'zustand';

/**
 * Stores live and hydrated user notifications for the top-right notification bell.
 */
const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,

  setNotifications: (items = []) =>
    set((state) => {
      const readSet = new Set(
        state.notifications.filter((n) => n.read).map((n) => n.id)
      );
      const merged = items.map((item) => ({
        ...item,
        read: Boolean(item.read) || readSet.has(item.id),
      }));
      return {
        notifications: merged,
        unreadCount: merged.filter((n) => !n.read).length,
      };
    }),

  addNotification: (item) =>
    set((state) => {
      if (!item || !item.id) return state;
      const existingIdx = state.notifications.findIndex((n) => n.id === item.id);
      const nextItem = { ...item, read: false };
      let updated;
      if (existingIdx >= 0) {
        updated = [...state.notifications];
        updated[existingIdx] = nextItem;
      } else {
        updated = [nextItem, ...state.notifications].slice(0, 30);
      }
      return {
        notifications: updated,
        unreadCount: updated.filter((n) => !n.read).length,
      };
    }),

  markRead: (id) =>
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      return {
        notifications: updated,
        unreadCount: updated.filter((n) => !n.read).length,
      };
    }),

  markAllRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),

  clearAll: () => set({ notifications: [], unreadCount: 0 }),
}));

export default useNotificationStore;
