'use client'

import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Slide = { id: string; src: string; alt: string }

const SPEED = 28
const SNAP_MS = 700
const RESUME_MS = 4000

export function HeroMarquee({ slides }: { slides: Slide[] }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const offsetRef = useRef(0)
  const loopWidthRef = useRef(0)
  const pausedRef = useRef(false)
  const hoveringRef = useRef(false)
  const draggingRef = useRef(false)
  const axisRef = useRef<'x' | 'y' | null>(null)
  const alignedRef = useRef(false)
  const resumeAtRef = useRef(0)
  const dragOriginRef = useRef({ x: 0, y: 0, offset: 0 })
  const snapRef = useRef<{ from: number; to: number; start: number } | null>(null)
  const slideKey = slides.map((slide) => slide.id).join('|')
  const loop = [...slides, ...slides]

  useEffect(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduceMotion = motionQuery.matches
    const onMotionChange = () => {
      reduceMotion = motionQuery.matches
    }
    motionQuery.addEventListener('change', onMotionChange)

    const measure = () => {
      loopWidthRef.current = track.scrollWidth / 2
      const first = track.children[0] as HTMLElement | undefined
      if (!alignedRef.current && loopWidthRef.current > 0 && first && first.getBoundingClientRect().width > 0) {
        const viewportRect = viewport.getBoundingClientRect()
        const firstRect = first.getBoundingClientRect()
        const delta = viewportRect.left + viewportRect.width / 2 - (firstRect.left + firstRect.width / 2)
        offsetRef.current += delta
        alignedRef.current = true
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    observer.observe(viewport)

    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const dt = Math.min(48, now - last)
      last = now
      const loopWidth = loopWidthRef.current
      const snap = snapRef.current
      if (snap) {
        const progress = Math.min(1, (now - snap.start) / SNAP_MS)
        const eased = 1 - (1 - progress) ** 3
        offsetRef.current = snap.from + (snap.to - snap.from) * eased
        if (progress >= 1) snapRef.current = null
      } else if (!pausedRef.current && !draggingRef.current && !reduceMotion && now >= resumeAtRef.current && loopWidth > 0) {
        offsetRef.current -= (SPEED * dt) / 1000
      }
      if (loopWidth > 0) {
        while (offsetRef.current <= -loopWidth) offsetRef.current += loopWidth
        while (offsetRef.current > 0) offsetRef.current -= loopWidth
      }
      track.style.transform = `translate3d(${offsetRef.current}px,0,0)`
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    const frameEl = viewport.parentElement
    const pause = () => {
      hoveringRef.current = true
      pausedRef.current = true
    }
    const resume = () => {
      hoveringRef.current = false
      if (!draggingRef.current) pausedRef.current = false
    }
    frameEl?.addEventListener('mouseenter', pause)
    frameEl?.addEventListener('mouseleave', resume)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      motionQuery.removeEventListener('change', onMotionChange)
      frameEl?.removeEventListener('mouseenter', pause)
      frameEl?.removeEventListener('mouseleave', resume)
    }
  }, [slideKey])

  function snapTo(direction: -1 | 1) {
    const viewport = viewportRef.current
    const track = trackRef.current
    const loopWidth = loopWidthRef.current
    if (!viewport || !track || loopWidth <= 0 || track.children.length < 2) return
    const viewportRect = viewport.getBoundingClientRect()
    const viewCenter = viewportRect.left + viewportRect.width / 2
    const readPoints = () => Array.from(track.children, (child) => {
      const rect = child.getBoundingClientRect()
      return rect.left + rect.width / 2
    })
    let points = readPoints()
    let nearest = 0
    let best = Number.POSITIVE_INFINITY
    points.forEach((center, index) => {
      const distance = Math.abs(center - viewCenter)
      if (distance < best) {
        best = distance
        nearest = index
      }
    })
    if (nearest + direction < 0 || nearest + direction >= points.length) {
      offsetRef.current += direction * loopWidth
      track.style.transform = `translate3d(${offsetRef.current}px,0,0)`
      points = readPoints()
      nearest -= direction * slides.length
    }
    const stride = points[1] - points[0]
    const target = points[nearest] + direction * stride
    snapRef.current = { from: offsetRef.current, to: offsetRef.current + (viewCenter - target), start: performance.now() }
    resumeAtRef.current = performance.now() + SNAP_MS + RESUME_MS
  }

  return (
    <div
      ref={viewportRef}
      className="relative h-full touch-pan-y"
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest('button')) return
        draggingRef.current = true
        axisRef.current = null
        snapRef.current = null
        pausedRef.current = true
        dragOriginRef.current = { x: event.clientX, y: event.clientY, offset: offsetRef.current }
      }}
      onPointerMove={(event) => {
        if (!draggingRef.current) return
        const dx = event.clientX - dragOriginRef.current.x
        const dy = event.clientY - dragOriginRef.current.y
        if (!axisRef.current) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
          axisRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
          if (axisRef.current === 'y') {
            draggingRef.current = false
            return
          }
          viewportRef.current?.setPointerCapture(event.pointerId)
        }
        if (axisRef.current !== 'x') return
        offsetRef.current = dragOriginRef.current.offset + dx
      }}
      onPointerUp={() => {
        const horizontal = axisRef.current === 'x'
        draggingRef.current = false
        axisRef.current = null
        pausedRef.current = hoveringRef.current
        if (horizontal) resumeAtRef.current = performance.now() + RESUME_MS
      }}
      onPointerCancel={() => {
        draggingRef.current = false
        axisRef.current = null
        pausedRef.current = hoveringRef.current
      }}
    >
      <div ref={trackRef} className="flex h-full w-max items-center gap-8 pr-8 select-none">
        {loop.map((slide, index) => (
          <div key={`${slide.id}-${index}`} className="flex h-full w-[min(78vw,680px)] shrink-0 items-center justify-center">
            <img src={slide.src} alt={index < slides.length ? slide.alt : ''} draggable={false} className="pointer-events-none h-full w-full object-contain" />
          </div>
        ))}
      </div>
      <button type="button" onClick={() => snapTo(-1)} aria-label="上一張" className="absolute top-1/2 left-3 z-20 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/40 text-gray-600 shadow-sm backdrop-blur-sm transition hover:bg-white/90 hover:text-gray-700 sm:left-5">
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <button type="button" onClick={() => snapTo(1)} aria-label="下一張" className="absolute top-1/2 right-3 z-20 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/40 text-gray-600 shadow-sm backdrop-blur-sm transition hover:bg-white/90 hover:text-gray-700 sm:right-5">
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  )
}
