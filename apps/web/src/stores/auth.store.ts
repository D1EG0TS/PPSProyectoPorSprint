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

        // DEBUG: Log cookie state
        console.log("[AUTH DEBUG] checkAuth called");
        console.log(
          "[AUTH DEBUG] Stored accessToken:",
          accessToken ? "exists" : "null",
        );
        console.log("[AUTH DEBUG] Stored isAuthenticated:", isAuthenticated);
        console.log("[AUTH DEBUG] Document cookies:", document.cookie);

        if (!accessToken) {
          console.log("[AUTH DEBUG] No accessToken, attempting refresh...");
          try {
            const refreshResponse = (await authApi.refresh()) as {
              success: boolean;
              data: { accessToken: string; user: User };
            };
            console.log("[AUTH DEBUG] Refresh response:", refreshResponse);

            if (refreshResponse.success) {
              set({
                accessToken: refreshResponse.data.accessToken,
                user: refreshResponse.data.user,
                isAuthenticated: true,
                isLoading: false,
              });
              console.log("[AUTH DEBUG] Refresh successful, authenticated");
              return;
            }
          } catch (refreshError) {
            console.log("[AUTH DEBUG] Refresh failed:", refreshError);
          }
          set({ isAuthenticated: false, isLoading: false });
          return;
        }

        try {
          console.log("[AUTH DEBUG] Attempting /auth/me with token...");
          const response = (await authApi.me(accessToken)) as {
            success: boolean;
            data: { user: User };
          };
          console.log("[AUTH DEBUG] /auth/me response:", response);

          if (response.success) {
            set({
              user: response.data.user,
              isAuthenticated: true,
              isLoading: false,
            });
            console.log("[AUTH DEBUG] Token valid, authenticated");
          } else {
            console.log(
              "[AUTH DEBUG] /auth/me returned success=false, logging out",
            );
            await get().logout();
          }
        } catch (meError) {
          console.log("[AUTH DEBUG] /auth/me failed:", meError);
          if (isAuthenticated) {
            console.log(
              "[AUTH DEBUG] Was authenticated, attempting refresh...",
            );
            try {
              const refreshResponse = (await authApi.refresh()) as {
                success: boolean;
                data: { accessToken: string; user: User };
              };
              console.log("[AUTH DEBUG] Refresh response:", refreshResponse);

              if (refreshResponse.success) {
                set({
                  accessToken: refreshResponse.data.accessToken,
                  user: refreshResponse.data.user,
                  isAuthenticated: true,
                  isLoading: false,
                });
                console.log("[AUTH DEBUG] Refresh successful");
              } else {
                console.log("[AUTH DEBUG] Refresh failed, logging out");
                await get().logout();
              }
            } catch (refreshError) {
              console.log("[AUTH DEBUG] Refresh error:", refreshError);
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
