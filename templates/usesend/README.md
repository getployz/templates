# useSend

useSend (formerly Unsend) is an open-source email sending platform, an alternative to Resend, SendGrid and Postmark that sends through your own Amazon SES account. Your apps send through its REST API or SDKs; useSend verifies your domains, tracks delivery, bounces, complaints, opens and clicks, and adds contacts, templates and marketing campaigns. This template runs useSend with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **usesend** (`usesend/usesend`) on port `3000`, public, with useSend's `/api/health` health check. It serves the dashboard, the API (`/api/v1`) and the SNS callback that brings delivery events back from SES, runs the sending queues, and migrates the database each time it starts. It keeps nothing on disk.
- **postgres** for teams, domains, emails, contacts, campaigns and events.
- **redis** for useSend's sending, webhook and contact queues.
- **s3** (`rustfs/rustfs`), an S3-compatible store with a `usesend` bucket for images you add in the email editor. It has a public address: the browser uploads to it through signed links, and anyone can read the images, so they load in your recipients' inboxes. Nobody can list the bucket or write to it without a signed link.

The template generates `NEXTAUTH_SECRET`, which signs sign-in sessions.

## Install

useSend signs people in with GitHub and sends through Amazon SES, so the install asks for both:

- **GitHub OAuth app Client ID** and **client secret**: create an OAuth app in GitHub under **Settings** → **Developer settings** → **OAuth Apps**. GitHub asks for a homepage and an **Authorization callback URL** up front; any placeholder such as `https://example.com` works for both. Once you know your useSend address, set the app's **Authorization callback URL** to `https://<your useSend address>/api/auth/callback/github`.
- **AWS access key ID** and **secret access key** for an IAM user with the `AmazonSESFullAccess` and `AmazonSNSFullAccess` policies. useSend sends through SES and creates the SNS topic and configuration sets that report deliveries.
- **Default AWS region**: the SES region useSend suggests, `us-east-1` unless you pick another.

## First sign-in

Open your useSend address from the usesend service in the Ployz dashboard and choose **Continue with GitHub**. The first person to sign in gets the account and becomes the instance admin. After that, useSend only lets in people invited under **Settings** → **Team**, so sign in right after the deploy.

useSend keeps its own accounts, so there's no Ployz login in front of it. Its API, SNS callback, unsubscribe links and campaign images have to stay reachable from the internet anyway.

useSend then asks for its SES settings. Keep the region, set **Callback URL** to your useSend address, and choose **Create**: useSend creates an SNS topic in your AWS account, subscribes its callback, and sets up the configuration sets that track each email. Then name your team.

## Your first email

1. Under **Domains**, choose **Add domain** and enter the domain you send from. Add the MX and TXT records it shows at your DNS provider and choose **Verify domain**.
2. Under **Developer settings** → **API Keys**, choose **Add API Key** and copy the key.
3. Send an email:

   ```bash
   curl https://<your useSend address>/api/v1/emails \
     -H "Authorization: Bearer <your API key>" \
     -H "Content-Type: application/json" \
     -d '{"to":"you@example.com","from":"Acme <hello@yourdomain.com>","subject":"Hello","html":"<p>It works.</p>"}'
   ```

It shows up under **Emails**, first as sent and then as delivered once SES reports back. A new SES account is in the sandbox and only delivers to verified addresses; request production access in the SES console.

## Good to know

- useSend has no email or password sign-in here, only GitHub, so there's no reset link to lose and nothing sign-in related is written to the logs.
- The **SMTP** tab under **Developer settings** describes useSend Cloud's SMTP relay. Ployz routes only web traffic, so this template doesn't run useSend's own SMTP proxy; send through the API or an SDK.
- To cap how long email bodies are kept, add `EMAIL_CLEANUP_DAYS` (for example `30`) to the usesend service and deploy.
- SES settings, domains and teams live in PostgreSQL, so they stay through deploys.

## Links

- [useSend documentation](https://docs.usesend.com)
- [Self-hosting useSend](https://docs.usesend.com/self-hosting/overview)
- [API reference](https://docs.usesend.com/api-reference/introduction)
- [useSend on GitHub](https://github.com/usesend/useSend)
