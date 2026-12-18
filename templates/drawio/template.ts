import { group, service, template } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const app = service("drawio", {
  image: "jgraph/drawio:32.8.8",
  template: { id: "drawio", version },
  healthcheck: { path: "/", port: 8080, timeoutSeconds: 120 },
  public: { port: 8080 },
  env: {
    DRAWIO_SERVER_URL: "https://${{ PLOYZ_PUBLIC_DOMAIN }}/",
  },
});

export default template({
  id: "drawio",
  version,
  requires: ["healthcheck_port"],
  appVersion: "32.8.8",
  name: "draw.io",
  description: "The diagram editor behind diagrams.net: flowcharts, network and architecture diagrams, UML and org charts, drawn in your browser and saved as files you keep.",
  category: "productivity",
  icon: "drawio",
  services: [app],
  groups: [group("draw.io", ["drawio"])],
});

export const meta: TemplateMeta = {
  tags: ["drawio", "draw.io", "diagrams.net", "diagrams", "flowchart", "uml", "network diagram", "architecture diagram", "visio alternative", "lucidchart alternative"],
  website: "https://www.drawio.com",
  repository: "https://github.com/jgraph/drawio",
  docs: "https://www.drawio.com/doc/",
  author: "getployz",
  primaryKeyword: "draw.io self hosted",
  secondaryKeywords: ["drawio docker", "self host draw.io", "diagrams.net self hosted", "deploy drawio", "jgraph drawio", "lucidchart alternative self hosted"],
  title: "Self-host draw.io, the diagram editor",
  summary: "Run draw.io (diagrams.net) on your own server: flowcharts, architecture diagrams, UML and org charts, drawn in your browser and saved as files you keep.",
  about:
    "draw.io is the diagram editor many teams know as diagrams.net. Drag shapes from libraries for flowcharts, UML, entity relationships, network and cloud architecture (AWS, Azure, Google Cloud, Kubernetes), BPMN, mockups and org charts, connect them with arrows that stay attached, and lay them out with guides and automatic layouts. Diagrams export to PNG, SVG, PDF and HTML, and a PNG or SVG can carry the diagram inside it.\n\nThere are no accounts and nothing is stored on the server: you save each diagram as a `.drawio` file on your device or in the browser, and open it again with **File** > **Open from**. This template runs draw.io's official image on your domain with https, with no database and no volume.",
  replaces: [
    {
      name: "Lucidchart Individual",
      url: "https://www.lucidchart.com/pages/pricing",
      price: "$9 a month billed yearly",
    },
    {
      name: "Microsoft Visio Plan 1",
      url: "https://www.microsoft.com/en-us/microsoft-365/visio/compare-visio-options",
      price: "$5 per user a month billed yearly",
    },
  ],
  minServer: {
    memoryGb: 1,
    diskGb: 5,
  },
  monthlyCost: {
    usd: 7,
    note: "A Hetzner CX23 (2 vCPU, 4 GB memory, 40 GB disk) is €5.99 a month before VAT, as listed on 8 December 2026, and has room for many other apps beside draw.io.",
  },
  firstSteps: [
    "Open your draw.io address, shown on the drawio service in the Ployz dashboard, once the deploy finishes. There's no sign-up: draw.io opens on a blank diagram.",
    "Choose the **Shapes** button in the toolbar and pick a shape, such as a rectangle, to put it on the page, and type to label it. Hover over a shape and drag one of its blue arrows out to add a connected copy, or onto another shape to connect the two.",
    "Choose **File** > **Save**, name the diagram and pick **Device** to save a `.drawio` file on your computer, or **Browser** to keep it in this browser. For an image, choose **File** > **Export as** > **PNG** or **SVG** and leave **Include a copy of my diagram** on, so draw.io can open the image and edit it again later.",
  ],
  faqs: [
    {
      q: "Is self-hosted draw.io free?",
      a: "Yes. draw.io is open source under the Apache-2.0 license, and every shape library, template and export works without an account or a payment. You pay your hosting provider for the server. draw.io's makers describe this Docker image as a version for trying draw.io out and sell a supported production version; the editor in it is the same one as on app.diagrams.net.",
    },
    {
      q: "Where are my diagrams stored?",
      a: "Where you save them: as `.drawio` files on your device, or in your browser's storage if you choose **Browser**. Nothing is stored on the server, so the drawio service has no database and no volume, and a redeploy loses nothing. Clearing your browser's site data deletes diagrams saved in the browser, so keep important ones as files.",
    },
    {
      q: "Who can open my draw.io?",
      a: "Anyone with the address, and there's no Ployz login in front of it. draw.io keeps no diagrams on the server, so a visitor gets an empty editor, never your diagrams. A link to a diagram's image or viewer (**File** > **Embed**, **Export as** > **URL**) then works for people outside your Ployz organization too. Visitors use your server's bandwidth to load the editor.",
    },
    {
      q: "Can I export to PDF, PNG and SVG?",
      a: "Yes. **File** > **Export as** offers PNG, JPEG, WebP, SVG, PDF, HTML, XML and JSON, rendered in your browser. PDF export goes through your browser's print dialog. PNG and SVG exports can include a copy of the diagram, so draw.io opens them again for editing.",
    },
    {
      q: "Can I save to Google Drive or OneDrive?",
      a: "Not out of the box. draw.io connects to them only with an OAuth app of your own, which you register with Google or Microsoft and give to the drawio service as variables: `DRAWIO_GOOGLE_CLIENT_ID` and `DRAWIO_GOOGLE_CLIENT_SECRET`, or `DRAWIO_MSGRAPH_CLIENT_ID` and `DRAWIO_MSGRAPH_CLIENT_SECRET`. The image's [README](https://github.com/jgraph/docker-drawio/blob/e41fbdd9a655939116df14bbbd1cf7c515837457/README.md) lists each one and its redirect address. Without them, **File** > **Save** offers **Device** and **Browser**.",
    },
    {
      q: "How do I update draw.io?",
      a: "Change the image tag on the drawio service in the dashboard to the newer draw.io version and deploy. draw.io publishes its image only under full version numbers such as `32.8.8`, so the template names one. Versions after 32.8.8 move from Tomcat to draw.io's new server, which keeps the same port and `DRAWIO_SERVER_URL`; read the image's README before you switch. draw.io keeps nothing on the server, so an update loses nothing.",
    },
    {
      q: "Can I use my own domain?",
      a: "Yes. Add a domain to the drawio service in the dashboard, point its DNS at your server and deploy. draw.io reads its address when it starts, so embed and image links it makes afterwards use the new domain.",
    },
  ],
  pairsWith: ["etherpad", "excalidraw", "penpot", "nextcloud"],
  license: "Apache-2.0",
  verified: "2026-12-18",
  measured: {
    at: "2026-12-18",
    idleMemoryMb: 155,
    services: {
      drawio: 155,
    },
  },
};
