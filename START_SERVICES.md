# Guía para iniciar servicios ExProof con PM2

## Servicios del proyecto

El proyecto tiene 4 servicios:

1. **exproof-postgres** - Docker (Base de datos PostgreSQL)
2. **exproof-redis** - Docker (Redis para rate limiting)
3. **exproof-api** - Puerto 3001 (API Fastify)
4. **exproof-web** - Puerto 3000 (Next.js)

## Pasos para iniciar

### 1. Verificar si hay procesos ocupando los puertos

```bash
lsof -i :3000
lsof -i :3001
ss -tlnp | grep -E '3000|3001'
```

Si hay procesos, matarlos:

```bash
lsof -ti:3000 | xargs -r kill -9
lsof -ti:3001 | xargs -r kill -9
```

### 2. Matar PM2 existente (si hay conflictos)

```bash
pm2 kill
```

### 3. Iniciar todos los servicios

```bash
pm2 start /home/diegoterrazas/exproof-system/ecosystem.config.js
```

### 4. Verificar estado

```bash
pm2 status
```

Esperar ~10 segundos para que los servicios arranquen.

### 5. Verificar que respondan

```bash
curl http://localhost:3001/health
curl -I http://localhost:3000
```

## Problemas comunes

### Puerto 3000 ocupado por proceso huérfano

- Usar `ss -tlnp | grep 3000` para ver el PID
- Matar con `kill -9 <PID>`

### Web reiniciando en loop

- Revisar logs: `pm2 logs exproof-web`
- Si hay "EADDRINUSE", hay proceso huérfano en puerto 3000

### API con turbo intenta usar filter incorrecto

- El package name es `@exproof/api`, no solo `api`
- En PM2 está configurado correctamente: `--filter @exproof/api`

## URLs de servicios

- API: http://localhost:3001
- API Docs: http://localhost:3001/docs
- Web: http://localhost:3000

## Comandos útiles PM2

```bash
pm2 status              # Ver estado
pm2 logs                # Ver logs
pm2 logs --lines 20     # Últimas 20 líneas
pm2 restart <nombre>   # Reiniciar servicio
pm2 delete <nombre>    # Eliminar servicio
pm2 monit               # Monitor en tiempo real
pm2 kill                # Matar PM2 completamente
```
