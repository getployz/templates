# File Browser Quantum

File Browser Quantum is a web file manager: upload, preview, search, edit and share the files on your server from any browser. It's the maintained fork of the original File Browser (filebrowser/filebrowser), whose repository was archived in 2026. This template runs it behind your Ployz login, with share links and WebDAV open to people and apps outside your organization.

## What gets deployed

- **filebrowser** (`ghcr.io/gtsteffaniak/filebrowser:2-stable`) on port `80`, public behind the Ployz login, with File Browser's `/health` check.
- **filebrowser-data**, a 25 GB volume holding your files (its `files` folder, shown as **Files**) and File Browser's database of users, settings and share links.
- **filebrowser-settings**, File Browser's `config.yaml`, which you can edit in the dashboard and deploy.

## First sign-in

Open your File Browser address from the filebrowser service in the Ployz dashboard and choose **Continue with Ployz**. File Browser's own password login is off: it reads your Ployz user from the `X-Filebrowser-User` header and makes a File Browser user named after your email the first time you come in. Every member of your Ployz organization gets full access and File Browser's admin settings.

These paths skip the Ployz login, because they have their own checks:

- `/public/…`: share links, protected by their secret link and an optional password.
- `/dav/…`: WebDAV, which needs a File Browser API token as the password.

Ployz strips the user header from visitors, but any service on your Servers, in any project, can reach File Browser on its private address and send it, so File Browser trusts everything you run on those Servers.

## Sharing and WebDAV

Right-click a file or folder and choose **Share** to make a link anyone can open. For WebDAV, create a token under **Settings** → **API Tokens** and connect to `https://<your address>/dav/Files/` with the token as the password (any user name works).

## Settings

Change `config.yaml` on the filebrowser-settings config in the dashboard and deploy to apply it, for example to change the defaults new users get. See [the configuration reference](https://filebrowserquantum.com/en/docs/configuration/). Settings you change in File Browser's own **Settings** page are kept in its database on the volume.

## Links

- [File Browser Quantum documentation](https://filebrowserquantum.com/en/docs/)
- [File Browser Quantum on GitHub](https://github.com/gtsteffaniak/filebrowser)
