import { useState } from 'react'
import { isUnsplashPreConfigured, isPexelsPreConfigured } from '../../config'
import { supervisorAuth } from '../../services/supervisorAuth'

function KeyField({ label, storageKey, placeholder, helpText, helpUrl, helpLinkLabel, isPreConfigured }) {
  const [value, setValue] = useState(localStorage.getItem(storageKey) ?? '')
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    if (value.trim()) {
      localStorage.setItem(storageKey, value.trim())
    } else {
      localStorage.removeItem(storageKey)
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
        {isPreConfigured && (
          <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
            ✓ Pre-configured
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder={isPreConfigured ? 'Using clinic key — override here if needed' : placeholder}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono"
        />
        <button
          onClick={handleSave}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex-shrink-0 ${
            saved ? 'bg-green-500 text-white' : 'bg-gray-800 hover:bg-gray-700 text-white'
          }`}
        >
          {saved ? '✓' : 'Save'}
        </button>
      </div>
      {isPreConfigured ? (
        <p className="text-xs text-green-600 mt-1.5">
          A clinic-wide key is already active. Leave blank to keep using it, or paste your own to override.
        </p>
      ) : helpText && (
        <p className="text-xs text-gray-400 mt-1.5">
          {helpText}{' '}
          {helpUrl && (
            <a href={helpUrl} target="_blank" rel="noreferrer" className="text-indigo-500 underline">
              {helpLinkLabel ?? helpUrl}
            </a>
          )}
        </p>
      )}
    </div>
  )
}

export function SettingsPanel({ onClose, onSupervisorUnlock, isSupervisor = false }) {
  const [pinInput, setPinInput] = useState('')
  const [newPin, setNewPin] = useState('')
  const [pinSaved, setPinSaved] = useState(false)
  const hasPin = supervisorAuth.hasPin()

  const handleSetPin = () => {
    if (!newPin.trim()) return
    supervisorAuth.setPin(newPin.trim())
    setNewPin('')
    setPinSaved(true)
    setTimeout(() => setPinSaved(false), 2000)
  }

  const handleUnlock = () => {
    if (onSupervisorUnlock) onSupervisorUnlock(pinInput)
    setPinInput('')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <h2 className="font-bold text-gray-900 text-lg">⚙ Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-2xl leading-none">×</button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Unsplash */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-3">Unsplash Image Search</h3>
            <KeyField
              label="Access Key"
              storageKey="unsplash_access_key"
              placeholder="Paste Unsplash Access Key…"
              helpText="Free at"
              helpUrl="https://unsplash.com/developers"
              helpLinkLabel="unsplash.com/developers → New Application"
              isPreConfigured={isUnsplashPreConfigured()}
            />
          </div>

          <div className="border-t border-gray-100" />

          {/* Pexels */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-3">Pexels Image Search</h3>
            <KeyField
              label="API Key"
              storageKey="pexels_api_key"
              placeholder="Paste Pexels API Key…"
              helpText="Free at"
              helpUrl="https://www.pexels.com/api/"
              helpLinkLabel="pexels.com/api → Get Started"
              isPreConfigured={isPexelsPreConfigured()}
            />
          </div>

          <div className="border-t border-gray-100" />

          {/* Clinic Catalog */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-3">Clinic Catalog</h3>
            <div className="space-y-4">
              <KeyField
                label="Clinic Name"
                storageKey="clinicName"
                placeholder="My Clinic"
                helpText="Shown on programs from the shared catalog."
              />
              <KeyField
                label="Catalog URL"
                storageKey="clinicCatalogUrl"
                placeholder="/clinic-catalog.json"
                helpText="Leave blank to use the default hosted catalog. Set a custom URL to point to a different catalog file."
              />
            </div>
          </div>

          <div className="border-t border-gray-100" />

          {/* Supervisor Mode */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-3">Supervisor Mode</h3>

            {isSupervisor ? (
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-2">
                <span className="text-green-600 font-bold text-sm">✓ Supervisor mode active</span>
              </div>
            ) : hasPin ? (
              <div className="space-y-2">
                <p className="text-xs text-gray-500">Supervisor PIN is set. Enter it to unlock editing controls and catalog export.</p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={pinInput}
                    onChange={e => setPinInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleUnlock()}
                    placeholder="Enter PIN…"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <button
                    onClick={handleUnlock}
                    className="px-4 py-2 rounded-lg text-sm font-semibold bg-purple-600 hover:bg-purple-700 text-white transition-all flex-shrink-0"
                  >
                    Unlock
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-gray-500">Set a PIN to protect supervisor controls. BCBAs can unlock to export the clinic catalog.</p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={newPin}
                    onChange={e => setNewPin(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSetPin()}
                    placeholder="Set a new PIN…"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <button
                    onClick={handleSetPin}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex-shrink-0 ${
                      pinSaved ? 'bg-green-500 text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                  >
                    {pinSaved ? '✓' : 'Set PIN'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
