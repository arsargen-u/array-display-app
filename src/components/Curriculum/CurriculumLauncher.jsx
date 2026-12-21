import { useState, useRef } from 'react'
import { STIMULUS_TYPE } from '../../data/directPrograms'
import { getLibraryImagesByLabels } from '../../store/db'
import { ensureLibraryImages } from '../../utils/librarySeeder'
import { resolveReadyImages } from '../../utils/readyPictures'

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const TYPE_COLOR = {
  [STIMULUS_TYPE.RECEPTIVE]:      { label: 'Receptive Array',  bg: 'bg-blue-100',   text: 'text-blue-700'   },
  [STIMULUS_TYPE.TACT]:           { label: 'Tact (Labeling)',  bg: 'bg-green-100',  text: 'text-green-700'  },
  [STIMULUS_TYPE.MATCH]:          { label: 'Match-to-Sample',  bg: 'bg-amber-100',  text: 'text-amber-700'  },
  [STIMULUS_TYPE.DISCRIMINATION]: { label: 'Discrimination',   bg: 'bg-rose-100',   text: 'text-rose-700'   },
}

export function CurriculumLauncher({ template, onStart, onBack }) {
  const isTact     = template.stimulusType === STIMULUS_TYPE.TACT
  const isArray    = template.stimulusType === STIMULUS_TYPE.RECEPTIVE || template.stimulusType === STIMULUS_TYPE.MATCH || template.stimulusType === STIMULUS_TYPE.DISCRIMINATION
  const minSize    = template.arraySizeCfg?.min ?? (isTact ? 1 : 2)
  const maxSize    = template.arraySizeCfg?.max ?? (isTact ? 1 : 6)
  const defaultSz  = template.arraySizeCfg?.default ?? (isTact ? 1 : 3)

  const [arraySize,  setArraySize]  = useState(defaultSz)
  const [messyArray, setMessyArray] = useState(false)
  const [selected,   setSelected]   = useState(() => shuffle(template.typicalStimuli ?? []))
  const [prompt,     setPrompt]     = useState('none')
  const [errorCorr,  setErrorCorr]  = useState(false)
  const [launching,  setLaunching]  = useState(false)
  const [loadMsg,    setLoadMsg]    = useState('')
  const abortRef = useRef(null)

  // Keep selected list pruned/shuffled to match arraySize when it changes (for tact mode)
  const displayTargets = isTact ? selected : selected

  function toggleTarget(item) {
    setSelected(prev =>
      prev.includes(item) ? prev.filter(x => x !== item) : [...prev, item]
    )
  }

  async function handleStart() {
    const targets = selected.length > 0 ? selected : template.typicalStimuli ?? []
    setLaunching(true)

    if (template.ready) {
      const images = await resolveReadyImages(template, targets)
      const loaded = targets.filter(t => images[t])
      setLaunching(false)
      if (loaded.length < (isTact ? 1 : 2)) {
        setLoadMsg("Pictures didn't load. Check the internet connection and try again.")
        return
      }
      start(loaded, images)
      return
    }

    // 1. Check what's already cached in the library
    let images = await getLibraryImagesByLabels(targets)
    const missing = targets.filter(t => !images[t])

    // 2. For any missing targets, try to fetch from Wikipedia (if online)
    if (missing.length > 0 && navigator.onLine) {
      const ctrl = new AbortController()
      abortRef.current = ctrl
      setLoadMsg(`Fetching images… (0 / ${missing.length})`)
      try {
        const fetched = await ensureLibraryImages(
          missing,
          template.imageCategory,
          {
            signal: ctrl.signal,
            onProgress: (label, i, total) => setLoadMsg(`Fetching images… (${i} / ${total})`),
          }
        )
        images = { ...images, ...fetched }
      } catch { /* network failure — proceed with what we have */ }
    }

    setLaunching(false)
    setLoadMsg('')
    start(targets, images)
  }

  function start(targets, images) {
    onStart({
      program: {
        id:            template.id,
        name:          template.name,
        stimulusType:  template.stimulusType,
        sd:            template.sd,
      },
      selectedTargets: targets,
      arraySize:       Math.min(arraySize, targets.length),
      messyArray,
      images,
      imageVariants:   {},
      promptConfig:    { type: prompt, fading: 'none' },
      trialSets:       null,
      errorCorrection: { enabled: errorCorr },
    })
  }

  const badge = TYPE_COLOR[template.stimulusType] ?? { label: template.stimulusType, bg: 'bg-gray-100', text: 'text-gray-600' }
  const canStart = selected.length >= (isTact ? 1 : Math.max(2, arraySize))

  return (
    <div className="flex flex-col h-full bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3 flex-shrink-0">
        <button
          onClick={onBack}
          className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
        >
          ← Back
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.bg} ${badge.text}`}>
              {badge.label}
            </span>
          </div>
          <h1 className="font-bold text-gray-900 text-sm mt-0.5 truncate">{template.name}</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>

        {/* SD */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">SD / Instruction</p>
          <p className="text-lg font-semibold text-gray-800 italic">"{template.sd}"</p>
          {template.instructions && (
            <p className="text-xs text-gray-500 mt-2">{template.instructions}</p>
          )}
        </div>

        {/* Array size (only for array programs) */}
        {isArray && minSize < maxSize && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Array Size — <span className="text-indigo-600 not-italic font-bold">{arraySize} items</span>
            </p>
            <input
              type="range"
              min={minSize}
              max={Math.min(maxSize, selected.length || maxSize)}
              value={arraySize}
              onChange={e => setArraySize(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>{minSize}</span>
              <span>{Math.min(maxSize, selected.length || maxSize)}</span>
            </div>
          </div>
        )}

        {/* Stimuli selection */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Stimuli — {selected.length} selected
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setSelected([...template.typicalStimuli ?? []])}
                className="text-xs text-indigo-600 hover:underline"
              >
                All
              </button>
              <button
                onClick={() => setSelected([])}
                className="text-xs text-gray-400 hover:underline"
              >
                None
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(template.typicalStimuli ?? []).map(item => {
              const isOn = selected.includes(item)
              return (
                <button
                  key={item}
                  onClick={() => toggleTarget(item)}
                  className={`text-sm px-3 py-1.5 rounded-full font-medium transition-all border ${
                    isOn
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>
          {!canStart && (
            <p className="text-xs text-rose-500 mt-2">
              {isTact ? 'Select at least 1 stimulus.' : `Select at least ${Math.max(2, arraySize)} stimuli for an array of ${arraySize}.`}
            </p>
          )}
        </div>

        {/* Messy array toggle (array programs only) */}
        {isArray && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-700">Messy Array</p>
                <p className="text-xs text-gray-400">Randomize card positions (harder)</p>
              </div>
              <button
                onClick={() => setMessyArray(v => !v)}
                className={`w-11 h-6 rounded-full transition-colors relative ${messyArray ? 'bg-indigo-600' : 'bg-gray-200'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${messyArray ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        )}

        {/* Prompt type */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Prompt Level</p>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'none',   label: 'Independent' },
              { key: 'gestural', label: 'Gestural' },
              { key: 'model',  label: 'Model' },
              { key: 'physical', label: 'Physical' },
            ].map(p => (
              <button
                key={p.key}
                onClick={() => setPrompt(p.key)}
                className={`text-sm px-3 py-1.5 rounded-full font-medium border transition-all ${
                  prompt === p.key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error correction */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-700">Error Correction</p>
              <p className="text-xs text-gray-400">Prompt correct response after error</p>
            </div>
            <button
              onClick={() => setErrorCorr(v => !v)}
              className={`w-11 h-6 rounded-full transition-colors relative ${errorCorr ? 'bg-indigo-600' : 'bg-gray-200'}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${errorCorr ? 'left-5' : 'left-0.5'}`} />
            </button>
          </div>
        </div>

        {/* Image status notice */}
        {template.needsPictures && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
            <p className="text-xs text-blue-700">
              <strong>Images from library</strong> — cached pictures load instantly; new ones are fetched
              from Wikipedia on first use and saved for offline access.
              Add your own photos via <strong>🖼 Images</strong> in the nav.
            </p>
          </div>
        )}

        {/* Start button — inside scroll so it's always reachable on mobile */}
        <div className="pt-1">
          {loadMsg && (
            <p className="text-xs text-indigo-500 text-center mb-2 animate-pulse">{loadMsg}</p>
          )}
          <button
            disabled={!canStart || launching}
            onClick={handleStart}
            className={`w-full py-4 rounded-2xl text-base font-bold transition-all shadow-sm ${
              canStart && !launching
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {launching ? 'Loading images…' : 'Start Session →'}
          </button>
        </div>

      </div>
    </div>
  )
}
