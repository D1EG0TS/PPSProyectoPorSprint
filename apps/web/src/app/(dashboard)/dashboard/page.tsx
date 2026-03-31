'use client';

import { useAuthStore } from '@/stores/auth.store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/icons';

export default function DashboardPage() {
  const { user } = useAuthStore();

  const stats = [
    { label: 'Permisos Activos', value: user?.permissions?.length || 0, icon: 'lock' as const },
    { label: 'Nivel de Acceso', value: user?.role?.level || 0, icon: 'shield' as const },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Bienvenido, {user?.firstName}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Has iniciado sesión en el sistema de gestión empresarial de Tecnología Electromecánica y Exproof.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              <Icon name={stat.icon} size={20} className="text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información de tu cuenta</CardTitle>
          <CardDescription>
            Resumen de tu perfil y accesos en el sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Nombre completo</p>
              <p className="text-base">{user?.firstName} {user?.lastName}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Correo electrónico</p>
              <p className="text-base">{user?.email}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Rol</p>
              <p className="text-base">{user?.role?.name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Nivel de acceso</p>
              <p className="text-base">Nivel {user?.role?.level || 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Permisos del sistema</CardTitle>
          <CardDescription>
            Módulos y acciones a las que tienes acceso
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {user?.permissions?.map((permission) => (
              <span
                key={permission}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary dark:bg-primary/20"
              >
                {permission}
              </span>
            )) || (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No tienes permisos adicionales asignados.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
