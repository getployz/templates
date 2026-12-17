# Documenso

Documenso is an open-source app for signing documents online, an alternative to DocuSign: upload a PDF, place signature and form fields on it, and send it to recipients, who sign in the browser. Documenso seals each completed document with a digital signature and a certificate of completion. This template runs Documenso with PostgreSQL, Redis and S3 storage, and makes its signing certificate for you.

## What gets deployed

- **documenso** (`documenso/documenso`) on port `3000`, public, with Documenso's `/api/health` health check, which fails when the database is down and also reports whether the signing certificate loads. It serves the app, the signing pages and the API, runs the background jobs, and migrates the database each time it starts.
- **postgres** for accounts, documents, fields, audit logs and settings.
- **redis** for Documenso's background job queue (BullMQ): emails, sealing signed documents and webhooks.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `documenso` bucket for uploaded and signed PDFs and the signing certificate. It has a public address, because Documenso's API hands out signed links to files in it.
- **signing**, a small script mounted on documenso that loads the signing certificate before Documenso starts.

The documenso service keeps no volume, so it can move between servers. The template generates `NEXTAUTH_SECRET`, `NEXT_PRIVATE_ENCRYPTION_KEY`, `NEXT_PRIVATE_ENCRYPTION_SECONDARY_KEY` and `NEXT_PRIVATE_SIGNING_PASSPHRASE` at install. Keep them: Documenso encrypts saved secrets with the keys, and the passphrase unlocks the signing certificate.

## Install

Documenso emails every signing link, and it won't let a new account sign in until its email address is confirmed by an emailed link. So it can't work without a mail server, and the install asks for one:

- **SMTP server**, **SMTP port** (587 for STARTTLS), **SMTP username** and **SMTP password** from your mail provider, such as Resend, Brevo, Postmark, Mailgun or Amazon SES.
- **Sender address**: an address your provider accepts, such as `sign@yourdomain.com`. Emails come from `Documenso <that address>`.

For a server that only offers implicit TLS on port 465, set the port to 465 and add `NEXT_PRIVATE_SMTP_SECURE=true` to the documenso service after install. To change SMTP later, edit the `NEXT_PRIVATE_SMTP_*` variables on the documenso service and deploy.

## First sign-in

Open your Documenso address from the documenso service in the Ployz dashboard and choose **Sign up**. Enter your name, email and a password, draw your signature, and choose **Create account**. Open the confirmation link Documenso emails you and choose **Continue**; you land on your documents, signed in.

Documenso keeps its own accounts, so there's no Ployz login in front of it, and signers open their own signing links without an account. Anyone who reaches the address can sign up. When everyone who needs an account has one, add `NEXT_PUBLIC_DISABLE_SIGNUP=true` to the documenso service and deploy, or limit sign-up to your company's email domain with `NEXT_PRIVATE_ALLOWED_SIGNUP_DOMAINS`.

## Your first document

Choose **Upload Document** and pick a PDF. Add recipients, choose **Add Fields**, place a **Signature** field for each, and choose **Send Document**, then **Send**. Each recipient gets an email with a signing link. When everyone has signed, Documenso seals the PDF, emails it to everyone, and the document shows **Completed**.

## Signing certificate

On its first start, the template makes a self-signed certificate for your Documenso address with the image's OpenSSL, protects it with the generated `NEXT_PRIVATE_SIGNING_PASSPHRASE`, and saves it as `signing/cert.p12` in the `documenso` bucket. Every later start, on any server, loads that same certificate. PDF readers show a self-signed certificate as not trusted, though the document's signature still proves it hasn't changed since signing.

To sign with a certificate from a certificate authority, add its `.p12` file, base64-encoded, as a Sealed `NEXT_PRIVATE_SIGNING_LOCAL_FILE_CONTENTS` variable on the documenso service, set `NEXT_PRIVATE_SIGNING_PASSPHRASE` to its password, and deploy. Documenso uses that variable instead of the saved certificate.

## Links

- [Documenso documentation](https://docs.documenso.com)
- [Self-hosting Documenso](https://docs.documenso.com/docs/self-hosting)
- [Signing certificate](https://docs.documenso.com/docs/self-hosting/configuration/signing-certificate)
- [Documenso on GitHub](https://github.com/documenso/documenso)
