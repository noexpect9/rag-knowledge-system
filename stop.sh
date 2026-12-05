#!/usr/bin/env bash
# RAG 智能知识库问答系统 —— 一键停止脚本
# 停止前后端 dev 服务（可选停止 PostgreSQL / Redis）

set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RESET='\033[0m'
ok()   { echo -e "${GREEN}✓${RESET} $*"; }
warn() { echo -e "${YELLOW}!${RESET} $*"; }

stop_port() {
  local port="$1"
  local pids
  pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$pids" ]; then
    echo "$pids" | xargs kill 2>/dev/null || true
    sleep 1
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
    [ -n "$pids" ] && echo "$pids" | xargs kill -9 2>/dev/null || true
    ok "已停止 $port"
  else
    warn "$port 未运行"
  fi
}

echo "停止前端 (3000)..."
stop_port 3000
echo "停止后端 (3001)..."
stop_port 3001

# 可选：停掉 PG / Redis
if [ "${1:-}" = "--all" ]; then
  echo "停止 Redis..."
  redis-cli -p 6379 shutdown nosave 2>/dev/null && ok "Redis 已停止" || warn "Redis 未运行"
  echo "停止 PostgreSQL..."
  if command -v brew >/dev/null 2>&1; then
    brew services stop postgresql@18 >/dev/null 2>&1 || brew services stop postgresql >/dev/null 2>&1 || true
  fi
  ok "PostgreSQL 已停止"
fi

echo ""
echo -e "${GREEN}完成。${RESET}"
