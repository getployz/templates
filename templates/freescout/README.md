# FreeScout

FreeScout is an open-source help desk and shared inbox that works like Help Scout: mail sent to your support addresses arrives as conversations your team answers from the browser, with assignments, internal notes, saved replies, tags and collision detection. This template runs it on MariaDB.

## What gets deployed

- **freescout** (`nfrastack/freescout`) on port `80`, public. It runs nginx, PHP, FreeScout's queue worker and its once-a-minute scheduler, which fetches email. Its check loads the sign-in page, keeping one cookie so the check doesn't add a session every 10 seconds. Attachments, the configuration it generates on first start (with its app key), sessions and installed modules are on the `freescout-data` volume (10 GB).
- **mariadb** (`mariadb:12.3`) for conversations, customers, users and settings.

FreeScout publishes no Docker image of its own; its install guide points to Nfrastack's image, which follows each FreeScout release within days. The template pins a full image version, since Nfrastack publishes no major or minor tags.

## Install

In the Ployz dashboard, choose **Create**, pick FreeScout from the templates, enter the admin email and password, then **Stage template** and **Deploy**. The first start creates the database and the admin account, which takes about a minute.

## First sign-in

Open your FreeScout address from the freescout service in the Ployz dashboard and sign in with the admin email and password you chose. Put your own name in **Admin** → **Your Profile**, since customers see it on your replies. Then create a mailbox under **Manage** → **Mailboxes** → **New Mailbox** and fill in its **Connection Settings**: SMTP for sending, IMAP for fetching.

FreeScout keeps its own accounts, so there's no Ployz login in front of it. There's no sign-up; the admin adds agents under **Manage** → **Users**.

## Email

Mailboxes and FreeScout's own emails (invitations, password resets) start on PHP's mail() function, which this image can't deliver, so they're dropped until you choose **SMTP**: per mailbox in **Connection Settings** → **Sending Emails**, and for system emails in **Manage** → **Settings** → **Mail Settings**. A dropped password-reset email isn't written to the logs.

FreeScout refuses SMTP and IMAP servers on private addresses. To use one, such as a mail server in the same project, set `FREESCOUT_APP_REMOTE_HOST_WHITE_LIST` to its host on the freescout service and deploy. Any other variable starting with `FREESCOUT_` is written, without the prefix, into FreeScout's configuration on each start.

## License

FreeScout is open source under the [GNU AGPL-3.0](https://github.com/freescout-help-desk/freescout/blob/dist/LICENSE). Nfrastack's image is MIT-licensed.

## Links

- [FreeScout](https://freescout.net)
- [FreeScout wiki](https://github.com/freescout-help-desk/freescout/wiki)
- [FreeScout on GitHub](https://github.com/freescout-help-desk/freescout)
- [nfrastack/container-freescout](https://github.com/nfrastack/container-freescout)
