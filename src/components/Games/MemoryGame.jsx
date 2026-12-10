import { useState, useCallback } from 'react'

const THEMES = {
  animals: {
    name: 'Animals', emoji: '🐾',
    symbols: ['🦁','🐯','🐻','🦊','🐼','🦋','🦄','🐬'],
    bg: 'bg-amber-50', header: 'bg-amber-500', accent: 'amber',
  },
  fruits: {
    name: 'Fruits', emoji: '🍎',
    symbols: ['🍎','🍊','🍋','🍇','🍓','🍑','🥝','🍉'],
    bg: 'bg-green-50', header: 'bg-green-600', accent: 'green',
  },
  space: {
    name: 'Space', emoji: '🚀',
    symbols: ['🚀','🌙','⭐','🪐','☄️','🛸','🌍','👽'],
    bg: 'bg-indigo-950', header: 'bg-indigo-800', accent: 'indigo',
  },
  sea: {
    name: 'Ocean', emoji: '🌊',
    symbols: ['🐠','🐡','🦈','🐙','🦑','🦀','🐚','🐳'],
    bg: 'bg-sky-50', header: 'bg-sky-600', accent: 'sky',
  },
}

const STYLE_ID = 'memory-flip-styles'
function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = `
    .mem-card-inner {
      position: relative; width: 100%; height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.42s cubic-bezier(.4,0,.2,1);
    }
    .mem-card-inner.flipped { transform: rotateY(180deg); }
    .mem-card-face {
      position: absolute; inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      display: flex; align-items: center; justify-content: center;
      border-radius: 14px;
    }
    .mem-card-back  { transform: rotateY(180deg); }
    @keyframes mem-match-bounce {
      0%,100% { transform: scale(1); }
      40%      { transform: scale(1.18); }
    }
    .mem-matched { animation: mem-match-bounce 0.4s ease; }
    @keyframes mem-wrong-shake {
      0%,100% { transform: translateX(0); }
      20%      { transform: translateX(-8px); }
      40%      { transform: translateX(8px); }
      60%      { transform: translateX(-6px); }
      80%      { transform: translateX(6px); }
    }
    .mem-wrong { animation: mem-wrong-shake 0.4s ease; }
  `
  document.head.appendChild(el)
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeCards(symbols, pairCount) {
  const syms = symbols.slice(0, pairCount)
  const deck = []
  syms.forEach((sym, pairId) => {
    deck.push({ id: deck.length, pairId, symbol: sym, revealed: false, matched: false, animClass: '' })
    deck.push({ id: deck.length, pairId, symbol: sym, revealed: false, matched: false, animClass: '' })
  })
  return shuffle(deck)
}

// Inject once at module load
injectStyles()

