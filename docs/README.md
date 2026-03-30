# ExProof - Sistema de Gestión Empresarial

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Stack](https://img.shields.io/badge/Stack-TypeScript-orange.svg)
![Methodology](https://img.shields.io/badge/Methodology-Scrum-purple.svg)

Sistema completo de administración multiplataforma para **Tecnología Electromecánica y Exproof**, desarrollado bajo metodología **Scrum** con entregas por fases.

## Tabla de Contenidos

- [Descripción](#descripción)
- [Objetivos](#objetivos)
- [Características](#características)
- [Stack Tecnológico](#stack-tecnológico)
- [Roles y Permisos](#roles-y-permisos)
- [Módulos del Sistema](#módulos-del-sistema)
- [Roadmap de Desarrollo](#roadmap-de-desarrollo)
- [Primeros Pasos](#primeros-pasos)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Despliegue](#despliegue)
- [Documentación](#documentación)

---

## Descripción

ExProof es una plataforma de administración empresarial diseñada para optimizar los procesos operativos de **Tecnología Electromecánica y Exproof**. El sistema proporciona una solución centralizada para gestionar los recursos más importantes de la organización, con énfasis en:

- **Trazabilidad Total**: Registro digital ininterrumpido de movimientos
- **Centralización**: Un solo lugar para gestionar todos los activos
- **Flexibilidad**: Arquitectura modular que permite cambios según necesidades del cliente
- **Multiplataforma**: Accesible desde web y dispositivos móviles

### Metodología de Desarrollo

El proyecto se desarrolla bajo **Scrum** con sprints de 2-4 semanas, priorizando la entrega de valor al cliente y la adaptabilidad a cambios radicales en los requisitos.

---

## Objetivos

### Objetivo General

Desarrollar e implementar un sistema de gestión empresarial multiplataforma (web y móvil) que centralice y optimice el control operativo de Tecnología Electromecánica y Exproof, proporcionando trazabilidad completa y adaptable a la estructura jerárquica de la empresa.

### Objetivos Específicos

1. **Trazabilidad Total del Inventario**
   - Registro digital ininterrumpido
   - Respuesta a: ¿Quién? ¿Cuándo? ¿Qué? ¿Por qué?

2. **Centralizar la Gestión de Activos y Recursos**
   - Inventario general de almacén
   - Activos informáticos
   - Herramientas y equipos de medición
   - Equipo de Protección Personal (EPP)
   - Flota vehicular

3. **Modelo de Seguridad Basado en Roles**
   - Estructura que refleja los niveles de responsabilidad
   - 6 roles definidos (5 con cuenta + 1 público)

4. **Optimizar Solicitudes Internas**
   - Flujo digital para solicitudes de materiales/EPP
   - Mejora en comunicación almacén-operaciones

5. **Escalabilidad y Adaptabilidad**
   - Arquitectura modular por fases
   - Módulos independientes

---

## Características

### Autenticación y Seguridad

- Autenticación JWT con refresh tokens
- Sistema RBAC con 6 roles (5 con cuenta + 1 público)
- Contraseñas hasheadas con bcrypt
- Rate limiting para protección
- CORS configurado
- Auditoría completa de acciones

### Funcionalidades Principales

- Dashboard con métricas y estadísticas
- CRUD completo para todos los módulos
- Búsqueda avanzada y filtros
- Historial de cambios (audit log)
- Trazabilidad de movimientos
- Flujo de solicitudes internas
- Exportación de reportes
- Notificaciones del sistema
- Tema claro/oscuro

### Multiplataforma

- **Web**: Aplicación responsive con Next.js 15
- **Móvil**: App nativa con Expo (iOS y Android)
- **Offline**: Sincronización con WatermelonDB
- **Público**: Catálogo accesible sin autenticación

---

## Stack Tecnológico

### Arquitectura General

```
┌─────────────────────────────────────────────────────────────────────┐
│                            MONOREPO                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │   Shared    │  │   Shared    │  │   Shared    │                │
│  │   Types     │  │  Schemas    │  │     UI      │                │
│  └─────────────┘  └─────────────┘  └─────────────┘                │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │    ⚡       │  │     🌐      │  │     📱      │                │
│  │   Fastify   │  │  Next.js   │  │    Expo     │                │
│  │    API      │  │    Web     │  │   Mobile    │                │
│  │   :3001     │  │   :3000    │  │   :3002     │                │
│  └─────────────┘  └─────────────┘  └─────────────┘                │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐                                  │
│  │  PostgreSQL │  │    Redis    │                                  │
│  │    :5432   │  │   :6379    │                                  │
│  └─────────────┘  └─────────────┘                                  │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### Backend

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Node.js | 24.x | Runtime de JavaScript |
| Fastify | 5.x | Framework web de alto rendimiento |
| Prisma | 6.x | ORM type-safe para PostgreSQL |
| Zod | 3.x | Validación de esquemas |
| JWT | - | Autenticación stateless |
| Redis | 7.x | Cache y sesiones |

### Frontend Web

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Next.js | 15.x | Framework React con SSR/SSG |
| React | 19.x | Librería de UI |
| Tailwind CSS | 4.x | Framework de estilos |
| shadcn/ui | - | Componentes accesibles |
| Zustand | 5.x | Estado global |
| React Query | 5.x | Gestión de estado servidor |

### Mobile

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| Expo | SDK 52 | Framework React Native |
| Tamagui | 1.x | UI kit universal (web + mobile) |
| Jotai | 2.x | Estado atómico |
| WatermelonDB | 0.27.x | Base de datos offline |

### Infraestructura

| Tecnología | Propósito |
|------------|-----------|
| Docker | Contenedores |
| Docker Compose | Orquestación |
| Nginx | Reverse proxy |
| PostgreSQL | Base de datos relacional |
| Let's Encrypt | Certificados SSL |

---

## Roles y Permisos

El sistema implementa **6 roles**, donde **5 tienen cuenta de acceso** y **1 es exclusivamente público**.

| Nivel | Rol | Cuenta | Descripción |
|-------|-----|--------|-------------|
| 1 | **Super Administrador** | ✅ | Control total, configuración técnica |
| 2 | **Administrador (Dueños)** | ✅ | Gestión integral del negocio |
| 3 | **Moderador (Encargados)** | ✅ | Gestión de módulos específicos |
| 4 | **Personal Operativo** | ✅ | Consulta y genera solicitudes |
| 5 | **Visitante** | ❌ | Acceso público al catálogo |
| 6 | **Auditor** | ✅ | Solo lectura para auditorías |

### Resumen de Permisos por Rol

| Capacidad | Super Admin | Admin | Moderador | Operativo | Auditor | Visitante |
|-----------|:-----------:|:-----:|:---------:|:---------:|:-------:|:---------:|
| Gestión de usuarios | ✅ Total | ✅ Parcial | ❌ | ❌ | ❌ | ❌ |
| Gestión de inventario | ✅ Total | ✅ Total | ✅ Por área | ❌ | ❌ | ❌ |
| Gestión de almacén | ✅ Total | ✅ Total | ✅ Por área | ❌ | ❌ | ❌ |
| Gestión de activos | ✅ Total | ✅ Total | ✅ Por área | ❌ | ❌ | ❌ |
| Gestión de flota | ✅ Total | ✅ Total | ✅ Por área | ❌ | ❌ | ❌ |
| Solicitudes | ✅ Total | ✅ Total | ✅ Aprobar | ✅ Crear | ❌ | ❌ |
| Reportes | ✅ Total | ✅ Total | ✅ Ver | ✅ Ver | ✅ Ver | ❌ |
| Catálogo público | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Configuración sistema | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

> **Nota**: El rol Visitante no requiere cuenta y solo tiene acceso al catálogo público de productos y servicios.

Ver [RBAC.md](./RBAC.md) para matriz de permisos detallada.

---

## Módulos del Sistema

### Módulos Principales

| Módulo | Descripción | Fase |
|--------|-------------|------|
| **Inventario** | Control de productos y materiales: stock, categorías, movimientos, alertas | **FASE 1** |
| **Almacén** | Ubicaciones físicas, entradas, salidas, transferencias | **FASE 1** |
| **Solicitudes** | Flujo digital de solicitudes de materiales/EPP | **FASE 1** |
| **Activos Fijos** | EPP, herramientas, equipos de medición | **FASE 2** |
| **Flota Vehicular** | Registro de vehículos, asignación, mantenimiento | **FASE 2** |
| **Activos Informáticos** | Computadoras, servidores, periféricos | **FASE 3** |
| **Catálogo Público** | Productos y servicios visibles sin autenticación | **FASE 1** |

### Módulo de Inventario (FASE 1 - Prioridad)

- CRUD de productos
- Control de stock por posiciones
- Movimientos (entradas/salidas)
- Alertas de stock mínimo
- Trazabilidad completa:
  - ¿Quién realizó la acción?
  - ¿Cuándo?
  - ¿Qué producto?
  - ¿Por qué? (razón/motivo)

### Módulo de Solicitudes

- Personal operativo puede crear solicitudes
- Moderadores pueden aprobar/rechazar
- Historial de solicitudes
- Estados: Pendiente, Aprobada, Rechazada, Completada

---

## Roadmap de Desarrollo

### Metodología: Scrum

- **Sprint Duration**: 2-4 semanas
- **Priorización**: Backlog orientado a necesidades del cliente
- **Adaptación**: Cambios radicales aceptados entre sprints

### Roadmap de Fases

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ROADMAP DE DESARROLLO                               │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  SPRINT 0: Setup y Arquitectura (2 semanas)                          │   │
│  │  - Monorepo + Docker                                                │   │
│  │  - Auth JWT + RBAC (6 roles)                                       │   │
│  │  - Estructura modular                                               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                   │                                          │
│                                   ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  SPRINT 1: Módulo Inventario + Almacén (4 semanas)      [PRIORIDAD] │   │
│  │  - CRUD productos y categorías                                       │   │
│  │  - Control de stock por posiciones                                   │   │
│  │  - Movimientos con trazabilidad                                      │   │
│  │  - Flujo de solicitudes internas                                      │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                   │                                          │
│                                   ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  SPRINT 2: Módulo Activos Fijos (3 semanas)                         │   │
│  │  - EPP (Equipo de Protección Personal)                               │   │
│  │  - Herramientas y equipos de medición                                │   │
│  │  - Mantenimiento preventivo/correctivo                              │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                   │                                          │
│                                   ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  SPRINT 3: Módulo Flota Vehicular (3 semanas)                       │   │
│  │  - Registro de vehículos                                             │   │
│  │  - Asignación a personal                                            │   │
│  │  - Mantenimiento vehicular                                          │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                   │                                          │
│                                   ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  SPRINT 4: Módulo Activos Informáticos (2 semanas)                  │   │
│  │  - Computadoras, servidores, periféricos                              │   │
│  │  - Asignación a empleados                                           │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                   │                                          │
│                                   ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  SPRINT 5: Mejoras y Optimización (2 semanas)                       │   │
│  │  - Reportes avanzados                                                │   │
│  │  - Dashboard con métricas                                            │   │
│  │  - Optimización de rendimiento                                       │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Entregables por Fase

| Fase | Entregable | Semana |
|------|------------|--------|
| 0 | Infraestructura lista | 1-2 |
| 1 | Inventario + Solicitudes | 3-6 |
| 2 | Activos Fijos | 7-9 |
| 3 | Flota Vehicular | 10-12 |
| 4 | Activos Informáticos | 13-14 |
| 5 | Mejoras | 15-16 |

---

## Primeros Pasos

### Requisitos Previos

- Node.js 24.x
- pnpm 9.x
- Docker y Docker Compose
- Git

### Instalación Local

```bash
# 1. Clonar el repositorio
git clone https://github.com/usuario/exproof-system.git
cd exproof-system

# 2. Instalar dependencias
pnpm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales

# 4. Generar cliente Prisma
pnpm --filter api prisma generate

# 5. Ejecutar migraciones
pnpm --filter api prisma migrate dev

# 6. Poblar datos iniciales
pnpm --filter api prisma db seed

# 7. Iniciar servicios con Docker
docker compose up -d postgres redis

# 8. Iniciar desarrollo
pnpm dev
```

### URLs de Desarrollo

| Servicio | URL |
|----------|-----|
| Web App | http://localhost:3000 |
| API | http://localhost:3001 |
| API Docs | http://localhost:3001/docs |
| Mobile | http://localhost:3002 |
| Catálogo Público | http://localhost:3000/catalog |

---

## Estructura del Proyecto

```
exproof-system/
├── apps/
│   ├── api/                    # Backend Fastify
│   │   ├── src/
│   │   │   ├── modules/        # Módulos (auth, inventory, warehouse, etc.)
│   │   │   ├── plugins/        # Plugins Fastify
│   │   │   └── utils/          # Utilidades
│   │   └── prisma/
│   │
│   ├── web/                    # Frontend Next.js
│   │   ├── src/
│   │   │   ├── app/            # App Router
│   │   │   ├── components/     # Componentes
│   │   │   └── (public)/       # Rutas públicas (catálogo)
│   │   └── public/
│   │
│   └── mobile/                 # App Expo
│       └── app/                # Expo Router
│
├── packages/
│   ├── types/                  # Tipos TypeScript compartidos
│   ├── schemas/                # Esquemas Zod compartidos
│   ├── ui/                     # Componentes UI compartidos
│   ├── auth/                   # Lógica de autenticación
│   └── db/                     # Cliente Prisma compartido
│
├── docker/                     # Dockerfiles
├── nginx/                     # Configuraciones Nginx
├── scripts/                   # Scripts de automatización
├── docs/                      # Documentación
└── docker-compose.yml
```

---

## Despliegue

### Producción (VPS Hostinger)

El sistema está configurado para desplegarse en un VPS con Nginx como reverse proxy.

**Dominios:**
- `app.exprooftecmx.tech` - Aplicación web
- `api.exprooftecmx.tech` - API REST
- `exprooftecmx.tech` - Web Laravel (existente)

**Recursos VPS:**
- 2 vCPU
- 8 GB RAM
- 100 GB SSD

**Dominio Público:**
- `exprooftecmx.tech/catalog` - Catálogo público (sin autenticación)

Ver [DEPLOYMENT.md](./DEPLOYMENT.md) para instrucciones detalladas.

---

## Documentación

| Documento | Descripción |
|-----------|-------------|
| [README.md](./README.md) | Este archivo |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitectura del sistema |
| [TECHNICAL_STACK.md](./TECHNICAL_STACK.md) | Detalle completo del stack |
| [API_SPECIFICATION.md](./API_SPECIFICATION.md) | Especificación de la API |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Guía de despliegue |
| [RBAC.md](./RBAC.md) | Sistema de control de acceso (6 roles) |
| [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) | Esquema de base de datos |
| [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) | Estructura del monorepo |

---

## Metodología Scrum

### Eventos

| Evento | Frecuencia | Duración |
|--------|------------|----------|
| Sprint Planning | Inicio de sprint | 2-4 horas |
| Daily Standup | Diario | 15 min |
| Sprint Review | Fin de sprint | 1-2 horas |
| Sprint Retrospective | Fin de sprint | 1 hora |

### Artefactos

- **Product Backlog**: Lista priorizada de funcionalidades
- **Sprint Backlog**: Funcionalidades del sprint actual
- **Increment**: Funcionalidad entregada al final del sprint

---

## Principios de Diseño

1. **Trazabilidad**: Cada acción debe responder ¿Quién? ¿Cuándo? ¿Qué? ¿Por qué?
2. **Modularidad**: Módulos independientes que pueden agregarse/modificarse
3. **Flexibilidad**: Capacidad de adaptación a cambios radicales del cliente
4. **Escalabilidad**: Arquitectura que crece sin perder rendimiento
5. **Seguridad**: RBAC robusto con auditoría completa

---

## Contacto

- **Empresa**: Tecnología Electromecánica y Exproof
- **Website**: https://exprooftecmx.tech
- **Email**: info@exprooftecmx.tech
