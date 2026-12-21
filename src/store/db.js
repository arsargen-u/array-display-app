import Dexie from 'dexie'

export const db = new Dexie('PEAKCurriculumApp')

db.version(1).stores({
  images: '++id, programId, targetName, imageUrl, imageData, source',
  learners: '++id, name, createdAt',
  sessions: '++id, learnerId, programId, date, score, trials',
  activeProgramTargets: '++id, learnerId, programId, targets, arraySize, messyArray',
})

// v2: add internal image library
db.version(2).stores({
  images: '++id, programId, targetName, imageUrl, imageData, source',
  learners: '++id, name, createdAt',
  sessions: '++id, learnerId, programId, date, score, trials',
  activeProgramTargets: '++id, learnerId, programId, targets, arraySize, messyArray',
  libraryImages: '++id, label, category, createdAt',
})

// v3: variant exemplar images per program+target
db.version(3).stores({
  images: '++id, programId, targetName, imageUrl, imageData, source',
  learners: '++id, name, createdAt',
  sessions: '++id, learnerId, programId, date, score, trials',
  activeProgramTargets: '++id, learnerId, programId, targets, arraySize, messyArray',
  libraryImages: '++id, label, category, createdAt',
  programVariants: '++id, programId, targetName',
})

// v4: user-created programs (curriculum-agnostic)
db.version(4).stores({
  images: '++id, programId, targetName, imageUrl, imageData, source',
  learners: '++id, name, createdAt',
  sessions: '++id, learnerId, programId, date, score, trials',
  activeProgramTargets: '++id, learnerId, programId, targets, arraySize, messyArray',
  libraryImages: '++id, label, category, createdAt',
  programVariants: '++id, programId, targetName',
  programs: '++id, name, trialType, createdAt, updatedAt',
})

// v5: programs have a source field ('local' | 'clinic')
db.version(5).stores({
  images: '++id, programId, targetName, imageUrl, imageData, source',
  learners: '++id, name, createdAt',
  sessions: '++id, learnerId, programId, date, score, trials',
  activeProgramTargets: '++id, learnerId, programId, targets, arraySize, messyArray',
  libraryImages: '++id, label, category, createdAt',
  programVariants: '++id, programId, targetName',
  programs: '++id, name, trialType, createdAt, updatedAt, source',
})

// --- Program stimulus images ---

export async function saveImage(programId, targetName, imageData, source = 'upload') {
  await markClinicEdited(programId)
  const existing = await db.images.where({ programId, targetName }).first()
  if (existing) {
    return db.images.update(existing.id, { imageData, source })
  }
  return db.images.add({ programId, targetName, imageData, source, imageUrl: null })
}

export async function getProgramImages(programId) {
  return db.images.where({ programId }).toArray()
}

// --- Variant exemplar images ---

export async function saveVariant(programId, targetName, imageData) {
  await markClinicEdited(programId)
  return db.programVariants.add({ programId, targetName, imageData, createdAt: Date.now() })
}

/** Returns { [targetName]: [{ id, imageData }, …] } for a program */
export async function getProgramVariants(programId) {
  const rows = await db.programVariants.where({ programId }).toArray()
  const map = {}
  for (const row of rows) {
    if (!map[row.targetName]) map[row.targetName] = []
    map[row.targetName].push({ id: row.id, imageData: row.imageData })
  }
  return map
}

export async function deleteVariant(id) {
  return db.programVariants.delete(id)
}

export async function clearTargetVariants(programId, targetName) {
  await markClinicEdited(programId)
  return db.programVariants.where({ programId, targetName }).delete()
}

// --- Program config (non-image settings) saved in localStorage ---

const configKey = (programId) => `peak_config_${programId}`

export function saveProgramConfig(programId, config) {
  try { localStorage.setItem(configKey(programId), JSON.stringify(config)) } catch (_) {}
}

export function loadProgramConfig(programId) {
  try {
    const raw = localStorage.getItem(configKey(programId))
    return raw ? JSON.parse(raw) : null
  } catch (_) { return null }
}

// --- User-created programs ---

export async function saveProgram(data) {
  const now = new Date().toISOString()
  if (data.id) {
    const { id, ...updates } = data
    await db.programs.update(id, { ...updates, updatedAt: now })
    await markClinicEdited(id)
    return id
  }
  // clinicId is the identity shared across devices; numeric ids are per-device
  const clinic = data.source === 'clinic' && { clinicId: newClinicId(), unpublished: true }
  return db.programs.add({ ...data, ...clinic, createdAt: now, updatedAt: now })
}

export async function getAllPrograms() {
  return db.programs.orderBy('updatedAt').reverse().toArray()
}

