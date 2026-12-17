#!/usr/bin/env bash
set -eo pipefail

register_admin() {
  until curl -fsS -o /dev/null http://127.0.0.1:8080/healthcheck/status.json; do
    sleep 5
  done
  if /usr/share/php/passbolt/bin/cake passbolt register_user -q \
    -u "$PASSBOLT_ADMIN_EMAIL" -f "$PASSBOLT_ADMIN_FIRST_NAME" -l "$PASSBOLT_ADMIN_LAST_NAME" -r admin >/dev/null 2>&1; then
    echo "Ployz: registered $PASSBOLT_ADMIN_EMAIL as the first admin and emailed the setup link."
  fi
}

register_admin &

exec /docker-entrypoint.sh
