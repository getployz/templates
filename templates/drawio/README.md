# draw.io

[draw.io](https://www.drawio.com) (also known as diagrams.net) is a diagram editor for flowcharts, UML, entity relationships, network and cloud architecture, BPMN, mockups and org charts. It runs in your browser, and you save each diagram as a file on your device or in the browser. This template self-hosts the editor on your own domain.

## What gets deployed

- **drawio** (`jgraph/drawio:32.8.8`) on port `8080`, public, with a health check on the editor page. It's draw.io's official image, with no database and no volume. `DRAWIO_SERVER_URL` is set to the service's public address, so embeds and image links point at your server.

## First visit

Open your draw.io address from the drawio service in the Ployz dashboard. There's no account: draw.io opens on a blank diagram. Add shapes with the **Shapes** button in the toolbar, connect them with the blue arrows that appear when you hover over a shape, and save with **File** > **Save**, as a `.drawio` file on your **Device** or in the **Browser**.

## Who can reach it

Anyone with the address, and there's no Ployz login in front of it. draw.io stores nothing on the server: a visitor gets an empty editor, never your diagrams, and a viewer or image link you share works for people outside your Ployz organization.

## Image version

draw.io publishes its image only under full version numbers, plus `latest` and `dev`, so the template names one. To update, change the tag on the drawio service to a newer version and deploy; nothing on the server is lost. Versions after 32.8.8 run on draw.io's new server instead of Tomcat, with the same port and `DRAWIO_SERVER_URL`. draw.io's makers describe the image as a version for evaluating draw.io and sell a supported production version.

## Cloud storage

Google Drive and OneDrive need an OAuth app of your own, given to the drawio service as variables (`DRAWIO_GOOGLE_CLIENT_ID`, `DRAWIO_MSGRAPH_CLIENT_ID` and their secrets). The image's [README](https://github.com/jgraph/docker-drawio/blob/e41fbdd9a655939116df14bbbd1cf7c515837457/README.md) lists them with their redirect addresses.

## Links

- [draw.io on GitHub](https://github.com/jgraph/drawio)
- [draw.io Docker image](https://github.com/jgraph/docker-drawio)
- [draw.io documentation](https://www.drawio.com/doc/)