// --- Clinic catalog ---

const newClinicId = () => `clinic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

// Unpublished changes are protected from being overwritten by the next sync
async function markClinicEdited(programId) {
  const program = await db.programs.get(programId)
  if (program?.source !== 'clinic') return
  await db.programs.update(programId, { unpublished: true, updatedAt: new Date().toISOString() })
}

// Kept as a hidden row until the published catalog no longer lists it
export async function removeClinicProgram(id) {
  return db.programs.update(id, { removed: true, unpublished: true, updatedAt: new Date().toISOString() })
}

/** Clinic programs with their pictures, ready to publish */
export async function getClinicCatalogPrograms() {
  const rows = await db.programs.where('source').equals('clinic').toArray()
  return Promise.all(rows.filter(p => !p.removed).map(async ({ id, unpublished, removed, ...program }) => {
    const [imgs, variants] = await Promise.all([getProgramImages(id), getProgramVariants(id)])
    const targets = program.targets ?? []
    return {
      ...program,
      images: Object.fromEntries(
        imgs.filter(i => targets.includes(i.targetName)).map(i => [i.targetName, i.imageData])),
      variants: Object.fromEntries(
        targets.filter(t => variants[t]).map(t => [t, variants[t].map(v => v.imageData)])),
    }
  }))
}

export async function syncClinicPrograms(catalogPrograms) {
  await db.transaction('rw', db.programs, db.images, db.programVariants, async () => {
    const existing = await db.programs.where('source').equals('clinic').toArray()
    const unmatched = new Map(existing.map(p => [p.clinicId, p]))

    for (const { id: _publisherId, images = {}, variants = {}, ...entry } of catalogPrograms) {
      if (!entry.clinicId) continue
      const current = unmatched.get(entry.clinicId)
      unmatched.delete(entry.clinicId)
      if (current?.unpublished && current.updatedAt > entry.updatedAt) continue

      // Reusing the numeric id keeps session history attached to the program
      const programId = await db.programs.put({ ...entry, source: 'clinic', ...(current && { id: current.id }) })
      await db.images.where('programId').equals(programId).delete()
      await db.programVariants.where('programId').equals(programId).delete()
      await db.images.bulkAdd(Object.entries(images).map(([targetName, imageData]) =>
        ({ programId, targetName, imageData, source: 'catalog', imageUrl: null })))
      await db.programVariants.bulkAdd(Object.entries(variants).flatMap(([targetName, list]) =>
        list.map(imageData => ({ programId, targetName, imageData, createdAt: Date.now() }))))
    }

    for (const stale of unmatched.values()) {
      if (stale.unpublished && !stale.removed) continue
      await deleteProgram(stale.id)
    }
  })
}

export async function deleteProgram(id) {
  await db.programs.delete(id)
  await db.images.where('programId').equals(id).delete()
  await db.programVariants.where('programId').equals(id).delete()
}

// --- Session logging ---

export async function logSession(learnerId, programId, trials) {
  const score = trials.filter(t => t.correct).length
  return db.sessions.add({
    learnerId,
    programId,
    date: new Date().toISOString(),
    score,
    trials,
  })
}

// --- Internal image library ---

export async function addLibraryImage({ label, category = '', imageData, source = 'upload' }) {
  return db.libraryImages.add({
    label: label.trim(),
    category: category.trim(),
    imageData,
    source,
    createdAt: Date.now(),
  })
}

export async function getAllLibraryImages() {
  return db.libraryImages.orderBy('createdAt').reverse().toArray()
}

export async function searchLibraryImages(query) {
  if (!query.trim()) return getAllLibraryImages()
  const q = query.toLowerCase()
  return db.libraryImages
    .filter(img => img.label.toLowerCase().includes(q) || img.category.toLowerCase().includes(q))
    .toArray()
}

export async function updateLibraryImage(id, updates) {
  return db.libraryImages.update(id, updates)
}

export async function deleteLibraryImage(id) {
  return db.libraryImages.delete(id)
}

export async function clearLibrary() {
  return db.libraryImages.clear()
}

/** Returns { [label]: imageData } for every label that has a library entry */
export async function getLibraryImagesByLabels(labels) {
  const result = {}
  const normalised = labels.map(l => l.toLowerCase())
  const rows = await db.libraryImages
    .filter(img => normalised.includes(img.label.toLowerCase()))
    .toArray()
  for (const row of rows) {
    // prefer the first match per label (keeps user-uploaded over seeded)
    const key = labels.find(l => l.toLowerCase() === row.label.toLowerCase()) ?? row.label
    if (!result[key]) result[key] = row.imageData
  }
  return result
}
