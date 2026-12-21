import { useEffect, useRef, useState, useCallback } from 'react'

// ─── Config ───────────────────────────────────────────────────────────────────

const FOOD_EMOJIS = ['🍕', '🐟', '🍔', '🌮', '🍩', '🍉', '🌭', '🧁', '🍦', '🍟', '🎂', '🫐', '🍗', '🥩']
const YUCKY_EMOJIS = ['🧪', '💊', '🥾', '🧅', '🪳']

const DIFF_CONFIG = {
  easy:   { spawnMs: 2200, fallMs: 4500, questionEvery: 3, maxObjects: 5 },
  medium: { spawnMs: 1600, fallMs: 3200, questionEvery: 2, maxObjects: 6 },
  hard:   { spawnMs: 1100, fallMs: 2200, questionEvery: 1, maxObjects: 6 },
}

// Sizes in px, so catching matches what's on screen at any width
const DINO_WIDTH   = 160
const FOOD_SIZE    = 52
const CATCH_REACH  = 70   // generous for good food
const YUCKY_REACH  = 50   // easier to dodge

const STYLE_ID = 'dino-feed-styles'

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = `
    @keyframes dino-bob {
      0%, 100% { transform: translateY(0px); }
      50%       { transform: translateY(-8px); }
    }
    @keyframes dino-chomp {
      0%   { transform: translateY(0px) scaleX(1); }
      20%  { transform: translateY(-4px) scaleX(1.06); }
      50%  { transform: translateY(2px) scaleX(0.96); }
      80%  { transform: translateY(-3px) scaleX(1.04); }
      100% { transform: translateY(0px) scaleX(1); }
    }
    @keyframes dino-happy {
      0%   { transform: translateY(0px) rotate(0deg); }
      15%  { transform: translateY(-12px) rotate(-8deg); }
      30%  { transform: translateY(-6px) rotate(8deg); }
      45%  { transform: translateY(-14px) rotate(-6deg); }
      60%  { transform: translateY(-4px) rotate(6deg); }
      80%  { transform: translateY(-8px) rotate(-4deg); }
      100% { transform: translateY(0px) rotate(0deg); }
    }
    @keyframes dino-shake {
      0%   { transform: translateX(0px); }
      15%  { transform: translateX(-12px); }
      30%  { transform: translateX(12px); }
      45%  { transform: translateX(-10px); }
      60%  { transform: translateX(10px); }
      75%  { transform: translateX(-6px); }
      90%  { transform: translateX(6px); }
      100% { transform: translateX(0px); }
    }
    @keyframes food-fall {
      from { top: -80px; }
      to   { top: 110%; }
    }
    @keyframes sparkle-pop {
      0%   { transform: scale(0) rotate(0deg); opacity: 1; }
      60%  { transform: scale(1.4) rotate(180deg); opacity: 1; }
      100% { transform: scale(0) rotate(360deg); opacity: 0; }
    }
    @keyframes miss-puff {
      0%   { opacity: 1; transform: scale(1) translateY(0); }
      100% { opacity: 0; transform: scale(1.5) translateY(-24px); }
    }
  `
  document.head.appendChild(el)
}

// ─── Sparkles overlay ─────────────────────────────────────────────────────────

function Sparkles() {
  const positions = [
    { top: '15%', left: '10%' }, { top: '10%', left: '30%' }, { top: '20%', left: '55%' },
    { top: '8%',  left: '70%' }, { top: '25%', left: '85%' }, { top: '35%', left: '20%' },
    { top: '30%', left: '75%' }, { top: '18%', left: '45%' },
  ]
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {positions.map((pos, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: pos.top,
            left: pos.left,
            fontSize: `${20 + (i % 3) * 8}px`,
            animation: `sparkle-pop 0.7s ease-out ${i * 80}ms both`,
          }}
        >
          {['⭐', '✨', '🌟', '💫'][i % 4]}
        </div>
      ))}
    </div>
  )
}

// ─── Dino SVG ─────────────────────────────────────────────────────────────────

