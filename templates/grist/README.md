# Grist

Grist is a spreadsheet that is also a relational database: typed columns, references between tables, Python formulas, linked views, charts, forms, access rules and a REST API. This template runs **Grist Community** from Grist Labs' open-source `grist-oss` image, behind your Ployz login.

## What gets deployed

- **grist** (`gristlabs/grist-oss:1.7`) on port `8484`, public behind the Ployz login, with Grist's own `/status` check. Its pre-deploy step turns on versioning for the `grist-docs` bucket, which Grist needs before it starts. It keeps nothing on disk.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for users, sites, workspaces and sharing.
- **redis** (`redis:8.2`) for sessions and for coordinating which document is open where.
- **s3** (SeaweedFS), private, holding every document and attachment in the versioned `grist-docs` bucket. Grist reads its document snapshots from the bucket's versions.

Formulas run in Grist's gVisor sandbox (`GRIST_SANDBOX_FLAVOR=gvisor`), so they can't reach the server or its secrets.

## Install

In the Ployz dashboard, choose **Create**, pick Grist from the templates, and enter the email you sign in to Ployz with as the **Admin email**. Then **Stage template** and **Deploy**.

## Signing in

Open your Grist address from the grist service in the Ployz dashboard and choose **Continue with Ployz**. Grist trusts the Ployz login (`GRIST_FORWARD_AUTH_HEADER`): it signs each member of your Ployz organization in with their Ployz email and makes an account for it the first time. The admin email from the install is Grist's installation admin and opens the **Admin Panel**. **Sign out** in Grist also signs you out of the Ployz login on this address.

`/`, `/status` and paths under `/api/` don't ask for the Ployz login: `/` only sends a visitor on to sign in, and the API answers with nothing unless the request carries a Grist API key or a Grist sign-in session (which lasts 90 days), because `GRIST_FORCE_LOGIN` is on. Removing someone from your Ployz organization locks them out of the Grist pages but not out of the API, since their API keys and session keep working, so also remove them from your documents in Grist. Grist gets the signed-in email from a header that Ployz strips from visitors' requests, but any service on your Servers' private network can reach Grist directly and set it, so only run services you trust next to it.

The template also generates `GRIST_BOOT_KEY`, Grist's emergency admin sign-in. It's Sealed and masked in the logs, and you don't need it.

## Email

Grist Community sends no email: no invitations, notifications or password resets. Nobody has a Grist password, since everyone signs in through Ployz.

## Links

- [Self-managed Grist](https://support.getgrist.com/self-managed/)
- [Grist REST API](https://support.getgrist.com/rest-api/)
- [grist-core on GitHub](https://github.com/gristlabs/grist-core)
