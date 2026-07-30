import { useCallback, useEffect, useRef, useState } from 'react'
import type { DragEvent, FormEvent, MouseEvent as ReactMouseEvent, ReactNode, RefObject } from 'react'
import { collections, isVideoSrc, mediaSrc } from '../media'
import type { CollectionMedia } from '../media'
import Reveal from './Reveal'

const DRAG_DROP_ENABLED = import.meta.env.DEV
const MIN_GRID_HEIGHT = 200

function CollectionVideo({ src, start = 0, end }: { src: string; start?: number; end?: number }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    const v = ref.current
    if (!v) return

    const seekToStart = () => {
      v.currentTime = start
    }
    const onTimeUpdate = () => {
      if (end !== undefined && v.currentTime >= end) seekToStart()
    }
    const onEnded = () => {
      seekToStart()
      v.play()
    }

    if (v.readyState >= 1) seekToStart()
    v.addEventListener('loadedmetadata', seekToStart)
    v.addEventListener('timeupdate', onTimeUpdate)
    v.addEventListener('ended', onEnded)
    return () => {
      v.removeEventListener('loadedmetadata', seekToStart)
      v.removeEventListener('timeupdate', onTimeUpdate)
      v.removeEventListener('ended', onEnded)
    }
  }, [start, end])

  const toggle = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) {
      v.play()
      setPlaying(true)
    } else {
      v.pause()
      setPlaying(false)
    }
  }

  return (
    <div className="media-video-wrap">
      <video ref={ref} src={src} autoPlay muted playsInline />
      <button
        type="button"
        className="media-pause-btn"
        onClick={toggle}
        aria-label={playing ? 'Pause video' : 'Play video'}
      >
        {playing ? '❚❚' : '►'}
      </button>
    </div>
  )
}

/**
 * Dev-only drag target: drop a photo/video onto this cell and it's
 * uploaded to the /__dev/add-media endpoint (see vite-plugins/media-
 * upload.mjs), which resizes/compresses it and updates media.ts. If
 * `existingFile` is set (the cell already has media in it), a small
 * delete button also appears (calling /__dev/delete-media), and — for
 * non-hero cells — a "make hero" button too (calling
 * /__dev/set-hero-media, which just re-flags media.ts, no file I/O).
 * Vite hot-reloads the page once it sees media.ts change, for any of
 * these. No-op outside of `npm run dev` — never rendered in the
 * production build, and none of these endpoints exist there at all.
 */
