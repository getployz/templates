rm -f /tmp/admin-ready
windmill &
pid=$!
trap 'kill -TERM $pid; wait $pid; exit' TERM INT
api=http://127.0.0.1:8000/api
body() { python3 -c 'import json, os, sys; print(json.dumps({"email": os.environ[sys.argv[1]], "password": os.environ[sys.argv[2]], "super_admin": True}))' "$1" "$2"; }
login() { curl -fs -X POST $api/auth/login -H 'content-type: application/json' -d "$(body "$1" "$2")"; }
until curl -fs -o /dev/null $api/version; do
  kill -0 $pid 2>/dev/null || exit 1
  sleep 2
done
DEFAULT_EMAIL=admin@windmill.dev DEFAULT_PASSWORD=changeme
export DEFAULT_EMAIL DEFAULT_PASSWORD
default=$(login DEFAULT_EMAIL DEFAULT_PASSWORD)
if [ -n "$default" ]; then
  echo "Replacing the default admin@windmill.dev account with $ADMIN_EMAIL"
  curl -fsS -o /dev/null -X POST $api/users/create -H "authorization: Bearer $default" -H 'content-type: application/json' -d "$(body ADMIN_EMAIL ADMIN_PASSWORD)"
  admin=$(login ADMIN_EMAIL ADMIN_PASSWORD)
  [ -n "$admin" ] && curl -fsS -o /dev/null -X DELETE $api/users/delete/admin@windmill.dev -H "authorization: Bearer $admin" && touch /tmp/admin-ready
else
  touch /tmp/admin-ready
fi
wait $pid
