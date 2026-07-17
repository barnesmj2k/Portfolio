import { useNavigate } from 'react-router-dom'
import { ScrambleLink } from './Scramble'
import Reveal from './Reveal'
import './swe.css'

const EXPERIENCE = [
  {
    company: 'DECIDIO',
    role: 'SOFTWARE ENGINEER',
    dates: 'JAN 2026 — PRESENT',
    stack: ['SwiftUI', 'Firebase', 'Firestore', 'Cloud Functions'],
    points: [
      'Built the LiveAR object-detection UI/UX for the Decidio iOS app in SwiftUI, transitioning the project from a Fall 2025 capstone into a formal internship engagement.',
      'Designed a Firebase backend (Firestore + Cloud Functions) for the platform’s AR extension, using asynchronous request handling to keep object detection off the main thread and eliminate UI-blocking delays.',
      'Lead 8-person weekly sprint meetings, co-lead a 2-person mobile dev team, and review/merge 15+ GitHub pull requests per month to keep releases on schedule.',
    ],
  },
  {
    company: 'NICKEL BUDDY, LLC',
    role: 'INTERN APP DEVELOPER',
    dates: 'JUN — AUG 2025',
    stack: ['Godot', 'GDScript'],
    points: [
      'Built a proof-of-concept word search app in the Godot game engine to explore expansion from an Android-exclusive business into a multi-platform game company.',
      'Engineered a reusable word-placement algorithm that auto-generates puzzle layouts, cutting manual level-design time by ~90% and enabling scale to 100+ unique puzzle configurations.',
    ],
  },
  {
    company: 'MATT BARNES PHOTO',
    role: 'FOUNDER / FREELANCE VIDEOGRAPHER',
    dates: '2020 — PRESENT',
    stack: ['DaVinci Resolve', 'Client Ops'],
    points: [
      'Founded a freelance video production company, delivering branded content for clients including Big Machine and Playdate Media, managing 10+ client projects end to end.',
      'Owned the full production pipeline solo: client relationships, shoot coordination, editing, and equipment logistics.',
    ],
  },
]

const PROJECTS = [
  {
    name: 'HANDWRITTEN DIGIT CLASSIFIER',
    stack: 'PYTHON / DJANGO / TENSORFLOW / JS',
    points: [
      'Convolutional neural network hitting ~98% test accuracy on MNIST.',
      'RESTful Django API serving live model predictions over HTTP POST.',
      'Interactive HTML5 canvas frontend — draw a digit, get a prediction.',
    ],
  },
  {
    name: 'Y86 PROCESSOR EMULATOR',
    stack: 'C / GCC / GDB / VALGRIND',
    points: [
      'Full emulator for the Y86 instruction set architecture.',
      'Accurately simulates a five-stage pipelined processor.',
    ],
  },
]

const SKILLS: [string, string[]][] = [
  ['LANGUAGES', ['Java', 'Python', 'C/C++', 'JavaScript', 'Haskell', 'SwiftUI', 'GDScript']],
  ['TOOLS', ['Git', 'Godot', 'Django', 'Firebase']],
  ['TECH', ['SQL', 'REST APIs', 'Agile/Scrum']],
  ['OTHER', ['DaVinci Resolve', 'Videography']],
]

