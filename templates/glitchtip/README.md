# GlitchTip

GlitchTip is an open-source, self-hosted alternative to Sentry. Your apps keep using the official Sentry SDKs: point their DSN at GlitchTip and errors arrive grouped into issues, with stack traces, releases, sourcemaps and alerts. It also runs uptime checks and takes logs over OpenTelemetry. It's lighter than self-hosted Sentry and covers a subset of it: there's no session replay, profiling or AI debugging.

## What gets deployed

- **glitchtip** (`glitchtip/glitchtip`) on port `8000`, public, with the `/_health/` health check. One process serves the web app and the event API and runs the background tasks, as upstream now recommends. Its pre-deploy step runs the database migrations. It keeps no volume, so it can move between servers.
- **postgres** (`ghcr.io/railwayapp-templates/postgres-ssl:18`) for events, issues, users and settings, with `max_locks_per_transaction=512` as GlitchTip's partitioned tables need.
- **redis** (`redis:8`) for GlitchTip's task queue and cache.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `glitchtip` bucket for sourcemaps and debug files.

## Install

In the Ployz dashboard, choose **Create**, pick GlitchTip from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## First sign-in

Open your GlitchTip address from the glitchtip service in the Ployz dashboard and choose **Sign up**. Sign-up closes once this first account exists, and whoever creates an organization owns it, so do this right after the deploy. Create your organization and a project, then copy the project's DSN into your app's Sentry SDK.

GlitchTip keeps its own accounts, so there's no Ployz login in front of it. Your apps send events to the DSN with their own key.

Invites go out by email, so set up email (below) before you add teammates. Then set `ENABLE_USER_REGISTRATION` to `true` on the glitchtip service and deploy, invite them under **Settings** → **Members**, and set it back to `false` once they've signed up.

## Sourcemaps

Upload them with `sentry-cli` from your build, using an auth token from **Profile** → **Auth Tokens** in GlitchTip and `SENTRY_URL` set to your GlitchTip address. They're stored in the template's S3 store.

## Email

The template doesn't set up email, so alert and invite emails aren't sent. Add a Sealed `EMAIL_URL` (such as `smtp+tls://user:password@smtp.example.com:587`) and `DEFAULT_FROM_EMAIL` on the glitchtip service, then deploy.

## Links

- [GlitchTip documentation](https://glitchtip.com/documentation)
- [GlitchTip on GitLab](https://gitlab.com/glitchtip)
- [Sentry SDKs](https://docs.sentry.io/platforms/)
