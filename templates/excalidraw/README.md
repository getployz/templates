# Excalidraw

Excalidraw is an open-source whiteboard with a hand-drawn look, for sketches, diagrams and wireframes. This template runs the Excalidraw app and its collaboration server, so live sessions go through your own server.

## What gets deployed

- **excalidraw** (`excalidraw/excalidraw`) on port `80`, public, the whiteboard app served by nginx. Each time it starts it points the app at the room service's address instead of excalidraw.com's collaboration server, and removes the page-view script that reports to Excalidraw's analytics.
- **room** (`excalidraw/excalidraw-room`) on port `3002`, public, the collaboration server. It relays end-to-end encrypted session changes between browsers over a WebSocket and can't read them.

Neither service has a volume or a database: drawings stay in each person's browser.

Excalidraw publishes the app only as `latest` and the room server only as commit builds, so the template runs those. The app keeps no data on the server, so a new release loses nothing.

## Install

In the Ployz dashboard, choose **Create**, pick Excalidraw from the templates, then **Stage template** and **Deploy**. There's nothing to fill in.

## Use it

Open your Excalidraw address from the excalidraw service in the Ployz dashboard and draw. There are no accounts and no Ployz login: anyone with the address gets a blank board, and only sees your drawing when you share a live session link. Choose **Share** → **Start session** and send the link to collaborate live.

Your drawings are saved in your browser, so keep important ones with **Save to...** in the menu.

## What still uses excalidraw.com

- A live session saves an encrypted copy of its board to excalidraw.com's Firebase storage, so people who join late see it. The key stays in the link, after the `#`.
- **Export to Link** uploads an encrypted copy of the board to excalidraw.com.
- The shape library browser opens libraries.excalidraw.com.
- The app loads its fonts from Excalidraw's CDN.

## Links

- [Excalidraw on GitHub](https://github.com/excalidraw/excalidraw)
- [excalidraw-room on GitHub](https://github.com/excalidraw/excalidraw-room)
