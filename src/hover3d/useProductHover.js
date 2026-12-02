import gsap from 'gsap'
import { useEffect } from 'react'

// Three.js is large, so the 3D scene is only downloaded once a product card
// is on screen and the browser is idle (or on the first hover, if sooner).
let scenePromise = null
const loadScene = () => {
  scenePromise ??= import('./scene.js')
    .then((m) => m.getScene())
    .catch(() => null) // no WebGL, or the chunk failed: cards keep the plain lift
  return scenePromise
}

// Only for a real mouse, and never for people who asked for less motion.
const wanted = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

const REST_SHADOW = '0 1px 2px rgba(43,29,20,0.06), 0 6px 20px rgba(43,29,20,0.06)'
const LIFT_SHADOW = '0 4px 10px rgba(43,29,20,0.10), 0 22px 44px rgba(43,29,20,0.18)'

/** Where the pointer is over the image, as texture coordinates (0–1, v pointing up). */
function pointerUv(event, img) {
  const r = img.getBoundingClientRect()
  return {
    x: Math.min(1, Math.max(0, (event.clientX - r.left) / r.width)),
    y: Math.min(1, Math.max(0, 1 - (event.clientY - r.top) / r.height)),
  }
}

/**
 * Hovering a product card lifts it with GSAP and hands its image to the shared
 * Three.js scene, which tilts it towards the pointer under a soft sheen while
 * flour dust rises from it.
 */
export function useProductHover(cardRef, imgRef) {
  useEffect(() => {
    const card = cardRef.current
    const img = imgRef.current
    if (!card || !img || !wanted()) return

    card.dataset.hover3d = ''
    let hovering = false
    let scene = null

    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200))
    idle(() => loadScene())

    const enter = (event) => {
      if (event.pointerType !== 'mouse') return
      hovering = true
      // Lift the card above the 3D canvas: the picture shows through its picture area, under the badge.
      gsap.set(card, { zIndex: 4 })
      gsap.to(card, { y: -6, scale: 1.015, boxShadow: LIFT_SHADOW, duration: 0.45, ease: 'power3.out', overwrite: 'auto' })
      const uv = pointerUv(event, img)
      loadScene().then((s) => {
        if (!s || !hovering) return
        scene = s
        scene.enter(card, img, uv)
      })
    }
    const move = (event) => {
      if (hovering && scene) scene.move(card, pointerUv(event, img))
    }
    const leave = () => {
      hovering = false
      gsap.to(card, {
        y: 0, scale: 1, boxShadow: REST_SHADOW, duration: 0.55, ease: 'power2.out', overwrite: 'auto',
        onComplete: () => { if (!hovering) gsap.set(card, { clearProps: 'zIndex' }) },
      })
      scene?.leave(card)
    }

    card.addEventListener('pointerenter', enter)
    card.addEventListener('pointermove', move)
    card.addEventListener('pointerleave', leave)
    return () => {
      card.removeEventListener('pointerenter', enter)
      card.removeEventListener('pointermove', move)
      card.removeEventListener('pointerleave', leave)
      // Clicking a card navigates away mid-hover: drop its 3D copy at once.
      scene?.release(card)
      gsap.killTweensOf(card)
      gsap.set(card, { clearProps: 'transform,boxShadow,zIndex' })
      delete card.dataset.hover3d
    }
  }, [cardRef, imgRef])
}
