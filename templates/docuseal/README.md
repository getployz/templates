# DocuSeal

DocuSeal is an open-source app for signing documents online: upload a PDF, place signature and form fields on it, and send it to signers, who sign in the browser. DocuSeal seals each completed document with a signing certificate and an audit log. This template runs DocuSeal with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **docuseal** (`docuseal/docuseal`) on port `3000`, public, with the `/up` health check. It serves the app, the signing pages and the API, runs its background jobs, and upgrades the database each time it starts.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, templates, submissions and audit logs.
- **redis** (`redis:8`) for DocuSeal's background job queue.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `docuseal` bucket for documents, signatures and signed PDFs. It has a public address because DocuSeal sends browsers signed links to page images in it.

The docuseal service keeps no volume, so it can move between servers. The template generates `SECRET_KEY_BASE`, which signs sessions and file links and encrypts saved settings such as SMTP; keep it.

## Install

In the Ployz dashboard, choose **Create**, pick DocuSeal from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your DocuSeal address from the docuseal service in the Ployz dashboard. DocuSeal opens on its setup form: enter your name, company, email and a password, and leave **App URL** as your DocuSeal address. Do this right after the deploy, because the first account becomes the admin. Nobody can sign up after that; add people from **Settings → Users**.

DocuSeal keeps its own accounts, so there's no Ployz login in front of it. Signers open their own signing links and don't need an account.

## Email

The template doesn't set up email. Without it DocuSeal sends nothing, though a submission may still show an invitation as sent. Add your SMTP server under **Settings → Email**; DocuSeal keeps it in the database, so it survives deploys. Until then, copy each signer's link from the submission and send it yourself.

## Links

- [DocuSeal documentation](https://www.docuseal.com/docs)
- [DocuSeal on GitHub](https://github.com/docusealco/docuseal)
