# PeerTube

PeerTube is a free, self-hosted video platform: your own YouTube or Vimeo. People upload videos, PeerTube converts them into streams that play in any browser, and viewers browse channels, playlists and comments. It federates over ActivityPub, so your site can follow other PeerTube sites, and Mastodon users can follow and comment on your channels. This template runs PeerTube's official Docker image with PostgreSQL, Redis and an S3 store for the videos.

## What gets deployed

- **peertube** (`chocobozzz/peertube:v9.0.1`) on port `9000`, public, with PeerTube's own `/api/v1/ping` check. Plugins, logs and temporary files go on the `peertube-data` volume at `/data` (5 GB). The settings you change under **Administration** go on the `peertube-config` volume at `/config` (1 GB).
- **postgres**: PostgreSQL from the shared `postgres()` block, with a generated password.
- **redis**: Redis from the shared `redis()` block, for PeerTube's job queue and cache, with a generated password.
- **s3**: SeaweedFS from the shared `seaweedfs()` block, with generated keys, holding every video, thumbnail, caption and avatar in the `peertube` bucket on the `peertube-s3-data` volume (10 GB to start). It has its own public address, so browsers stream public and unlisted videos from it directly. PeerTube streams private, internal and password-protected videos itself.

PeerTube publishes only full version tags such as `v9.0.1`, so the template pins one and moves to new releases in template updates.

## Install inputs

Pick the peertube service's **Public domain** at install too, if you want your own: PeerTube records its address on its first start, and moving it later breaks federation.


- **Admin email**: the email of PeerTube's `root` admin, also the site's contact address.
- **Root password**: the password for `root`. Left alone, PeerTube makes one up on its first start and prints it in its logs. The template sets it from this input instead. Use 8 to 50 characters. Your browser seals it before it leaves the browser. PeerTube still logs it on its first start: the dashboard's logs show `[secret PT_INITIAL_ROOT_PASSWORD]` in its place, and PeerTube's own log file stays on the `peertube-data` volume on your server. It's used only on the first start: change it later in PeerTube under **My account** → **Settings**.
- **SMTP** (optional): a server for password resets, sign-up checks and notifications. Leave the server empty to send no mail. PeerTube then logs that it can't send mail and sends nothing; it doesn't put reset links in its logs.

## First run

1. Open your PeerTube address, shown on the peertube service in the Ployz dashboard, choose **Login** and sign in as `root` with your root password.
2. Choose **Let's go!** and go through PeerTube's setup wizard: your platform's name, what it's for, and a preview of the settings it changes.
3. Choose **Publish**, upload a video and choose **Save**. PeerTube publishes it when its first stream is ready.

## Logins

PeerTube keeps its own accounts, and viewers, other PeerTube sites and fediverse apps must reach it, so there's no Ployz login in front of it. Registration is off unless you pick **Community-based** in the setup wizard or turn on **Enable Signup** under **Administration** → **Settings** → **General**.

## What isn't included

- **Live streaming.** PeerTube takes live streams over RTMP on port 1935, and Ployz only routes HTTPS to a service, so the template keeps live off with `PEERTUBE_LIVE_ENABLED=false`, which wins over the setting in PeerTube's own **Administration**. Federation runs over HTTPS and works.
- **Hardware transcoding.** Ployz doesn't pass a GPU into containers, so PeerTube converts video on the CPU.

## Links

- [PeerTube documentation](https://docs.joinpeertube.org)
- [PeerTube on GitHub](https://github.com/Chocobozzz/PeerTube)
- [PeerTube's Docker install](https://docs.joinpeertube.org/install/docker)
