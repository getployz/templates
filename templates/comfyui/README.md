# ComfyUI

[ComfyUI](https://www.comfy.org) is the open-source node editor for image generation: you build a workflow out of nodes (load a checkpoint, encode a prompt, sample, decode, save) and run it from your browser. This template runs it on your server's CPU, behind your Ployz login.

## CPU only

Ployz Servers have no GPU today, so ComfyUI starts with `--cpu`. Everything works, only slowly: a 512×512 Stable Diffusion 1.5 image at 20 steps takes 4 to 8 minutes on 4 vCPUs rather than seconds, and Flux or video models aren't practical. Pick a Server with more vCPUs for faster images, and at least 8 GB of memory for Stable Diffusion 1.5 (16 GB for SDXL).

## What it deploys

- **comfyui** (`yanwk/comfyui-boot:cpu`) on port `8188`, public, behind the Ployz login, checked at `/system_stats`. The image is a weekly CPU build of the latest ComfyUI release with ComfyUI-Manager and a set of popular custom nodes.
- **comfyui-data**, a 20 GB volume at `/root`. On the first start the image copies ComfyUI into `/root/ComfyUI`, and your models, custom nodes, workflows, inputs and outputs live there.

## Who can open it

ComfyUI has no accounts or sign-in, so the template puts the Ployz login in front of it: only members of your Ployz organization get in, after **Continue with Ployz**, and they share the same workflows, models and outputs. Custom nodes are Python code that runs on your server, so install only ones you trust. If you add a custom domain, turn on **Require Ployz login** on it before you deploy.

## First run

1. Open the address on the **comfyui** service and choose **Continue with Ployz**. ComfyUI opens with its template browser; close it to reach the node editor.
2. Click **Manager**, then **Model Manager**, search for `v1-5-pruned-emaonly` and install the Stable Diffusion 1.5 checkpoint (about 4 GB).
3. Download the workflow image from ComfyUI's [text-to-image guide](https://docs.comfy.org/tutorials/basic/text-to-image) and drag it onto the canvas. In **Load Checkpoint**, pick `SD1.5/v1-5-pruned-emaonly.ckpt`, type a prompt and click **Run**. The image appears in **Save Image** when the run ends.

## How the template runs ComfyUI

- `CLI_ARGS` holds ComfyUI's flags: `--cpu`; `--mmap-torch-files`, so a `.ckpt` model is read from disk instead of copied into memory (without it, the Stable Diffusion 1.5 checkpoint runs an 8 GB Server out of memory); and `--enable-cors-header` with the public address, which replaces ComfyUI's check that refuses any page opened from another site, including the return from the Ployz login. The Ployz login's cookie is `SameSite=Lax`, so another site's scripts and form posts still can't queue work in your ComfyUI.
- The **listen** config adds a `sitecustomize.py` that raises ComfyUI's connection backlog from 128 to 4096. ComfyUI's page loads about 270 files at once, and with the default backlog some connections are dropped and the page never finishes loading.

## Updating

A redeploy pulls the newest image, with new Python packages, but keeps the copy of ComfyUI on the volume. Update ComfyUI and your custom nodes from **Manager → Update ComfyUI** or **Update All**, then restart from the Manager.

## Notes

- **Image:** `yanwk/comfyui-boot` is a community build (Mulan PSL v2), not an image from Comfy Org, which publishes none. It has only a rolling `cpu` tag besides dated builds.
- **License:** ComfyUI is GPL-3.0.

## Links

- [ComfyUI docs](https://docs.comfy.org)
- [ComfyUI on GitHub](https://github.com/Comfy-Org/ComfyUI)
- [The image's repository](https://github.com/YanWenKun/ComfyUI-Docker)
