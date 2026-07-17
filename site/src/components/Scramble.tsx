import { useEffect, useRef, useState } from 'react'

const CHARS = '#$%&/\\<>*+=?!@0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Text that scrambles into place on hover. Attach `trigger` to the hover target. */
export function useScramble(text: string) {
  const [display, setDisplay] = useState(text)
  const timer = useRef<number | null>(null)

  useEffect(() => setDisplay(text), [text])
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearInterval(timer.current)
    },
    [],
  )

  const trigger = () => {
    if (timer.current !== null) window.clearInterval(timer.current)
    let frame = 0
    const total = Math.max(text.length * 2, 8)
    timer.current = window.setInterval(() => {
      frame++
      const settled = Math.floor((frame / total) * text.length)
      let out = ''
      for (let i = 0; i < text.length; i++) {
        if (text[i] === ' ' || i < settled) out += text[i]
        else out += CHARS[Math.floor(Math.random() * CHARS.length)]
      }
      setDisplay(out)
      if (frame >= total) {
        setDisplay(text)
        if (timer.current !== null) window.clearInterval(timer.current)
        timer.current = null
      }
    }, 28)
  }

  return { display, trigger }
}

export function ScrambleLink({
  text,
  href,
  onClick,
  className = '',
  external = false,
}: {
  text: string
  href?: string
  onClick?: () => void
  className?: string
  external?: boolean
}) {
  const { display, trigger } = useScramble(text)
  if (href !== undefined) {
    return (
      <a
        href={href}
        className={className}
        onMouseEnter={trigger}
        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      >
        {display}
      </a>
    )
  }
  return (
    <button type="button" className={className} onMouseEnter={trigger} onClick={onClick}>
      {display}
    </button>
  )
}
