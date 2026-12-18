import { group, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("cyberchef", {
  image: "ghcr.io/gchq/cyberchef:11",
  template: { id: "cyberchef", version },
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 60 },
  public: { port: 8080 },
});

export default template({
  id: "cyberchef",
  version,
  requires: ["healthcheck_port"],
  appVersion: "11",
  name: "CyberChef",
  description: "GCHQ's Cyber Swiss Army Knife: hundreds of operations to encode, decode, encrypt, hash, compress and analyse data, chained into recipes that run in your browser.",
  category: "security",
  icon: "cyberchef",
  services: [app],
  groups: [group("CyberChef", ["cyberchef"])],
});

export const meta: TemplateMeta = {
  tags: ["cyberchef", "gchq", "encoding", "decoding", "base64", "encryption", "hash", "forensics", "data analysis", "security tools"],
  website: "https://gchq.github.io/CyberChef/",
  repository: "https://github.com/gchq/CyberChef",
  docs: "https://github.com/gchq/CyberChef/wiki",
  author: "getployz",
  primaryKeyword: "cyberchef self hosted",
  secondaryKeywords: ["cyberchef docker", "self host cyberchef", "deploy cyberchef", "cyberchef offline", "base64 decoder self hosted", "data decoding tool"],
  title: "Self-host CyberChef, GCHQ's Cyber Swiss Army Knife",
  summary: "Run CyberChef on your own server: chain hundreds of operations to decode, decrypt, hash and pick apart data, with nothing you paste leaving your browser.",
  about:
    "CyberChef is the web app GCHQ built for the everyday data jobs of security analysts, developers and CTF players. Pick operations from a list of hundreds, such as From Base64, XOR, AES Decrypt, Gunzip, Parse X.509 certificate, Extract URLs, To Hexdump or Render Image, and drag them into a recipe. The input runs through each step in turn, and the output updates as you type. The Magic operation guesses the encodings of a mystery blob for you.\n\nEverything runs in your browser. The server only hands out the same static page to everyone, so the logs, keys and malware samples you paste in never leave your machine, and a recipe lives in the page's address, so sharing it is sharing a link. This template runs GCHQ's official image, a small unprivileged nginx with the built app, with no database and no volume.",
  minServer: {
    memoryGb: 0.5,
    diskGb: 5,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for many other apps; CyberChef used about 4 MB of memory on our test deploy.",
  },
  firstSteps: [
    "Open your CyberChef address, shown on the cyberchef service in the Ployz dashboard, once the deploy finishes. There's no sign-up: CyberChef opens with its four panes, operations, recipe, input and output.",
    "Paste some data into **Input**, such as a Base64 string, then search the operations list for **From Base64** and drag it into **Recipe**. The output shows the decoded text straight away. Add more steps, such as **Gunzip** or **From Hex**, to peel off each layer.",
    "Not sure how a blob is encoded? Drag in **Magic** and CyberChef suggests the recipes that make the input readable. Choose **Save recipe** to keep one in this browser, or copy the page's address to share the recipe and input with a colleague.",
  ],
  faqs: [
    {
      q: "Is self-hosted CyberChef free?",
      a: "Yes. CyberChef is open source under the Apache-2.0 license, published by GCHQ, and every operation is free with no account or limit. You pay your hosting provider for the server.",
    },
    {
      q: "Is it safe to paste sensitive data into CyberChef?",
      a: "Yes, on your own copy. Every operation runs as JavaScript in your browser, so what you paste never reaches the server, which only sends the page itself. The official image leaves out the Google Analytics that GCHQ's public copy loads. A few operations talk to the network only when you add them to a recipe: **HTTP request** fetches the address you give it, **DNS over HTTPS** asks Google or Cloudflare by default, and **Show on Map** loads its map from OpenStreetMap and unpkg.com, which reveals the area of the coordinates.",
    },
    {
      q: "Who can open my CyberChef?",
      a: "Anyone with the address. CyberChef has no accounts and keeps nothing on the server: saved recipes, favourites and options live in each visitor's own browser, so a visitor sees an empty CyberChef, never what you pasted. That's why there's no Ployz login in front of it, and a recipe link you share works for someone outside your Ployz organization. Visitors use your server's bandwidth for the page, a few megabytes each.",
    },
    {
      q: "How do I share a recipe?",
      a: "Copy the page's address. CyberChef keeps the recipe, and the input if it's short, in the address, so whoever opens it sees the same steps and output. For long inputs, choose **Save recipe** and copy the recipe text, or download the output with the save button on the **Output** pane.",
    },
    {
      q: "Can CyberChef handle large files?",
      a: "Yes, up to what your browser's memory allows. Drag a file onto **Input**, or open one with the button on the pane. CyberChef reads it in the browser and works in background workers, so files of hundreds of megabytes are fine on a desktop. Nothing is uploaded to the server.",
    },
    {
      q: "Where is my data stored?",
      a: "In your browser's local storage, not on the server. The cyberchef service has no database and no volume. Clearing your browser's site data resets your saved recipes, favourites and options, and nothing is lost on the server when you redeploy.",
    },
    {
      q: "How do I update CyberChef?",
      a: "The template follows the `11` image tag, so each deploy picks up the newest 11.x release with its new operations. CyberChef keeps nothing on the server, so an update loses nothing.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the cyberchef service in the dashboard and point its DNS at your server. CyberChef doesn't need to know its address, so it works on the new domain without other changes.",
    },
  ],
  pairsWith: ["vaultwarden", "excalidraw", "privatebin"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 4,
    services: {
      cyberchef: 4,
    },
  },
};
