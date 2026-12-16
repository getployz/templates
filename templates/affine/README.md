# AFFiNE

AFFiNE is an open-source workspace for docs, whiteboards and databases, a Notion and Miro alternative in one app. This template runs AFFiNE's server, which also serves the web app, with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **affine** (`ghcr.io/toeverything/affine`) on port `3010`, public, with the `/info` health check. Before each deploy it runs AFFiNE's own migrations (`self-host-predeploy.js`) as its pre-deploy command.
- **postgres** (`ghcr.io/immich-app/postgres`, PostgreSQL 18 with pgvector) for accounts, workspaces, docs and settings. AFFiNE uses pgvector to search docs with AI.
- **redis** (`redis:8.2`) for AFFiNE's job queue and caches.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with `affine-blobs`, `affine-avatars` and `affine-copilot` buckets for images, files, avatars and AI attachments. It has a public address because AFFiNE sends browsers signed links straight to files in it.

The affine service keeps no volume, so it can move between servers.

AFFiNE reads its S3 settings only from its `config.json` file and its private key from a PEM file. Before the server and its migrations start, a small script from the **affine-setup** config writes both from the service's variables: the S3 store's address and keys, and a P-256 key derived from the generated `AFFINE_KEY_SEED`. Keep that seed: AFFiNE encrypts saved credentials, such as AI provider keys, with the key made from it.

## Install

In the Ployz dashboard, choose **Create**, pick AFFiNE from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your AFFiNE address from the affine service in the Ployz dashboard. AFFiNE opens on its setup page: choose **Continue** and create the administrator account. Do this right after the deploy, because the first account becomes the admin.

AFFiNE keeps its own accounts, so there's no Ployz login in front of it. In the admin panel at `/admin`, under **Settings** → **Auth**:

- Turn off **Whether allow new registrations**, or anyone with the address can sign up.
- Set **Minimum account age in seconds before new accounts can invite members or create share links** to `0`. Otherwise, for its first day, your account can't make invite links, and AFFiNE shows no error.

AFFiNE saves these settings in its database, so they stay across deploys.

The **Demo Workspace** AFFiNE shows first lives only in your browser. Create a workspace with **Workspace type** set to **AFFiNE Self-hosted** to keep your docs on the server and share them.

## Email

The template doesn't set up email, and AFFiNE sends none without it. Add your SMTP server under **Settings** → **Notification** in the admin panel. Until then, invite people with an invite link from the workspace's **Invite members**, and reset passwords from **Accounts** in the admin panel.

## Links

- [AFFiNE self-hosting documentation](https://docs.affine.pro/self-host-affine)
- [AFFiNE on GitHub](https://github.com/toeverything/AFFiNE)
