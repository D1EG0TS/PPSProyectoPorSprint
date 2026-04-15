"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useLayoutStore } from "@/stores/layout.store";
import { useAuthStore } from "@/stores/auth.store";
import { menuConfig, filterMenuByPermissions, MenuItem } from "@/config/menu";
import { Icon, IconName } from "@/components/icons";

// Definición de secciones del menú
interface MenuSection {
  title: string;
  items: MenuItem[];
}

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, sidebarOpen, setSidebarOpen } = useLayoutStore();
  const { user } = useAuthStore();

  const permissions = user?.permissions || [];
  const roleLevel = user?.roleLevel ?? user?.role?.level;

  const filteredMenu = useMemo(
    () => filterMenuByPermissions(menuConfig, permissions, roleLevel),
    [permissions, roleLevel],
  );

  // Organizar menú en secciones
  const menuSections: MenuSection[] = useMemo(() => {
    const sections: MenuSection[] = [
      {
        title: "Principal",
        items: filteredMenu.filter((item) =>
          ["dashboard", "catalog"].includes(item.id),
        ),
      },
      {
        title: "Inventario y Almacén",
        items: filteredMenu.filter((item) =>
          ["inventory", "warehouse", "assets", "requests"].includes(item.id),
        ),
      },
      {
        title: "Operaciones",
        items: filteredMenu.filter((item) => ["vehicles"].includes(item.id)),
      },
      {
        title: "Reportes y Análisis",
        items: filteredMenu.filter((item) =>
          ["reports", "audit"].includes(item.id),
        ),
      },
      {
        title: "Administración",
        items: filteredMenu.filter((item) =>
          ["users", "settings"].includes(item.id),
        ),
      },
    ];

    // Filtrar secciones vacías
    return sections.filter((section) => section.items.length > 0);
  }, [filteredMenu]);

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-screen bg-white border-r border-gray-200 transition-all duration-300 ease-in-out flex flex-col",
          "dark:bg-gray-900 dark:border-gray-700",
          sidebarCollapsed ? "w-[70px]" : "w-[280px]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
          {sidebarCollapsed ? (
            <span className="text-xl font-bold text-primary mx-auto">E</span>
          ) : (
            <span className="text-xl font-bold text-primary">ExProof</span>
          )}
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
            aria-label="Cerrar menú"
          >
            <Icon name="x" size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin">
          {menuSections.map((section, sectionIndex) => (
            <div
              key={`${section.title}-${sectionIndex}`}
              className={cn("mb-4", sectionIndex > 0 && "mt-6")}
            >
              {!sidebarCollapsed && (
                <h3 className="px-3 mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {section.title}
                </h3>
              )}
              {sidebarCollapsed && sectionIndex > 0 && (
                <div className="mx-3 mb-2 border-t border-gray-200 dark:border-gray-700" />
              )}
              <ul className="space-y-1">
                {section.items.map((item) => (
                  <SidebarItem
                    key={item.id}
                    item={item}
                    pathname={pathname}
                    collapsed={sidebarCollapsed}
                  />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          {!sidebarCollapsed && (
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              ExProof v1.0.0
            </p>
          )}
        </div>
      </aside>
    </>
  );
}

interface SidebarItemProps {
  item: MenuItem;
  pathname: string;
  collapsed: boolean;
  level?: number;
}

function SidebarItem({
  item,
  pathname,
  collapsed,
  level = 0,
}: SidebarItemProps) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = item.children && item.children.length > 0;

  const isActive = item.route ? pathname === item.route : false;
  const isParentActive =
    item.children?.some(
      (child) =>
        pathname === child.route ||
        (child.route && pathname.startsWith(child.route + "/")),
    ) || false;

  useState(() => {
    if (isParentActive && !expanded) {
      setExpanded(true);
    }
  });

  if (hasChildren) {
    return (
      <li className="relative">
        <button
          onClick={() => setExpanded(!expanded)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200",
            "hover:bg-gray-100 dark:hover:bg-gray-800",
            (isActive || isParentActive) &&
              "bg-primary/10 text-primary dark:bg-primary/20",
            !isActive && !isParentActive && "text-gray-700 dark:text-gray-300",
          )}
          style={{ paddingLeft: `${12 + level * 16}px` }}
          aria-expanded={expanded}
        >
          <Icon
            name={item.icon as IconName}
            size={20}
            className="flex-shrink-0"
          />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              <Icon
                name={expanded ? "chevron-down" : "chevron-right"}
                size={16}
                className={cn(
                  "transition-transform duration-200",
                  expanded && "rotate-180",
                )}
              />
            </>
          )}
          {collapsed && (
            <div className="absolute left-full top-0 ml-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 min-w-[180px] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 hidden lg:block">
              <div className="px-3 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                {item.label}
              </div>
              {item.children?.map((child) => (
                <Link
                  key={child.id}
                  href={child.route || "#"}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <Icon name={child.icon as IconName} size={16} />
                  {child.label}
                </Link>
              ))}
            </div>
          )}
        </button>

        {!collapsed && expanded && hasChildren && (
          <ul className="mt-1 space-y-1">
            {item.children?.map((child) => (
              <SidebarItem
                key={child.id}
                item={child}
                pathname={pathname}
                collapsed={collapsed}
                level={level + 1}
              />
            ))}
          </ul>
        )}
      </li>
    );
  }

  if (!item.route) return null;

  return (
    <li className="relative group">
      <Link
        href={item.route}
        onClick={() => {
          if (typeof window !== "undefined" && window.innerWidth < 1024) {
            useLayoutStore.getState().setSidebarOpen(false);
          }
        }}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200",
          "hover:bg-gray-100 dark:hover:bg-gray-800",
          isActive && "bg-primary/10 text-primary dark:bg-primary/20",
          !isActive && "text-gray-700 dark:text-gray-300",
        )}
        style={{ paddingLeft: `${12 + level * 16}px` }}
        aria-current={isActive ? "page" : undefined}
      >
        <Icon
          name={item.icon as IconName}
          size={20}
          className="flex-shrink-0"
        />
        {!collapsed && <span>{item.label}</span>}
      </Link>

      {collapsed && (
        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-3 py-2 rounded-lg text-sm whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none hidden lg:block">
          {item.label}
        </div>
      )}
    </li>
  );
}
