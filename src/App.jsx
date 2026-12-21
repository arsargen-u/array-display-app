import { useState, useCallback, useMemo, useEffect } from 'react'
import { ProgramList }       from './components/Programs/ProgramList'
import { ProgramEditor }     from './components/Programs/ProgramEditor'
import { QuestionInterrupt } from './components/Session/QuestionInterrupt'
import { GameSelector }      from './components/Games/GameSelector'
import { BubblePop }         from './components/Games/BubblePop'
import { FishCatch }         from './components/Games/FishCatch'
import { MemoryGame }        from './components/Games/MemoryGame'
import { CandyTrail }        from './components/Games/CandyTrail'
import { ColoringGame }      from './components/Games/ColoringGame'
import { DinoFeed }          from './components/Games/DinoFeed'
import { SettingsPanel }     from './components/Settings/SettingsPanel'
import { LibraryManager }    from './components/Library/LibraryManager'
import { CurriculumBrowser } from './components/Curriculum/CurriculumBrowser'
import { CurriculumLauncher } from './components/Curriculum/CurriculumLauncher'
import { resolveReadyImages } from './utils/readyPictures'
import { getProgramImages, getProgramVariants, getClinicCatalogPrograms, syncClinicPrograms } from './store/db'
import { catalogService }   from './services/catalogService'
import { supervisorAuth }   from './services/supervisorAuth'

const SCREEN = {
  PROGRAMS:            'programs',
  PROGRAM_EDITOR:      'program_editor',
  GAME_SELECT:         'game_select',
  PLAYING:             'playing',
  IMAGE_LIBRARY:       'image_library',
  CURRICULUM:          'curriculum',
  CURRICULUM_LAUNCH:   'curriculum_launch',
}

