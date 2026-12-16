# Hoppscotch

Hoppscotch is an open-source API client, a lighter alternative to Postman and Insomnia that runs in your browser. Build and send REST, GraphQL, WebSocket, Server-Sent Events, MQTT and Socket.IO requests, keep them in collections, switch environments, and share collections with your team. This template self-hosts the Community Edition.

## What gets deployed

- **hoppscotch** (`hoppscotch/hoppscotch`, the all-in-one image) on port `80`, public over https. One address serves the web app at `/`, the admin dashboard at `/admin` and the backend at `/backend`, which is the subpath mode the desktop app needs. Before each deploy it runs Hoppscotch's database migrations. Its health check is the backend's own `/backend/ping`, through the image's web server.
- **postgres** (PostgreSQL) with its data on a volume. It holds accounts, workspaces, collections, environments, history and the admin settings.

The template generates `DATA_ENCRYPTION_KEY`, which encrypts the sign-in settings and other secrets Hoppscotch saves in PostgreSQL. Hoppscotch publishes only full release tags, so the template pins the current release; update it from the service's **Container image** in the dashboard.

## First run

1. Open your Hoppscotch address, shown on the hoppscotch service in the Ployz dashboard, and add `/admin` to it. The first visit opens Hoppscotch's setup.
2. Pick how people sign in, then choose **Add Auth Configurations**:
   - **SMTP** emails sign-in links. Tick **Use Custom SMTP Configurations** and enter your mail server's host, port and a sender address it accepts, plus its username and password if it needs them.
   - **OAuth** signs people in with GitHub, Google or Microsoft. Create an OAuth app with the callback URL the form shows, and paste its client ID and secret.

   Choose **Save Auth Config**. Hoppscotch restarts to load it, which takes about 30 seconds.
3. Sign in to the admin dashboard with that method, such as **Send magic link** and the link in your email. The first account becomes the admin. Choose your data-sharing settings and **Continue to Dashboard**.
4. Open your Hoppscotch address; the same browser is already signed in. Under **Collections**, choose **Add new** and name a collection. Enter a request such as `GET https://echo.hoppscotch.io`, **Save** it into the collection and choose **Send**.

## Login

Hoppscotch keeps its own accounts, so there's no Ployz login in front of it. It has no passwords: people sign in with an emailed link or an OAuth provider, which you set up on the first visit to `/admin`. Until the first person signs in, that setup form is open to anyone who finds the address, so finish it right after the first deploy. The first account becomes the admin.

The Community Edition has no sign-up switch: anyone who can sign in through your providers gets an account, which with **SMTP** on means anyone with an email address. A new account sees only its own personal workspace and the team workspaces it's invited to. Remove accounts under **Users** in the admin dashboard, or use only an OAuth provider you control to keep strangers out.

Hoppscotch saves the sign-in settings in PostgreSQL, not in the service's variables, so they survive redeploys. Change them later under **Settings** in the admin dashboard. With SMTP turned off, Hoppscotch sends no mail and logs no sign-in links.

## Storage and scaling

The hoppscotch service keeps no volume, so it can move between servers. It runs one replica: its realtime updates for team workspaces are kept in memory.

## Links

- [Hoppscotch self-hosting documentation](https://docs.hoppscotch.io/documentation/self-host/getting-started)
- [Install and build the Community Edition](https://docs.hoppscotch.io/documentation/self-host/community-edition/install-and-build)
- [Hoppscotch on GitHub](https://github.com/hoppscotch/hoppscotch)
