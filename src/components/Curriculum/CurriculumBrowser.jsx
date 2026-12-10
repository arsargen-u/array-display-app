import { useState, useMemo } from 'react'
import { directPrograms, STIMULUS_TYPE } from '../../data/directPrograms'
import { generalizationPrograms } from '../../data/generalizationPrograms'
import { vbmappPrograms, VBMAPP_DOMAINS } from '../../data/vbmappPrograms'
import { abllsrPrograms, ABLLSR_TRACKS } from '../../data/abllsrPrograms'

const CURRICULA = [
  { key: 'vbmapp',  label: 'VB-MAPP',  emoji: '🧠', color: 'indigo',  desc: 'Verbal Behavior Milestones' },
  { key: 'peak',    label: 'PEAK',      emoji: '📈', color: 'blue',    desc: 'Direct & Generalization Modules' },
  { key: 'abllsr',  label: 'ABLLS-R',  emoji: '📋', color: 'teal',    desc: 'Basic Language & Learning Skills' },
]

const TYPE_BADGE = {
  [STIMULUS_TYPE.RECEPTIVE]:      { label: 'Receptive',      bg: 'bg-blue-100',   text: 'text-blue-700'   },
  [STIMULUS_TYPE.TACT]:           { label: 'Tact',           bg: 'bg-green-100',  text: 'text-green-700'  },
  [STIMULUS_TYPE.MATCH]:          { label: 'Match',          bg: 'bg-amber-100',  text: 'text-amber-700'  },
  [STIMULUS_TYPE.DISCRIMINATION]: { label: 'Discrimination', bg: 'bg-rose-100',   text: 'text-rose-700'   },
  intraverbal:                    { label: 'Intraverbal',    bg: 'bg-purple-100', text: 'text-purple-700' },
  mand:                           { label: 'Mand',           bg: 'bg-orange-100', text: 'text-orange-700' },
}

function getTypeBadge(program) {
  if (program.domain === 'MAND') return TYPE_BADGE.mand
  if (program.domain === 'INTRAVERBAL') return TYPE_BADGE.intraverbal
  return TYPE_BADGE[program.stimulusType] ?? { label: program.stimulusType, bg: 'bg-gray-100', text: 'text-gray-700' }
}

// Groups domain/track keys with their metadata for filtering UI
function getDomainGroups(curriculumKey) {
  if (curriculumKey === 'vbmapp') {
    return Object.entries(VBMAPP_DOMAINS).map(([k, v]) => ({ key: k, ...v }))
  }
  if (curriculumKey === 'abllsr') {
    return Object.entries(ABLLSR_TRACKS).map(([k, v]) => ({ key: k, ...v }))
  }
  if (curriculumKey === 'peak') {
    return [
      { key: 'Direct',          label: 'Direct',          color: 'blue',   emoji: '🎯' },
      { key: 'Generalization',  label: 'Generalization',  color: 'green',  emoji: '🌐' },
    ]
  }
  return []
}

function getProgramsForCurriculum(key) {
  if (key === 'vbmapp')  return vbmappPrograms
  if (key === 'abllsr')  return abllsrPrograms
  if (key === 'peak') {
    const all = [...directPrograms, ...generalizationPrograms]
    return all.map(p => ({ ...p, domain: p.module }))
  }
  return []
}

