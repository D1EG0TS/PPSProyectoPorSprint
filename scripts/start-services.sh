#!/bin/bash

# ExProof - Script de inicio de servicios

echo "🚀 Iniciando servicios de ExProof..."

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker no está instalado"
    exit 1
fi

# Iniciar contenedores Docker
echo "📦 Iniciando contenedores Docker..."
docker compose up -d

# Esperar a que PostgreSQL esté listo
echo "⏳ Esperando a PostgreSQL..."
sleep 3

# Verificar API
if curl -s http://localhost:3001/health > /dev/null 2>&1; then
    echo "✅ API corriendo en http://localhost:3001"
else
    echo "⏳ API iniciando..."
    sleep 5
fi

# Iniciar Web con setsid para persistencia
echo "🌐 Iniciando servidor web..."
setsid bash -c 'cd apps/web && pnpm dev' > /tmp/web.log 2>&1 &

# Esperar web
sleep 8

# Verificar
if curl -s http://localhost:3000/login > /dev/null 2>&1; then
    echo "✅ Web corriendo en http://localhost:3000"
else
    echo "❌ Error al iniciar web. Revisar /tmp/web.log"
fi

echo ""
echo "📋 URLs de acceso:"
echo "   Web:     http://localhost:3000"
echo "   API:     http://localhost:3001"
echo "   Docs:    http://localhost:3001/docs"
echo ""
echo "🔐 Credenciales de prueba:"
echo "   Email:    admin@exprooftecmx.tech"
echo "   Password: Admin123!"
