#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> 安装依赖"
cd "$ROOT"
pnpm install

echo "==> 复制环境变量模板"
for pkg in contracts backend; do
  if [ ! -f "$ROOT/packages/$pkg/.env" ]; then
    cp "$ROOT/packages/$pkg/.env.example" "$ROOT/packages/$pkg/.env"
  fi
done
if [ ! -f "$ROOT/packages/frontend/.env.local" ]; then
  cp "$ROOT/packages/frontend/.env.example" "$ROOT/packages/frontend/.env.local"
fi

echo "==> 启动基础设施"
docker compose up -d postgres redis

echo "==> 编译合约"
pnpm contracts:compile

echo "==> 初始化数据库"
pnpm --filter @hy4/backend prisma:generate
pnpm --filter @hy4/backend prisma:push
pnpm --filter @hy4/backend db:seed

echo "完成。下一步："
echo "1. pnpm --filter @hy4/contracts node   # 启动本地链"
echo "2. pnpm --filter @hy4/contracts exec hardhat run scripts/deploy.ts --network localhost"
echo "3. 回填合约地址到 .env 文件"
echo "4. pnpm backend:dev / frontend:dev / indexer:dev"
