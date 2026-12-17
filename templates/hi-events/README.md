# Hi.Events

Hi.Events is an open-source event ticketing and management platform: event pages, tickets and products, checkout with your own Stripe account, promo codes, waitlists, attendee messages, check-in lists and reports. This template self-hosts Hi.Events on PostgreSQL, Redis and an S3 store.

## What gets deployed

- **hi-events** (`daveearley/hi.events-all-in-one:v2.2.0`, Hi.Events' official all-in-one image) on port `80`, public. One container runs the web app, the API, the queue worker and the scheduler, and every start runs the database migrations. Ployz checks the API and the server-rendered sign-in page with `curl`.
- **postgres** (PostgreSQL) for accounts, events, orders, attendees and settings.
- **redis** (Redis) for the job queue and cache.
- **s3** (SeaweedFS), an S3 store on its own public address: event images in the `hievents-public` bucket, which anyone can read, and some exports, such as answers to checkout questions, in `hievents-private`, downloaded through short-lived signed links.

The hi-events service keeps nothing on disk. The template generates `APP_KEY` and `JWT_SECRET`; keep both.

## First sign-in

Open your Hi.Events address from the hi-events service in the Ployz dashboard, choose **Sign up** and register, then name your organizer. Sign-up stays open after that, and each new sign-up gets a separate account with its own events, so once you've registered set `APP_DISABLE_REGISTRATION` to `true` on the hi-events service and deploy. Invite your team under **Settings** → **Team** once email is set up, since invitations go out by email.

Hi.Events keeps its own accounts, and ticket buyers don't need one, so there's no Ployz login in front of it.

## Email

The template doesn't set up email: `MAIL_MAILER` is `array`, which drops every message, so order confirmations, tickets, attendee messages and password resets aren't sent, and no reset link is written to the logs. Buyers still see their ticket on the order confirmation page. To send mail, set `MAIL_MAILER` to `smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (Sealed), `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME` on the hi-events service and deploy.

## Payments

Without Stripe keys you can sell free tickets and take offline payments. To take cards, set `STRIPE_PUBLIC_KEY` and `VITE_STRIPE_PUBLISHABLE_KEY` (your publishable key), and `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (Sealed) on the hi-events service, deploy, and point a Stripe webhook at `https://<your address>/api/public/webhooks/stripe`.

## Licence

Hi.Events is AGPL-3.0 with an added term: the "Powered by Hi.Events" footer stays on every page and email unless you buy a licence. Reserved seating, the box office and enterprise single sign-on are under Hi.Events' Enterprise Licence and need a paid licence for real events. See [hi.events/licensing](https://hi.events/licensing).

## Links

- [Hi.Events documentation](https://hi.events/docs)
- [Hi.Events on GitHub](https://github.com/HiEventsDev/hi.events)
