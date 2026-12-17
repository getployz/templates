#!/usr/bin/env bash
set -eo pipefail

registered=/etc/passbolt/gpg/.ployz-admin-registered

register_admin() {
  until curl -fsS -o /dev/null http://127.0.0.1:8080/healthcheck/status.json; do
    sleep 5
  done
  local out
  if out=$(/usr/share/php/passbolt/bin/cake passbolt register_user -q \
    -u "$PASSBOLT_ADMIN_EMAIL" -f "$PASSBOLT_ADMIN_FIRST_NAME" -l "$PASSBOLT_ADMIN_LAST_NAME" -r admin 2>&1); then
    touch "$registered"
    echo "Ployz: registered $PASSBOLT_ADMIN_EMAIL as the first admin and queued the setup email."
  else
    echo "Ployz: could not register $PASSBOLT_ADMIN_EMAIL as the first admin; Passbolt said:" >&2
    echo "$out" >&2
  fi
}

if [ ! -f "$registered" ]; then
  register_admin &
fi

exec /docker-entrypoint.sh
