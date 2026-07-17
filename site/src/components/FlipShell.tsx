import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import ArtPage from './ArtPage'
import SwePage from './SwePage'

export default function FlipShell() {
  const location = useLocation()
  const flipped = location.pathname.startsWith('/swe')
  // Skip the flip animation on first paint so a direct /swe link lands instantly
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 60)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="flip-viewport">
      <div className={`flip-tile${flipped ? ' flipped' : ''}${animated ? ' animated' : ''}`}>
        <div className="face face-front" inert={flipped}>
          <ArtPage active={!flipped} />
        </div>
        <div className="face face-back" inert={!flipped}>
          <SwePage />
        </div>
      </div>
    </div>
  )
}
