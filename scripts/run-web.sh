#!/bin/bash

# Script para mantener el servidor web corriendo
cd /home/diego-terrazas/monorepo/apps/web

echo "🚀 Iniciando servidor web con auto-restart..."

while true; do
    echo "[$(date)] Iniciando next dev..."
    pnpm dev 2>&1 | while read line; do
        echo "[$(date)] $line"
    done
    
    echo "[$(date)] Servidor detenido. Reiniciando en 3 segundos..."
    sleep 3
done
