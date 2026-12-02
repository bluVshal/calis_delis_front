import gsap from 'gsap'
import { useEffect, useRef } from 'react'

// A short looping "clip" of a bakery, drawn live on a canvas and shown blurred
// behind the hero: shelves of loaves, an oven glowing and flickering, a baker's
// peel sliding a loaf in, a fresh loaf coming out and steaming, flour dust in a
// window's light. GSAP's timeline runs the 12-second story; GSAP's ticker draws.
//
// The scene is drawn in a 480×270 space at low resolution: it is blurred anyway,
// so this keeps every frame cheap.

const W = 480
const H = 270
const RESOLUTION = 0.5 // canvas pixels per CSS pixel
const OVEN = { x: 392, y: 150 }

const LOAVES = [
  // On the shelves: [x, y, width, height, colour]
  [40, 72, 34, 14, '#c98a45'], [80, 70, 30, 16, '#b87333'], [118, 72, 36, 14, '#d9a35f'], [160, 71, 32, 15, '#c07a3a'], [198, 72, 30, 14, '#d29650'],
  [36, 127, 30, 15, '#b87333'], [74, 126, 38, 16, '#d9a35f'], [118, 127, 30, 15, '#c98a45'], [156, 126, 36, 16, '#b8733a'], [196, 127, 32, 15, '#d29650'],
]
const CROISSANTS = [[60, 214], [92, 218], [124, 213], [156, 219]]
const STEAM = [[92, 205], [140, 205]]

const rand = (seed) => { const x = Math.sin(seed * 9301.13) * 43758.5453; return x - Math.floor(x) }
const BOKEH = Array.from({ length: 26 }, (_, i) => ({
  x: rand(i + 1) * W, y: rand(i + 50) * H * 0.8, r: 4 + rand(i + 99) * 12,
  speed: 0.2 + rand(i + 7) * 0.6, phase: rand(i + 3) * Math.PI * 2, hue: rand(i + 11),
}))
const SNOW = Array.from({ length: 70 }, (_, i) => ({
  x: rand(i + 500) * W, y: rand(i + 600) * H, r: 1.5 + rand(i + 700) * 2, speed: 8 + rand(i + 800) * 14, phase: rand(i + 900) * 6,
}))
const BULB_COLOURS = ['#ff5a5a', '#ffd25a', '#7ee08a', '#fff3d6']
const BAUBLES = [[276, 128, '#d33a4a'], [296, 142, '#f3c969'], [268, 160, '#f3c969'], [302, 168, '#d33a4a'], [284, 184, '#e8e2d0'], [312, 190, '#f3c969'], [258, 190, '#d33a4a']]
const DUST = Array.from({ length: 40 }, (_, i) => ({ u: rand(i + 200), v: rand(i + 300), speed: 0.02 + rand(i + 400) * 0.04 }))

