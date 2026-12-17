#!/bin/bash
set -euo pipefail
cd /opt/cloudbeaver
mkdir -p workspace/.data workspace/GlobalConfiguration/.dbeaver
if [ ! -e workspace/.data/.cloudbeaver.runtime.conf ]; then
  install -m 0644 /etc/cloudbeaver-ployz/runtime.conf workspace/.data/.cloudbeaver.runtime.conf
fi

decode() {
  local s="$1" out="" hex
  while [[ "$s" =~ ^([^%]*)%([0-9A-Fa-f]{2})(.*)$ ]]; do
    printf -v hex '%b' "\\x${BASH_REMATCH[2]}"
    out+="${BASH_REMATCH[1]}$hex"
    s="${BASH_REMATCH[3]}"
  done
  printf '%s' "$out$s"
}
json() { local s="${1//\\/\\\\}"; s="${s//\"/\\\"}"; printf '"%s"' "$s"; }

entries=""
for var in $(compgen -e | grep '^DATABASE_URL_' | sort); do
  name="${var#DATABASE_URL_}"
  if [[ ! "$name" =~ ^[A-Z0-9_]+$ ]]; then
    echo "Skipping $var: use capital letters, digits and underscores in the name." >&2
    continue
  fi
  re='^(postgres|postgresql|mysql|mariadb)://([^:@/]+)(:([^@/]*))?@([^:/?@]+)(:([0-9]+))?(/([^?]*))?'
  if [[ ! "${!var}" =~ $re ]]; then
    echo "Skipping $var: not a PostgreSQL, MySQL or MariaDB URL." >&2
    continue
  fi
  scheme="${BASH_REMATCH[1]}" host="${BASH_REMATCH[5]}" port="${BASH_REMATCH[7]}"
  database="$(decode "${BASH_REMATCH[9]}")"
  export "CB_CONN_${name}_USER=$(decode "${BASH_REMATCH[2]}")" "CB_CONN_${name}_PASSWORD=$(decode "${BASH_REMATCH[4]}")"
  properties="{}"
  case "$scheme" in
    postgres|postgresql) provider=postgresql driver=postgres-jdbc port="${port:-5432}" database="${database:-postgres}" ;;
    mysql) provider=mysql driver=mysql8 port="${port:-3306}" properties='{ "allowPublicKeyRetrieval": "true" }' ;;
    mariadb) provider=mysql driver=mariaDB port="${port:-3306}" ;;
  esac
  entries+="${entries:+,}
    $(json "ployz-${name,,}"): {
      \"provider\": \"$provider\", \"driver\": \"$driver\", \"name\": $(json "${name,,}"), \"save-password\": true,
      \"configuration\": {
        \"host\": $(json "$host"), \"port\": \"$port\", \"database\": $(json "$database"), \"configurationType\": \"MANUAL\",
        \"auth-model\": \"native\", \"user\": \"\${CB_CONN_${name}_USER}\", \"password\": \"\${CB_CONN_${name}_PASSWORD}\",
        \"properties\": $properties
      }
    }"
done
printf '{\n  "folders": {},\n  "connections": {%s\n  }\n}\n' "$entries" > workspace/GlobalConfiguration/.dbeaver/data-sources-ployz.json
exec ./launch-product.sh "$@"