function DinoSVG({ state, flipped }) {
  const jawOpen = state !== 'chomp'

  const animStyle = {
    idle:  { animation: 'dino-bob 2s ease-in-out infinite' },
    chomp: { animation: 'dino-chomp 0.4s ease-in-out' },
    happy: { animation: 'dino-happy 0.8s ease-in-out' },
    shake: { animation: 'dino-shake 0.5s ease-in-out' },
  }[state] ?? {}

  return (
    <div style={{ display: 'inline-block', transform: flipped ? 'scaleX(-1)' : 'none' }}>
    <div style={{ ...animStyle, transformOrigin: 'bottom center' }}>
      <svg
        width="160"
        height="200"
        viewBox="0 0 180 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.25))' }}
      >
        <ellipse cx="28" cy="158" rx="28" ry="14" fill="#4ade80" transform="rotate(-25 28 158)" />
        <ellipse cx="14" cy="170" rx="16" ry="9"  fill="#22c55e" transform="rotate(-35 14 170)" />
        <ellipse cx="95" cy="148" rx="58" ry="52" fill="#4ade80" />
        <ellipse cx="98" cy="158" rx="34" ry="30" fill="#86efac" />
        <polygon points="80,100 74,82 86,100"  fill="#16a34a" />
        <polygon points="96,93 90,72 102,93"   fill="#16a34a" />
        <polygon points="112,97 106,78 118,97" fill="#16a34a" />
        <ellipse cx="52"  cy="162" rx="12" ry="8" fill="#22c55e" transform="rotate(30 52 162)" />
        <ellipse cx="44"  cy="170" rx="7"  ry="5" fill="#16a34a" transform="rotate(30 44 170)" />
        <ellipse cx="138" cy="162" rx="12" ry="8" fill="#22c55e" transform="rotate(-30 138 162)" />
        <ellipse cx="146" cy="170" rx="7"  ry="5" fill="#16a34a" transform="rotate(-30 146 170)" />
        <rect x="62"  y="190" width="22" height="26" rx="10" fill="#22c55e" />
        <rect x="96"  y="192" width="22" height="24" rx="10" fill="#22c55e" />
        <ellipse cx="73"  cy="216" rx="16" ry="7" fill="#16a34a" />
        <ellipse cx="107" cy="216" rx="16" ry="7" fill="#16a34a" />
        <rect x="82" y="88" width="36" height="36" rx="14" fill="#4ade80" />
        <ellipse cx="105" cy="72" rx="44" ry="38" fill="#4ade80" />
        <rect x="118" y="68" width="46" height="20" rx="8" fill="#4ade80" />
        <rect
          x="118"
          y={jawOpen ? 88 : 80}
          width="42"
          height="16"
          rx="7"
          fill="#22c55e"
          style={{ transition: 'y 0.1s' }}
        />
        {jawOpen && (
          <>
            <polygon points="126,86 130,96 134,86" fill="white" />
            <polygon points="137,86 141,96 145,86" fill="white" />
            <polygon points="148,86 152,96 156,86" fill="white" />
            <polygon points="128,88 132,80 136,88" fill="white" />
            <polygon points="140,88 144,80 148,88" fill="white" />
            <ellipse cx="140" cy="96" rx="14" ry="7" fill="#f87171" />
          </>
        )}
        <ellipse cx="88"  cy="60" rx="13" ry="13" fill="white" />
        <ellipse cx="112" cy="58" rx="13" ry="13" fill="white" />
        <ellipse cx="90"  cy="61" rx="8" ry="8" fill="#1e3a5f" />
        <ellipse cx="114" cy="59" rx="8" ry="8" fill="#1e3a5f" />
        <ellipse cx="92"  cy="59" rx="3" ry="3" fill="white" />
        <ellipse cx="116" cy="57" rx="3" ry="3" fill="white" />
        <ellipse cx="148" cy="58" rx="4" ry="3" fill="#16a34a" />
        <ellipse cx="74"  cy="72" rx="9" ry="6" fill="#f9a8d4" opacity="0.5" />
      </svg>
    </div>
    </div>
  )
}

// ─── Falling food item (no tap handler — dino walks to it) ────────────────────

