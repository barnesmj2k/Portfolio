const M = `${import.meta.env.BASE_URL}media`

const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.webm', '.m4v']

/** Photo vs. video is auto-detected from the file extension — see collections below. */
export function isVideoSrc(src: string): boolean {
  return VIDEO_EXTENSIONS.some((ext) => src.toLowerCase().endsWith(ext))
}

// Keep in sync with sanitizeStem() in scripts/media-processing.mjs —
// same rule, two languages (this runs in the browser bundle, that
// runs in Node), so it can't easily share one module.
function sanitizeStem(filename: string): string {
  const stem = filename.replace(/\.[^./]+$/, '')
  return stem
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/**
 * Computes the served URL for a collection item from its folder +
 * original filename. Used internally by Collections.tsx — you won't
 * normally call this yourself, see the comment above `collections`.
 */
export function mediaSrc(folder: string, originalFilename: string): string {
  const ext = originalFilename.slice(originalFilename.lastIndexOf('.')).toLowerCase()
  const outExt = VIDEO_EXTENSIONS.includes(ext) ? '.mp4' : '.jpg'
  return `${M}/collections/${folder}/${sanitizeStem(originalFilename)}${outExt}`
}

export type CollectionMedia = {
  /** Original filename, exactly as it sits in Art/collections/<folder>/. */
  file: string
  /** Marks the large featured cell in the collection's mosaic grid. */
  hero?: boolean
  /** Video only, in seconds. Loop just this window instead of the whole clip. */
  start?: number
  end?: number
}

export type Collection = {
  title: string
  /** Matches both Art/collections/<folder>/ and public/media/collections/<folder>/. */
  folder: string
  /** Height in pixels of the whole media block. Set by dragging the hero's bottom edge; omit to size automatically. */
  gridHeight?: number
  media: CollectionMedia[]
}

/**
 * ════════════════════════════════════════════════════════════════
 *  COLLECTIONS (combined photo + video gallery on the art side)
 * ════════════════════════════════════════════════════════════════
 *
 * EASIEST WAY TO ADD/REMOVE MEDIA: drag a photo or video straight onto
 * a square in a collection on the site while running the dev server
 * (`dev.bat` / `npm run dev`) to add it; hover a filled square and
 * click the ✕ in its corner to remove it. Both resize/delete the
 * actual files and update this file for you automatically — nothing
 * below to edit by hand. Dev-only, on purpose: neither the upload nor
 * the delete endpoint exists on the deployed GitHub Pages site — it's
 * static hosting, so there's nothing there to receive a file or edit
 * source code. Visitors to the live site can never add or remove
 * anything.
 *
 * RESIZING A COLLECTION: drag the bottom edge of the hero image/video
 * up or down (same dev-only setup as above) to grow or shrink the
 * whole block — handy when a portrait video or photo makes the
 * default size look wrong. This writes `gridHeight` below. Unlike the
 * add/remove tools, this IS a layout decision, so it carries through
 * to the deployed site rather than being dev-only in its effect —
 * only the drag interaction itself requires the dev server.
 *
 * ADDING MEDIA BY HAND INSTEAD
 * -----------------------------
 * 1. Drop the raw photo/video file in
 *    Art/collections/<folder>/<original filename>
 *    (that folder is a sibling of site/, at the repo root — not
 *    inside site/public/. It's gitignored: raw files stay local and
 *    are never committed or deployed.)
 * 2. Add an entry to that collection's `media` array here:
 *
 *      { file: 'IMG_0001.jpg' }
 *        → a photo — use the exact original filename.
 *
 *      { file: 'hike.mp4' }
 *        → a video. Autoplays muted and loops the whole clip.
 *
 *      { file: 'hike.mp4', start: 4, end: 12 }
 *        → same video, but only loops the 4s–12s window instead of
 *          the whole file. Handy for trimming a longer raw clip
 *          without re-exporting it. Both optional, video-only.
 *
 *      { file: 'hero-shot.jpg', hero: true }
 *        → marks the large featured cell in the mosaic. Exactly one
 *          item per collection should have `hero: true`; if none do,
 *          the first item in the array is used automatically.
 *
 * 3. Run `npm run dev` (or `npm run build`) — the resize/compression
 *    happens automatically before the app starts, so the file just
 *    works. Nothing to run by hand.
 * 4. Once you're happy with it, `git add`/commit the new file(s)
 *    under site/public/media/collections/ along with your code
 *    changes — that step doesn't happen for you, and the deployed
 *    site only ever serves what's committed there (CI has no access
 *    to your local Art/ folder).
 *
 * You do NOT need to say whether something is a photo or a video —
 * that's detected from the original file's extension automatically.
 *
 * ADDING A NEW COLLECTION
 * ------------------------
 * Add a new `{ title, folder, media }` entry to the array below.
 * Backgrounds alternate white/black automatically based on position
 * (1st, 3rd, 5th... = white; 2nd, 4th... = black) — don't set a
 * color yourself.
 *
 * ADDING A WHOLE NEW TOP-LEVEL SECTION (beyond Collections/Design/
 * Pixel) — see the comment above the NAV array in ArtPage.tsx.
 */
export const collections: Collection[] = [
  {
    title: 'Mouth of the Holler',
    folder: 'holler',
    media: [
      { file: 'stikes holler.mov', hero: true },
      { file: 'Foggy Appalachia - 003.png' },
      { file: 'Foggy Appalachia - 010.png' },
      { file: 'Foggy Appalachia - 011.png' },
      { file: 'Whitetop with Alexa - 001.jpg' },
    ],
  },
  {
    title: 'Hunting Hounds',
    folder: 'ghost-hunting',
    media: [
      { file: 'Demon Dog.mov', hero: true },
      { file: 'P1035317.jpg' },
      { file: 'P1035338.jpg' },
      { file: 'P1035362.jpg' },
        { file: 'P1035371.jpg' },
        { file: 'P1035328.jpg' },
        { file: 'P1035364.jpg' }
    ],
  },
  {
    title: 'Bugs',
    folder: 'bugs',
    media: [{ file: 'Bugs.mov', hero: true }],
  },
  {
      title: 'Tour',
      folder: 'tour',
      gridHeight: 847,
      media: [{ file: 'evanPlayingBehindhisHead.mp4', hero: true }, { file: 'P1008174.jpg' }, { file: 'P1008023.jpg' }, { file: 'P1300470.jpg' }, { file: 'P1290599.jpg' }],
    },
  {
    title: 'Wedding',
    folder: 'wedding',
    media: [
      { file: 'Marie and Roland Vow Renewal - 0077.jpg' },
      { file: 'Marie and Roland Vow Renewal - 0144.jpg' },
      { file: 'Marie and Roland Vow Renewal - 0182.jpg' },
      { file: 'Marie and Roland Vow Renewal - 0377.jpg' },
        { file: 'wedding.mov', hero: true }
    ],
  },
    {
        title: 'Test Collection',
        folder: 'test-collection',
        media: [],
      }
]

export const designs = [
  { src: `${M}/design/design01.jpg`, title: 'CREATE WHATEVER YOU WANT' },
  { src: `${M}/design/the_ages.jpg`, title: 'THE AGES' },
  { src: `${M}/design/kjcovers.jpg`, title: 'KJ COVERS' },
  { src: `${M}/design/tracklist.jpg`, title: 'TRACKLIST' },
  { src: `${M}/design/wantedtomovecover8.jpg`, title: 'WANTED TO MOVE' },
  { src: `${M}/design/foicover5.jpg`, title: 'FOI COVER' },
  { src: `${M}/design/luther_poster3.jpg`, title: 'LUTHER' },
  { src: `${M}/design/pajamadayposterhalloweenpurple.jpg`, title: 'PAJAMA DAY — HALLOWEEN' },
]

export const pixel = {
  fireFrames: [0, 1, 2, 3].map((i) => `${M}/pixel/anim/fire_${i}.png`),
  sailFrames: [1, 2, 3].map((i) => `${M}/pixel/anim/sail${i}.png`),
  boats: [`${M}/pixel/boat2.png`, `${M}/pixel/boat3.png`, `${M}/pixel/boat4.png`],
  grass: `${M}/pixel/grassblock1.png`,
  nightTiles: `${M}/pixel/nighttilesground1.png`,
}
