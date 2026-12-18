# Apache Answer

Apache Answer is open-source Q&A software from the Apache Software Foundation, a self-hosted alternative to Stack Overflow for Teams. People ask and answer questions, and votes, accepted answers, reputation and badges bring the best answers to the top. This template runs Answer on MySQL and sets it up on the first start.

## What gets deployed

- **apache-answer** (`apache/answer`) on port `80`, public, with a health check on Answer's site info API, which answers only once Answer itself runs, not its installer.
- **apache-answer-data**, a volume at `/data` for Answer's config file, uploaded images and avatars, and its cache.
- **mysql** (the shared MySQL block) for questions, answers, users and settings, on the `apache-answer-mysql-data` volume.

Answer also runs on PostgreSQL, but Answer 2.0's installer creates the administrator with a fixed ID that PostgreSQL's counter doesn't see, so the first sign-up after install fails with a duplicate key (an open upstream pull request, [apache/answer#1703](https://github.com/apache/answer/pull/1703), fixes it). MySQL's auto-increment counts that ID.

## Install

Enter the administrator's email, username and password. On the first start the template runs Answer's own installer with them (`AUTO_INSTALL`): it writes Answer's config file with the MySQL connection, creates the tables and the administrator account, and sets the site URL to the service's address. So Answer opens on its home page, not on the install form. Later starts find the tables, skip the install and apply Answer's upgrades.

## First run

1. Open the address shown on the apache-answer service in the dashboard and choose **Log in**. Sign in with the admin email and password.
2. Choose **Admin** in the left sidebar. Set the site name under **Advanced** → **General**, and your mail server under **Advanced** → **SMTP**.
3. Choose who can join under **Advanced** → **Login**, then ask the first question with **Create**.

## Email

Answer asks each new member to confirm their email, and sends notifications and password resets by email. Without SMTP settings it sends nothing and writes no link to its logs, so add your mail server under **Admin** → **Advanced** → **SMTP** before you invite people. Until then, an administrator can activate waiting members under **Community** → **Users** → **Inactive**. Answer keeps these settings in MySQL, so they survive redeploys.

## Login

Answer keeps its own accounts, so there's no Ployz login in front of it. Make the site private to members under **Admin** → **Advanced** → **Security** → **Login required**.

## Links

- [Apache Answer documentation](https://answer.apache.org/docs)
- [Apache Answer on GitHub](https://github.com/apache/answer)
