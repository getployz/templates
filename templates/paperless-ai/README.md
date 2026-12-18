# Paperless-AI

Paperless-AI adds an AI assistant to Paperless-ngx. A language model of your choice reads each new document and sets its title, tags, correspondent, document type, date and custom fields in Paperless-ngx. *Ask your archive* answers questions about your documents with links to its sources. It can also be the archive itself, without Paperless-ngx. This template self-hosts Paperless-AI from its official image.

## What gets deployed

- **paperless-ai** (`clusterzx/paperless-ai`) on port `3000`, public over https. Its health check is Paperless-AI's `/health`.
- **paperless-ai-data**, a 10 GB volume at `/app/data`. It holds settings, accounts, the SQLite databases, downloaded OCR and embedding models, backups and the built-in archive's files.

The template generates `JWT_SECRET`, which signs sign-ins and encrypts stored mail passwords and tokens, so don't change it after setup. It sets `TRUST_PROXY=1` for Ployz's proxy, so Paperless-AI's login rate limit sees each visitor's address. Every other setting, Paperless-ngx and the AI provider included, is made in the setup wizard and saved on the volume. Settings you later set as variables on the service lock that setting in the UI.

## First run

1. Open the address on the paperless-ai service. The setup wizard is open to anyone until the first account exists, so create your administrator account right after the deploy.
2. Choose **With Paperless-ngx** and enter your Paperless-ngx https address and an API token (**My Profile** → **API Auth Token** in Paperless-ngx), or choose **Built-in archive**.
3. Pick your AI provider and model, choose what the AI may fill in, answer the questions on how titles and tags should look, and click **Finish setup**.
4. Open a document under **Documents** and click **Analyse again**. The title, tags, correspondent and type it writes appear in Paperless-ngx, and **History** lists each change with an undo button.

There's no Ployz login in front of Paperless-AI: it has its own accounts, two-factor sign-in and API keys, which the browser extension and scripts use.

## Notes

- **Paperless-ngx on Ployz:** use the paperless-ngx service's https address. Paperless-ngx's template only answers on that address, so its private address doesn't work.
- **Email:** Paperless-AI sends no password-reset emails; an administrator sets new passwords. SMTP is only for workflow notifications.

Upstream: [GitHub](https://github.com/clusterzx/paperless-ai), [documentation](https://github.com/clusterzx/paperless-ai/tree/main/docs/guide).