export function MemoryGame({ onNeedQuestion, difficulty = 'medium' }) {
  const pairCount = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 6 : 4
  const [themeKey, setThemeKey] = useState('animals')
  const theme = THEMES[themeKey]

  const [cards, setCards] = useState(() => makeCards(theme.symbols, pairCount))
  const [flipped, setFlipped] = useState([])
  const [checking, setChecking] = useState(false)
  const [score, setScore] = useState(0)
  const [gameWon, setGameWon] = useState(false)

  const reset = (newThemeKey = themeKey) => {
    const t = THEMES[newThemeKey]
    setCards(makeCards(t.symbols, pairCount))
    setFlipped([])
    setChecking(false)
    setScore(0)
    setGameWon(false)
  }

  const switchTheme = (key) => {
    setThemeKey(key)
    reset(key)
  }

  const handleCardClick = useCallback((cardId) => {
    if (checking) return

    setCards(prev => {
      const card = prev.find(c => c.id === cardId)
      if (!card || card.matched || card.revealed) return prev
      return prev.map(c => c.id === cardId ? { ...c, revealed: true } : c)
    })

    setFlipped(prevFlipped => {
      if (prevFlipped.includes(cardId)) return prevFlipped
      const card = cards.find(c => c.id === cardId)
      if (!card || card.matched || card.revealed) return prevFlipped

      if (prevFlipped.length === 0) return [cardId]

      const firstId = prevFlipped[0]
      const firstCard = cards.find(c => c.id === firstId)

      if (firstCard && firstCard.pairId === card.pairId && firstId !== cardId) {
        // Match! — trigger DTT question
        setChecking(true)
        onNeedQuestion((result) => {
          if (result?.correct) {
            setCards(c => {
              const updated = c.map(x =>
                x.pairId === card.pairId
                  ? { ...x, matched: true, revealed: true, animClass: 'mem-matched' }
                  : x
              )
              if (updated.every(x => x.matched)) setGameWon(true)
              return updated
            })
            setScore(s => s + 1)
          } else {
            // Flip both back with shake
            setCards(c => c.map(x =>
              (x.id === firstId || x.id === cardId)
                ? { ...x, revealed: false, animClass: 'mem-wrong' }
                : x
            ))
            setTimeout(() => {
              setCards(c => c.map(x =>
                (x.id === firstId || x.id === cardId) ? { ...x, animClass: '' } : x
              ))
            }, 420)
          }
          setFlipped([])
          setChecking(false)
        })
      } else {
        // No match — flip back after delay
        setChecking(true)
        setTimeout(() => {
          setCards(c => c.map(x =>
            (x.id === firstId || x.id === cardId)
              ? { ...x, revealed: false, animClass: 'mem-wrong' }
              : x
          ))
          setTimeout(() => {
            setCards(c => c.map(x =>
              (x.id === firstId || x.id === cardId) ? { ...x, animClass: '' } : x
            ))
          }, 420)
          setFlipped([])
          setChecking(false)
        }, 850)
      }

      return [firstId, cardId]
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, checking, onNeedQuestion])

  const cols = pairCount <= 3 ? 3 : 4
  const isSpace = themeKey === 'space'

  const cardBack = isSpace
    ? 'bg-indigo-700 border-indigo-500'
    : themeKey === 'fruits'
      ? 'bg-green-500 border-green-700'
      : themeKey === 'sea'
        ? 'bg-sky-500 border-sky-700'
        : 'bg-amber-500 border-amber-700'

  const cardBackSymbol = isSpace ? '🌌' : themeKey === 'fruits' ? '🌿' : themeKey === 'sea' ? '🌊' : '🌟'

  return (
    <div className={`flex flex-col h-full ${theme.bg} select-none`}>
      {/* Header */}
      <div className={`${theme.header} text-white px-5 py-3 flex items-center justify-between flex-shrink-0 shadow-md`}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">{theme.emoji}</span>
          <span className="font-bold text-lg">{theme.name} Match</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm opacity-80">{score}/{pairCount} ✓</span>
          <button onClick={() => reset()} className="text-xs opacity-70 hover:opacity-100 underline">
            New
          </button>
        </div>
      </div>

      {/* Theme picker */}
      <div className={`${isSpace ? 'bg-indigo-900' : 'bg-white'} border-b ${isSpace ? 'border-indigo-700' : 'border-gray-100'} px-3 py-2 flex gap-1.5 overflow-x-auto flex-shrink-0`}>
        {Object.entries(THEMES).map(([key, t]) => (
          <button
            key={key}
            onClick={() => switchTheme(key)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              themeKey === key
                ? isSpace ? 'bg-indigo-500 text-white' : `bg-${t.accent}-600 text-white`
                : isSpace ? 'bg-indigo-800 text-indigo-200 hover:bg-indigo-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
            style={themeKey === key ? { backgroundColor: key === 'animals' ? '#d97706' : key === 'fruits' ? '#16a34a' : key === 'space' ? '#6366f1' : '#0284c7' } : {}}
          >
            <span>{t.emoji}</span>
            <span>{t.name}</span>
          </button>
        ))}
      </div>

      {gameWon ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8">
          <div className="text-8xl animate-bounce">🎉</div>
          <h2 className={`text-3xl font-bold ${isSpace ? 'text-indigo-200' : 'text-gray-800'}`}>
            All pairs found!
          </h2>
          <p className={`text-center ${isSpace ? 'text-indigo-300' : 'text-gray-500'}`}>
            You matched all {pairCount} pairs!
          </p>
          <button
            onClick={() => reset()}
            className="px-10 py-3 text-white rounded-2xl font-bold text-lg shadow-lg active:scale-95 transition-all"
            style={{ backgroundColor: '#7c3aed' }}
          >
            Play Again 🎴
          </button>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
          <div
            className="grid gap-3"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {cards.map(card => (
              <div
                key={card.id}
                className={`w-20 h-20 sm:w-24 sm:h-24 cursor-pointer ${card.animClass}`}
                style={{ perspective: '500px' }}
                onClick={() => handleCardClick(card.id)}
              >
                <div className={`mem-card-inner ${(card.revealed || card.matched) ? 'flipped' : ''}`}>
                  {/* Front face (card back — shown when not flipped) */}
                  <div
                    className={`mem-card-face mem-card-front shadow-md border-4 text-2xl ${cardBack}`}
                    style={{ cursor: card.matched ? 'default' : 'pointer' }}
                  >
                    {cardBackSymbol}
                  </div>
                  {/* Back face (emoji — shown when flipped) */}
                  <div
                    className={`mem-card-face mem-card-back shadow-lg border-4 text-4xl ${
                      card.matched
                        ? 'bg-green-100 border-green-400'
                        : 'bg-white border-purple-400'
                    }`}
                  >
                    <span className={card.matched ? 'opacity-70' : ''}>
                      {card.symbol}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!gameWon && (
        <div className={`border-t ${isSpace ? 'border-indigo-800 bg-indigo-900/50' : 'border-gray-100 bg-white/60'} py-2 text-center flex-shrink-0`}>
          <p className={`text-xs ${isSpace ? 'text-indigo-400' : 'text-gray-400'}`}>
            {checking ? '…checking…' : 'Tap two cards to find a matching pair'}
          </p>
        </div>
      )}
    </div>
  )
}
