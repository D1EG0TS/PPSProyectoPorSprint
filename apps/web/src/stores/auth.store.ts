import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "@/lib/api";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: {
    id: string;
    name: string;
    slug: string;
    level: number;
  };
  roleLevel?: number;
  permissions: string[];
}

interface Login2FAState {
  tempToken: string | null;
  expiresIn: number | null;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login2FA: Login2FAState | null;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  setLogin2FA: (state: Login2FAState) => void;
  clearLogin2FA: () => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  updateUser: (user: User) => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true,
      login2FA: null,
      login: (user, accessToken, refreshToken) =>
        set({
          user: {
            ...user,
            roleLevel: user.role.level,
          },
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
          login2FA: null,
        }),
      setLogin2FA: (state) =>
        set({
          login2FA: state,
          isLoading: false,
        }),
      clearLogin2FA: () => set({ login2FA: null }),
      logout: async () => {
        const { accessToken } = get();
        try {
          if (accessToken) {
            await authApi.logout(accessToken);
          }
        } catch {}
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
          login2FA: null,
        });
      },
      setLoading: (isLoading) => set({ isLoading }),
      updateUser: (user) => set({ user }),
      checkAuth: async () => {
        const { accessToken } = get();

        if (!accessToken) {
          try {
            const refreshResponse = (await authApi.refresh()) as {
              success: boolean;
              data: { accessToken: string; user: User };
            };

            if (refreshResponse.success) {
              set({
                accessToken: refreshResponse.data.accessToken,
                user: refreshResponse.data.user,
                isAuthenticated: true,
                isLoading: false,
              });
              return;
            }
          } catch {
            set({ isAuthenticated: false, isLoading: false });
          }
          return;
        }

        try {
          const response = (await authApi.me(accessToken)) as {
            success: boolean;
            data: User;
          };

          if (response.success) {
            set({
              user: response.data,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            await get().logout();
          }
        } catch {
          try {
            const refreshResponse = (await authApi.refresh()) as {
              success: boolean;
              data: { accessToken: string; user: User };
            };

            if (refreshResponse.success) {
              set({
                accessToken: refreshResponse.data.accessToken,
                user: refreshResponse.data.user,
                isAuthenticated: true,
                isLoading: false,
              });
            } else {
              await get().logout();
            }
          } catch {
            await get().logout();
          }
        }
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
