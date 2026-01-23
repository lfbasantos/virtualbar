#!/bin/bash
# Script para iniciar o ambiente de desenvolvimento

set -e

echo "🚀 Iniciando AI Pub Beta..."

# Subir containers
echo "📦 Subindo containers..."
docker-compose up -d --build

# Aguardar banco ficar saudável
echo "⏳ Aguardando banco de dados..."
until docker exec aipub-postgres pg_isready -U aipub > /dev/null 2>&1; do
  sleep 1
done

# Rodar migrations
echo "🔄 Rodando migrations..."
docker exec aipub-backend alembic upgrade head

# Seed (só se banco estiver vazio)
echo "🌱 Verificando seed..."
docker exec aipub-backend python -c "from app.db.seed import seed_all; import asyncio; asyncio.run(seed_all())"

echo ""
echo "✅ Ambiente pronto!"
echo ""
echo "📍 URLs:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
