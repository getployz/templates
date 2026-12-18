# Reactive Resume

Reactive Resume is a free and open-source resume builder: write your resume in an editor that shows the page as you type, pick a template, colors and fonts, and export a PDF or share it by link. It also writes cover letters and tracks job applications. This template runs it with PostgreSQL, Redis and S3 storage.

## What gets deployed

- **reactive-resume** (`amruthpillai/reactive-resume:v6`) on port `3000`, public, with Reactive Resume's `/api/health` health check, which fails until the database, Redis and the S3 bucket all answer. It serves the app, the API and public resume pages, makes PDFs itself (no headless browser), and applies database migrations each time it starts.
- **postgres** for accounts, resumes, cover letters and applications.
- **redis** for rate limits shared across copies of the app and the AI assistant's live replies.
- **s3** (`chrislusf/seaweedfs`), an S3-compatible store with a `reactive-resume` bucket for profile pictures and other uploads. It stays private: the app serves uploads itself.

The reactive-resume service keeps no volume, so it can move between servers. The template generates `AUTH_SECRET`, which signs sessions, and `ENCRYPTION_SECRET`, which encrypts saved AI provider keys, at install. Keep them.

`TRUSTED_PROXIES` trusts `X-Forwarded-For` only from your Servers' private network (`10.210.0.0/16`, `fdcd::/16`), where HTTPS ends, so sign-in rate limits count each visitor separately. A cluster enrolled on another private network needs its range added there.

## First sign-in

Open your Reactive Resume address from the reactive-resume service in the Ployz dashboard, choose **Build your resume**, enter your name, email and a password, and choose **Create account**. You're signed in at once and land on **Today**.

Reactive Resume keeps its own accounts, so there's no Ployz login in front of it, and anyone who reaches the address can sign up. Once everyone who needs an account has one, add `FLAG_DISABLE_SIGNUPS=true` to the reactive-resume service and deploy.

## Email

The template sets up no mail server. Without one, Reactive Resume sends nothing: accounts work but stay unverified, and **Forgot password** can't send a reset link. Its log names only the recipient and subject of each skipped email, never a link. To send email, add these variables to the reactive-resume service and deploy:

- `SMTP_HOST`, `SMTP_PORT` (587 for STARTTLS), `SMTP_USER` and a Sealed `SMTP_PASS` from your mail provider;
- `SMTP_FROM`, such as `Resumes <resumes@yourdomain.com>`;
- `SMTP_SECURE=true` only for a server that offers TLS from the start, on port 465.

## AI assistant

Each person can add their own AI provider (OpenAI, Anthropic, Gemini or any OpenAI-compatible API) under **Settings**, and the assistant then rewrites sections, tailors a resume to a job post and drafts cover letters. To give everyone one shared provider, set `AI_PROVIDER`, `AI_MODEL` and a Sealed `AI_API_KEY` on the reactive-resume service.

## Links

- [Reactive Resume documentation](https://docs.rxresu.me)
- [Environment variables](https://docs.rxresu.me/self-hosting/environment-variables)
- [Reactive Resume on GitHub](https://github.com/AmruthPillai/Reactive-Resume)