export default function App() {
  const [screen,         setScreen]         = useState(SCREEN.PROGRAMS)
  const [editingProgram, setEditingProgram] = useState(null)   // null = new, object = edit
  const [sessionConfig,  setSessionConfig]  = useState(null)
  const [selectedGame,   setSelectedGame]   = useState(null)

  const [questionActive,       setQuestionActive]       = useState(false)
  const [resumeCallback,       setResumeCallback]       = useState(null)
  const [sessionResults,       setSessionResults]       = useState([])
  const [showSettings,         setShowSettings]         = useState(false)
  const [curriculumTemplate,   setCurriculumTemplate]   = useState(null)

  const [syncCount,        setSyncCount]        = useState(0)
  const [openFolder,       setOpenFolder]       = useState(null)
  const [catalogMeta,      setCatalogMeta]       = useState(null)
  const [catalogHasUpdate, setCatalogHasUpdate]  = useState(false)
  const [isSupervisor,     setIsSupervisor]      = useState(false)
  const [showExportModal,  setShowExportModal]   = useState(false)
  const [exportJson,       setExportJson]        = useState('')

  useEffect(() => {
    catalogService.fetch().then(async catalog => {
      if (!catalog) return
      await syncClinicPrograms(catalog.programs)
      setCatalogMeta({ version: catalog.version, clinicName: catalog.clinicName || 'Clinic' })
      setCatalogHasUpdate(catalogService.hasUpdate(catalog))
      setSyncCount(n => n + 1)
    })
  }, [])

  const consecutiveCorrects = useMemo(() => {
    let count = 0
    for (let i = sessionResults.length - 1; i >= 0; i--) {
      if (sessionResults[i].correct) count++
      else break
    }
    return count
  }, [sessionResults])

  // Select a saved program → load its images from DB then go to game select
  const handleSelectProgram = async (program) => {
    const [imgs, variants] = await Promise.all([
      getProgramImages(program.id),
      getProgramVariants(program.id),
    ])
    const images = {}
    for (const img of imgs) images[img.targetName] = img.imageData
    const imageVariants = {}
    for (const [t, items] of Object.entries(variants)) {
      imageVariants[t] = items.map(v => v.imageData)
    }
    setSessionConfig({
      program: {
        id: program.id,
        name: program.name,
        stimulusType: program.trialType === 'tact' ? 'tact' : 'receptive',
        sd: program.sd || (program.trialType === 'tact' ? 'What is this?' : 'Touch the ___.'),
      },
      selectedTargets: program.targets ?? [],
      arraySize: program.arraySize ?? 3,
      messyArray: program.messyArray ?? false,
      images,
      imageVariants,
      promptConfig: { type: program.promptType ?? 'none', fading: program.promptFading ?? 'none' },
      trialSets: null,
      errorCorrection: { enabled: program.errorCorrection ?? false },
    })
    setSessionResults([])
    setScreen(SCREEN.GAME_SELECT)
  }

  // ProgramEditor "Start →" → session config is already built by the editor
  const handleStartSession = (config) => {
    setSessionConfig(config)
    setSessionResults([])
    setScreen(SCREEN.GAME_SELECT)
  }

  const handleSelectGame = (game) => {
    setSelectedGame(game)
    setScreen(SCREEN.PLAYING)
  }

  const handleNeedQuestion = useCallback((resumeFn) => {
    setResumeCallback(() => resumeFn)
    setQuestionActive(true)
  }, [])

  const handleQuestionComplete = (result) => {
    setSessionResults(prev => [...prev, result])

    const errorCorrectionOn = sessionConfig?.errorCorrection?.enabled ?? false

    if (!result?.correct && !result?.skipped && errorCorrectionOn) {
      // Incorrect + error correction ON: keep game paused, show a fresh trial
      // Differential reinforcement — game (reinforcer) only resumes after correct
      setQuestionActive(false)
      setTimeout(() => setQuestionActive(true), 350)
      return
    }

    setQuestionActive(false)
    if (resumeCallback) resumeCallback(result)
    setResumeCallback(null)
  }

  const handleEndSession = () => {
    setScreen(SCREEN.PROGRAMS)
    setEditingProgram(null)
    setSessionConfig(null)
    setSelectedGame(null)
    setSessionResults([])
  }

  const handleSupervisorUnlock = (pin) => {
    if (supervisorAuth.verify(pin)) {
      setIsSupervisor(true)
    } else {
      alert('Incorrect PIN')
    }
  }

  const handleExportCatalog = async () => {
    const clinicOnes = await getClinicCatalogPrograms()
    const json = catalogService.exportJson(clinicOnes, localStorage.getItem('clinicName') || 'My Clinic')
    setExportJson(json)
    setShowExportModal(true)
  }

  // One tap on a built-in set: default settings, straight to the games
  const handleStartReady = async (set) => {
    const images = await resolveReadyImages(set, set.typicalStimuli)
    // Never show a word card in place of a missing picture
    const targets = set.typicalStimuli.filter(t => images[t])
    if (targets.length < (set.stimulusType === 'tact' ? 1 : 2)) return false
    handleCurriculumStart({
      program: { id: set.id, name: set.name, stimulusType: set.stimulusType, sd: set.sd },
      selectedTargets: targets,
      arraySize: Math.min(set.arraySizeCfg.default, targets.length),
      messyArray: false,
      images,
      imageVariants: {},
      promptConfig: { type: 'none', fading: 'none' },
      trialSets: null,
      errorCorrection: { enabled: false },
    })
    return true
  }

  // Curriculum template → quick-launch setup screen
  const handleCurriculumQuickLaunch = (template) => {
    setCurriculumTemplate(template)
    setScreen(SCREEN.CURRICULUM_LAUNCH)
  }

  // CurriculumLauncher "Start →" with fully built config
  const handleCurriculumStart = (config) => {
    setSessionConfig(config)
    setSessionResults([])
    setScreen(SCREEN.GAME_SELECT)
  }

  const difficulty = selectedGame?.difficulty ?? 'medium'

  return (
    <div className="w-full h-full flex flex-col">

      {/* Nav (hidden while playing) */}
      {screen !== SCREEN.PLAYING && (
        <nav className="bg-indigo-700 text-white px-2 sm:px-6 py-3 flex items-center gap-2 sm:gap-4 shadow-lg flex-shrink-0">
          <span className="hidden sm:inline font-bold text-lg tracking-tight">Tact + Array</span>
          <div className="flex gap-1 sm:ml-2">
            <NavTab
              active={screen === SCREEN.PROGRAMS || screen === SCREEN.PROGRAM_EDITOR}
              onClick={() => { setScreen(SCREEN.PROGRAMS); setEditingProgram(null) }}
            >
              📋 Programs
            </NavTab>
            <NavTab
              active={screen === SCREEN.CURRICULUM || screen === SCREEN.CURRICULUM_LAUNCH}
              onClick={() => { setScreen(SCREEN.CURRICULUM); setCurriculumTemplate(null) }}
            >
              🧠 Curriculum
            </NavTab>
            <NavTab
              active={screen === SCREEN.IMAGE_LIBRARY}
              onClick={() => setScreen(SCREEN.IMAGE_LIBRARY)}
            >
              🖼 Images
            </NavTab>
          </div>
          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            {sessionConfig && screen !== SCREEN.GAME_SELECT && (
              <button
                onClick={() => setScreen(SCREEN.GAME_SELECT)}
                className="text-sm text-indigo-200 hover:text-white underline"
              >
                <span className="hidden sm:inline">Continue to game →</span><span className="sm:hidden">Game →</span>
              </button>
            )}
            <button
              onClick={() => setShowSettings(true)}
              className="text-sm text-indigo-200 hover:text-white px-2 sm:px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              ⚙<span className="hidden sm:inline"> Settings</span>
            </button>
          </div>
        </nav>
      )}

      {/* Playing header */}
      {screen === SCREEN.PLAYING && (
        <div className="bg-gray-900 text-white px-6 py-2 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-bold text-sm flex-shrink-0">{selectedGame?.emoji} {selectedGame?.name}</span>
            <span className="text-gray-400 text-xs">·</span>
            <span className="text-gray-300 text-xs truncate">{sessionConfig?.program?.name}</span>
            <span className="text-gray-400 text-xs">·</span>
            <span className="text-gray-400 text-xs capitalize flex-shrink-0">{difficulty}</span>
          </div>
          <div className="flex items-center gap-4 flex-shrink-0">
            <span className="text-xs text-gray-400">
              {sessionResults.length} trial{sessionResults.length !== 1 ? 's' : ''} ·{' '}
              {sessionResults.filter(r => r.correct).length} correct
            </span>
            <button onClick={handleEndSession} className="text-xs text-gray-400 hover:text-white underline">
              End session
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 min-h-0 overflow-hidden relative">
        {screen === SCREEN.PROGRAMS && (
          <div className="absolute inset-0">
            <ProgramList
              onSelectProgram={handleSelectProgram}
              onNewProgram={() => { setEditingProgram(null); setScreen(SCREEN.PROGRAM_EDITOR) }}
              onEditProgram={(p) => { setEditingProgram(p); setScreen(SCREEN.PROGRAM_EDITOR) }}
              syncCount={syncCount}
              openFolder={openFolder}
              onOpenFolder={setOpenFolder}
              onStartReady={handleStartReady}
              onReadyOptions={handleCurriculumQuickLaunch}
              catalogHasUpdate={catalogHasUpdate}
              catalogClinicName={catalogMeta?.clinicName || 'Clinic'}
              isSupervisor={isSupervisor}
              onExportCatalog={handleExportCatalog}
              onMarkCatalogSeen={() => {
                catalogService.markSeen(catalogMeta)
                setCatalogHasUpdate(false)
              }}
            />
          </div>
        )}

        {screen === SCREEN.PROGRAM_EDITOR && (
          <div className="absolute inset-0">
            <ProgramEditor
              program={editingProgram}
              isSupervisor={isSupervisor}
              onStartSession={handleStartSession}
              onBack={() => { setScreen(SCREEN.PROGRAMS); setEditingProgram(null) }}
            />
          </div>
        )}

        {screen === SCREEN.IMAGE_LIBRARY && (
          <div className="absolute inset-0">
            <LibraryManager />
          </div>
        )}

        {screen === SCREEN.CURRICULUM && (
          <div className="absolute inset-0">
            <CurriculumBrowser onQuickLaunch={handleCurriculumQuickLaunch} />
          </div>
        )}

        {screen === SCREEN.CURRICULUM_LAUNCH && curriculumTemplate && (
          <div className="absolute inset-0">
            <CurriculumLauncher
              template={curriculumTemplate}
              onStart={handleCurriculumStart}
              onBack={() => setScreen(curriculumTemplate.ready ? SCREEN.PROGRAMS : SCREEN.CURRICULUM)}
            />
          </div>
        )}

        {screen === SCREEN.GAME_SELECT && (
          <div className="absolute inset-0">
            <GameSelector onSelectGame={handleSelectGame} />
          </div>
        )}

        {screen === SCREEN.PLAYING && sessionConfig && (
          <div className="absolute inset-0">
            {selectedGame?.id === 'bubbles'   && <BubblePop   onNeedQuestion={handleNeedQuestion} difficulty={difficulty} />}
            {selectedGame?.id === 'fish'      && <FishCatch   onNeedQuestion={handleNeedQuestion} difficulty={difficulty} />}
            {selectedGame?.id === 'memory'    && <MemoryGame  onNeedQuestion={handleNeedQuestion} difficulty={difficulty} />}
            {selectedGame?.id === 'candyland' && <CandyTrail  onNeedQuestion={handleNeedQuestion} difficulty={difficulty} />}
            {selectedGame?.id === 'coloring'  && <ColoringGame onNeedQuestion={handleNeedQuestion} difficulty={difficulty} />}
            {selectedGame?.id === 'dino'      && <DinoFeed    onNeedQuestion={handleNeedQuestion} difficulty={difficulty} />}
          </div>
        )}
      </main>

      {/* Question interrupt */}
      {questionActive && sessionConfig && (
        <QuestionInterrupt
          program={sessionConfig.program}
          selectedTargets={sessionConfig.selectedTargets}
          arraySize={sessionConfig.arraySize}
          messyArray={sessionConfig.messyArray}
          images={sessionConfig.images}
          imageVariants={sessionConfig.imageVariants}
          promptConfig={sessionConfig.promptConfig}
          consecutiveCorrects={consecutiveCorrects}
          trialSets={sessionConfig.trialSets}
          errorCorrectionEnabled={sessionConfig.errorCorrection?.enabled ?? false}
          onComplete={handleQuestionComplete}
          onSkip={() => {
            setQuestionActive(false)
            if (resumeCallback) resumeCallback({ skipped: true })
            setResumeCallback(null)
          }}
        />
      )}

      {showSettings && (
        <SettingsPanel
          onClose={() => setShowSettings(false)}
          onSupervisorUnlock={handleSupervisorUnlock}
          isSupervisor={isSupervisor}
        />
      )}

      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="font-bold text-gray-900 text-lg">📤 Export Clinic Catalog</h2>
              <button onClick={() => setShowExportModal(false)} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">×</button>
            </div>
            <div className="px-6 py-4 space-y-4 overflow-y-auto flex-1">
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-sm text-purple-800 space-y-2">
                <p className="font-semibold">How to publish to all RBTs:</p>
                <ol className="list-decimal list-inside space-y-1 text-purple-700">
                  <li>Tap Download below</li>
                  <li>On GitHub, upload the file into <code className="bg-purple-100 px-1 rounded font-mono text-xs">public/</code>, replacing <code className="bg-purple-100 px-1 rounded font-mono text-xs">clinic-catalog.json</code></li>
                  <li>Commit — Render redeploys</li>
                  <li>All RBT apps show a 🔔 update badge on next open</li>
                </ol>
              </div>
              <textarea
                readOnly
                value={exportJson}
                className="w-full h-64 font-mono text-xs border border-gray-200 rounded-xl p-3 bg-gray-50 resize-none focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(exportJson).catch(() => {})
                }}
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-xl transition-all active:scale-95"
              >
                📋 Copy to Clipboard
              </button>
              <button
                onClick={() => {
                  const blob = new Blob([exportJson], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = 'clinic-catalog.json'
                  a.click()
                  URL.revokeObjectURL(url)
                }}
                className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-800 text-white text-sm font-semibold rounded-xl transition-all active:scale-95"
              >
                ⬇ Download
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function NavTab({ children, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
        active ? 'bg-white/20 text-white' : 'text-indigo-200 hover:text-white hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  )
}
