import { useNavigate } from 'react-router-dom'
import { designs, pixel } from '../media'
import { ScrambleLink } from './Scramble'
import Reveal from './Reveal'
import BigCursor from './BigCursor'
import Collections from './Collections'

/**
 * ADDING A WHOLE NEW TOP-LEVEL SECTION (e.g. a fourth nav item
 * beyond Collections/Design/Pixel):
 *
 * 1. Add an entry here, e.g. { label: 'Writing', href: '#writing' }.
 * 2. Add a matching <section id="writing" className="section"> block
 *    below, following the DESIGN section as a template — it needs a
 *    Reveal-wrapped <h2 className="section-title"> with a
 *    <span className="section-num"> tag inside, then your content.
 * 3. Renumber the section-num tags across all sections so they read
 *    01, 02, 03... in order top to bottom (Collections doesn't show
 *    a number since it's actually several sub-sections; Design/Pixel/
 *    your new one do).
 *
 * For adding media (photos/videos/collections), see the big comment
 * block above `collections` in media.ts instead — this file only
 * controls page structure, not content.
 */
const NAV = [
  { label: 'Collections', href: '#collections' },
  { label: 'Design', href: '#design' },
  { label: 'Pixel', href: '#pixel' },
]

export default function ArtPage({ active }: { active: boolean }) {
  const navigate = useNavigate()

  return (
    <div className="art">
      <BigCursor enabled={active} />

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
          Engineer <span className="flip-arrow">⟳</span>
        </button>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="hero">
          <p className="hero-kicker">Est. 2000-something — Boone, NC</p>
          <h1 className="hero-title">
            <span>Matt</span>
            <span>Barnes</span>
          </h1>
          <p className="hero-sub">Photographer, Filmmaker, Designer, Animator</p>
        </section>

        {/* COLLECTIONS (photo + video) */}
        <div id="collections">
          <Collections />
        </div>

        {/* DESIGN */}
        <section id="design" className="section">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">02</span>Design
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
        <section id="pixel" className="section">
          <Reveal>
            <h2 className="section-title">
              <span className="section-num">03</span>Pixel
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
            <p className="pixel-note">Hand-placed pixels. No AI. 64×80 campfire, 4 frames.</p>
          </Reveal>
        </section>

        {/* FOOTER */}
        <footer className="art-footer">
          <h2 className="footer-big">Let's make something</h2>
          <div className="footer-links">
            <ScrambleLink text="Email" href="mailto:barnesmj2k@gmail.com" className="footer-link" />
            <ScrambleLink text="GitHub" href="https://github.com/barnesmj2k" external className="footer-link" />
            <ScrambleLink
              text="LinkedIn"
              href="https://www.linkedin.com/in/matthew-barnes-7bbb47240/"
              external
              className="footer-link"
            />
            <ScrambleLink text="SWE portfolio" onClick={() => navigate('/swe')} className="footer-link" />
          </div>
          <p className="footer-fine">© 2026 Matt Barnes — all pixels mine</p>
        </footer>
      </main>
    </div>
  )
}