function DropTarget({
  collectionTitle,
  hero,
  existingFile,
  children,
}: {
  collectionTitle: string
  hero: boolean
  existingFile?: string
  children: ReactNode
}) {
  const [dragOver, setDragOver] = useState(false)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'deleting' | 'promoting' | 'error'>('idle')
  // Guards against a duplicate/overlapping drop firing a second upload for
  // the same file before the first finishes — checked synchronously, not
  // via `status` state, since a second event can land before React re-renders.
  const inFlightRef = useRef(false)

  const upload = useCallback(
    async (file: File) => {
      if (inFlightRef.current) return
      inFlightRef.current = true
      setStatus('uploading')
      const form = new FormData()
      form.append('collectionTitle', collectionTitle)
      form.append('hero', String(hero))
      form.append('file', file)
      try {
        const res = await fetch('/__dev/add-media', { method: 'POST', body: form })
        if (!res.ok) throw new Error(await res.text())
        // media.ts was just rewritten on disk — Vite's watcher picks up
        // the change and reloads on its own from here.
        setStatus('idle')
      } catch (err) {
        console.error('[media drop]', err)
        setStatus('error')
      } finally {
        inFlightRef.current = false
      }
    },
    [collectionTitle, hero],
  )

  const deleteExisting = useCallback(async () => {
    if (inFlightRef.current || !existingFile) return
    if (!window.confirm(`Delete "${existingFile}" from ${collectionTitle}? This removes the actual file too.`)) return
    inFlightRef.current = true
    setStatus('deleting')
    try {
      const res = await fetch('/__dev/delete-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collectionTitle, file: existingFile }),
      })
      if (!res.ok) throw new Error(await res.text())
      setStatus('idle')
    } catch (err) {
      console.error('[media delete]', err)
      setStatus('error')
    } finally {
      inFlightRef.current = false
    }
  }, [collectionTitle, existingFile])

  const promoteToHero = useCallback(async () => {
    if (inFlightRef.current || !existingFile) return
    inFlightRef.current = true
    setStatus('promoting')
    try {
      const res = await fetch('/__dev/set-hero-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collectionTitle, file: existingFile }),
      })
      if (!res.ok) throw new Error(await res.text())
      setStatus('idle')
    } catch (err) {
      console.error('[media set-hero]', err)
      setStatus('error')
    } finally {
      inFlightRef.current = false
    }
  }, [collectionTitle, existingFile])

  if (!DRAG_DROP_ENABLED) return <>{children}</>

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) upload(file)
  }

  return (
    <div
      className={`drop-target${dragOver ? ' drag-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      {children}
      {existingFile && !hero && (
        <button type="button" className="drop-hero-btn" onClick={promoteToHero} aria-label={`Make ${existingFile} the hero`}>
          ★
        </button>
      )}
      {existingFile && (
        <button type="button" className="drop-delete-btn" onClick={deleteExisting} aria-label={`Delete ${existingFile}`}>
          ✕
        </button>
      )}
      {status === 'uploading' && <div className="drop-status">Uploading…</div>}
      {status === 'deleting' && <div className="drop-status">Deleting…</div>}
      {status === 'promoting' && <div className="drop-status">Setting hero…</div>}
      {status === 'error' && <div className="drop-status drop-status-error">Failed — see console</div>}
    </div>
  )
}

/**
 * Dev-only editable collection title: click to rename in place. Calls
 * /__dev/rename-collection (title only — the folder and every file on
 * disk stay put). Plain static <h2> in production.
 */
function EditableTitle({ title }: { title: string }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(title)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setValue(title)
  }, [title])

  if (!DRAG_DROP_ENABLED) return <h2 className="collection-title">{title}</h2>

  const commit = async () => {
    const trimmed = value.trim()
    setEditing(false)
    if (!trimmed || trimmed === title) {
      setValue(title)
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/__dev/rename-collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldTitle: title, newTitle: trimmed }),
      })
      if (!res.ok) throw new Error(await res.text())
      // media.ts was just rewritten on disk — Vite's watcher picks up
      // the change and reloads on its own from here.
    } catch (err) {
      console.error('[collection rename]', err)
      window.alert(`Rename failed: ${err instanceof Error ? err.message : err}`)
      setValue(title)
    } finally {
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <input
        className="collection-title collection-title-input"
        value={value}
        autoFocus
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setValue(title)
            setEditing(false)
          }
        }}
      />
    )
  }

  return (
    <h2
      className="collection-title collection-title-editable"
      onClick={() => setEditing(true)}
      title="Click to rename this collection"
    >
      {title}
      {saving && <span className="collection-title-status"> Saving…</span>}
    </h2>
  )
}

/**
 * Dev-only "+ New Collection" form, rendered after the last collection.
 * Calls /__dev/create-collection, which slugifies the title into a
 * folder name and adds a new { title, folder, media: [] } entry.
 */
function NewCollectionForm() {
  const [title, setTitle] = useState('')
  const [status, setStatus] = useState<'idle' | 'creating' | 'error'>('idle')
  const [error, setError] = useState('')

  if (!DRAG_DROP_ENABLED) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    setStatus('creating')
    setError('')
    try {
      const res = await fetch('/__dev/create-collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      })
      if (!res.ok) throw new Error(await res.text())
      setTitle('')
      setStatus('idle')
      // media.ts was just rewritten on disk — Vite's watcher picks up
      // the change and reloads on its own from here.
    } catch (err) {
      console.error('[create collection]', err)
      setError(err instanceof Error ? err.message : String(err))
      setStatus('error')
    }
  }

  return (
    <section className="new-collection-form">
      <form onSubmit={submit}>
        <input
          type="text"
          placeholder="New collection title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" disabled={status === 'creating' || !title.trim()}>
          {status === 'creating' ? 'Creating…' : '+ New Collection'}
        </button>
      </form>
      {status === 'error' && <p className="new-collection-error">{error}</p>}
    </section>
  )
}

/**
 * Dev-only drag-to-resize on the hero's bottom edge: sets the whole
 * collection block's height directly (media.ts's `gridHeight`), rather
 * than it being derived from content. Live height is applied locally
 * while dragging; the final value is committed to /__dev/set-
 * collection-height on release, which Vite then hot-reloads.
 */
function useHeroResize(collectionTitle: string, gridRef: RefObject<HTMLDivElement | null>) {
  const [liveHeight, setLiveHeight] = useState<number | null>(null)

  const startResize = useCallback(
    (e: ReactMouseEvent) => {
      e.preventDefault()
      const grid = gridRef.current
      if (!grid) return
      const startY = e.clientY
      const startHeight = grid.getBoundingClientRect().height
      document.body.style.cursor = 'ns-resize'
      document.body.style.userSelect = 'none'

      const onMouseMove = (moveEvent: globalThis.MouseEvent) => {
        const next = Math.max(MIN_GRID_HEIGHT, Math.round(startHeight + (moveEvent.clientY - startY)))
        setLiveHeight(next)
      }

      const onMouseUp = async (upEvent: globalThis.MouseEvent) => {
        window.removeEventListener('mousemove', onMouseMove)
        window.removeEventListener('mouseup', onMouseUp)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''

        const finalHeight = Math.max(MIN_GRID_HEIGHT, Math.round(startHeight + (upEvent.clientY - startY)))
        setLiveHeight(finalHeight)
        try {
          const res = await fetch('/__dev/set-collection-height', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ collectionTitle, height: finalHeight }),
          })
          if (!res.ok) throw new Error(await res.text())
          // media.ts was just rewritten on disk — Vite's watcher picks
          // up the change and reloads on its own from here.
        } catch (err) {
          console.error('[collection resize]', err)
          window.alert(`Resize failed: ${err instanceof Error ? err.message : err}`)
        }
      }

      window.addEventListener('mousemove', onMouseMove)
      window.addEventListener('mouseup', onMouseUp)
    },
    [collectionTitle, gridRef],
  )

  return { liveHeight, startResize }
}

/**
 * How many trailing "Add media" placeholders to show after the real
 * side items, so there's always an obvious drop target left over no
 * matter how many photos already exist — a fresh collection gets a
 * 2x2 invite (4), and from then on it's "pad to a full row, plus one
 * more empty row" so you're never left with nowhere to drop the next one.
 */
function emptySlotCount(existingCount: number): number {
  if (existingCount === 0) return 4
  const padToCompleteRow = existingCount % 2 === 0 ? 0 : 1
  return padToCompleteRow + 2
}

function MediaCell({
  item,
  folder,
  className = '',
}: {
  item: CollectionMedia
  folder: string
  className?: string
}) {
  const src = mediaSrc(folder, item.file)
  return (
    <div className={`collection-cell ${className}`}>
      {isVideoSrc(src) ? (
        <CollectionVideo src={src} start={item.start} end={item.end} />
      ) : (
        <img src={src} loading="lazy" alt="" />
      )}
    </div>
  )
}

function CollectionSection({
  title,
  folder,
  media,
  dark,
  gridHeight,
}: {
  title: string
  folder: string
  media: CollectionMedia[]
  dark: boolean
  gridHeight?: number
}) {
  const hero = media.find((m) => m.hero) ?? media[0]
  const rest = hero ? media.filter((m) => m !== hero) : []
  const gridRef = useRef<HTMLDivElement>(null)
  const { liveHeight, startResize } = useHeroResize(title, gridRef)
  const appliedHeight = liveHeight ?? gridHeight

  return (
    <section className={`collection-section${dark ? ' collection-dark' : ''}`}>
      <Reveal>
        <EditableTitle title={title} />
      </Reveal>
      <Reveal>
        <div
          ref={gridRef}
          className="collection-grid"
          style={appliedHeight ? { height: `${appliedHeight}px`, flex: `0 0 ${appliedHeight}px` } : undefined}
        >
          <DropTarget collectionTitle={title} hero existingFile={hero?.file}>
            <>
              {hero ? (
                <MediaCell item={hero} folder={folder} className="collection-hero" />
              ) : DRAG_DROP_ENABLED ? (
                <div className="collection-cell collection-hero collection-placeholder">Add media</div>
              ) : (
                <div className="collection-cell collection-hero" />
              )}
              {DRAG_DROP_ENABLED && (
                <div
                  className="hero-resize-handle"
                  onMouseDown={startResize}
                  title="Drag to resize this collection"
                />
              )}
            </>
          </DropTarget>
          <div className="collection-side">
            {rest.map((m) => (
              <DropTarget key={`item-${m.file}`} collectionTitle={title} hero={false} existingFile={m.file}>
                <MediaCell item={m} folder={folder} />
              </DropTarget>
            ))}
            {DRAG_DROP_ENABLED &&
              Array.from({ length: emptySlotCount(rest.length) }).map((_, i) => (
                <DropTarget key={`empty-${i}`} collectionTitle={title} hero={false}>
                  <div className="collection-cell collection-placeholder">Add media</div>
                </DropTarget>
              ))}
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export default function Collections() {
  return (
    <>
      {collections.map((c, i) => (
        <CollectionSection
          key={c.title}
          title={c.title}
          folder={c.folder}
          media={c.media}
          dark={i % 2 === 1}
          gridHeight={c.gridHeight}
        />
      ))}
      <NewCollectionForm />
    </>
  )
}
