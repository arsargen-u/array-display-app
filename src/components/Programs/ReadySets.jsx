import { useState } from 'react'
import { READY_FOLDERS } from '../../data/readySets'

export function ReadySets({ openFolder, onOpenFolder, onStart, onOptions }) {
  const [loadingId, setLoadingId] = useState(null)
  const [failedId,  setFailedId]  = useState(null)
  const folder = READY_FOLDERS.find(f => f.name === openFolder)

  const start = async (set) => {
    setFailedId(null)
    setLoadingId(set.id)
    const started = await onStart(set)
    setLoadingId(null)
    if (!started) setFailedId(set.id)
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider px-1">⭐ Ready to use</p>
      <div className="grid grid-cols-2 gap-3">
        {READY_FOLDERS.map(f => (
          <button
            key={f.name}
            onClick={() => onOpenFolder(f.name === openFolder ? null : f.name)}
            aria-expanded={f.name === openFolder}
            className={`rounded-xl border-2 p-4 text-left transition-all active:scale-95 ${
              f.name === openFolder ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white hover:border-indigo-300'
            }`}
          >
            <span className="text-2xl">{f.emoji}</span>
            <span className="block font-semibold text-gray-900 text-sm mt-1">{f.name}</span>
            <span className="block text-xs text-gray-400">{f.sets.length} sets</span>
          </button>
        ))}
      </div>

      {folder?.sets.map(set => (
        <div key={set.id} className="bg-white rounded-xl border border-gray-200 p-3">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 text-sm">{set.name}</p>
              <p className="text-xs text-gray-400">{set.typicalStimuli.length} targets</p>
            </div>
            <button
              onClick={() => onOptions(set)}
              className="text-xs text-gray-500 hover:text-indigo-600 px-2 py-2 font-medium"
            >
              Options
            </button>
            <button
              onClick={() => start(set)}
              disabled={loadingId !== null}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-xl active:scale-95 transition-all"
            >
              {loadingId === set.id ? 'Loading…' : 'Start →'}
            </button>
          </div>
          {failedId === set.id && (
            <p className="text-xs text-rose-500 mt-2">Pictures didn't load. Check the internet connection and try again.</p>
          )}
        </div>
      ))}
    </div>
  )
}
