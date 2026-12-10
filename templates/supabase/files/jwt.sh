b64url() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }
sign() {
  header=$(printf '%s' '{"alg":"HS256","typ":"JWT"}' | b64url)
  payload=$(printf '{"role":"%s","iss":"supabase","iat":1767225600,"exp":2082758400}' "$1" | b64url)
  signature=$(printf '%s.%s' "$header" "$payload" | openssl dgst -sha256 -hmac "$JWT_SECRET" -binary | b64url)
  printf '%s.%s.%s' "$header" "$payload" "$signature"
}
SUPABASE_ANON_KEY=$(sign anon)
SUPABASE_SERVICE_KEY=$(sign service_role)
SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_KEY
export SUPABASE_ANON_KEY SUPABASE_SERVICE_KEY SUPABASE_SERVICE_ROLE_KEY
