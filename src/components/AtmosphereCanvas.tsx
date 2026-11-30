import { useEffect, useRef } from 'react'
import { BASE_PATH } from '../lib/basePath'

interface AtmosphereCanvasProps {
  reduced: boolean
  hoveredId?: string | null
}

interface FogBlob {
  x0: number   // start x fraction (0..1)
  y: number    // vertical position (px)
  speed: number
  radius: number
  phase: number
}

// ── Static star field ───────────────────────────────────────────────────────
interface Star { x: number; y: number; r: number; bPhase: number; bSpeed: number }

function makeStars(w: number, h: number, seed: number): Star[] {
  let s = seed >>> 0
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
  return Array.from({ length: 160 }, () => ({
    x: rnd() * w,
    y: rnd() * h * 0.65,
    r: 0.5 + rnd() * 1.2,
    bPhase: rnd() * Math.PI * 2,
    bSpeed: 0.008 + rnd() * 0.014,
  }))
}

// ── Dead tree silhouette (left or right side) ──────────────────────────────
function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  flip: boolean,
  h: number,
) {
  ctx.save()
  if (flip) { ctx.scale(-1, 1); ctx.translate(-2 * x, 0) }
  ctx.fillStyle = 'rgba(4,4,14,0.92)'
  ctx.strokeStyle = 'rgba(4,4,14,0.92)'

  const trunkH = h * 0.45
  const trunkW = 14

  // trunk
  ctx.beginPath()
  ctx.moveTo(x - trunkW / 2, groundY)
  ctx.quadraticCurveTo(x - trunkW, groundY - trunkH * 0.5, x - 4, groundY - trunkH)
  ctx.quadraticCurveTo(x + 4, groundY - trunkH * 0.5, x + trunkW / 2, groundY)
  ctx.fill()

  // branches — radiating gnarled arms
  const branches = [
    { angle: -1.2, len: h * 0.26, thick: 7 },
    { angle: -0.5, len: h * 0.32, thick: 8 },
    { angle:  0.3, len: h * 0.22, thick: 6 },
    { angle: -0.9, len: h * 0.18, thick: 5, startFrac: 0.6 },
    { angle: -1.5, len: h * 0.14, thick: 4, startFrac: 0.75 },
    { angle:  0.5, len: h * 0.16, thick: 5, startFrac: 0.55 },
  ]
  for (const b of branches) {
    const sf = b.startFrac ?? 0.5
    const bx = x + Math.cos(b.angle - Math.PI / 2) * 4
    const by = groundY - trunkH * sf
    ctx.beginPath()
    ctx.moveTo(bx, by)
    const ex = bx + Math.cos(b.angle) * b.len
    const ey = by + Math.sin(b.angle) * b.len
    ctx.quadraticCurveTo(bx + Math.cos(b.angle) * b.len * 0.5, by + Math.sin(b.angle) * b.len * 0.4, ex, ey)
    ctx.lineWidth = b.thick
    ctx.lineCap = 'round'
    ctx.stroke()
    // sub-branches
    for (let j = 0; j < 2; j++) {
      const frac = 0.5 + j * 0.3
      const sx2 = bx + Math.cos(b.angle) * b.len * frac
      const sy2 = by + Math.sin(b.angle) * b.len * frac
      const offset = (j % 2 === 0 ? 0.5 : -0.5)
      ctx.beginPath()
      ctx.moveTo(sx2, sy2)
      ctx.lineTo(sx2 + Math.cos(b.angle + offset) * b.len * 0.28, sy2 + Math.sin(b.angle + offset) * b.len * 0.28)
      ctx.lineWidth = Math.max(b.thick - 3, 1.5)
      ctx.stroke()
    }
  }
  ctx.restore()
}

// ── Crow silhouette ────────────────────────────────────────────────────────
function drawCrow(ctx: CanvasRenderingContext2D, x: number, y: number, wingFrac: number) {
  const flapY = Math.sin(wingFrac * Math.PI * 2) * 6
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = 'rgba(4,5,14,0.88)'
  ctx.beginPath()
  // body
  ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  // left wing
  ctx.beginPath()
  ctx.moveTo(-2, 0)
  ctx.quadraticCurveTo(-18, -10 - flapY, -24, -2 + flapY)
  ctx.quadraticCurveTo(-14, 4, -2, 2)
  ctx.fill()
  // right wing
  ctx.beginPath()
  ctx.moveTo(2, 0)
  ctx.quadraticCurveTo(18, -10 - flapY, 24, -2 + flapY)
  ctx.quadraticCurveTo(14, 4, 2, 2)
  ctx.fill()
  ctx.restore()
}

