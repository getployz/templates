# Gatus

Gatus checks your websites, APIs, DNS records, TCP ports and certificates on a schedule, alerts you when a check fails, and shows the results on a public status page. Every check lives in one YAML file. This template runs it on your own server with a starter `config.yaml` you edit in the dashboard, and keeps the check history in PostgreSQL.

## What gets deployed

- **gatus** (`twinproduction/gatus`, a pinned release, since Gatus publishes no major or minor tags) on port `8080` with your domain and https, checked on `/health`. It has no volume.
- **gatus-config**: `config.yaml`, mounted at `/config`. It stores history in PostgreSQL and starts with two example checks: `https://example.org` and a DNS lookup through `1.1.1.1`.
- **postgres** (`postgres()`): the check results, uptime and events, on the `gatus-postgres-data` volume. Gatus reads its address from `DATABASE_URL`.

## Who can see it

The status page is public: anyone with the address sees each check's name, group, results and history. That's what a status page is for, so there's no Ployz login in front of it. To hide a check's address, add `ui: { hide-hostname: true, hide-url: true }` to it. To make the page private, turn on **Require Ployz login** on the gatus service's domain in the dashboard and deploy, or add Gatus's own [`security:` section](https://github.com/TwiN/gatus#security).

## Changing checks

Open the **gatus-config** config on the gatus service in the dashboard, edit `config.yaml` and deploy. If the file has a mistake, Gatus refuses to start, the deploy fails and the gatus service's logs say why, while the running Gatus keeps going.

Gatus replaces `${NAME}` in the file with the gatus service's variable of that name when it starts. Use it to keep secrets such as webhook URLs out of the file (add them as **Sealed** variables), and to check your other Ployz services by their private address, with a variable set to `${{ <service>.PLOYZ_PRIVATE_DOMAIN }}`.

## Alerts

Add a channel under `alerting:` (Slack, Discord, Teams, Telegram, ntfy, email over SMTP, PagerDuty and many more) and `alerts: [{ type: <channel> }]` to each check that should alert. See [Gatus's alerting docs](https://github.com/TwiN/gatus#alerting). Nothing is set up at install, so Gatus sends no alerts until you add one.

## Links

- [Gatus on GitHub](https://github.com/TwiN/gatus)
- [Configuration reference](https://github.com/TwiN/gatus#configuration)
- [PostgreSQL storage example](https://github.com/TwiN/gatus/tree/master/.examples/docker-compose-postgres-storage)
