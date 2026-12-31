# Changelog

## 2026-12-30 — Visual realism program started
- Inspected the repository and confirmed the Farm Worker scene already uses Three.js.
- Added the staged roadmap in `PLAN.md`.
- Created the `/assets` directory structure for models, textures, HDRI, audio and UI assets.
- Added an original generated panoramic cloud-sky image as a locally stored WebP asset (768 × 384, approximately 25 KB).
- No gameplay logic or save data was changed in this documentation/asset setup commit.

## Previous farm improvements
- Added aerial farm photography as the ground surface with a procedural fallback.
- Added Poly Haven CC0 facade textures and gabled roofs.
- Improved the farmer's clothing and hat, and added detail to the tractor.
- Added meadow vegetation, stones, crop furrows and fence rails.

## 2026-12-30 — Lighting and sky round
- Added a locally stored 768 × 384 generated cloud panorama at `assets/hdri/sky-clouds.webp`.
- The panorama now supplies the visible sky and a lightweight LDR environment map for reflections and PBR material response.
- Added an accelerated eight-minute day/night cycle that moves the sun and adjusts sunlight, hemisphere fill, ambient fill, sky brightness and fog color.
- Preserved ACES tone mapping, sRGB output, existing shadow setup, capped pixel ratio and all gameplay systems.
- A true HDR radiance map is not included in this round because external asset downloads were unavailable in the build environment; the generated panorama is explicitly documented as LDR.
