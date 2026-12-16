# BookStack

BookStack is an open-source wiki for documentation, organised like a library: shelves hold books, books hold chapters, and chapters hold pages. Pages are written in a WYSIWYG or Markdown editor, with images, diagrams, attachments, revisions, tags, full-text search and page-level permissions. This template self-hosts BookStack on MySQL, with uploads in S3 storage.

## What gets deployed

- **bookstack** (`solidnerd/bookstack:26.12`) on port `8080`, public, with BookStack's `/status` check. Before each deploy it upgrades the database and, on the first one, sets up your admin account. Sessions and cache live in MySQL, so the service keeps no volume.
- **mysql** (MySQL 8.4) for pages, books, users and revisions.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `bookstack` bucket for images, drawings and attachments. It has a public address because BookStack links images in pages straight to it. Only `uploads/images` is readable without a key; attachments stay private and BookStack checks permissions before serving them.

BookStack has no official image. This template runs `solidnerd/bookstack`, a community image the BookStack docs list, on its `26.12` line, which picks up patch releases. The template generates `APP_KEY`, which encrypts sessions and saved secrets; keep it.

## Install

In the Ployz dashboard, choose **Create**, pick BookStack from the templates, and under **Customize** enter:

- **Admin email**: the email you sign in with.
- **Admin password**: at least 8 characters.

Then **Stage template** and **Deploy**.

## First sign-in

Open your BookStack address from the bookstack service in the Ployz dashboard and sign in with the admin email and password you chose. A plain BookStack starts with the well-known `admin@admin.com` / `password` login and doesn't make you change it; this template replaces that account before BookStack serves its first request. The install values are used once, so change your email or password later in BookStack, under **My Account**.

BookStack keeps its own accounts, so there's no Ployz login in front of it. Public sign-up and guest reading are off; add people under **Settings** → **Users**.

## Email

The template doesn't set up email. `MAIL_HOST` points at the bookstack service itself, where no mail server listens, so BookStack sends no invitations or password resets and **Forgot Password?** shows an error. Give new users their password yourself. To send mail, set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` (Sealed), `MAIL_ENCRYPTION` and `MAIL_FROM` on the bookstack service and deploy.

## Links

- [BookStack documentation](https://www.bookstackapp.com/docs/)
- [BookStack on Codeberg](https://codeberg.org/bookstack/bookstack)
- [solidnerd/bookstack image](https://github.com/solidnerd/docker-bookstack)
