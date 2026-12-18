import { config, group, input, inputRef, postgres, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const db = postgres("postgres", { database: "mealie" });

/**
 * Mealie's first start creates an admin with the public login changeme@example.com / MyPassword, and its setup wizard,
 * which asks for new ones, can be skipped. Before Mealie serves anyone, this migrates the database the way Mealie's own
 * start does and gives that account the email and password chosen at install. Once the default email is gone, it does
 * nothing, so changes made later in Mealie stay.
 */
const setOwner = `import os

from sqlalchemy import select

from mealie.core.config import get_app_settings
from mealie.core.security import hash_password
from mealie.db.db_setup import session_context
from mealie.db.init_db import main
from mealie.db.models.users.users import User

main()
with session_context() as session:
    admin = session.scalars(select(User).where(User.email == get_app_settings()._DEFAULT_EMAIL)).one_or_none()
    if admin is not None:
        admin.email = os.environ["ADMIN_EMAIL"].strip().lower()
        admin.update_password(hash_password(os.environ["ADMIN_PASSWORD"]))
        session.commit()
        print("Mealie's default admin login was replaced with the one chosen at install.")
`;

const app = service("mealie", {
  image: "ghcr.io/mealie-recipes/mealie:v3.33.0",
  template: { id: "mealie", version },
  preDeployCommand: ["/opt/mealie/bin/python", "/etc/mealie-ployz/set-owner.py"],
  preDeployTimeout: 300,
  healthcheck: { path: "/api/app/about", port: 9000, timeoutSeconds: 180 },
  public: { port: 9000 },
  env: {
    BASE_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    ALLOW_SIGNUP: "false",
    DB_ENGINE: "postgres",
    POSTGRES_SERVER: db.env.PGHOST,
    POSTGRES_PORT: db.env.PGPORT,
    POSTGRES_USER: db.env.PGUSER,
    POSTGRES_PASSWORD: db.env.PGPASSWORD,
    POSTGRES_DB: db.env.PGDATABASE,
    ADMIN_EMAIL: inputRef("ADMIN_EMAIL"),
    ADMIN_PASSWORD: inputRef("ADMIN_PASSWORD"),
  },
});

export default template({
  id: "mealie",
  version,
  requires: ["healthcheck_port"],
  appVersion: "3.33",
  name: "Mealie",
  description: "A recipe manager and meal planner for your household: import recipes from any website, plan the week and build the shopping list.",
  category: "productivity",
  icon: "mealie",
  inputs: [
    input.string("ADMIN_EMAIL", {
      label: "Admin email",
      hint: "You sign in to Mealie with this email. Put your own.",
      required: true,
      format: "email",
    }),
    input.secret("ADMIN_PASSWORD", {
      label: "Admin password",
      hint: "8 to 72 characters. Only used to set up the admin account; change it later in Mealie.",
      minLength: 8,
      maxLength: 72,
    }),
  ],
  services: [app, db.service],
  volumes: [volume("data", [{ service: "mealie", path: "/app/data" }], { sizeGb: 5 }), ...db.volumes],
  configs: [config("setup", [{ name: "set-owner.py", content: setOwner }], [{ service: "mealie", path: "/etc/mealie-ployz" }])],
  groups: [group("Mealie", ["mealie", "postgres"])],
});

export const meta: TemplateMeta = {
  tags: ["mealie", "recipes", "meal planner", "shopping list", "cooking", "household"],
  website: "https://mealie.io",
  repository: "https://github.com/mealie-recipes/mealie",
  docs: "https://docs.mealie.io",
  author: "getployz",
  primaryKeyword: "mealie docker",
  secondaryKeywords: [
    "self host mealie",
    "mealie docker compose",
    "mealie postgres",
    "self hosted recipe manager",
    "self hosted meal planner",
    "plan to eat alternative",
  ],
  title: "Self-host Mealie with Docker, a recipe manager and meal planner",
  summary: "Run Mealie with PostgreSQL on a server you rent: import recipes from any site, plan your meals and share a shopping list with your household.",
  about:
    "Mealie keeps your recipes in one place. Paste the address of a recipe on any cooking site and Mealie pulls in the ingredients, steps, times and photo, without the ads and life story around them. You can also type your own recipes in, scale them, and cook from a screen that stays awake.\n\nOn top of the recipes sit a meal planner for the week, shopping lists built from the plan, cookbooks, tags and ratings, and households so a family shares one plan and list. This template runs Mealie on PostgreSQL, with recipe photos on a volume, and you choose the admin email and password when you install, so Mealie's well-known default login never works on your instance.",
  replaces: [
    {
      name: "Plan to Eat",
      url: "https://www.plantoeat.com/pricing/",
      price: "$5.95 a month, or $49 a year",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 20,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Mealie and PostgreSQL use about 600 MB of memory for a household, so it fits beside other apps.",
  },
  firstSteps: [
    "Open your Mealie address, shown on the mealie service in the dashboard, once the deploy finishes.",
    "Sign in with the admin email and password you chose at install. Choose your name at the top of the sidebar, then **Manage User Profile**, to put your own name in place of **Change Me**.",
    "Choose **Create** → **Import** in the sidebar, paste the address of a recipe from any cooking site and choose **Create**. Mealie fills in the ingredients, steps and photo, then offers to parse the ingredients into amounts and foods, which you can review or cancel.",
    "Open **Meal Planner**, open a day's menu (⋮) and choose **New**. Choose your recipe on the right and choose **Create**.",
    "Invite your household: choose your name at the top of the sidebar, then **Get Invite Link**, and send them the link yourself, since Mealie has no mail server set up.",
  ],
  faqs: [
    {
      q: "Is self-hosted Mealie free?",
      a: "Yes. Mealie is open source under the AGPL-3.0 license, with no paid edition and no limit on recipes or users. You pay your hosting provider for the server.",
    },
    {
      q: "What is the default Mealie login?",
      a: "A fresh Mealie starts with `changeme@example.com` and the password `MyPassword`, and its setup wizard, which asks you to change them, has a skip button. This template replaces that account with the email and password you enter at install before Mealie takes its first request, so the default login never works on your instance. Change your email or password later under **Manage User Profile**; the install values are only used once.",
    },
    {
      q: "Who can open my Mealie?",
      a: "Only people with a Mealie account. Anyone with the address sees the sign-in page, and public sign-up is off: the admin invites people with **Get Invite Link** on their profile page, or adds them under **Settings** → **Admin Settings** → **Users**. Mealie keeps its own accounts, so there's no Ployz login in front of it; your family signs in to Mealie without a Ployz account. A recipe stays private unless you make your group public or share a recipe link.",
    },
    {
      q: "Which recipe sites can Mealie import from?",
      a: "Most of them. Mealie reads the recipe data that cooking sites publish for search engines, which covers sites such as BBC Good Food, Serious Eats, NYT Cooking previews, AllRecipes and most food blogs. When a site has none, paste the page's HTML or recipe data on the same import page, or type the recipe in. **Bulk URL Import** on that page takes a list of addresses at once.",
    },
    {
      q: "Can Mealie import from Paprika, Plan to Eat or other apps?",
      a: "Yes. Choose your name at the top of the sidebar, then **Manage Data Migrations**, and Mealie imports exports from Paprika, Plan to Eat, Tandoor, Nextcloud Cookbook, Chowdown, Copy Me That, My Recipe Box, Recipe Keeper and Cookn.",
    },
    {
      q: "Why don't emails arrive?",
      a: "The template doesn't set up email, so Mealie sends none: invitations, password resets and notifications don't go out, and Mealie doesn't write the reset links to its logs. Generate an invitation link and send it yourself, and reset a member's password under **Settings** → **Admin Settings** → **Users**. To send mail, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM_EMAIL`, `SMTP_USER` and `SMTP_PASSWORD` (as a Sealed variable) on the mealie service and deploy: see Mealie's [email settings](https://docs.mealie.io/documentation/getting-started/installation/backend-config/#email).",
    },
    {
      q: "I forgot my Mealie password. How do I get back in?",
      a: "With no email set up, Mealie can't send you a reset link, so keep the admin password in a password manager. Another admin can make you one under **Settings** → **Admin Settings** → **Users**: open your user and choose **Generate Password Reset Link**, then send you the link it shows. Make a second admin for your household early, so someone always can.",
    },
    {
      q: "Can I use Mealie on my phone?",
      a: "Yes. Mealie's web app works on phones, and you can add it to your home screen from the browser's share menu to open it like an app. Recipes keep the screen awake while you cook.",
    },
    {
      q: "Where does Mealie keep my recipes?",
      a: "Recipes, meal plans, shopping lists and users are in the PostgreSQL service. Recipe photos and uploaded files are on the `mealie-data` volume. **Settings** → **Admin Settings** → **Backups** in Mealie also makes a zip of everything that you can download.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the mealie service in the dashboard and point its DNS at your server. `BASE_URL` follows the first domain on the service, so invitation and share links use it after you deploy.",
    },
    {
      q: "How do I back up Mealie?",
      a: "Add your own S3 bucket in **Organization** → **Backups**, and Ployz backs up the `mealie-data` and `mealie-postgres-data` volumes to it, hourly when they change: see [Back up volumes](/docs/services/backups). Restore both together.",
    },
  ],
  pairsWith: ["nextcloud", "immich", "paperless-ngx", "homebox"],
  license: "AGPL-3.0-only",
  verified: "2026-12-17",
};
