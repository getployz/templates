# Jellyfin

Jellyfin is a free media server for your movies, TV shows and music. It sorts your files into libraries with posters and descriptions and streams them to a browser, phone, smart TV or Kodi box. This template runs Jellyfin from its official Docker image, plus FileBrowser Quantum, a web file manager behind your Ployz login for uploading your media.

## What gets deployed

- **jellyfin** (`jellyfin/jellyfin:12`) on port `8096`, public, with Jellyfin's own `/health` check. Its settings, users and watch history are on the `jellyfin-config` volume at `/config` (5 GB), and images and transcoding scratch files on the `jellyfin-cache` volume at `/cache` (5 GB).
- **jellyfin-files** (`ghcr.io/gtsteffaniak/filebrowser:2-stable`) on port `80`, public behind your Ployz login, with FileBrowser's `/health` check. It shows the media volume as **Media**.
- **jellyfin-media** volume (25 GB to start, shared writes), mounted at `/media` in Jellyfin and `/srv` in FileBrowser. Jellyfin makes `Movies`, `Shows` and `Music` folders in it on every start and hands them to FileBrowser's user, so uploads can write there.

## First run

1. Open your Jellyfin address, shown on the jellyfin service in the Ployz dashboard, and go through the setup wizard. Whoever finishes it first becomes the admin, so do it right after the deploy.
2. On the **Set up your media libraries** step, add a **Movies** library with the folder `/media/Movies` (or `/media/Shows`, `/media/Music` for other kinds).
3. Open the jellyfin-files service's address and choose **Continue with Ployz**. Open **Movies** and choose **File actions** → **Upload**, or drag files in.
4. In Jellyfin, go to **Dashboard** → **Libraries** → **Scan All Libraries**, then pick the title and press **Play**.

## Logins

Jellyfin keeps its own users, which its TV, phone and Kodi apps sign in with, so there's no Ployz login in front of it. The admin adds other people under **Dashboard** → **Users**.

FileBrowser's own login is off (`auth.methods.noauth: true` in its config). On its public address the Ployz login is the only way in, and only members of your Ployz organization pass it. Any service on your Servers, in any project, can reach it on its private address without a login and read or change your media, so run only services you trust there.

## Media and storage

Ployz gives services volumes, not folders on the server's own disk, so your library lives on the `jellyfin-media` volume and you add files through FileBrowser. Grow the volume in the dashboard under its **Settings** → **Storage limit** → **Grow**.

Ployz backups skip volumes with shared writes, so they cover `jellyfin-config` and `jellyfin-cache` but not `jellyfin-media`. Keep your own copy of your media files elsewhere.

Jellyfin converts video on the CPU. Ployz doesn't pass a GPU or `/dev/dri` into containers, so hardware transcoding isn't available.

Jellyfin sends no mail, so there's no SMTP to set up. A forgotten password is reset by the admin under **Dashboard** → **Users**.

## Links

- [Jellyfin documentation](https://jellyfin.org/docs/)
- [Jellyfin on GitHub](https://github.com/jellyfin/jellyfin)
- [FileBrowser Quantum on GitHub](https://github.com/gtsteffaniak/filebrowser)
