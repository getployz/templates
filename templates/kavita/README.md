# Kavita

Kavita is a free reading server for manga, comics and ebooks. It sorts your files into series with covers and reading order, and you read them in its web reader on any device, or from reading apps over OPDS and Kobo sync, with your progress kept per user. This template runs Kavita from its official Docker image, plus FileBrowser Quantum, a web file manager behind your Ployz login for uploading your library.

## What gets deployed

- **kavita** (`jvmilazz0/kavita:0.9.2.0`) on port `5000`, public, with Kavita's `/api/health` check. Its database, covers, bookmarks and logs are on the `kavita-data` volume at `/kavita/config` (5 GB).
- **files** (`ghcr.io/gtsteffaniak/filebrowser:2-stable`) on port `80`, public behind your Ployz login, with FileBrowser's `/health` check. It shows the library volume as **Library**.
- **kavita-library** volume (25 GB to start, shared writes), mounted at `/library` in Kavita and `/srv` in FileBrowser, with the folders `Manga`, `Comics` and `Books`. Kavita creates them and hands them to FileBrowser's user on every start, so uploads can write there.

Kavita publishes only full release tags such as `0.9.2.0`, so the template pins one and moves to new releases in template updates.

## First run

1. Open your Kavita address, shown on the kavita service in the Ployz dashboard, and create the admin account on Kavita's first screen. Whoever fills in this form first becomes the admin, so do it right after the deploy.
2. Open the kavita-files service's address and choose **Continue with Ployz**. In **Library**, open `Manga`, `Comics` or `Books`, make a folder per series and upload its files with **File actions** → **Upload**, or drag them in.
3. In Kavita, choose **Add Library** on the home page and add a library for each folder you use, such as `/library/Manga` as a Manga library, and Kavita scans it. Open a series and choose **Read**.
4. Point a reading app with OPDS, such as Panels, Chunky or KOReader, at the OPDS address under **Settings** → **Auth Keys / OPDS**.

## Logins

Kavita keeps its own users, which reading apps sign in with, so there's no Ployz login in front of it. The admin invites other people under **Settings** → **Users**.

FileBrowser's own login is off (`auth.methods.noauth: true` in its config). On its public address the Ployz login is the only way in, and only members of your Ployz organization pass it. Any service on your Servers, in any project, can reach it on its private address without a login and read or change your library, so run only services you trust there.

## Email and logs

The template doesn't set up email. Kavita then shows invite links for you to copy, and **Forgot password** doesn't work: the admin changes passwords under **Settings** → **Users**. Invite links start with `http://`, because Kavita doesn't see that Ployz served it over HTTPS; Ployz sends them on to `https://`, or set **Settings** → **General** → **Host Name** to your `https://` address.

Kavita writes every invite and password-reset link to its console, whether or not email is set up. The template drops those lines from what Kavita prints, so they never reach the service's logs in the dashboard; Kavita's own log file on the `kavita-data` volume still has them, and the admin downloads it with **Download Logs** under **Settings** → **Tasks**.

## Links

- [Kavita wiki](https://wiki.kavitareader.com)
- [Kavita on GitHub](https://github.com/Kareadita/Kavita)
- [FileBrowser Quantum on GitHub](https://github.com/gtsteffaniak/filebrowser)