export default function HeroBackdrop({ festive = false }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Animated by the timeline below.
    const story = { peel: -90, loafIn: 1, flare: 0, fresh: 1 }
    let view = { scale: 1, dx: 0, dy: 0 }

    function resize() {
      const { width, height } = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.round(width * RESOLUTION))
      canvas.height = Math.max(1, Math.round(height * RESOLUTION))
      // Cover the canvas with the 16:9 scene, centred, like object-fit: cover.
      const scale = Math.max(canvas.width / W, canvas.height / H)
      view = { scale, dx: (canvas.width - W * scale) / 2, dy: (canvas.height - H * scale) / 2 }
      draw(performance.now() / 1000)
    }

    function draw(t) {
      ctx.setTransform(view.scale, 0, 0, view.scale, view.dx, view.dy)
      const flicker = 0.5 + 0.25 * Math.sin(t * 7.3) + 0.15 * Math.sin(t * 13.1 + 1) + 0.1 * Math.sin(t * 2.1)
      const fire = Math.min(1.4, 0.55 + 0.35 * flicker + 0.6 * story.flare)

      // Back wall, lit warm by the oven.
      let g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#3b2217'); g.addColorStop(0.55, '#6e3c20'); g.addColorStop(1, '#2a170e')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      g = ctx.createRadialGradient(OVEN.x, OVEN.y, 10, OVEN.x, OVEN.y, 300)
      g.addColorStop(0, `rgba(255,150,60,${0.45 * fire})`); g.addColorStop(1, 'rgba(255,150,60,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)

      // Morning light through a window, with flour dust drifting in it.
      ctx.save()
      ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(250, 0); ctx.lineTo(330, H); ctx.lineTo(170, H); ctx.closePath()
      g = ctx.createLinearGradient(200, 0, 250, H)
      g.addColorStop(0, 'rgba(255,240,210,0.28)'); g.addColorStop(1, 'rgba(255,240,210,0.02)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.clip()
      ctx.fillStyle = 'rgba(255,248,230,0.8)'
      for (const d of DUST) {
        const v = (d.v + t * d.speed) % 1
        const x = 150 + d.u * 110 + v * 70 + Math.sin(t + d.u * 20) * 4
        ctx.beginPath(); ctx.arc(x, H - v * H, 1.1, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()

      // Shelves of bread.
      ctx.fillStyle = '#4f2a15'
      ctx.fillRect(18, 84, 214, 7); ctx.fillRect(18, 139, 214, 7)
      for (const [x, y, w, h, colour] of LOAVES) loaf(x, y, w, h, colour)

      if (festive) tree(t)

      // The oven: brick body, arched mouth, fire inside.
      ctx.fillStyle = '#5a2d1a'
      roundRect(325, 60, 140, 150, 18)
      ctx.beginPath(); ctx.moveTo(350, 190); ctx.lineTo(350, 140); ctx.arc(OVEN.x, 140, 42, Math.PI, 0); ctx.lineTo(434, 190); ctx.closePath()
      g = ctx.createRadialGradient(OVEN.x, 175, 4, OVEN.x, 160, 60)
      g.addColorStop(0, `rgba(255,230,150,${Math.min(1, 0.7 * fire)})`)
      g.addColorStop(0.45, `rgba(255,120,30,${Math.min(1, 0.8 * fire)})`)
      g.addColorStop(1, '#3a1408')
      ctx.fillStyle = g
      ctx.fill()
      ctx.fillStyle = `rgba(255,200,90,${0.5 * fire})`
      for (let i = 0; i < 5; i++) {
        const x = 362 + i * 15
        const h = 18 + 12 * Math.abs(Math.sin(t * (3 + i) + i)) * fire
        ctx.beginPath(); ctx.moveTo(x - 6, 190); ctx.quadraticCurveTo(x + Math.sin(t * 5 + i) * 4, 190 - h * 1.6, x + 6, 190); ctx.fill()
      }

      // The counter, with croissants and a fresh loaf.
      g = ctx.createLinearGradient(0, 200, 0, H)
      g.addColorStop(0, '#b07040'); g.addColorStop(0.08, '#8a5530'); g.addColorStop(1, '#4a2814')
      ctx.fillStyle = g
      ctx.fillRect(0, 200, W, H - 200)
      for (const [x, y] of CROISSANTS) croissant(x, y)
      if (story.fresh > 0.01) {
        ctx.globalAlpha = story.fresh
        loaf(270, 200, 46, 22, '#c98a45')
        ctx.globalAlpha = 1
      }

      // The baker's peel sliding a loaf into the oven.
      ctx.fillStyle = '#a8794a'
      ctx.fillRect(story.peel - 220, 186, 220, 5)
      ctx.beginPath(); ctx.ellipse(story.peel + 18, 188, 26, 6, 0, 0, Math.PI * 2); ctx.fill()
      if (story.loafIn > 0.01) loaf(story.peel + 18, 184, 30 * story.loafIn, 13 * story.loafIn, '#e2c08a')

      // Steam from the croissants and the fresh loaf.
      ctx.lineCap = 'round'
      const sources = story.fresh > 0.01 ? [...STEAM, [270, 192]] : STEAM
      sources.forEach(([sx, sy], s) => {
        for (let k = 0; k < 3; k++) {
          const p = (t * 0.35 + k / 3 + s * 0.17) % 1
          const strength = s === 2 ? story.fresh : 1
          ctx.strokeStyle = `rgba(255,250,240,${0.22 * (1 - p) * strength})`
          ctx.lineWidth = 5 + p * 8
          const y = sy - p * 70
          const sway = Math.sin(t * 1.5 + k + s) * 8
          ctx.beginPath(); ctx.moveTo(sx, y + 10); ctx.quadraticCurveTo(sx + sway, y, sx - sway * 0.5, y - 14); ctx.stroke()
        }
      })

      // Out-of-focus lights.
      for (const b of BOKEH) {
        const alpha = 0.14 + 0.1 * Math.sin(t * b.speed * 2 + b.phase)
        const y = (b.y - t * b.speed * 3 + H) % H
        ctx.fillStyle = b.hue < 0.7 ? `rgba(255,200,120,${alpha})` : `rgba(241,167,181,${alpha})`
        ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 0.3 + b.phase) * 6, y, b.r, 0, Math.PI * 2); ctx.fill()
      }

      if (festive) { garland(t); snow(t) }
    }

    // A small decorated tree between the shelves and the oven.
    function tree(t) {
      ctx.fillStyle = '#4a2814'
      ctx.fillRect(281, 186, 8, 14)
      const tiers = [[200, 44, 50], [168, 36, 44], [138, 27, 38]] // [base y, half width, height]
      tiers.forEach(([y, hw, h], i) => {
        ctx.fillStyle = i % 2 ? '#2e6340' : '#24533a'
        ctx.beginPath(); ctx.moveTo(285 - hw, y); ctx.lineTo(285, y - h); ctx.lineTo(285 + hw, y); ctx.closePath(); ctx.fill()
      })
      for (const [x, y, colour] of BAUBLES) {
        ctx.fillStyle = colour
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill()
      }
      const glow = 0.6 + 0.4 * Math.sin(t * 2.4)
      const g = ctx.createRadialGradient(285, 98, 0, 285, 98, 22)
      g.addColorStop(0, `rgba(255,220,120,${0.9 * glow})`); g.addColorStop(1, 'rgba(255,220,120,0)')
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(285, 98, 22, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffe08a'
      star(285, 98, 6, 2.6)
    }

    function star(x, y, outer, inner) {
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? inner : outer
        const a = (Math.PI / 5) * i - Math.PI / 2
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      }
      ctx.closePath(); ctx.fill()
    }

    // Fairy lights strung in three swags across the top, twinkling one by one.
    function garland(t) {
      const swags = 3
      const at = (x) => 14 + 16 * Math.sin(Math.PI * ((x / W) * swags % 1))
      ctx.strokeStyle = '#2a170e'; ctx.lineWidth = 1.2
      ctx.beginPath()
      for (let x = 0; x <= W; x += 4) ctx.lineTo(x, at(x))
      ctx.stroke()
      for (let i = 0, x = 6; x < W; i++, x += 15) {
        const y = at(x) + 3
        const on = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + i * 1.7))
        const colour = BULB_COLOURS[i % BULB_COLOURS.length]
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9)
        g.addColorStop(0, colour); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.globalAlpha = 0.55 * on
        ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill()
        ctx.globalAlpha = 0.6 + 0.4 * on
        ctx.fillStyle = colour
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    // Snow drifting down over everything, softly.
    function snow(t) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      for (const f of SNOW) {
        const y = (f.y + t * f.speed) % (H + 10) - 5
        const x = f.x + Math.sin(t * 0.8 + f.phase) * 8
        ctx.beginPath(); ctx.arc(x, y, f.r, 0, Math.PI * 2); ctx.fill()
      }
    }

    function loaf(x, y, w, h, colour) {
      ctx.fillStyle = colour
      ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, Math.PI, 0); ctx.lineTo(x + w / 2, y + h * 0.15); ctx.lineTo(x - w / 2, y + h * 0.15); ctx.fill()
      ctx.fillStyle = 'rgba(255,235,190,0.35)'
      ctx.beginPath(); ctx.ellipse(x - w * 0.1, y - h * 0.25, w * 0.25, h * 0.12, -0.2, 0, Math.PI * 2); ctx.fill()
    }

    function croissant(x, y) {
      ctx.fillStyle = '#c27a3a'
      ctx.beginPath(); ctx.ellipse(x, y, 13, 7, 0, Math.PI, 0); ctx.fill()
      ctx.fillStyle = '#d9a35f'
      ctx.beginPath(); ctx.ellipse(x, y - 2, 6, 4, 0, Math.PI, 0); ctx.fill()
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, [r, r, 0, 0]); ctx.fill()
    }

    // The story: in goes a loaf, the fire flares, out comes a fresh one.
    const timeline = gsap.timeline({ repeat: -1, paused: reduced })
      .to(story, { fresh: 0, duration: 1, ease: 'power1.inOut' }, 0)
      .to(story, { peel: 380, duration: 2.6, ease: 'power2.inOut' }, 0.2)
      .to(story, { loafIn: 0, duration: 0.5, ease: 'power2.in' }, 2.8)
      .to(story, { flare: 1, duration: 0.6, ease: 'power2.out' }, 2.9)
      .to(story, { peel: -90, duration: 2.2, ease: 'power2.inOut' }, 3.4)
      .set(story, { loafIn: 1 }, 5.6)
      .to(story, { flare: 0, duration: 3, ease: 'sine.inOut' }, 4)
      .to(story, { fresh: 1, duration: 1.2, ease: 'power2.out' }, 8)
      .to({}, { duration: 3.8 }, 8.2) // let the fresh loaf steam before the loop starts again

    const tick = (time) => draw(time)
    let ticking = false
    const play = (on) => {
      if (reduced || on === ticking) return
      ticking = on
      if (on) { gsap.ticker.add(tick); timeline.play() } else { gsap.ticker.remove(tick); timeline.pause() }
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    // Only animate while the hero is on screen.
    const visibility = new IntersectionObserver(([entry]) => play(entry.isIntersecting))
    visibility.observe(canvas)

    return () => {
      play(false)
      timeline.kill()
      resizeObserver.disconnect()
      visibility.disconnect()
    }
  }, [festive])

  return (
    <div className="hero__backdrop" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
