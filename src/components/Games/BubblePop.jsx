import { useEffect, useRef, useState, useCallback } from 'react'

const BALLOON_COLORS = ['#f87171','#fb923c','#fbbf24','#4ade80','#60a5fa','#a78bfa','#f472b6','#34d399','#e879f9']
const FACES = ['😄','🥰','😎','🤩','😋','🥳','😊','🤗','😁']

const DIFF_CONFIG = {
  easy:   { spawnRate: 0.014, speedMin: 0.6, speedRange: 0.7, radMin: 32, radRange: 22, questionEvery: 3 },
  medium: { spawnRate: 0.022, speedMin: 1.1, speedRange: 1.3, radMin: 26, radRange: 24, questionEvery: 5 },
  hard:   { spawnRate: 0.040, speedMin: 1.8, speedRange: 1.8, radMin: 16, radRange: 16, questionEvery: 8 },
}

function makeBalloon(id, canvasW, canvasH, diff) {
  const rx = diff.radMin + Math.random() * diff.radRange
  const ry = rx * 1.28
  const isGolden = Math.random() < 0.07
  const color = isGolden ? '#fbbf24' : BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)]
  return {
    id,
    x: rx + Math.random() * (canvasW - rx * 2),
    y: canvasH + ry + 55,
    rx, ry,
    vx: (Math.random() - 0.5) * 1.0,
    vy: -(diff.speedMin + Math.random() * diff.speedRange),
    color,
    face: FACES[Math.floor(Math.random() * FACES.length)],
    isGolden,
    popped: false,
  }
}

function spawnPop(x, y, color) {
  const count = 12
  return {
    x, y,
    particles: Array.from({ length: count }, (_, i) => ({
      angle: (i / count) * Math.PI * 2 + Math.random() * 0.4,
      speed: 2.5 + Math.random() * 3,
      dist: 0,
      r: 4 + Math.random() * 4,
      color: [color, '#fff', '#fbbf24', '#f9a8d4'][Math.floor(Math.random() * 4)],
      life: 22 + Math.floor(Math.random() * 14),
      maxLife: 36,
    })),
  }
}

