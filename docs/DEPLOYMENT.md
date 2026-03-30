# Guía de Despliegue - VPS Hostinger

## 1. Requisitos Previos

### 1.1 Servidor

| Recurso | Especificación |
|---------|----------------|
| OS | Ubuntu 22.04 LTS |
| CPU | 2 vCPU |
| RAM | 8 GB |
| Storage | 100 GB SSD |
| IP | IPv4 pública |

### 1.2 Dominios Configurados

| Dominio | Tipo | Apunta a |
|---------|------|----------|
| `api.exprooftecmx.tech` | A | IP del VPS |
| `app.exprooftecmx.tech` | A | IP del VPS |
| `exprooftecmx.tech` | A | IP del VPS |

### 1.3 Herramientas

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar herramientas básicas
sudo apt install -y curl git unzip ufw fail2ban
```

---

## 2. Instalación de Docker

### 2.1 Remover versiones anteriores

```bash
sudo apt remove docker docker.io containerd runc
```

### 2.2 Instalar Docker

```bash
# Agregar repositorio
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Agregar usuario al grupo docker
sudo usermod -aG docker $USER

# Verificar instalación
docker --version
docker compose version
```

---

## 3. Configuración del Firewall

```bash
# Configurar UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow http
sudo ufw allow https

# Habilitar firewall
sudo ufw enable

# Verificar estado
sudo ufw status verbose
```

---

## 4. Estructura de Directorios

```bash
# Crear estructura
sudo mkdir -p /opt/exproof/{apps/{api,web,mobile,laravel},ssl,backups,nginx/conf.d,scripts}

