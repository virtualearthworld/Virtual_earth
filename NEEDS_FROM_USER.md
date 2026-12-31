# Assets Needed From User

The build environment could not retrieve the Poly Haven binary download directly. The game currently uses the locally committed generated WebP panorama as an LDR sky/environment map. To replace it with a true HDR radiance map, please download this one file and upload it to the repository at the target path below:

| File to download | Direct download | License | Target path |
|---|---|---|---|
| `kloppenheim_06_puresky_1k.hdr` (about 1.17 MB) | https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloppenheim_06_puresky_1k.hdr | CC0 — https://polyhaven.com/a/kloppenheim_06_puresky | `assets/hdri/kloppenheim_06_puresky_1k.hdr` |

No other user-provided files are needed for this lighting round. The generated sky panorama is already committed and remains the fallback.
