# Typebot

Typebot is a source-available chatbot builder: design bots and conversational forms from blocks on a canvas, then share them as a link or embed them on your site. This template runs Typebot's builder and viewer with PostgreSQL, Redis and S3 storage, the way Typebot's own Docker Compose file does.

## What gets deployed

- **typebot** (`baptistearno/typebot-builder`) on port `3000`, public: the builder where you sign in and design bots. It migrates the database when it starts. Its health check is Typebot's sign-in providers endpoint, `/api/auth/providers`.
- **viewer** (`baptistearno/typebot-viewer`) on port `3000`, public: serves published bots and the chat API on its own address, with the `/api/healthz` health check.
- **postgres** for bots, results, workspaces and accounts.
- **redis** for Typebot's sign-in rate limits.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `typebot` bucket for uploaded images, videos and files. It has a public address, because bots link their images straight from it.

Neither typebot nor viewer keeps a volume, so both can move between servers. The template generates `ENCRYPTION_SECRET` at install, which Typebot uses to encrypt saved credentials such as AI API keys and to sign sessions. Keep it.

## Install

Typebot has no passwords: it signs people in with a 6-digit code sent by email. So it can't sign anyone in without a mail server, and the install asks for one:

- **Your email**: the address you sign in with, in lowercase. It's also Typebot's `ADMIN_EMAIL`, which gives your workspace the Unlimited plan.
- **SMTP server**, **SMTP port** (587 for STARTTLS), **SMTP username** and **SMTP password** from your mail provider, such as Resend, Brevo, Postmark, Mailgun or Amazon SES.
- **Sender address**: an address your provider accepts, such as `bots@yourdomain.com`. Emails come from `Typebot <that address>`.

For a server that only offers implicit TLS on port 465, set the port to 465 and add `SMTP_SECURE=true` to the typebot service after install. To change SMTP later, edit the `SMTP_*` variables on both the typebot and viewer services and deploy.

## First sign-in

Open your Typebot address from the typebot service in the Ployz dashboard and enter your email. Type in the code Typebot emails you. You land in your workspace.

Sign-up is off (`DISABLE_SIGNUP=true`): only your install email and people you invite under **Settings & Members** → **Members** can sign in. Typebot keeps its own accounts, so there's no Ployz login in front of it, and your published bots stay open to visitors.

## Your first bot

Choose **Create a typebot**, start from scratch or from a template, and connect blocks such as **Text**, **Text input** and **Buttons**. **Test** runs the bot in the builder. **Publish** puts it on your viewer address, and **Share** gives you the link and the embed code for a bubble, popup or full page. Each chat's answers appear under **Results**.

## Storage

Bot images you upload are stored under `public/` in the `typebot` bucket, and anyone can read those files from the S3 address, as Typebot expects. Files your visitors upload through a **File** input also go under `public/` unless you set the input's visibility to **Private**; private files go under `private/` and open only with the store's generated keys or a short-lived signed link from the builder. Nobody can list the bucket or write to it without the keys. The typebot and viewer services reach the store on its public address, as browsers do, so signed links work for both.

## Links

- [Typebot documentation](https://docs.typebot.io)
- [Self-hosting Typebot](https://docs.typebot.io/self-hosting/get-started)
- [Configuration reference](https://docs.typebot.io/self-hosting/configuration)
- [Typebot on GitHub](https://github.com/baptisteArno/typebot.io)
