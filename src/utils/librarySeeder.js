// librarySeeder.js — fetch Wikipedia thumbnails and cache them in the libraryImages store
// Fetches only on demand; every result is cached so it only hits the network once per item.

import { WIKI_VARIANTS } from '../components/Library/pictureLibraryData'
import { compressImage } from './imageUtils'
import { db } from '../store/db'

// Map WIKI_VARIANTS keys → LibraryManager folder IDs
export const ITEM_CATEGORY_MAP = {
  // Animals
  dog: 'animals', cat: 'animals', bird: 'animals', fish: 'animals',
  horse: 'animals', cow: 'animals', pig: 'animals', duck: 'animals',
  elephant: 'animals', lion: 'animals', bear: 'animals', rabbit: 'animals',
  frog: 'animals', turtle: 'animals', butterfly: 'animals', giraffe: 'animals',
  penguin: 'animals', sheep: 'animals',

  // Food
  apple: 'food', banana: 'food', orange: 'food', bread: 'food',
  milk: 'food', egg: 'food', carrot: 'food', cookie: 'food',
  pizza: 'food', grape: 'food', strawberry: 'food', watermelon: 'food',
  cheese: 'food', corn: 'food', pear: 'food', broccoli: 'food',
  tomato: 'food', sandwich: 'food', juice: 'food', cake: 'food',

  // Body parts
  hand: 'body', foot: 'body', nose: 'body', eye: 'body',
  ear: 'body', mouth: 'body', arm: 'body', leg: 'body',
  finger: 'body', shoulder: 'body', knee: 'body', hair: 'body',
  head: 'body', toe: 'body',

  // Clothing
  shirt: 'clothing', 'T-shirt': 'clothing', trousers: 'clothing',
  shoe: 'clothing', hat: 'clothing', sock: 'clothing', dress: 'clothing',
  coat: 'clothing', scarf: 'clothing', boot: 'clothing', sweater: 'clothing',
  backpack: 'clothing', gloves: 'clothing', pants: 'clothing', shoes: 'clothing',
  socks: 'clothing', boots: 'clothing',

  // Household objects
  chair: 'household', table: 'household', cup: 'household', spoon: 'household',
  fork: 'household', door: 'household', bed: 'household', lamp: 'household',
  book: 'household', ball: 'household', pencil: 'household', scissors: 'household',
  key: 'household', telephone: 'household', clock: 'household', umbrella: 'household',
  sink: 'household', toilet: 'household', couch: 'household', window: 'household',
  refrigerator: 'household', stove: 'household', bathtub: 'household',

  // Vehicles / transport
  car: 'vehicles', bus: 'vehicles', truck: 'vehicles', airplane: 'vehicles',
  boat: 'vehicles', bicycle: 'vehicles', train: 'vehicles', motorcycle: 'vehicles',
  helicopter: 'vehicles', tractor: 'vehicles',

  // Nature
  sun: 'nature', moon: 'nature', cloud: 'nature', tree: 'nature',
  flower: 'nature', grass: 'nature', rock: 'nature', mountain: 'nature',
  ocean: 'nature', rain: 'nature', rainbow: 'nature', leaf: 'nature',

  // Emotions
  happy: 'emotions', sad: 'emotions', angry: 'emotions', scared: 'emotions',
  surprised: 'emotions', excited: 'emotions', tired: 'emotions', bored: 'emotions',

  // Community Helpers
  doctor: 'community', firefighter: 'community', 'police officer': 'community',
  teacher: 'community', nurse: 'community', chef: 'community',
  'mail carrier': 'community', 'construction worker': 'community',
  dentist: 'community', librarian: 'community',

  // Actions / Verbs
  eating: 'actions', sleeping: 'actions', running: 'actions', jumping: 'actions',
  reading: 'actions', drinking: 'actions', crying: 'actions', laughing: 'actions',
  swimming: 'actions', dancing: 'actions', playing: 'actions', drawing: 'actions',
  writing: 'actions', walking: 'actions', riding: 'actions',

  // Personal Care
  toothbrush: 'care', soap: 'care', shampoo: 'care', comb: 'care',
  towel: 'care', bandage: 'care', medicine: 'care', 'toilet paper': 'care',

  // School Items
  crayon: 'school', notebook: 'school', ruler: 'school', eraser: 'school',
  glue: 'school', marker: 'school', calculator: 'school', globe: 'school',
}

