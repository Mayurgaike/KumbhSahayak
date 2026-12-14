import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      user: null, // { id, name, role, zoneId, ... }
      token: null,
      refreshToken: null,
      isAuthenticated: false,

      login: (userData, token, refreshToken = null) => {
        set((state) => ({
          user: userData,
          token,
          refreshToken: refreshToken !== null ? refreshToken : state.refreshToken,
          isAuthenticated: true,
        }));
      },

      logout: () => {
        set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
      },

      setUser: (userData) => {
        set({ user: userData });
      },

      setToken: (token) => {
        set({ token });
      },
    }),
    {
      name: 'auth-storage', // name of item in localStorage
    }
  )
);

export default useAuthStore;
