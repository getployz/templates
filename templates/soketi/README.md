# Soketi

Soketi is an open-source WebSocket server that speaks the Pusher Channels protocol, so Laravel Echo, pusher-js and every Pusher server library work with it unchanged. This template self-hosts Soketi with one app and Redis.

## What gets deployed

- **soketi** (`quay.io/soketi/soketi:1.6-16-alpine`) on port `6001`, public, serving WebSocket connections and the Pusher HTTP API on one https address. Its health check is Soketi's `/ready`. It keeps nothing on disk.
- **soketi-redis** (Redis), which Soketi uses to share channels, presence members, its cache and rate limits between replicas, and to queue webhooks.

## Install inputs

- **App key**: the public key web pages connect with (`PUSHER_APP_KEY`).
- **App secret** (Sealed): the key your server signs its requests with (`PUSHER_APP_SECRET`).

The app ID is `app`.

## Connect a client

Soketi has no web interface; opening its address shows `OK`. Point your Pusher client at the soketi service's address with port `443` and TLS on, and your server's Pusher library at the same address with the app ID, key and secret. Apps in the same project can read the `SOKETI_DEFAULT_APP_*`, `PUSHER_HOST` and `PUSHER_PORT` variables from the soketi service and connect over the private network. There's no Ployz login in front, because browsers and servers connect with the app's keys.

## Links

- [Soketi documentation](https://docs.soketi.app)
- [Soketi on GitHub](https://github.com/soketi/soketi)
- [Soketi image on Quay](https://quay.io/repository/soketi/soketi)
