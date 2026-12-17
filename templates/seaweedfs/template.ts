import type { TemplateMeta } from "../../src/meta.ts";

export const meta: TemplateMeta = {
  tags: ["seaweedfs", "s3", "object storage", "minio alternative", "storage"],
  website: "https://seaweedfs.com",
  repository: "https://github.com/seaweedfs/seaweedfs",
  docs: "https://github.com/seaweedfs/seaweedfs/wiki",
  author: "getployz",
  primaryKeyword: "minio alternative",
  secondaryKeywords: [
    "seaweedfs",
    "seaweedfs docker",
    "self hosted s3",
    "s3 compatible storage",
    "self hosted object storage",
  ],
  title: "SeaweedFS: a self-hosted MinIO alternative for S3 storage",
  summary: "Run SeaweedFS, an open-source S3-compatible object store, on a server you rent. Buckets, access keys and a web admin, without MinIO.",
  about: "SeaweedFS is an Apache-licensed object store that speaks the S3 API, so the AWS SDKs, the aws CLI, rclone, restic and any app with an S3 setting connect to it with an endpoint, keys and path-style addressing. The MinIO repository on GitHub is archived, which leaves people who just want their own buckets looking for a replacement; SeaweedFS is actively developed and runs as a single process.\n\nThis template serves the S3 API on its own https address, guarded by S3 access keys, and gives other services in the project a private endpoint with generated admin keys. Its web admin, behind your Ployz login, is where you create buckets, browse and upload files, and make access keys you can copy into your tools.",
  replaces: [
    {
      name: "Amazon S3 Standard",
      url: "https://aws.amazon.com/s3/pricing/",
      price: "$0.023 per GB a month, plus requests and transfer",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 40,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026. Storage grows with the volume you give SeaweedFS.",
  },
  firstSteps: [
    "Your two addresses are in the dashboard: the S3 endpoint on the seaweedfs service, and the web admin on the seaweedfs-admin service.",
    "Open the web admin's address and choose **Continue with Ployz**. SeaweedFS Admin opens on its dashboard; your buckets are under **Object Store → Buckets**.",
    "Make your keys: **Object Store → Users → Create User**, pick **Admin (Full Access)** or narrower permissions, then the key button on the user and **View Secret** shows the access key and secret key.",
    "Point any S3 client at the seaweedfs address with those keys, region `us-east-1` and path-style addressing turned on, and upload your first file. Apps in the same project can use `${{ seaweedfs.S3_ENDPOINT }}`, `${{ seaweedfs.AWS_ACCESS_KEY_ID }}` and `${{ seaweedfs.AWS_SECRET_ACCESS_KEY }}` instead.",
  ],
  faqs: [
    {
      q: "Is SeaweedFS a good MinIO alternative?",
      a: "For S3 buckets, yes. It speaks the S3 API, so tools and apps built for MinIO or Amazon S3 connect with an endpoint, an access key and a secret key. The minio/minio repository on GitHub is archived, while SeaweedFS ships releases every few weeks under the Apache 2.0 license.",
    },
    {
      q: "Who can reach my buckets?",
      a: "Anyone can reach the S3 address, but buckets are private by default: reading or writing needs a valid access key and secret key, and without them SeaweedFS answers Access Denied. A presigned URL or a bucket policy you add yourself can open a file or bucket to others. The web admin is behind your Ployz login, so only members of your Ployz organization open it. On the private network, services you run on your Servers can reach SeaweedFS's admin and filer ports without a key, so run only services you trust beside it.",
    },
    {
      q: "Where are the access keys?",
      a: "Make keys for your laptop, backups or another app in the web admin under **Object Store → Users**; **View Secret** shows them. The admin keys the template generated, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` on the seaweedfs service, are sealed: services in your project read them by reference, and nobody can display them.",
    },
    {
      q: "Why isn't the Ployz login in front of the S3 address?",
      a: "S3 clients sign each request with their own keys and can't pass a sign-in page. The keys guard the S3 API instead. The web admin has no password of its own, so the template puts it behind the Ployz login.",
    },
    {
      q: "How do I add buckets later?",
      a: "Create them in the web admin under **Object Store → Buckets**, or from any S3 client with admin keys. The buckets you named at install are created when SeaweedFS starts if they don't exist yet.",
    },
    {
      q: "How much can I store?",
      a: "As much as the seaweedfs-data volume holds, 10 GB to start. Grow it in the volume's **Settings** under **Space**; the service keeps running while it grows.",
    },
    {
      q: "Does it work with rclone, restic and the AWS SDKs?",
      a: "Yes. Use the seaweedfs address as the endpoint, region `us-east-1`, and turn on path-style addressing, which the template serves instead of bucket subdomains: `forcePathStyle: true` in the JavaScript SDK, `UsePathStyle` in Go, `addressing_style: path` in boto3 and `force_path_style = true` in rclone.",
    },
  ],
  license: "Apache-2.0",
  verified: "2026-12-16",
  pairsWith: [
    "directus",
    "open-webui",
    "postgres",
  ],
};

import { group, input, inputRef, ref, seaweedfs, service, template } from "../../src/helpers.ts";

const s3 = seaweedfs("seaweedfs", { public: true, buckets: inputRef("BUCKETS"), sizeGb: 10 });

const admin = service("admin", {
  image: "caddy:2",
  startCommand: ["sh", "-c", 'exec caddy reverse-proxy --from :8080 --to "$SEAWEEDFS_ADMIN"'],
  healthcheck: { command: ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/health"], timeoutSeconds: 120 },
  public: {
    port: 8080,
    login: true,
    appAuthOff: "SeaweedFS's admin asks for a password only when `-admin.password` is set. The template leaves it unset and serves the admin through this proxy, so the Ployz login is its only sign-in.",
  },
  env: {
    SEAWEEDFS_ADMIN: `${ref("seaweedfs", "PLOYZ_PRIVATE_DOMAIN")}:12535`,
  },
});

export default template({
  id: "seaweedfs",
  version: 3,
  requires: ["login", "healthcheck_port"],
  appVersion: "4.57",
  name: "SeaweedFS",
  description: "An S3-compatible object store, a MinIO alternative, with a web admin behind your Ployz login.",
  category: "storage",
  icon: "seaweedfs",
  inputs: [
    input.string("BUCKETS", {
      label: "Buckets",
      hint: "Comma-separated bucket names to create, such as photos,backups: lowercase letters, digits, dots and hyphens. Add more later in the web admin or from any S3 client.",
      default: "files",
      pattern: "[a-z0-9.-]{3,63}(,[a-z0-9.-]{3,63})*",
    }),
  ],
  services: [s3.service, admin],
  volumes: s3.volumes,
  groups: [group("SeaweedFS", ["seaweedfs", "admin"])],
});
