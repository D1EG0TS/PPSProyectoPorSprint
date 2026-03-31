'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/icons';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

const settingsSections = [
  {
    title: 'General',
    description: 'Configuración general de la aplicación',
    href: '/settings/general',
    icon: 'sliders' as const,
    permission: 'settings:read',
  },
  {
    title: 'Mi Perfil',
    description: 'Actualiza tu información personal',
    href: '/settings/profile',
    icon: 'user' as const,
    permission: null,
  },
  {
    title: 'Seguridad',
    description: 'Cambiar contraseña y seguridad de la cuenta',
    href: '/settings/security',
    icon: 'lock' as const,
    permission: 'settings:read',
  },
  {
    title: 'Notificaciones',
    description: 'Configurar preferencias de notificaciones',
    href: '/settings/notifications',
    icon: 'bell' as const,
    permission: 'settings:read',
  },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const permissions = user?.permissions || [];

  const filteredSections = settingsSections.filter(
    (section) => !section.permission || permissions.includes(section.permission)
  );

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
        Configuración
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSections.map((section) => (
          <Link key={section.href} href={section.href}>
            <Card className={cn(
              'hover:border-primary/50 dark:hover:border-primary/50 transition-colors cursor-pointer',
              'hover:shadow-md'
            )}>
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Icon name={section.icon} size={24} className="text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base">{section.title}</CardTitle>
                  <CardDescription>{section.description}</CardDescription>
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
