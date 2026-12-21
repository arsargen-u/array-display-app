// Phase 1: reads/writes JSON. Phase 2: replace fetch() with Supabase queries.
// Interface stays the same so no other file changes on migration.

const SETTINGS_KEY_URL = 'clinicCatalogUrl'
const SETTINGS_KEY_VER = 'clinicCatalogSeenVersion'
const DEFAULT_URL      = '/clinic-catalog.json'

export const catalogService = {
  getUrl() {
    return localStorage.getItem(SETTINGS_KEY_URL)?.trim() || DEFAULT_URL
  },

  async fetch() {
    try {
      const res = await window.fetch(catalogService.getUrl(), { cache: 'no-cache' })
      if (!res.ok) return null
      const catalog = await res.json()
      return Array.isArray(catalog?.programs) ? catalog : null
    } catch { return null }
  },

  hasUpdate(catalog) {
    if (!catalog || catalog.version === 0) return false
    const seen = localStorage.getItem(SETTINGS_KEY_VER)
    return String(catalog.version) !== seen
  },

  markSeen(catalog) {
    if (catalog?.version) localStorage.setItem(SETTINGS_KEY_VER, String(catalog.version))
  },

  exportJson(programs, clinicName) {
    return JSON.stringify({
      version: Date.now(),
      updatedAt: new Date().toISOString(),
      clinicName: clinicName || 'My Clinic',
      programs: programs.map(p => ({ ...p, source: 'clinic' })),
    }, null, 2)
  },

  // --- Future Supabase swap ---
  // Replace fetch() with:   await supabase.from('clinic_programs').select()
  // Replace exportJson() with: await supabase.from('clinic_programs').upsert(programs)
}
