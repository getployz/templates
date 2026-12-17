# Rallly

Rallly is an open-source app for scheduling polls, an alternative to Doodle: create a poll with a few dates or times, share its link, let everyone vote without an account, and pick the time that suits most people. This template runs Rallly with PostgreSQL and S3 storage.

## What gets deployed

- **rallly** (`lukevella/rallly`) on port `3000`, public, with Rallly's `/api/status` health check. It serves the app and its API, and migrates the database each time it starts.
- **postgres** for accounts, polls, votes and comments.
- **s3** (`chrislusf/seaweedfs`), a private S3-compatible store with a `rallly` bucket for profile pictures, space icons and branding images. Rallly reads and serves those files itself.

The rallly service keeps no volume, so it can move between servers. The template generates `SECRET_PASSWORD`, which encrypts sign-in sessions; keep it.

## Install

Rallly signs people in with a 6-digit code sent by email until they set a password, so it can't sign anyone in the first time without a mail server. The install asks for:

- **Admin email**: the address you'll sign in with to claim the admin role. Rallly also shows it to users as the support contact.
- **SMTP server**, **SMTP port** (587 for STARTTLS), **SMTP username** and **SMTP password** from your mail provider, such as Resend, Brevo, Postmark, Mailgun or Amazon SES.
- **Sender address**: an address your provider accepts, such as `polls@yourdomain.com`.

For a server that only offers implicit TLS on port 465, set the port to 465 and add `SMTP_SECURE=true` to the rallly service after install. To change SMTP later, edit the `SMTP_*` variables on the rallly service and deploy.

## First sign-in

Open your Rallly address from the rallly service in the Ployz dashboard. Rallly opens on its sign-in page: enter the admin email, choose **Continue with email**, and type in the code Rallly emails you. Enter your name, pick **Personal** and choose **Continue**. Then open `/control-panel` on your Rallly address and choose **Make me an admin**. To skip the emailed code next time, set a password under **Settings** → **Security**.

Rallly keeps its own accounts, so there's no Ployz login in front of it, and poll links stay open to participants. Anyone who reaches the address can sign up; turn **User registration** off under **Control Panel** → **Settings**, or limit it with `ALLOWED_EMAILS` on the rallly service.

Rallly is free for one user. Accounts for more people, in a shared space, need a license for Rallly 4 from [rallly.co](https://support.rallly.co/self-hosting/licensing), which you activate under **Control Panel** → **License**. Participants who only vote don't count.

## Your first poll

Choose **Create**, give the poll a title, pick dates or time slots, and choose **Create poll**. Choose **Copy invite link** and share it. Participants mark the options that work for them. When the votes are in, open **Results**, pick the best option and choose **Finalize and notify**; Rallly emails everyone who left an email a calendar invite.

## Links

- [Rallly self-hosting docs](https://support.rallly.co/self-hosting/introduction)
- [Configuration reference](https://support.rallly.co/self-hosting/configuration)
- [Rallly on GitHub](https://github.com/lukevella/rallly)
