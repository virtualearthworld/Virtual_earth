# Changelog

## 2026-12-30 — Farm visual realism pass
- Added a generated local cloud panorama at `assets/hdri/sky-clouds.webp` and wired it as the visible sky and a lightweight LDR environment map.
- Added an accelerated eight-minute day/night cycle with moving sun and changing ambient fill, sky brightness and fog.
- Added local generated tiling textures for meadow grass, tilled soil, dirt/gravel roads and weathered timber.
- Removed the previous remote aerial ground-photo and remote facade-texture loading paths from the farm scene; local texture maps are used instead.
- Added road shoulders, compacted wheel tracks, gravel edge detail and access paths to the farm buildings.
- Added building foundation courses, corner boards and additional porch/trim details.
- Added tractor mirrors, steps, rear linkage and a small utility trailer.
- Reduced the device-pixel-ratio cap on touch devices to improve mobile rendering headroom.
- Preserved existing player movement, camera/map controls, interior interactions, harvesting, delivery, shared resources, rewards and save keys.
- Static source inspection completed. A live browser/device test and hosted Pages refresh were not available in this work session.

## Earlier farm improvements
- Added aerial farm photography as the ground surface with a procedural fallback.
- Added Poly Haven facade textures and gabled roofs.
- Improved the farmer's clothing and hat, and added detail to the tractor.
- Added meadow vegetation, stones, crop furrows and fence rails.
