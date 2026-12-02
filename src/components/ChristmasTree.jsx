import gsap from 'gsap'
import { useEffect, useRef } from 'react'

// A glowing Christmas tree in the bottom-right corner of the screen, shown
// during the festive season. Lights twinkle at random, the star and the glow
// behind the tree pulse slowly. Purely decorative: hidden from screen readers
// and clicks pass straight through it.

// Gold garlands across each tier, as quadratic curves: start, control, end.
const GARLANDS = [
  [[48, 46], [60, 54], [74, 44]],
  [[38, 78], [58, 92], [84, 74]],
  [[32, 114], [60, 130], [88, 106]],
]
const LIGHT_COLOURS = ['#fff3c4', '#ff5a5a', '#ffd25a', '#7ee08a', '#8ecbff']
const BAUBLES = [
  [53, 60, '#d33a4a'], [70, 86, '#f3c969'], [46, 96, '#d33a4a'], [63, 104, '#f6ecd7'],
  [80, 124, '#d33a4a'], [42, 128, '#f3c969'], [60, 120, '#5b8fd9'],
]

// A point along a quadratic curve.
const along = ([a, c, b], t) => [
  (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t ** 2 * b[0],
  (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t ** 2 * b[1],
]
const LIGHTS = GARLANDS.flatMap((curve, g) => {
  const count = 4 + g * 2
  return Array.from({ length: count }, (_, i) => along(curve, (i + 0.5) / count))
})

const tier = (apexY, baseY, halfWidth) =>
  `M60 ${apexY}L${60 - halfWidth} ${baseY}Q60 ${baseY + 7} ${60 + halfWidth} ${baseY}Z`

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 4.2 : 10
  const a = (Math.PI / 5) * i - Math.PI / 2
  return `${(60 + Math.cos(a) * r).toFixed(1)},${(20 + Math.sin(a) * r).toFixed(1)}`
}).join(' ')

export default function ChristmasTree() {
  const ref = useRef(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.to('.xmas-tree__light', {
        opacity: 0.25, duration: 'random(0.5, 1.4)', ease: 'sine.inOut',
        repeat: -1, yoyo: true, repeatRefresh: true, stagger: { each: 0.12, from: 'random' },
      })
      gsap.to('.xmas-tree__glow', { opacity: 0.6, scale: 1.1, transformOrigin: '50% 55%', duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true })
      gsap.to('.xmas-tree__star', { scale: 1.18, transformOrigin: '60px 20px', duration: 1.3, ease: 'sine.inOut', repeat: -1, yoyo: true })
      gsap.to('.xmas-tree__baubles circle', { y: 0.8, duration: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true, stagger: { each: 0.3, from: 'random' } })
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <div className="xmas-tree" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 120 165">
        <defs>
          <radialGradient id="xmas-tree-glow">
            <stop offset="0" stopColor="#ffe2a0" stopOpacity="1" />
            <stop offset="0.45" stopColor="#ffb44a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb44a" stopOpacity="0" />
          </radialGradient>
          <filter id="xmas-tree-light" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="1.8" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <ellipse className="xmas-tree__glow" cx="60" cy="88" rx="60" ry="78" fill="url(#xmas-tree-glow)" opacity="1" />

        {/* Snow, pot and trunk */}
        <ellipse cx="60" cy="158" rx="40" ry="6" fill="#fffdf9" opacity="0.9" />
        <rect x="53" y="136" width="14" height="12" fill="#5a3220" />
        <path d="M44 144h32l-4 15H48z" fill="#b3263a" />
        <rect x="42" y="142" width="36" height="5" rx="2" fill="#d33a4a" />

        {/* Three tiers of branches, bottom first */}
        <path d={tier(64, 138, 48)} fill="#1f5a36" />
        <path d={tier(40, 98, 36)} fill="#256b40" />
        <path d={tier(22, 62, 24)} fill="#2c7a49" />
        {/* a lighter edge on the left of each tier, for depth */}
        <path d="M60 64L12 138Q30 141 40 140z M60 40L24 98Q36 101 44 100z M60 22L36 62Q44 65 50 64z" fill="#fff" opacity="0.07" />

        {GARLANDS.map(([a, c, b], i) => (
          <path key={i} d={`M${a}Q${c} ${b}`} fill="none" stroke="#f3c969" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        ))}

        <g className="xmas-tree__baubles">
          {BAUBLES.map(([x, y, colour]) => (
            <g key={`${x},${y}`}>
              <circle cx={x} cy={y} r="4" fill={colour} />
              <circle cx={x - 1.3} cy={y - 1.3} r="1.1" fill="#fff" opacity="0.7" />
            </g>
          ))}
        </g>

        <g filter="url(#xmas-tree-light)">
          {LIGHTS.map(([x, y], i) => (
            <circle key={i} className="xmas-tree__light" cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.2" fill={LIGHT_COLOURS[i % LIGHT_COLOURS.length]} />
          ))}
          <polygon className="xmas-tree__star" points={STAR} fill="#ffd25a" stroke="#fff3c4" strokeWidth="1" />
        </g>
      </svg>
    </div>
  )
}
