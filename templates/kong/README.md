# Kong Gateway

Kong Gateway is an open-source API gateway: it proxies your APIs and microservices and adds auth, rate limits, transforms and logging to them through plugins. This template self-hosts Kong Gateway OSS 3.9 in database mode, with Kong Manager, on PostgreSQL.

## What gets deployed

- **kong** (`kong:3.9`), the gateway, public on port `8000` with no Ployz login, since API clients call it directly. It has no Admin API or Kong Manager of its own, and runs Kong's database migrations before each deploy. Its health check is Kong's `/status/ready` on the status port `8100`. It keeps nothing on disk.
- **kong-manager** (`kong:3.9`), a second Kong node on the same database that proxies nothing. It serves Kong Manager at its address and the Admin API under `/api`, behind the Ployz login, because Kong Gateway OSS has no accounts or Admin API auth. Its `KONG_ADMIN_URL` variable points at the Admin API on the private network, for other services in the project.
- **kong-postgres** (PostgreSQL), which holds every service, route, consumer, plugin and certificate.

## First sign-in

Open the address on the kong-manager service and choose **Continue with Ployz**. Kong Manager has no sign-in of its own. Add a gateway service and a route there, then call the kong service's address with the route's path.

## Notes

- Kong 3.9 is the last open-source line; Kong publishes 3.10 and later only as the licensed Enterprise image. The template follows the `3.9` tag for patch releases.
- Kong trusts `X-Forwarded-For` and `X-Forwarded-Proto` from private addresses, where Ployz's proxy connects from, so plugins see the client's address and HTTPS-only routes work.
- Anonymous usage reports to Kong are off.

## Links

- [Kong Gateway documentation](https://developer.konghq.com/gateway/)
- [Kong on GitHub](https://github.com/Kong/kong)
- [Kong Docker image](https://hub.docker.com/_/kong)
