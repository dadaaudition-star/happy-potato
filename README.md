# Happy Potato

A personal gratitude journal — plain HTML, CSS, and JavaScript. No accounts, no backend, no photos. Entries are stored in the browser’s local storage on the device where the app is used.

**For private, personal use only.** Not intended as a public product, social app, or shared service.

## Features

- Presently-inspired home timeline with today at the top
- Search, “On This Day” (same calendar date across years), and gentle statistics
- Multiple color themes, font and text-size options
- Export and import entries as JSON for backup
- Installable as a simple PWA (Add to Home Screen on iPhone)

## Run locally

```powershell
cd happy-potato
python -m http.server 8080
```

Open `http://localhost:8080` in a browser.

## Project structure

```
index.html
css/style.css
js/app.js
manifest.webmanifest
```

## Privacy note

All journal data stays on the device in local storage. Nothing is sent to a server. If the app is hosted on GitHub Pages, the **site** is reachable by URL, but **entries remain on each visitor’s device** — they are not uploaded to GitHub.

## License

Personal project. Not licensed for redistribution or commercial use.
