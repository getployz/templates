# WeKan

WeKan is an open-source kanban board, a self-hosted Trello alternative: boards of lists, swimlanes and cards with checklists, due dates, labels, attachments and automation rules. This template runs WeKan with MongoDB.

## What gets deployed

- **wekan** (`ghcr.io/wekan/wekan`) on port `8080`, public, with WeKan's `/healthz` check, which also pings the database. Attachments and avatars are saved on its `wekan-data` volume.
- **mongodb** as a one-member replica set, so WeKan follows its oplog and pushes changes to every open board at once.

## First sign-in

Open your WeKan address from the wekan service in the Ployz dashboard and choose **Register**. The first account registered becomes the admin, so do it right after the deploy. Then turn off open sign-up: open **Admin Panel** from the menu under your name, go to **People** → **Login**, and untick **Self-Registration**. Invite your team from the **Invite People** box there once a mail server is set up (see Email below); until then, add people yourself under **Admin Panel** → **People** → **People**.

WeKan keeps its own accounts, so there's no Ployz login in front of it.

## Your first board

Choose **Add Board**, add a few lists, add a card and drag it between lists. To bring boards over from Trello, choose **Add Board** → **Import**.

## Email

Without a mail server, invitations, password resets and notifications aren't sent. Add a Sealed `MAIL_URL` (such as `smtp://user:password@smtp.example.com:587/`) and `MAIL_FROM` to the wekan service and deploy.

## Good to know

- Without a mail server, WeKan shows the failed send on screen and never writes reset or invitation links into its logs.
- `HTTP_FORWARDED_COUNT=1` makes WeKan read the visitor's address from the Ployz proxy, which its sign-in lockout and Admin Panel address list use.

## Links

- [WeKan documentation](https://github.com/wekan/wekan/tree/main/docs)
- [WeKan on GitHub](https://github.com/wekan/wekan)
