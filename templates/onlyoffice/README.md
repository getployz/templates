# OnlyOffice Docs

OnlyOffice Docs is an open-source office suite in the browser: it edits Word, Excel and PowerPoint files (.docx, .xlsx, .pptx) natively, with real-time co-editing, comments, track changes and version history. It's only an editor, with no file list or accounts of its own, so this template pairs it with Nextcloud, which keeps your files, accounts and sharing. Together they're a self-hosted alternative to Google Docs and Microsoft 365.

## What gets deployed

- **onlyoffice** (`onlyoffice/documentserver:10.0`, the free Community Edition) on port `80`, public, with OnlyOffice's `/healthcheck`. Browsers load the editors from it. It accepts only requests signed with `JWT_SECRET`, which the template generates and shares with Nextcloud. It only caches working copies of open documents: it fetches each document from Nextcloud over the private network and saves it back there.
- **nextcloud** (`nextcloud:35-apache`), the same setup as the Nextcloud template, on port `80`, public. On every start it installs or enables Nextcloud's OnlyOffice app and writes its settings: the editor's public address, its private address, Nextcloud's own private address for OnlyOffice to call back, and the shared secret. Your files live on the `nextcloud-data` volume (15 GB).
- **postgres** (PostgreSQL) for Nextcloud's database.
- **redis** (Redis) for Nextcloud's file locking, cache and sessions.

## Install

In the Ployz dashboard, choose **Create**, pick OnlyOffice Docs from the templates, and set the Nextcloud **Admin username** (default `admin`) and **Admin password**. Then **Stage template** and **Deploy**. The first deploy installs Nextcloud and connects OnlyOffice, which takes a few minutes. Nextcloud downloads the OnlyOffice app from the Nextcloud app store, so the server needs internet access; if the app store can't be reached, the nextcloud service fails to start and the deploy shows it.

## First sign-in

Open your Nextcloud address from the nextcloud service in the Ployz dashboard and sign in with the admin username and password you set. Nextcloud and OnlyOffice keep their own checks, so there's no Ployz login in front of either.

From there:

- In **Files**, choose **+ New** → **New document**, **New spreadsheet** or **New presentation**. It opens in the OnlyOffice editor.
- Click any .docx, .xlsx or .pptx you upload to edit it.
- Share a document with another user or a public link that allows editing to work on it together.

OnlyOffice saves a document back to Nextcloud a few seconds after the last person closes it. Its settings in Nextcloud are under **Administration settings** → **ONLYOFFICE**; the template writes the server addresses and secret again on every start, so change those on the services instead.

## Limits

Since version 9.4 the Community Edition has no limit on connections open at once, and runs as one process with no database or queue of its own. It uses about 350 MB of memory idle, more for each open document; give the server at least 4 GB with Nextcloud beside it.

## Links

- [OnlyOffice Docs for Docker](https://helpcenter.onlyoffice.com/docs/installation/docs-community-install-docker.aspx)
- [OnlyOffice and Nextcloud](https://helpcenter.onlyoffice.com/integration/nextcloud.aspx)
- [OnlyOffice Docs on GitHub](https://github.com/ONLYOFFICE/DocumentServer)
- [Nextcloud admin manual](https://docs.nextcloud.com/server/latest/admin_manual/)
