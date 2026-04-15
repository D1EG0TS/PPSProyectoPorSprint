"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icons";

interface Request {
  id: string;
  requestNumber: string;
  quantity: number;
  project?: string;
  requiredDate?: string;
  reason: string;
  priority: string;
  status: string;
  createdAt: string;
  item?: {
    name: string;
    sku: string;
  };
}

export default function RequestsPage() {
  const router = useRouter();
  const { user, accessToken, isAuthenticated } = useAuthStore();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    loadRequests();
  }, [isAuthenticated]);

  const loadRequests = async () => {
    if (!accessToken) return;
    try {
      const response = await fetch("/api/requests", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setRequests(data.data);
      }
    } catch (err) {
      console.error("Error loading requests:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; color: string }> = {
      PENDING: { label: "Pendiente", color: "bg-yellow-500" },
      APPROVED: { label: "Aprobada", color: "bg-green-500" },
      REJECTED: { label: "Rechazada", color: "bg-red-500" },
      FULFILLED: { label: "Cumplida", color: "bg-blue-500" },
      CANCELLED: { label: "Cancelada", color: "bg-gray-500" },
    };
    return badges[status] || { label: status, color: "bg-gray-500" };
  };

  const getPriorityBadge = (priority: string) => {
    const badges: Record<string, { label: string; color: string }> = {
      LOW: { label: "Baja", color: "bg-gray-400" },
      NORMAL: { label: "Normal", color: "bg-blue-400" },
      HIGH: { label: "Alta", color: "bg-orange-500" },
      CRITICAL: { label: "Crítica", color: "bg-red-600" },
    };
    return badges[priority] || { label: priority, color: "bg-gray-400" };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Icon name="loader" className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Mis Solicitudes</h1>
          <p className="text-muted-foreground">
            Historial de solicitudes de materiales, herramientas y EPP
          </p>
        </div>
        <Button onClick={() => router.push("/requests/new")}>
          <Icon name="plus" className="mr-2 h-4 w-4" />
          Nueva Solicitud
        </Button>
      </div>

      {requests.length > 0 ? (
        <div className="space-y-4">
          {requests.map((request) => {
            const statusBadge = getStatusBadge(request.status);
            const priorityBadge = getPriorityBadge(request.priority);
            return (
              <Card
                key={request.id}
                className="hover:shadow-md transition-shadow"
              >
                <CardContent className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-muted-foreground">
                          {request.requestNumber}
                        </span>
                        <span
                          className={`${statusBadge.color} text-white text-xs px-2 py-1 rounded-full`}
                        >
                          {statusBadge.label}
                        </span>
                        <span
                          className={`${priorityBadge.color} text-white text-xs px-2 py-1 rounded-full`}
                        >
                          {priorityBadge.label}
                        </span>
                      </div>
                      <h3 className="font-semibold">{request.item?.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        SKU: {request.item?.sku} | Cantidad: {request.quantity}
                      </p>
                      {request.project && (
                        <p className="text-sm">Proyecto: {request.project}</p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        Fecha:{" "}
                        {new Date(request.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/requests/${request.id}`)}
                      >
                        Ver Detalle
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Icon
              name="file-text"
              className="h-16 w-16 text-muted-foreground mx-auto mb-4"
            />
            <h3 className="text-lg font-medium mb-2">No tienes solicitudes</h3>
            <p className="text-muted-foreground mb-6">
              Crea tu primera solicitud de materiales, herramientas o EPP
            </p>
            <Button onClick={() => router.push("/requests/new")}>
              <Icon name="plus" className="mr-2 h-4 w-4" />
              Nueva Solicitud
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
