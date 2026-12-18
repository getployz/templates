# Lago

Lago is an open-source billing platform for usage-based pricing: it meters the events your product sends, prices them with plans, and turns them into invoices, an alternative to Stripe Billing, Chargebee or Orb. This template runs Lago with PostgreSQL, Redis, S3 storage and its PDF service.

## What gets deployed

- **lago** (`getlago/front`) on port `8080`, public: Lago's web app, where you sign in and set up metrics, plans and customers. It's static files, so it keeps nothing.
- **api** (`getlago/api`) on port `3000`, public: Lago's API. The web app talks to it, your product sends events and manages customers through it, and payment providers send their webhooks to it. Before each deploy it migrates the database. Its health check is `/health`.
- **worker** (`getlago/api`): Lago's background jobs, which aggregate events, make invoices and their PDFs, and send webhooks and email.
- **clock** (`getlago/api`): Lago's scheduler, which queues the hourly and daily jobs, such as billing subscriptions when their period ends.
- **pdf** (`ghcr.io/getlago/lago-gotenberg`), private: Lago's build of Gotenberg, which turns invoices into PDFs.
- **postgres** for organizations, customers, plans, events, invoices and users.
- **redis** for Lago's job queues and cache.
- **s3** (`rustfs/rustfs`), an S3-compatible store with a `lago` bucket for invoice and credit note PDFs and exports. It has a public address because downloads go straight to it, through links that expire after a few minutes. Nobody can list the bucket or read a file without a signed link.

The template generates `SECRET_KEY_BASE`, three `LAGO_ENCRYPTION_*` keys that encrypt secrets such as payment provider keys, and `LAGO_RSA_SEED` on the api service. The worker and clock read them from there. Lago signs its webhooks with an RSA key, which each service derives from `LAGO_RSA_SEED` when it starts, so all three use the same key. Keep these values: new encryption keys make the encrypted data unreadable, and a new seed changes the key your webhook receivers check.

## First sign-in

Open your Lago address, shown on the lago service in the Ployz dashboard, choose **Sign up**, and enter your organization's name, your email and a password. That creates your organization with you as its admin.

Anyone who reaches the address can sign up and gets an organization of their own, so close sign-up once you have your account: on the lago service in the Ployz dashboard, set the `LAGO_DISABLE_SIGNUP` variable to `true` and deploy. The api service reads it from there, so new sign-ups are refused. Invite teammates under **Settings** → **Team & Security** → **Invite a member**. Lago gives you an invitation link to send them, and invitations keep working with sign-up closed.

Lago keeps its own accounts, so there's no Ployz login in front of it. Its API and the payment providers' webhooks have to stay public anyway.

## Your first invoice

1. Under **Billable metrics**, choose **Create a billable metric**, name it (for example `API calls`), pick **Count** as the aggregation type, and add it.
2. Under **Plans**, choose **Create a plan**, name it, choose **Add usage-based charge**, pick your metric, set a price per unit, and create the plan.
3. Under **Customers**, choose **Create a customer** with an external ID such as `cust_001`, open it, and choose **Assign a plan**.
4. Open **Developers** at the bottom of the menu, copy your API key under **API keys & ID**, and send events to your api address:

   ```bash
   curl https://<your api address>/api/v1/events \
     -H "Authorization: Bearer <your API key>" \
     -H "Content-Type: application/json" \
     -d '{"event":{"transaction_id":"1","external_subscription_id":"<subscription external ID>","code":"api_calls"}}'
   ```

   Copy the subscription's external ID from its **Actions** menu. The subscription's **Usage** tab shows the units and the amount so far.

At the end of the billing period Lago bills the subscription and makes the invoice and its PDF. To see one sooner, terminate the subscription from its **Actions** menu, which bills the usage so far.

## Good to know

- Lago sends no email until you give the worker service an SMTP server: add `LAGO_SMTP_ADDRESS`, `LAGO_SMTP_PORT`, `LAGO_SMTP_USERNAME`, `LAGO_SMTP_PASSWORD` (as a Sealed variable) and `LAGO_FROM_EMAIL`, and deploy. Until then **Forgot password** sends nothing and no reset link is written to the logs.
- Lago's own payment integrations (Stripe, Adyen, GoCardless and others) are under **Settings** → **Integrations**; their webhooks go to the api address.
- Some features, such as custom member roles, progressive billing, emailing invoices to your customers and the extra revenue dashboards, need a paid Lago Premium license, which you add as `LAGO_LICENSE` on the api, worker and clock services.
- Lago's own setup partitions its enriched events table with PostgreSQL's `pg_partman`, which this template's PostgreSQL doesn't have. Lago then keeps them in one table, which works the same and only matters at very high event volumes.
- To use your own domains, add one to the lago service and one to the api service. Both services read each other's address on the next deploy. Webhook tokens name the api address as their issuer, so receivers that check it need the new address.

## Links

- [Lago documentation](https://getlago.com/docs)
- [Self-hosted Lago](https://getlago.com/docs/guide/lago-self-hosted/docker)
- [API reference](https://getlago.com/docs/api-reference/intro)
- [Lago on GitHub](https://github.com/getlago/lago)
