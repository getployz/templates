# Mailpit

Mailpit is an email testing tool for developers. It's an SMTP server that keeps every email your apps send instead of delivering it, and a web inbox where you read them: HTML and text versions, headers, attachments and raw source, with checks for HTML that email clients don't support and for broken links. This template runs Mailpit from its official Docker image, behind your Ployz login.

## What gets deployed

- **mailpit** (`axllent/mailpit:v1`): the web inbox and API, public on port `8025` and checked at `/readyz`, and the SMTP server on port `1025`, on the private network only.
- **mailpit-data** volume (1 GB) at `/data`: the emails Mailpit keeps, the newest 500 by default.

The mailpit service exports `SMTP_HOST` (its private address) and `SMTP_PORT` (`1025`) for your other services to reference.

## Signing in

Mailpit sits behind the Ployz login: choose **Continue with Ployz** and sign in as you do to Ployz. Mailpit has no accounts of its own, so every member of your Ployz organization can read every email it holds.

The Ployz login guards Mailpit's public address. Its private address is reachable from every service on your Servers, which can send email to it over SMTP and read the inbox through its API without signing in.

## Sending email to Mailpit

Point an app's SMTP settings at Mailpit's private address:

| Setting | Value |
| --- | --- |
| Host | `${{ mailpit.SMTP_HOST }}` |
| Port | `${{ mailpit.SMTP_PORT }}` (1025) |
| TLS / STARTTLS | off |
| Username and password | any, or none |

Use your Mailpit service's name in place of `mailpit`. When an app takes its mail settings in its own form or install form rather than from variables, type the **Private address** shown under the mailpit service's **Networking** as the host and `1025` as the port.

Mailpit accepts any username and password, so an app that insists on SMTP sign-in still sends. It delivers nothing, so use it for staging and preview environments, never for mail real people should get.

## First run

1. Add Mailpit to the environment that runs your apps, from **Create** → **Template** on its canvas, and deploy.
2. Point an app's SMTP host and port at `${{ mailpit.SMTP_HOST }}` and `${{ mailpit.SMTP_PORT }}`, and deploy the app.
3. Open the mailpit service's address in the Ployz dashboard and choose **Continue with Ployz**.
4. Send an email from your app, such as a sign-up or a test email. It appears in Mailpit's inbox.

## Data

Mailpit keeps the newest 500 emails on its volume and deletes older ones as new ones arrive. Set `MP_MAX_MESSAGES` on the mailpit service to keep more, or `MP_MAX_AGE` (such as `7d`) to keep them by age. Every other `MP_` setting in [Mailpit's runtime options](https://mailpit.axllent.org/docs/configuration/runtime-options/) works as a variable too.

## Mail

Mailpit sends no mail of its own and doesn't relay what it catches.

## Links

- [Mailpit](https://mailpit.axllent.org)
- [Mailpit documentation](https://mailpit.axllent.org/docs/)
- [Mailpit on GitHub](https://github.com/axllent/mailpit)
- [The axllent/mailpit Docker image](https://hub.docker.com/r/axllent/mailpit)
