import { group, ref, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

// Excalidraw's image has excalidraw.com's own collaboration server built in, so each start points the bundle at this
// template's room service, and drops the page-view script that reports to excalidraw.com's Simple Analytics.
const app = service("excalidraw", {
  image: "excalidraw/excalidraw:latest",
  template: { id: "excalidraw", version: 2 },
  startCommand: [
    "sh",
    "-c",
    'cd /usr/share/nginx/html && grep -rl https://oss-collab.excalidraw.com assets | xargs -r sed -i "s#https://oss-collab.excalidraw.com#$COLLAB_URL#g" && sed -i "s#https://scripts.simpleanalyticscdn.com/latest.js#data:text/javascript,#" index.html && exec nginx -g "daemon off;"',
  ],
  healthcheck: { path: "/", port: 80, timeoutSeconds: 60 },
  public: { port: 80 },
  env: {
    COLLAB_URL: `https://${ref("room", "PLOYZ_PUBLIC_DOMAIN")}`,
  },
});

const room = service("room", {
  image: "excalidraw/excalidraw-room:sha-03ff435",
  healthcheck: { path: "/", timeoutSeconds: 60 },
  public: { port: 3002 },
  env: {
    PORT: "3002",
  },
});

export default template({
  id: "excalidraw",
  version: 2,
  requires: ["healthcheck_port"],
  appVersion: "latest",
  name: "Excalidraw",
  description: "A hand-drawn style whiteboard for sketches and diagrams, with live collaboration through your own room server.",
  category: "productivity",
  icon: "excalidraw",
  services: [app, room],
  groups: [group("Excalidraw", ["excalidraw", "room"])],
});

export const meta: TemplateMeta = {
  tags: ["excalidraw", "whiteboard", "diagrams", "sketch", "drawing", "collaboration", "miro alternative"],
  website: "https://excalidraw.com",
  repository: "https://github.com/excalidraw/excalidraw",
  docs: "https://docs.excalidraw.com",
  author: "getployz",
  primaryKeyword: "excalidraw self hosted",
  secondaryKeywords: ["self host excalidraw", "excalidraw docker", "excalidraw collaboration server", "excalidraw-room", "self hosted whiteboard", "deploy excalidraw"],
  title: "Self-host Excalidraw with live collaboration",
  summary: "Run the Excalidraw whiteboard on your own server with its excalidraw-room collaboration server, so your team sketches diagrams together in real time.",
  about:
    "Excalidraw is an open-source virtual whiteboard with a hand-drawn look. Sketch boxes, arrows and text, draw freehand, add images and shape libraries, and export to PNG, SVG or a `.excalidraw` file. There are no accounts: each drawing lives in the browser that made it, and you share one by starting a live session and sending its link.\n\nThis template runs the Excalidraw app and excalidraw-room, the server that relays live sessions, each on its own https address. The app is pointed at your room server, so live sessions go through your server instead of excalidraw.com's. Sessions are end-to-end encrypted: the key is in the part of the link after `#`, which browsers never send to a server.",
  replaces: [
    {
      name: "Excalidraw+",
      url: "https://plus.excalidraw.com/pricing",
      price: "$6 per user a month",
    },
    {
      name: "Miro Starter",
      url: "https://miro.com/pricing/",
      price: "$8 per member a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 10,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for other apps; Excalidraw itself uses little memory.",
  },
  firstSteps: [
    "Open your Excalidraw address, shown on the excalidraw service in the Ployz dashboard, once the deploy finishes. There's no sign-up: the whiteboard opens straight away.",
    "Pick a tool from the toolbar, such as the rectangle (**R**), arrow (**A**) or draw (**P**), and draw. Your drawing is saved in this browser, so use **Save to...** in the menu at the top left to keep a copy as a file.",
    "Choose **Share**, then **Start session**, and send the link to a colleague. Everyone with the link draws on the same board live, and sees each other's cursors.",
  ],
  faqs: [
    {
      q: "Is self-hosted Excalidraw free?",
      a: "Yes. Excalidraw is open source under the MIT license, and the whiteboard, live sessions, libraries and exports all work without paying. Excalidraw+ is excalidraw.com's paid hosted product with saved scenes, folders, teams and comments, which this template doesn't include. You pay your hosting provider for the server.",
    },
    {
      q: "Who can open my Excalidraw?",
      a: "Anyone with the address. Excalidraw has no accounts and keeps every drawing in the browser that made it, so opening the address shows a blank board, not your drawings. Others see a drawing only when you send them a live session link. There's no Ployz login in front of it, because a link you share with a client or a colleague outside your Ployz organization must open for them.",
    },
    {
      q: "Where are my drawings stored?",
      a: "In your browser's local storage, not on the server. Clearing the browser deletes them, so save important boards with **Save to...** in the menu, which downloads a `.excalidraw` file you can open again with **Open**. Neither service in the template has a volume.",
    },
    {
      q: "How do live sessions work, and is my drawing private?",
      a: "Choosing **Share** → **Start session** makes a link with a random room and an encryption key after the `#`. Each browser encrypts its changes with that key before sending them through the room service, so your room server relays them without being able to read them. The app also saves an encrypted copy of a session's board to excalidraw.com's Firebase storage so that people who join late see it; it can't read that copy either.",
    },
    {
      q: "Why is there a second service called room?",
      a: "excalidraw-room is Excalidraw's collaboration server. It relays live session changes between browsers over a WebSocket, so it needs its own https address. The excalidraw service points its app at that address each time it starts, instead of at excalidraw.com's own collaboration server. Without it, live sessions wouldn't go through your server.",
    },
    {
      q: "What still talks to excalidraw.com?",
      a: "Drawing, saving to a file and live sessions work through your server, though each live session also saves an encrypted copy of its board to excalidraw.com's Firebase storage, and the app loads its fonts from Excalidraw's CDN. **Export to Link** uploads an encrypted copy of the board to excalidraw.com's storage, browsing shape libraries opens libraries.excalidraw.com, and the **Excalidraw+** and **Sign up** buttons go to Excalidraw's paid product. The template removes the page-view script that reports visits to Excalidraw's analytics.",
    },
    {
      q: "Why does the template run excalidraw:latest?",
      a: "Excalidraw publishes its Docker image only as `latest`, rebuilt from its release branch, and its room server only as commit builds. The app is a static page with no data on the server, so a new release on a deploy loses nothing.",
    },
  ],
  pairsWith: ["drawio", "affine", "mattermost", "nextcloud"],
  license: "MIT",
  verified: "2026-12-16",
};