export default function SwePage() {
  const navigate = useNavigate()

  return (
    <div className="swe">
      <header className="swe-nav">
        <span className="swe-logo">
          barnes<span className="swe-accent">@</span>portfolio:~$
        </span>
        <nav>
          <a href="#work">WORK</a>
          <a href="#projects">PROJECTS</a>
          <a href="#skills">SKILLS</a>
          <a href="#education">EDU</a>
        </nav>
        <button type="button" className="flip-btn swe-flip" onClick={() => navigate('/')}>
          ARTIST <span className="flip-arrow">⟲</span>
        </button>
      </header>

      <main>
        <section className="swe-hero">
          <p className="swe-kicker">// FULL-STACK SOFTWARE ENGINEER</p>
          <h1 className="swe-title">
            MATTHEW
            <br />
            BARNES<span className="swe-cursor-block">_</span>
          </h1>
          <p className="swe-summary">
            Full-stack software engineer with startup experience shipping customer-facing features end-to-end —
            from Firebase/Django backend architecture to SwiftUI and web front ends. Comfortable owning ambiguous
            problems, leading cross-functional teams, and managing client relationships from first contact through
            delivery.
          </p>
          <div className="swe-chips">
            <ScrambleLink text="GITHUB ↗" href="https://github.com/barnesmj2k" external className="swe-chip" />
            <ScrambleLink
              text="LINKEDIN ↗"
              href="https://www.linkedin.com/in/matthew-barnes-7bbb47240/"
              external
              className="swe-chip"
            />
            <ScrambleLink text="EMAIL" href="mailto:barnesmj2k@gmail.com" className="swe-chip" />
            <ScrambleLink
              text="RESUME.PDF ↓"
              href={`${import.meta.env.BASE_URL}Matthew_Barnes_Resume.pdf`}
              external
              className="swe-chip swe-chip-solid"
            />
          </div>
        </section>

        <section id="work" className="swe-section">
          <Reveal>
            <h2 className="swe-h2">
              <span className="swe-num">01</span> WORK EXPERIENCE
            </h2>
          </Reveal>
          {EXPERIENCE.map((job, i) => (
            <Reveal key={job.company} delay={i * 80}>
              <article className="swe-job">
                <div className="swe-job-head">
                  <h3>{job.company}</h3>
                  <span className="swe-dates">{job.dates}</span>
                </div>
                <p className="swe-role">{job.role}</p>
                <ul>
                  {job.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="swe-tags">
                  {job.stack.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
              </article>
            </Reveal>
          ))}
        </section>

        <section id="projects" className="swe-section">
          <Reveal>
            <h2 className="swe-h2">
              <span className="swe-num">02</span> TECHNICAL PROJECTS
            </h2>
          </Reveal>
          <div className="swe-projects">
            {PROJECTS.map((p, i) => (
              <Reveal key={p.name} delay={i * 80}>
                <article className="swe-project">
                  <h3>{p.name}</h3>
                  <p className="swe-stack">{p.stack}</p>
                  <ul>
                    {p.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="skills" className="swe-section">
          <Reveal>
            <h2 className="swe-h2">
              <span className="swe-num">03</span> SKILLS
            </h2>
          </Reveal>
          <div className="swe-skills">
            {SKILLS.map(([group, items], i) => (
              <Reveal key={group} delay={i * 60}>
                <div className="swe-skill-group">
                  <h3>{group}</h3>
                  <ul>
                    {items.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="education" className="swe-section">
          <Reveal>
            <h2 className="swe-h2">
              <span className="swe-num">04</span> EDUCATION
            </h2>
          </Reveal>
          <Reveal>
            <article className="swe-job">
              <div className="swe-job-head">
                <h3>APPALACHIAN STATE UNIVERSITY</h3>
                <span className="swe-dates">MAY 2026</span>
              </div>
              <p className="swe-role">B.S. COMPUTER SCIENCE — MINOR IN MATHEMATICS, DATA SCIENCE CERTIFICATE</p>
              <ul>
                <li>Relevant coursework: Computer Systems I &amp; II, Artificial Intelligence, Database, Competitive Programming.</li>
                <li>Appalachian Film Club — Social Media Manager (2024–2026): ran content across 3 platforms, built the club’s link hub in HTML/CSS.</li>
              </ul>
            </article>
          </Reveal>
        </section>

        <footer className="swe-footer">
          <p>
            © 2026 MATTHEW BARNES — BUILT BY HAND, SQUARE CORNERS ONLY.{' '}
            <button type="button" className="swe-footer-flip" onClick={() => navigate('/')}>
              SEE THE ART SIDE ⟲
            </button>
          </p>
        </footer>
      </main>
    </div>
  )
}
