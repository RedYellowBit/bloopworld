# Asset register

The favicon, touch icon and social card use original BloopWorld artwork and the island documented below. The build generates `third-party.txt` from browser dependencies. Supplemental notices include [React Three Fiber](https://raw.githubusercontent.com/pmndrs/react-three-fiber/master/LICENSE) and the [Meshoptimizer decoder](https://raw.githubusercontent.com/zeux/meshoptimizer/v0.22/LICENSE.md), stored in `public/licenses/`.

Models in public/models come from Kenney via the [Net Forge optimized archive 0.2.0](https://registry.npmjs.org/@netforge/asset-library-files/-/asset-library-files-0.2.0.tgz), package/library/lowpoly. The archive NOTICE identifies the original packs. Both publisher pages and the archive specify [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), permitting commercial use, modification and redistribution without attribution. Evidence is in public/licenses.

- [Car Kit](https://kenney.nl/assets/car-kit) by Kenney supplies taxi.glb.
- [Nature Kit](https://kenney.nl/assets/nature-kit) by Kenney supplies tree_oak.glb, tree_pine.glb, rock_large.glb, flower_red.glb and mushroom_red.glb.

The mirror optimized geometry and textures. We scale and place models at runtime. Architecture, road geometry, sea, signs and synthesized sounds are original.

Fredoka 600 and 700 from @fontsource/fredoka by the Fredoka Project Authors use SIL OFL 1.1. Lucide React icons are distributed under the terms in public/licenses/lucide.txt. Both notices are bundled.

Record the creator, source, terms, modifications and required credits before adding art.

## Utility dependencies

PDF.js 4.10.38 supplies the bundled character maps and fallback fonts copied from pdfjs-dist into public/pdfjs. The package license and the original character map and font notices accompany the resources. Keep the local copies in sync with PDF.js when upgrading.

The pdf-lib, JSZip (MIT option) and react-easy-crop package notices are in public/licenses. Dashboard illustrations are original SVG artwork.

## Live utility additions

| Package | Use | License evidence |
| --- | --- | --- |
| [diff 8.0.4](https://www.npmjs.com/package/diff) | Word and whitespace comparison | BSD-3-Clause in public/licenses/diff.txt |
| [Luxon 3.7.2](https://www.npmjs.com/package/luxon) | Calendar dates and time zones | MIT in public/licenses/luxon.txt |
| [qrcode 1.5.4](https://www.npmjs.com/package/qrcode) | Local QR encoding | MIT in public/licenses/qrcode.txt |
| [dijkstrajs](https://www.npmjs.com/package/dijkstrajs) | QR encoding dependency | Original notice in public/licenses/dijkstrajs.txt |

The QR download tests use jsQR and pngjs from npm as development dependencies. Their licenses are supplied with the installed packages. The arcade stick, mug, pencils, flask, wheel and raffle ticket are original SVG or CSS designs. The new tool icons use the existing Lucide license.

## Bloop Hunt and Magic Drop

The smiling coin geometry, illustrated inbox and synthesized tones are original. A runtime shader changes the yellow areas of the existing CC0 Kenney taxi to mint. All six original GLB files remain unchanged. Cloud upload, star and arrow symbols use the existing Lucide license.
