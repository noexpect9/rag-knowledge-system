#!/usr/bin/env bash
# RAG 智能知识库问答系统 —— 一键启动脚本
# 用法：./start.sh [--skip-deps]
#   --skip-deps   跳过 pnpm install / prisma generate / migrate（提速）

set -euo pipefail

# ---- 颜色 ----
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
RESET='\033[0m'

info()  { echo -e "${CYAN}▸${RESET} $*"; }
ok()    { echo -e "${GREEN}✓${RESET} $*"; }
warn()  { echo -e "${YELLOW}!${RESET} $*"; }
err()   { echo -e "${RED}✗${RESET} $*" >&2; }

# ---- 定位项目根目录（脚本所在目录）----
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

SKIP_DEPS=false
for arg in "$@"; do
  case "$arg" in
    --skip-deps) SKIP_DEPS=true ;;
    *) err "未知参数：$arg"; exit 1 ;;
  esac
done

# ---- 工具函数 ----
port_in_use() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
free_port() {
  local port="$1"
  if port_in_use "$port"; then
    warn "$port 端口被占用，正在释放..."
    local pids
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
    if [ -n "$pids" ]; then
      echo "$pids" | xargs kill 2>/dev/null || true
      sleep 1
      # 仍在则强杀
      pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
      [ -n "$pids" ] && echo "$pids" | xargs kill -9 2>/dev/null || true
    fi
    if port_in_use "$port"; then
      err "无法释放 $port，请手动处理"; exit 1
    fi
    ok "$port 已释放"
  fi
}

# ---- 1. PostgreSQL ----
info "检查 PostgreSQL..."
if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
  ok "PostgreSQL 已运行（5432）"
else
  warn "PostgreSQL 未运行，尝试启动..."
  if command -v brew >/dev/null 2>&1 && brew services list 2>/dev/null | grep -q postgresql; then
    brew services start postgresql@18 >/dev/null 2>&1 || brew services start postgresql >/dev/null 2>&1 || true
  fi
  # 等待最多 10 秒
  for i in $(seq 1 10); do
    pg_isready -h localhost -p 5432 >/dev/null 2>&1 && break
    sleep 1
  done
  if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    ok "PostgreSQL 已启动（5432）"
  else
    err "PostgreSQL 启动失败，请手动检查"
    err "  手动命令：brew services start postgresql@18"
    exit 1
  fi
fi

# ---- 2. Redis ----
info "检查 Redis..."
if redis-cli -p 6379 ping 2>/dev/null | grep -q PONG; then
  ok "Redis 已运行（6379）"
else
  warn "Redis 未运行，尝试启动..."
  if redis-server --daemonize yes --port 6379 --save "" --appendonly no >/dev/null 2>&1; then
    for i in $(seq 1 10); do
      redis-cli -p 6379 ping 2>/dev/null | grep -q PONG && break
      sleep 1
    done
    if redis-cli -p 6379 ping 2>/dev/null | grep -q PONG; then
      ok "Redis 已启动（6379）"
    else
      err "Redis 启动失败，请手动检查"
      exit 1
    fi
  else
    err "redis-server 不可用，请先安装：brew install redis"
    exit 1
  fi
fi

# ---- 3. 释放 3000 / 3001 ----
free_port 3000
free_port 3001

# ---- 4. 依赖与数据库 ----
if [ "$SKIP_DEPS" = false ]; then
  info "安装依赖 (pnpm install)..."
  pnpm install

  info "生成 Prisma Client..."
  pnpm --filter @rag/server prisma:generate

  info "应用数据库迁移..."
  pnpm --filter @rag/server prisma:migrate
else
  warn "已跳过依赖安装与迁移（--skip-deps）"
fi

# ---- 5. 启动前后端 ----
echo ""
echo -e "${BOLD}========================================${RESET}"
info "启动后端服务 (3001)..."
info "启动前端服务 (3000)..."
echo -e "${BOLD}========================================${RESET}"
echo ""

# 用 pnpm dev 并行启动；Ctrl+C 会同时结束两者
pnpm dev
