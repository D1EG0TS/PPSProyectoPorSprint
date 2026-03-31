"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@exproof/ui";
import { Alert, AlertDescription } from "@exproof/ui";
import { AuthCard } from "@/components/auth/auth-card";
import { Spinner } from "@exproof/ui";
import { api } from "@/lib/api";

function VerifyEmailContent() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      setError("Token de verificación no proporcionado");
      setIsLoading(false);
      return;
    }

    api
      .post("/auth/verify-email", { token })
      .then(() => {
        setIsVerified(true);
        setIsLoading(false);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Error al verificar el correo",
        );
        setIsLoading(false);
      });
  }, [token]);

  if (isLoading) {
    return (
      <AuthCard
        title="Verificando..."
        description="Por favor espera mientras verificamos tu correo"
        showAnimation={false}
      >
        <div className="flex justify-center py-4">
          <Spinner size="lg" />
        </div>
      </AuthCard>
    );
  }

  if (!isVerified) {
    return (
      <AuthCard
        title="Verificación fallida"
        description="No pudimos verificar tu correo electrónico"
        showAnimation={false}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-4"
        >
          <div className="mx-auto w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <p className="text-muted-foreground">{error}</p>
          <Button asChild className="w-full mt-4">
            <Link href="/login">Volver al inicio de sesión</Link>
          </Button>
        </motion.div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="¡Correo verificado!"
      description="Tu correo electrónico ha sido verificado exitosamente"
      showAnimation={false}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-4"
      >
        <div className="mx-auto w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-green-600 dark:text-green-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <p className="text-muted-foreground">
          Ahora puedes acceder a tu cuenta y comenzar a usar ExProof.
        </p>
        <Button asChild className="w-full mt-4">
          <Link href="/login">Ir al inicio de sesión</Link>
        </Button>
      </motion.div>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Suspense
        fallback={
          <AuthCard
            title="Cargando..."
            description="Por favor espera"
            showAnimation={false}
          >
            <div className="flex justify-center py-4">
              <Spinner size="lg" />
            </div>
          </AuthCard>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
