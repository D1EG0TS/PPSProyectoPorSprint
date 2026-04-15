#!/bin/bash
# Test script para Módulo Almacén - CRUD completo

API_URL="http://localhost:3001"

echo "=========================================="
echo "🧪 Tests - Módulo Almacén (Backend)"
echo "=========================================="

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

LOCATION_ID=""
AISLE_ID=""
RACK_ID=""
ROW_ID=""
CONTAINER_ID=""

echo -e "${YELLOW}[1] Obteniendo token...${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@exprooftecmx.com","password":"TestPassword123!"}')

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"accessToken":"[^"]*' | sed 's/"accessToken":"//')

if [ -z "$TOKEN" ]; then
  echo -e "${RED}❌ Error: Sin token${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Token obtenido${NC}"

# TEST 1: Crear Almacén
echo -e "${YELLOW}[2] Creando Almacén...${NC}"
RESPONSE=$(curl -s -X POST "$API_URL/inventory/warehouse-locations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Almacén Test","code":"ALT-TEST-001","description":"Test CRUD"}')
echo "$RESPONSE" | head -c 200
if echo "$RESPONSE" | grep -q '"success":true'; then
  LOCATION_ID=$(echo "$RESPONSE" | grep -o '"id":"[^"]*' | head -1 | sed 's/"id":"//')
  echo -e "${GREEN}✅ OK: $LOCATION_ID${NC}"
else
  echo -e "${RED}❌ Error${NC}"
fi
echo ""

# TEST 2: Listar
echo -e "${YELLOW}[3] Listando Almacenes...${NC}"
RESPONSE=$(curl -s -X GET "$API_URL/inventory/warehouse-locations" \
  -H "Authorization: Bearer $TOKEN")
if echo "$RESPONSE" | grep -q '"success":true'; then
  echo -e "${GREEN}✅ OK${NC}"
else
  echo -e "${RED}❌ Error${NC}"
fi
echo ""

# TEST 3: Crear Pasillo
if [ -n "$LOCATION_ID" ]; then
  echo -e "${YELLOW}[4] Creando Pasillo...${NC}"
  RESPONSE=$(curl -s -X POST "$API_URL/inventory/warehouse-aisles" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"locationId\":\"$LOCATION_ID\",\"name\":\"Pasillo A\",\"code\":\"ALT-TEST-001-A\"}")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    AISLE_ID=$(echo "$RESPONSE" | grep -o '"id":"[^"]*' | head -1 | sed 's/"id":"//')
    echo -e "${GREEN}✅ OK: $AISLE_ID${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 4: Crear Rack
if [ -n "$AISLE_ID" ]; then
  echo -e "${YELLOW}[5] Creando Rack...${NC}"
  RESPONSE=$(curl -s -X POST "$API_URL/inventory/warehouse-racks" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"aisleId\":\"$AISLE_ID\",\"name\":\"Rack 1\",\"code\":\"ALT-TEST-001-A-1\"}")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    RACK_ID=$(echo "$RESPONSE" | grep -o '"id":"[^"]*' | head -1 | sed 's/"id":"//')
    echo -e "${GREEN}✅ OK: $RACK_ID${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 5: Crear Fila
if [ -n "$RACK_ID" ]; then
  echo -e "${YELLOW}[6] Creando Fila...${NC}"
  RESPONSE=$(curl -s -X POST "$API_URL/inventory/warehouse-rows" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"rackId\":\"$RACK_ID\",\"name\":\"Fila 1\",\"code\":\"ALT-TEST-001-A-1-1\"}")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    ROW_ID=$(echo "$RESPONSE" | grep -o '"id":"[^"]*' | head -1 | sed 's/"id":"//')
    echo -e "${GREEN}✅ OK: $ROW_ID${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 6: Crear Contenedor
if [ -n "$ROW_ID" ]; then
  echo -e "${YELLOW}[7] Creando Contenedor...${NC}"
  RESPONSE=$(curl -s -X POST "$API_URL/inventory/warehouse-containers" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"rowId\":\"$ROW_ID\",\"name\":\"Contenedor 1\",\"code\":\"ALT-TEST-001-A-1-1-C1\"}")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    CONTAINER_ID=$(echo "$RESPONSE" | grep -o '"id":"[^"]*' | head -1 | sed 's/"id":"//')
    echo -e "${GREEN}✅ OK: $CONTAINER_ID${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 7: DELETE Contenedor (sin Content-Type)
if [ -n "$CONTAINER_ID" ]; then
  echo -e "${YELLOW}[8] Eliminando Contenedor...${NC}"
  RESPONSE=$(curl -s -X DELETE "$API_URL/inventory/warehouse-containers/$CONTAINER_ID" \
    -H "Authorization: Bearer $TOKEN")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ OK${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 8: DELETE Fila
if [ -n "$ROW_ID" ]; then
  echo -e "${YELLOW}[9] Eliminando Fila...${NC}"
  RESPONSE=$(curl -s -X DELETE "$API_URL/inventory/warehouse-rows/$ROW_ID" \
    -H "Authorization: Bearer $TOKEN")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ OK${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 9: DELETE Rack
if [ -n "$RACK_ID" ]; then
  echo -e "${YELLOW}[10] Eliminando Rack...${NC}"
  RESPONSE=$(curl -s -X DELETE "$API_URL/inventory/warehouse-racks/$RACK_ID" \
    -H "Authorization: Bearer $TOKEN")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ OK${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 10: DELETE Pasillo
if [ -n "$AISLE_ID" ]; then
  echo -e "${YELLOW}[11] Eliminando Pasillo...${NC}"
  RESPONSE=$(curl -s -X DELETE "$API_URL/inventory/warehouse-aisles/$AISLE_ID" \
    -H "Authorization: Bearer $TOKEN")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ OK${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

# TEST 11: DELETE Almacén
if [ -n "$LOCATION_ID" ]; then
  echo -e "${YELLOW}[12] Eliminando Almacén...${NC}"
  RESPONSE=$(curl -s -X DELETE "$API_URL/inventory/warehouse-locations/$LOCATION_ID" \
    -H "Authorization: Bearer $TOKEN")
  if echo "$RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✅ OK${NC}"
  else
    echo -e "${RED}❌ Error${NC}"
  fi
fi
echo ""

echo "=========================================="
echo "🏁 Tests completados"
echo "=========================================="