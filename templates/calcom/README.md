# Cal.com

Cal.com is an open-source scheduling app: you set your availability, create event types and share a booking page where people pick a time, and Cal.com checks your connected calendars for conflicts. This template runs Cal.com with PostgreSQL.

## What gets deployed

- **calcom** (`calcom/cal.com`) on port `3000`, public, with the `/api/version` health check. It serves the app, your booking pages and the API, and upgrades the database each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, event types, availability and bookings.

The calcom service keeps no volume. The template generates `NEXTAUTH_SECRET`, which signs sign-in sessions, and `CALENDSO_ENCRYPTION_KEY`, which encrypts calendar and app credentials in the database. Keep both: a new encryption key can't read credentials saved with the old one.

## Install

In the Ployz dashboard, choose **Create**, pick Cal.com from the templates, then **Stage template** and **Deploy**. There's nothing to fill in. The first start sets up the database and takes a couple of minutes.

## First sign-in

Open your Cal.com address from the calcom service in the Ployz dashboard. Cal.com opens on its setup page: create the admin account with a username, your name, your email and a password of at least 15 characters with upper and lower case letters and a number. Keep the free AGPLv3 license, choose the apps to turn on and choose **Finish**; Cal.com signs you in and runs a short onboarding. Do this right after the deploy, because the setup page is open until someone completes it.

Cal.com opens its admin pages, such as **Settings → Admin**, to the admin account only once two-factor authentication is on: turn it on under **Settings → Security**, then sign out and back in.

Cal.com keeps its own accounts, so there's no Ployz login in front of it. Your booking pages are public, so people can book you without an account. Visitors can also sign up for their own accounts at `/signup`; add `NEXT_PUBLIC_DISABLE_SIGNUP=true` to the calcom service and deploy to turn that off.

## Email

The template doesn't set up email, so booking confirmations, reminders and password reset links aren't sent. Bookings still go through and show under **Bookings**. To send email, add `EMAIL_SERVER_HOST`, `EMAIL_SERVER_PORT`, `EMAIL_SERVER_USER`, a Sealed `EMAIL_SERVER_PASSWORD`, `EMAIL_FROM` and `EMAIL_FROM_NAME` to the calcom service, then deploy.

## Version

The template runs `calcom/cal.com:v6.2.0`, the newest image Cal.com has published, from March 2026. Cal.com tags its images only with full versions, and its open-source community edition, Cal.diy, doesn't publish an image yet.

## Links

- [Cal.com documentation](https://cal.com/docs)
- [Self-hosting Cal.com with Docker](https://cal.com/docs/self-hosting/docker)
- [Cal.com on GitHub](https://github.com/calcom/cal.com)