async function wikiSummaryThumb(articleTitle) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(articleTitle)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return null
  const data = await res.json()
  return data.thumbnail?.source ?? null
}

async function urlToBase64(src) {
  const res = await fetch(src, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const blob = await res.blob()
  const raw = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload  = e => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
  return compressImage(raw)
}

/**
 * Fetch-and-cache a single label (e.g. "dog").
 * Returns the imageData string on success, null on failure.
 * Skips the network if already cached.
 */
export async function ensureLibraryImage(label, category) {
  const normalLabel = label.toLowerCase()
  const cat = category ?? ITEM_CATEGORY_MAP[normalLabel] ?? ITEM_CATEGORY_MAP[label] ?? 'other'

  // Already cached?
  const existing = await db.libraryImages
    .where('label').equals(normalLabel)
    .or('label').equals(label)
    .first()
  if (existing) return existing.imageData

  // Find Wikipedia article titles for this label
  const variants =
    WIKI_VARIANTS[label] ??
    WIKI_VARIANTS[normalLabel] ??
    WIKI_VARIANTS[label.toLowerCase()] ??
    []

  for (const articleTitle of variants) {
    try {
      const thumbUrl = await wikiSummaryThumb(articleTitle)
      if (!thumbUrl) continue
      const imageData = await urlToBase64(thumbUrl)
      await db.libraryImages.add({
        label: normalLabel,
        category: cat,
        imageData,
        source: 'wiki_seed',
        createdAt: Date.now(),
      })
      return imageData
    } catch {
      continue
    }
  }

  // No WIKI_VARIANTS entry — try OpenSearch fallback
  try {
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(label)}&limit=1&format=json&origin=*`,
      { signal: AbortSignal.timeout(6000) }
    )
    if (searchRes.ok) {
      const [, titles] = await searchRes.json()
      if (titles?.[0]) {
        const thumbUrl = await wikiSummaryThumb(titles[0])
        if (thumbUrl) {
          const imageData = await urlToBase64(thumbUrl)
          await db.libraryImages.add({
            label: normalLabel,
            category: cat,
            imageData,
            source: 'wiki_seed',
            createdAt: Date.now(),
          })
          return imageData
        }
      }
    }
  } catch { /* silent */ }

  return null
}

/**
 * Fetch-and-cache images for a list of labels.
 * Returns { [label]: imageDataUrl } for all that succeeded.
 * Calls onProgress(label, index, total) after each attempt.
 */
export async function ensureLibraryImages(labels, category, { onProgress, signal } = {}) {
  const result = {}
  for (let i = 0; i < labels.length; i++) {
    if (signal?.aborted) break
    const label = labels[i]
    try {
      const imageData = await ensureLibraryImage(label, category)
      if (imageData) result[label] = imageData
    } catch { /* skip */ }
    onProgress?.(label, i + 1, labels.length)
  }
  return result
}

/**
 * Seed an entire category from WIKI_VARIANTS.
 * Returns count of successfully seeded items.
 */
export async function seedCategory(categoryId, { onProgress, signal } = {}) {
  const labels = Object.entries(ITEM_CATEGORY_MAP)
    .filter(([, cat]) => cat === categoryId)
    .map(([label]) => label)

  let seeded = 0
  for (let i = 0; i < labels.length; i++) {
    if (signal?.aborted) break
    const label = labels[i]
    try {
      const existing = await db.libraryImages.where('label').equals(label).first()
      if (!existing) {
        const data = await ensureLibraryImage(label, categoryId)
        if (data) seeded++
      } else {
        seeded++
      }
    } catch { /* skip */ }
    onProgress?.(label, i + 1, labels.length)
    await new Promise(r => setTimeout(r, 80)) // gentle throttle
  }
  return seeded
}
