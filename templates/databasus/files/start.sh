#!/bin/bash
set -uo pipefail

psql=/usr/lib/postgresql/17/bin/psql
export PGCONNECT_TIMEOUT=5
deadline=$((SECONDS + 60))

grant_backup_user() {
  local var="$1" url="${!1}" re='^(postgres(ql)?://[^:@/]+)(:([^@/]*))?@(([^:/?@]+)(:([0-9]+))?/?([^?]*).*)$'
  if [[ ! "$url" =~ $re ]]; then
    echo "Skipping $var: not a PostgreSQL URL." >&2
    return
  fi
  local conninfo="${BASH_REMATCH[1]}@${BASH_REMATCH[5]}" host="${BASH_REMATCH[6]}" port="${BASH_REMATCH[8]:-5432}" database="${BASH_REMATCH[9]:-postgres}"
  export PGPASSWORD="${BASH_REMATCH[4]}"
  while :; do
    "$psql" "$conninfo" -X -q -v ON_ERROR_STOP=1 >/dev/null 2>/tmp/databasus-ployz.err <<'SQL'
SET client_min_messages = warning;
\getenv password BACKUP_USER_PASSWORD
SELECT NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'databasus') AS missing \gset
\if :missing
CREATE ROLE databasus;
\endif
ALTER ROLE databasus WITH LOGIN CREATEROLE PASSWORD :'password';
SELECT current_user AS owner \gset
GRANT :"owner" TO databasus;
SQL
    case $? in
      0)
        echo "Databasus can back up $var: host $host, port $port, database $database, username databasus, and the backup password you chose at install."
        break
        ;;
      2)
        if ((SECONDS < deadline)); then
          sleep 2
          continue
        fi
        cat /tmp/databasus-ployz.err >&2
        echo "Couldn't connect to the database in $var; Databasus starts without its databasus user there." >&2
        break
        ;;
      *)
        cat /tmp/databasus-ployz.err >&2
        echo "Couldn't set up the databasus user for $var; check that its URL's user may create roles." >&2
        break
        ;;
    esac
  done
  unset PGPASSWORD
  rm -f /tmp/databasus-ployz.err
}

if [ -n "${BACKUP_USER_PASSWORD:-}" ]; then
  for var in $(compgen -e | grep '^DATABASE_URL_' | sort); do
    grant_backup_user "$var"
  done
fi
unset BACKUP_USER_PASSWORD PGCONNECT_TIMEOUT
for var in $(compgen -e | grep '^DATABASE_URL_'); do
  unset "$var"
done

exec /app/start.sh "$@"
