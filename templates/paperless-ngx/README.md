# Paperless-ngx

Paperless-ngx is a self-hosted document management system that turns paper into a searchable archive. Upload a scan, a photo of a letter or a PDF, and it reads the text with OCR, makes a searchable PDF copy when the original has no text layer, and suggests tags, a correspondent and a document type it learns from how you file. Then you find any bill, contract or receipt by searching for a word in it. This template self-hosts Paperless-ngx with the same services as its official Docker Compose file.

## What gets deployed

- **paperless-ngx** (`ghcr.io/paperless-ngx/paperless-ngx:3.5`) on port `8000`, public over https. It runs the web app, the REST API the mobile apps use, and the workers that OCR and file your documents. Its health check curls the login page on `localhost`, as the image's own check does for `/`.
- **postgres**, PostgreSQL with a generated password, from the shared `postgres()` block. It holds your tags, correspondents, users and the text of each document.
- **valkey**, the task broker for the document workers, with a generated password.
- **tika** (`apache/tika`) and **gotenberg** (`gotenberg/gotenberg:8`), private, in the default variant only. Tika reads the text of Office and email files and Gotenberg converts them to PDF. Gotenberg runs with JavaScript off and only local files allowed, as in upstream's compose file.

The template generates `PAPERLESS_SECRET_KEY`, sets `PAPERLESS_URL` to the service's https address, and creates the admin account from the username and password you enter when you install.

## Variants

Pick one under **Customize** when you install:

- **With Office documents (Tika/Gotenberg)**, the default, also takes Word, Excel, PowerPoint, LibreOffice and `.eml` email files. Plan on 4 GB of memory.
- **Basic** takes PDFs, scans, photos of paper and plain text, and runs in 2 GB of memory. Paperless-ngx refuses Office files in this variant, and `.eml` emails fail to import.

## First run

1. Open your Paperless-ngx address, shown on the paperless-ngx service in the Ployz dashboard.
2. Sign in with the admin username and password you entered when you installed.
3. Drag a PDF or a scan onto the dashboard page. OCR runs in the background and takes a few seconds per page.
4. Search for a word from the document. Then set up tags, correspondents and document types under **Manage**.

Sign-up is closed, so only accounts you create can sign in; add people under **Administration** → **Users & Groups**. Paperless-ngx keeps its own accounts, which the mobile apps sign in with, so there's no Ployz login in front of it.

The **Document language** input sets the OCR language (`PAPERLESS_OCR_LANGUAGE`). English, German, French, Italian and Spanish are built in.

## Storage

- `media` (10 GB to start) holds your originals and the archived, searchable PDFs.
- `data` holds the search index and the model that learns your tags.
- `consume` is Paperless-ngx's watched import folder.

Paperless-ngx doesn't support S3, so the paperless-ngx service keeps its volumes and runs on one server. Grow a volume in the dashboard under its **Settings** → **Storage limit** → **Grow**. Back up the postgres service with the `media` and `data` volumes, and keep a copy off the server.

## Links

- [Paperless-ngx documentation](https://docs.paperless-ngx.com)
- [Paperless-ngx on GitHub](https://github.com/paperless-ngx/paperless-ngx)
- [Paperless-ngx's Docker Compose files](https://github.com/paperless-ngx/paperless-ngx/tree/main/docker/compose)
