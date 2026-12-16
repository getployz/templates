# Navidrome

Navidrome is a free music server for your own collection. It reads the tags and cover art in your files, sorts them into artists, albums and playlists, and streams them to a browser or to any Subsonic music app on your phone or desktop. This template runs Navidrome from its official Docker image, plus FileBrowser Quantum, a web file manager behind your Ployz login for uploading your music.

## What gets deployed

- **navidrome** (`deluan/navidrome:0.65.0`) on port `4533`, public, with Navidrome's own `/ping` check. Its database, cover art cache and transcoding cache are on the `navidrome-data` volume at `/data` (5 GB). Passwords in its database are encrypted with a key generated at install.
- **files** (`ghcr.io/gtsteffaniak/filebrowser:2-stable`) on port `80`, public behind your Ployz login, with FileBrowser's `/health` check. It shows the music volume as **Music**.
- **navidrome-music** volume (25 GB to start, shared writes), mounted at `/music` in Navidrome and `/srv` in FileBrowser. Navidrome hands the folder to FileBrowser's user on every start, so uploads can write there.

Navidrome publishes only full version tags such as `0.65.0`, so the template pins one and moves to new releases in template updates.

## First run

1. Open your Navidrome address, shown on the navidrome service in the Ployz dashboard, and create the admin user. Whoever fills in this form first becomes the admin, so do it right after the deploy.
2. Open the navidrome-files service's address and choose **Continue with Ployz**. Make a folder per artist or album in **Music** and upload your files with **File actions** → **Upload**, or drag them in.
3. Navidrome watches the music folder and adds new files a few seconds after they land; they show under **Albums** → **Recently Added**. Open an album and press **Play**.
4. Point a Subsonic app (Symfonium, Amperfy, substreamer, Feishin and many more) at your Navidrome address and sign in with your Navidrome user.

## Logins

Navidrome keeps its own users, which music apps sign in with, so there's no Ployz login in front of it. The admin adds other people under **Settings** → **Users**. Navidrome sends no mail: the admin resets a forgotten password there too.

FileBrowser's own login is off (`auth.methods.noauth: true` in its config). On its public address the Ployz login is the only way in, and only members of your Ployz organization pass it. Any service on your Servers, in any project, can reach it on its private address without a login and read or change your music, so run only services you trust there.

## Music and storage

Ployz gives services volumes, not folders on the server's own disk, so your library lives on the `navidrome-music` volume and you add files through FileBrowser. Grow the volume in the dashboard under its **Settings** → **Storage limit** → **Grow**.

Ployz backups skip volumes with shared writes, so they cover `navidrome-data` but not `navidrome-music`. Keep your own copy of your music files elsewhere.

## Links

- [Navidrome documentation](https://www.navidrome.org/docs/)
- [Navidrome on GitHub](https://github.com/navidrome/navidrome)
- [Subsonic apps that work with Navidrome](https://www.navidrome.org/apps/)
- [FileBrowser Quantum on GitHub](https://github.com/gtsteffaniak/filebrowser)
