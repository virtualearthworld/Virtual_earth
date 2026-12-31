# Asset Credits

All runtime assets should be listed here with their source and license.

| File | Source / Creator | License | Notes |
|---|---|---|---|
| `assets/hdri/sky-clouds.webp` | Original image generated for Virtual Earth with OpenAI image generation, 2026-12-30 | Original generated asset | 768 × 384 WebP panorama used as a visual sky and LDR environment map; not an HDR radiance map. |
| `assets/textures/meadow-grass.svg` | Original generated procedural SVG texture for Virtual Earth, 2026-12-30 | Original generated asset | Seam-tiled base-color texture. |
| `assets/textures/dirt-gravel-road.svg` | Original generated procedural SVG texture for Virtual Earth, 2026-12-30 | Original generated asset | Seam-tiled base-color texture. |
| `assets/textures/tilled-soil.svg` | Original generated procedural SVG texture for Virtual Earth, 2026-12-30 | Original generated asset | Seam-tiled base-color texture. |
| `assets/textures/weathered-wood.svg` | Original generated procedural SVG texture for Virtual Earth, 2026-12-30 | Original generated asset | Seam-tiled base-color texture for farm buildings. |

The farm scene no longer loads its ground or facade imagery from Pexels or Poly Haven. Three.js is still loaded from jsDelivr with an unpkg fallback.


## Landscaper profession photography (2026-12-30)

The Landscaper work-stage panel now displays three real garden photographs from Pexels. They are served from Pexels' image CDN during the prototype; they have not been downloaded into the repository yet because direct image download was unavailable in this environment.

| Photo | Creator | Pexels source | License |
|---|---|---|---|
| Garden with trees, flower beds and lawn | Mehmet Turgut Kirkgoz | https://www.pexels.com/photo/trees-shrubs-and-lawn-in-a-garden-12220735/ | Pexels free photo license |
| Shrub in rock garden | Erik Mclean | https://www.pexels.com/photo/plant-on-rocks-12676601/ | Pexels free photo license |
| Pink wildflowers | Kaboompics | https://www.pexels.com/photo/close-up-view-of-flowers-in-garden-4623042/ | Pexels free photo license |

The photos are used as visual references inside the playable Landscaper stage workflow. Review the Pexels license before redistributing downloaded copies; the current implementation displays the photos from their source CDN.
