ui            = true
disable_mlock = true

listener "tcp" {
  address     = "[::]:8200"
  tls_disable = true
}

storage "postgresql" {
  ha_enabled          = "true"
  max_connect_retries = 0
}

seal "static" {
  current_key_id = "ployz-1"
  current_key    = "env://BAO_SEAL_KEY"
}