function drawScene(ctx, canvasW, canvasH, balloons, pops, score, difficulty, frame) {
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, canvasH)
  grad.addColorStop(0, '#dbeafe')
  grad.addColorStop(1, '#ede9fe')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, canvasW, canvasH)

  // Drifting clouds
  const clouds = [
    { x: 60,  y: 38, w: 90,  h: 32 },
    { x: 240, y: 22, w: 110, h: 36 },
    { x: 420, y: 50, w: 80,  h: 28 },
    { x: 160, y: 70, w: 70,  h: 24 },
  ]
  clouds.forEach((c, i) => {
    const drift = ((frame * 0.3 + i * 80) % (canvasW + c.w + 60)) - c.w - 20
    ctx.beginPath()
    ctx.ellipse(drift + c.w * 0.3, c.y, c.w * 0.3, c.h * 0.5, 0, 0, Math.PI * 2)
    ctx.ellipse(drift + c.w * 0.6, c.y - c.h * 0.1, c.w * 0.4, c.h * 0.6, 0, 0, Math.PI * 2)
    ctx.ellipse(drift + c.w * 0.85, c.y + c.h * 0.05, c.w * 0.28, c.h * 0.45, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fill()
  })

  // Balloons
  balloons.forEach(b => {
    if (b.popped) return
    const stringWave = Math.sin(frame * 0.04 + b.id * 1.3) * 7

    // String
    ctx.beginPath()
    ctx.moveTo(b.x, b.y + b.ry + 3)
    ctx.quadraticCurveTo(b.x + stringWave, b.y + b.ry + 30, b.x, b.y + b.ry + 55)
    ctx.strokeStyle = b.color + 'aa'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Balloon body
    ctx.beginPath()
    ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = b.color + 'e8'
    ctx.fill()
    ctx.strokeStyle = b.color
    ctx.lineWidth = 2
    ctx.stroke()

    // Bottom knot
    ctx.beginPath()
    ctx.moveTo(b.x - 5, b.y + b.ry - 2)
    ctx.lineTo(b.x + 5, b.y + b.ry - 2)
    ctx.lineTo(b.x, b.y + b.ry + 7)
    ctx.closePath()
    ctx.fillStyle = b.color
    ctx.fill()

    // Shine highlight
    ctx.beginPath()
    ctx.ellipse(b.x - b.rx * 0.3, b.y - b.ry * 0.28, b.rx * 0.26, b.ry * 0.17, -0.4, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.52)'
    ctx.fill()

    // Face / golden star
    const faceSize = Math.round(b.rx * 1.1)
    ctx.font = `${faceSize}px serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(b.isGolden ? '⭐' : b.face, b.x, b.y + 1)

    // Golden glow ring
    if (b.isGolden) {
      ctx.beginPath()
      ctx.ellipse(b.x, b.y, b.rx + 5, b.ry + 5, 0, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(251,191,36,0.6)'
      ctx.lineWidth = 3
      ctx.stroke()
    }
  })

  // Pop confetti
  pops.forEach(pop => {
    pop.particles.forEach(p => {
      p.dist += p.speed
      p.life--
      if (p.life <= 0) return
      const alpha = p.life / p.maxLife
      const px = pop.x + Math.cos(p.angle) * p.dist
      const py = pop.y + Math.sin(p.angle) * p.dist
      ctx.beginPath()
      ctx.arc(px, py, p.r * alpha, 0, Math.PI * 2)
      const hex = Math.floor(alpha * 255).toString(16).padStart(2, '0')
      ctx.fillStyle = p.color + hex
      ctx.fill()
    })
  })

  // Score
  ctx.fillStyle = '#3730a3'
  ctx.font = 'bold 22px system-ui'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText(`🎈 ${score}`, 16, 16)

  const label = difficulty === 'easy' ? '🐢' : difficulty === 'hard' ? '🚀' : '🐇'
  ctx.fillStyle = 'rgba(55,48,163,0.45)'
  ctx.font = '15px system-ui'
  ctx.textAlign = 'right'
  ctx.fillText(label, canvasW - 14, 20)
}

export function BubblePop({ onNeedQuestion, difficulty = 'medium' }) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    balloons: [], nextId: 0, score: 0, frameId: null,
    totalPopped: 0, pops: [], frame: 0,
  })
  const diffRef = useRef(DIFF_CONFIG[difficulty] ?? DIFF_CONFIG.medium)
  const [score, setScore] = useState(0)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)

  const loop = useCallback(() => {
    if (pausedRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const s = stateRef.current
    const diff = diffRef.current
    s.frame++

    // Spawn
    if (Math.random() < diff.spawnRate) {
      s.balloons.push(makeBalloon(s.nextId++, canvas.width, canvas.height, diff))
    }

    // Move & cull
    s.balloons = s.balloons.filter(b => b.y + b.ry > -80 && !b.popped)
    s.balloons.forEach(b => {
      b.x += b.vx
      b.y += b.vy
      if (b.x - b.rx < 0 || b.x + b.rx > canvas.width) b.vx *= -1
    })

    // Clean finished pops
    s.pops = s.pops.filter(pop => pop.particles.some(p => p.life > 0))

    drawScene(ctx, canvas.width, canvas.height, s.balloons, s.pops, s.score, difficulty, s.frame)
    s.frameId = requestAnimationFrame(loop)
  }, [difficulty])

  useEffect(() => {
    diffRef.current = DIFF_CONFIG[difficulty] ?? DIFF_CONFIG.medium
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight }
    resize()
    window.addEventListener('resize', resize)
    stateRef.current.frameId = requestAnimationFrame(loop)
    return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(stateRef.current.frameId) }
  }, [loop, difficulty])

  const handleClick = useCallback((e) => {
    if (pausedRef.current) return
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const cx = (e.clientX ?? e.touches?.[0]?.clientX) - rect.left
    const cy = (e.clientY ?? e.touches?.[0]?.clientY) - rect.top
    const s = stateRef.current
    let popped = false
    s.balloons.forEach(b => {
      if (b.popped) return
      // Hit test against oval
      const dx = (cx - b.x) / b.rx
      const dy = (cy - b.y) / b.ry
      if (dx * dx + dy * dy < 1.1) {
        b.popped = true
        const pts = b.isGolden ? 3 : 1
        s.score += pts
        s.totalPopped++
        s.pops.push(spawnPop(b.x, b.y, b.color))
        popped = true
      }
    })
    if (popped) {
      setScore(s.score)
      if (s.totalPopped > 0 && s.totalPopped % diffRef.current.questionEvery === 0) {
        pausedRef.current = true
        setPaused(true)
        cancelAnimationFrame(s.frameId)
        onNeedQuestion(() => {
          pausedRef.current = false
          setPaused(false)
          s.frameId = requestAnimationFrame(loop)
        })
      }
    }
  }, [loop, onNeedQuestion])

  return (
    <div className="relative w-full h-full select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full touch-none cursor-pointer"
        onClick={handleClick}
        onTouchStart={handleClick}
      />
      {/* Golden balloon hint */}
      <div className="absolute bottom-2 right-3 text-xs text-indigo-400 font-medium opacity-70">
        ⭐ golden = 3pts
      </div>
      {paused && (
        <div
          className="absolute inset-0 bg-white/60 flex items-center justify-center"
          style={{ backdropFilter: 'blur(3px)' }}
        >
          <div
            className="text-2xl font-bold text-indigo-600 animate-pulse rounded-2xl px-6 py-4"
            style={{ background: 'rgba(255,255,255,0.9)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
          >
            ✏️ Question time!
          </div>
        </div>
      )}
    </div>
  )
}
