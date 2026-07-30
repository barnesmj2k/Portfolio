/**
 * Dev-only Vite plugin: adds the endpoints the frontend drag-and-drop
 * UI calls (see DropTarget/EditableTitle/NewCollectionForm/
 * useHeroResize in Collections.tsx), all editing src/media.ts and/or
 * the actual media files on disk.
 *
 * POST /__dev/add-media — given a dropped file + collection title +
 * whether it's the hero item:
 *   1. Looks up that collection's `folder` in src/media.ts (by title).
 *   2. Saves the raw file to Art/collections/<folder>/<original name>.
 *   3. Resizes/compresses it into public/media/collections/<folder>/.
 *   4. Edits src/media.ts to add the new { file, hero? } entry
 *      (demoting any existing hero item in that collection first).
 *
 * POST /__dev/delete-media — given a collection title + a file name:
 *   1. Removes that { file, ... } entry from media.ts.
 *   2. Deletes both the raw file and its processed copy from disk.
 *
 * POST /__dev/set-hero-media — given a collection title + a file name
 * already in that collection, marks it hero: true and demotes
 * whatever was hero before. No files touched, just media.ts.
 *
 * POST /__dev/set-collection-height — given a collection title + a
 * pixel height, writes/updates that collection's `gridHeight` in
 * media.ts. No files touched. Unlike the others above, this is a
 * layout value that's meant to affect the deployed site too, not a
 * dev-only convenience — only the drag interaction is dev-only.
 *
 * POST /__dev/create-collection — given a title, adds a new
 * { title, folder, media: [] } entry to `collections` (folder is
 * auto-slugified from the title) and creates the matching empty
 * Art/collections/<folder>/ directory.
 *
 * POST /__dev/rename-collection — given an old + new title, renames
 * just the display title. The folder (and so every file on disk)
 * stays put — only the label shown on the page changes.
 *
 * `apply: 'serve'` means this plugin only runs under `vite dev` —
 * never during `vite build`, so none of these endpoints exist on the
 * deployed site at all.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Busboy from 'busboy'
import { Project, SyntaxKind, QuoteKind } from 'ts-morph'
import { PHOTO_EXT, VIDEO_EXT, sanitizeStem, processPhoto, processVideo } from '../scripts/media-processing.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SITE_DIR = path.resolve(__dirname, '..')
const ART_ROOT = path.resolve(SITE_DIR, '..', 'Art', 'collections')
const OUT_ROOT = path.resolve(SITE_DIR, 'public', 'media', 'collections')
const MEDIA_TS = path.resolve(SITE_DIR, 'src', 'media.ts')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Windows Defender (or similar real-time AV/indexing) can grab a brief
 * exclusive lock on a file right as it's created, so an immediate write
 * or read of that same path can fail with a transient, generically-
 * reported error. Retry a few times with backoff before giving up.
 */
async function withRetry(fn, { attempts = 5, baseDelayMs = 150 } = {}) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (attempt === attempts) throw err
      console.warn(`[media-upload] transient error (attempt ${attempt}/${attempts}), retrying: ${err.code || err.message}`)
      await sleep(baseDelayMs * attempt)
    }
  }
}

