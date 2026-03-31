import "@testing-library/jest-dom";
import { vi } from "vitest";
import React from "react";

global.React = React;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => ({
    get: vi.fn(),
  }),
  usePathname: () => "/",
}));

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: () => ({
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    setLoading: vi.fn(),
    updateUser: vi.fn(),
    checkAuth: vi.fn(),
  }),
}));

global.fetch = vi.fn();
