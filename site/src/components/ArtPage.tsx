import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { photos, designs, films, animationFilm, pixel } from '../media'
import { ScrambleLink } from './Scramble'
import Reveal from './Reveal'
import BigCursor from './BigCursor'

const NAV = [
  { label: 'PHOTO', href: '#photo' },
  { label: 'FILM', href: '#film' },
  { label: 'MOTION', href: '#motion' },
  { label: 'DESIGN', href: '#design' },
  { label: 'PIXEL', href: '#pixel' },
]

export default function ArtPage({ active }: { active: boolean }) {
  const navigate = useNavigate()
  const [lightbox, setLightbox] = useState<number | null>(null)

  const closeLightbox = useCallback(() => setLightbox(null), [])
  const step = useCallback(
    (dir: number) => {
      setLightbox((cur) => (cur === null ? null : (cur + dir + photos.length) % photos.length))
    },
    [],
  )

  useEffect(() => {
    if (lightbox === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, closeLightbox, step])

  return (
    <div className="art">
      <BigCursor enabled={active && lightbox === null} />

      <header className="art-nav">
        <a className="art-logo" href="#top">
          MB<span className="logo-square" />
        </a>
        <nav>
          {NAV.map((n) => (
            <ScrambleLink key={n.label} text={n.label} href={n.href} className="art-nav-link" />
          ))}
        </nav>
        <button type="button" className="flip-btn" onClick={() => navigate('/swe')}>
          ENGINEER <span className="flip-arrow">⟳</span>
        </button>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="hero">
          <p className="hero-kicker">EST. 2000-SOMETHING — BOONE, NC</p>
          <h1 className="hero-title">
            <span>MATT</span>
            <span className="hero-row">
              BARNES
              <span className="campfire" title="stay warm" />
            </span>
          </h1>
          <p className="hero-sub">
            PHOTOGRAPHER ✕ FILMMAKER ✕ ANIMATOR ✕ DESIGNER
          </p>
          <div className="marquee" aria-hidden="true">
            <div className="marquee-inner">
              {Array.from({ length: 2 }).map((_, i) => (
                <span key={i}>
                  PHOTOGRAPHY ★ VIDEOGRAPHY ★ ANIMATION ★ GRAPHIC DESIGN ★ PIXEL ART ★{' '}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* PHOTO */}
        <section id="photo" className="section">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">01</span>PHOTO
            </h2>
          </Reveal>
          <div className="photo-grid">
            {photos.map((src, i) => (
              <Reveal key={src} className={`photo-cell${i % 7 === 0 ? ' wide' : ''}`} delay={(i % 4) * 60}>
                <button type="button" className="photo-btn" onClick={() => setLightbox(i)}>
                  <img src={src} loading="lazy" alt={`Photograph ${i + 1} by Matt Barnes`} />
                </button>
              </Reveal>
            ))}
          </div>
        </section>

        {/* FILM */}
        <section id="film" className="section section-dark">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">02</span>FILM
            </h2>
          </Reveal>
          <div className="film-list">
            {films.map((f) => (
              <Reveal key={f.title} className="film-item">
                <video src={f.src} controls preload="metadata" playsInline />
                <h3 className="film-title">{f.title}</h3>
              </Reveal>
            ))}
          </div>
        </section>

        {/* MOTION */}
        <section id="motion" className="section">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">03</span>MOTION
            </h2>
          </Reveal>
          <Reveal className="film-item motion-item">
            <video src={animationFilm.src} controls preload="metadata" playsInline />
            <h3 className="film-title">{animationFilm.title}</h3>
          </Reveal>
        </section>

        {/* DESIGN */}
        <section id="design" className="section">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">04</span>DESIGN
            </h2>
          </Reveal>
          <div className="design-grid">
            {designs.map((d, i) => (
              <Reveal key={d.src} delay={(i % 3) * 80}>
                <figure className="design-item">
                  <img src={d.src} loading="lazy" alt={`${d.title} — graphic design by Matt Barnes`} />
                  <figcaption>{d.title}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>

        {/* PIXEL */}
        <section id="pixel" className="section section-night">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">05</span>PIXEL
            </h2>
          </Reveal>
          <Reveal className="pixel-scene">
            <div className="pixel-row">
              <div className="campfire campfire-big" />
              <div className="sail-anim" />
              {pixel.boats.map((b) => (
                <img key={b} className="pixel-img boat" src={b} alt="Pixel art sailboat" />
              ))}
            </div>
            <div className="pixel-ground" aria-hidden="true" />
            <p className="pixel-note">HAND-PLACED PIXELS. NO AI. 64×80 CAMPFIRE, 4 FRAMES.</p>
          </Reveal>
        </section>

        {/* FOOTER */}
        <footer className="art-footer">
          <h2 className="footer-big">LET'S MAKE SOMETHING</h2>
          <div className="footer-links">
            <ScrambleLink text="EMAIL" href="mailto:barnesmj2k@gmail.com" className="footer-link" />
            <ScrambleLink text="GITHUB" href="https://github.com/barnesmj2k" external className="footer-link" />
            <ScrambleLink
              text="LINKEDIN"
              href="https://www.linkedin.com/in/matthew-barnes-7bbb47240/"
              external
              className="footer-link"
            />
            <ScrambleLink text="SWE PORTFOLIO" onClick={() => navigate('/swe')} className="footer-link" />
          </div>
          <p className="footer-fine">© 2026 MATT BARNES — ALL PIXELS MINE</p>
        </footer>
      </main>

      {lightbox !== null && (
        <div className="lightbox" role="dialog" aria-label="Photo viewer" onClick={closeLightbox}>
          <img src={photos[lightbox]} alt={`Photograph ${lightbox + 1} by Matt Barnes`} onClick={(e) => e.stopPropagation()} />
          <button type="button" className="lb-btn lb-prev" onClick={(e) => { e.stopPropagation(); step(-1) }}>
            ←
          </button>
          <button type="button" className="lb-btn lb-next" onClick={(e) => { e.stopPropagation(); step(1) }}>
            →
          </button>
          <button type="button" className="lb-btn lb-close" onClick={closeLightbox}>
            ✕
          </button>
          <span className="lb-count">
            {lightbox + 1} / {photos.length}
          </span>
        </div>
      )}
    </div>
  )
}