function readUpload(req) {
  return new Promise((resolve, reject) => {
    const bb = Busboy({ headers: req.headers })
    let collectionTitle = ''
    let hero = false
    let fileBuffer = null
    let originalName = ''
    let fileError = null

    bb.on('field', (name, val) => {
      if (name === 'collectionTitle') collectionTitle = val
      if (name === 'hero') hero = val === 'true'
    })
    bb.on('file', (_name, stream, info) => {
      originalName = info.filename
      const chunks = []
      stream.on('data', (d) => chunks.push(d))
      stream.on('limit', () => {
        fileError = new Error('File too large')
      })
      stream.on('end', () => {
        fileBuffer = Buffer.concat(chunks)
      })
    })
    bb.on('error', reject)
    bb.on('finish', () => {
      if (fileError) reject(fileError)
      else resolve({ collectionTitle, hero, fileBuffer, originalName })
    })
    req.pipe(bb)
  })
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => {
      data += chunk
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

/** Single-quoted, escaped string literal text, matching the file's quote style. */
function singleQuoteLiteral(str) {
  return `'${str.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

/** URL/filesystem-safe folder slug derived from a display title. */
function slugifyFolder(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function getCollectionsArray(sourceFile) {
  const decl = sourceFile.getVariableDeclarationOrThrow('collections')
  return decl.getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression)
}

function findCollectionObject(sourceFile, title) {
  return getCollectionsArray(sourceFile).getElements().find((el) => {
    const obj = el.asKind(SyntaxKind.ObjectLiteralExpression)
    if (!obj) return false
    const titleProp = obj.getProperty('title')
    const init = titleProp && titleProp.getInitializerIfKind(SyntaxKind.StringLiteral)
    return init && init.getLiteralValue() === title
  })
}

/** All { title, folder } pairs currently in media.ts, for uniqueness checks. */
function listCollectionsMeta(sourceFile) {
  return getCollectionsArray(sourceFile)
    .getElements()
    .map((el) => el.asKind(SyntaxKind.ObjectLiteralExpression))
    .filter(Boolean)
    .map((obj) => {
      const titleProp = obj.getProperty('title')
      const folderProp = obj.getProperty('folder')
      const title = titleProp?.getInitializerIfKind(SyntaxKind.StringLiteral)?.getLiteralValue()
      const folder = folderProp?.getInitializerIfKind(SyntaxKind.StringLiteral)?.getLiteralValue()
      return { title, folder }
    })
}

/** Find a collection by title and return its { folder, mediaArray }. */
function findCollection(sourceFile, title) {
  const collectionObj = findCollectionObject(sourceFile, title)
  if (!collectionObj) return null

  const folderProp = collectionObj.getPropertyOrThrow('folder')
  const folder = folderProp.getInitializerIfKindOrThrow(SyntaxKind.StringLiteral).getLiteralValue()
  const mediaArray = collectionObj.getPropertyOrThrow('media').getInitializerIfKindOrThrow(SyntaxKind.ArrayLiteralExpression)
  return { folder, mediaArray }
}

function openMediaTs() {
  const project = new Project({ manipulationSettings: { quoteKind: QuoteKind.Single } })
  return project.addSourceFileAtPath(MEDIA_TS)
}

async function handleUpload(req, res) {
  try {
    const { collectionTitle, hero, fileBuffer, originalName } = await readUpload(req)
    if (!fileBuffer || !collectionTitle || !originalName) {
      res.statusCode = 400
      res.end('Missing file or collection title')
      return
    }

    const ext = path.extname(originalName).toLowerCase()
    const isVideo = VIDEO_EXT.has(ext)
    const isPhoto = PHOTO_EXT.has(ext)
    if (!isVideo && !isPhoto) {
      res.statusCode = 400
      res.end(`Unsupported file type: ${ext || '(none)'}`)
      return
    }

    const sourceFile = openMediaTs()
    const found = findCollection(sourceFile, collectionTitle)
    if (!found) {
      res.statusCode = 404
      res.end(`No collection titled "${collectionTitle}" found in media.ts`)
      return
    }
    const { folder, mediaArray } = found

    // 1. save the raw file, exactly as dropped
    const rawDir = path.join(ART_ROOT, folder)
    fs.mkdirSync(rawDir, { recursive: true })
    const rawPath = path.join(rawDir, originalName)
    await withRetry(() => fs.writeFileSync(rawPath, fileBuffer))

    // 2. process it into public/media/
    const stem = sanitizeStem(originalName)
    const outExt = isVideo ? '.mp4' : '.jpg'
    const outDir = path.join(OUT_ROOT, folder)
    fs.mkdirSync(outDir, { recursive: true })
    const outPath = path.join(outDir, stem + outExt)
    await withRetry(() => (isVideo ? processVideo(rawPath, outPath) : processPhoto(rawPath, outPath)))

    // 3. update media.ts: demote any existing hero, then add the new entry
    if (hero) {
      for (const item of mediaArray.getElements()) {
        const heroProp = item.getProperty?.('hero')
        if (heroProp) heroProp.remove()
      }
    }
    const fileLiteral = singleQuoteLiteral(originalName)
    mediaArray.addElement(hero ? `{ file: ${fileLiteral}, hero: true }` : `{ file: ${fileLiteral} }`)
    sourceFile.saveSync()

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true, folder, stem }))
  } catch (err) {
    console.error('[media-upload]', err)
    res.statusCode = 500
    res.end(String((err && err.message) || err))
  }
}

async function handleDelete(req, res) {
  try {
    const { collectionTitle, file } = await readJsonBody(req)
    if (!collectionTitle || !file) {
      res.statusCode = 400
      res.end('Missing collectionTitle or file')
      return
    }

    const sourceFile = openMediaTs()
    const found = findCollection(sourceFile, collectionTitle)
    if (!found) {
      res.statusCode = 404
      res.end(`No collection titled "${collectionTitle}" found in media.ts`)
      return
    }
    const { folder, mediaArray } = found

    const elements = mediaArray.getElements()
    const targetIndex = elements.findIndex((el) => {
      const fileProp = el.getProperty?.('file')
      const init = fileProp && fileProp.getInitializerIfKind(SyntaxKind.StringLiteral)
      return init && init.getLiteralValue() === file
    })
    if (targetIndex === -1) {
      res.statusCode = 404
      res.end(`No media item "${file}" found in "${collectionTitle}"`)
      return
    }

    // 1. remove the entry from media.ts
    mediaArray.removeElement(targetIndex)
    sourceFile.saveSync()

    // 2. delete the raw file and its processed copy
    const ext = path.extname(file).toLowerCase()
    const outExt = VIDEO_EXT.has(ext) ? '.mp4' : '.jpg'
    const rawPath = path.join(ART_ROOT, folder, file)
    const outPath = path.join(OUT_ROOT, folder, sanitizeStem(file) + outExt)
    for (const p of [rawPath, outPath]) {
      try {
        await withRetry(() => {
          if (!fs.existsSync(p)) return // already gone — not a transient lock, don't retry
          fs.unlinkSync(p)
        })
      } catch (err) {
        console.warn(`[media-upload] could not delete ${p}:`, err.code || err.message)
      }
    }

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true }))
  } catch (err) {
    console.error('[media-upload] delete failed', err)
    res.statusCode = 500
    res.end(String((err && err.message) || err))
  }
}

async function handleSetHero(req, res) {
  try {
    const { collectionTitle, file } = await readJsonBody(req)
    if (!collectionTitle || !file) {
      res.statusCode = 400
      res.end('Missing collectionTitle or file')
      return
    }

    const sourceFile = openMediaTs()
    const found = findCollection(sourceFile, collectionTitle)
    if (!found) {
      res.statusCode = 404
      res.end(`No collection titled "${collectionTitle}" found in media.ts`)
      return
    }
    const { mediaArray } = found

    const objects = mediaArray.getElements().map((el) => el.asKind(SyntaxKind.ObjectLiteralExpression))
    const targetObj = objects.find((el) => {
      if (!el) return false
      const fileProp = el.getProperty('file')
      const init = fileProp && fileProp.getInitializerIfKind(SyntaxKind.StringLiteral)
      return init && init.getLiteralValue() === file
    })
    if (!targetObj) {
      res.statusCode = 404
      res.end(`No media item "${file}" found in "${collectionTitle}"`)
      return
    }

    // demote whatever was hero
    for (const obj of objects) {
      const heroProp = obj && obj.getProperty('hero')
      if (heroProp) heroProp.remove()
    }

    // Rebuild the target as a single-line object literal rather than using
    // addPropertyAssignment, which reformats it across multiple lines and
    // breaks from the rest of the file's compact single-line style.
    const fileText = targetObj.getPropertyOrThrow('file').getInitializerOrThrow().getText()
    const startProp = targetObj.getProperty('start')
    const endProp = targetObj.getProperty('end')
    const parts = [`file: ${fileText}`]
    if (startProp) parts.push(`start: ${startProp.getInitializerOrThrow().getText()}`)
    if (endProp) parts.push(`end: ${endProp.getInitializerOrThrow().getText()}`)
    parts.push('hero: true')
    targetObj.replaceWithText(`{ ${parts.join(', ')} }`)

    sourceFile.saveSync()

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true }))
  } catch (err) {
    console.error('[media-upload] set-hero failed', err)
    res.statusCode = 500
    res.end(String((err && err.message) || err))
  }
}

async function handleSetCollectionHeight(req, res) {
  try {
    const { collectionTitle, height } = await readJsonBody(req)
    const numericHeight = Number(height)
    if (!collectionTitle || !Number.isFinite(numericHeight)) {
      res.statusCode = 400
      res.end('Missing collectionTitle or invalid height')
      return
    }
    const clamped = Math.max(160, Math.round(numericHeight))

    const sourceFile = openMediaTs()
    const collectionObj = findCollectionObject(sourceFile, collectionTitle)
    if (!collectionObj) {
      res.statusCode = 404
      res.end(`No collection titled "${collectionTitle}" found in media.ts`)
      return
    }

    const existingHeightProp = collectionObj.getProperty('gridHeight')
    if (existingHeightProp) {
      // Updating a value in place stays clean single-line — no reformatting risk.
      existingHeightProp.setInitializer(String(clamped))
    } else {
      // Adding a brand new property via addPropertyAssignment reformats the
      // whole object unpredictably (same issue fixed in handleSetHero above),
      // so rebuild the object as text instead, preserving the (possibly
      // large, multi-line) `media` array's text completely untouched.
      const titleText = collectionObj.getPropertyOrThrow('title').getText()
      const folderText = collectionObj.getPropertyOrThrow('folder').getText()
      const mediaText = collectionObj.getPropertyOrThrow('media').getText()
      collectionObj.replaceWithText(
        `{\n    ${titleText},\n    ${folderText},\n    gridHeight: ${clamped},\n    ${mediaText},\n  }`,
      )
    }
    sourceFile.saveSync()

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true, height: clamped }))
  } catch (err) {
    console.error('[media-upload] set-collection-height failed', err)
    res.statusCode = 500
    res.end(String((err && err.message) || err))
  }
}

async function handleCreateCollection(req, res) {
  try {
    const { title } = await readJsonBody(req)
    const trimmedTitle = (title || '').trim()
    if (!trimmedTitle) {
      res.statusCode = 400
      res.end('Missing title')
      return
    }

    const folder = slugifyFolder(trimmedTitle)
    if (!folder) {
      res.statusCode = 400
      res.end('Title must contain at least one letter or number')
      return
    }

    const sourceFile = openMediaTs()
    const existing = listCollectionsMeta(sourceFile)
    if (existing.some((c) => c.title === trimmedTitle)) {
      res.statusCode = 409
      res.end(`A collection titled "${trimmedTitle}" already exists`)
      return
    }
    if (existing.some((c) => c.folder === folder)) {
      res.statusCode = 409
      res.end(`That title maps to the folder "${folder}", which is already used by another collection — pick a more distinct title`)
      return
    }

    const collectionsArray = getCollectionsArray(sourceFile)
    collectionsArray.addElement(
      `{ title: ${singleQuoteLiteral(trimmedTitle)}, folder: ${singleQuoteLiteral(folder)}, media: [] }`,
    )
    sourceFile.saveSync()

    fs.mkdirSync(path.join(ART_ROOT, folder), { recursive: true })

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true, title: trimmedTitle, folder }))
  } catch (err) {
    console.error('[media-upload] create-collection failed', err)
    res.statusCode = 500
    res.end(String((err && err.message) || err))
  }
}

async function handleRenameCollection(req, res) {
  try {
    const { oldTitle, newTitle } = await readJsonBody(req)
    const trimmedNew = (newTitle || '').trim()
    if (!oldTitle || !trimmedNew) {
      res.statusCode = 400
      res.end('Missing oldTitle or newTitle')
      return
    }

    const sourceFile = openMediaTs()
    const collectionObj = findCollectionObject(sourceFile, oldTitle)
    if (!collectionObj) {
      res.statusCode = 404
      res.end(`No collection titled "${oldTitle}" found in media.ts`)
      return
    }

    if (trimmedNew !== oldTitle) {
      const collides = listCollectionsMeta(sourceFile).some((c) => c.title === trimmedNew)
      if (collides) {
        res.statusCode = 409
        res.end(`A collection titled "${trimmedNew}" already exists`)
        return
      }
    }

    collectionObj.getPropertyOrThrow('title').setInitializer(singleQuoteLiteral(trimmedNew))
    sourceFile.saveSync()

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ ok: true }))
  } catch (err) {
    console.error('[media-upload] rename-collection failed', err)
    res.statusCode = 500
    res.end(String((err && err.message) || err))
  }
}

export default function mediaUploadPlugin() {
  // Serializes every mutation one at a time. Without this, two near-
  // simultaneous requests would each load media.ts independently and
  // the second save could silently clobber the first's change — a
  // single-user local dev tool has no need for real concurrency here,
  // so just queue them all through one line.
  let queue = Promise.resolve()

  const route = (server, urlPath, handler) => {
    server.middlewares.use(urlPath, (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405
        res.end('Method not allowed')
        return
      }
      queue = queue.then(() => handler(req, res)).catch((err) => console.error(`[media-upload] queue error on ${urlPath}`, err))
    })
  }

  return {
    name: 'media-upload',
    apply: 'serve',
    configureServer(server) {
      route(server, '/__dev/add-media', handleUpload)
      route(server, '/__dev/delete-media', handleDelete)
      route(server, '/__dev/set-hero-media', handleSetHero)
      route(server, '/__dev/set-collection-height', handleSetCollectionHeight)
      route(server, '/__dev/create-collection', handleCreateCollection)
      route(server, '/__dev/rename-collection', handleRenameCollection)
    },
  }
}
