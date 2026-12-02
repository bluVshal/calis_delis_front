import gsap from 'gsap'
import * as THREE from 'three'

// One transparent WebGL canvas covers the viewport, above the page and below
// the sticky header. While a card is hovered, a 3D copy of its image is drawn
// exactly over the real one (which is hidden), so the image itself seems to
// come alive. Only the hovered cards are drawn, and the loop stops when none are.

const FOV = 30
const PARTICLES = 70
const CARD_RADIUS = 13 // the card's 14px corner, inside its 1px border

// Everything is cut off at the card's picture area (its "frame"), in screen space,
// with the card's rounded top corners: the 3D picture moves inside its frame and
// never spills over the card. uFrame is left, bottom, width, height in device pixels.
const frameMask = /* glsl */ `
  uniform vec4 uFrame;
  uniform float uRadius;
  uniform float uPixelRatio;
  float frameMask() {
    vec2 size = uFrame.zw / uPixelRatio;
    vec2 px = (gl_FragCoord.xy - uFrame.xy) / uPixelRatio - size * 0.5;
    float radius = px.y > 0.0 ? uRadius : 0.0; // only the top corners are rounded
    vec2 q = abs(px) - (size * 0.5 - radius);
    float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    return 1.0 - smoothstep(-0.5, 0.5, edge * uPixelRatio);
  }
`

const planeVertex = /* glsl */ `
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Grow a little while hovered, so tilting never opens a gap at the frame's edges.
    vec3 p = position * vec3(1.0 + 0.07 * uHover, 1.0 + 0.07 * uHover, 1.0);
    // A soft dome, plus a slow ripple spreading from the pointer.
    float dome = sin(3.14159 * uv.x) * sin(3.14159 * uv.y);
    float d = distance(uv, uMouse);
    float ripple = sin(d * 16.0 - uTime * 3.5) * exp(-d * 4.0);
    p.z += uHover * (28.0 + 20.0 * dome + 4.0 * ripple);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const planeFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHover;
  uniform vec2 uMouse;
  varying vec2 vUv;
  ${frameMask}
  void main() {
    // Drift slightly with the pointer: a touch of parallax.
    vec2 uv = vUv + (uMouse - 0.5) * 0.02 * uHover;
    vec3 color = texture2D(uMap, uv).rgb;

    // A soft warm sheen that follows the pointer, like light on a glaze.
    float sheen = smoothstep(0.4, 0.0, distance(vUv, uMouse));
    color += vec3(1.0, 0.92, 0.78) * sheen * 0.1 * uHover;

    gl_FragColor = vec4(color, frameMask());
  }
`

const dustVertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uSize;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vTint;
  void main() {
    // Each speck rises from the lower half of the image and fades out above it.
    float t = fract(aSeed.x + uTime * (0.10 + aSeed.y * 0.16));
    vec3 p = vec3(
      (aSeed.z - 0.5) * uSize.x * 0.95 + sin(uTime * 1.3 + aSeed.x * 40.0) * 10.0,
      -uSize.y * 0.25 + t * uSize.y * 0.95,
      40.0 + aSeed.w * 70.0
    );
    vAlpha = uHover * smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.6, 1.0, t));
    vTint = aSeed.y;
    gl_PointSize = (2.5 + aSeed.w * 4.5) * uPixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const dustFragment = /* glsl */ `
  varying float vAlpha;
  varying float vTint;
  ${frameMask}
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d) * vAlpha * frameMask();
    // Flour white, honey gold and a little napolitaine pink.
    vec3 flour = vec3(1.0, 0.98, 0.93);
    vec3 honey = vec3(0.96, 0.78, 0.45);
    vec3 glaze = vec3(0.95, 0.65, 0.71);
    vec3 color = vTint < 0.6 ? flour : vTint < 0.85 ? honey : glaze;
    gl_FragColor = vec4(color, a * 0.9);
  }
`

let instance = null

/** The shared scene; throws when WebGL isn't available. */
export function getScene() {
  instance ??= createScene()
  return instance
}

