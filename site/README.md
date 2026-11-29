# GrillIt product site

The one-page site at **https://gadominas.github.io/GrillIt/**, deployed by `.github/workflows/site.yml` on every push to `main` that touches it.

| Path | What it is |
| --- | --- |
| `index.html` | The whole page: HTML, CSS and JavaScript in one file, no build step |
| `assets/screens/` | Bare phone screens for the story, from `docs/site/raw/` (WebP) |
| `assets/cards/` | The labelled screenshot cards, from `docs/screenshots/` (WebP) |
| `assets/fonts/` | Bricolage Grotesque and Instrument Sans, self-hosted (SIL Open Font License, licences included) |
| `assets/qr-install.svg` | QR code to the install section, for visitors on a computer |
| `assets/media/poster.jpg` | The video's poster frame |

The deploy copies three files in from `docs/` so they aren't stored twice: `docs/media/intro.mp4` → `assets/media/intro.mp4`, `docs/icon-1024.png` → `assets/icon-1024.png`, `docs/banner.png` → `assets/og.png` (the link preview).

After regenerating screenshots or the video (repo-site: `capture.js`, `record-video.js`), refresh the site's copies:

```sh
python3 site/make-assets.py       # needs Pillow and qrcode; reads docs/site/raw/ and docs/screenshots/
```

Preview locally: copy those three files in as above, then `cd site && python3 -m http.server`.