export function CurriculumBrowser({ onQuickLaunch }) {
  const [curriculum, setCurriculum]   = useState('vbmapp')
  const [filterDomain, setFilterDomain] = useState(null)
  const [filterType, setFilterType]   = useState(null)
  const [search, setSearch]           = useState('')
  const [expanded, setExpanded]       = useState(null)

  const domainGroups = getDomainGroups(curriculum)
  const allPrograms  = getProgramsForCurriculum(curriculum)

  const filtered = useMemo(() => {
    return allPrograms.filter(p => {
      if (filterDomain && p.domain !== filterDomain) return false
      if (filterType) {
        const badge = getTypeBadge(p)
        if (badge.label.toLowerCase() !== filterType) return false
      }
      if (search) {
        const q = search.toLowerCase()
        return (
          p.name.toLowerCase().includes(q) ||
          (p.code && p.code.toLowerCase().includes(q)) ||
          (p.typicalStimuli || []).some(s => s.toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [allPrograms, filterDomain, filterType, search])

  function handleQuickLaunch(program) {
    onQuickLaunch({
      id:            program.id,
      name:          program.name,
      stimulusType:  program.stimulusType,
      sd:            program.sd,
      arraySize:     program.arraySize?.default ?? 3,
      arraySizeCfg:  program.arraySize,
      typicalStimuli: program.typicalStimuli ?? [],
      imageCategory: program.imageCategory,
      needsPictures: program.needsPictures,
      instructions:  program.instructions,
      isCurriculumTemplate: true,
    })
  }

  const curMeta = CURRICULA.find(c => c.key === curriculum)

  return (
    <div className="flex flex-col h-full bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4 flex-shrink-0">
        <h1 className="text-xl font-bold text-gray-900">Curriculum Programs</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          PEAK · VB-MAPP · ABLLS-R — quick-launch any program with built-in stimuli
        </p>
      </div>

      {/* Curriculum tabs */}
      <div className="bg-white border-b border-gray-200 px-4 flex gap-1 overflow-x-auto flex-shrink-0">
        {CURRICULA.map(c => (
          <button
            key={c.key}
            onClick={() => { setCurriculum(c.key); setFilterDomain(null); setFilterType(null) }}
            className={`py-3 px-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              curriculum === c.key
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span>{c.emoji}</span>
            <span>{c.label}</span>
          </button>
        ))}
      </div>

      {/* Domain chips */}
      <div className="bg-white border-b border-gray-100 px-4 py-2 flex gap-1.5 overflow-x-auto flex-shrink-0">
        <button
          onClick={() => setFilterDomain(null)}
          className={`flex-shrink-0 text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${
            filterDomain === null
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All
        </button>
        {domainGroups.map(d => (
          <button
            key={d.key}
            onClick={() => setFilterDomain(filterDomain === d.key ? null : d.key)}
            className={`flex-shrink-0 text-xs px-2.5 py-1 rounded-full font-medium transition-colors flex items-center gap-1 ${
              filterDomain === d.key
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <span>{d.emoji}</span>
            <span>{d.label}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white border-b border-gray-100 px-4 py-2 flex-shrink-0">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search programs or stimuli…"
          className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-indigo-300"
        />
      </div>

      {/* Program list */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        {filtered.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-12">No programs match</p>
        )}

        {filtered.map(program => {
          const badge = getTypeBadge(program)
          const isExpanded = expanded === program.id

          return (
            <div key={program.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

              {/* Program row */}
              <button
                className="w-full text-left px-4 py-3 flex items-start gap-3"
                onClick={() => setExpanded(isExpanded ? null : program.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.bg} ${badge.text}`}>
                      {badge.label}
                    </span>
                    <span className="text-xs text-gray-400 font-mono">{program.code}</span>
                  </div>
                  <p className="font-semibold text-gray-800 text-sm mt-0.5 leading-snug">{program.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                    {(program.typicalStimuli || []).slice(0, 6).join(' · ')}
                    {(program.typicalStimuli || []).length > 6 ? ' · …' : ''}
                  </p>
                </div>

                {/* Quick launch button */}
                {program.needsPictures && (
                  <button
                    onClick={e => { e.stopPropagation(); handleQuickLaunch(program) }}
                    className="flex-shrink-0 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
                  >
                    Launch →
                  </button>
                )}

                {!program.needsPictures && (
                  <span className="flex-shrink-0 text-xs text-gray-400 italic px-2 py-1.5">
                    no pics
                  </span>
                )}
              </button>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="border-t border-gray-100 px-4 py-3 bg-gray-50 space-y-2">
                  <div className="flex items-start gap-2">
                    <span className="text-xs font-semibold text-gray-500 w-10 flex-shrink-0">SD</span>
                    <span className="text-sm font-medium text-gray-800 italic">"{program.sd}"</span>
                  </div>

                  {program.instructions && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-semibold text-gray-500 w-10 flex-shrink-0">How</span>
                      <span className="text-xs text-gray-600">{program.instructions}</span>
                    </div>
                  )}

                  {program.arraySize && (
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-semibold text-gray-500 w-10 flex-shrink-0">Array</span>
                      <span className="text-xs text-gray-600">
                        {program.arraySize.min === program.arraySize.max
                          ? `${program.arraySize.default} items`
                          : `${program.arraySize.min}–${program.arraySize.max} items (default ${program.arraySize.default})`}
                      </span>
                    </div>
                  )}

                  {(program.milestoneNote || program.trackNote) && (
                    <p className="text-xs text-indigo-600 font-medium">
                      📌 {program.milestoneNote || program.trackNote}
                    </p>
                  )}

                  {program.typicalStimuli?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-1">Typical stimuli</p>
                      <div className="flex flex-wrap gap-1">
                        {program.typicalStimuli.map(s => (
                          <span key={s} className="text-xs bg-white border border-gray-200 rounded px-1.5 py-0.5 text-gray-600">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {program.needsPictures && (
                    <button
                      onClick={() => handleQuickLaunch(program)}
                      className="w-full mt-1 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all"
                    >
                      Quick Launch →
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Footer count */}
      <div className="bg-white border-t border-gray-200 px-4 py-2 flex-shrink-0">
        <p className="text-xs text-gray-400 text-center">
          {filtered.length} of {allPrograms.length} {curMeta?.label} programs
        </p>
      </div>
    </div>
  )
}
