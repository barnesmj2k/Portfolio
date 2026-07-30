/**
 * Shared photo/video processing used by both scripts/sync-media.mjs
 * (batch pass over Art/collections/) and vite-plugins/media-upload.mjs
 * (single-file processing for the drag-and-drop dev upload endpoint).
 */
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'

export const PHOTO_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.bmp', '.heic'])
export const VIDEO_EXT = new Set(['.mp4', '.mov', '.m4v', '.webm', '.avi', '.mkv'])

export const MAX_EDGE = 1600
export const MAX_WIDTH = 1440
export const QUALITY = 82

// Keep in sync with sanitizeStem() in src/media.ts — same rule, two
// languages (that runs in the browser bundle, this runs in Node), so
// it can't easily share one module.
export function sanitizeStem(filename) {
  const stem = filename.replace(/\.[^./]+$/, '')
  return stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export async function processPhoto(src, dest) {
  const image = sharp(src).rotate() // auto-orient from EXIF before measuring
  const meta = await image.metadata()
  const longEdge = Math.max(meta.width ?? 0, meta.height ?? 0)
  const resized =
    longEdge > MAX_EDGE
      ? image.resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      : image
  await resized.jpeg({ quality: QUALITY, mozjpeg: true }).toFile(dest)
}

export function processVideo(src, dest) {
  const scaleFilter = `scale='if(gt(iw,${MAX_WIDTH}),${MAX_WIDTH},iw)':-2`
  execFileSync(
    'ffmpeg',
    [
      '-y', '-v', 'error',
      '-i', src,
      '-vf', scaleFilter,
      '-c:v', 'libx264', '-crf', '23', '-preset', 'slow',
      '-pix_fmt', 'yuv420p',
      '-an', // collection videos autoplay muted — no audio track needed
      '-movflags', '+faststart',
      dest,
    ],
    { stdio: 'inherit' },
  )
}
