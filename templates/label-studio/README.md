# Label Studio

Label Studio is a data labeling tool from HumanSignal: set up a labeling interface for images, text, audio, video, time series or LLM outputs, label your data in the browser with your team, and export it as JSON, CSV, COCO, YOLO and other training formats. This template runs the open source Community Edition.

## What gets deployed

- **label-studio** (`heartexlabs/label-studio:1.23.2`) on port `8000`, public, running Label Studio's own uWSGI server with its `/health/` health check. Each start runs any pending database migrations first. It keeps nothing on disk.
- **postgres**: PostgreSQL with projects, tasks, labels and accounts.
- **s3**: a private RustFS store with a `label-studio` bucket for uploaded files. Label Studio streams them to signed-in people, so the bucket never needs a public address.

## Install

The install asks for **your email** and **your password** (at least 12 characters). Label Studio creates that account on its first start; sign in with it. Ployz seals the password, so save it in your password manager. Changing `LABEL_STUDIO_PASSWORD` later doesn't change the account's password; use **Account & Settings** in Label Studio. Changing `LABEL_STUDIO_USERNAME` adds a second account rather than renaming yours.

Sign-up is closed to anyone without the organization's invite link (`LABEL_STUDIO_DISABLE_SIGNUP_WITHOUT_LINK=true`). Label Studio keeps its own accounts, so there's no Ployz login in front of it.

## First project

1. Open the address shown on the label-studio service in the Ployz dashboard and sign in.
2. Choose **Create Project**, pick a template under **Labeling Setup**, import a few files or a CSV under **Data Import**, and choose **Save**.
3. Choose **Label All Tasks**, label the first task and choose **Submit**.
4. Choose **Export** to download the labels.

To add people, choose **Invite Members** on the home page, then **Copy link** and send it.

## Settings

- The template turns off error reports to HumanSignal's Sentry (`SENTRY_DSN`, `FRONTEND_SENTRY_DSN`) and usage analytics (`COLLECT_ANALYTICS`).
- Label Studio refuses private network addresses for ML backends and cloud storage. To connect a backend in the same project, set `SSRF_PROTECTION_ENABLED=false` and `ML_BLOCK_LOCAL_IP=false` on the label-studio service.
- No mail server is set up, and the Community Edition sends no password reset mail.

## Links

- [Label Studio documentation](https://labelstud.io/guide/)
- [Environment variables](https://labelstud.io/guide/start#Set-environment-variables)
- [Label Studio on GitHub](https://github.com/HumanSignal/label-studio)
