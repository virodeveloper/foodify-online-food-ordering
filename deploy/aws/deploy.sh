#!/usr/bin/env bash
# Builds the images and (re)starts Foodify on the server.
# Run on the EC2 instance from anywhere:  sudo bash /opt/foodify/deploy/aws/deploy.sh
# To ship a new version:                   cd /opt/foodify && sudo git pull && sudo bash deploy/aws/deploy.sh
set -euo pipefail

cd "$(dirname "$0")/../.."

if [ ! -f .env ]; then
  echo "Missing .env - copy .env.example to .env and fill it in first." >&2
  exit 1
fi

# Amazon Linux's docker package ships without buildx, so use the classic builder.
export DOCKER_BUILDKIT=0

docker build -t foodify-api:latest Backend
docker build -t foodify-web:latest -f deploy/web/Dockerfile .

docker compose up -d --no-build --remove-orphans
docker image prune -f > /dev/null

docker compose ps
