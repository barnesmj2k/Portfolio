import { useEffect, useRef, useState } from 'react'

/** Oversized custom cursor for the art side. Mouse-only; touch devices keep native behavior. */
export default function BigCursor({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fine, setFine] = useState(false)
  const [hot, setHot] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    setFine(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setFine(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!enabled || !fine) return
    const move = (e: MouseEvent) => {
      const el = ref.current
      if (el) el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
      setVisible(true)
      const t = e.target as Element | null
      setHot(!!(t && t.closest && t.closest('a, button, [data-hot]')))
    }
    const leave = () => setVisible(false)
    window.addEventListener('mousemove', move)
    document.documentElement.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('mousemove', move)
      document.documentElement.removeEventListener('mouseleave', leave)
    }
  }, [enabled, fine])

  if (!enabled || !fine) return null

  return (
    <div ref={ref} className={`big-cursor${hot ? ' hot' : ''}${visible ? '' : ' hidden'}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="42" height="42">
        <path
          d="M4 1 L4 19 L9 15 L12 22 L15.5 20.5 L12.5 13.5 L19 13 Z"
          fill="var(--cursor-fill, #141414)"
          stroke="#efe6d3"
          strokeWidth="1.4"
        />
      </svg>
    </div>
  )
}
