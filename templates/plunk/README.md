# Plunk

Plunk is an open-source email platform for transactional email, marketing campaigns and workflow automation, an alternative to SendGrid, Resend or Mailgun that sends through your own Amazon SES account. This template runs Plunk with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **plunk** (`ghcr.io/useplunk/plunk`) on port `80`, public: Plunk's dashboard. The one container runs Plunk's API, its background worker and the dashboard behind nginx, which picks the app by address, and it migrates the database each time it starts. Its health check is the API's `/health`. It keeps nothing on disk.
- **api** (`caddy:2`) on port `8080`, public: gives Plunk's API its own address. Your apps send to it, SES notifications arrive at it, and the one-click unsubscribe header in each email points at it. It also drops the Domain attribute from Plunk's session cookie, which Plunk would otherwise scope to the parent of a generated address, `ployz.app`, where every other Ployz app could read it. The browser keeps the cookie for the api address alone.
- **postgres** for projects, contacts, events, templates, campaigns, workflows and email history.
- **redis** for Plunk's sending and workflow queues.
- **s3** (`rustfs/rustfs`), an S3-compatible store with an `uploads` bucket for images you upload in the editor. It has a public address, and anyone can read the images so they load in your recipients' inboxes. Nobody can list the bucket or write to it without the store's keys.

The template generates `JWT_SECRET`, which signs sessions, and `TWO_FACTOR_ENCRYPTION_KEY`, which encrypts authenticator secrets, and lets people turn on two-factor sign-in under **Account**. Keep both: changing the encryption key resets everyone's two-factor setup.

## Install

Plunk sends through Amazon SES, so the install asks for an **AWS access key ID**, its **secret access key**, and the **AWS region** you send from. Create an IAM user with the policy in Plunk's [AWS SES setup](https://docs.useplunk.com/self-hosting/email-setup) guide.

Then finish that guide in AWS before you send anything: create an SNS topic subscribed over HTTPS to `https://<your api address>/webhooks/sns`, and two SES configuration sets, `plunk-tracking` and `plunk-no-tracking`, that publish their events to it. The template already uses those names. Plunk names one of the two sets on every email, so SES refuses to send until both exist, and the topic brings back deliveries, opens, clicks, bounces and complaints. Plunk confirms the subscription by itself. A new SES account is in the sandbox and only delivers to verified addresses until you request production access.

## First sign-in

Open your Plunk address from the plunk service in the Ployz dashboard, choose **Sign up** and create your account with an email and password. Then name your first project.

Anyone who reaches the dashboard can sign up, and every account can send through your AWS account. So once you and your teammates have accounts, add them to your project under **Settings** → **Team** (Plunk adds only people who already have an account), then open the plunk service in the Ployz dashboard, set the `DISABLE_SIGNUPS` variable to `true`, and deploy. To add someone later, set it back to `false` for a while.

Plunk keeps its own accounts, so there's no Ployz login in front of it. Its API, SES notifications and unsubscribe pages have to stay public anyway.

## Your first email

1. Under **Settings** → **Domains**, add the domain you send from and add the records Plunk shows at your DNS provider. Plunk checks them with SES every few minutes and marks the domain verified.
2. Under **Settings** → **General**, choose **Create API key** and copy the secret key.
3. Send an email:

   ```bash
   curl https://<your api address>/v1/send \
     -H "Authorization: Bearer <your secret key>" \
     -H "Content-Type: application/json" \
     -d '{"to":"you@example.com","from":{"name":"Acme","email":"hello@yourdomain.com"},"subject":"Hello","body":"<p>It works.</p>"}'
   ```

It shows up under **Activity**.

## Good to know

- Plunk emails nothing of its own, such as password resets, until you give it a project to send through: verify a domain in a project, then add `PLUNK_API_KEY` (that project's secret key) and `PLUNK_FROM_ADDRESS` (a sender on that domain) to the plunk service and deploy. Until then a reset link is neither sent nor written to the logs.
- Plunk's SMTP relay needs SMTP ports and a certificate, and Ployz routes only web traffic, so the template turns its SMTP settings off. Send through the API.
- To use your own domains, add one to the plunk service and one to the api service under the same parent domain, such as `app.example.com` and `api.example.com`.

## Links

- [Plunk documentation](https://docs.useplunk.com)
- [Self-hosting Plunk](https://docs.useplunk.com/self-hosting/introduction)
- [Environment variables](https://docs.useplunk.com/self-hosting/environment-variables)
- [Plunk on GitHub](https://github.com/useplunk/plunk)
