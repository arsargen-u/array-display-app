import { useState, useEffect } from 'react'
import { getAllLocalPrograms, deleteProgram } from '../../store/db'

export function ProgramList({
  onSelectProgram,
  onNewProgram,
  onEditProgram,
  clinicPrograms = [],
  catalogHasUpdate = false,
  catalogClinicName = 'Clinic',
  isSupervisor = false,
  onExportCatalog,
  onMarkCatalogSeen,
}) {
  const [localPrograms, setLocalPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const [showUpdateBanner, setShowUpdateBanner] = useState(catalogHasUpdate)

  useEffect(() => {
    getAllLocalPrograms().then(p => { setLocalPrograms(p); setLoading(false) })
  }, [])

  useEffect(() => { setShowUpdateBanner(catalogHasUpdate) }, [catalogHasUpdate])

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if (!window.confirm('Delete this program and all its images?')) return
    await deleteProgram(id)
    setLocalPrograms(prev => prev.filter(p => p.id !== id))
  }

  const totalCount = localPrograms.length + clinicPrograms.length
  const hasClinic = clinicPrograms.length > 0

  function ProgramCard({ program, isClinic }) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xl">{program.trialType === 'tact' ? '🗣️' : '👆'}</span>
              <span className="font-semibold text-gray-900 truncate">{program.name}</span>
              <span className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
                program.trialType === 'tact' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {program.trialType === 'tact' ? 'Tact' : 'Array'}
              </span>
              {isClinic && (
                <span className="flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                  🏥 {catalogClinicName}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {program.targets?.length ?? 0} targets
              {program.arraySize && program.trialType !== 'tact' ? ` · array of ${program.arraySize}` : ''}
            </p>
          </div>
          {(!isClinic || isSupervisor) && (
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={() => onEditProgram(program)}
                className="text-xs text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg font-medium transition-colors"
              >
                Edit
              </button>
              {!isClinic && (
                <button
                  onClick={(e) => handleDelete(program.id, e)}
                  className="text-xs text-red-400 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg font-medium transition-colors"
                >
                  ✕
                </button>
              )}
            </div>
          )}
        </div>
        <button
          onClick={() => onSelectProgram(program)}
          className="w-full mt-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl active:scale-95 transition-all"
        >
          Start Session →
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between gap-3 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Programs</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {hasClinic ? `${clinicPrograms.length} clinic · ` : ''}
            {localPrograms.length} local
          </p>
        </div>
        {isSupervisor && onExportCatalog && (
          <button
            onClick={onExportCatalog}
            className="flex-shrink-0 text-sm font-semibold px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-all active:scale-95"
          >
            📤 Export Catalog
          </button>
        )}
      </div>

      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        {/* Update banner */}
        {showUpdateBanner && (
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 flex items-center gap-3">
            <span className="text-xl">🔔</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-purple-800">Clinic catalog updated</p>
              <p className="text-xs text-purple-600">New or changed programs from {catalogClinicName} are shown below</p>
            </div>
            <button
              onClick={() => { setShowUpdateBanner(false); onMarkCatalogSeen?.() }}
              className="text-xs text-purple-500 hover:text-purple-700 font-semibold flex-shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading && <p className="text-center text-gray-400 py-12 text-sm">Loading…</p>}

        {/* Clinic programs */}
        {!loading && hasClinic && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider px-1">
              🏥 {catalogClinicName} Programs
            </p>
            {clinicPrograms.map(p => (
              <ProgramCard key={p.id ?? p.clinicId} program={p} isClinic={true} />
            ))}
          </div>
        )}

        {/* Local programs */}
        {!loading && (
          <div className="space-y-3">
            {hasClinic && (
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-1">
                My Programs
              </p>
            )}
            {localPrograms.length === 0 && !hasClinic && (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
                <span className="text-6xl">📋</span>
                <p className="text-gray-700 font-semibold text-lg">No programs yet</p>
                <p className="text-gray-400 text-sm">Create your first program to get started.</p>
                <p className="text-gray-300 text-xs">Add any targets from any curriculum — or make your own.</p>
                <button
                  onClick={onNewProgram}
                  className="mt-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-700 active:scale-95 transition-all"
                >
                  + New Program
                </button>
              </div>
            )}
            {localPrograms.map(p => (
              <ProgramCard key={p.id} program={p} isClinic={false} />
            ))}
          </div>
        )}

        {/* Add new program button */}
        {!loading && totalCount > 0 && (
          <button
            onClick={onNewProgram}
            className="w-full py-3 border-2 border-dashed border-gray-300 hover:border-indigo-400 text-gray-500 hover:text-indigo-600 rounded-xl text-sm font-semibold transition-all"
          >
            + New Program
          </button>
        )}
      </div>
    </div>
  )
}
