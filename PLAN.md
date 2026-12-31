# Virtual Earth Farm — Visual Realism Plan

## Current implementation
The Farm Worker experience remains a single-page Three.js game in `farmer-rpg-3d.html`. Existing movement, camera/map zoom, waypoints, shed and farmhouse interiors, harvesting, orders, delivery, shared character resources, daily progress, wallet rewards and localStorage keys are preserved.

## Visual work completed
1. **Lighting and sky:** locally stored generated cloud panorama; visible sky and LDR image-based environment reflections; accelerated eight-minute day/night cycle with moving sun, changing sunlight, hemisphere/ambient fill, sky brightness and fog. ACES tone mapping, sRGB output, soft shadows and capped pixel ratio remain.
2. **Terrain and roads:** local tiling meadow, tilled-soil and dirt/gravel road texture maps; road shoulders, compacted wheel tracks, gravel edge detail and local farmyard access paths. Removed the previous remote Pexels ground-photo and Poly Haven facade-image dependencies from the scene.
3. **Crops and field:** retained the existing interactive wheat plants, wind sway, field furrows, fence and harvest logic; field soil now uses a local tiling texture.
4. **Buildings and sheds:** retained all existing interactive building anchors and interiors; added foundation courses, corner boards, porch/trim details and local weathered-wood texture maps.
5. **Vehicles and props:** retained the detailed tractor; added mirrors, steps, rear linkage, drawbar and a small utility trailer. Existing hay, barrels, crates, silo, windmill, trees and field dressing remain.
6. **Performance pass:** capped device pixel ratio more conservatively on touch devices while preserving the desktop cap; repeated surface maps are locally stored and mipmapped.

## Honest limitations / future optional work
- The sky panorama is an LDR image, not a true HDR radiance map.
- The local SVG materials are generated base-color texture maps. They are not a complete physically based texture set with authored normal, roughness and ambient-occlusion maps.
- Buildings, farmer, tractor and trailer are still procedural Three.js models, not imported glTF/GLB assets.
- Crop plants are still separate interactive meshes; a full instancing/growth-stage system and quality selector have not been introduced because those changes need a dedicated gameplay/performance test.
- Three.js itself still loads from the jsDelivr CDN with an unpkg fallback. The scene's image/material assets no longer depend on remote image hotlinks.

## Safety rules for future edits
- Do not remove or reset game logic or localStorage keys.
- Keep all game asset files in `/assets`; record their source and license in `ASSET_CREDITS.md`.
- Keep textures optimized for mobile and below approximately 2 MB each.
- Validate source syntax and critical gameplay hooks after code changes. A live browser/device test is still required for visual/runtime confirmation; static source checks are not a substitute.
