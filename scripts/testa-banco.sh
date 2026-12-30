#!/usr/bin/env bash
# Testa a migração e as regras de acesso em um Postgres temporário. Não toca no Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
bin=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true); [ -n "$bin" ] && PATH="$bin:$PATH"
d=$(mktemp -d); eu=""
# O Postgres se recusa a rodar como root.
if [ "$(id -u)" = 0 ]; then chown postgres "$d"; eu="runuser -u postgres --"; fi
fim() { $eu "$(command -v pg_ctl)" -D "$d/bd" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$d"; }
trap fim EXIT
$eu "$(command -v initdb)" -D "$d/bd" -U postgres -A trust >/dev/null
$eu "$(command -v pg_ctl)" -D "$d/bd" -o "-k $d -c listen_addresses=" -w -l "$d/log" start >/dev/null
export PGHOST=$d PGUSER=postgres
psql -qv ON_ERROR_STOP=1 -f supabase/testes/preparo.sql
for m in supabase/migrations/*.sql; do psql -qv ON_ERROR_STOP=1 -f "$m"; done
node scripts/conteudo-sql.ts | psql -qv ON_ERROR_STOP=1
psql -qAtv ON_ERROR_STOP=1 -f supabase/testes/regras.sql 2>&1 | grep -E "ok:|FALHOU|ERROR" | sed 's/.*NOTICE: *//'
echo "Regras do banco conferidas."
