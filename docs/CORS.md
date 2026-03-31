# Configuracion CORS - ExProof API

## Overview

La API de ExProof tiene configurado CORS (Cross-Origin Resource Sharing) con validacion por regex para permitir multiples entornos de desarrollo.

## Origines Permitidos

| Origen          | Uso              | Ejemplo                    |
| --------------- | ---------------- | -------------------------- |
| `localhost`     | Web en localhost | `http://localhost:3000`    |
| `127.0.0.1`     | Web en 127.0.0.1 | `http://127.0.0.1:3000`    |
| `10.0.2.2`      | Android Emulator | `http://10.0.2.2:3001`     |
| `192.168.1.x`   | Red local        | `http://192.168.1.21:3000` |
| `172.17-19.x.x` | Docker bridges   | `http://172.18.0.1:3001`   |

## Implementacion

### Archivo: `apps/api/src/app.ts`

```typescript
await appWithProvider.register(cors, {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const allowedPatterns = [
      /^http:\/\/localhost(:\d+)?$/,
      /^http:\/\/127\.0\.0\.1(:\d+)?$/,
      /^http:\/\/10\.0\.2\.2(:\d+)?$/,
      /^http:\/\/192\.168\.1\.\d{1,3}(:\d+)?$/,
      /^http:\/\/172\.1[789]\.\d{1,3}\.\d{1,3}(:\d+)?$/,
    ];

    if (allowedPatterns.some((pattern) => pattern.test(origin))) {
      return callback(null, true);
    }

    callback(new Error("Origin no permitido"), false);
  },
  credentials: true,
});
```

## Entornos de Prueba

### 1. Web Local (localhost)

```bash
# Terminal 1: Iniciar API
cd apps/api && pnpm dev

# Terminal 2: Iniciar Web
cd apps/web && pnpm dev

# Navegador
http://localhost:3000
```

### 2. Web en Red Local

```bash
# Obtener IP local
ip addr show | grep 192.168

# Iniciar API (automaticamente listen en todas las IPs)
cd apps/api && pnpm dev

# Navegador en otro dispositivo (mismo WiFi)
http://192.168.1.21:3000
```

### 3. Expo Go (Android)

```bash
# Asegurate de estar en la misma red WiFi que la computadora

# En la computadora, verificar que la API esta corriendo
curl http://192.168.1.21:3001/health

# En apps/mobile/.env
NEXT_PUBLIC_API_URL=http://192.168.1.21:3001

# En Expo Go
npx expo start
# Escanea QR code con la app Expo Go
```

### 4. Android Emulator

```bash
# El emulador usa 10.0.2.2 para acceder al host

# En apps/mobile/.env (para emulador)
NEXT_PUBLIC_API_URL=http://10.0.2.2:3001

# O si usas tu IP local
NEXT_PUBLIC_API_URL=http://192.168.1.21:3001

# Iniciar emulador
npx expo start --android
```

### 5. iOS Simulator

```bash
# En Mac con iOS Simulator

# En apps/mobile/.env
NEXT_PUBLIC_API_URL=http://localhost:3001

# O si accedes desde otro dispositivo
NEXT_PUBLIC_API_URL=http://192.168.1.21:3001

# Iniciar
npx expo start --ios
```

## Configuracion para Expo Go

### 1. Archivo `.env` en `apps/mobile/`

```env
# Produccion (usar IP de la computadora)
NEXT_PUBLIC_API_URL=http://192.168.1.21:3001

# Desarrollo local (solo si estas en Mac con iOS Simulator)
# NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 2. Verificar red

```bash
# En la computadora
ping 192.168.1.21  # Debe responder

# En Expo Go (telefono)
# Conectar al mismo WiFi que la computadora
```

### 3. Verificar conectividad

```bash
# Desde la computadora
curl -X GET http://localhost:3001/health

# Respuesta esperada
{"status":"ok","timestamp":"..."}
```

## Solucion de Problemas

### Error: "Origin no permitido"

1. Verifica que estas accediendo desde un origen permitido
2. Verifica que la API este corriendo en la IP correcta
3. Revisa los logs de la API para ver que origin esta llegando

### Error: CORS preflight fails

1. Verifica que `credentials: true` esta configurado
2. Verifica que el origin de la peticion coincide exactamente

### Error: Network Error en Expo Go

1. Verifica que el telefono esta en la misma red WiFi
2. Verifica que el firewall permite conexiones al puerto 3001
3. Prueba con `curl` desde otra terminal para verificar conectividad

```bash
# Verificar que la API responde
curl http://192.168.1.21:3001/health
```

## Agregar Nuevos Origenes

Para agregar un nuevo patron de origin, editar `apps/api/src/app.ts`:

```typescript
const allowedPatterns = [
  // ... patrones existentes ...
  /^http:\/\/nuevo-patron(:\d+)?$/,
];
```

## Produccion

Para produccion, se recomienda:

1. Usar una lista exacta de origenes en lugar de wildcards
2. Configurar `origin` como un array de URLs especificas
3. Deshabilitar `credentials: true` si no es necesario

```typescript
// Produccion recomendada
await appWithProvider.register(cors, {
  origin: ["https://tudominio.com", "https://www.tudominio.com"],
  credentials: true,
});
```