export function AtmosphereCanvas({ reduced, hoveredId }: AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let t = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0, h = 0
    let blobs: FogBlob[] = []
    let stars: Star[] = []
    let moonSprite: HTMLCanvasElement | null = null

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      stars = makeStars(w, h, 7919)

      // fog sits low, drifts slowly across the ground level
      blobs = Array.from({ length: 7 }, (_, i) => ({
        x0: i / 7,
        y: h * (0.62 + 0.08 * (i % 3)),
        speed: 0.000055 + 0.00003 * (i % 3),
        radius: 260 + i * 60,
        phase: i * 1.4,
      }))
    }
    resize()
    window.addEventListener('resize', resize)

    // Moon photo: crop to the disk, tint warm to match the sky, feather the edge.
    const moonImg = new Image()
    moonImg.onload = () => {
      const size = 512
      const off = document.createElement('canvas')
      off.width = size
      off.height = size
      const o = off.getContext('2d')
      if (!o) return
      o.beginPath()
      o.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
      o.clip()
      o.filter = 'brightness(1.2) contrast(1.05)'
      o.drawImage(moonImg, 100, 117, 624, 624, 0, 0, size, size)
      o.filter = 'none'
      o.globalCompositeOperation = 'source-atop'
      o.fillStyle = 'rgba(255,214,140,0.36)'
      o.fillRect(0, 0, size, size)
      o.globalCompositeOperation = 'destination-out'
      const feather = o.createRadialGradient(size / 2, size / 2, size * 0.43, size / 2, size / 2, size / 2)
      feather.addColorStop(0, 'rgba(0,0,0,0)')
      feather.addColorStop(1, 'rgba(0,0,0,0.9)')
      o.fillStyle = feather
      o.fillRect(0, 0, size, size)
      moonSprite = off
      if (reduced) {
        draw() // static mode draws one frame only, so redraw now the image is ready
        cancelAnimationFrame(raf)
      }
    }
    moonImg.src = `${BASE_PATH}/moon.png`

    const groundY = () => h * 0.6  // canvas horizon line

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      // ── Stars (twinkle) ──────────────────────────────────────────────────
      for (const st of stars) {
        const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * st.bSpeed + st.bPhase))
        ctx.beginPath()
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(220,225,255,${alpha.toFixed(2)})`
        ctx.fill()
      }

      // ── Moon: large warm amber-cream disk, atmospheric haze ring, cloud wisps
      const mx = w * 0.72
      const my = h * 0.14
      const mr = Math.min(w, h) * 0.085

      // outermost diffuse sky-glow (amber tint, like light pollution from the moon)
      const skyGlow = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 10)
      skyGlow.addColorStop(0,   'rgba(255,220,130,0.14)')
      skyGlow.addColorStop(0.3, 'rgba(240,200,100,0.07)')
      skyGlow.addColorStop(0.7, 'rgba(200,170,80,0.03)')
      skyGlow.addColorStop(1,   'rgba(180,150,60,0)')
      ctx.fillStyle = skyGlow
      ctx.fillRect(mx - mr * 10, my - mr * 10, mr * 20, mr * 20)

      // atmospheric haze ring (thick soft band, slightly desaturated)
      const hazeRing = ctx.createRadialGradient(mx, my, mr * 1.1, mx, my, mr * 3.4)
      hazeRing.addColorStop(0,   'rgba(240,215,140,0.0)')
      hazeRing.addColorStop(0.25,'rgba(240,215,140,0.13)')
      hazeRing.addColorStop(0.55,'rgba(220,195,120,0.07)')
      hazeRing.addColorStop(1,   'rgba(200,175,100,0)')
      ctx.fillStyle = hazeRing
      ctx.beginPath()
      ctx.arc(mx, my, mr * 3.4, 0, Math.PI * 2)
      ctx.fill()

      // moon disk: the photo (cropped, warm-tinted, feathered) once loaded,
      // else a plain gradient disk
      if (moonSprite) {
        ctx.drawImage(moonSprite, mx - mr, my - mr, mr * 2, mr * 2)
      } else {
        const moonGrad = ctx.createRadialGradient(
          mx - mr * 0.28, my - mr * 0.22, mr * 0.1,
          mx, my, mr
        )
        moonGrad.addColorStop(0,   'rgba(255,248,220,1)')
        moonGrad.addColorStop(0.72,'rgba(230,208,148,0.98)')
        moonGrad.addColorStop(1,   'rgba(190,162,98,0.88)')
        ctx.beginPath()
        ctx.arc(mx, my, mr, 0, Math.PI * 2)
        ctx.fillStyle = moonGrad
        ctx.fill()
      }

      // drifting cloud wisps across the moon (slow, transparent)
      const cloudOffset = (t * 0.00018) % 1.0
      ctx.save()
      ctx.globalAlpha = 0.13
      ctx.fillStyle = 'rgba(220,210,180,1)'
      for (let ci = 0; ci < 3; ci++) {
        const cx2 = mx - mr * 1.6 + ((cloudOffset + ci * 0.33) % 1.0) * mr * 3.2
        const cy2 = my + (ci - 1) * mr * 0.28
        ctx.beginPath()
        ctx.ellipse(cx2, cy2, mr * 0.55, mr * 0.12, 0.1, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      // ── Dead trees silhouettes (left and right edges) ───────────────────
      const gy = groundY()
      // (the left-hand tree comes from the cemetery silhouette image)
      drawTree(ctx, w * 0.92, gy, true, h)
      // second smaller trees flanking
      ctx.save()
      ctx.globalAlpha = 0.65
      drawTree(ctx, w * 0.82, gy + 20, true, h * 0.72)
      ctx.restore()

      // ── Ground horizon mist (heavy band at groundY) ──────────────────────
      const horizGlow = ctx.createLinearGradient(0, gy - 60, 0, gy + 80)
      horizGlow.addColorStop(0, 'rgba(100,120,180,0)')
      horizGlow.addColorStop(0.4, 'rgba(100,120,180,0.1)')
      horizGlow.addColorStop(0.7, 'rgba(80,100,160,0.18)')
      horizGlow.addColorStop(1, 'rgba(60,80,140,0)')
      ctx.fillStyle = horizGlow
      ctx.fillRect(0, gy - 60, w, 140)

      // ── Drifting fog blobs (ground level) ───────────────────────────────
      for (const b of blobs) {
        const x = ((b.x0 + t * b.speed) % 1.4 - 0.2) * w
        const y = b.y + Math.sin(t * b.speed * 4 + b.phase) * 20
        const g = ctx.createRadialGradient(x, y, 0, x, y, b.radius)
        g.addColorStop(0, 'rgba(140,160,220,0.09)')
        g.addColorStop(0.5, 'rgba(120,140,200,0.04)')
        g.addColorStop(1, 'rgba(100,120,180,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - b.radius, y - b.radius, b.radius * 2, b.radius * 2)
      }

      // ── Hovered tombstone: brighter fog puff ────────────────────────────
      const hoveredEl = hoveredId ? document.getElementById(`tombstone-${hoveredId}`) : null
      if (hoveredEl) {
        const r = hoveredEl.getBoundingClientRect()
        const hx = r.left + r.width / 2
        const hy = r.top + r.height / 2
        const rad = Math.max(r.width, r.height) * 1.4
        const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, rad)
        g.addColorStop(0, 'rgba(160,180,255,0.14)')
        g.addColorStop(1, 'rgba(140,160,240,0)')
        ctx.fillStyle = g
        ctx.fillRect(hx - rad, hy - rad, rad * 2, rad * 2)
        // extra crow near hovered stone
        const cx = hx + Math.cos(t * 0.03) * 80
        drawCrow(ctx, cx, hy - 60, t * 0.04)
      }

      // ── Ambient crows crossing the sky ──────────────────────────────────
      const c1x = ((t * 0.0022) % 1.2 - 0.1) * w
      drawCrow(ctx, c1x, h * 0.22, t * 0.035)
      const c2x = ((t * 0.0016 + 0.5) % 1.2 - 0.1) * w
      drawCrow(ctx, c2x, h * 0.30, t * 0.028)

      t++
      raf = requestAnimationFrame(draw)
    }

    if (reduced) {
      draw()
      cancelAnimationFrame(raf)
    } else {
      raf = requestAnimationFrame(draw)
    }

    return () => {
      moonImg.onload = null
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reduced, hoveredId])

  return <canvas ref={canvasRef} className="atmosphere" aria-hidden="true" />
}
