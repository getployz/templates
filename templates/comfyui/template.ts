import { config, group, service, template, volume } from "../../src/helpers.ts";
import type { TemplateMeta } from "../../src/meta.ts";

const version = 1;

const listenBacklog = `try:
    import aiohttp.web_runner as runner
except ImportError:
    pass
else:
    _init = runner.TCPSite.__init__

    def _deep_backlog(self, *args, backlog=4096, **kwargs):
        _init(self, *args, backlog=backlog, **kwargs)

    runner.TCPSite.__init__ = _deep_backlog
`;

const app = service("comfyui", {
  image: "yanwk/comfyui-boot:cpu",
  template: { id: "comfyui", version },
  healthcheck: { path: "/system_stats", port: 8188, timeoutSeconds: 300 },
  public: {
    port: 8188,
    login: true,
    appAuthOff: "ComfyUI has no accounts or sign-in of its own, so the Ployz login is what keeps your ComfyUI and its custom-node installer yours.",
  },
  env: {
    CLI_ARGS: "--cpu --mmap-torch-files --enable-cors-header https://${{ PLOYZ_PUBLIC_DOMAIN }}",
    PYTHONPATH: "/etc/comfyui-ployz",
  },
});

export default template({
  id: "comfyui",
  version,
  requires: ["login", "healthcheck_port"],
  appVersion: "0.49",
  name: "ComfyUI",
  description: "The node-based editor for Stable Diffusion and other image models, running on your server's CPU behind your Ployz login.",
  category: "ai",
  icon: "comfyui",
  services: [app],
  volumes: [volume("comfyui-data", [{ service: "comfyui", path: "/root" }], { sizeGb: 20 })],
  configs: [config("listen", [{ name: "sitecustomize.py", content: listenBacklog }], [{ service: "comfyui", path: "/etc/comfyui-ployz" }])],
  groups: [group("ComfyUI", ["comfyui"])],
});

