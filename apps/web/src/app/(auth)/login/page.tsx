"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { loginSchema, type LoginInput } from "@exproof/schemas";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@exproof/ui";
import { Input } from "@exproof/ui";
import { Label } from "@exproof/ui";
import { PasswordInput } from "@exproof/ui";
import { Alert, AlertDescription } from "@exproof/ui";
import { AuthCard } from "@/components/auth/auth-card";
import { Spinner } from "@exproof/ui";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const router = useRouter();
  const { login, setLogin2FA, clearLogin2FA } = useAuthStore();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const twoFAForm = useForm<{ code: string }>({
    defaultValues: { code: "" },
  });

  useEffect(() => {
    const savedLogin2FA = useAuthStore.getState().login2FA;
    if (savedLogin2FA?.tempToken) {
      setTempToken(savedLogin2FA.tempToken);
      setRequires2FA(true);
      setCountdown(savedLogin2FA.expiresIn || null);
    }

    return () => {
      clearLogin2FA();
    };
  }, [clearLogin2FA]);

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          clearLogin2FA();
          setRequires2FA(false);
          setTempToken(null);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown, clearLogin2FA]);

  const onSubmitCredentials = async (data: LoginInput) => {
    setError(null);
    setIsLoading(true);

    try {
      const response = (await authApi.login(data.email, data.password)) as {
        success: boolean;
        requires2FA?: boolean;
        tempToken?: string;
        expiresIn?: number;
        data?: {
          user: {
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
            permissions?: string[];
          };
          tokens: {
            accessToken: string;
          };
        };
      };

      if (response.requires2FA && response.tempToken) {
        setTempToken(response.tempToken);
        setRequires2FA(true);
        setCountdown(response.expiresIn || 300);
        setLogin2FA({
          tempToken: response.tempToken,
          expiresIn: response.expiresIn || 300,
        });
      } else if (response.success && response.data) {
        login(
          {
            ...response.data.user,
            permissions: response.data.user.permissions || [],
            roleLevel: response.data.user.role?.level ?? 999,
          },
          response.data.tokens.accessToken,
          "",
        );
        router.push("/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit2FA = async (data: { code: string }) => {
    if (!tempToken) {
      setError("Sesión expirada. Por favor inicia sesión nuevamente.");
      setRequires2FA(false);
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const response = (await authApi.login2FA(tempToken, data.code)) as {
        success: boolean;
        data: {
          user: {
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
            permissions?: string[];
          };
          tokens: {
            accessToken: string;
          };
        };
      };

      if (response.success) {
        clearLogin2FA();
        login(
          {
            ...response.data.user,
            permissions: response.data.user.permissions || [],
          },
          response.data.tokens.accessToken,
          "",
        );
        router.push("/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Código de verificación inválido",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    clearLogin2FA();
    setRequires2FA(false);
    setTempToken(null);
    setCountdown(null);
    setError(null);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <AuthCard
        title="ExProof"
        description={
          requires2FA
            ? "Ingresa el código de verificación de tu app de autenticación"
            : "Ingresa tus credenciales para acceder"
        }
      >
        <AnimatePresence mode="wait">
          {!requires2FA ? (
            <motion.form
              key="credentials-form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={form.handleSubmit(onSubmitCredentials)}
              className="space-y-5"
            >
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Alert variant="error">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </motion.div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  {...form.register("email")}
                  disabled={isLoading}
                  className="h-11"
                />
                {form.formState.errors.email && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Contraseña</Label>
                  <Link
                    href="/forgot-password"
                    className="text-sm text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <PasswordInput
                  id="password"
                  placeholder="••••••••"
                  {...form.register("password")}
                  disabled={isLoading}
                  className="h-11"
                />
                {form.formState.errors.password && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full h-11"
                disabled={isLoading}
              >
                {isLoading ? <Spinner size="sm" /> : "Iniciar sesión"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                ¿No tienes cuenta?{" "}
                <Link
                  href="/register"
                  className="text-primary hover:underline font-medium"
                >
                  Regístrate
                </Link>
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="2fa-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onSubmit={twoFAForm.handleSubmit(onSubmit2FA)}
              className="space-y-5"
            >
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Alert variant="error">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </motion.div>
              )}

              {countdown !== null && (
                <div className="text-center text-sm text-muted-foreground">
                  El código expira en{" "}
                  <span className="font-mono font-semibold">
                    {formatTime(countdown)}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="code">Código de verificación</Label>
                <Input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="000000"
                  {...twoFAForm.register("code")}
                  disabled={isLoading}
                  className="h-11 text-center text-2xl tracking-widest font-mono"
                />
                {twoFAForm.formState.errors.code && (
                  <p className="text-sm text-destructive">
                    {twoFAForm.formState.errors.code.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full h-11"
                disabled={isLoading}
              >
                {isLoading ? <Spinner size="sm" /> : "Verificar"}
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={handleBack}
                disabled={isLoading}
              >
                Volver al inicio de sesión
              </Button>
            </motion.form>
          )}
        </AnimatePresence>
      </AuthCard>
    </div>
  );
}
