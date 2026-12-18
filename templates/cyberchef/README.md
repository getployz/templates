# CyberChef

[CyberChef](https://github.com/gchq/CyberChef) is GCHQ's "Cyber Swiss Army Knife": a web app with hundreds of operations for encoding and decoding (Base64, hex, URL, charsets), encryption and hashing (AES, XOR, RSA, SHA, HMAC), compression, parsing (X.509, JWT, protobuf, network packets) and data extraction, which you chain into recipes. Every operation runs in your browser, so what you paste in never reaches the server. This template self-hosts it so you and your team can work on logs, keys and samples without handing them to a public website.

## What gets deployed

- **cyberchef** (`ghcr.io/gchq/cyberchef:11`) on port `8080`, public, with a health check on the app's own page. It's GCHQ's official image, an unprivileged nginx serving the built app, with no database and no volume.

## First visit

Open your CyberChef address from the cyberchef service in the Ployz dashboard. There's no account and no setup. Paste data into **Input**, drag operations such as **From Base64** from the list into **Recipe**, and read the result in **Output**. **Magic** guesses how an unknown input is encoded.

## What talks to other servers

Nothing you paste, unless you ask for it. The official image doesn't include the Google Analytics that GCHQ's public copy loads. The **HTTP request** operation fetches the address you give it, **DNS over HTTPS** asks Google or Cloudflare by default, and **Show on Map** loads its map from OpenStreetMap and unpkg.com, which reveals the area of the coordinates. All three run from your browser and only when you add them to a recipe.

## Who can reach it

Anyone with the address can open CyberChef, and there's no Ployz login in front of it. CyberChef has no accounts and stores nothing on the server: saved recipes, favourites and options live in each visitor's browser, and a recipe (with a short input) lives in the page's address. So a visitor gets an empty CyberChef, never what you worked on, and a recipe link works for a colleague outside your Ployz organization.

## Links

- [CyberChef on GitHub](https://github.com/gchq/CyberChef)
- [CyberChef wiki](https://github.com/gchq/CyberChef/wiki)
- [GCHQ's public copy](https://gchq.github.io/CyberChef/)
