# Virtual Earth Farm — Visual Realism Plan

## Current state
- The Farm Worker experience is a single-page Three.js scene in `farmer-rpg-3d.html`.
- It already uses ACES filmic tone mapping, sRGB output, soft shadows, fog, procedural ground materials, a Pexels aerial ground image, Poly Haven facade textures, hand-built buildings, a detailed procedural farmer and tractor, wheat plants, trees, fences and farm props.
- Existing gameplay includes the movement controls, camera and map zoom, waypoints, shed and farmhouse interiors, harvesting, orders, delivery, shared character resources, daily progress and wallet rewards.
- The scene currently uses a fixed daytime sky and fixed sun. There is no project-level asset folder, graphics-quality selector, or documented visual test pipeline.

## Approach — small, reversible rounds
1. **Lighting and sky (completed):** added a locally stored, generated panoramic sky texture; wired it as the visible sky and an LDR image-based environment map; added an accelerated day/night cycle that moves the sun and updates sky brightness, ambient fill and fog. ACES, sRGB, shadows and capped pixel ratio remain in place. A true HDRI is deferred until an asset download is available.
2. **Terrain and roads:** replace the single uniform ground treatment with locally stored tiling PBR texture sets where available; blend edges and add road wear, ruts and markings.
3. **Crops:** improve crop density and variation, use instancing for repeated plants, and introduce persisted or time-based growth stages without changing harvest/order rules.
4. **Buildings and sheds:** add licensed, locally stored glTF assets where suitable; retain current interactable building anchors and interiors.
5. **Vehicles and props:** add optimized local models and LODs while preserving interaction and collision assumptions.
6. **Polish and performance:** quality presets, loading progress, mobile tuning, credits and final regression checks.

## Asset and delivery rules
- Use only game-compatible free assets from the approved sources in the project brief, with license and source recorded in `ASSET_CREDITS.md`.
- Store runtime assets in `/assets`; do not hotlink asset files.
- Keep each texture under approximately 2 MB and prefer WebP/KTX2 where appropriate.
- Do not remove or reset game logic or localStorage keys.
- Validate source syntax and critical gameplay hooks after each code round. A live browser/device test is still required for visual and runtime confirmation when no browser session is available.
