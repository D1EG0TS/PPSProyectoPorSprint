'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Icon } from '@/components/icons';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

const routeTitles: Record<string, string> = {
  dashboard: 'Inicio',
  inventory: 'Inventario',
  'inventory-products': 'Productos',
  'inventory-categories': 'Categorías',
  'inventory-movements': 'Movimientos',
  warehouse: 'Almacén',
  'warehouse-locations': 'Ubicaciones',
  'warehouse-transfers': 'Transferencias',
  assets: 'Activos',
  'assets-list': 'Listado',
  'assets-maintenance': 'Mantenimiento',
  vehicles: 'Flota Vehicular',
  'vehicles-list': 'Vehículos',
  'vehicles-assignments': 'Asignaciones',
  'vehicles-maintenance': 'Mantenimiento',
  epp: 'EPP',
  'epp-inventory': 'Inventario EPP',
  'epp-requests': 'Solicitudes',
  'epp-distribution': 'Distribución',
  requests: 'Solicitudes',
  'requests-list': 'Mis Solicitudes',
  'requests-new': 'Nueva Solicitud',
  reports: 'Reportes',
  catalog: 'Catálogo',
  users: 'Usuarios',
  'users-list': 'Listado',
  'users-roles': 'Roles',
  settings: 'Configuración',
  'settings-general': 'General',
  'settings-notifications': 'Notificaciones',
  'settings-security': 'Seguridad',
  audit: 'Auditoría',
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);
  
  const breadcrumbs: BreadcrumbItem[] = segments.map((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/');
    const label = routeTitles[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
    
    return {
      label,
      href: index < segments.length - 1 ? href : undefined,
    };
  });

  if (breadcrumbs.length <= 1) {
    return (
      <div className="py-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {routeTitles[segments[0]] || 'Inicio'}
        </h1>
      </div>
    );
  }

  return (
    <div className="py-4">
      <nav className="flex items-center space-x-2 text-sm overflow-x-auto">
        <Link
          href="/dashboard"
          className="flex items-center text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 whitespace-nowrap"
        >
          <Icon name="home" size={14} className="mr-1" />
          Inicio
        </Link>
        
        {breadcrumbs.map((crumb, index) => (
          <div key={index} className="flex items-center space-x-2">
            <span className="text-gray-400">/</span>
            {crumb.href ? (
              <Link
                href={crumb.href}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 whitespace-nowrap"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                {crumb.label}
              </span>
            )}
          </div>
        ))}
      </nav>
      
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">
        {breadcrumbs[breadcrumbs.length - 1]?.label}
      </h1>
    </div>
  );
}