function createScene() {
  const canvas = document.createElement('canvas')
  canvas.className = 'hover3d-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  document.body.append(canvas)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000)
  const geometry = new THREE.PlaneGeometry(1, 1, 40, 28)
  const dustGeometry = new THREE.BufferGeometry()
  const seeds = new Float32Array(PARTICLES * 4).map(() => Math.random())
  dustGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PARTICLES * 3), 3))

  const textures = new Map()
  const items = new Map() // card element → its 3D copy
  const clock = new THREE.Clock()
  let width = 0
  let height = 0
  let running = false

  // One world unit is one CSS pixel on the plane z = 0.
  function resize() {
    width = window.innerWidth
    height = window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.position.z = height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    camera.updateProjectionMatrix()
    for (const item of items.values()) item.dust.material.uniforms.uPixelRatio.value = renderer.getPixelRatio()
  }
  resize()
  window.addEventListener('resize', resize)

  /** The card's image drawn onto a canvas, or null if it can't be used yet. */
  function textureFor(img) {
    const src = img.currentSrc || img.src
    if (textures.has(src)) return textures.get(src)
    if (!img.complete || !img.naturalWidth) return null
    const rect = img.getBoundingClientRect()
    const w = 1024
    const h = Math.round((w * rect.height) / rect.width)
    const source = document.createElement('canvas')
    source.width = w
    source.height = h
    const ctx = source.getContext('2d')
    try {
      ctx.drawImage(img, 0, 0, w, h)
      ctx.getImageData(0, 0, 1, 1) // throws for a cross-origin image WebGL couldn't use
    } catch {
      return null
    }
    const texture = new THREE.CanvasTexture(source)
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
    textures.set(src, texture)
    return texture
  }

  function createItem(card, img, texture) {
    const uniforms = {
      uMap: { value: texture },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uSize: { value: new THREE.Vector2(1, 1) },
      uFrame: { value: new THREE.Vector4(0, 0, 1, 1) },
      uRadius: { value: CARD_RADIUS },
      uPixelRatio: { value: renderer.getPixelRatio() },
    }
    const plane = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms, vertexShader: planeVertex, fragmentShader: planeFragment, transparent: true,
    }))
    const dust = new THREE.Points(dustGeometry, new THREE.ShaderMaterial({
      uniforms, vertexShader: dustVertex, fragmentShader: dustFragment, transparent: true, depthWrite: false,
    }))
    dust.frustumCulled = false // the specks are placed in the shader
    const group = new THREE.Group()
    group.add(plane, dust)
    scene.add(group)
    return { card, img, group, plane, dust, uniforms, leaving: false, shown: false }
  }

  function place(item) {
    const r = item.img.getBoundingClientRect()
    item.group.position.set(r.left + r.width / 2 - width / 2, -(r.top + r.height / 2 - height / 2), 0)
    item.plane.scale.set(r.width, r.height, 1)
    item.uniforms.uSize.value.set(r.width, r.height)
    // The frame in the drawing buffer's pixels, which count up from the bottom.
    const dpr = renderer.getPixelRatio()
    item.uniforms.uFrame.value.set(r.left * dpr, (height - r.bottom) * dpr, r.width * dpr, r.height * dpr)
  }

  function remove(card) {
    const item = items.get(card)
    if (!item) return
    gsap.killTweensOf([item.uniforms.uHover, item.uniforms.uMouse.value, item.group.rotation])
    item.img.style.visibility = ''
    item.plane.material.dispose()
    item.dust.material.dispose()
    scene.remove(item.group)
    items.delete(card)
  }

  function render() {
    const elapsed = clock.getElapsedTime()
    for (const item of items.values()) {
      item.uniforms.uTime.value = elapsed
      place(item)
    }
    renderer.render(scene, camera)
    // Hide the real image in the same frame its 3D copy first appears.
    for (const item of items.values()) {
      if (!item.shown) { item.img.style.visibility = 'hidden'; item.shown = true }
    }
    if (items.size === 0) stop()
  }

  function start() {
    if (running) return
    running = true
    gsap.ticker.add(render)
  }
  function stop() {
    running = false
    gsap.ticker.remove(render)
  }

  return {
    enter(card, img, uv) {
      let item = items.get(card)
      if (!item) {
        const texture = textureFor(img)
        if (!texture) return
        item = createItem(card, img, texture)
        items.set(card, item)
        place(item)
      }
      item.leaving = false
      gsap.to(item.uniforms.uHover, { value: 1, duration: 0.8, ease: 'power3.out', overwrite: true })
      this.move(card, uv)
      start()
    },

    move(card, uv) {
      const item = items.get(card)
      if (!item || item.leaving) return
      // Lean away from the pointer, as if pressed where the cursor is.
      gsap.to(item.group.rotation, { x: -(uv.y - 0.5) * 0.35, y: (uv.x - 0.5) * 0.45, duration: 0.6, ease: 'power3.out', overwrite: true })
      gsap.to(item.uniforms.uMouse.value, { x: uv.x, y: uv.y, duration: 0.4, ease: 'power2.out', overwrite: true })
    },

    leave(card) {
      const item = items.get(card)
      if (!item) return
      item.leaving = true
      gsap.to(item.uniforms.uHover, { value: 0, duration: 0.55, ease: 'power2.inOut', overwrite: true })
      gsap.to(item.group.rotation, {
        x: 0, y: 0, duration: 0.55, ease: 'power2.inOut', overwrite: true,
        onComplete: () => { if (item.leaving) remove(card) },
      })
    },

    release: remove,
  }
}
