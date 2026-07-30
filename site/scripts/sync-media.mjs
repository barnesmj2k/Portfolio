#!/usr/bin/env node
/**
 * Auto-resizes/compresses raw photos and videos from ../Art/collections/
 * into public/media/collections/, so media.ts can just reference an
 * original filename and never touch a processed file directly. Runs
 * automatically via the predev/prebuild npm scripts — you shouldn't
 * need to invoke this by hand. (The drag-and-drop upload in the dev
 * server handles single new files immediately; this script is the
 * batch/catch-up pass for anything added outside that flow.)
 *
 * Only (re)processes files that are new or newer than their existing
 * output, so repeated runs (every `npm run dev`) are fast.
 *
 * Skips entirely if ../Art/collections doesn't exist — that's expected
 * in CI, where Art/ is gitignored and never pushed; the already-built
 * files already committed under public/media/ are what gets deployed
 * there. Locally, that means: after adding new raw media, run `npm run
 * dev` or `npm run build` once to generate the processed files, then
 * `git add`/commit them under site/public/media/ same as any other
 * source change — this script does NOT commit anything for you.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PHOTO_EXT, VIDEO_EXT, sanitizeStem, processPhoto, processVideo } from './media-processing.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SITE_DIR = path.resolve(__dirname, '..')
const RAW_ROOT = path.resolve(SITE_DIR, '..', 'Art', 'collections')
const OUT_ROOT = path.resolve(SITE_DIR, 'public', 'media', 'collections')

function walk(dir) {
  let out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out = out.concat(walk(full))
    else out.push(full)
  }
  return out
}

async function main() {
  if (!fs.existsSync(RAW_ROOT)) {
    console.log('[sync-media] No Art/collections folder found — skipping (expected in CI).')
    return
  }

  let processed = 0
  for (const src of walk(RAW_ROOT)) {
    const ext = path.extname(src).toLowerCase()
    const isPhoto = PHOTO_EXT.has(ext)
    const isVideo = VIDEO_EXT.has(ext)
    if (!isPhoto && !isVideo) continue

    const rel = path.relative(RAW_ROOT, src)
    const collection = rel.split(path.sep)[0]
    const stem = sanitizeStem(path.basename(src))
    const outExt = isVideo ? '.mp4' : '.jpg'
    const destDir = path.join(OUT_ROOT, collection)
    const dest = path.join(destDir, stem + outExt)

    const srcTime = fs.statSync(src).mtimeMs
    const destTime = fs.existsSync(dest) ? fs.statSync(dest).mtimeMs : 0
    if (destTime >= srcTime) continue

    fs.mkdirSync(destDir, { recursive: true })
    console.log(`[sync-media] ${rel} -> ${path.relative(SITE_DIR, dest)}`)
    if (isVideo) processVideo(src, dest)
    else await processPhoto(src, dest)
    processed++
  }

  console.log(
    processed > 0 ? `[sync-media] Processed ${processed} file(s).` : '[sync-media] All media up to date.',
  )
}

main().catch((err) => {
  console.error('[sync-media] Failed:', err)
  process.exit(1)
})