function FoodItem({ item, fallDuration }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: `${item.x}%`,
        fontSize: '52px',
        lineHeight: 1,
        userSelect: 'none',
        animation: `food-fall ${fallDuration}ms linear forwards`,
        zIndex: 10,
        pointerEvents: 'none',
      }}
    >
      {item.emoji}
      {item.isYucky && (
        <span style={{
          position: 'absolute', top: -6, right: -8,
          fontSize: 20, lineHeight: 1,
          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))',
        }}>🚫</span>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DinoFeed({ onNeedQuestion, difficulty = 'medium' }) {
  const cfg = DIFF_CONFIG[difficulty] ?? DIFF_CONFIG.medium

  const [objects, setObjects]           = useState([])
  const [score, setScore]               = useState(0)
  const [dinoState, setDinoState]       = useState('idle')
  const [paused, setPaused]             = useState(false)
  const [showSparkles, setShowSparkles] = useState(false)
  const [dinoFlipped, setDinoFlipped]   = useState(false)

  const nextIdRef     = useRef(0)
  const totalFedRef   = useRef(0)
  const pausedRef     = useRef(false)
  const objectsRef    = useRef([])
  const containerRef  = useRef(null)
  const dinoRef       = useRef(null)
  const dinoXRef      = useRef(null)          // centre of the dino, px
  const targetXRef    = useRef(null)          // where a touch is leading it
  const heldRef       = useRef({ left: false, right: false })
  const draggingRef   = useRef(false)
  const onNeedQRef    = useRef(onNeedQuestion)

  useEffect(() => { onNeedQRef.current = onNeedQuestion }, [onNeedQuestion])
  useEffect(() => { injectStyles() }, [])

  // ── Controls: arrow keys, on-screen buttons, touch/mouse drag ──────────────

  const hold = useCallback((side, isDown) => {
    heldRef.current[side] = isDown
    if (isDown) targetXRef.current = null
  }, [])

  const releaseAll = useCallback(() => {
    heldRef.current = { left: false, right: false }
    targetXRef.current = null
    draggingRef.current = false
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      const side = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : null
      if (!side) return
      e.preventDefault()
      hold(side, e.type === 'keydown')
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', releaseAll)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', releaseAll)
    }
  }, [hold, releaseAll])

  const aimAt = (e) => {
    targetXRef.current = e.clientX - containerRef.current.getBoundingClientRect().left
  }
  const handlePointerDown = (e) => {
    if (pausedRef.current || e.target.closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    draggingRef.current = true
    aimAt(e)
  }
  const handlePointerMove = (e) => { if (draggingRef.current) aimAt(e) }
  const handlePointerEnd  = () => { draggingRef.current = false }

  // ── Game ──────────────────────────────────────────────────────────────────

  const triggerDino = useCallback((st, ms) => {
    setDinoState(st)
    setTimeout(() => setDinoState('idle'), ms)
  }, [])

  const updateObjects = useCallback((next) => {
    objectsRef.current = next
    setObjects(next)
  }, [])

  const askQuestion = useCallback(() => {
    pausedRef.current = true
    setPaused(true)
    updateObjects([])
    releaseAll()
    onNeedQRef.current((result) => {
      pausedRef.current = false
      setPaused(false)
      if (result?.correct) {
        setScore(s => s + 2)
        setShowSparkles(true)
        triggerDino('happy', 900)
        setTimeout(() => setShowSparkles(false), 900)
      } else {
        triggerDino('shake', 550)
      }
    })
  }, [releaseAll, triggerDino, updateObjects])

  const eat = useCallback((item) => {
    updateObjects(objectsRef.current.filter(o => o.id !== item.id))
    if (item.isYucky) {
      setScore(s => Math.max(0, s - 1))
      triggerDino('shake', 550)
      return
    }
    totalFedRef.current += 1
    setScore(s => s + 1)
    triggerDino('chomp', 420)
    if (totalFedRef.current % cfg.questionEvery === 0) askQuestion()
  }, [askQuestion, cfg.questionEvery, triggerDino, updateObjects])

  // Every frame: move the dino, then check what it is touching
  useEffect(() => {
    let frame
    let last = performance.now()
    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(now - last, 50) / 1000
      last = now
      const box = containerRef.current
      if (!box || pausedRef.current) return
      const { clientWidth: width, clientHeight: height } = box
      const min = DINO_WIDTH / 2
      const max = Math.max(min, width - DINO_WIDTH / 2)

      let x = dinoXRef.current ?? width / 2
      const before = x
      const dir = heldRef.current.right - heldRef.current.left
      if (dir) {
        x += dir * Math.max(600, width) * dt
      } else if (targetXRef.current !== null) {
        const gap  = Math.max(min, Math.min(max, targetXRef.current)) - x
        const step = Math.max(1200, width * 2.5) * dt
        x += Math.max(-step, Math.min(step, gap))
      }
      x = Math.max(min, Math.min(max, x))
      dinoXRef.current = x
      dinoRef.current.style.transform = `translateX(${x - DINO_WIDTH / 2}px)`
      if (Math.abs(x - before) > 0.5) setDinoFlipped(x < before)

      for (const item of objectsRef.current) {
        const progress = (Date.now() - item.spawnTime) / cfg.fallMs
        // Matches the food-fall animation: top goes from -80px to 110%
        const centreY = -80 + (height * 1.1 + 80) * progress + FOOD_SIZE / 2
        if (centreY < height - 180 || centreY > height - 40) continue
        const foodX = (item.x / 100) * width + FOOD_SIZE / 2
        if (Math.abs(foodX - x) < (item.isYucky ? YUCKY_REACH : CATCH_REACH)) {
          eat(item)
          break
        }
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [cfg.fallMs, eat])

  // Spawn food and clear what has fallen off screen
  useEffect(() => {
    const timer = setInterval(() => {
      if (pausedRef.current) return
      const now = Date.now()
      const onScreen = objectsRef.current.filter(o => now - o.spawnTime < cfg.fallMs + 300)
      if (onScreen.length >= cfg.maxObjects) return
      const isYucky = Math.random() < 0.22
      const list = isYucky ? YUCKY_EMOJIS : FOOD_EMOJIS
      updateObjects([...onScreen, {
        id: nextIdRef.current++,
        emoji: list[Math.floor(Math.random() * list.length)],
        x: 5 + Math.random() * 76,   // % from left
        spawnTime: now,
        isYucky,
      }])
    }, cfg.spawnMs)
    return () => clearInterval(timer)
  }, [cfg.spawnMs, cfg.fallMs, cfg.maxObjects, updateObjects])

  const diffLabel = difficulty === 'easy' ? '🐢 Easy' : difficulty === 'hard' ? '🚀 Hard' : '🐇 Medium'

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: 'linear-gradient(180deg, #e0f2fe 0%, #bae6fd 40%, #7dd3fc 100%)', touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {/* Clouds */}
      <div style={{ position: 'absolute', top: '6%', left: '8%',  width: 90,  height: 36, borderRadius: 18, background: 'rgba(255,255,255,0.7)' }} />
      <div style={{ position: 'absolute', top: '4%', left: '12%', width: 60,  height: 28, borderRadius: 14, background: 'rgba(255,255,255,0.55)' }} />
      <div style={{ position: 'absolute', top: '9%', left: '55%', width: 110, height: 38, borderRadius: 19, background: 'rgba(255,255,255,0.65)' }} />
      <div style={{ position: 'absolute', top: '6%', left: '63%', width: 70,  height: 26, borderRadius: 13, background: 'rgba(255,255,255,0.5)' }} />

      {/* Ground */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: '18%',
        background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)',
        borderRadius: '50% 50% 0 0 / 20px 20px 0 0',
      }} />
      <div style={{
        position: 'absolute', bottom: '16%', left: 0, right: 0, height: 8,
        background: 'rgba(255,255,255,0.3)',
      }} />

      {/* Score */}
      <div
        className="absolute top-4 right-4 z-20 flex items-center gap-1.5 rounded-2xl px-4 py-2"
        style={{ background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(4px)', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}
      >
        <span className="text-xl">🦖</span>
        <span className="text-2xl font-black text-green-700">{score}</span>
      </div>

      {/* Difficulty */}
      <div
        className="absolute top-4 left-4 z-20 rounded-2xl px-3 py-2 text-sm font-semibold text-green-800"
        style={{ background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(4px)', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}
      >
        {diffLabel}
      </div>

      {/* Falling food */}
      {objects.map(item => (
        <FoodItem key={item.id} item={item} fallDuration={cfg.fallMs} />
      ))}

      {/* Sparkles */}
      {showSparkles && <Sparkles />}

      {/* Dino — positioned each frame by the game loop */}
      <div ref={dinoRef} className="absolute bottom-0 left-0 z-10" style={{ width: DINO_WIDTH }}>
        <DinoSVG state={dinoState} flipped={dinoFlipped} />
      </div>

      {/* ← → movement buttons */}
      <button
        className="absolute bottom-6 left-3 z-20 w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shadow-lg active:scale-90 transition-transform"
        style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(4px)' }}
        aria-label="Move left"
        onPointerDown={(e) => { e.preventDefault(); hold('left', true) }}
        onPointerUp={() => hold('left', false)}
        onPointerCancel={() => hold('left', false)}
        onPointerLeave={() => hold('left', false)}
      >
        ◀
      </button>
      <button
        className="absolute bottom-6 right-3 z-20 w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shadow-lg active:scale-90 transition-transform"
        style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(4px)' }}
        aria-label="Move right"
        onPointerDown={(e) => { e.preventDefault(); hold('right', true) }}
        onPointerUp={() => hold('right', false)}
        onPointerCancel={() => hold('right', false)}
        onPointerLeave={() => hold('right', false)}
      >
        ▶
      </button>

      {/* Hint label */}
      <div
        className="absolute bottom-20 left-1/2 z-20 text-xs font-semibold text-green-800 rounded-xl px-3 py-1"
        style={{ transform: 'translateX(-50%)', whiteSpace: 'nowrap', background: 'rgba(255,255,255,0.7)' }}
      >
        Arrow keys, or touch and drag, to move
      </div>

      {/* Paused overlay */}
      {paused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.55)', backdropFilter: 'blur(3px)' }}
        >
          <div
            className="text-2xl font-bold text-green-700 animate-pulse rounded-2xl px-6 py-4"
            style={{ background: 'rgba(255,255,255,0.9)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
          >
            ✏️ Question time!
          </div>
        </div>
      )}
    </div>
  )
}
