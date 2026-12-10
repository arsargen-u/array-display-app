import { useEffect, useRef, useState, useCallback } from 'react'

const HOLE_XS = ['10%', '28%', '46%', '64%', '82%']

const FISH_TYPES = [
  { emoji: '🐠', points: 1 },
  { emoji: '🐡', points: 1 },
  { emoji: '🐟', points: 1 },
  { emoji: '🦐', points: 2 },
  { emoji: '🐙', points: 3 },
  { emoji: '🦈', points: 5 },
]

const DIFF_CONFIG = {
  easy:   { spawnMs: 1600, visibleMs: 2200, maxActive: 2, questionEvery: 3 },
  medium: { spawnMs: 1050, visibleMs: 1500, maxActive: 3, questionEvery: 5 },
  hard:   { spawnMs: 650,  visibleMs: 950,  maxActive: 4, questionEvery: 7 },
}

const STYLE_ID = 'waf-styles'
function injectStyles() {
  if (document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = `
    @keyframes waf-rise {
      from { transform: translateY(110%) scale(0.5); opacity: 0; }
      to   { transform: translateY(0%)   scale(1);   opacity: 1; }
    }
    @keyframes waf-sink {
      from { transform: translateY(0%)   scale(1); opacity: 1; }
      to   { transform: translateY(110%) scale(0.6); opacity: 0; }
    }
    @keyframes waf-bonk {
      0%   { transform: translateY(0%)   scale(1);   opacity: 1; }
      25%  { transform: translateY(-35%) scale(1.5); opacity: 1; }
      100% { transform: translateY(-80%) scale(0);   opacity: 0; }
    }
    @keyframes waf-score-float {
      0%   { opacity: 1; transform: translateX(-50%) translateY(0)    scale(1);   }
      100% { opacity: 0; transform: translateX(-50%) translateY(-64px) scale(1.4); }
    }
    @keyframes waf-seaweed {
      0%, 100% { transform: rotate(-6deg); }
      50%       { transform: rotate(6deg); }
    }
  `
  document.head.appendChild(el)
}

export function FishCatch({ onNeedQuestion, difficulty = 'medium' }) {
  const cfg = DIFF_CONFIG[difficulty] ?? DIFF_CONFIG.medium

  const [holes, setHoles] = useState(() =>
    HOLE_XS.map((x, i) => ({ id: i, x, fish: null, anim: 'hidden' }))
  )
  const [score, setScore] = useState(0)
  const [floats, setFloats] = useState([])
  const [paused, setPaused] = useState(false)

  const activeSet = useRef(new Set())
  const pausedRef = useRef(false)
  const totalRef = useRef(0)
  const nextFloatId = useRef(0)
  const timers = useRef([])

  useEffect(() => { injectStyles() }, [])

  const addTimer = (fn, ms) => {
    const t = setTimeout(fn, ms)
    timers.current.push(t)
    return t
  }

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const activateFish = useCallback((holeId) => {
    if (pausedRef.current) return
    if (activeSet.current.has(holeId)) return
    activeSet.current.add(holeId)

    const fish = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)]

    setHoles(prev => prev.map(h => h.id === holeId ? { ...h, fish, anim: 'rising' } : h))

    addTimer(() => {
      setHoles(prev => prev.map(h =>
        h.id === holeId && h.anim === 'rising' ? { ...h, anim: 'visible' } : h
      ))
      // Auto-sink
      addTimer(() => {
        setHoles(prev => {
          const hole = prev.find(h => h.id === holeId)
          if (!hole || hole.anim !== 'visible') return prev
          return prev.map(h => h.id === holeId ? { ...h, anim: 'sinking' } : h)
        })
        addTimer(() => {
          activeSet.current.delete(holeId)
          setHoles(prev => prev.map(h =>
            h.id === holeId && h.anim === 'sinking' ? { ...h, fish: null, anim: 'hidden' } : h
          ))
        }, 360)
      }, cfg.visibleMs)
    }, 280)
  }, [cfg.visibleMs])

  // Spawn loop
  useEffect(() => {
    const iv = setInterval(() => {
      if (pausedRef.current) return
      if (activeSet.current.size >= cfg.maxActive) return
      const available = HOLE_XS.map((_, i) => i).filter(i => !activeSet.current.has(i))
      if (available.length === 0) return
      const holeId = available[Math.floor(Math.random() * available.length)]
      activateFish(holeId)
    }, cfg.spawnMs)
    return () => clearInterval(iv)
  }, [cfg.spawnMs, cfg.maxActive, activateFish])

  const handleTap = useCallback((holeId, currentFish) => {
    if (pausedRef.current || !currentFish) return

    const pts = currentFish.points ?? 1
    const fid = nextFloatId.current++
    const holeX = HOLE_XS[holeId]

    setFloats(f => [...f, { id: fid, x: holeX, pts }])
    addTimer(() => setFloats(f => f.filter(x => x.id !== fid)), 800)

    setScore(s => s + pts)
    totalRef.current += 1

    activeSet.current.delete(holeId)
    setHoles(prev => prev.map(h => h.id === holeId ? { ...h, anim: 'bonk' } : h))
    addTimer(() => {
      setHoles(prev => prev.map(h =>
        h.id === holeId ? { ...h, fish: null, anim: 'hidden' } : h
      ))
    }, 480)

    if (totalRef.current % cfg.questionEvery === 0) {
      pausedRef.current = true
      setPaused(true)
      activeSet.current.clear()
      setHoles(prev => prev.map(h => ({ ...h, fish: null, anim: 'hidden' })))
      addTimer(() => {
        onNeedQuestion(() => {
          pausedRef.current = false
          setPaused(false)
        })
      }, 80)
    }
  }, [cfg.questionEvery, onNeedQuestion])

  const diffLabel = difficulty === 'easy' ? '🐢 Easy' : difficulty === 'hard' ? '🚀 Hard' : '🐇 Medium'

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: 'linear-gradient(180deg, #bae6fd 0%, #38bdf8 55%, #0ea5e9 100%)' }}
    >
      {/* Background bubbles */}
      {[12, 24, 38, 52, 65, 79].map((x, i) => (
        <div key={i} style={{
          position: 'absolute', left: `${x}%`,
          bottom: `${28 + (i % 4) * 8}%`,
          width: 6 + (i % 3) * 4, height: 6 + (i % 3) * 4,
          borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)',
          opacity: 0.5,
        }} />
      ))}

      {/* Score badge */}
      <div
        className="absolute top-4 right-4 z-20 flex items-center gap-1.5 rounded-2xl px-4 py-2"
        style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(4px)', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}
      >
        <span className="text-xl">🎣</span>
        <span className="text-2xl font-black text-sky-700">{score}</span>
      </div>

      {/* Difficulty badge */}
      <div
        className="absolute top-4 left-4 z-20 rounded-2xl px-3 py-2 text-sm font-semibold text-sky-900"
        style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(4px)', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}
      >
        {diffLabel}
      </div>

      {/* Seaweed decorations */}
      {[7, 20, 36, 52, 66, 80, 91].map((x, i) => (
        <div key={i} style={{
          position: 'absolute', left: `${x}%`, bottom: '20%',
          fontSize: 24 + (i % 2) * 10, opacity: 0.65,
          transformOrigin: 'bottom center',
          animation: `waf-seaweed ${2 + i * 0.3}s ease-in-out infinite`,
          animationDelay: `${i * 0.4}s`,
        }}>🌿</div>
      ))}

      {/* Sandy ocean floor */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: '26%',
        background: 'linear-gradient(180deg, #fde68a 0%, #d97706 100%)',
        borderRadius: '50% 50% 0 0 / 28px 28px 0 0',
      }} />
      {/* Sand dots */}
      {[6, 16, 29, 41, 54, 67, 78, 90].map((x, i) => (
        <div key={i} style={{
          position: 'absolute', left: `${x}%`, bottom: `${22 + (i % 3) * 2.5}%`,
          width: 5, height: 5, borderRadius: '50%',
          background: 'rgba(161,97,0,0.28)',
        }} />
      ))}

      {/* Holes + fish */}
      {holes.map(hole => {
        const isOut = hole.anim === 'rising' || hole.anim === 'visible' || hole.anim === 'bonk'
        const anim =
          hole.anim === 'rising'  ? 'waf-rise 0.28s ease-out forwards' :
          hole.anim === 'sinking' ? 'waf-sink 0.36s ease-in forwards' :
          hole.anim === 'bonk'    ? 'waf-bonk 0.48s ease-out forwards' : 'none'

        return (
          <div key={hole.id} style={{
            position: 'absolute',
            left: hole.x,
            bottom: '20%',
            transform: 'translateX(-50%)',
            width: 72, height: 92,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'flex-end',
            zIndex: 10,
          }}>
            {/* Fish */}
            {isOut && hole.fish && (
              <div
                onPointerDown={(e) => { e.preventDefault(); handleTap(hole.id, hole.fish) }}
                style={{
                  fontSize: 54, lineHeight: 1,
                  animation: anim,
                  cursor: 'pointer',
                  WebkitTapHighlightColor: 'transparent',
                  touchAction: 'none',
                  userSelect: 'none',
                  height: 60,
                  display: 'flex', alignItems: 'flex-end',
                  zIndex: 15,
                }}
              >
                {hole.fish.emoji}
              </div>
            )}

            {/* Hole in sand */}
            <div style={{
              width: 64, height: 22, borderRadius: '50%',
              background: 'rgba(0,0,0,0.32)',
              flexShrink: 0,
              marginTop: 4,
            }} />
          </div>
        )
      })}

      {/* Score floats */}
      {floats.map(f => (
        <div key={f.id} style={{
          position: 'absolute',
          left: f.x,
          bottom: '50%',
          fontSize: f.pts >= 3 ? 28 : 22,
          fontWeight: 900,
          color: f.pts >= 5 ? '#f59e0b' : f.pts >= 3 ? '#10b981' : '#fff',
          textShadow: '0 2px 6px rgba(0,0,0,0.4)',
          animation: 'waf-score-float 0.78s ease-out forwards',
          pointerEvents: 'none',
          zIndex: 25,
        }}>
          +{f.pts}{f.pts >= 5 ? ' 🌟' : f.pts >= 3 ? ' ✨' : ''}
        </div>
      ))}

      {/* Point guide */}
      <div
        className="absolute bottom-1.5 left-1/2 z-10 flex gap-3 text-xs font-semibold"
        style={{ transform: 'translateX(-50%)', color: 'rgba(0,0,0,0.42)', whiteSpace: 'nowrap' }}
      >
        <span>🐟 1pt</span><span>🦐 2pt</span><span>🐙 3pt</span><span>🦈 5pt</span>
      </div>

      {/* Paused overlay */}
      {paused && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.55)', backdropFilter: 'blur(3px)' }}
        >
          <div
            className="text-2xl font-bold text-sky-700 animate-pulse rounded-2xl px-6 py-4"
            style={{ background: 'rgba(255,255,255,0.9)', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}
          >
            ✏️ Question time!
          </div>
        </div>
      )}
    </div>
  )
}
