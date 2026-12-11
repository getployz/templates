# Stirling PDF

Stirling PDF is a self-hosted PDF toolkit you use in a browser, a private alternative to iLovePDF, Smallpdf and Adobe Acrobat online. Merge, split, rotate, compress, redact, sign and password-protect PDFs, OCR scanned pages into searchable text, and convert between PDF, Word, Excel, PowerPoint, images and HTML. The tools run on your own server; Stirling only sends document content elsewhere if an admin turns on a cloud AI provider, which is off by default. This template self-hosts the same image as Stirling's official Docker Compose file.

## What gets deployed

- **stirling-pdf** (`stirlingtools/stirling-pdf`, the standard image upstream recommends) on port `8080`, public over https. It includes LibreOffice for Office conversions, Tesseract and OCRmyPDF for OCR, plus Ghostscript, QPDF, WeasyPrint, Calibre and ImageMagick. Its health check is Stirling's own `/api/v1/info/status`.
- **stirling-pdf-data**, a 5 GB volume at `/configs`. It holds the settings, the built-in user database and its backups, the generated keys, the files users save to **My Files**, and the OCR languages.

Stirling publishes only full version tags, so the template pins the current release; update it from the service's **Container image** in the dashboard.

## First run

1. Open your Stirling PDF address, shown on the stirling-pdf service in the Ployz dashboard. The first start takes about a minute.
2. Sign in with the admin username and password you entered when you installed. Stirling asks once whether to send anonymous usage analytics.
3. Drop two PDFs into the file library, pick **Merge** under **PDF Tools**, and download the result. **OCR / Cleanup scans** makes a scanned PDF searchable, and **Convert** turns a .docx into a PDF.

## Login

Stirling PDF keeps its own login, so there's no Ployz login in front of it. The template turns login on and creates the first admin from your install inputs before anyone can reach the address, so Stirling's default `admin`/`stirling` account and its first-visitor setup form never appear on the internet. The desktop app and the REST API sign in with these Stirling accounts and API keys too.

The install password only creates the first account. Change it later inside Stirling PDF; editing the service's variables does nothing once the account exists. Add people under **Settings** → **Workspace** → **Users** with **Create account directly**. The free plan covers up to 5 users.

## OCR languages

English, German, French, Portuguese and Simplified Chinese are built in. Add more in **Settings** → **Server** → **Advanced** → **Download additional tessdata languages**. The template keeps the language folder on the volume, so downloaded languages survive redeploys and image updates.

## Storage and scaling

Stirling PDF's database is built in and lives on the volume, and S3 storage needs a paid plan, so the service runs on one server. Grow the volume in the dashboard under its **Settings** → **Storage limit** → **Grow** if people save many files to **My Files**.

## Links

- [Stirling PDF documentation](https://docs.stirlingpdf.com)
- [Install with Docker](https://docs.stirlingpdf.com/Server/Install/Docker/)
- [Stirling PDF on GitHub](https://github.com/Stirling-Tools/Stirling-PDF)