export const meta: TemplateMeta = {
  tags: ["comfyui", "stable diffusion", "image generation", "ai art", "text to image", "node editor", "ai"],
  website: "https://www.comfy.org",
  repository: "https://github.com/Comfy-Org/ComfyUI",
  docs: "https://docs.comfy.org",
  author: "getployz",
  primaryKeyword: "comfyui self hosted",
  secondaryKeywords: [
    "self host comfyui",
    "comfyui docker",
    "comfyui server",
    "comfyui cpu",
    "deploy comfyui",
    "stable diffusion web ui self hosted",
  ],
  title: "Self-host ComfyUI: the node-based Stable Diffusion editor",
  summary: "Run ComfyUI on your own server: build image-generation workflows from nodes in your browser, behind your Ployz login. Runs on CPU, so expect minutes per image.",
  about:
    "ComfyUI is the open-source node editor for image generation. Instead of a single prompt box, you wire a workflow out of nodes (load a checkpoint, encode a prompt, sample, decode, save) and can see and change every step. It runs Stable Diffusion 1.5 and SDXL, Flux, video models and thousands of community custom nodes, and every image it saves carries the workflow that made it, so you can drop an image back in to get the graph.\n\n**This template runs on CPU only.** Ployz Servers have no GPU today, so an image that takes seconds on a graphics card takes minutes here: a 512×512 Stable Diffusion 1.5 image at 20 steps took 4 to 8 minutes on 4 vCPUs in our tests. It suits building and testing workflows, small images, and light batch jobs you can leave running, not fast iteration or large models such as Flux or video.\n\nThe template runs the `yanwk/comfyui-boot:cpu` build, which bundles ComfyUI, ComfyUI-Manager and popular custom nodes, keeps ComfyUI, your models, workflows and outputs on a volume, and puts it behind your Ployz login, since ComfyUI has no accounts.",
  replaces: [
    {
      name: "Comfy Cloud Standard",
      url: "https://www.comfy.org/cloud/pricing",
      price: "$20 a month",
    },
  ],
  minServer: {
    cpus: 4,
    memoryGb: 8,
    diskGb: 60,
  },
  monthlyCost: {
    usd: 10,
    note: "A Hetzner CX33 (4 vCPU, 8 GB memory, 80 GB disk) is €8.99 a month before VAT, as listed on 10 December 2026. Stable Diffusion 1.5 peaks at about 6 GB of memory on CPU; SDXL wants 16 GB. More vCPUs make each image faster.",
  },
  firstSteps: [
    "Once the deploy finishes, open the address shown on the comfyui service in the dashboard and choose **Continue with Ployz**. ComfyUI opens with its template browser; close it to reach the node editor. ComfyUI has no sign-in of its own.",
    "Add a model: click **Manager** in the top bar, then **Model Manager**, search for `v1-5-pruned-emaonly`, and click **Install** on the Stable Diffusion 1.5 checkpoint. It downloads about 4 GB to your server; click **Refresh** when it's done.",
    "Load a text-to-image workflow: download the workflow image from ComfyUI's [text-to-image guide](https://docs.comfy.org/tutorials/basic/text-to-image) and drag it onto the canvas, or open it from **Menu → File → Open**. In the **Load Checkpoint** node, pick `SD1.5/v1-5-pruned-emaonly.ckpt`.",
    "Type your prompt in the top **CLIP Text Encode** node and click **Run**. On CPU the image takes several minutes; the job panel shows each step, and the result appears in the **Save Image** node and under **Assets**.",
  ],
  faqs: [
    {
      q: "Is self-hosted ComfyUI free?",
      a: "Yes. ComfyUI is open source under the GPL-3.0, and so are the bundled ComfyUI-Manager and most custom nodes. You pay only for your server. Some models you download have their own licenses, so check each model's page before you use its images commercially.",
    },
    {
      q: "Can it use a GPU?",
      a: "Not on Ployz today. Ployz Servers run containers without GPU access, so this template starts ComfyUI with `--cpu`. Everything works, only slower: a 512×512 Stable Diffusion 1.5 image at 20 steps took 4 to 8 minutes on 4 vCPUs in our tests, and about 6 minutes on 2 dedicated cores. Fewer steps, smaller images, and speed-up LoRAs such as LCM or Hyper-SD (4 to 8 steps) help most. Flux and video models are too slow on CPU to be practical.",
    },
    {
      q: "How much memory do I need?",
      a: "8 GB runs Stable Diffusion 1.5 checkpoints, which peak at about 6 GB on CPU. 4 GB isn't enough: the run swaps and never finishes. SDXL and SDXL-Turbo want about 16 GB, and Flux more. If a run stops with an out-of-memory error, or the container restarts partway through, use a smaller model or a Server with more memory.",
    },
    {
      q: "Who can open my ComfyUI?",
      a: "Only members of your Ployz organization. ComfyUI has no accounts, so every path of its public address asks for your Ployz login first, and everyone who gets in shares the same workflows, models and outputs. ComfyUI-Manager can install custom nodes, which are Python code that runs on your server, so install only nodes you trust. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.",
    },
    {
      q: "Where are my models, workflows and images kept?",
      a: "On the comfyui-data volume, mounted at `/root`. ComfyUI lives in `/root/ComfyUI`: models under `models/`, saved workflows under `user/default/workflows`, generated images under `output/`, and custom nodes under `custom_nodes/`. All of it survives a redeploy. The volume is 20 GB; grow it in the dashboard before you add large models.",
    },
    {
      q: "How do I add models and custom nodes?",
      a: "Use **Manager** in the top bar. **Model Manager** downloads checkpoints, LoRAs, VAEs, upscalers and ControlNets from its list into the right folder, and **Custom Nodes Manager** installs nodes from the ComfyUI registry, including the ones a workflow you open is missing. Restart ComfyUI from the Manager after installing nodes.",
    },
    {
      q: "How do I update ComfyUI?",
      a: "From the Manager: **Update ComfyUI** updates ComfyUI itself, and **Update All** also updates your custom nodes, then restart. The image only copies ComfyUI onto the volume on the very first start, so a redeploy updates Python and its packages but keeps your copy of ComfyUI and everything in it. Packages the Manager installed for custom nodes also stay on the volume and win over the image's newer ones.",
    },
    {
      q: "Can I call it from code?",
      a: "Yes. ComfyUI's API runs on the same address: export a workflow with **Workflow → Export (API)** and `POST` it to `/prompt`, then read the result from `/history/<prompt_id>`. Calls from outside your project go through the Ployz login, so they need a signed-in browser session; services in the same project can call it on its private address without one.",
    },
  ],
  pairsWith: ["open-webui", "ollama", "n8n"],
  license: "GPL-3.0-only",
  verified: "2026-12-18",
};
