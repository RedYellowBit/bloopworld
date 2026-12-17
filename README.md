<p align="center"><img src="public/favicon.svg" width="92" alt="BloopWorld smiling star mark"></p>
<h1 align="center">BloopWorld</h1>
<p align="center">A tiny island full of useful tools.</p>
<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61DAFB">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs">
  <img alt="Private by design" src="https://img.shields.io/badge/Files-local%20to%20your%20browser-168C78">
</p>

<p align="center"><strong><a href="https://bloopworld.pages.dev/">Drive around BloopWorld</a> · <a href="https://bloopworld.pages.dev/tools/">Open all 31 tools</a></strong></p>

BloopWorld is a playful browser toolbox set on a hand-built miniature island. Drive between six workshops, or open any tool directly. PDF, image and text processing happens on your device.

## See BloopWorld

<p align="center"><img src="screenshots/hunt.png" alt="Desktop view of the colorful BloopWorld island, six workshops and a small yellow taxi" width="960"></p>
<p align="center"><em>Explore the island by taxi or choose a workshop.</em></p>

<p align="center"><img src="screenshots/toolbox-drop.png" alt="All Tools dashboard showing category navigation and Magic Drop" width="960"></p>
<p align="center"><em>Search, filter and open tools directly. Drop a file to find a matching tool.</em></p>

<p align="center"><img src="screenshots/toolbox-drop-mobile.png" alt="BloopWorld tools dashboard on a mobile viewport" width="390"></p>
<p align="center"><img src="screenshots/hunt-mobile.png" alt="BloopWorld island on a mobile viewport" width="390"></p>

<details>
<summary>PDF and image tools</summary>
<p align="center"><img src="screenshots/crop.png" alt="Image Studio crop tool with interactive crop preview" width="800"></p>
<p align="center"><img src="screenshots/compare.png" alt="Text comparison utility with highlighted differences" width="800"></p>
</details>

<details>
<summary>Bloop Hunt and Magic Drop</summary>
<p align="center"><img src="screenshots/hunt-reward.png" alt="Island after collecting all five Bloop Hunt coins and unlocking the mint taxi" width="800"></p>
<p align="center"><img src="screenshots/magic-drop.png" alt="Magic Drop with a locally selected file and matching tool suggestions" width="800"></p>
</details>

## The six workshops

| Workshop | Tools |
| --- | --- |
| **PDF Post Office** | Merge PDF, Split PDF, Rotate PDF, Compress PDF, Images to PDF, PDF to images |
| **Image Studio** | Compress image, Resize image, Crop image, Convert image, Image to Base64 |
| **Developer Arcade** | JSON formatter, Base64 text, UUID, URL encoder, Unix timestamp |
| **Text Cafe** | Word counter, Case converter, Lorem Ipsum, Duplicate lines, Text comparison |
| **Design Workshop** | Color palette, Color converter, CSS gradient, CSS box shadow, Contrast checker |
| **Magic Factory** | QR code, Password generator, Random number, Spin the wheel, Name picker |

The 3D island supports keyboard driving and touch navigation. Bloop Hunt hides five collectible coins and saves progress locally. Magic Drop recognizes supported files and opens a compatible tool with the selection ready.

## Privacy and document limits

Files are processed locally in the browser. BloopWorld does not upload file contents to an application server. Favorites, recent tool IDs and hunt progress are stored in browser local storage. Hosting still receives ordinary web requests. Review [About, privacy and credits](about/).

PDF compression rasterizes pages into JPEG images. It removes selectable text, links, forms and vector detail. Output may be larger than the input, and rewritten PDFs may lose digital signatures. Password-protected PDFs are unsupported. Keep the original document.

## Technology

React, TypeScript, Vite, Three.js, React Three Fiber, Zustand, Tailwind CSS, PDF.js, pdf-lib, JSZip, Canvas APIs and Web Crypto. The dashboard is available without WebGL. The island and heavy processors load on demand. Tools use browser APIs and local libraries without a backend or paid API.

```text
src/
  world/       island, models, vehicle, collisions and collectibles
  dashboard/   directory, tool navigation and Magic Drop
  tools/       PDF, image, developer, text, design and magic utilities
  components/  shared upload and result controls
  workers/     local document processing
public/
  models/      redistributable GLB assets
  licenses/    asset and software notices
tests/         browser regression and performance checks
```

## Run locally

Use Node.js 20.20.2 and PowerShell from the repository root.

```powershell
npm ci
npm run dev
```

Vite prints the local address, usually http://localhost:5173/.

## Verify and build

```powershell
npm run build
npm test
```

The browser regression tests use Chrome and Playwright. Install Chrome to run them. The build output is dist/.

## Cloudflare Pages

[BloopWorld](https://bloopworld.pages.dev/) runs on Cloudflare Pages using Direct Upload. The production branch is `main`. A Git push alone does not publish the site. From a clean checkout of the reviewed main branch, run these PowerShell commands. Stop if any step fails. The application uses Node 20.20.2 and npx runs Wrangler with Node 22.

```powershell
git switch main
git pull --ff-only origin main
npm ci
$env:SITE_URL = 'https://bloopworld.pages.dev'
npm run build
npm test
npx --yes --package=node@22 --package=wrangler@4.175.0 -- wrangler login
npx --yes --package=node@22 --package=wrangler@4.175.0 -- wrangler pages deploy dist --project-name bloopworld --branch main
```

Only maintainers with Pages access can publish. Tests refresh screenshot files. Review those changes separately. The build generates canonical links, direct tool pages and the sitemap from `SITE_URL`. Leave it unset for local previews.

## Credits and licensing

Kenney Car Kit and Nature Kit models are CC0. Fredoka uses the SIL Open Font License. Lucide and other dependencies retain their respective licenses. See [ASSET_LICENSES.md](ASSET_LICENSES.md) and the notices in public/licenses/ and the production third-party.txt.

No license is granted for the BloopWorld project as a whole. Third-party assets and libraries remain governed by their own licenses. Contact the repository owner before reusing original BloopWorld artwork or code.
