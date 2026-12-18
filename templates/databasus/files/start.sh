#!/bin/bash
set -uo pipefail

psql=/usr/lib/postgresql/17/bin/psql

grant_backup_user() {
  local var="$1" url="${!1}" re='^postgres(ql)?://([^:@/]+)(:[^@/]*)?@([^:/?@]+)(:([0-9]+))?/?([^?]*)'
  if [[ ! "$url" =~ $re ]]; then
    echo "Skipping $var: not a PostgreSQL URL." >&2
    return
  fi
  local host="${BASH_REMATCH[4]}" port="${BASH_REMATCH[6]:-5432}" database="${BASH_REMATCH[7]:-postgres}"
  for attempt in $(seq 1 30); do
    if "$psql" "$url" -X -q -v ON_ERROR_STOP=1 -v password="$BACKUP_USER_PASSWORD" >/dev/null <<'SQL'
SET client_min_messages = warning;
SELECT NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'databasus') AS missing \gset
\if :missing
CREATE ROLE databasus;
\endif
ALTER ROLE databasus WITH LOGIN CREATEROLE PASSWORD :'password';
SELECT current_user AS owner \gset
GRANT :"owner" TO databasus;
SQL
    then
      echo "Databasus can back up $var: host $host, port $port, database $database, username databasus, and the backup password you chose at install."
      return
    fi
    sleep 2
  done
  echo "Couldn't set up the databasus user for $var; check that its URL's user may create roles." >&2
}

if [ -n "${BACKUP_USER_PASSWORD:-}" ]; then
  for var in $(compgen -e | grep '^DATABASE_URL_' | sort); do
    grant_backup_user "$var"
  done
fi
unset BACKUP_USER_PASSWORD
for var in $(compgen -e | grep '^DATABASE_URL_'); do
  unset "$var"
done

exec /app/start.sh "$@"
