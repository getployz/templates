# Mattermost

[Mattermost](https://mattermost.com) is open-source team chat, a self-hosted alternative to Slack: teams, public and private channels, direct messages, threads, file sharing, search, and desktop and mobile apps. This template runs Mattermost Team Edition on PostgreSQL, with uploaded files in S3 storage, on your own server.

## What gets deployed

- **mattermost** (`mattermost/mattermost-team-edition:11.7`) on port `8065`, public, with Mattermost's own `/api/v4/system/ping` health check. It keeps no volume: messages and settings live in PostgreSQL and files in S3, so it can move between your servers.
- **mattermost-postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) holds users, teams, channels, messages and Mattermost's configuration.
- **mattermost-s3** (`chrislusf/seaweedfs`) is a private S3-compatible store for file uploads, images, profile pictures and installed plugins, in the `mattermost` bucket.

Mattermost's address is your service's https address, and the live connection the web and mobile apps keep open (a WebSocket) goes through it too, so new messages show up without a refresh.

### Version

The image follows Mattermost 11.7, the current [Extended Support Release](https://docs.mattermost.com/product-overview/release-policy.html), which gets security and bug fixes until May 2027. Mattermost's monthly feature releases (12.x) get fixes for only three months each. When Mattermost ships a newer 11.7 patch, the mattermost service in the dashboard shows **Newer image**; choose **Update** and deploy to move to it. A **Redeploy** keeps the image it ran.

### Differences from upstream's Docker Compose

Mattermost's [Docker setup](https://github.com/mattermost/docker) keeps files, config, plugins and logs in bind mounts next to an nginx container. Here:

- **Configuration lives in the database** (`MM_CONFIG`), so changes you make in the System Console survive redeploys and moves without a config volume.
- **Files go to S3** (`MM_FILESETTINGS_DRIVERNAME=amazons3`). Mattermost streams every file through its own address and checks the viewer's access, so the S3 store stays private.
- **No nginx.** Ployz's ingress gives the https address and passes WebSockets through.
- Logs go to the console only, at info level, and show in the dashboard.

## First run

Open your Mattermost address from the mattermost service in the dashboard. The first account created on a new Mattermost becomes its **system admin**, so create it right after the deploy: on **Create your account**, enter your email, a username and a password, tick the policy box and choose **Create account**. Name your organization to create your first team, skip the tools step, and choose **Finish setup** on the invite step, which also shows the team's invite link. Mattermost opens the team's **Town Square** channel.

After that first account, sign-up is closed: Mattermost refuses new accounts unless they come with an invite. Invite people from the team menu → **Invite People**, which gives a link to share or sends email invites once SMTP is set up. To let anyone with the address sign up, turn on **System Console** → **Authentication** → **Signup** → **Enable Open Server**.

Mattermost keeps its own accounts, and the desktop and mobile apps sign in with them, so there's no Ployz login in front of it.

## Desktop and mobile apps

Install the Mattermost app from [mattermost.com/apps](https://mattermost.com/apps), the App Store or Google Play, enter your Mattermost address as the server URL, and sign in with your Mattermost account. Messages arrive live while the app is open.

Push notifications to a phone in the background start switched off. To turn them on, open **System Console** → **Environment** → **Push Notification Server**, set **Enable Push Notifications** to **Use TPNS connection to send notifications to iOS and Android apps** (Mattermost's free Test Push Notification Service, with no delivery guarantee), and save.

## Email

The template doesn't set up email, so Mattermost sends no notification emails or email invites, and **Forgot password** fails. A system admin can reset anyone's password from **System Console** → **User Management** → **Users**, from the menu in the user's **Actions** column → **Reset password**. To send email, fill in **System Console** → **Environment** → **SMTP**, choose **Test Connection**, then set your notification sender under **Site Configuration** → **Notifications**. These settings are saved in the database.

## Limits of Team Edition

Mattermost Team Edition is the free build of Mattermost. Since version 11 it allows up to 250 active accounts (deactivated ones don't count) and has no SSO; Mattermost's Enterprise and Entry editions need a different image and a license.

Voice calls (the built-in Calls plugin) send audio over port `8443` (UDP, or TCP as a fallback), and this template exposes only the https address, so calls don't connect. Chat, threads, file sharing and integrations all work over https.

## Links

- [Mattermost documentation](https://docs.mattermost.com)
- [Configuration settings](https://docs.mattermost.com/administration-guide/configure/configuration-settings.html)
- [Mattermost on GitHub](https://github.com/mattermost/mattermost)