# Permisos
sudo chown -R $USER:$USER /opt/exproof
```

---

## 5. Configuración de Docker Compose

### 5.1 Archivo Principal

```yaml
# /opt/exproof/docker-compose.yml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    container_name: exproof_postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: exproof_db
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      PGDATA: /var/lib/postgresql/data/pgdata
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - exproof_network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER} -d exproof_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: exproof_redis
    restart: unless-stopped
    command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    networks:
      - exproof_network

  api:
    build:
      context: ./apps/api
      dockerfile: ../../docker/Dockerfile.api
    container_name: exproof_api
    restart: unless-stopped
    environment:
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/exproof_db
      REDIS_URL: redis://redis:6379
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production
      PORT: 3001
    ports:
      - "127.0.0.1:3001:3001"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_started
    networks:
      - exproof_network
    healthcheck:
      test: ["CMD", "wget", "--spider", "-q", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  web:
    build:
      context: ./apps/web
      dockerfile: ../../docker/Dockerfile.web
    container_name: exproof_web
    restart: unless-stopped
    environment:
      API_URL: https://api.exprooftecmx.tech
      NODE_ENV: production
      NEXT_PUBLIC_API_URL: https://api.exprooftecmx.tech
    ports:
      - "127.0.0.1:3000:3000"
    depends_on:
      - api
    networks:
      - exproof_network
    healthcheck:
      test: ["CMD", "wget", "--spider", "-q", "http://localhost:3000"]
      interval: 30s
      timeout: 10s
      retries: 3

networks:
  exproof_network:
    driver: bridge

volumes:
  postgres_data:
  redis_data:
```

### 5.2 Archivo de Variables

```bash
# /opt/exproof/.env
# Database
DB_USER=exproof_admin
DB_PASSWORD=Genera_una_contraseña_segura_aqui

# JWT (generar con: openssl rand -hex 64)
JWT_SECRET=Pega_aqui_tu_secret_de_64_caracteres

# URLs
API_URL=https://api.exprooftecmx.tech
WEB_URL=https://app.exprooftecmx.tech
```

---

## 6. Configuración de Nginx

### 6.1 Configuración Principal

```nginx
# /opt/exproof/nginx/nginx.conf
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 2048;
    use epoll;
    multi_accept on;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';

    access_log /var/log/nginx/access.log main;

    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;
    client_max_body_size 50M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml application/json application/javascript application/rss+xml application/atom+xml image/svg+xml;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=web:10m rate=30r/s;

    include /opt/exproof/nginx/conf.d/*.conf;
}
```

### 6.2 API Proxy

```nginx
# /opt/exproof/nginx/conf.d/api.exprooftecmx.tech.conf
server {
    listen 80;
    server_name api.exprooftecmx.tech;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.exprooftecmx.tech;

    ssl_certificate /opt/exproof/ssl/fullchain.pem;
    ssl_certificate_key /opt/exproof/ssl/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;

    location / {
        limit_req zone=api burst=20 nodelay;
        
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300;
        proxy_connect_timeout 300;
    }

    location /health {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

### 6.3 Web Proxy

```nginx
# /opt/exproof/nginx/conf.d/app.exprooftecmx.tech.conf
server {
    listen 80;
    server_name app.exprooftecmx.tech;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name app.exprooftecmx.tech;

    ssl_certificate /opt/exproof/ssl/fullchain.pem;
    ssl_certificate_key /opt/exproof/ssl/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    root /var/www/app;
    index index.html;

    location / {
        limit_req zone=web burst=50 nodelay;
        
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /_next/static {
        proxy_pass http://127.0.0.1:3000;
        proxy_cache_valid 200 60m;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 7. SSL con Let's Encrypt

### 7.1 Instalar Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 7.2 Generar Certificados

```bash
# Detener Nginx temporalmente
sudo systemctl stop nginx

# Generar certificados para todos los dominios
sudo certbot certonly --standalone \
  -d api.exprooftecmx.tech \
  -d app.exprooftecmx.tech \
  -d exprooftecmx.tech \
  -d www.exprooftecmx.tech \
  --email tu@email.com \
  --agree-tos \
  --non-interactive \
  --key-type rsa \
  --bits 2048

# Copiar certificados
sudo cp /etc/letsencrypt/live/api.exprooftecmx.tech/fullchain.pem /opt/exproof/ssl/fullchain.pem
sudo cp /etc/letsencrypt/live/api.exprooftecmx.tech/privkey.pem /opt/exproof/ssl/privkey.pem

# Permisos
sudo chmod 644 /opt/exproof/ssl/*.pem
sudo chown -R $USER:$USER /opt/exproof/ssl
```

### 7.3 Renovación Automática

```bash
# Verificar renovación
sudo certbot renew --dry-run

# Crear servicio systemd para renovación
sudo tee /etc/systemd/system/certbot-renewal.service <<EOF
[Unit]
Description=Certbot Renewal Service
After=network.target

[Service]
Type=oneshot
ExecStart=/usr/bin/certbot renew --quiet --deploy-hook "cp /etc/letsencrypt/live/api.exprooftecmx.tech/fullchain.pem /opt/exproof/ssl/ && cp /etc/letsencrypt/live/api.exprooftecmx.tech/privkey.pem /opt/exproof/ssl/"
EOF

sudo tee /etc/systemd/system/certbot-renewal.timer <<EOF
[Unit]
Description=Certbot Renewal Timer
Requires=certbot-renewal.service

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
EOF

sudo systemctl enable certbot-renewal.timer
sudo systemctl start certbot-renewal.timer
```

---

## 8. Scripts de Deployment

### 8.1 Script de Deploy

```bash
# /opt/exproof/scripts/deploy.sh
#!/bin/bash
set -e

echo "🚀 Iniciando deploy de ExProof..."

cd /opt/exproof

# 1. Pull latest code
echo "📥 Pulling latest code..."
cd apps/api && git pull origin main && cd ../..
cd apps/web && git pull origin main && cd ../..

# 2. Regenerar cliente Prisma
echo "🔄 Generando cliente Prisma..."
docker compose exec -T api npx prisma generate

# 3. Ejecutar migraciones pendientes
echo "🗄️ Ejecutando migraciones..."
docker compose exec -T api npx prisma migrate deploy

# 4. Rebuild containers
echo "🔨 Rebuilding containers..."
docker compose build --pull api web

# 5. Reiniciar servicios
echo "⏹️ Reiniciando servicios..."
docker compose up -d postgres redis
sleep 5
docker compose up -d api web

# 6. Verificar salud
echo "🏥 Verificando servicios..."
sleep 10

if curl -sf https://api.exprooftecmx.tech/health > /dev/null; then
    echo "✅ API está saludable"
else
    echo "❌ API no responde"
    exit 1
fi

if curl -sf https://app.exprooftecmx.tech > /dev/null; then
    echo "✅ Web está accesible"
else
    echo "❌ Web no responde"
    exit 1
fi

echo "✅ Deploy completado!"
```

### 8.2 Script de Backup

```bash
# /opt/exproof/scripts/backup-db.sh
#!/bin/bash
set -e

BACKUP_DIR="/opt/exproof/backups"
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="exproof_backup_$DATE.sql"

cd /opt/exproof

echo "📦 Creando backup de base de datos..."
docker compose exec -T postgres pg_dump -U exproof_admin exproof_db > "$BACKUP_DIR/$FILENAME"

# Comprimir
gzip "$BACKUP_DIR/$FILENAME"
FILENAME="$FILENAME.gz"

# Limpiar backups antiguos (mantener 7 días)
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "✅ Backup creado: $FILENAME"
ls -lh "$BACKUP_DIR/$FILENAME"
```

### 8.3 Cron Jobs

```bash
# Agregar al crontab
crontab -e

# Backup diario a las 2:00 AM
0 2 * * * /opt/exproof/scripts/backup-db.sh >> /var/log/exproof-backup.log 2>&1

# Deploy automático cada domingo a las 3:00 AM
0 3 * * 0 /opt/exproof/scripts/deploy.sh >> /var/log/exproof-deploy.log 2>&1
```

---

## 9. Clonar Repositorios

```bash
cd /opt/exproof/apps

# Clonar API
git clone https://github.com/usuario/exproof-api.git api

# Clonar Web
git clone https://github.com/usuario/exproof-web.git web

# Clonar Mobile (para builds)
git clone https://github.com/usuario/exproof-mobile.git mobile
```

---

## 10. Primera Ejecución

```bash
cd /opt/exproof

# 1. Iniciar servicios base
docker compose up -d postgres redis

# 2. Esperar a que PostgreSQL esté listo
docker compose exec postgres pg_isready -U exproof_admin

# 3. Generar cliente Prisma
docker compose exec api npx prisma generate

# 4. Ejecutar migraciones
docker compose exec api npx prisma migrate deploy

# 5. Iniciar API y Web
docker compose up -d api web

# 6. Verificar logs
docker compose logs -f api
```

---

## 11. Verificación Post-Deploy

```bash
# Verificar contenedores
docker compose ps

# Ver logs
docker compose logs api --tail=50
docker compose logs web --tail=50

# Test de salud
curl https://api.exprooftecmx.tech/health
curl https://app.exprooftecmx.tech
```

---

## 12. Monitoreo

### 12.1 Logs

```bash
# Ver todos los logs
docker compose logs -f

# Logs específicos
docker compose logs -f api
docker compose logs -f web
docker compose logs -f postgres
```

### 12.2 Recursos

```bash
# Uso de recursos
docker stats

# Espacio en disco
df -h
```

---

## 13. Troubleshooting

### 13.1 Problemas Comunes

| Problema | Solución |
|----------|----------|
| API no responde | Verificar logs: `docker compose logs api` |
| PostgreSQL no inicia | Verificar espacio en disco y permisos |
| SSL证书错误 | Renovar certificados: `sudo certbot renew` |
| Puerto en uso | `sudo lsof -i :80` o `:443` |

### 13.2 Recuperación de Emergencia

```bash
# Restaurar desde backup
gunzip < /opt/exproof/backups/exproof_backup_20240115_020000.sql.gz | docker compose exec -T postgres psql -U exproof_admin exproof_db
```

---

## 14. Checklist de Seguridad

- [ ] Firewall configurado (UFW)
- [ ] SSH con clave pública
- [ ] Fail2ban instalado
- [ ] Contraseñas fuertes generadas
- [ ] SSL certificates válidos
- [ ] Permisos de archivos correctos
- [ ] Backups automatizados
- [ ] Logs monitoreados
