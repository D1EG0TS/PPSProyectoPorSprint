"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  registerRequestSchema,
  registerVerifySchema,
  type RegisterRequestInput,
  type RegisterVerifyInput,
} from "@exproof/schemas";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { Button } from "@exproof/ui";
import { Input } from "@exproof/ui";
import { Label } from "@exproof/ui";
import { PasswordInput } from "@exproof/ui";
import { Alert, AlertDescription } from "@exproof/ui";
import { AuthCard } from "@/components/auth/auth-card";
import { Spinner } from "@exproof/ui";

type Step = "request" | "verify";

interface RequestFormData {
  firstName: string;
  lastName: string;
  email: string;
}

interface VerifyFormData {
  code: string;
  password: string;
}

export default function RegisterPage() {
  const [step, setStep] = useState<Step>("request");
  const [requestData, setRequestData] = useState<RequestFormData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const requestForm = useForm<RequestFormData>({
    resolver: zodResolver(registerRequestSchema),
  });

  const verifyForm = useForm<VerifyFormData>({
    resolver: zodResolver(registerVerifySchema),
  });

  const handleRequestSubmit = async (data: RequestFormData) => {
    setError(null);
    setIsLoading(true);

    try {
      const response = (await authApi.registerRequest(data)) as {
        success: boolean;
        message?: string;
        devCode?: string;
      };

      if (response.success) {
        setRequestData(data);
        setDevCode(response.devCode || null);
        setStep("verify");

        if (response.devCode) {
          console.log(`[DEV] Código de verificación: ${response.devCode}`);
        }
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al enviar solicitud";
      if (err instanceof Error && err.message.includes("INVALID_DOMAIN")) {
        setError("Solo se permiten correos con dominio @exprooftecmx.com");
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySubmit = async (data: VerifyFormData) => {
    if (!requestData) return;

    setError(null);
    setIsLoading(true);

    try {
      const response = (await authApi.registerVerify({
        email: requestData.email,
        code: data.code,
        password: data.password,
      })) as {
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
            refreshToken: string;
          };
        };
      };

      if (response.success) {
        login(
          {
            ...response.data.user,
            permissions: response.data.user.permissions || [],
          },
          response.data.tokens.accessToken,
          response.data.tokens.refreshToken,
        );
        window.location.href = "/dashboard";
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Error al verificar";

      if (err instanceof Error && err.message.includes("INVALID_CODE")) {
        setError("Código de verificación inválido");
      } else if (err instanceof Error && err.message.includes("MAX_ATTEMPTS")) {
        setError(
          "Has excedido el número máximo de intentos. Solicita un nuevo código.",
        );
        setStep("request");
        setRequestData(null);
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setStep("request");
    setRequestData(null);
    setDevCode(null);
    setError(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <AuthCard
        title={step === "request" ? "Crear Cuenta" : "Verificar Email"}
        description={
          step === "request"
            ? "Ingresa tus datos para comenzar el registro"
            : `Hemos enviado un código a ${requestData?.email}`
        }
      >
        <AnimatePresence mode="wait">
          {step === "request" ? (
            <motion.form
              key="request-form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={requestForm.handleSubmit(handleRequestSubmit)}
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Nombre</Label>
                  <Input
                    id="firstName"
                    placeholder="Juan"
                    {...requestForm.register("firstName")}
                    disabled={isLoading}
                    className="h-11"
                  />
                  {requestForm.formState.errors.firstName && (
                    <p className="text-sm text-destructive">
                      {requestForm.formState.errors.firstName.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Apellido</Label>
                  <Input
                    id="lastName"
                    placeholder="Pérez"
                    {...requestForm.register("lastName")}
                    disabled={isLoading}
                    className="h-11"
                  />
                  {requestForm.formState.errors.lastName && (
                    <p className="text-sm text-destructive">
                      {requestForm.formState.errors.lastName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Correo electrónico</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="correo@exprooftecmx.com"
                  {...requestForm.register("email")}
                  disabled={isLoading}
                  className="h-11"
                />
                {requestForm.formState.errors.email && (
                  <p className="text-sm text-destructive">
                    {requestForm.formState.errors.email.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Solo se permiten correos con dominio @exprooftecmx.com
                </p>
              </div>

              <Button
                type="submit"
                className="w-full h-11"
                disabled={isLoading}
              >
                {isLoading ? <Spinner size="sm" /> : "Continuar"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                ¿Ya tienes cuenta?{" "}
                <Link
                  href="/login"
                  className="text-primary hover:underline font-medium"
                >
                  Inicia sesión
                </Link>
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="verify-form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              onSubmit={verifyForm.handleSubmit(handleVerifySubmit)}
              className="space-y-5"
            >
              {devCode && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Alert variant="info">
                    <AlertDescription>
                      <strong>[DEV]</strong> Tu código es:{" "}
                      <span className="font-mono text-lg">{devCode}</span>
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}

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
                <Label htmlFor="code">Código de verificación</Label>
                <Input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="123456"
                  maxLength={6}
                  {...verifyForm.register("code")}
                  disabled={isLoading}
                  className="h-11 text-center text-2xl tracking-widest font-mono"
                />
                {verifyForm.formState.errors.code && (
                  <p className="text-sm text-destructive">
                    {verifyForm.formState.errors.code.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Ingresa el código de 6 dígitos que enviamos a tu correo
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <PasswordInput
                  id="password"
                  placeholder="••••••••"
                  {...verifyForm.register("password")}
                  disabled={isLoading}
                  className="h-11"
                />
                {verifyForm.formState.errors.password && (
                  <p className="text-sm text-destructive">
                    {verifyForm.formState.errors.password.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Mínimo 8 caracteres, incluyendo mayúsculas y números
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 h-11"
                  onClick={handleBack}
                  disabled={isLoading}
                >
                  Atrás
                </Button>
                <Button
                  type="submit"
                  className="flex-1 h-11"
                  disabled={isLoading}
                >
                  {isLoading ? <Spinner size="sm" /> : "Crear cuenta"}
                </Button>
              </div>

              <p className="text-center text-sm text-muted-foreground">
                ¿No recibiste el código?{" "}
                <button
                  type="button"
                  onClick={handleBack}
                  className="text-primary hover:underline font-medium"
                >
                  Solicitar de nuevo
                </button>
              </p>
            </motion.form>
          )}
        </AnimatePresence>
      </AuthCard>
    </div>
  );
}
