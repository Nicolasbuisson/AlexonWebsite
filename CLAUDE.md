# CLAUDE.md

## Converting media in the S3 bucket

Media lives in the `alexonmedia` S3 bucket and is served through CloudFront
(`https://d128kbp85lo7cj.cloudfront.net/...`). Raw uploads (`.mp4`, `.jpg`,
`.jpeg`, `.png`) are converted with [scripts/convert-media.mjs](scripts/convert-media.mjs),
which writes `.webm` / `.webp` next to the originals.

Always run with `--mode web`. The CRF depends on the folder:

```
npm run convert-media -- <folder> --mode web --video-crf 40 --skip-larger   # productions/
npm run convert-media -- reels --mode web --video-crf 32 --skip-larger      # reels/ and # shortform/
```

- The script defaults to `--mode lossless`. Do not use it: re-encoding an
  already-lossy MP4 or JPEG losslessly makes the output bigger, not smaller.
- `web` mode encodes JPEG as lossy WebP (quality 82). PNG stays lossless by
  default, which is right for client logos.
- For photos saved as PNG (e.g. `homeAnimationImages/`), add `--lossy-png`.
  Without it the WebP comes out about 6x bigger (810 KB vs 124 KB for
  `DJI-mobile.png`). Don't convert to JPG first, because the second lossy pass
  costs quality for almost no size gain.
- CRF 40 suits the short, muted grid-preview loops in `productions/`. It is too
  aggressive for `reels/` (the parallax gallery): there CRF 40 scored VMAF 85–92
  against the source, visibly soft on fast, detailed clips. CRF 32 scores 92–95
  for about 1.8x the size, still about 3x smaller than the MP4s.
- Audio is dropped by default, so pass `--keep-audio` if a video needs sound.
- Avoid spaces in filenames. Rename the source in S3 before converting, so the
  CloudFront URL needs no `%20`.
- `--skip-larger` stops an output that's bigger than its source from being uploaded.

Workflow:

1. Dry run first (`--dry-run`) to check that only the expected files are picked up.
2. Run the conversion. Leave the originals in place until the user confirms.
   Then remove them with `npm run convert-media -- <folder> --delete-originals`,
   which deletes sources that already have a converted file and re-encodes nothing.
3. Pass `--invalidate` whenever an output reuses a URL CloudFront has served
   before: overwriting with `--force`, or a source deleted and re-uploaded
   under the same name. A new filename means a new cache key, so no
   invalidation is needed.

Folder conventions:

- `clientLogos/<Name>.webp`
- `productions/<project>/preview.webm`, the grid video preview (`gridVideoPreview`)
- `productions/<project>/stills/<n>.webp`

These URLs are referenced from [src/resources/projects.json](src/resources/projects.json).
