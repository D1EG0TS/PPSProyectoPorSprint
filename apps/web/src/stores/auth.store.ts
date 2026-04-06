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
  permissions: string[];
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User, accessToken: string, refreshToken: string) => void;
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
      login: (user, accessToken, refreshToken) =>
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
        }),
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
        });
      },
      setLoading: (isLoading) => set({ isLoading }),
      updateUser: (user) => set({ user }),
      checkAuth: async () => {
        const { accessToken, isAuthenticated } = get();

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
            data: { user: User };
          };

          if (response.success) {
            set({
              user: response.data.user,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            await get().logout();
          }
        } catch {
          if (isAuthenticated) {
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
          } else {
            set({ isAuthenticated: false, isLoading: false });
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
