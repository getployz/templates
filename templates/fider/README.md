# Fider

Fider is an open-source feedback board, an alternative to Canny or UserVoice: your customers post ideas, vote for the ones they want and comment, and you tell them what's planned and what shipped. This template runs Fider with PostgreSQL.

## What gets deployed

- **fider** (`getfider/fider`) on port `3000`, public, with Fider's `/_health` check, which also checks the database. It migrates the database each time it starts and keeps nothing on disk.
- **postgres** for posts, votes, comments, users, settings and uploaded images.

The template generates `JWT_SECRET`, which signs sessions. Changing it signs everyone out.

## Install

Fider has no passwords: it emails the link that activates your board and a code each time someone signs in, so it needs a mail server from the start. The install asks for:

- **SMTP server**, **SMTP port** (587 for STARTTLS), **SMTP username** and **SMTP password** from your mail provider, such as Resend, Brevo, Postmark, Mailgun or Amazon SES.
- **Sender address**: an address your provider accepts, such as `feedback@yourdomain.com`.

For a server that only offers implicit TLS on port 465, set the port to 465 and add `EMAIL_SMTP_ENABLE_IMPLICIT_TLS` with the value `true` to the fider service. To change SMTP later, edit the `EMAIL_*` variables on the fider service and deploy.

## First sign-in

Open your Fider address from the fider service in the Ployz dashboard. Fider opens on its setup form: enter your name, your email and your board's name, and confirm. Open the link Fider emails you to activate the board; you're its administrator. Next time, choose **Sign in** and type in the code Fider emails you.

Fider keeps its own accounts, so there's no Ployz login in front of it. Anyone with the address can read a public board and sign in with their email to post and vote. To keep it to your team or invited customers, turn on **Private Board** or **Disable Sign-ups** under **Site Settings** → **Privacy**.

## Your first idea

Choose **Enter your suggestion here...**, give your idea a title and choose **Submit your idea**. Open it, choose **Update Status** in its **⋯** menu, and pick a status such as **Planned** or **Completed** with a note; everyone following the post gets an email. Share your Fider address with your customers so they can add their own ideas and votes.

## Good to know

- Fider writes sign-in codes and links only into emails. Its logs mask the key in every link that's opened.
- Uploaded images are stored in PostgreSQL, so backing up the database backs up everything.
- Sign-in with Google, GitHub or any OAuth 2.0 provider is set up with `OAUTH_*` variables on the fider service or under **Site Settings** → **Authentication**, and Slack or Discord notifications under **Site Settings** → **Webhooks**.

## Links

- [Fider documentation](https://docs.fider.io)
- [Self-hosting Fider](https://docs.fider.io/self-hosted/)
- [Fider on GitHub](https://github.com/getfider/fider)
